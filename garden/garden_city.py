"""Pixel scenery for the 416 × 136 Han River window. All motion uses the scene clock."""

from itertools import pairwise
from math import sin

# Fixed bands keep the same palette through dusk, including in the looping GIF.
_SKY = (
    "#262458",
    "#2d2966",
    "#352e72",
    "#403681",
    "#503e90",
    "#614798",
    "#734fa2",
    "#8859ac",
    "#9f65b2",
    "#b46eb1",
    "#ca7ab1",
    "#dd84ad",
    "#ed91aa",
    "#fa9fa4",
    "#ffad9b",
    "#ffbd97",
    "#ffcc9b",
    "#ffdaa4",
    "#ffe5ae",
    "#ffeeb4",
)
_WATER = (
    "#9271b6",
    "#836bb4",
    "#7565af",
    "#655fab",
    "#5759a1",
    "#4d5299",
    "#434c90",
    "#3a4586",
    "#313e7a",
    "#2c386f",
    "#273165",
    "#202c59",
)
_INK, _SLATE, _TILE = "#211d43", "#383562", "#55578b"
_PEARL, _GOLD, _HONEY = "#fff4cc", "#ffdb80", "#ffad62"
_MINT, _ICE, _ROSE = "#8affd9", "#ace6ff", "#ff92ac"


def _dusk(c, t):
    for row, color in enumerate(_SKY):
        c.rect(0, row * 4, 416, 4, color)
    for i in range(63):
        x, y = 3 + (i * 127) % 410, 2 + (i * i * 3 + 7 * i) % 39
        if (i + int(t * 2)) % 11 == 0:
            c.rect(x - 1, y, 3, 1, _GOLD)
            c.rect(x, y - 1, 1, 3, _GOLD)
        c.pixel(x, y, _PEARL if i % 3 else _ICE)
    for r, color in ((17, _SKY[7]), (14, _SKY[9]), (12, "#ffd6a5"), (11, _PEARL)):
        c.ellipse(174, 28, r, r, color)
    c.ellipse(169, 27, 2, 2, "#ffe9b4")
    c.ellipse(176, 34, 3, 1, "#ffe9b4")
    for x, y, width in (
        (60, 34, 60),
        (132, 38, 42),
        (201, 44, 50),
        (287, 31, 37),
        (377, 37, 34),
        (108, 51, 41),
        (238, 54, 77),
    ):
        c.rect(x, y, width, 1, "#ffb3bd")
        c.rect(x + 6, y - 2, width - 11, 2, "#df89b5")
        c.rect(x + 12, y - 4, width // 3, 2, "#df89b5")
        c.rect(x + width // 2, y + 2, width // 2 + 5, 1, "#ffb3bd")
    # Two stepped ridges, with the crest of Namsan at x=320.
    for color, ridge in (
        ("#92639e", (53, 48, 64, 49, 59, 47, 60, 65, 51, 64, 59, 53, 63, 47)),
        ("#57477f", (65, 57, 68, 65, 58, 67, 74, 62, 70, 63, 51, 62, 66, 57)),
    ):
        for i, (a, b) in enumerate(pairwise(ridge)):
            for step in range(0, 32, 3):
                y = a + (b - a) * step // 32 + (step * 5 + i) % 4
                c.rect(32 * i + step, y, min(3, 32 - step), 80 - y, color)


def _districts(c, t, level, weeks, recent, golden):
    """One plot per week. The number of facades is limited by the pixel width."""
    c.rect(0, 78, 416, 10, _INK)
    for i, (days, count) in enumerate(weeks):
        x = 122 + i * 294 // 53
        if not days:
            top = 69 + (i * 17) % 7
            c.ellipse(x + 2, top + 4, 3, 4, "#343564")
            c.ellipse(x + 1, top + 2, 2, 2, "#485185")
            c.rect(x + 2, top + 3, 1, 7, _INK)
            continue
        buildings = min(days, 3)
        # Vary zoning caps around the village, the observatory and the high rises.
        district_limit = 12 + (i * 13 + i * i) % (13 if x < 235 else 34)
        if abs(x - 320) < 14:
            district_limit = min(district_limit, 20)
        height = min(district_limit, 8 + 6 * level, 5 + 2 * count // buildings)
        for j in range(buildings):
            left = x + 5 * j // buildings
            width = (j + 1) * 5 // buildings - j * 5 // buildings
            y = 79 - height + (i * 7 + j * 5) % min(8, height // 2)
            wall = (_SLATE, "#35305d", "#474474")[(i + j) % 3]
            c.rect(left, y, width, 80 - y, wall)
            c.rect(left, y, width, 1, _GOLD if golden else "#ba87ac")
            if width > 2:
                c.rect(left, y + 1, 1, 79 - y, _TILE)
            for row in range(y + 2, 79, 3):
                if (i * 5 + row * 7 + j + int(t / 2)) % 17 <= 2 + recent:
                    light = _GOLD if golden else (_HONEY, _ICE, _ROSE, _GOLD)[(row + i) % 4]
                    c.rect(left + width // 2, row, max(1, width // 2), 1, light)


def _hanok(c, x, y, roof):
    c.rect(x + 3, y + 5, 23, 10, _INK)
    c.rect(x + 4, y + 6, 21, 8, "#ad5057")
    for door in range(x + 5, x + 25, 5):
        c.rect(door, y + 7, 4, 6, _HONEY)
        c.rect(door, y + 7, 4, 3, _GOLD)
        c.rect(door + 1, y + 7, 1, 6, "#b36055")
        c.rect(door, y + 9, 4, 1, "#b36055")
    c.sprite(
        x,
        y,
        (
            ".......################......",
            "......#----------------#.....",
            "....##/=|=|=|=|=|=|=|=|=##...",
            "#..#/=|=|=|=|=|=|=|=|=|=|=#.#",
            "###/======================###",
            ".###########################.",
            "...-#-------------------#-...",
        ),
        {"#": _INK, "-": "#cc7967", "=": roof, "|": _SLATE, "/": "#f09c81"},
    )


def _landmarks(c, t, level, golden):
    light = _GOLD if golden else _MINT
    if level >= 2:
        _hanok(c, 205, 61, _TILE)
        _hanok(c, 205, 51, "#4f8a86")
        c.rect(219, 46, 1, 6, light)
        c.ellipse(216, 46, 3, 1, light)
        c.ellipse(222, 44, 3, 1, light)
        c.ellipse(219, 57, 2, 2, _GOLD)
    if level >= 3:
        c.rect(259, 51, 13, 29, _INK)
        c.rect(261, 56, 9, 23, "#aa5266")
        for x in (262, 265, 268):
            c.rect(x, 63, 1, 12, _HONEY)
        for i in range(9):
            c.rect(265 - i, 42 + i, 2 * i + 1, 1, _SLATE)
            c.pixel(265 - i, 42 + i, _GOLD)
        c.ellipse(265, 56, 5, 5, _GOLD)
        c.ellipse(265, 56, 4, 4, _PEARL)
        c.rect(265, 53, 1, 4, _INK)
        c.line(265, 56, 267, 57, _INK)
    # The Namsan mast gains a lit observation deck at level four.
    c.rect(318, 36, 5, 16, _SLATE)
    c.rect(319, 32, 3, 20, _PEARL)
    c.rect(320, 15, 1, 18, _PEARL)
    for y in (17, 21, 25, 29):
        c.rect(319, y, 3, 2, "#ff686e")
    c.pixel(320, 14, _ROSE if int(t * 2) % 2 else _PEARL)
    if level >= 4:
        for y, width, color in (
            (29, 5, _INK),
            (31, 8, _SLATE),
            (33, 8, light),
            (35, 7, _INK),
            (36, 5, _HONEY),
            (38, 4, _TILE),
        ):
            c.rect(320 - width, y, 2 * width + 1, 2, color)
    if level >= 5:
        c.rect(381, 61, 11, 19, _SLATE)
        c.rect(379, 59, 15, 2, light)
        for i in range(-7, 8):
            width = 8 - abs(i)
            c.rect(386 - width, 48 + i, width * 2 - 1, 1, light if i % 2 else _TILE)
        c.rect(385, 43, 1, 10, _PEARL)
    if level == 6:
        y = 30 + round(sin(t * 1.5))
        for i, width in enumerate((15, 11, 9, 6, 3)):
            c.rect(354 - width, y + i * 2, width * 2, 2, _SLATE if i else light)
        for x in (345, 358, 362):
            c.rect(x, y - 8, 2, 8, _INK)
            c.ellipse(x, y - 9, 4, 4, "#429584")
            c.ellipse(x - 1, y - 10, 3, 2, light)
        c.rect(350, y - 7, 8, 7, _HONEY)
        c.rect(352, y - 5, 3, 5, _INK)
        c.rect(348, y - 9, 12, 3, _INK)
        c.rect(350, y - 11, 8, 2, _GOLD)
        x = 204 + int(t * 3)
        c.ellipse(x, 10, 10, 4, _PEARL)
        c.rect(x - 9, 10, 19, 2, _HONEY)
        c.rect(x - 3, 14, 6, 2, _SLATE)


def _next_reward(c, level):
    # The luminous contours share the location of the permanent landmark.
    x, y, contour = (
        (219, 51, (0, 5, 11, 14, 10, 10, 14, 10, 10)),
        (265, 42, (0, 2, 4, 6, 8, 6, 6, 6, 6, 6, 6)),
        (320, 29, (5, 8, 8, 7, 5, 3)),
        (386, 41, (0, 2, 4, 6, 8, 6, 4, 2, 0, 7, 5, 5)),
        (354, 18, (4, 6, 6, 4, 4, 4, 15, 11, 9, 6, 3, 0)),
    )[level - 1]
    for side in (-1, 1):
        for i, (a, b) in enumerate(pairwise(contour)):
            c.line(x + side * a, y + i * 2, x + side * b, y + i * 2 + 2, _PEARL)
    c.rect(x - contour[0], y, 1 + 2 * contour[0], 1, _PEARL)
    c.rect(x - contour[-1], y + 2 * len(contour) - 2, 1 + 2 * contour[-1], 1, _PEARL)
    c.sprite(
        x - 4,
        y - 12,
        (
            "..#####..",
            ".#ggggg#.",
            ".#g###g#.",
            ".#g#.#g#.",
            "#########",
            "#ggggggg#",
            "#ggg#ggg#",
            "#ggg#ggg#",
            "#ggggggg#",
            "#########",
        ),
        {"#": _INK, "g": _GOLD},
    )


def _river(c, t, recent, golden):
    for row, color in enumerate(_WATER):
        c.rect(0, 88 + 4 * row, 416, 4, color)
    for i in range(115):
        y = 89 + (i * 19) % 46
        x = (i * 43 + round(2 * sin(t * 2 + i))) % 404
        c.rect(x, y, 2 + i % 10, 1, _WATER[(y - 88) // 5])
    for x in (137, 174, 204, 265, 321, 383):
        color = _GOLD if golden or x < 230 else _ICE
        for i in range(15):
            offset = round((2 + i / 3) * sin(i * 9 + t * 2 + x))
            w = 5 + i % 7 if x == 174 else 2 + i % 3
            c.rect(x + offset - w // 2, 89 + i * 3, w, 1, color if i % 3 else _ROSE)
    c.rect(120, 87, 296, 1, _TILE)
    for i, x in enumerate(range(229, 411, 10)):
        c.ellipse(x, 79, 5, 3, "#323361")
        c.ellipse(x - 2, 78, 3, 2, "#465685")
        c.rect(x, 79, 1, 6, _INK)
        c.rect(x + 4, 80, 1, 6, _SLATE)
        if i % 3 == 0 or recent >= 3:
            color = (_MINT, _ROSE, _GOLD)[i % 3] if recent == 7 and not golden else _GOLD
            c.rect(x + 3, 79, 3, 2, color)
        if recent >= 5:
            c.rect(x + 2, 85, 5, 1, _HONEY)


def _bridge(c, t, level, recent, golden):
    # Paired trusses and stone piers over the near bank.
    for i in range(14):
        c.rect(201 + i * 2, 87 + i, 2, 6, _INK)
        c.rect(201 + i * 2, 89 + i, 2, 1, _HONEY)
    c.rect(213, 99, 4, 6, _INK)
    for x in range(239, 400, 40):
        c.rect(x, 105, 6, 12, _INK)
        c.rect(x, 106, 2, 9, _TILE)
        c.rect(x - 2, 116, 10, 2, _SLATE)
        for step in range(8):
            c.rect(x + 5 + step, 105, 1, 8 - step, _INK)
            c.rect(x - step, 105, 1, 8 - step, _INK)
    c.rect(229, 101, 187, 5, _INK)
    c.rect(230, 102, 186, 1, _GOLD if golden else _HONEY)
    for x in range(234, 416, 9):
        c.rect(x, 99, 1, 2, _INK)
        c.pixel(x, 99, _PEARL)
    if not recent:
        return
    walker = 231 + int(3 * t)
    c.rect(walker, 82, 1, 4, _ROSE)
    c.pixel(walker, 81, _PEARL)
    cars = (0, 1, 2, 3, 3, 3)[level - 1]
    x = 232 + int(t * (5 + level + recent)) % (171 - cars * 15)
    y = 98 if level < 5 else 95 if level == 5 else 90
    if not cars:
        c.ellipse(x, y, 2, 2, _INK)
        c.ellipse(x + 6, y, 2, 2, _INK)
        c.line(x, y - 2, x + 6, y - 2, _MINT)
        c.rect(x + 2, y - 5, 2, 4, _INK)
        c.ellipse(x + 3, y - 6, 1, 1, _HONEY)
    for i in range(cars):
        left = x + i * 15
        c.rect(left, y - 4, 14, 6, _PEARL)
        c.rect(left, y, 14, 2, (_MINT, _ROSE, _ICE, _MINT, _GOLD)[level - 2])
        for window in range(left + 1, left + 13, 3):
            c.rect(window, y - 3, 2, 2, _SLATE)
        if level < 5:
            c.rect(left + 2, y + 2, 10, 1, _INK)


def draw_city(canvas, t, level, weeks, recent, both_max):
    """Paint oldest-to-newest plots, permanent rewards and the foreground river."""
    golden = both_max and t >= 24
    _dusk(canvas, t)
    _districts(canvas, t, level, weeks, recent, golden)
    _landmarks(canvas, t, level, golden)
    _hanok(canvas, 146, 63, _SLATE)
    for i, x in enumerate((113, 139, 166, 193)):
        _hanok(canvas, x, 72 - (i % 2) * 2, _TILE if i % 2 else _SLATE)
    _river(canvas, t, recent, golden)
    _bridge(canvas, t, level, recent, golden)
    if level < 6 and t >= 26:
        _next_reward(canvas, level)
