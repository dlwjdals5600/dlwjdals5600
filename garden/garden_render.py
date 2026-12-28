"""Compose a Seoul skyline, two independent goals and a Sunday-first calendar."""

from datetime import date

from garden_canvas import HEIGHT, SKY_HEIGHT, WIDTH, Canvas
from garden_cat import draw_cat
from garden_city import draw_city

INK = "#11152e"
PANEL = "#242345"
MINT = "#72f4bc"
BLUE = "#82dfff"
GOLD = "#ffdc7c"
WHITE = "#fff5e4"
FADED = "#adafd6"
TRACK = "#414065"
CELLS = ("#292d4c", "#235e68", "#278781", "#45c691", "#a0f495")
MONTHS = ("JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC")


def cell(day):
    first = date(day.year, 1, 1)
    offset = (first.weekday() + 1) % 7 + (day - first).days
    week, row = divmod(offset, 7)
    return 24 + 7 * week, 194 + 7 * row


def _calendar(c, story, frame):
    year = frame.today.year
    c.rect(0, 180, WIDTH, HEIGHT - 180, INK)
    for month, label in enumerate(MONTHS, 1):
        x, _ = cell(date(year, month, 1))
        c.text(x, 184, label, FADED)
    for i, label in enumerate("SMTWTFS"):
        if i % 2 == 0:
            c.text(11, 194 + i * 7, label, FADED)
    first = date(year, 1, 1)
    start = max(0, (first - story.start).days)
    offset = (first.weekday() + 1) % 7 + max(0, (story.start - first).days)
    for i in range(start, frame.position):
        week, row = divmod(offset + i - start, 7)
        x, y = 24 + 7 * week, 194 + 7 * row
        c.rect(x, y, 6, 6, CELLS[story.colors[i]])
        if i + 1 == frame.position and frame.when < 2400:
            c.rect(x + 2, y + 2, 2, 2, WHITE)


def _meter(c, x, label, unit, goal, accent, reward, when):
    top = goal.target is None
    if top:
        accent = GOLD
    c.text(x, 144, label, accent)
    c.text(x + 22, 144, f"LV.{goal.level}", WHITE)
    amount = str(goal.value)
    scale = 2 if len(amount) <= 7 else 1
    right = x + 184
    c.text(right - 10, 144, unit, FADED)
    digits = right - 16 - len(amount) * 6 * scale
    c.text(digits - 23, 144, "활동" if unit == "일" else "기여", FADED)
    c.text(digits, 147 - 3 * scale, amount, WHITE, scale)
    if when < 2400:
        return
    c.rect(x, 159, 184, 4, TRACK)
    fraction = min(100, max(0, when - 2500)) / 100
    progress = 1 if top else goal.value / goal.target
    length = min(184 if top else 183, round(184 * fraction * progress))
    c.rect(x, 159, length, 4, accent)
    if 2500 < when < 2600 and length:
        c.rect(x + length - 1, 158, 1, 6, WHITE)
    if top:
        c.text(x, 167, "MAX", accent)
        c.text(right - (38 if unit == "일" else 24), 167, reward, accent)
    else:
        c.text(x, 167, f"LV.{goal.level + 1} / {goal.target}{unit}", FADED)
        left = str(goal.remaining)
        c.text(right - 30 - len(left) * 6, 167, left + unit + " 남음", accent)


def _dashboard(c, story, frame):
    c.bottom = HEIGHT
    c.rect(0, SKY_HEIGHT, WIDTH, 44, PANEL)
    c.rect(207, 141, 1, 34 if frame.when >= 2400 else 14, TRACK)
    _meter(c, 14, "잔디", "일", frame.grass, MINT, "황금 새싹", frame.when)
    _meter(c, 218, "도시", "건", frame.city, BLUE, "하늘섬", frame.when)
    if frame.when < 2400:
        first = date(frame.today.year, 1, 1)
        day = (frame.today - first).days + int(bool(frame.position))
        length = (date(frame.today.year, 12, 31) - first).days + 1
        c.text(14, 164, f"{frame.today.year:04d}", WHITE)
        c.rect(48, 166, 354, 3, TRACK)
        c.rect(48, 166, round(354 * day / length), 3, MINT)
    _calendar(c, story, frame)


def render(story, frame, palette, opening=None):
    c = Canvas(palette)
    t = frame.when / 100
    weeks = story.weeks(frame.position)
    draw_city(c, t, frame.city.level, weeks, weeks[-1][0], frame.both_max)
    rest = story.years[f"{frame.today.year:04d}"]["scene"] == "rest"
    draw_cat(c, t, frame.grass.level, frame.grass.value > 0, rest, frame.event, frame.both_max)
    if t >= 27:
        x, y = int(280 - 205 * (t - 27)), int(3 + 39 * (t - 27))
        c.line(x, y, x + 35, y - 7, GOLD)
        c.rect(x - 2, y, 5, 1, WHITE)
        c.rect(x, y - 2, 1, 5, WHITE)
    if frame.when >= 2760 and opening is not None:
        # Return the skyline to moonlight in a stepped pixel wipe. Keep final totals visible.
        for y in range(SKY_HEIGHT):
            cut = min(WIDTH, round(WIDTH * (frame.when - 2752) / 40) + (y // 6 % 3 - 1) * 5)
            i = y * WIDTH
            c.pixels[i : i + cut] = opening[i : i + cut]
    badge = "PUBLIC" if story.source == "public" else "DEMO"
    c.rect(6, 5, 105, 13, INK)
    c.text(10, 8, badge, GOLD if badge == "DEMO" else MINT)
    c.text(48, 8, frame.today.isoformat(), WHITE)
    _dashboard(c, story, frame)
    return c
