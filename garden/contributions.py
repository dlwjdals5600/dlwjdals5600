"""Summarize one batch of calendar days without fetching or storing data."""

from datetime import date


def _daily_counts(days: list[dict]) -> dict[str, int]:
    if not isinstance(days, list):
        raise TypeError("days는 날짜별 기여 목록이어야 합니다.")

    daily = {}
    for number, row in enumerate(days, start=1):
        if not isinstance(row, dict) or "date" not in row or "count" not in row:
            raise ValueError(f"{number}행에 date와 count가 있는 객체가 필요합니다.")
        if row.keys() - {"date", "count", "level"}:
            raise ValueError(f"{number}행에 허용되지 않은 기여 항목이 있습니다.")

        day = row["date"]
        try:
            parsed = date.fromisoformat(day)
        except TypeError, ValueError:
            raise ValueError(f"{number}행의 date는 유효한 YYYY-MM-DD 날짜여야 합니다.") from None
        if day != parsed.isoformat():
            raise ValueError(f"{number}행의 date는 YYYY-MM-DD 형식이어야 합니다.")

        count = row["count"]
        if type(count) is not int or count < 0:
            raise ValueError(f"{number}행의 count는 0 이상의 정수여야 합니다.")
        if day in daily and daily[day] != count:
            raise ValueError(f"{number}행의 count가 같은 날짜의 앞선 건수와 다릅니다.")
        daily[day] = count
    return dict(sorted(daily.items()))


def summarize_contributions(days: list[dict]) -> dict:
    """Return daily counts and yearly and overall totals for the supplied dates only."""
    daily = _daily_counts(days)
    years = {}
    for day, count in daily.items():
        year = years.setdefault(day[:4], {"activeDays": 0, "contributions": 0})
        if count > 0:
            year["activeDays"] += 1
        year["contributions"] += count

    total = {
        "activeDays": sum(year["activeDays"] for year in years.values()),
        "contributions": sum(year["contributions"] for year in years.values()),
    }
    return {"daily": daily, "years": years, "total": total}
