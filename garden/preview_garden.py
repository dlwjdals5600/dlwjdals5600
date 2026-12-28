"""Create one complete local preview set without collecting or publishing records."""

import argparse
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import garden_film
from garden_canvas import HEIGHT, WIDTH, Palette
from garden_codec import encode_gif, encode_png
from garden_render import render
from garden_story import DELAY_CS, EVENTS, FRAME_COUNT, STILL, demo, public_input

MAX_BYTES = 5_000_000


def _goal_info(goal):
    return {
        "level": goal.level,
        "value": goal.value,
        "next": goal.target,
        "remaining": goal.remaining,
    }


def _portable(story, pair):
    palette = Palette()
    opening = None
    frames = []
    for i in range(FRAME_COUNT):
        canvas = render(story, story.at(i, pair), palette, opening)
        if i == 0:
            opening = canvas.pixels
        frames.append(canvas.doubled())

    width, height = WIDTH * 2, HEIGHT * 2
    colors = palette.rgb()
    gif = encode_gif(width, height, frames, colors, DELAY_CS)
    return gif, encode_png(width, height, frames[STILL], colors)


def build_preview(story, slot, *, portable=False):
    """Build a matched set without writing it or selecting a destination."""
    if slot < 0:
        raise ValueError("회차는 0 이상의 정수여야 합니다.")
    pair = EVENTS[slot % len(EVENTS)]
    if portable:
        gif, png = _portable(story, pair)
        width, height = WIDTH * 2, HEIGHT * 2
    else:
        gif, png = garden_film.render_film(story, pair)
        width, height = garden_film.WIDTH, garden_film.HEIGHT
    if len(gif) > MAX_BYTES:
        raise ValueError("GIF가 5 MB를 초과했습니다.")
    final = story.at(FRAME_COUNT - 1, pair)
    summary = {
        "renderer": "portable" if portable else "T-03-v1",
        "source": story.source,
        "slot": slot,
        "events": list(pair),
        "years": story.years,
        "activeDays": _goal_info(final.grass),
        "contributions": _goal_info(final.city),
        "width": width,
        "height": height,
        "gifBytes": len(gif),
        "pngBytes": len(png),
        "frames": FRAME_COUNT,
        "delayCs": DELAY_CS,
        "durationCs": FRAME_COUNT * DELAY_CS,
        "endingCs": 2400,
        "stillFrame": STILL if portable else None,
        "stillCs": STILL * DELAY_CS if portable else garden_film.STILL_CS,
        "stillWidth": width if portable else 1254,
        "stillHeight": height if portable else 744,
        "loop": "infinite",
    }
    return gif, png, summary


def create_preview(story, slot, output, *, portable=False):
    if output.exists() or output.is_symlink():
        raise FileExistsError
    gif, png, summary = build_preview(story, slot, portable=portable)
    # Temporary files share the destination filesystem. Expose the three files together.
    with TemporaryDirectory(dir=output.parent) as temp:
        stage = Path(temp) / "preview"
        stage.mkdir()
        (stage / "garden.gif").write_bytes(gif)
        (stage / "garden.png").write_bytes(png)
        (stage / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
        if output.exists() or output.is_symlink():
            raise FileExistsError
        stage.rename(output)
    return summary


def main(argv=None):
    parser = argparse.ArgumentParser(description="28초 도시 성장 미리보기를 새 폴더에 저장합니다.")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--demo", choices=("garden", "legend"), help="가상 자료")
    source.add_argument("--public", type=Path, help="공개 범위를 확인한 연도별 JSON")
    parser.add_argument("--slot", type=int, default=0, help="사건 조합을 고르는 회차")
    parser.add_argument("--portable", action="store_true", help="기존 Python 간이 그림으로 생성")
    parser.add_argument("output", type=Path, help="아직 없는 출력 폴더")
    args = parser.parse_args(argv)
    try:
        story = demo(args.demo) if args.demo else public_input(args.public)
        summary = create_preview(story, args.slot, args.output, portable=args.portable)
    except FileExistsError:
        print("기존 출력을 유지합니다. 새 폴더 이름을 지정하세요.", file=sys.stderr)
        return 2
    except OSError:
        print("입력 파일과 출력 상위 폴더의 상태를 확인하세요.", file=sys.stderr)
        return 2
    except ValueError as error:
        print(error, file=sys.stderr)
        return 2
    print(f"{story.source} · {summary['frames']} frames · {summary['gifBytes']} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
