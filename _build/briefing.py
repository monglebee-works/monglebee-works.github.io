"""몽글브리핑(/briefing/): _src/briefing/posts.json(번호: 공개일) + _src/briefing/<번호>.md 로 목록과 글 쪽을 만든다. 한국어만(영어 원고 없음).
- 글 틀(.md): 첫 줄 「**몽글브리핑 N호** · …」, `# 제목`, `**한 줄 요약**: …`, `## 소제목`, 문단, 표(| 칸 | 칸 |), 마지막 줄 장난감 주소. 글자는 고치지 않고 그대로 쓴다.
- 하루 두 판: posts.json 값을 "2026-12-12 오전" / "2026-12-12 오후" 로 쓰면 목록 날짜 옆에 표시(없으면 표시 없음).
- 새 호: N.md 와 posts.json 한 줄을 더하고 python3 _build/build.py. 호마다 따로 커밋해 두면 그날 그 커밋까지만 올려 공개할 수 있다. 푸시 전에 rss.xml도 본다(tech.py 맨 위).
- 모양은 briefing/briefing.css 한 곳. build.py 가 main 에서 build() 를 한 번 부르고, sitemap 에 PAGES 를 더한다."""
import html, json, pathlib, re
from siteurl import SITE, put

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIR = ROOT / "_src" / "briefing"
esc = html.escape
PAGES = []   # build() 가 채운다: 사이트맵에 넣을 주소 조각


def posts():
    dates = json.loads((DIR / "posts.json").read_text(encoding="utf-8"))
    dates.pop("_설명", None)
    out = []
    for n, val in sorted(dates.items(), key=lambda kv: -int(kv[0])):
        day, _, ed = val.partition(" ")   # 값: "2026-12-12" 또는 "2026-12-12 오전"/"오후"(하루 두 판일 때)
        if (DIR / f"{n}.md").exists():
            out.append(dict(parse(int(n), day, put((DIR / f"{n}.md").read_text(encoding="utf-8"))), ed=ed))
    return out


def parse(n, day, md):
    p = {"n": n, "day": day, "h2": [], "blocks": []}
    for b in [x.strip() for x in re.split(r"\n\s*\n", md) if x.strip()]:
        if b.startswith("# "):
            p["title"] = b[2:].strip()
        elif b.startswith("## "):
            p["blocks"].append(("h2", b[3:].strip()))
        elif b.startswith("**몽글브리핑"):
            p["issue"] = re.sub(r"\*\*", "", b)
        elif b.startswith("**한 줄 요약**:"):
            p["sum"] = b.split(":", 1)[1].strip()
        elif re.fullmatch(r"https?://\S+", b):
            p["blocks"].append(("url", b))
        elif b.startswith("|"):   # 표: 첫 줄 제목 칸, 둘째 줄(|---|)은 건너뜀
            p["blocks"].append(("table", [[c.strip() for c in r.strip().strip("|").split("|")] for i, r in enumerate(b.split("\n")) if i != 1]))
        else:
            p["blocks"].append(("p", b))
    return p


def table(rows):
    """휴대폰에서는 briefing.css 가 한 줄을 「상황 · 되는지 · 알아 둘 것」으로 접는다. 접어도 표로 읽히게 role 을 적는다."""
    head = "".join(f'<th role="columnheader" scope="col">{esc(c)}</th>' for c in rows[0])
    body = "".join('<tr role="row">' + f'<th role="rowheader" scope="row">{esc(r[0])}</th>' + "".join(f'<td role="cell">{esc(c)}</td>' for c in r[1:]) + "</tr>" for r in rows[1:])
    return f'<table class="brf-table" role="table"><thead role="rowgroup"><tr role="row">{head}</tr></thead><tbody role="rowgroup">{body}</tbody></table>'


def ymd(day):
    y, m, d = day.split("-")
    return f"{y}년 {int(m)}월 {int(d)}일"


HEAD = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}{path}">
<meta property="og:type" content="{ogtype}">
<meta property="og:site_name" content="{site_name}">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{site}{path}">
<meta property="og:image" content="{site}/img/og-security-2.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="mg-section" content="briefing">
<meta name="mg-crumbs" content="{crumbs}">
<link rel="icon" href="/img/jellybee.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@800&amp;family=Gowun+Dodum&amp;display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/briefing/briefing.css">
</head>
<body class="brf-page">
<!--#header--><!--/header-->
<main id="main" class="brf-wrap">
{body}
</main>
<!--#footer--><!--/footer-->
</body>
</html>
"""


def ed_tag(p):
    return ' <b class="brf-ed">' + esc(p["ed"]) + '</b>' if p["ed"] else ""


def list_body(ps, d):
    rows = "".join(
        f'<li><a class="brf-row" href="/briefing/{p["n"]}/"><span class="brf-no">{p["n"]}호</span>'
        f'<span class="brf-rowbody"><strong>{esc(p["title"])}</strong><span>{esc(p["sum"])}</span>'
        f'<time datetime="{p["day"]}">{ymd(p["day"])}{ed_tag(p)}</time></span></a></li>' for p in ps)
    return (f'<header class="brf-head"><h1>{esc(d["briefing.h1"])}</h1><p class="brf-lead">{esc(d["briefing.lead"])}</p></header>\n'
            f'<ol class="brf-list" reversed>{rows}</ol>')


def post_body(p, ps, d):
    parts = []
    for kind, t in p["blocks"]:
        if kind == "h2":
            parts.append(f"<h2>{esc(t)}</h2>")
        elif kind == "url":
            parts.append(f'<p><a class="brf-go" href="{esc(t)}">{esc(t)}</a></p>')
        elif kind == "table":
            parts.append(table(t))
        else:
            parts.append(f"<p>{esc(t)}</p>")
    i = ps.index(p)
    nav = []
    if i + 1 < len(ps):
        q = ps[i + 1]; nav.append(f'<a href="/briefing/{q["n"]}/"><span>{esc(d["briefing.prev"])}</span>{esc(q["title"])}</a>')
    if i > 0:
        q = ps[i - 1]; nav.append(f'<a class="next" href="/briefing/{q["n"]}/"><span>{esc(d["briefing.next"])}</span>{esc(q["title"])}</a>')
    return (f'<article class="brf-post"><header><p class="brf-issue">{esc(p["issue"])}</p><h1>{esc(p["title"])}</h1>'
            f'<time datetime="{p["day"]}">{ymd(p["day"])}</time>'
            f'<p class="brf-sum"><strong>한 줄 요약</strong>{esc(p["sum"])}</p></header>\n'
            + "\n".join(parts) + '\n</article>\n'
            + f'<nav class="brf-nav" aria-label="{esc(d["briefing.navlabel"])}">{"".join(nav)}<a class="all" href="/briefing/">{esc(d["briefing.all"])}</a></nav>')


def build(frame, gtm, lang_menu, ko):
    """한국어 쪽만. frame/gtm/lang_menu 는 build.py 의 것을 넘겨 받는다(머리글·바닥글·언어 칸을 같은 틀로)."""
    ps = posts(); PAGES.clear()
    names = {"ko": ko.get("_lang.name", "한국어")}
    pages = [("briefing/index.html", dict(title=f'{ko["briefing.h1"]} · {ko["404.007"]}', desc=ko["briefing.lead"], ogtype="website", ogtitle=ko["briefing.h1"],
                crumbs=ko["briefing.h1"]), list_body(ps, ko))]
    for p in ps:
        pages.append((f'briefing/{p["n"]}/index.html', dict(title=f'{p["title"]} · {ko["briefing.h1"]}', desc=p["sum"], ogtype="article", ogtitle=p["title"],
                      crumbs=f'{ko["briefing.h1"]}=/briefing/, {p["n"]}호'), post_body(p, ps, ko)))
    for rel, m, body in pages:
        path = "/" + rel[:-len("index.html")]
        s = HEAD.format(site=SITE, path=path, site_name=esc(ko["404.007"]), body=body, **{k: esc(v) for k, v in m.items()})
        s = gtm(frame(s, ko, set())).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], names, ko))
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
        out = ROOT / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
        PAGES.append(rel)
    return len(pages)
