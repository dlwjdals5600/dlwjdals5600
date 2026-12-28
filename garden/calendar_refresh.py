"""Validate complete calendar years before replacing a successful snapshot."""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from typing import Literal

from contributions import summarize_contributions

MAX_ATTEMPTS = 3
type FetchYear = Callable[[date, date], dict | None]


@dataclass(frozen=True)
class CalendarResult:
    status: Literal["ready", "retained", "unavailable"]
    snapshot: dict | None
    attempts: dict[int, int]
    failed_year: int | None = None
    reason: str | None = None


def _checked_year(response: dict | None, first: date, last: date) -> dict:
    if not isinstance(response, dict) or response.get("complete") is not True:
        raise ValueError("연도별 응답이 누락되거나 불완전합니다.")
    if response.get("errors"):
        raise ValueError("조회 응답에 오류가 있습니다.")
    if response.keys() - {"complete", "totalContributions", "days", "errors"}:
        raise ValueError("공개 범위를 확인한 연도별 항목만 사용할 수 있습니다.")
    rows = response.get("days")
    if not isinstance(rows, list) or not rows:
        raise ValueError("날짜별 기록이 없습니다.")
    summary = summarize_contributions(rows)
    daily = summary["daily"]

    # T-01 has already validated and deduplicated the dates. Exact cardinality
    # inside a closed interval proves coverage, including leap days.
    lower, upper = first.isoformat(), last.isoformat()
    if any(not lower <= day <= upper for day in daily):
        raise ValueError("조회 범위를 벗어난 날짜가 있습니다.")
    if len(daily) != (last - first).days + 1:
        raise ValueError("조회 기간에 빠진 날짜가 있습니다.")
    total = response.get("totalContributions")
    if type(total) is not int or total != summary["total"]["contributions"]:
        raise ValueError("날짜별 건수와 응답 합계를 대조할 수 없습니다.")
    return summary


def refresh_calendar(
    start: date, end: date, fetch: FetchYear, *, previous: dict | None = None
) -> CalendarResult:
    """Fetch inclusive slices from a public-only source, retaining the last good snapshot.

    The source reports failures as None, OSError, ValueError or RuntimeError.
    Pass the previous successful snapshot for the same account and start date.
    The caller owns persistence. No partial result is returned on failure.
    """
    if type(start) is not date or type(end) is not date or start > end:
        raise ValueError("가입일과 기준일을 확인하세요.")
    prior = previous["daily"] if previous is not None else {}
    if previous is not None and (
        not prior or min(prior) != start.isoformat() or max(prior) > end.isoformat()
    ):
        raise ValueError("이전 정상본의 조회 기간을 포함해야 합니다.")

    daily, years, attempts = {}, {}, {}
    total = {"activeDays": 0, "contributions": 0}
    for year in range(start.year, end.year + 1):
        first = max(start, date(year, 1, 1))
        last = min(end, date(year, 12, 31))
        pending = None
        for attempt in range(1, MAX_ATTEMPTS + 1):
            attempts[year] = attempt
            try:
                response = fetch(first, last)
            except OSError, ValueError, RuntimeError:
                # Keep the source's error text out of the result and logs.
                reason = "조회 요청에 실패했습니다."
                pending = None
                continue
            try:
                summary = _checked_year(response, first, last)
            except ValueError as error:
                reason = str(error)
                pending = None
                continue

            current = summary["daily"]
            if pending == current or not any(n < prior.get(day, 0) for day, n in current.items()):
                break
            pending = current
            reason = "감소한 기여 수를 재확인하지 못했습니다."
        else:
            status = "retained" if previous is not None else "unavailable"
            return CalendarResult(status, previous, attempts, year, reason)

        daily.update(current)
        counts = summary["total"]
        scene = "active" if counts["activeDays"] else "rest"
        years[f"{year:04d}"] = {**counts, "scene": scene}
        for key in total:
            total[key] += counts[key]

    return CalendarResult("ready", {"daily": daily, "years": years, "total": total}, attempts)
