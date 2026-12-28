"""Small indexed pixel canvas shared by the original artwork and the dashboard."""

from math import isqrt

WIDTH, HEIGHT = 416, 248
SKY_HEIGHT = 136

# Each byte is one row. ASCII uses five columns and Hangul uses seven.
_FONT = {
    "0": "0e11131519110e",
    "1": "040c040404040e",
    "2": "0e11010204081f",
    "3": "1e01010e01011e",
    "4": "02060a121f0202",
    "5": "1f10101e01011e",
    "6": "0608101e11110e",
    "7": "1f010204080808",
    "8": "0e11110e11110e",
    "9": "0e11110f01020c",
    "-": "0000001f000000",
    ".": "00000000000606",
    "/": "01010204081010",
    " ": "00000000000000",
    "A": "0e11111f111111",
    "B": "1e11111e11111e",
    "C": "0f10101010100f",
    "D": "1e11111111111e",
    "E": "1f10101e10101f",
    "F": "1f10101e101010",
    "G": "0f10101711110e",
    "H": "1111111f111111",
    "I": "0e04040404040e",
    "J": "0702020202120c",
    "K": "11121418141211",
    "L": "1010101010101f",
    "M": "111b1515111111",
    "N": "11191915131311",
    "O": "0e11111111110e",
    "P": "1e11111e101010",
    "Q": "0e11111115120d",
    "R": "1e11111e141211",
    "S": "0f10100e01011e",
    "T": "1f040404040404",
    "U": "1111111111110e",
    "V": "11111111110a04",
    "W": "1111111515150a",
    "X": "11110a040a1111",
    "Y": "11110a04040404",
    "Z": "1f01020408101f",
    "잔": "7a12132a460222203e",
    "디": "7a42424242427a0202",
    "활": "127a324b327a3e023e203e",
    "동": "3e203e087f001c221c",
    "도": "3e203e0008087f",
    "시": "1212122a2a4602",
    "일": "324a32023e023e203e",
    "건": "7a0a0e12224222203e",
    "남": "424243427a023e223e",
    "음": "1c221c007f003e223e",
    "기": "7a0a0a0a122242",
    "여": "324a4e4a4e3202",
    "황": "127a324b32127a001c221c",
    "금": "3e0202007f003e223e",
    "새": "252525257755550505",
    "싹": "2a2a2b5656023e0202",
    "하": "127a02334a4a32",
    "늘": "203e007f3e023e203e",
    "섬": "12121e2a46023e223e",
}


class Palette:
    def __init__(self):
        self.colors = {}

    def index(self, color):
        if color not in self.colors:
            if len(self.colors) == 255:  # 255 is reserved for transparent GIF deltas.
                raise ValueError("팔레트 색상 수를 초과했습니다.")
            self.colors[color] = len(self.colors)
        return self.colors[color]

    def rgb(self):
        return b"".join(bytes.fromhex(key[1:]) for key in self.colors).ljust(768, bytes(1))


class Canvas:
    def __init__(self, palette):
        self.palette = palette
        self.pixels = bytearray(WIDTH * HEIGHT)
        self.bottom = SKY_HEIGHT

    def pixel(self, x, y, color):
        if 0 <= x < WIDTH and 0 <= y < self.bottom:
            self.pixels[y * WIDTH + x] = self.palette.index(color)

    def rect(self, x, y, w, h, color):
        left, right = max(0, x), min(WIDTH, x + w)
        if left >= right:
            return
        row = bytes([self.palette.index(color)]) * (right - left)
        for v in range(max(0, y), min(self.bottom, y + h)):
            start = v * WIDTH + left
            self.pixels[start : start + len(row)] = row

    def line(self, x1, y1, x2, y2, color):
        dx, dy = abs(x2 - x1), -abs(y2 - y1)
        sx, sy = (1 if x1 < x2 else -1), (1 if y1 < y2 else -1)
        err = dx + dy
        while True:
            self.pixel(x1, y1, color)
            if (x1, y1) == (x2, y2):
                return
            twice = 2 * err
            if twice >= dy:
                err += dy
                x1 += sx
            if twice <= dx:
                err += dx
                y1 += sy

    def ellipse(self, cx, cy, rx, ry, color):
        if ry == 0:
            self.rect(cx - rx, cy, rx * 2 + 1, 1, color)
            return
        for v in range(-ry, ry + 1):
            reach = isqrt(rx * rx * (ry * ry - v * v)) // ry
            self.rect(cx - reach, cy + v, reach * 2 + 1, 1, color)

    def sprite(self, x, y, rows, colors, scale=1):
        for j, row in enumerate(rows):
            for i, char in enumerate(row):
                if color := colors.get(char):
                    self.rect(x + i * scale, y + j * scale, scale, scale, color)

    def text(self, x, y, message, color, scale=1):
        for char in message:
            w = 5 if char.isascii() else 7
            rows = bytes.fromhex(_FONT[char])
            for j, bits in enumerate(rows, start=(7 - len(rows)) // 2):
                for i in range(w):
                    if bits & (1 << (w - 1 - i)):
                        self.rect(x + i * scale, y + j * scale, scale, scale, color)
            x += (w + 1) * scale
        return x

    def doubled(self):
        rows = []
        row = bytearray(2 * WIDTH)
        for off in range(0, len(self.pixels), WIDTH):
            row[::2] = row[1::2] = self.pixels[off : off + WIDTH]
            rows.append(row * 2)
        return b"".join(rows)
