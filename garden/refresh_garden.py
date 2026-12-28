"""Local six-hour updates. A complete, immutable directory is the commit record."""

import argparse
import json
import os
import re
import stat
import sys
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

from garden_media import MAX_BYTES, validate_media
from garden_result import result_html
from garden_story import EVENTS, demo, public_input
from preview_garden import build_preview

KST = timezone(timedelta(hours=9), "KST")
VERSION = re.compile(r"run-([0-9]{8}(?:00|06|12|18))-([0-9a-f]{64})")
FILES = ("garden.gif", "garden.png", "summary.json", "index.html")
AUDIT = "verification.json"


def slot_start(when: datetime) -> datetime:
    if when.utcoffset() is None:
        raise ValueError("시간대가 필요합니다.")
    local = when.astimezone(KST)
    return local.replace(hour=local.hour // 6 * 6, minute=0, second=0, microsecond=0)


def _choice(slot, previous):
    # Preserve T-03's six pair IDs. Even after a skipped run, avoid a reversed repeat.
    number = (slot.date() - date(1970, 1, 1)).days * 4 + slot.hour // 6
    index = number % len(EVENTS)
    if previous and set(EVENTS[index]) == set(previous["events"]):
        index = (index + 1) % len(EVENTS)
    return index


class BusyError(Exception):
    """A different process owns this local store."""


class UpdateError(ValueError):
    """Only fixed, safe messages reach the CLI."""


@contextmanager
def _exclusive(root):
    root.mkdir(exist_ok=True)
    lock = root / ".garden.lock"
    if root.is_symlink() or root.is_junction() or lock.is_symlink():
        raise ValueError("연결 경로에는 저장하지 않습니다.")
    # Never unlink the lock file. Closing the handle, including on process death,
    # releases the OS lock without racing another process opening the same file.
    with lock.open("a+b") as handle:
        handle.seek(0)
        try:
            if os.name == "nt":
                import msvcrt

                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl

                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError, PermissionError:
            raise BusyError from None
        yield


def _json(data):
    return (json.dumps(data, indent=2) + "\n").encode()


def _verified(folder, version):
    """The directory seals state.json, which seals the exact bytes validated on creation."""
    # Path.is_dir() hides permission and other I/O errors on Python 3.14.
    if not stat.S_ISDIR(folder.stat(follow_symlinks=False).st_mode) or folder.is_junction():
        return None
    for name in (*FILES, "state.json"):
        item = folder / name
        info = item.stat(follow_symlinks=False)
        if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_BYTES:
            return None
    raw = (folder / "state.json").read_bytes()
    if sha256(raw).hexdigest() != version[2]:
        return None
    state = json.loads(raw)
    slot = datetime.fromisoformat(state["slot"])
    if (
        state["ruleVersion"] != 1
        or slot_start(slot).isoformat() != state["slot"]
        or slot.strftime("%Y%m%d%H") != version[1]
        or state["source"] not in ("demo-garden", "demo-legend", "public")
        or tuple(state["events"]) not in EVENTS
        or type(state["completedSlots"]) is not int
        or state["completedSlots"] < 1
        or not isinstance(state["eventCounts"], dict)
        or any(type(n) is not int or n < 1 for n in state["eventCounts"].values())
        or sum(state["eventCounts"].values()) != 2 * state["completedSlots"]
        or not all(1 <= state["peakLevels"][k] <= 6 for k in ("activeDays", "contributions"))
    ):
        return None
    if AUDIT in state["sha256"]:
        info = (folder / AUDIT).stat(follow_symlinks=False)
        if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_BYTES:
            return None
        if sha256((folder / AUDIT).read_bytes()).hexdigest() != state["sha256"][AUDIT]:
            return None
    for name in FILES:
        if sha256((folder / name).read_bytes()).hexdigest() != state["sha256"][name]:
            return None
    return state


@dataclass(frozen=True)
class Snapshot:
    path: Path | None = None
    state: dict | None = None
    latest: str = ""
    damaged: int = 0


def current(root: Path, *, for_update=False) -> Snapshot:
    """Read the newest verified set. Uncommitted work never enters this namespace."""
    if root.is_symlink() or root.is_junction():
        raise UpdateError("저장 폴더의 연결 경로를 확인하세요.")
    versions = sorted((p for p in root.iterdir() if VERSION.fullmatch(p.name)), reverse=True)
    if not versions:
        return Snapshot()
    latest = VERSION.fullmatch(versions[0].name)[1]
    for damaged, folder in enumerate(versions):
        try:
            state = _verified(folder, VERSION.fullmatch(folder.name))
        except FileNotFoundError, ValueError, KeyError, TypeError, RecursionError, OverflowError:
            continue
        except OSError:
            # A transient read failure is sufficient to show an older set, but
            # must not be treated as proof that its counters are safe to advance.
            if for_update:
                raise
            continue
        if state is not None:
            return Snapshot(folder, state, latest, damaged)
    raise UpdateError("정상본이 없습니다. 기존 파일을 보존하고 별도 경로에서 복구하세요.")


def _prepare(story, slot, previous, audit=None):
    choice = _choice(slot, previous)
    try:
        gif, png, summary = build_preview(story, choice)
    except ValueError, OSError:
        raise UpdateError("렌더링 실패. 원화·글꼴·로컬 실행 환경을 확인하세요.") from None
    try:
        validate_media(gif, png)
    except ValueError:
        raise UpdateError("이미지 검사 실패. GIF 재생 정보와 PNG 손상을 확인하세요.") from None
    stamp = slot.isoformat()
    data = {
        "garden.gif": gif,
        "garden.png": png,
        "summary.json": _json(summary),
        "index.html": result_html(summary, stamp).encode(),
    }
    if audit is not None:
        if any(summary[k]["value"] != audit["total"][k] for k in ("activeDays", "contributions")):
            raise UpdateError("공개 달력과 엔딩 합계가 다릅니다.")
        data[AUDIT] = _json({**audit, "slot": stamp})
    counts = previous.get("eventCounts", {}).copy()
    for event in summary["events"]:
        counts[event] = counts.get(event, 0) + 1
    state = {
        "ruleVersion": 1,
        "slot": stamp,
        "source": story.source,
        "events": summary["events"],
        "completedSlots": previous.get("completedSlots", 0) + 1,
        "eventCounts": counts,
        "peakLevels": {
            key: max(previous.get("peakLevels", {}).get(key, 0), summary[key]["level"])
            for key in ("activeDays", "contributions")
        },
        "sha256": {name: sha256(content).hexdigest() for name, content in data.items()},
    }
    data["state.json"] = _json(state)
    return state, data


def _commit(root, before, slot, state, data):
    digest = sha256(data["state.json"]).hexdigest()
    target = root / f"run-{slot:%Y%m%d%H}-{digest}"
    with TemporaryDirectory(dir=root, prefix=".building-") as temp:
        stage = Path(temp) / "set"
        stage.mkdir()
        for name, content in data.items():
            with (stage / name).open("xb") as stream:
                stream.write(content)
                stream.flush()
                os.fsync(stream.fileno())
        if _verified(stage, VERSION.fullmatch(target.name)) != state:
            raise ValueError("저장 중 결과가 손상되었습니다.")
        if current(root, for_update=True) != before or target.exists():
            raise UpdateError("저장 기준이 바뀌었습니다. 현재 회차를 다시 확인하세요.")
        # No separate pointer to rewrite. Readers see the entire set at once.
        stage.rename(target)
    return Snapshot(target, state, slot.strftime("%Y%m%d%H"))


def refresh(root: Path, when: datetime, source: str, load, *, account=None):
    """Hold the lock across eligibility, collection, rendering and commit.

    Account-bound loaders receive the last verified audit and return (story, audit).
    Other loaders take no arguments and return a story as before.
    """
    slot = slot_start(when)
    key = slot.strftime("%Y%m%d%H")
    with _exclusive(root):
        before = current(root, for_update=True)
        previous = before.state or {}
        if previous and previous["source"] != source:
            raise UpdateError("입력 종류마다 별도 저장 폴더를 사용하세요.")
        prior = None
        if previous and AUDIT in previous["sha256"]:
            raw = (before.path / AUDIT).read_bytes()
            if sha256(raw).hexdigest() != previous["sha256"][AUDIT]:
                raise UpdateError("이전 검증 기록이 변경됐습니다.")
            prior = json.loads(raw)
        if previous and (
            (prior is None) != (account is None)
            or (prior is not None and prior["account"] != account)
        ):
            raise UpdateError("계정과 입력 방식마다 별도 저장 폴더를 사용하세요.")
        if key <= before.latest:
            if before.damaged:
                return "recovered", before
            return ("duplicate" if key == before.latest else "stale"), before
        audit = None
        if account is not None:
            story, audit = load(prior)
            if source != "public" or audit["account"] != account:
                raise UpdateError("공개 기록의 계정이 일치하지 않습니다.")
        else:
            try:
                story = load()
            except ValueError, OSError:
                raise UpdateError("입력 오류. 파일 경로와 연도별 기여 기록을 확인하세요.") from None
        if story.source != source:
            raise ValueError("입력 종류가 일치하지 않습니다.")
        state, data = _prepare(story, slot, previous, audit)
        return "updated", _commit(root, before, slot, state, data)


def main(argv=None):
    parser = argparse.ArgumentParser(description="로컬 6시간 회차 갱신 및 정상본 조회")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--demo", choices=("garden", "legend"))
    mode.add_argument("--public", type=Path, help="공개 범위를 확인한 로컬 JSON")
    mode.add_argument("--status", action="store_true", help="가장 최근 정상본 조회")
    parser.add_argument("--at", type=datetime.fromisoformat, help="가상 시각 · UTC 오프셋 포함")
    parser.add_argument("store", type=Path, help="한 입력 전용 로컬 폴더")
    args = parser.parse_args(argv)
    if args.at and not args.demo:
        parser.error("--at은 가상 시연에서만 사용할 수 있습니다.")
    if args.at and args.at.utcoffset() is None:
        parser.error("--at에는 +09:00 또는 Z 등 시간대를 지정하세요.")
    try:
        if args.status:
            result = current(args.store)
            status = "recovered" if result.damaged else "current"
            if not result.path:
                raise UpdateError("아직 완료된 회차가 없습니다.")
        elif args.demo:
            status, result = refresh(
                args.store,
                args.at or datetime.now(KST),
                "demo-" + args.demo,
                lambda: demo(args.demo),
            )
        else:
            status, result = refresh(
                args.store, datetime.now(KST), "public", lambda: public_input(args.public)
            )
    except BusyError:
        print("busy · 다른 갱신이 실행 중입니다.", file=sys.stderr)
        return 3
    except UpdateError as error:
        print(error, file=sys.stderr)
        return 2
    except ValueError, OSError, OverflowError:
        print("저장소 읽기·쓰기 실패. 기존 결과를 유지합니다.", file=sys.stderr)
        return 2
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


if __name__ == "__main__":
    sys.exit(main())
