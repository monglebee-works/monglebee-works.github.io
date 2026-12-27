"""AI·IT 기술 동향(/tech/): _src/tech/<이름>.md 한 편마다 목록과 글 쪽을 만든다. 한국어만. 몽글브리핑(briefing.py)의 틀·머리글을 그대로 빌려 쓴다.
- 글 틀(.md): 맨 위 --- 사이에 「날짜·제목·요약·갈래·무엇·원문」(한 줄씩 `칸: 값`, 고르는 칸 `그림: 파일이름`은 tech/img/ 에 둔 그림), 아래에 「## 뭐가 새로운가」「## 누구에게 쓸모 있나」 와 (써 본 게 있을 때만) 「## 우리가 써 본 결과」.
- 연재: _src/tech/<연재이름>/<번호-영문이름>.md (SERIES 에 이름이 있는 폴더). 머리말 「날짜·제목·요약·그림(선택, tech/img/)」 + 자유 소제목 마크다운(## 소제목, 문단, 목록, 코드블록, 표, > 인용, ![설명](그림 "캡션")). 파일 하나 넣고 build.py 하면 /tech/<연재이름>/<번호-영문이름>/ 와 목록이 생긴다.
- 새 글: _src/tech/<날짜>-<영문이름>.md 한 파일을 넣고 python3 _build/build.py (공개는 deploy.sh). 모양은 tech/tech.css 한 곳.
- 푸시 전에 rss.xml도 본다(기술 동향·보안 노트·몽글브리핑 공통): 날짜가 오늘이면 관문 전 글도 들어가니, 새로 든 글이 모두 확인을 마친 글인지 본다."""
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
SERIES = {"security": ("몽글비 보안 노트", "해킹이 통하는 원리와 막는 방법을 적습니다. 공개된 표준과 연구를 원문으로 읽고, 연습 서버에서 재현한 것은 결과를 함께 싣습니다.")}
# 목록 위 갈래 줄(통합기획안 3-3 (5)): 글이 적어 주제별 거르기 대신 AI 인사이트 세 줄기로 가는 줄
FILTER = ('<nav class="tc-filter" aria-label="AI 인사이트 갈래"><a href="/tech/" aria-current="page">기술 동향 전체</a>'
          '<a href="/tech/security/">몽글비 보안 노트</a><a href="/briefing/">몽글브리핑</a><a href="/lab/">AI 랩 무료 도구</a></nav>\n')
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


def inl(t):
    # 코드 칸은 그대로, 맨 https 주소는 링크로(끝의 괄호·마침표 등은 빼고)
    t = re.sub(r"`([^`]+)`|(https://(?:[^\s<&]|&amp;)*[^\s<&.,;:!?)])", lambda m: f"<code>{m[1]}</code>" if m[1] is not None else f'<a href="{m[2]}" rel="noopener">{m[2]}</a>', esc(t))
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)


def md(src):
    """자유 소제목 마크다운 → HTML (## 소제목, 문단, 목록(안에 코드블록 가능), 코드블록, 표, > 인용, 그림)"""
    L, out, i = src.split("\n"), [], 0
    def fence(i, ind):
        code = []
        i += 1
        while not L[i].strip().startswith("```"):
            code.append(L[i][ind:]); i += 1
        return f"<pre><code>{esc(chr(10).join(code))}</code></pre>", i + 1
    while i < len(L):
        l = L[i]
        if not l.strip(): i += 1
        elif l.startswith("```"): h, i = fence(i, 0); out.append(h)
        elif l.startswith("## "): out.append(f"<h2>{inl(l[3:])}</h2>"); i += 1
        elif l.startswith(">"):
            q = []
            while i < len(L) and L[i].startswith(">"): q.append(L[i].lstrip("> ")); i += 1
            out.append(f"<blockquote><p>{inl(' '.join(q))}</p></blockquote>")
        elif l.startswith("|"):
            rows = []
            while i < len(L) and L[i].startswith("|"): rows.append([c.strip() for c in L[i].strip().strip("|").split("|")]); i += 1
            td = lambda r, t: "<tr>" + "".join(f"<{t}>{inl(c)}</{t[:2]}>" for c in r) + "</tr>"
            out.append('<div class="tc-scroll" tabindex="0"><table>' + "<thead>" + td(rows[0], 'th scope="col"') + f"</thead><tbody>{''.join(td(r, 'td') for r in rows[2:])}</tbody></table></div>")
        elif m := re.match(r'!\[(.*?)\]\((\S+?)(?: "(.*)")?\)$', l):
            assert (ROOT / "tech" / "img" / m[2]).is_file(), f"그림 파일이 없어요: tech/img/{m[2]}"
            out.append(f'<figure><img src="/tech/img/{esc(m[2])}" alt="{esc(m[1])}">' + (f"<figcaption>{inl(m[3])}</figcaption>" if m[3] else "") + "</figure>"); i += 1
        elif re.match(r"(- |\d+\. )", l):
            tag, items = ("ul" if l.startswith("- ") else "ol"), []
            while i < len(L) and re.match(r"(- |\d+\. )", L[i]):
                item, i = [inl(re.sub(r"^(- |\d+\. )", "", L[i]))], i + 1
                while i < len(L) and L[i].startswith(" "):
                    if L[i].strip().startswith("```"): h, i = fence(i, 3); item.append(h)
                    else: item.append(inl(L[i].strip())); i += 1
                items.append(item)
            out.append(f"<{tag}>" + "".join("<li>" + " ".join(x) + "</li>" for x in items) + f"</{tag}>")
        else:
            q = []
            while i < len(L) and L[i].strip() and not L[i].startswith(("## ", "```", "|", ">", "![")): q.append(L[i]); i += 1
            out.append(f"<p>{inl(' '.join(q))}</p>")
    return "\n".join(out)


def sparse(f):
    m = re.match(r"---\n(.*?)\n---\n(.*)", f.read_text(encoding="utf-8"), re.S)
    assert m, f"{f.name}: 맨 위 --- 머리말이 없어요"
    p = {k.strip(): v.strip() for k, v in (l.split(":", 1) for l in m.group(1).split("\n") if ":" in l)}
    assert all(p.get(k) for k in ("날짜", "제목", "요약")) and re.fullmatch(r"\d{4}-\d\d-\d\d", p["날짜"]), f"{f.name}: 머리말 칸(날짜·제목·요약) 확인"
    assert not p.get("그림") or (ROOT / "tech" / "img" / p["그림"]).is_file(), f"{f.name}: tech/img/{p.get('그림')} 그림 파일이 없어요"
    p["slug"], p["html"] = f.stem, md(m.group(2))
    return p


def sposts(name):
    return sorted((sparse(f) for f in (DIR / name).glob("*.md")), key=lambda p: p["slug"])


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


# 보안 노트 글 끝의 한 줄: (안내, 갈 곳, 링크 글). 표에 없는 글은 NEXT_WEB
NEXT_WEB = ("서비스에 AI를 붙일 계획이라면 맡길 일의 범위부터 함께 정합니다.", "/solutions/consulting/", "AI 도입 컨설팅")
NEXT = {"04-indirect-prompt-injection": ("AI 도구가 읽고 실행할 범위를 팀의 업무에 맞게 설정합니다.", "/solutions/setup/", "AI 세팅 맡기기"),
        "07-echoleak": ("AI에 보내기 전에 이름과 전화번호를 번호표로 바꾸는 도구를 시험판으로 만들었습니다.", "/solutions/#tech", "시크릿원(SecretOne)"),
        "10-model-files": ("기기 안에서만 동작하는 1.44MB 한글 읽기 모델을 직접 만들었습니다.", "/solutions/#tech", "자체 기술")}


def next_line(slug):
    say, href, name = NEXT.get(slug, NEXT_WEB)
    return f'<p class="tc-next">{say} <a href="{href}">{name}</a></p>'


def build(frame, gtm, lang_menu, ko):
    ps = posts(); PAGES.clear()
    head = briefing.HEAD.replace('{site}/img/og-security.png', '{site}{ogimg}').replace('content="briefing"', 'content="tech"').replace("/briefing/briefing.css", "/tech/tech.css").replace("brf-page", "tc-page").replace("brf-wrap", "tc-wrap")
    pages = [("tech/index.html", dict(ogimg="/img/og-security.png", title=f"{H1} · {ko['404.007']}", desc=LEAD, ogtype="website", ogtitle=H1, crumbs=H1),
              f'<header class="tc-head"><h1>{H1}</h1><p>{LEAD}</p></header>\n' + FILTER + f'<ol class="tc-list">{"".join(row(p) for p in ps)}</ol>')]
    for p in ps:
        pages.append((f'tech/{p["slug"]}/index.html', dict(ogimg=f'/tech/img/{p["그림"]}' if p.get("그림") else "/img/og-security.png", title=f'{p["제목"]} · {H1}', desc=p["요약"], ogtype="article", ogtitle=p["제목"], crumbs=f"{H1}=/tech/, {p['제목']}"), post_body(p)))
    for name, (sh1, slead) in SERIES.items():
        sp = sposts(name)
        pages.append((f"tech/{name}/index.html", dict(ogimg="/img/og-security.png", title=f"{sh1} · {H1}", desc=slead, ogtype="website", ogtitle=sh1, crumbs=f"{H1}=/tech/, {sh1}"),
                      f'<header class="tc-head"><h1>{sh1}</h1><p>{slead}</p></header>\n<ol class="tc-list">' + "".join(
                          f'<li><a class="tc-row" href="/tech/{name}/{p["slug"]}/"><time datetime="{p["날짜"]}">{ymd(p["날짜"])}</time><strong>{esc(p["제목"])}</strong><span>{esc(p["요약"])}</span></a></li>' for p in sp) + '</ol>\n<nav class="tc-nav"><a href="/tech/">기술 동향 목록</a></nav>'))
        for i, p in enumerate(sp):
            prev = f'<a href="/tech/{name}/{sp[i-1]["slug"]}/">앞 노트: {esc(sp[i-1]["제목"])}</a> · ' if i else ""
            pages.append((f'tech/{name}/{p["slug"]}/index.html', dict(ogimg=f'/tech/img/{p["그림"]}' if p.get("그림") else "/img/og-security.png", title=f'{p["제목"]} · {sh1}', desc=p["요약"], ogtype="article", ogtitle=p["제목"], crumbs=f"{H1}=/tech/, {sh1}=/tech/{name}/, {p['제목']}"),
                          f'<article class="tc-post tc-series"><header><b class="tc-tag">{sh1}</b><h1>{esc(p["제목"])}</h1><time datetime="{p["날짜"]}">{ymd(p["날짜"])}</time></header>\n{p["html"]}\n</article>\n{next_line(p["slug"])}\n<nav class="tc-nav">{prev}<a href="/tech/{name}/">{sh1} 목록</a> · <a href="/tech/">기술 동향 목록</a></nav>'))
    names = {"ko": ko.get("_lang.name", "한국어")}
    band = re.sub(r"\{\{([\w.]+)\}\}", lambda x: ko[x[1]], (ROOT / "_parts" / "kaei-band.html").read_text(encoding="utf-8"))
    for rel, m, body in pages:
        body += "\n" + band   # AI 인사이트 글 아래 공통 인증원 띠(통합기획안 4-1의 3)
        path = "/" + rel[:-len("index.html")]
        s = head.format(site=SITE, path=path, site_name=esc(ko["404.007"]), body=body, **{k: esc(v) for k, v in m.items()})
        s = gtm(frame(s, ko, set())).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], names, ko))
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n' + (RSS_LINK if m["ogtype"] == "website" else "") + '</head>', 1)   # 목록 쪽(기술 동향·보안 노트)에만 RSS 줄
        out = ROOT / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
        PAGES.append(rel)
    return len(pages)


# ---- 첫 화면·/insight/ 에 끼우는 최근 글 목록(통합기획안 3-3 (1)5·(5)). build.py 의 build_page 가 <!--#home-insight--> 등 자리에 넣는다 ----
def _li(url, day, title, line, tag=""):
    t = f'<b class="tag">{esc(tag)}</b>' if tag else ""
    return (f'<li><a href="{url}"><time class="mono" datetime="{day}">{day.replace("-", ".")}</time>'
            f'<div>{t}<h3>{esc(title)}</h3><p>{esc(line)}</p></div></a></li>')


def _ul(items):
    return '<ul class="posts ins-posts">' + "".join(items) + "</ul>"


def _first(t):
    """도구 설명의 첫 문장만(두 줄에서 말 중간에 잘리지 않게)."""
    s = re.split(r"(?<=[.요다])\s", t)[0]
    # 회사 층(인사이트)에선 「~합니다」로. shortcut: 랩 도구 설명 끝맺음 세 가지만, 새 끝맺음이 생기면 여기에 더한다
    for a, b in (("줘요.", "줍니다."), ("만들어요.", "만듭니다."), ("내려받아요.", "내려받습니다.")):
        s = s.replace(a, b)
    return s


def insight_parts():
    import json
    ps = posts()
    sec = sorted(sposts("security"), key=lambda p: p["날짜"], reverse=True)
    tech = [_li(f'/tech/{p["slug"]}/', p["날짜"], p["제목"], p["요약"], TAGS[p["갈래"]]) for p in ps]
    secs = [_li(f'/tech/security/{p["slug"]}/', p["날짜"], p["제목"], p["요약"], "보안 노트") for p in sec]
    brf = [_li(f'/briefing/{p["n"]}/', p["day"], p["title"], p.get("sum", "")) for p in briefing.posts()[:2]]
    tools = [p for p in json.loads((ROOT / "_templates" / "lab" / "pages.json").read_text(encoding="utf-8")) if p["slug"]][:6]
    lab = '<ul class="tool-grid">' + "".join(f'<li><a href="/lab/{p["slug"]}/"><strong>{esc(p.get("name") or p["title"].split(":")[0])}</strong><span>{esc(_first(p["desc"]))}</span></a></li>' for p in tools) + "</ul>"
    home = tech[:1] + secs[:1] + tech[1:2]   # 가운데 하나는 보안 노트 최신 글
    return {"<!--#home-insight-->": _ul(home), "<!--#insight-tech-->": _ul(tech[:5]), "<!--#insight-security-->": _ul(secs[:3]),
            "<!--#insight-briefing-->": _ul(brf), "<!--#insight-lab-->": lab}


# ---- /rss.xml: 기술 동향·보안 노트·몽글브리핑 한국어 글 최근 30편(새 글부터). build.py 가 맨 끝에 부른다(만든 쪽의 noindex 를 보려고) ----
RSS_LINK = f'<link rel="alternate" type="application/rss+xml" title="몽글비제작소 새 글" href="{SITE}/rss.xml">\n'


def rss(n=30):
    import datetime, email.utils
    today = datetime.date.today().isoformat()
    items = [(p["날짜"], f'/tech/{p["slug"]}/', p["제목"], p["요약"]) for p in posts()]
    items += [(p["날짜"], f'/tech/{k}/{p["slug"]}/', p["제목"], p["요약"]) for k in SERIES for p in sorted(sposts(k), key=lambda p: p["slug"], reverse=True)]
    items += [(p["day"], f'/briefing/{p["n"]}/', p["title"], p.get("sum", "")) for p in briefing.posts()]
    items = [i for i in items if i[0] <= today and 'name="robots" content="noindex' not in (ROOT / i[1].strip("/") / "index.html").read_text(encoding="utf-8")]   # 공개 전(오늘 뒤 날짜)·noindex 쪽은 빼기
    items = sorted(items, key=lambda i: i[0], reverse=True)[:n]
    day = lambda d: email.utils.format_datetime(datetime.datetime.fromisoformat(d).replace(tzinfo=datetime.timezone(datetime.timedelta(hours=9))))
    rows = "".join(f"<item><title>{esc(t)}</title><link>{SITE}{u}</link><guid isPermaLink=\"true\">{SITE}{u}</guid><pubDate>{day(d)}</pubDate><description>{esc(s)}</description></item>\n" for d, u, t, s in items)
    (ROOT / "rss.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n<title>몽글비제작소 새 글</title>\n<link>{SITE}/</link>\n'
                                  f"<description>AI·IT 기술 동향, 몽글비 보안 노트, 몽글브리핑의 새 글</description>\n<language>ko</language>\n{rows}</channel>\n</rss>\n", encoding="utf-8")
    return len(items)
