"""An offline, readable companion to the full-resolution ending."""

from datetime import datetime

_STYLE = """
*{box-sizing:border-box}
body{margin:0;background:#090f1f;color:#f5f8ff;font:16px/1.5 "Malgun Gothic",sans-serif}
main{width:min(100%,1280px);padding:clamp(16px,3vw,40px);margin:auto}
header,footer,h2{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
header,footer{color:#bacbe4;font-size:14px}
h1,h2,p{margin:0}
h1{color:#f5f8ff;font-size:clamp(23px,2.4vw,32px);letter-spacing:-.04em}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 292px;gap:20px;margin:20px 0}
a{color:inherit;text-underline-offset:4px}
a:focus-visible{outline:3px solid #ffdc84;outline-offset:4px}
img{display:block;width:100%;height:auto;border-radius:10px}
.goals{display:grid;grid-template-rows:1fr 1fr;gap:12px}
section{--accent:#95f4ad;border-radius:10px;background:#111f39;padding:20px;
display:flex;flex-direction:column;justify-content:center;gap:6px}
section+section{--accent:#ffdb8b}
h2{font-size:17px}
strong{color:var(--accent);font-size:clamp(24px,2.4vw,32px);line-height:1.3}
span{font-size:14px;color:#b9cce9}
b{color:var(--accent)}
footer a{border-radius:8px;background:#95edce;color:#0c272e;padding:10px 16px;
font-weight:bold;text-decoration:none}
footer a:hover{background:#b6ffe4}
@media(max-width:940px){
 .layout{grid-template-columns:1fr;gap:12px;margin:14px 0}
 .goals{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto}
 section{padding:14px}
}
@media(max-width:620px){
 .goals{grid-template-columns:1fr;gap:8px}
 section{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px}
 strong{text-align:right;font-size:21px}
 p{grid-column:1/-1;font-size:15px}
 footer a{width:100%;text-align:center}
}
"""


def _goal(info, name, unit, reward):
    level = info["level"]
    if info["next"] is None:
        detail = f"<b>MAX</b> · {reward}"
    else:
        detail = (
            f"Lv.{level + 1:d} 목표 {info['next']:,d}{unit} · "
            f"<b>{info['remaining']:,d}{unit} 남음</b>"
        )
    return f"""<section>
<h2>{name} Lv.{level:d}</h2>
<strong>{info["value"]:,d}{unit}</strong>
<p>{detail}</p>
</section>"""


def result_html(summary: dict, slot: str) -> str:
    """Display only aggregate goals and the KST interval start, never the raw input."""
    start = datetime.fromisoformat(slot).strftime("%Y.%m.%d %H:%M")
    label = "공개 기록" if summary["source"] == "public" else "가상 시연"
    grass = _goal(summary["activeDays"], "잔디", "일", "황금 새싹 획득")
    city = _goal(summary["contributions"], "도시", "건", "하늘섬 해금")
    return f"""<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GitHub Garden · {label} · {start} KST</title>
<style>{_STYLE}</style>
<main>
<header><h1>GitHub Garden</h1><span>{label} · {start} KST 회차</span></header>
<div class="layout">
<a href="garden.png"><img src="garden.png" width="1254" height="744" alt="성장 결과 엔딩 확대"></a>
<div class="goals">{grass}{city}</div>
</div>
<footer>로컬 미리보기 · 그림을 누르면 확대됩니다.<a href="garden.gif">▶ 28초 전체 재생</a></footer>
</main>
</html>
"""
