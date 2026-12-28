"""Indexed GIF89a animation and PNG stills for the local growth preview."""

import zlib
from collections.abc import Sequence
from struct import pack

_TRANSPARENT = b"\xff"
_UNCHANGED = _TRANSPARENT + bytes(255)


def _validate(width: int, height: int, frame: bytes, palette: bytes) -> None:
    if not (1 <= width <= 65535 and 1 <= height <= 65535):
        raise ValueError("이미지 너비와 높이는 1~65535여야 합니다.")
    if len(palette) != 768 or len(frame) != width * height or 255 in frame:
        raise ValueError("256색 RGB 팔레트와 픽셀마다 0~254 사이의 색 번호가 필요합니다.")


def _delta(width: int, frame: bytes, previous: bytes) -> tuple[int, int, int, int, bytes]:
    """Crop to changed pixels, leaving unchanged pixels transparent inside the crop."""
    if frame == previous:
        return 0, 0, 1, 1, _TRANSPARENT
    rows = {}
    left, right = width, 0
    for offset in range(0, len(frame), width):
        row = frame[offset : offset + width]
        old = previous[offset : offset + width]
        if row == old:
            continue
        # XOR marks equal indices with zero. Apply the transparency mask a whole row at a time.
        current = int.from_bytes(row)
        diff = (current ^ int.from_bytes(old)).to_bytes(width)
        mask = int.from_bytes(diff.translate(_UNCHANGED))
        pixels = (current | mask).to_bytes(width)
        rows[offset // width] = pixels
        left = min(left, width - len(pixels.lstrip(_TRANSPARENT)))
        right = max(right, len(pixels.rstrip(_TRANSPARENT)))
    top, bottom = min(rows), max(rows) + 1
    blank = _TRANSPARENT * width
    crop = b"".join(rows.get(y, blank)[left:right] for y in range(top, bottom))
    return left, top, right - left, bottom - top, crop


def _lzw(pixels: bytes) -> bytes:
    """Pack GIF's variable-width codes least significant bit first."""
    clear, end = 256, 257
    table = {}
    codes = bytearray()
    bits, pending, buffer = 9, 0, 0
    next_code = 258

    def write(code: int) -> None:
        nonlocal bits, pending, buffer
        buffer |= code << pending
        pending += bits
        while pending >= 8:
            codes.append(buffer & 255)
            buffer >>= 8
            pending -= 8
        # A decoder can add each dictionary entry only after reading the following code.
        if next_code == 1 << bits and bits < 12:
            bits += 1

    write(clear)
    start, longest = 0, 1
    while start < len(pixels):
        # Every prefix of a phrase is also in the table. Binary search skips long
        # runs of transparent pixels without a Python operation for each pixel.
        code = pixels[start]
        low, high = start + 1, min(len(pixels), start + longest) + 1
        while low + 1 < high:
            mid = (low + high) // 2
            match = table.get(pixels[start:mid])
            if match is None:
                high = mid
            else:
                low, code = mid, match
        write(code)
        if low == len(pixels):
            break
        if next_code < 4096:
            table[pixels[start:high]] = next_code
            longest = max(longest, high - start)
            next_code += 1
        else:
            write(clear)
            table.clear()
            bits, next_code, longest = 9, 258, 1
        start = low
    write(end)
    if pending:
        codes.append(buffer)
    return bytes(codes)


def encode_gif(
    width: int, height: int, frames: Sequence[bytes], palette: bytes, delay_cs: int
) -> bytes:
    """Encode opaque frames, preserving their count and looping indefinitely."""
    if not frames or not 1 <= delay_cs <= 65535:
        raise ValueError("한 장 이상의 화면과 1~65535 사이의 지연 시간(1/100초)이 필요합니다.")
    data = bytearray()
    previous = None
    for frame in frames:
        _validate(width, height, frame, palette)
        if previous is None:
            data.extend(b"GIF89a" + pack("<HHBBB", width, height, 0xF7, 0, 0) + palette)
            data.extend(b"!\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00")
            x, y, w, h, pixels = 0, 0, width, height, frame
        else:
            x, y, w, h, pixels = _delta(width, frame, previous)
        # Keep the preceding canvas and skip index 255 when compositing this rectangle.
        data.extend(b"!\xf9\x04\x05" + pack("<H", delay_cs) + b"\xff\x00")
        data.extend(b"," + pack("<HHHH", x, y, w, h) + b"\x00\x08")
        compressed = _lzw(pixels)
        for offset in range(0, len(compressed), 255):
            block = compressed[offset : offset + 255]
            data.append(len(block))
            data.extend(block)
        data.append(0)
        previous = frame
    data.append(0x3B)
    return bytes(data)


def encode_png(width: int, height: int, frame: bytes, palette: bytes) -> bytes:
    """Store the same palette and indices as the GIF, with unfiltered PNG scanlines."""
    _validate(width, height, frame, palette)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return pack(">I", len(data)) + tag + data + pack(">I", zlib.crc32(tag + data))

    rows = b"".join(b"\x00" + frame[i : i + width] for i in range(0, len(frame), width))
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", pack(">IIBBBBB", width, height, 8, 3, 0, 0, 0))
        + chunk(b"PLTE", palette)
        + chunk(b"IDAT", zlib.compress(rows))
        + chunk(b"IEND", b"")
    )
