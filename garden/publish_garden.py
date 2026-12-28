"""Publish a verified KST slot to the profile's two-file garden-output branch."""

import argparse
import base64
import hashlib
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime
from http.client import HTTPException, HTTPSConnection
from pathlib import Path

from garden_media import MAX_BYTES, validate_media
from public_github import LOGIN, update
from refresh_garden import KST, VERSION, BusyError, _exclusive, _verified, current, slot_start

BRANCH = "garden-output"
NAMES = ("garden.gif", "garden.png")
SHA = re.compile("[0-9a-f]{40}")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def validate_slot(key):
    require(isinstance(key, str) and re.fullmatch("[0-9]{8}(00|06|12|18)", key), "slot format")
    datetime.strptime(key, "%Y%m%d%H")


def marker(message):
    keys = [s for s in message.splitlines() if s.startswith("Garden-KST:")]
    require(len(keys) == 1 and keys[0].startswith("Garden-KST: "), "slot marker")
    key = keys[0][12:]
    validate_slot(key)
    return key


def blob_id(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def validate_files(files):
    require(isinstance(files, dict) and set(files) == set(NAMES), "unexpected paths")
    for sha in files.values():
        require(isinstance(sha, str) and SHA.fullmatch(sha), "invalid blob")


def check_base(store, key, ids):
    validate_slot(key)
    candidates = [p for p in store.glob(f"run-{key}-*") if VERSION.fullmatch(p.name)]
    require(len(candidates) == 1, "unknown remote base")
    version = candidates[0]
    require(_verified(version, VERSION.fullmatch(version.name)), "damaged base")
    for name in NAMES:
        require(blob_id((version / name).read_bytes()) == ids[name], "base mismatch")


def plan(slot, local_files, remote_slot, remote_files):
    validate_slot(slot)
    validate_slot(remote_slot)
    validate_files(local_files)
    validate_files(remote_files)
    require(slot >= remote_slot, "older slot")
    if slot == remote_slot:
        require(local_files == remote_files, "slot conflict")
        return "duplicate"
    return "unchanged" if local_files == remote_files else "publish"


class Publisher:
    def __init__(self, args):
        require(LOGIN.fullmatch(args.login) and SHA.fullmatch(args.initial_head), "target")
        validate_slot(args.initial_slot)
        self.args = args
        self.repo = f"{args.login}/{args.login}"
        self.stage = "preflight"

    def api(self, endpoint, body=None):
        # Only the GitHub CLI reads its existing login. No tokens in arguments or logs.
        cmd = [str(self.args.gh), "api", "--hostname", "github.com"]
        url = f"repos/{self.repo}" + ("/" + endpoint if endpoint else "")
        if endpoint == "user":
            url = "user"
        data = None
        if body is not None:
            ref = "git/refs/heads/" + BRANCH
            require(endpoint in ("git/blobs", "git/trees", "git/commits", ref), "write target")
            method = "PATCH" if endpoint == ref else "POST"
            if method == "PATCH":
                require(body.get("force") is False, "force update")
            cmd.extend(["--method", method, "--input", "-"])
            data = json.dumps(body).encode()
        cmd.append(url)
        env = {
            k: v
            for k, v in os.environ.items()
            if k.upper()
            not in (
                "GH_TOKEN",
                "GITHUB_TOKEN",
                "GH_ENTERPRISE_TOKEN",
                "GITHUB_ENTERPRISE_TOKEN",
                "GH_DEBUG",
                "GH_HOST",
                "GH_REPO",
                "GH_FORCE_TTY",
            )
        }
        env.update(GH_PROMPT_DISABLED="1", GH_NO_UPDATE_NOTIFIER="1", GIT_TERMINAL_PROMPT="0")
        proc = subprocess.run(
            cmd,
            check=False,
            input=data,
            capture_output=True,
            timeout=90,
            env=env,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        if proc.returncode:
            raise OSError("GitHub API")
        return json.loads(proc.stdout)

    def head(self):
        ref = self.api("git/ref/heads/" + BRANCH)
        require(
            ref["ref"] == "refs/heads/" + BRANCH and ref["object"]["type"] == "commit",
            "branch identity",
        )
        return ref["object"]["sha"]

    def tree(self, sha):
        tree = self.api("git/trees/" + sha)
        require(tree["sha"] == sha and not tree["truncated"] and len(tree["tree"]) == 2, "tree")
        files = {
            e["path"]: e["sha"]
            for e in tree["tree"]
            if e["type"] == "blob" and e["mode"] == "100644"
        }
        validate_files(files)
        return files

    def inspect(self, head):
        commit = self.api("git/commits/" + head)
        require(commit["sha"] == head, "commit")
        slot = (
            self.args.initial_slot if head == self.args.initial_head else marker(commit["message"])
        )
        return slot, self.tree(commit["tree"]["sha"])

    def send(self, snapshot, old, remote, media, ids, report):
        slot = snapshot.latest
        self.stage = "upload"
        for name, data in media.items():
            if remote[name] != ids[name]:
                blob = self.api(
                    "git/blobs", {"content": base64.b64encode(data).decode(), "encoding": "base64"}
                )
                require(blob["sha"] == ids[name], "uploaded bytes")
        entries = [{"path": n, "mode": "100644", "type": "blob", "sha": ids[n]} for n in NAMES]
        tree = self.api("git/trees", {"tree": entries})["sha"]
        require(self.tree(tree) == ids, "new tree")
        msg = (
            f"GitHub Garden · {slot[:8]} {slot[8:]}시 KST · {self.args.login} · AI 생성 원화 사용"
            f"\n\nGarden-KST: {slot}"
        )
        new = self.api("git/commits", {"message": msg, "tree": tree, "parents": [old]})["sha"]
        check = self.api("git/commits/" + new)
        require(
            check["tree"]["sha"] == tree
            and [x["sha"] for x in check["parents"]] == [old]
            and marker(check["message"]) == slot,
            "commit mismatch",
        )
        self.stage = "switch"
        require(
            self.head() == old and current(self.args.store, for_update=True) == snapshot,
            "local or remote version changed",
        )
        require(real_slot() == slot, "slot ended")
        report["proposed"] = new
        # This commit has exactly the observed parent. Reject divergent tips on the server.
        try:
            self.api("git/refs/heads/" + BRANCH, {"sha": new, "force": False})
        except OSError, subprocess.TimeoutExpired, json.JSONDecodeError:
            report["ambiguousResponse"] = True
        require(self.head() == new and self.inspect(new) == (slot, ids), "confirm remote tip")
        return new

    def run(self, report):
        self.stage = "repository"
        user = self.api("user")
        repo = self.api("")
        require(
            user["login"] == self.args.login
            and user["id"] == repo["owner"]["id"]
            and repo["full_name"] == self.repo
            and repo["visibility"] == "public"
            and repo["default_branch"] == "main"
            and repo["permissions"]["push"]
            and not repo["archived"],
            "repository",
        )
        old = self.head()
        remote_slot, remote = self.inspect(old)
        report.update(before=old, remoteSlot=remote_slot)
        self.stage = "collect"
        at = datetime.now(KST)
        slot = slot_start(at).strftime("%Y%m%d%H")
        require(slot >= remote_slot, "clock behind remote")
        prior = current(self.args.store, for_update=True)
        require(prior.path and not prior.damaged and prior.latest >= remote_slot, "local history")
        check_base(self.args.store, remote_slot, remote)
        status, snapshot = update(self.args.login, self.args.store, at)
        require(
            status in ("duplicate", "updated") and snapshot.latest == slot and not snapshot.damaged,
            "unverified result",
        )
        proof = json.loads((snapshot.path / "verification.json").read_bytes())
        require(
            proof["transport"] == "anonymous"
            and proof["through"] == at.date().isoformat()
            and proof["slot"] == snapshot.state["slot"],
            "source",
        )
        self.stage = "verify"
        media = {n: (snapshot.path / n).read_bytes() for n in NAMES}
        validate_media(*[media[n] for n in NAMES])
        ids = {n: blob_id(d) for n, d in media.items()}
        for n, d in media.items():
            require(hashlib.sha256(d).hexdigest() == snapshot.state["sha256"][n], "changed media")
        action = plan(slot, ids, remote_slot, remote)
        report.update(
            slot=slot,
            local=status,
            action=action,
            completed=snapshot.state["completedSlots"],
            events=snapshot.state["events"],
            files=ids,
        )
        new = old
        if action == "publish":
            new = self.send(snapshot, old, remote, media, ids, report)
        report["after"] = new
        self.stage = "duplicate"
        before = {
            p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in snapshot.path.iterdir()
        }
        require(len(before) == 6 and real_slot() == slot, "replay prerequisites")
        again, same = update(self.args.login, self.args.store, datetime.now(KST))
        after = {
            p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in snapshot.path.iterdir()
        }
        require(
            again == "duplicate" and same == snapshot and before == after, "duplicate changed files"
        )
        active = self.head()
        current_slot, current_files = self.inspect(active)
        require(
            active == new
            and plan(slot, ids, current_slot, current_files) in ("duplicate", "unchanged"),
            "replay changed remote",
        )
        report.update(replay=again, sameFiles=True, sameHead=True)
        self.stage = "public"
        report["anonymous"] = public_check(self.repo, media)
        self.stage = "complete"


def real_slot():
    return slot_start(datetime.now(KST)).strftime("%Y%m%d%H")


def public_check(repo, media):
    results = {}
    for attempt, delay in enumerate((0, 35, 285), 1):
        if delay:
            time.sleep(delay)
        for name in NAMES:
            if name in results:
                continue
            con = HTTPSConnection("raw.githubusercontent.com", timeout=25)
            try:
                con.request(
                    "GET",
                    f"/{repo}/{BRANCH}/{name}",
                    headers={"User-Agent": "Garden-verify", "Cache-Control": "no-cache"},
                )
                response = con.getresponse()
                content = response.read(MAX_BYTES + 1)
                mime = response.getheader("Content-Type", "").split(";")[0]
                if (
                    response.status == 200
                    and mime == "image/" + name.split(".")[1]
                    and content == media[name]
                ):
                    results[name] = {
                        "status": 200,
                        "type": mime,
                        "attempt": attempt,
                        "sha256": hashlib.sha256(content).hexdigest(),
                    }
            except OSError, HTTPException:
                pass
            finally:
                con.close()
        if len(results) == 2:
            return results
    raise ValueError("anonymous file check")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--login", required=True)
    parser.add_argument("--gh", type=Path, required=True)
    parser.add_argument("--store", type=Path, required=True)
    parser.add_argument("--initial-head", required=True)
    parser.add_argument("--initial-slot", required=True)
    args = parser.parse_args()
    require(
        args.gh.is_absolute()
        and args.gh.is_file()
        and args.store.is_dir()
        and args.store.resolve() == args.store
        and not args.store.is_junction(),
        "paths",
    )
    publisher = Publisher(args)
    started = datetime.now(KST)
    report = {"start": started.isoformat(), "branch": BRANCH}
    records = args.store / "publish"
    records.mkdir(exist_ok=True)
    require(not records.is_junction() and not records.is_symlink(), "records")
    try:
        with _exclusive(records):
            publisher.run(report)
        code = 0
    except BusyError:
        code = 3
    except (
        ValueError,
        TypeError,
        KeyError,
        OSError,
        HTTPException,
        subprocess.SubprocessError,
        RecursionError,
        AttributeError,
        OverflowError,
    ) as exc:
        report["error"] = type(exc).__name__
        code = 2
    report.update(stage=publisher.stage, exitCode=code, finish=datetime.now(KST).isoformat())
    with (records / f"{started:%Y%m%d-%H%M%S-%f}-{os.getpid()}.json").open(
        "x", encoding="utf8"
    ) as log:
        json.dump(report, log, indent=2)
    if sys.stdout:
        print(json.dumps(report))
    return code


if __name__ == "__main__":
    sys.exit(main())
