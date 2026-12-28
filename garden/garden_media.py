"""Bounded validation of the exact GIF89a and RGBA PNG formats produced by T-03."""

import zlib
from io import BytesIO
from struct import pack, unpack

from garden_film import HEIGHT, WIDTH
from garden_story import DELAY_CS, FRAME_COUNT

MAX_BYTES = 5_000_000
_LITERALS = [bytes([i]) for i in range(256)] + [b"", b""]


def _check(ok):
    if not ok:
        raise ValueError("이미지 형식이나 재생 시간이 올바르지 않습니다.")


def _read(stream, size):
    data = stream.read(size)
    _check(len(data) == size)
    return data


def _decode_lzw(data, size):
    """Decode one GIF rectangle, stopping at its declared pixel limit."""
    pixels = bytearray()
    bits, offset = 9, 0
    table, previous = [], b""
    while offset + bits <= len(data) * 8:
        start, shift = divmod(offset, 8)
        code = int.from_bytes(data[start : start + 3], "little") >> shift & ((1 << bits) - 1)
        offset += bits
        if code == 256:
            _check(not table or previous)
            table, bits, previous = _LITERALS.copy(), 9, b""
        elif code == 257:
            _check(previous and len(pixels) == size and (offset + 7) // 8 == len(data))
            _check(not offset % 8 or data[-1] >> (offset % 8) == 0)
            return pixels
        else:
            if code == len(table) and previous:
                value = previous + previous[:1]
            elif code < len(table):
                value = table[code]
            else:
                raise ValueError("잘못된 GIF 압축 코드입니다.")
            pixels.extend(value)
            if len(pixels) > size:
                raise ValueError("GIF 화면 크기를 초과했습니다.")
            if previous and len(table) < 4096:
                table.append(previous + value[:1])
                if len(table) == 1 << bits and bits < 12:
                    bits += 1
            previous = value
    raise ValueError("GIF 압축 데이터가 불완전합니다.")


def gif_header(stream):
    _check(_read(stream, 6) == b"GIF89a")
    width, height, flags, bg, aspect = unpack("<HHBBB", _read(stream, 7))
    _check(width and height and (flags, bg, aspect) == (0xF7, 0, 0))
    palette = _read(stream, 768)
    _check(_read(stream, 19) == b"!\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00")
    return width, height, palette


def gif_frames(stream, width, height):
    """Yield decoded updates without retaining a copy of each composited frame."""
    first = True
    while (marker := _read(stream, 1)) == b"!":
        _check(_read(stream, 2) == b"\xf9\x04")
        control, delay = unpack("<BH", _read(stream, 3))
        _check(control in (4, 5) and _read(stream, 3) == b"\xff\x00,")
        x, y, w, h = unpack("<HHHH", _read(stream, 8))
        _check(w and h and x + w <= width and y + h <= height)
        _check(_read(stream, 2) == b"\x00\x08")
        compressed = bytearray()
        while count := _read(stream, 1)[0]:
            compressed.extend(_read(stream, count))
        pixels = _decode_lzw(compressed, w * h)
        if first or control == 4:
            _check(255 not in pixels)
        if first:
            _check((w, h) == (width, height))
            first = False
        yield x, y, w, h, control, delay, pixels
    _check(not first and marker == b";" and not stream.read(1))


def _chunk(stream):
    size, tag = unpack(">I4s", _read(stream, 8))
    data = _read(stream, size)
    _check(zlib.crc32(data, zlib.crc32(tag)) == int.from_bytes(_read(stream, 4)))
    return tag, data


def _validate_png(stream):
    width, height = 1254, 744
    _check(_read(stream, 8) == b"\x89PNG\r\n\x1a\n")
    _check(_chunk(stream) == (b"IHDR", pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)))
    tag, data = _chunk(stream)
    if tag == b"sBIT":
        _check(data == b"\x08" * 4)
        tag, data = _chunk(stream)
    if tag == b"sRGB":
        _check(data == b"\x00")
        tag, data = _chunk(stream)
    compressed = bytearray()
    while tag == b"IDAT":
        compressed.extend(data)
        tag, data = _chunk(stream)
    _check((tag, data) == (b"IEND", b"") and not stream.read(1))
    stride = 1 + width * 4
    size = stride * height
    decoder = zlib.decompressobj()
    rows = decoder.decompress(compressed, size + 1)
    _check(decoder.eof and not decoder.unused_data and len(rows) == size)
    _check(max(rows[::stride]) <= 4)


def validate_media(gif: bytes, png: bytes) -> None:
    """Reject a malformed or mistimed local render before committing its snapshot."""
    _check(isinstance(gif, bytes) and isinstance(png, bytes))
    _check(max(len(gif), len(png)) <= MAX_BYTES)
    try:
        _validate_png(BytesIO(png))
    except zlib.error:
        raise ValueError("PNG 압축 데이터가 손상되었습니다.") from None
    stream = BytesIO(gif)
    width, height, _ = gif_header(stream)
    _check((width, height) == (WIDTH, HEIGHT))
    count = 0
    for _, _, _, _, _, delay, _ in gif_frames(stream, width, height):
        count += 1
        _check(count <= FRAME_COUNT and delay == DELAY_CS)
    _check(count == FRAME_COUNT)
