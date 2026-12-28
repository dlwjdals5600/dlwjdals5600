"""Original rooftop sprites for the two seven-second encounters in Garden."""

from math import cos, pi, sin, tau

# Match the tabby, cream muzzle and green shoot in rest_scene.svg.
_INK = "#38213d"
_CREAM = "#fff0c7"
_GOLD = "#ffd65f"
_MINT = "#7dffce"
_FUR = {
    "x": _INK,
    "o": "#f9b560",
    "d": "#ef9c55",
    "r": "#cb6b44",
    "b": "#933e43",
    "c": _CREAM,
    "s": "#ffc489",
    "w": "#fffaf0",
    "p": "#ed8670",
    "a": "#ffb7a0",
    "t": "#ff766e",
    "g": _GOLD,
}
_LEAF = {"x": "#193c49", "l": "#60bc74", "h": "#b4eb78", "d": "#278363"}
_ROOF = {
    "x": "#1d193a",
    "b": "#322948",
    "d": "#504060",
    "h": "#79638a",
    "l": "#bf97a0",
    "s": "#ffbd83",
}


def _mirror(rows):
    return [row + row[::-1] for row in rows]


_HEAD = _mirror(
    (
        "..xxx........",
        ".xosxx.......",
        ".xooooxx.xxxx",
        ".xoapdoxxossr",
        ".xoaaadooroor",
        ".xoacpororoor",
        ".xopoodoooroo",
        ".xdoooooooooo",
        ".xdoooooooooo",
        ".xrooossooooc",
        "xdrrooooooocc",
        "xdooooooooccc",
        "xrrrooooccccc",
        "xdosccccccccc",
        ".xdcccccccccc",
        "..xsccccccccc",
        "...xxsccccccc",
        ".....xxsscccc",
        ".......xxxxxx",
    )
)
_BODY = [
    "......xxxxxxxxxxxx...",
    "....xxdddddooooooox..",
    "...xrdrrdoosccccccox.",
    "..xoddrrooosccccccox.",
    ".xdoooooooosccccccox.",
    ".xdorrroooosccccccox.",
    "xdooooooxdooscccccdx.",
    "xrroooooxdosccccodxx.",
    "xdooddoodxrooooodxdx.",
    "xdooooodoxdooooodxox.",
    ".xddddddoxdorrrodxsx.",
    "..xdooccccxossssoxccx",
    "...xxcwcccxcwccccxccx",
    "....xxxxxxxxxxxxxxxxx",
]
_SHOOT = [
    "..........xxxxx",
    ".xxxx....xhhhhx",
    ".xhhllx.xhllldx",
    ".xllhhlxlllldx.",
    "..xddllxlddxx..",
    "....xxxlxxx....",
    "......xlx......",
    "......xlx......",
]
_POT = [
    "xxxxxxxxxx",
    "xgssosssdx",
    "xxxxxxxxxx",
    ".xdooorbx.",
    ".xdocorbx.",
    ".xrdddrbx.",
    "..xxxxxx..",
]


def _ease(t, begin, end):
    return (1 - cos(pi * min(1, max(0, (t - begin) / (end - begin))))) / 2


def _star(c, x, y, size, color):
    c.rect(x - size, y, 2 * size + 1, 1, color)
    c.rect(x, y - size, 1, 2 * size + 1, color)
    c.pixel(x, y, _FUR["w"])


def _roof(c):
    # Each ridge bends up at the eaves, then flares towards the viewer.
    for i in range(1, 14):
        x = i * 9
        y = 116 - round(((x - 51) / 48) ** 4 * 2)
        for j in range(17):
            offset = max(0, x - 10 + round((x - 51) * j / 235))
            c.rect(offset, y + j, 11, 1, _ROOF["xlsxdbbbbdbbbbbxx"[j]])
            if j > 3:
                c.rect(offset, y + j, 5, 1, _ROOF["d"])
                c.rect(offset + 1, y + j, 2, 1, _ROOF["h"])
        c.sprite(
            max(0, offset - 1),
            y + 11,
            [".xxxxx.", "xhllhdx", "xhdhdxx", "xdhdxbx", "xdddbxx", ".xxxxx."],
            _ROOF,
        )


def _tail(c, x, y, t, curl):
    # Draw overlapping sections twice to preserve one continuous outline.
    path = []
    for i in range(39):
        u = i / 38
        sway = sin(3 * t - u * 2) * u**2
        tx = x - 12 - round(23 * sin(2.1 * u) + 4 * sway)
        ty = y - 5 - round((33 - 18 * curl) * u**2 + 3 * sway)
        path.append((tx, ty))
    for tx, ty in path:
        c.ellipse(tx, ty, 8, 8, _INK)
    for i, (tx, ty) in enumerate(path):
        fur = "r" if 10 <= i <= 15 or 22 <= i <= 27 else "c" if i >= 36 else "o"
        c.ellipse(tx, ty, 6, 6, _FUR[fur])
        c.ellipse(tx - 3, ty - 2, 2, 2, _FUR[{"r": "d", "c": "w", "o": "s"}[fur]])


def _sprout(c, x, y, level, t):
    colors = _LEAF
    if level == 5:
        colors = dict(colors, h=_MINT, l="#33dfbe", d="#1c999a")
    elif level == 6:
        colors = dict(colors, h="#fffbaa", l=_GOLD, d="#ec8c3a", x="#86413a")
    elif level == 4:
        colors = dict(colors, h="#f2ff9d", l="#b4eb78", d="#60bc74")
    c.sprite(x - 14, y - 16, _SHOOT, colors, 2)
    if level >= 2:
        c.sprite(
            x - 17,
            y - 9,
            _mirror(["..xxxxx..", ".xhhhllxx", "xllllddlx", "xxddxxxlx", "..xx...xx"]),
            colors,
            2,
        )
    if level == 3:
        c.sprite(
            x - 8,
            y - 21,
            [
                "...xxx...",
                "..xwaax..",
                "xxxaapxxx",
                "xwapgpawx",
                "xapgggpax",
                ".xapgpax.",
                ".xpapapx.",
                ".xppxppx.",
                "..xx.xx..",
            ],
            dict(_FUR, x="#b33866", p="#fa579a", a="#ffafce"),
            2,
        )
    if level >= 4:
        for i in range(5):
            phase = 2.3 * t + tau * i / 5
            _star(
                c,
                x + round(21 * cos(phase)),
                y - 8 + round(11 * sin(phase)),
                1 + round(1 + sin(2 * phase)),
                colors["h"],
            )


def _face(c, x, y, t, level, asleep, smile, gaze):
    c.sprite(x - 26, y - 20, _HEAD, _FUR, 2)
    for side in (-1, 1):
        eye = x + 10 * side + gaze
        if asleep or smile or t % 3.7 < 0.16:
            dy = -2 if smile else 2
            c.rect(eye - 3, y + dy, 6, 2, _INK)
            for dx in (-5, 3):
                c.rect(eye + dx, y, 2, 2, _INK)
        else:
            c.sprite(
                eye - 4,
                y - 4,
                [
                    ".xxxxxx.",
                    "xxwwxxxx",
                    "xwwwxxxx",
                    "xwwxxxxx",
                    "xxxxxxxx",
                    "xxxxxxcx",
                    "xbbbbbcx",
                    ".xxxxxx.",
                ],
                _FUR,
            )
        c.ellipse(x + 17 * side, y + 6, 4, 2, _FUR["a"])
        for dx in (-2, 1):
            c.line(x + 17 * side + dx, y + 7, x + 17 * side + dx + 1, y + 5, _FUR["p"])
        for dy in (-2, 3):
            c.line(x + 21 * side, y + 5 + dy, x + 30 * side, y + 5 + 2 * dy, _INK)
    mouth = [".x..bb..x.", "..xx..xx.."]
    if smile:
        mouth += ["..xbbbxx..", "...xttx...", "....xx...."]
    c.sprite(x - 5 + gaze, y + 5, mouth, _FUR)
    c.rect(x - 2 + gaze, y + 3, 4, 2, _FUR["b"])
    _sprout(c, x + round(sin(t * 2)), y - 13, level, t)


def _paw(c, x, y, dx, dy):
    raised = dy < -6
    dy += max(0, 11 + dy)
    if raised or dx > 0:
        for i in range(9):
            c.ellipse(x + round(dx * i / 8), y + round(dy * i / 8), 6, 6, _INK)
        for i in range(9):
            c.ellipse(x + round(dx * i / 8), y + round(dy * i / 8), 4, 5, _FUR["o"])
    x += dx
    y += dy
    c.ellipse(x, y, 7, 7 if raised else 5, _INK)
    c.ellipse(x, y, 5, 6 if raised else 4, _CREAM)
    if raised:
        for i in (-3, 0, 3):
            c.rect(x + i - 1, y + (-4 if i == 0 else -3), 2, 2, _FUR["p"])
        c.ellipse(x, y + 2, 3, 2, _FUR["p"])
    else:
        for i in (-2, 2):
            c.rect(x + i, y + 1, 1, 3, _FUR["s"])


def _butterfly(c, u, x, y):
    # Circle, settle on the shoot and take off again.
    flight = 1 - _ease(u, 0, 3.8) + _ease(u, 5.5, 7)
    x += round(flight * (154 + 29 * sin(4 * u)))
    y += round(flight * (12 + 21 * sin(5 * u)))
    colors = dict(_FUR, f="#fa579a", m="#8b459d")
    if flight > 0.8:
        _star(c, x, y, 2, _GOLD)
    else:
        angle = sin((13 if flight else 4) * u)
        wing = [
            "xxx..x",
            "xwgxx.",
            "xggfx.",
            ".xffmx",
            "..xmmx",
            ".xfpmx",
            ".xwfx.",
            "..xx..",
        ]
        width = 5 + round(angle)
        rows = ["".join(row[round(i * 5 / (width - 1))] for i in range(width)) for row in wing]
        c.sprite(x - width * 2, y - 14, _mirror(rows), colors, 2)
        c.rect(x - 1, y - 10, 3, 10, _INK)
        for i in range(3):
            _star(c, x + 8 + i * 5, y + round(6 * sin(u * 4 + i)), 1, _GOLD)


def _burst(c, x, y, progress, color):
    if not 0 <= progress < 1:
        return
    for i in range(10):
        angle = i * tau / 10
        r = round(23 * progress)
        _star(
            c,
            x + round(r * cos(angle)),
            y + round(r * sin(angle) + 6 * progress**2),
            round(2 * (1 - progress)),
            color,
        )


def _snake(c, u):
    # A wavy purple friend hands a green contribution square to the raised paw.
    entry = _ease(u, 0, 2.8) - _ease(u, 4.6, 7)
    if entry < 0.03:
        return
    x = 215 - round(105 * entry)
    y = 78 + round(8 * sin(4 * u) * (1 - entry))
    colors = dict(_FUR, v="#7846b0", m="#b474f9", l="#e4b7ff")
    path = []
    for i in range(round(34 * entry)):
        py = y + 5 + round(8 * sin(i / 3 + 8 * u) * min(i / 8, 1))
        path.append((x + 2 * i, py, 6 - i // 7))
    for px, py, r in path:
        c.ellipse(px, py, r, r, _INK)
    for i, (px, py, r) in enumerate(path):
        c.ellipse(px, py, r - 1, r - 1, colors["v" if i % 6 < 2 else "m"])
        c.pixel(px, py - r + 2, _CREAM)
    c.sprite(
        x - 14,
        y - 10,
        [
            "...xxxxxxxx.",
            "..xllmmmmmmx",
            ".xmlmxxmmmvm",
            "xmmmmxwmmmvv",
            "xmmmmlxmmvvx",
            "xxxmmmmvvvx.",
            "xcccccccvx..",
            ".xxxxxxxx...",
        ],
        colors,
        2,
    )
    if u < 4.5:
        tx = x - 20 - round(6 * _ease(u, 2.9, 3.7))
        c.sprite(
            tx - 6,
            y - 4,
            ["xxxxxx", "xhhhcx", "xhlllx", "xllldx", "xldddx", "xxxxxx"],
            dict(_LEAF, c=_CREAM),
            2,
        )
    _burst(c, 84, 80, (u - 3.7) / 1.1, _MINT)


def _saucer(c, u):
    flight = 1 - _ease(u, 0, 1.7) + _ease(u, 5, 7)
    if flight > 0.96:
        return
    x = 89 + round(161 * flight)
    y = 29 + round(20 * flight + sin(4 * u))
    colors = dict(_FUR, h=_MINT, m="#66b5db", v="#7465ba", l="#b2dfff", d="#403573")
    if 1.7 <= u < 4.35:
        for side in (-1, 1):
            c.line(x - 7 + 15 * side, y + 7, 60 + 40 * side, 113, _MINT)
            c.line(x - 7 + 13 * side, y + 7, 60 + 36 * side, 113, colors["l"])
        for i in range(10):
            height = (i * 17 - int(38 * u)) % 66
            _star(c, 71 + round(18 * sin(i * 11)) - height // 5, y + 14 + height, 1, _MINT)
        c.rect(85, y + 10, 3, 46, colors["d"])
        c.rect(86, y + 10, 1, 46, colors["l"])
        c.sprite(
            80,
            y + 44,
            [".xxxxx.", "xlllddx", "xxtttxx", "xtwttbx", "xtttbbx", "xbbbddx", ".xxxxx."],
            dict(colors, t="#ff3048"),
            2,
        )
    _burst(c, 88, 78, (u - 4.35) / 0.7, _GOLD)
    c.sprite(
        x - 23,
        y - 10,
        [
            ".........xxxxx.........",
            ".......xxhhlmmxx.......",
            "......xhwllmmmmmx......",
            ".....xhwmmhhhmvmvx.....",
            ".....xlmmhxhxhmvvx.....",
            "...xxxmmmhhhhhvvvxxx...",
            ".xxlllllllllllllllvvxx.",
            "xvvggvvvvvgggvvvvvggvvx",
            ".xddvvvdddddddddvvvddx.",
            "..xxxxddhhhhhhhddxxxx..",
            "......xxxxxxxxxxx......",
        ],
        colors,
        2,
    )


def _dragon(c, t):
    # One guardian, even if the cat and city reached MAX in different years.
    x = 242 + round(10 * cos(t * 1.8))
    y = 35 + round(5 * sin(t * 4))
    colors = dict(_FUR, h=_MINT, m="#1fa699")
    path = []
    for i in range(62, -1, -1):
        px = x + 8 + i
        py = y + round(9 * sin(4 * t - i / 7) * min(i / 12, 1))
        r = 7 - i // 11
        if i % 4 == 0:
            c.line(px, py - r, px + 4, py - r - 5, colors["m"])
            c.line(px + 1, py - r, px + 4, py - r - 4, _MINT)
        path.append((px, py, r))
        c.ellipse(px, py, r, r, _INK)
    for px, py, r in path:
        c.ellipse(px, py, r - 1, r - 1, _GOLD)
    for px, py, r in path:
        c.rect(px, py + r // 2, 1, max(1, r // 3), _CREAM)
        if px % 4 < 2:
            c.pixel(px, py - r + 2, _FUR["w"])
        else:
            c.pixel(px, py, _FUR["o"])
    c.sprite(
        x - 17,
        y - 16,
        [
            "..x......x..xx..",
            "..xgx..xxgx.xhx.",
            "..xggxxgggx.hhx.",
            "...xhghhgxxhmx..",
            "..xhhthhhmhmmxx.",
            "..xggggggggxhhx.",
            "..xgcxxggggmmxx.",
            ".xxxxwxgppmmx...",
            "xcxcccccmhhmmxx.",
            "xccccccxggmmxx..",
            ".xxxxxxtcxxx....",
            "...xtttxx.......",
            "....xxx.........",
        ],
        colors,
        2,
    )
    c.line(x - 13, y + 2, x - 23, y - 2, _GOLD)
    _star(c, x - 23, y - 2, 1, _GOLD)
    dx = round(4 * sin(9 * t))
    c.line(x + 7, y + 6, x + dx, y + 14, _INK)
    c.sprite(x + dx - 4, y + 11, [".x.x", "xggx", ".xx."], colors, 2)


def draw_cat(canvas, t, level, has_activity, rest, event, both_max):
    """Draw one frame. The caller selects the encounter for each time window."""
    c = canvas
    u = t - (17 if t >= 17 else 3)
    _roof(c)
    if has_activity:
        c.sprite(94, 101, _POT, _FUR, 2)
        c.sprite(97, 94, _SHOOT, _LEAF)
    # A short empty year can fit entirely inside an encounter. Keep the sleeping
    # expression and Z even during the dream, then wake for the final greeting.
    asleep = t < 1 or (rest and t < 24)
    stretch = _ease(t, 0.8, 1.6) - _ease(t, 1.9, 2.8)
    x = 54
    ground = 117
    curl = 1 - _ease(t, 0.6, 1.35) if t < 2 else int(asleep)
    dip = round(11 * curl - 4 * stretch + sin(3 * t))
    dx, dy = round(7 * stretch), -round(15 * stretch)
    smile = 1 <= t < 2.1 or t >= 24
    if event == "butterfly":
        dip += round(6 * (_ease(u, 1, 1.6) - _ease(u, 1.6, 1.9)))
        jump = _ease(u, 1.65, 2.2) - _ease(u, 2.2, 2.9)
        ground -= round(20 * jump)
        x += round(16 * jump)
        dx, dy = round(14 * jump), -round(22 * jump)
        smile = 3.7 < u < 5.6
    elif event == "snake":
        greet = _ease(u, 2, 3.6) - _ease(u, 4.5, 5.4)
        dx, dy = round(11 * greet), -round(21 * greet)
        smile = 3.7 < u < 5.4
    elif event == "ufo":
        _saucer(c, u)
        ground -= round(19 * (_ease(u, 1.8, 3.3) - _ease(u, 4.35, 5.1)))
        press = _ease(u, 3.3, 4.25) - _ease(u, 4.5, 5.1)
        dx, dy = round(12 * press), -round(7 * press)
        smile = 5.1 < u < 6.4
    elif t >= 24:
        wave = _ease(t, 26.5, 27)
        dx, dy = round(wave * (15 + 3 * sin(16 * t))), -round(wave * 23)
        _burst(c, 124, 55, (t - 24) / 1.3, _GOLD)
        if both_max:
            _dragon(c, t)
    c.ellipse(53, 117, 38, 2, _ROOF["b"])
    _tail(c, x, ground, t, curl)
    c.sprite(x - 22, ground - 28, _BODY, _FUR, 2)
    _face(c, x, ground - 35 + dip, t, level, asleep, smile, 2 if event else 0)
    _paw(c, x + 16, ground - 16, dx, dy)
    if asleep:
        c.sprite(87, 61 - round(4 * sin(3 * t)), ["ccc", "..c", ".c.", "c..", "ccc"], _FUR, 2)
    if event == "butterfly":
        _butterfly(c, u, x + 7, ground - 62 + dip)
    elif event == "snake":
        _snake(c, u)
