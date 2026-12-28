"""Local v1 artwork renderer. Only normalized calendar values cross the pipe."""

import json
import os
import shutil
import subprocess
from datetime import date
from pathlib import Path

from garden_story import CITY_LEVELS, DAY_LEVELS, LEGEND_BEATS

RENDERER = Path(__file__).resolve().with_name("renderer")
WIDTH, HEIGHT = 680, 403
STILL_CS = 2686


def node_binary():
    if os.environ.get("GITHUB_ACTIONS") == "true":
        hosted = shutil.which("node.exe")
        if not hosted:
            raise ValueError("GitHub Actions에서 Node.js를 찾을 수 없습니다.")
        return Path(hosted)
    root = Path.home() / ".cache/codex-runtimes/codex-primary-runtime/dependencies/node"
    return root / "bin/node.exe"


def film_input(story, pair):
    years = []
    start = 0
    for i, (key, info) in enumerate(story.years.items()):
        end = start + info["length"]
        first = max(story.start, date(int(key), 1, 1))
        years.append(
            {
                "year": int(key),
                "first": first.isoformat(),
                "begin": story.begins[i],
                "end": LEGEND_BEATS[i][1]
                if story.source == "demo-legend"
                else story.times[end - 1],
                "cells": [
                    [
                        story.contributions[j + 1] - story.contributions[j],
                        story.colors[j],
                        story.times[j],
                    ]
                    for j in range(start, end)
                ],
            }
        )
        start = end
    return {
        "years": years,
        "public": story.source == "public",
        "events": pair,
        "ac": DAY_LEVELS,
        "ct": CITY_LEVELS,
        "still": STILL_CS / 100,
    }


def render_film(story, pair):
    node = node_binary()
    # Only pass the local OS/font paths the renderer needs, never account credentials.
    allowed = {"SYSTEMROOT", "WINDIR", "TEMP", "TMP", "USERPROFILE", "LOCALAPPDATA", "APPDATA"}
    env = {k: v for k, v in os.environ.items() if k.upper() in allowed}
    env["NODE_PATH"] = str(node.parent.parent / "node_modules")
    try:
        result = subprocess.run(
            [node, RENDERER / "render.cjs"],
            cwd=RENDERER,
            env=env,
            input=json.dumps(film_input(story, pair)).encode(),
            capture_output=True,
            timeout=180,
            check=True,
        )
    except OSError, subprocess.SubprocessError:
        raise ValueError(
            "원화 렌더링 실패. 로컬 Node 24.22.3, canvas 0.1.100, 맑은 고딕 및 원화를 확인하세요."
        ) from None
    # A length-prefixed GIF followed by the lossless, full-size ending.
    size = int.from_bytes(result.stdout[:4], "little")
    gif, png = result.stdout[4 : 4 + size], result.stdout[4 + size :]
    if not (
        gif.startswith(b"GIF89a")
        and gif.endswith(b";")
        and png.startswith(b"\x89PNG\r\n\x1a\n")
        and png.endswith(b"IEND\xaeB`\x82")
    ):
        raise ValueError("렌더러 결과가 완전하지 않습니다.")
    return gif, png
