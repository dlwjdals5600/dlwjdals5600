"""Turn complete, normalized calendar years into a deterministic 28-second timeline."""

import json
from bisect import bisect_left, bisect_right
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import accumulate, permutations
from pathlib import Path
from random import Random

from calendar_refresh import refresh_calendar

DELAY_CS = 8
FRAME_COUNT = 2800 // DELAY_CS
STILL = 2736 // DELAY_CS
GROWTH_FRAMES = 293  # First completed calendar at 23.44 s.
DAY_LEVELS = (0, 30, 100, 200, 365, 730)
CITY_LEVELS = (0, 100, 500, 1000, 3000, 5000)
EVENTS = tuple(permutations(("butterfly", "ufo", "snake"), 2))
# First and last active dates in each year of the T-03 v1 animation, in seconds.
LEGEND_BEATS = (
    (0.84, 4.10),
    (4.42, 7.95),
    (8.28, 11.74),
    (12.04, 14.67),
    (14.95, 17.61),
    (17.93, 22.74),
)


@dataclass(frozen=True)
class Goal:
    value: int
    level: int
    target: int | None

    @property
    def remaining(self):
        return self.target - self.value if self.target else None


def goal(value, levels):
    level = bisect_right(levels, value)
    return Goal(value, level, levels[level] if level < len(levels) else None)


def _unique_fields(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("같은 JSON 항목이 반복되었습니다.")
    return result


def _date(day):
    if isinstance(day, str) and len(day) == 10:
        parsed = date.fromisoformat(day)
        if parsed.isoformat() == day:
            return parsed
    raise ValueError("날짜는 YYYY-MM-DD 형식이어야 합니다.")


def public_input(path):
    """Only accept explicitly reviewed, public-only normalized fields. Never log raw data."""
    try:
        data = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=_unique_fields)
        if (
            not isinstance(data, dict)
            or set(data) != {"source", "publicVerified", "start", "end", "years"}
            or data["source"] != "public"
            or data["publicVerified"] is not True
        ):
            raise ValueError
        start, end = _date(data["start"]), _date(data["end"])
        years = data["years"]
        if not isinstance(years, dict) or set(years) != {
            f"{y:04d}" for y in range(start.year, end.year + 1)
        }:
            raise ValueError
        for section in years.values():
            if (
                not isinstance(section, dict)
                or set(section) != {"complete", "totalContributions", "days"}
                or not isinstance(section["days"], list)
            ):
                raise ValueError
            for row in section["days"]:
                if not isinstance(row, dict) or set(row) not in (
                    {"date", "count"},
                    {"date", "count", "level"},
                ):
                    raise ValueError
    except ValueError, RecursionError:
        raise ValueError("공개 범위 확인 표시와 연도별 입력 형식을 확인하세요.") from None
    if end > date.today():
        raise ValueError("공개 입력의 기준일은 오늘 이후일 수 없습니다.")
    return Story("public", start, end, years)


def demo(name):
    """Entirely synthetic fixtures. A rest year in one, both exact maxima in the other."""
    rng = Random(341)
    if name == "legend":
        # Daily counts only, exported from the synthetic max-time fixture.
        data = json.loads(Path(__file__).with_name("legend_counts.json").read_bytes())
        start, end = date(2021, 1, 1), date(2026, 12, 31)
        counts = [n for year in range(2021, 2027) for n in data[str(year)]]
    elif name == "garden":
        start, end = date(2022, 11, 1), date(2025, 9, 21)
        counts = []
        for i in range((end - start).days + 1):
            day = start + timedelta(days=i)
            active = day.year != 2024 and rng.random() < (0.24 if day.weekday() >= 5 else 0.53)
            counts.append(rng.randint(1, 10) if active and i >= 4 else 0)
    else:
        raise ValueError("가상 자료 이름을 확인하세요.")
    years = {}
    for i, count in enumerate(counts):
        day = (start + timedelta(days=i)).isoformat()
        section = years.setdefault(day[:4], {"complete": True, "totalContributions": 0, "days": []})
        row = {"date": day, "count": count}
        if name == "legend":
            row["level"] = bisect_right((1, 4, 7, 10), count)
        section["days"].append(row)
        section["totalContributions"] += count
    return Story("demo-" + name, start, end, years)


def intensity(count):
    return bisect_right((1, 3, 6, 9), count)


def _timeline(years):
    # Reserve at least one frame per year and distribute the rest half equally,
    # half by active-day share. Reach the last date of every slice before switching.
    if len(years) > GROWTH_FRAMES:
        raise ValueError("28초 안에 모든 연도를 표시할 수 없습니다.")
    total = sum(year["activeDays"] for year in years.values())
    frames = [0]
    cumulative = days = 0
    for i, year in enumerate(years.values(), 1):
        cumulative += year["activeDays"]
        equal = i / len(years)
        weight = (equal + cumulative / total) / 2 if total else equal
        boundary = max(
            len(frames), min(round(weight * GROWTH_FRAMES), GROWTH_FRAMES - len(years) + i)
        )
        span = boundary - len(frames) + 1
        length = year["length"]
        frames.extend(days + (j * length + span - 1) // span for j in range(1, span + 1))
        days += length
    return frames + [days] * (FRAME_COUNT - len(frames))


def _legend_timeline(counts, years):
    # Give equal weight to activity rank and calendar distance. Zero days
    # advance the calendar but never affect either cumulative goal.
    times, begins = [], []
    for info, (first, last) in zip(years.values(), LEGEND_BEATS, strict=True):
        begin = first - 0.16 if times else 0
        begins.append(begin)
        year = counts[len(times) : len(times) + info["length"]]
        active = [i for i, n in enumerate(year) if n]
        if len(active) < 2:
            raise ValueError("최고 단계 시연의 연도별 입력을 확인하세요.")
        rank = 0
        for day, count in enumerate(year):
            if count:
                fraction = 0.5 * (rank / (len(active) - 1)) + 0.5 * day / active[-1]
                when = first + (last - first) * fraction
                rank += 1
            else:
                when = times[-1] if rank else begin
            times.append(when)
    return times, begins


class Story:
    def __init__(self, source, start, end, years):
        result = refresh_calendar(start, end, lambda first, last: years.get(f"{first.year:04d}"))
        if result.status != "ready":
            raise ValueError(f"{result.failed_year}년 입력 오류. {result.reason}")
        self.source, self.start, self.end = source, start, end
        self.years = result.snapshot["years"]
        for year, info in self.years.items():
            lower = max(start, date(int(year), 1, 1))
            upper = min(end, date(int(year), 12, 31))
            info["length"] = (upper - lower).days + 1
        levels = {}
        for section in years.values():
            for row in section["days"]:
                count = row["count"]
                level = row.get("level", intensity(count))
                if (
                    type(level) is not int
                    or not 0 <= level <= 4
                    or (count == 0) != (level == 0)
                    or levels.setdefault(row["date"], level) != level
                ):
                    raise ValueError("날짜별 건수와 색 단계를 확인하세요.")
        daily = result.snapshot["daily"]
        self.colors = [levels[day] for day in daily]
        self.days = list(accumulate((n > 0 for n in daily.values()), initial=0))
        self.contributions = list(accumulate(daily.values(), initial=0))
        if self.contributions[-1] > 999_999_999:
            raise ValueError("화면에 표시할 수 있는 기여 수를 초과했습니다.")
        if source == "demo-legend":
            self.times, self.begins = _legend_timeline(list(daily.values()), self.years)
            self.positions = [
                bisect_right(self.times, i * DELAY_CS / 100) for i in range(FRAME_COUNT)
            ]
        else:
            self.positions = _timeline(self.years)
            self.times = [
                bisect_left(self.positions, i + 1) * DELAY_CS / 100 for i in range(len(daily))
            ]
            self.begins = [0]
            for offset in list(accumulate(y["length"] for y in self.years.values()))[:-1]:
                self.begins.append(self.times[offset])

    def weeks(self, position):
        # Rolling window, newest seven days on the right. The first week has just one day.
        lower = max(0, position - 365)
        weeks = []
        for i in range(52, -1, -1):
            last = max(lower, position - i * 7)
            first = max(lower, last - 7)
            weeks.append(
                (
                    self.days[last] - self.days[first],
                    self.contributions[last] - self.contributions[first],
                )
            )
        return weeks

    def at(self, index, pair):
        when = index * DELAY_CS
        position = self.positions[index]
        today = self.start + timedelta(days=max(0, position - 1))
        if self.source == "demo-legend":
            year = self.start.year + bisect_right(self.begins, when / 100) - 1
            today = max(today, date(year, 1, 1))
        event = None
        if 300 <= when < 1000:
            event = pair[0]
        if 1700 <= when < 2400:
            event = pair[1]
        return Frame(
            when,
            position,
            today,
            event,
            goal(self.days[position], DAY_LEVELS),
            goal(self.contributions[position], CITY_LEVELS),
        )


@dataclass(frozen=True)
class Frame:
    when: int
    position: int
    today: date
    event: str | None
    grass: Goal
    city: Goal

    @property
    def both_max(self):
        return self.grass.target is None and self.city.target is None
