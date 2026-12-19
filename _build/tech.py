"""AI·IT 기술 동향(/tech/): _src/tech/<이름>.md 한 편마다 목록과 글 쪽을 만든다. 한국어만. 몽글브리핑(briefing.py)의 틀·머리글을 그대로 빌려 쓴다.
- 글 틀(.md): 맨 위 --- 사이에 「날짜·제목·요약·갈래·무엇·원문」(한 줄씩 `칸: 값`, 고르는 칸 `그림: 파일이름`은 tech/img/ 에 둔 그림), 아래에 「## 뭐가 새로운가」「## 누구에게 쓸모 있나」 와 (써 본 게 있을 때만) 「## 우리가 써 본 결과」.
- 새 글: _src/tech/<날짜>-<영문이름>.md 한 파일을 넣고 python3 _build/build.py (공개는 deploy.sh). 모양은 tech/tech.css 한 곳."""
import html, pathlib, re
from urllib.parse import urlsplit
from siteurl import SITE
import briefing

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIR = ROOT / "_src" / "tech"
esc = html.escape
PAGES = []
TAGS = {"AI": "AI", "IT": "IT", "앱 개발": "앱 개발에 바로 쓸 것"}   # 머리말 갈래 값 → 화면 글자
NEED = ["날짜", "제목", "요약", "갈래", "무엇", "원문"]
SEC = ["뭐가 새로운가", "누구에게 쓸모 있나", "우리가 써 본 결과"]   # 마지막 칸만 비어 있으면 숨김
H1, LEAD = "AI·IT 기술 동향", "새로 나온 AI·IT 소식 가운데 쓸모 있는 것만 골라, 무엇이 새로운지 쉬운 말로 적어요."


def parse(f):
    m = re.match(r"---\n(.*?)\n---\n(.*)", f.read_text(encoding="utf-8"), re.S)
    assert m, f"{f.name}: 맨 위 --- 머리말이 없어요"
    p = dict(l.split(":", 1) for l in m.group(1).split("\n") if ":" in l)
    p = {k.strip(): v.strip() for k, v in p.items()}
    miss = [k for k in NEED if not p.get(k)]
    assert not miss and p["갈래"] in TAGS and re.fullmatch(r"https?://\S+", p["원문"]) and re.fullmatch(r"\d{4}-\d\d-\d\d", p["날짜"]), f"{f.name}: 머리말 칸 확인 {miss or ''}"
    assert not p.get("그림") or (ROOT / "tech" / "img" / p["그림"]).is_file(), f"{f.name}: tech/img/{p.get('그림')} 그림 파일이 없어요"
    p["slug"], p["sec"] = f.stem, {}
    for h, body in re.findall(r"^## ([^\n]+)\n(.*?)(?=^## |\Z)", m.group(2), re.S | re.M):
        assert h.strip() in SEC, f"{f.name}: 모르는 소제목 {h}"
        p["sec"][h.strip()] = body.strip()
    assert all(p["sec"].get(h) for h in SEC[:2]), f"{f.name}: 「{SEC[0]}」「{SEC[1]}」는 꼭 써야 해요"
    return p


def blocks(s):
    out = []
    for b in re.split(r"\n\s*\n", s):
        ls = b.split("\n")
        out.append("<ul>" + "".join(f"<li>{esc(l[2:])}</li>" for l in ls) + "</ul>" if all(l.startswith("- ") for l in ls) else f"<p>{esc(b)}</p>")
    return "".join(out)


def posts():
    return sorted((parse(f) for f in DIR.glob("*.md")), key=lambda p: (p["날짜"], p["slug"]), reverse=True)


def ymd(d):
    return briefing.ymd(d)


def row(p):
    return (f'<li><a class="tc-row" href="/tech/{p["slug"]}/"><time datetime="{p["날짜"]}">{ymd(p["날짜"])}</time>'
            f'<strong>{esc(p["제목"])}</strong><span>{esc(p["요약"])}</span><b class="tc-tag">{esc(TAGS[p["갈래"]])}</b></a></li>')


def post_body(p):
    parts = [f'<section><h2>무엇이 나왔나</h2><p>{esc(p["무엇"])}</p></section>']
    parts += [f'<section><h2>{"뭐가 새로운가" if h == SEC[0] else h}</h2>{blocks(p["sec"][h])}</section>' for h in SEC if p["sec"].get(h)]
    parts.append(f'<section><h2>원문 주소</h2><p><a class="tc-go" href="{esc(p["원문"])}" rel="noopener">원문 보기 · {esc(urlsplit(p["원문"]).hostname.removeprefix("www."))}</a></p></section>')
    img = f'<img class="tc-hero" src="/tech/img/{esc(p["그림"])}" alt="">\n' if p.get("그림") else ""
    return (f'<article class="tc-post">{img}<header><b class="tc-tag">{esc(TAGS[p["갈래"]])}</b><h1>{esc(p["제목"])}</h1>'
            f'<time datetime="{p["날짜"]}">{ymd(p["날짜"])}</time></header>\n' + "\n".join(parts) + '\n</article>\n<nav class="tc-nav"><a href="/tech/">기술 동향 목록</a></nav>')


def build(frame, gtm, lang_menu, ko):
    ps = posts(); PAGES.clear()
    head = briefing.HEAD.replace('{site}/img/og.png', '{site}{ogimg}').replace('content="briefing"', 'content="tech"').replace("/briefing/briefing.css", "/tech/tech.css").replace("brf-page", "tc-page").replace("brf-wrap", "tc-wrap")
    pages = [("tech/index.html", dict(ogimg="/img/og.png", title=f"{H1} · {ko['404.007']}", desc=LEAD, ogtype="website", ogtitle=H1, crumbs=H1),
              f'<header class="tc-head"><h1>{H1}</h1><p>{LEAD}</p></header>\n<ol class="tc-list">{"".join(row(p) for p in ps)}</ol>')]
    for p in ps:
        pages.append((f'tech/{p["slug"]}/index.html', dict(ogimg=f'/tech/img/{p["그림"]}' if p.get("그림") else "/img/og.png", title=f'{p["제목"]} · {H1}', desc=p["요약"], ogtype="article", ogtitle=p["제목"], crumbs=f"{H1}=/tech/, {p['제목']}"), post_body(p)))
    names = {"ko": ko.get("_lang.name", "한국어")}
    for rel, m, body in pages:
        path = "/" + rel[:-len("index.html")]
        s = head.format(site=SITE, path=path, site_name=esc(ko["404.007"]), body=body, **{k: esc(v) for k, v in m.items()})
        s = gtm(frame(s, ko, set())).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], names, ko))
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
        out = ROOT / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
        PAGES.append(rel)
    return len(pages)
