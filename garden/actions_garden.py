"""GitHub Actions entry points. The render step never receives a publishing token."""

import base64
import json
import os
import sys
import time
from datetime import datetime
from hashlib import sha256
from http.client import HTTPException, HTTPSConnection
from pathlib import Path
from types import SimpleNamespace

from garden_film import film_input
from garden_media import MAX_BYTES, validate_media
from garden_story import EVENTS, demo
from preview_garden import build_preview
from public_github import _collect, _get, _report
from publish_garden import BRANCH, NAMES, Publisher, blob_id, marker, public_check, require
from refresh_garden import KST, _choice, slot_start

REFERENCE = (
    "ccfaba26303591de6d0a4bda519f4d1eea496102ec84ed593d679219120d329a",
    "b1048f3900b7ef7c999c68a91c561b16996ca0f251d3f2a16156600eebb1646d",
)
REF = "git/refs/heads/" + BRANCH
# GitHub supplies the matching UTC cron expression, even when a runner starts late.
SCHEDULES = {
    "17 15,17,19 * * *": 0,
    "17 21,23,1 * * *": 6,
    "17 3,5,7 * * *": 12,
    "17 9,11,13 * * *": 18,
}


def read_state(message):
    slot = marker(message)
    events = [s[15:] for s in message.splitlines() if s.startswith("Garden-Events: ")]
    require(len(events) == 1, "missing event history")
    pair = tuple(events[0].split(","))
    require(pair in EVENTS, "unknown events")
    return slot, pair


def pick(slot, last, pair):
    key = slot.strftime("%Y%m%d%H")
    require(key >= last, "older slot")
    if key == last:
        return "duplicate", EVENTS.index(tuple(pair))
    return "publish", _choice(slot, {"events": pair})


def get_public(host, path):
    for attempt in range(3):
        try:
            return _get(host, path)
        except OSError, HTTPException:
            if attempt == 2:
                raise
            time.sleep(2**attempt)


def live(login, when):
    identity = sha256(("github:" + os.environ["GITHUB_REPOSITORY_OWNER_ID"]).encode()).hexdigest()
    story, audit, _ = _collect(login, when.date(), get_public, identity)
    again, second, _ = _collect(login, when.date(), get_public, identity)
    require(
        story.start == again.start
        and story.end == again.end
        and audit == second
        and story.contributions == again.contributions
        and story.colors == again.colors,
        "public records changed during collection",
    )
    return story, _report(story, audit, when)["total"]


def check_reference():
    gif, png, _ = build_preview(demo("legend"), 1)
    validate_media(gif, png)
    require(tuple(sha256(d).hexdigest() for d in (gif, png)) == REFERENCE, "T-03 mismatch")
    print("GARDEN T-03 v1: both reference files match exactly, 350 frames, 28 seconds")


def current_slot():
    return slot_start(datetime.now(KST))


def media_ids(media):
    require(set(media) == set(NAMES), "media")
    validate_media(*(media[n] for n in NAMES))
    return {name: blob_id(data) for name, data in media.items()}


class Hosted(Publisher):
    def api(self, endpoint, body=None):
        method = "GET"
        headers = {"User-Agent": "github-garden", "Accept": "application/vnd.github+json"}
        if "GARDEN_TOKEN" in os.environ:
            headers["Authorization"] = "Bearer " + os.environ["GARDEN_TOKEN"]
        if body is not None:
            require("GARDEN_TOKEN" in os.environ, "missing write permission")
            require(endpoint in ("git/blobs", "git/trees", "git/commits", REF), "target")
            method = "PATCH" if endpoint == REF else "POST"
            if method == "PATCH":
                require(body.get("force") is False, "force update")
            headers["Content-Type"] = "application/json"
        conn = HTTPSConnection("api.github.com", timeout=45)
        try:
            data = json.dumps(body).encode() if body is not None else None
            conn.request(method, f"/repos/{self.repo}/" + endpoint, data, headers)
            response = conn.getresponse()
            if response.status not in (200, 201):
                raise OSError(f"{method} {endpoint}: HTTP {response.status}")
            return json.loads(response.read())
        finally:
            conn.close()

    def snapshot(self):
        head = self.head()
        commit = self.api("git/commits/" + head)
        require(commit["sha"] == head, "commit")
        tree = commit["tree"]["sha"]
        ids = self.tree(tree)
        if head == self.args.initial_head:
            slot, pair = self.args.initial_slot, EVENTS[self.args.initial_choice]
            require(marker(commit["message"]) == slot, "handover")
        else:
            slot, pair = read_state(commit["message"])
        return head, tree, ids, slot, pair

    def download(self, head, ids):
        media = {}
        for name in NAMES:
            conn = HTTPSConnection("raw.githubusercontent.com", timeout=30)
            try:
                conn.request("GET", f"/{self.repo}/{head}/{name}")
                resp = conn.getresponse()
                require(resp.status == 200, "anonymous download")
                media[name] = resp.read(MAX_BYTES + 1)
            finally:
                conn.close()
        require(media_ids(media) == ids, "published media mismatch")
        return media

    def create_tree(self, ids):
        entries = [{"path": n, "mode": "100644", "type": "blob", "sha": ids[n]} for n in NAMES]
        return self.api("git/trees", {"tree": entries})["sha"]

    def check_slot(self, when, event, cron):
        """Return the only eligible slot, or skip before installing render dependencies."""
        local = when.astimezone(KST)
        slot = slot_start(local)
        key = slot.strftime("%Y%m%d%H")
        if event == "workflow_dispatch":
            return key  # Manual verification may intentionally render a duplicate.
        require(event == "schedule" and cron in SCHEDULES, "unknown schedule")
        if slot.hour != SCHEDULES[cron] or local < slot.replace(minute=17):
            print("GARDEN skipped: outside scheduled slot", key)
            return ""
        head, _, ids, last, pair = self.snapshot()
        action, _ = pick(slot, last, pair)
        if action == "duplicate":
            # Also covers a successful ref update followed by a failed visibility check.
            self.check_public(head, self.download(head, ids))
            print("GARDEN duplicate", key, head, "anonymous GIF and PNG HTTP 200")
            return ""
        return key

    def generate(self, out, verify, *, expected_slot=None):
        now = current_slot()
        if expected_slot is not None:
            require(now.strftime("%Y%m%d%H") == expected_slot, "expired slot before render")
        head, _, ids, last, pair = self.snapshot()
        action, number = pick(now, last, pair)
        manifest = {"base": head, "slot": now.strftime("%Y%m%d%H"), "choice": number}
        out.mkdir(parents=True, exist_ok=False)
        if verify:
            check_reference()
        if action == "publish" or verify:
            story, total = live(self.args.login, now)
            gif, png, summary = build_preview(story, number)
            require(all(summary[k]["value"] == v for k, v in total.items()), "ending totals")
            rendered = dict(zip(NAMES, (gif, png), strict=True))
            manifest["ids"] = media_ids(rendered)
            if verify:
                payload = json.dumps(film_input(story, EVENTS[number])).encode()
                print("GARDEN input", sha256(payload).hexdigest())
            print("GARDEN live: public totals verified twice, 350 frames, 28 seconds, PNG verified")
            print("GARDEN media", manifest["ids"])
            if action == "publish":
                for name, data in rendered.items():
                    (out / name).write_bytes(data)
            else:
                print("GARDEN current input matches earlier output:", manifest["ids"] == ids)
        require(self.head() == head and current_slot() == now, "stale render")
        (out / "manifest.json").write_text(json.dumps(manifest), encoding="utf8")
        print("GARDEN", action, manifest["slot"], head)

    def send_new(self, now, old, remote, number, media, ids):
        for name in NAMES:
            if ids[name] != remote[name]:
                body = {"content": base64.b64encode(media[name]).decode(), "encoding": "base64"}
                require(self.api("git/blobs", body)["sha"] == ids[name], "upload mismatch")
        tree = self.create_tree(ids)
        require(self.tree(tree) == ids, "new tree")
        slot = now.strftime("%Y%m%d%H")
        pair = EVENTS[number]
        msg = (
            f"GitHub Garden · {slot[:8]} {slot[8:]}시 KST · AI 생성 원화 사용"
            f"\n\nGarden-KST: {slot}\nGarden-Events: {','.join(pair)}"
        )
        new = self.api("git/commits", {"tree": tree, "parents": [old], "message": msg})["sha"]
        check = self.api("git/commits/" + new)
        require(
            check["tree"]["sha"] == tree
            and [p["sha"] for p in check["parents"]] == [old]
            and read_state(check["message"]) == (slot, pair),
            "new commit",
        )
        require(self.head() == old and current_slot() == now, "stale publication")
        try:
            self.api(REF, {"sha": new, "force": False})
        except OSError, HTTPException, json.JSONDecodeError:
            pass  # Never repeat a write after an ambiguous response.
        require(self.snapshot() == (new, tree, ids, slot, pair), "confirm commit")
        return new

    def apply(self, out, verify):
        now = current_slot()
        manifest = json.loads((out / "manifest.json").read_bytes())
        head, tree, remote, last, pair = self.snapshot()
        action, number = pick(now, last, pair)
        require(manifest["slot"] == now.strftime("%Y%m%d%H"), "expired slot")
        require(manifest["base"] == head and manifest["choice"] == number, "changed base")
        if action == "duplicate":
            media = self.download(head, remote)
            if verify:
                # Prove write access without moving a ref or creating another version.
                require(self.create_tree(remote) == tree, "write probe")
                print("GARDEN write verified: reproduced existing output tree")
        else:
            media = {n: (out / n).read_bytes() for n in NAMES}
            ids = media_ids(media)
            require(ids == manifest["ids"], "artifact changed")
            head = self.send_new(now, head, remote, number, media, ids)
        self.check_public(head, media)
        print("GARDEN", action, manifest["slot"], head, "anonymous GIF and PNG HTTP 200")

    def check_public(self, head, media):
        require(self.head() == head, "unexpected branch change")
        public_check(self.repo, media)
        require(self.head() == head, "published version changed")


def main():
    mode, folder = sys.argv[1:]
    owner = os.environ["GITHUB_REPOSITORY_OWNER"]
    require(os.environ["GITHUB_REF"] == "refs/heads/main", "ref")
    require(mode in ("check", "render", "publish"), "mode")
    publisher = Hosted(
        SimpleNamespace(
            login=owner,
            initial_head=os.environ["GARDEN_BASE"],
            initial_slot=os.environ["GARDEN_SLOT"],
            initial_choice=int(os.environ["GARDEN_CHOICE"]),
        )
    )
    verify = os.getenv("CHECK_RENDER") == "true"
    if mode == "check":
        slot = publisher.check_slot(
            datetime.now(KST), os.environ["GITHUB_EVENT_NAME"], os.getenv("GARDEN_CRON")
        )
        with Path(os.environ["GITHUB_OUTPUT"]).open("a", encoding="utf8") as output:
            print("slot=" + slot, file=output)
    elif mode == "render":
        publisher.generate(Path(folder), verify, expected_slot=os.environ["GARDEN_EXPECTED_SLOT"])
    else:
        publisher.apply(Path(folder), verify)


if __name__ == "__main__":
    main()
