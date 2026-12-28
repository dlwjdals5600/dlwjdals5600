"""Read-only public previews, either one-shot or one invocation per KST interval."""

import argparse
import json
import re
import sys
import time
from calendar import monthrange
from datetime import date, datetime
from hashlib import sha256
from html.parser import HTMLParser
from http.client import HTTPException, HTTPSConnection
from pathlib import Path
from tempfile import TemporaryDirectory

from calendar_refresh import MAX_ATTEMPTS
from garden_story import Story
from refresh_garden import KST, BusyError, UpdateError, current, refresh

MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]
LOGIN = re.compile(r"[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}")
MAX_PAGE = 2_000_000


def _check(ok, message="공개 달력의 계정·날짜·표시 형식을 확인하세요."):
    if not ok:
        raise ValueError(message)


def _get(host, path):
    # New HTTPS connection per GET. No credentials, cookies, redirects or proxy sessions.
    connection = HTTPSConnection(host, timeout=20)
    try:
        headers = {
            "User-Agent": "GitHub-Garden-local",
            "Accept-Language": "en-US",
            "Accept": "application/json" if host == "api.github.com" else "text/html",
        }
        if "tab=contributions" in path:
            # GitHub serves the overview shell unless the activity fragment is requested.
            headers["X-Requested-With"] = "XMLHttpRequest"
        connection.request("GET", path, headers=headers)
        response = connection.getresponse()
        if response.status in (502, 503, 504):
            raise ConnectionError("일시적인 공개 조회 실패")
        _check(response.status == 200, f"공개 조회 실패 (HTTP {response.status}).")
        raw = response.read(MAX_PAGE + 1)
        _check(len(raw) <= MAX_PAGE, "공개 응답이 예상 크기를 초과했습니다.")
        return raw.decode("utf-8")
    finally:
        connection.close()


class _Page(HTMLParser):
    """Use the graph's own cell IDs. The page lists weekdays by row, not date."""

    def __init__(self, html):
        super().__init__()
        self.tables = []
        self.cells = {}
        self.tips = {}
        self.labels = []
        self.capture = None
        self.in_graph = False
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = a.get("class", "").split()
        if tag == "table" and "ContributionCalendar-grid" in classes:
            self.in_graph = True
            self.tables.append(a.get("data-hydro-click", ""))
        if self.in_graph and tag == "td" and "data-date" in a:
            key = a.get("id")
            _check(key and key not in self.cells)
            self.cells[key] = (a["data-date"], a.get("data-level"))
        if tag in ("h2", "h3", "h4", "summary", "tool-tip"):
            self.capture = (tag, a, [])

    def handle_data(self, text):
        if self.capture:
            self.capture[2].append(text)

    def handle_endtag(self, tag):
        if tag == "table":
            self.in_graph = False
        if self.capture and self.capture[0] == tag:
            _, a, parts = self.capture
            self.capture = None
            label = " ".join(" ".join(parts).split())
            if tag == "tool-tip":
                key = a.get("for")
                if key in self.cells:
                    _check(key not in self.tips)
                    self.tips[key] = label
            else:
                self.labels.append((tag, a, label))


def parse_year(html, user_id, year):
    page = _Page(html)
    _check(len(page.tables) == 1)
    payload = json.loads(page.tables[0]).get("payload", {})
    _check(payload.get("profile_user_id") == user_id and payload.get("user_id", -1) is None)
    titles = [
        t
        for tag, a, t in page.labels
        if tag == "h2" and a.get("id") == "js-contribution-activity-description"
    ]
    _check(len(titles) == 1)
    title = re.fullmatch(rf"([0-9,]+) contributions? in {year}", titles[0])
    _check(title)
    days = {}
    for key, (stamp, level) in page.cells.items():
        day = date.fromisoformat(stamp)
        _check(day.isoformat() == stamp and day.year == year and day not in days)
        _check(level in ("0", "1", "2", "3", "4"))
        # Cross-check the displayed day, not just the tooltip's position in the DOM.
        label = page.tips.get(key, "")
        tip = re.fullmatch(
            rf"(No|[0-9,]+) contributions? on {MONTHS[day.month - 1]} {day.day}(?:st|nd|rd|th)\.",
            label,
        )
        _check(tip)
        count = 0 if tip[1] == "No" else int(tip[1].replace(",", ""))
        _check((count == 0) == (level == "0"))
        days[day] = (count, int(level))
    _check(len(days) == (date(year + 1, 1, 1) - date(year, 1, 1)).days)
    _check(
        sum(n for n, _ in days.values()) == int(title[1].replace(",", "")),
        "날짜별 합계와 GitHub 연간 합계가 다릅니다.",
    )
    return days


def parse_activity(html, month):
    """Count only top-level public activity headings, excluding per-repository rollups."""
    section = False
    found = False
    total = 0
    for tag, attrs, text in _Page(html).labels:
        if tag == "h2" and text == "Contribution activity":
            section = True
            continue
        if not section:
            continue
        if tag == "h3" and (not found or re.fullmatch(r"[A-Za-z]+ [0-9]{4}", text)):
            _check(
                not found and text == f"{MONTHS[month.month - 1]} {month.year}",
                "활동 월이 일치하지 않습니다.",
            )
            found = True
            continue
        classes = attrs.get("class", "").split()
        if not (
            (tag == "summary" and "width-full" in classes)
            or (tag == "h4" and "text-normal" in classes)
        ):
            continue
        _check(
            found and not re.search(r"\b(private|restricted|internal)\b", text, re.IGNORECASE),
            "공개 여부를 확인할 수 없는 활동이 있습니다.",
        )
        if text == "Joined GitHub":
            total += 1
            continue
        item = re.match(
            r"^(?:Created|Opened|Reviewed) ([\d,]+|their first|a|an) (?:other )?"
            r"(?:commits?|repositor(?:y|ies)|issues?|pull requests?)(?: |$)",
            text,
        )
        _check(item, "공개 활동의 종류를 확인할 수 없습니다.")
        total += int(item[1].replace(",", "")) if item[1][0].isdigit() else 1
    _check(found, "공개 활동 월이 없습니다.")
    return total


def _collect(login, today, get, expected_profile=None):
    _check(LOGIN.fullmatch(login), "GitHub 계정 이름을 확인하세요.")
    user = json.loads(get("api.github.com", f"/users/{login}"))
    _check(user["login"].casefold() == login.casefold() and user["type"] == "User")
    _check(type(user["id"]) is int and user["id"] > 0)
    profile = sha256(f"github:{user['id']}".encode()).hexdigest()
    _check(expected_profile is None or profile == expected_profile, "계정 식별자가 바뀌었습니다.")
    start = date.fromisoformat(user["created_at"][:10])
    _check(date(2007, 1, 1) <= start <= today)
    years, audit = {}, {}
    for year in range(start.year, today.year + 1):
        first, last = max(start, date(year, 1, 1)), min(today, date(year, 12, 31))
        calendar = get("github.com", f"/users/{login}/contributions?from={first}&to={last}")
        days = parse_year(calendar, user["id"], year)
        rows, months = [], {}
        for day, (count, level) in sorted(days.items()):
            if not first <= day <= last:
                _check(count == 0, "가입 전 또는 기준일 이후의 활동이 있습니다.")
                continue
            rows.append({"date": day.isoformat(), "count": count, "level": level})
            if count:
                month = day.replace(day=1)
                months[month] = months.get(month, 0) + count
        for month, expected in months.items():
            end = min(today, month.replace(day=monthrange(year, month.month)[1]))
            page = get(
                "github.com",
                f"/{login}?action=show&controller=profiles&from={month}"
                f"&tab=contributions&to={end}&user_id={login}",
            )
            _check(parse_year(page, user["id"], year) == days, "조회 중 달력이 변경됐습니다.")
            _check(
                parse_activity(page, month) == expected,
                f"{year}년 {month.month}월 공개 활동 합계가 달력과 다릅니다.",
            )
        total = sum(months.values())
        years[str(year)] = {"complete": True, "totalContributions": total, "days": rows}
        audit[str(year)] = {
            "calendarDays": len(rows),
            "activeDays": sum(row["count"] > 0 for row in rows),
            "contributions": total,
            "matchedActiveMonths": len(months),
        }
    story = Story("public", start, today, years)
    _check(len(story.colors) == (today - start).days + 1)
    for key, item in audit.items():
        _check(all(item[k] == story.years[key][k] for k in ("activeDays", "contributions")))
    return story, audit, profile


def collect(login, today, get=_get):
    story, audit, _ = _collect(login, today, get)
    return story, audit


def _local_path(destination, *, reuse=False):
    _check(
        not destination.drive.startswith("\\\\")
        and not destination.is_symlink()
        and not destination.is_junction(),
        "연결 경로나 공유 폴더를 사용할 수 없습니다.",
    )
    destination = destination.resolve()
    _check(
        not destination.drive.startswith("\\\\")
        and (not destination.exists() or (reuse and destination.is_dir()))
        and destination.parent.is_dir(),
        "새 로컬 경로가 필요합니다.",
    )
    ancestors = (destination, *destination.parents)
    _check(
        Path(__file__).resolve().parent not in ancestors
        and not any((p / ".git").exists() for p in ancestors),
        "실제 기록은 Git 저장소 밖에 저장하세요.",
    )
    if reuse and destination.exists():
        _check(
            (destination / ".garden.lock").is_file() or not any(destination.iterdir()),
            "갱신 전용 폴더가 필요합니다.",
        )
    return destination


def _report(story, audit, when):
    return {
        "source": "github.com (logged out, no token or cookies)",
        "checks": [
            "profile ID",
            "daily cells and annual total",
            "public activity for every active month",
            "rendered summary",
        ],
        "from": story.start.isoformat(),
        "through": story.end.isoformat(),
        "checkedAtKST": when.isoformat(timespec="seconds"),
        "years": audit,
        "total": {
            key: sum(year[key] for year in audit.values())
            for key in ("activeDays", "contributions")
        },
    }


def _history(story, end):
    # Compare the previous date range without persisting any daily rows.
    _check(story.start <= end <= story.end, "이전 기록과 조회 기간이 다릅니다.")
    length = (end - story.start).days + 1
    return sha256(json.dumps(story.contributions[: length + 1]).encode()).hexdigest()


def update(login, destination, now, get=_get):
    """Check an existing slot before any HTTP request. No scheduler or remote writes."""
    _check(now.utcoffset() is not None and LOGIN.fullmatch(login))
    root = _local_path(destination, reuse=True)
    when = now.astimezone(KST)
    transport = "anonymous" if get is _get else "injected"
    account = sha256(f"{transport}:{login.casefold()}".encode()).hexdigest()

    def read(host, path):
        for attempt in range(MAX_ATTEMPTS):
            try:
                return get(host, path)
            except OSError, HTTPException:
                if attempt + 1 == MAX_ATTEMPTS:
                    raise UpdateError("공개 조회 실패. 이전 정상본을 유지합니다.") from None
                time.sleep(0.25 * (2**attempt))

    def load(prior):
        expected = prior["profile"] if prior else None
        story, audit, profile = _collect(login, when.date(), read, expected)
        history = _history(story, story.end)
        if prior:
            _check(prior["from"] == story.start.isoformat(), "가입일이 다릅니다.")
            if prior["history"] != _history(story, date.fromisoformat(prior["through"])):
                # A correction (including redistributed contributions) needs a second read.
                check, _, _ = _collect(login, when.date(), read, profile)
                _check(
                    check.start == story.start
                    and check.contributions == story.contributions
                    and check.colors == story.colors,
                    "공개 기록 정정을 재확인하지 못했습니다.",
                )
        report = _report(story, audit, when)
        if transport == "injected":
            report["source"] = "injected test responses"
        return story, {
            **report,
            "transport": transport,
            "account": account,
            "profile": profile,
            "history": history,
        }

    return refresh(root, when, "public", load, account=account)


def generate(login, destination, now, get=_get):
    destination = _local_path(destination)
    when = now.astimezone(KST)
    story, audit = collect(login, when.date(), get)
    with TemporaryDirectory(dir=destination.parent) as work:
        store = Path(work) / "garden"
        status, result = refresh(store, when, "public", lambda: story)
        _check(status == "updated" and current(store) == result)
        summary = json.loads((result.path / "summary.json").read_bytes())
        report = _report(story, audit, when)
        for key in ("activeDays", "contributions"):
            _check(report["total"][key] == summary[key]["value"], "엔딩과 연도별 합계가 다릅니다.")
        report.update(slot=result.state["slot"], sha256=result.state["sha256"])
        (store / "verification.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        _check(not destination.exists(), "기존 출력은 유지합니다.")
        store.rename(destination)
    return destination / result.path.name


def main():
    parser = argparse.ArgumentParser(description="GitHub 공개 달력으로 로컬 미리보기 생성")
    parser.add_argument("--refresh", action="store_true", help="전용 폴더의 현재 KST 회차만 갱신")
    parser.add_argument("login")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        if args.refresh:
            status, result = update(args.login, args.output, datetime.now(KST))
            print(
                json.dumps(
                    {
                        "status": status,
                        "slot": result.state["slot"],
                        "path": str(result.path),
                        "damaged": result.damaged,
                    }
                )
            )
            return 0
        path = generate(args.login, args.output, datetime.now(KST))
    except BusyError:
        print("busy · 다른 갱신이 실행 중입니다.", file=sys.stderr)
        return 3
    except UpdateError as error:
        print(error, file=sys.stderr)
        return 2
    except ValueError, KeyError, TypeError, AttributeError, OSError, HTTPException, RecursionError:
        print(
            "공개 범위·날짜·합계 또는 출력 경로를 확인하세요. 새 결과를 확정하지 않았습니다.",
            file=sys.stderr,
        )
        return 2
    print(path / "index.html")
    return 0


if __name__ == "__main__":
    sys.exit(main())
