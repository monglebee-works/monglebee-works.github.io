"""보도자료(/press/): _src/press/<날짜>-<영문이름>.md 원고 한 편마다 목록과 글 쪽을 만든다. 한국어만. 원고 글자는 고치지 않는다.
- 원고: 「# 제목」, 「**부제**」나 「## 부제」, 문단, 「---」 아래 회사 소개. 새 글은 원고 파일을 넣고 python3 _build/build.py.
- 사진이 있으면 원고 맨 위 --- 사이에 「사진: 파일이름 | 설명 | 대체 글」을 한 줄씩. press/img/ 에 내려받을 .png 와 쪽에 보일 .jpg(1200×630)를 둔다. 첫 사진이 공유 그림."""
import html, pathlib, re
from siteurl import SITE
import briefing, tech

ROOT = pathlib.Path(__file__).resolve().parent.parent
esc = html.escape
PAGES = []
H1, LEAD, MAIL = "보도자료", "몽글비제작소가 언론에 배포한 보도자료입니다.", "hello@monglebee.com"


def parse(f):
    head, src = re.fullmatch(r"(?:---\n(.*?)\n---\n)?(# .*)", f.read_text(encoding="utf-8"), re.S).groups()
    title, sub = re.match(r"# (.+)\n\n(?:## |\*\*)(.+?)(?:\*\*)?\n", src).groups()
    photos = [[x.strip() for x in l.removeprefix("사진:").split("|")] for l in (head or "").splitlines()]
    return {"day": f.stem[:10], "slug": f.stem[11:], "title": title, "sub": sub, "photos": photos, "src": src.strip()}


def plain(src):
    """복사할 글: 원고에서 꾸밈 표시(#, ##, **, ---)만 뺀다."""
    return re.sub(r"\*\*(.+?)\*\*", r"\1", re.sub(r"^##? |^---\n\n", "", src, flags=re.M))


def body(src):
    out = []
    for b in src.split("\n\n")[2:]:   # 제목과 부제는 위에서 따로
        t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", esc(b))
        t = re.sub(r"https://[\w./-]+", r'<a href="\g<0>">\g<0></a>', t).replace(MAIL, f'<a href="mailto:{MAIL}">{MAIL}</a>')
        if b == "---": out.append("<hr>")
        elif b.startswith("- "): out.append("<ul>" + "".join(f"<li>{l[2:]}</li>" for l in t.split("\n")) + "</ul>")
        else: out.append("<p>" + t.replace("\n", "<br>\n") + "</p>")
    return "\n".join(out)


def photo(i, name, cap, alt):
    w, h = (int.from_bytes((ROOT / "press" / "img" / f"{name}.png").read_bytes()[a:a + 4], "big") for a in (16, 20))
    return (f'<figure><img src="/press/img/{name}.jpg" width="1200" height="630" alt="{esc(alt)}"><figcaption>{esc(cap)}</figcaption>'
            f'<a class="btn line" href="/press/img/{name}.png" download>사진 {i} 내려받기 (PNG, {w}×{h})</a></figure>')


def post(p):
    pics = "".join(photo(i, *x) for i, x in enumerate(p["photos"], 1))
    return (f'<div class="container"><article class="doc pr"><p class="back-list"><a href="/press/">보도자료 목록으로</a></p>\n'
            f'<p class="meta">배포일 <time datetime="{p["day"]}">{briefing.ymd(p["day"])}</time></p>\n<h1>{esc(p["title"])}</h1>\n<p class="pr-sub">{esc(p["sub"])}</p>\n'
            f'<div class="actions"><button class="btn" type="button" data-copy="{esc(plain(p["src"]))}">글 복사</button>'
            + ('<a class="btn line" href="#photos">사진 내려받기</a>' if pics else "") + f'<a class="btn line" href="mailto:{MAIL}">문의 {MAIL}</a></div>\n'
            f'<p class="meta" role="status"></p>\n<div class="pr-body">\n{body(p["src"])}\n</div>\n'
            + (f'<h2 id="photos">사진</h2>\n<div class="pr-photos">{pics}</div>\n' if pics else "") + "</article></div>\n"
            """<script>
document.querySelector("[data-copy]").onclick=function(){var s=document.querySelector("[role=status]");
navigator.clipboard.writeText(this.dataset.copy).then(function(){s.textContent="제목부터 회사 소개까지 복사했습니다."},function(){s.textContent="복사하지 못했습니다. 글을 직접 골라 복사해 주세요."});};
</script>""")


def build(frame, gtm, lang_menu, ko):
    PAGES.clear()
    # shortcut: 같은 날 글은 파일 이름 차례(picobee가 secretone 위), 이름 차례와 나온 차례가 어긋나면 순서 칸을 둔다
    ps = sorted(map(parse, sorted((ROOT / "_src" / "press").glob("*.md"))), key=lambda p: p["day"], reverse=True)
    img = lambda p: f'/press/img/{p["photos"][0][0]}.jpg' if p["photos"] else "/img/og-security-2.png"
    head = (briefing.HEAD.replace("{site}/img/og-security-2.png", "{site}{ogimg}").replace('content="briefing"', 'content="press"')
            .replace("/briefing/briefing.css", "/assets/corp.css").replace("brf-page", "corp").replace(' class="brf-wrap"', ""))
    pages = [("press/index.html", dict(ogimg=img(ps[0]), title=f'{H1} · {ko["404.007"]}', desc=LEAD, ogtype="website", ogtitle=H1, crumbs=H1),
              f'<section class="page-head"><div class="container"><div><h1>{H1}</h1><p class="lead">{LEAD}</p></div></div></section>\n<section class="band"><div class="container"><h2 class="visually-hidden">보도자료 목록</h2>'
              + tech._ul(tech._li(f'/press/{p["slug"]}/', p["day"], p["title"], p["sub"]) for p in ps) + "</div></section>")]
    pages += [(f'press/{p["slug"]}/index.html', dict(ogimg=img(p), title=f'{p["title"]} · {H1}', desc=p["sub"], ogtype="article", ogtitle=p["title"], crumbs=f'{H1}=/press/, {briefing.ymd(p["day"])}'), post(p)) for p in ps]
    for rel, m, b in pages:
        path = "/" + rel[:-len("index.html")]
        s = head.format(site=SITE, path=path, site_name=esc(ko["404.007"]), body=b, **{k: esc(v) for k, v in m.items()})
        s = gtm(frame(s, ko, set())).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], {"ko": ko["_lang.name"]}, ko))
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
        out = ROOT / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
        PAGES.append(rel)
    return len(pages)
