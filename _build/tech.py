"""AI·IT 기술 동향(/tech/): _src/tech/<이름>.md 한 편마다 목록과 글 쪽을 만든다. 한국어만. 몽글브리핑(briefing.py)의 틀·머리글을 그대로 빌려 쓴다.
- 글 틀(.md): 맨 위 --- 사이에 「날짜·제목·요약·갈래·무엇·원문」(한 줄씩 `칸: 값`, 고르는 칸 `그림: 파일이름`은 tech/img/ 에 둔 그림), 아래에 「## 뭐가 새로운가」「## 누구에게 쓸모 있나」 와 (써 본 게 있을 때만) 「## 우리가 써 본 결과」.
- 연재: _src/tech/<연재이름>/<번호-영문이름>.md (SERIES 에 이름이 있는 폴더, 영어 글은 그 안 en/ 에 같은 파일 이름). 머리말 「날짜·제목·요약·그림(선택, tech/img/)」 + 자유 소제목 마크다운(## ### 소제목, 문단, 목록, 코드블록, 표(칸 안 <br>), > 인용, ---, *기울임*, [글](주소), ![설명](그림 "캡션")). 순서는 날짜순, 글이 없는 연재와 언어는 쪽을 만들지 않는다. {{있으면 <글 이름>: 글}} 은 같은 연재에 그 글이 있을 때만 나온다. 파일 하나 넣고 build.py 하면 /tech/<연재이름>/<번호-영문이름>/ 와 목록이 생긴다.
- 새 글: _src/tech/<날짜>-<영문이름>.md 한 파일을 넣고 python3 _build/build.py (공개는 deploy.sh). 모양은 tech/tech.css 한 곳.
- 푸시 전에 rss.xml도 본다(기술 동향·보안 노트·몽글브리핑 공통): 날짜가 오늘이면 관문 전 글도 들어가니, 새로 든 글이 모두 확인을 마친 글인지 본다."""
import datetime, html, pathlib, re
from urllib.parse import urlsplit
from siteurl import SITE
import briefing

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIR = ROOT / "_src" / "tech"
esc = html.escape
PAGES = []
TAGS = {"AI": "AI", "IT": "IT", "앱 개발": "앱 개발"}   # 머리말 갈래 값 → 화면 글자
NEED = ["날짜", "제목", "요약", "갈래", "무엇", "원문"]
SEC = ["뭐가 새로운가", "누구에게 쓸모 있나", "우리가 써 본 결과"]   # 마지막 칸만 비어 있으면 숨김
SERIES = {"security": {"ko": ("몽글비 보안 노트", "해킹의 원리와 방어 방법을 정리합니다. 표준 문서와 연구 자료의 원문을 확인하고, 연습 서버에서 재현한 공격은 결과를 함께 공개합니다.")},
          "mac-storage": {"ko": ("맥 저장장치 노트", "맥에 연결한 외장 저장장치의 정보가 어디까지 표시되는지, 표시되지 않는 원인은 무엇인지 공식 문서와 직접 측정한 값으로 설명합니다."),
                          "en": ("Mac Storage Notes", "What shows up when you connect external storage to a Mac, and where it gets blocked, explained with official documents and our own measurements.")}}
# 목록 위 갈래 줄(통합기획안 3-3 (5)): 글이 적어 주제별 거르기 대신 AI 인사이트 세 줄기로 가는 줄
FILTER = ('<nav class="tc-filter" aria-label="AI 인사이트 갈래"><a href="/tech/" aria-current="page">기술 동향 전체</a>'
          '{series}<a href="/briefing/">몽글브리핑</a><a href="/lab/">AI 랩 무료 도구</a></nav>\n')
H1, LEAD = "AI·IT 기술 동향", "새로 나온 AI·IT 소식 가운데 유용한 내용을 골라 달라진 점을 알기 쉽게 정리합니다."
WORDS = {"ko": dict(up=H1, href="/tech/", back="기술 동향 목록", all="{} 목록", prev="앞 노트", next="다음 노트"),
         "en": dict(up="AI Insight", href="/insight/", back="AI Insight", all="All {}", prev="Previous note", next="Next note")}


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
    # 코드 칸은 그대로, *기울임*, [글](주소)와 맨 https 주소는 링크로(끝의 괄호·마침표 등은 빼고)
    t = re.sub(r"`([^`]+)`|(?<![*\w])\*([^*\s][^*]*)\*(?![*\w])|\[([^\]]+)\]\((https://[^\s<)]+)\)|(https://(?:[^\s<&]|&amp;)*[^\s<&.,;:!?)])",
               lambda m: f"<code>{m[1]}</code>" if m[1] else f"<em>{m[2]}</em>" if m[2] else f'<a href="{m[4] or m[5]}" rel="noopener">{m[3] or m[5]}</a>', esc(t))
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)


def md(src, stack=False):
    """자유 소제목 마크다운 → HTML (## ### 소제목, 문단, 목록(안에 코드블록 가능), 코드블록, 표, > 인용, ---, 그림). stack: 표를 휴대폰에서 한 줄씩 쌓는 꼴로(tech.css 의 .tc-stack). 쌓아도 표로 읽히게 role 을 적는다"""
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
        elif l.startswith(("## ", "### ")): n = l.index(" "); out.append(f"<h{n}>{inl(l[n + 1:])}</h{n}>"); i += 1
        elif l.startswith("---"): out.append("<hr>"); i += 1
        elif l.startswith(">"):
            q = []
            while i < len(L) and L[i].startswith(">"): q.append(L[i].lstrip("> ")); i += 1
            out.append(f"<blockquote><p>{inl(' '.join(q))}</p></blockquote>")
        elif l.startswith("|"):
            rows = []
            while i < len(L) and L[i].startswith("|"): rows.append([c.strip() for c in L[i].strip().strip("|").split("|")]); i += 1
            cell = lambda c: inl(c).replace("&lt;br&gt;", "<br>")
            td = lambda r, t: "<tr>" + "".join(f"<{t}>{cell(c)}</{t[:2]}>" for c in r) + "</tr>"
            if stack:
                assert len({len(r) for r in rows}) == 1, f"표 칸 수가 줄마다 다름: {rows[0]}"
                th = "".join(f'<th role="columnheader" scope="col">{cell(c)}</th>' for c in rows[0])
                body = "".join(f'<tr role="row"><th role="rowheader" scope="row">{cell(r[0])}</th>' + "".join(f'<td role="cell" data-h="{esc(h)}"><span>{cell(c)}</span></td>' for h, c in zip(rows[0][1:], r[1:])) + "</tr>" for r in rows[2:])
                out.append(f'<table class="tc-stack" role="table"><thead role="rowgroup"><tr role="row">{th}</tr></thead><tbody role="rowgroup">{body}</tbody></table>')
            else: out.append('<div class="tc-scroll" tabindex="0"><table>' + "<thead>" + td(rows[0], 'th scope="col"') + f"</thead><tbody>{''.join(td(r, 'td') for r in rows[2:])}</tbody></table></div>")
        elif m := re.match(r'!\[(.*?)\]\((\S+?)(?: "(.*)")?\)$', l):
            assert (ROOT / "tech" / "img" / m[2]).is_file(), f"그림 파일이 없어요: tech/img/{m[2]}"
            img = f'<img src="/tech/img/{esc(m[2])}" alt="{esc(m[1])}">'
            if stack: img = f'<a href="/tech/img/{esc(m[2])}">{img}</a>'   # 휴대폰 폭에선 화면 그림 속 글자가 작아, 누르면 원본 크기로
            out.append(f'<figure>{img}' + (f"<figcaption>{inl(m[3])}</figcaption>" if m[3] else "") + "</figure>"); i += 1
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
            while i < len(L) and L[i].strip() and not L[i].startswith(("## ", "### ", "---", "```", "|", ">", "![")): q.append(L[i]); i += 1
            out.append(f"<p>{inl(' '.join(q))}</p>")
    return "\n".join(out)


def sparse(f):
    m = re.match(r"---\n(.*?)\n---\n(.*)", f.read_text(encoding="utf-8"), re.S)
    assert m, f"{f.name}: 맨 위 --- 머리말이 없어요"
    p = {k.strip(): v.strip() for k, v in (l.split(":", 1) for l in m.group(1).split("\n") if ":" in l)}
    assert all(p.get(k) for k in ("날짜", "제목", "요약")) and re.fullmatch(r"\d{4}-\d\d-\d\d", p["날짜"]), f"{f.name}: 머리말 칸(날짜·제목·요약) 확인"
    assert not p.get("그림") or (ROOT / "tech" / "img" / p["그림"]).is_file(), f"{f.name}: tech/img/{p.get('그림')} 그림 파일이 없어요"
    text = re.sub(r" ?\{\{있으면 ([\w-]+): (.*?)\}\}", lambda g: " " + g[2] if (f.parent / f"{g[1]}.md").exists() else "", m.group(2))
    p["slug"], p["html"] = f.stem, md(text, stack=f.parent != DIR / "security")
    if f.parent.name == "en":   # 영어 글 속 한글은 읽기 도구가 한국어로 읽게
        p["html"] = re.sub(r"[가-힣]+(?: [가-힣]+)*(?![^<]*>)", r'<span lang="ko">\g<0></span>', p["html"])
    return p


def sposts(name, lang="ko"):
    return sorted((sparse(f) for f in (DIR / name / ("" if lang == "ko" else lang)).glob("*.md")), key=lambda p: (p["날짜"], p["slug"]))


def posts():
    return sorted((parse(f) for f in DIR.glob("*.md")), key=lambda p: (p["날짜"], p["slug"]), reverse=True)


def ymd(d, lang="ko"):
    return briefing.ymd(d) if lang == "ko" else datetime.date.fromisoformat(d).strftime("%B %-d, %Y")


def row(p):
    return (f'<li><a class="tc-row" href="/tech/{p["slug"]}/"><time datetime="{p["날짜"]}">{ymd(p["날짜"])}</time>'
            f'<strong>{esc(p["제목"])}</strong><span>{esc(p["요약"])}</span><b class="tc-tag">{esc(TAGS[p["갈래"]])}</b></a></li>')


def post_body(p):
    parts = [f'<section><h2>무엇이 나왔나</h2><p>{esc(p["무엇"])}</p></section>']
    parts += [f'<section><h2>{"뭐가 새로운가" if h == SEC[0] else h}</h2>{blocks(p["sec"][h])}</section>' for h in SEC if p["sec"].get(h)]
    # 2027-01-02 글부터 원문 주소를 쪽에 보이지 않는다(글 틀에만 남겨 우리가 확인한다). 앞서 올린 글은 그대로
    if p["날짜"] < "2027-01-02": parts.append(f'<section><h2>원문 주소</h2><p><a class="tc-go" href="{esc(p["원문"])}" rel="noopener">원문 보기 · {esc(urlsplit(p["원문"]).hostname.removeprefix("www."))}</a></p></section>')
    img = f'<img class="tc-hero" src="/tech/img/{esc(p["그림"])}" alt="">\n' if p.get("그림") else ""
    return (f'<article class="tc-post">{img}<header><b class="tc-tag">{esc(TAGS[p["갈래"]])}</b><h1>{esc(p["제목"])}</h1>'
            f'<time datetime="{p["날짜"]}">{ymd(p["날짜"])}</time></header>\n' + "\n".join(parts) + '\n</article>\n<nav class="tc-nav"><a href="/tech/">기술 동향 목록</a></nav>')


# 보안 노트 글 끝의 한 줄: (안내, 갈 곳, 링크 글). 표에 없는 글은 NEXT_WEB
NEXT_WEB = ("서비스에 AI를 붙일 계획이라면 맡길 일의 범위부터 함께 정합니다.", "/solutions/consulting/", "AI 도입 컨설팅")
NEXT = {"04-indirect-prompt-injection": ("AI 도구가 읽고 실행할 범위를 팀의 업무에 맞게 설정합니다.", "/solutions/setup/", "AI 도구 설정 대행"),
        "07-echoleak": ("AI에 보내기 전에 이름과 전화번호를 번호표로 바꾸는 도구를 시험판으로 만들었습니다.", "/solutions/#tech", "시크릿원(SecretOne)"),
        "10-model-files": ("기기 안에서만 동작하는 1.44MB 한글 읽기 모델을 직접 만들었습니다.", "/solutions/#tech", "자체 기술")}


def next_line(slug):
    say, href, name = NEXT.get(slug, NEXT_WEB)
    return f'<p class="tc-next">{say} <a href="{href}">{name}</a></p>'


def build(frame, gtm, lang_menu, ko, en, localize):
    ps = posts(); PAGES.clear()
    head = briefing.HEAD.replace('{site}/img/og-security-2.png', '{site}{ogimg}').replace('content="briefing"', 'content="tech"').replace("/briefing/briefing.css", "/tech/tech.css").replace("brf-page", "tc-page").replace("brf-wrap", "tc-wrap")
    pages = [("tech/index.html", dict(ogimg="/img/og-security-2.png", title=f"{H1} · {ko['404.007']}", desc=LEAD, ogtype="website", ogtitle=H1, crumbs=H1),
              f'<header class="tc-head"><h1>{H1}</h1><p>{LEAD}</p></header>\n' + FILTER.format(series="".join(f'<a href="/tech/{k}/">{v["ko"][0]}</a>' for k, v in SERIES.items() if sposts(k))) + f'<ol class="tc-list">{"".join(row(p) for p in ps)}</ol>')]
    for p in ps:
        pages.append((f'tech/{p["slug"]}/index.html', dict(ogimg=f'/tech/img/{p["그림"]}' if p.get("그림") else "/img/og-security-2.png", title=f'{p["제목"]} · {H1}', desc=p["요약"], ogtype="article", ogtitle=p["제목"], crumbs=f"{H1}=/tech/, {p['제목']}"), post_body(p)))
    for name, by in SERIES.items():
        got = {l: sposts(name, l) for l in by}
        for lang, sp in got.items():
            if not sp: continue
            (sh1, slead), w, base = by[lang], WORDS[lang], ("" if lang == "ko" else f"/{lang}") + f"/tech/{name}/"
            back = f'<a href="{w["href"]}">{w["back"]}</a>'
            pages.append((f"{base[1:]}index.html", dict(ogimg="/img/og-security-2.png", title=f"{sh1} · {w['up']}", desc=slead, ogtype="website", ogtitle=sh1, crumbs=f"{w['up']}={w['href']}, {sh1}"),
                          f'<header class="tc-head"><h1>{sh1}</h1><p>{slead}</p></header>\n<ol class="tc-list">' + "".join(
                              f'<li><a class="tc-row" href="{base}{p["slug"]}/"><time datetime="{p["날짜"]}">{ymd(p["날짜"], lang)}</time><strong>{esc(p["제목"])}</strong><span>{esc(p["요약"])}</span></a></li>' for p in sp) + f'</ol>\n<nav class="tc-nav">{back}</nav>',
                          lang, [l for l in got if got[l]]))
            for i, p in enumerate(sp):
                near = [("prev", sp[i-1])] if i else []
                if name != "security" and i + 1 < len(sp): near.append(("next", sp[i+1]))   # 보안 노트는 앞 노트만
                near = "".join(f'<a href="{base}{q["slug"]}/">{w[k]}: {esc(q["제목"])}</a> · ' for k, q in near)
                pages.append((f'{base[1:]}{p["slug"]}/index.html', dict(ogimg=f'/tech/img/{p["그림"]}' if p.get("그림") else "/img/og-security-2.png", title=f'{p["제목"]} · {sh1}', desc=p["요약"], ogtype="article", ogtitle=p["제목"], crumbs=f"{w['up']}={w['href']}, {sh1}={base}, {p['제목']}"),
                              f'<article class="tc-post tc-series"><header><b class="tc-tag">{sh1}</b><h1>{esc(p["제목"])}</h1><time datetime="{p["날짜"]}">{ymd(p["날짜"], lang)}</time></header>\n{p["html"]}\n</article>\n{next_line(p["slug"]) + chr(10) if name == "security" else ""}<nav class="tc-nav">{near}<a href="{base}">{w["all"].format(sh1)}</a> · {back}</nav>',
                              lang, [l for l in got if any(q["slug"] == p["slug"] for q in got[l])]))
    dicts = {"ko": ko, "en": {**ko, **en}}
    names = {l: d.get("_lang.name", l) for l, d in dicts.items()}
    band = (ROOT / "_parts" / "kaei-band.html").read_text(encoding="utf-8")
    for rel, m, body, *x in pages:
        lang, ls = x or ("ko", ["ko"])
        d, rel_ko = dicts[lang], rel.removeprefix("en/")
        body += "\n" + re.sub(r"\{\{([\w.]+)\}\}", lambda x: d[x[1]], band)   # AI 인사이트 글 아래 공통 인증원 띠(통합기획안 4-1의 3)
        path = "/" + rel[:-len("index.html")]
        s = head.format(site=SITE, path=path, site_name=esc(d["404.007"]), body=body, **{k: esc(v) for k, v in m.items()})
        s = s.replace('<html lang="ko">', f'<html lang="{lang}">', 1).replace('content="ko_KR"', f'content="{d["_lang.locale"]}"', 1)
        s = localize(gtm(frame(s, d, set())), lang).replace("{{LANGS}}", lang_menu(rel_ko, lang, ls, names, d))
        urls = {l: f'{SITE}{"" if l == "ko" else "/" + l}/{rel_ko[:-len("index.html")]}' for l in ls}
        s = s.replace("</head>", "".join(f'<link rel="alternate" hreflang="{l}" href="{u}">\n' for l, u in [*urls.items(), ("x-default", urls[ls[0]])]) + (RSS_LINK if m["ogtype"] == "website" and lang == "ko" else "") + '</head>', 1)   # 한국어 목록 쪽에만 RSS 줄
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
    import email.utils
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
