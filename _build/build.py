"""페이지 틀(_src)과 언어별 글(_lang/<언어>.txt)을 합쳐 실제 페이지를 만든다.  사용: python3 _build/build.py

- 틀: _src/ 아래 페이지. 글 자리는 {{열쇠}}. 새 페이지의 글은 python3 _build/extract.py _src/새.html 로 꺼낸다.
- 글: _lang/ko.txt (기본, 주소 /), _lang/en.txt (주소 /en/). 언어를 더하려면 _lang/ja.txt 처럼 파일만 더한다.
  파일 맨 위 ## _lang.name(메뉴에 보일 이름), ## _lang.locale(og:locale) 두 열쇠가 있어야 한다.
  어떤 열쇠가 빠지면 en → ko 순서로 대신 채우고 「번역 빠짐」으로 알려 준다.
- 머리글·바닥글: _parts/header.html, menu.html, footer.html 을 <!--#header--> <!--#footer--> 사이에 끼운다.
- 길 표시: <meta name="mg-crumbs" content="앱=/apps/, 디스크원">  메뉴 표시: <meta name="mg-section" content="apps">
- 함께 만드는 것: 언어 고르기 메뉴, hreflang 링크, sitemap.xml
- 앱 목록·앱 자동 소개 페이지: _src/apps.json 한 줄씩 (_build/apps.py)
"""
import datetime, html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, PARTS, LANG = ROOT / "_src", ROOT / "_parts", ROOT / "_lang"
SITE = "https://monglebee-works.github.io"
sys.path.insert(0, str(ROOT / "_build"))
from extract import read_lang  # noqa: E402
import apps as appdata  # noqa: E402
import playground  # noqa: E402

KEY = re.compile(r"\{\{([\w/-]+\.[\w.-]+)\}\}")


APPS = appdata.load()
TOY_PAGES = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.glob("play/*/index.html"))


def langs():
    names = sorted(p.stem for p in LANG.glob("*.txt"))
    return ["ko"] + [n for n in names if n != "ko"]


def url_of(rel, lang):
    """_src 안 경로 → 그 언어의 주소 (/ 로 시작)."""
    u = "/" + re.sub(r"(^|/)index\.html$", r"\1", rel)
    return u if lang == "ko" else f"/{lang}{u}"


def fill(text, d, missing):
    def one(m):
        k = m.group(1)
        if k not in d:
            missing.add(k); return m.group(0)
        return d[k]
    return KEY.sub(one, text)


def crumbs(spec, d):
    if not spec:
        return ""
    items = [f'<li><a href="/">{d["_ui.home"]}</a></li>']
    for bit in [b.strip() for b in spec.split(",") if b.strip()]:
        label, _, href = bit.partition("=")
        label = html.escape(label.strip())
        items.append(f'<li><a href="{href.strip()}">{label}</a></li>' if href else f'<li aria-current="page">{label}</li>')
    return f'\n<nav class="crumbs" aria-label="{d["_ui.crumbs"]}"><div class="container"><ol>{"".join(items)}</ol></div></nav>'


def localize_links(s, lang, pages):
    """사이트 안 페이지 링크만 그 언어 주소로 바꾼다. 그림·파일·바깥 주소는 그대로."""
    if lang == "ko":
        return s
    def one(m):
        attr, base, path, rest = m.groups()
        rel = path.lstrip("/")
        rel = rel + "index.html" if rel == "" or rel.endswith("/") else rel
        return f'{attr}="{base or ""}/{lang}{path}{rest}"' if rel in pages else m.group(0)
    return re.sub(r'(href|content)="(%s)?(/[^"#?]*)([^"]*)"' % re.escape(SITE), one, s)


def lang_menu(rel, lang, all_langs, names, d):
    cur = ' aria-current="true"'
    items = "".join(
        f'<li><a href="{url_of(rel, l)}" hreflang="{l}" lang="{l}"{cur if l == lang else ""}>{names[l]}</a></li>'
        for l in all_langs)
    return (f'<details class="lang-pick"><summary aria-label="{d["_ui.lang"]}: {names[lang]}">{names[lang]}</summary>'
            f'<ul>{items}</ul></details>')


def frame(s, d, missing):
    """<!--#header--> <!--#footer--> 자리에 머리글(메뉴·길 표시)·바닥글을 끼운다. 다시 돌려도 같은 결과."""
    menu = fill((PARTS / "menu.html").read_text(encoding="utf-8").strip(), d, missing)
    sec = (re.search(r'<meta name="mg-section" content="([^"]*)"', s) or [None, ""])[1]
    spec = (re.search(r'<meta name="mg-crumbs" content="([^"]*)"', s) or [None, ""])[1]
    head = fill((PARTS / "header.html").read_text(encoding="utf-8").strip(), d, missing).replace("{{MENU}}", menu)
    if sec:  # 위쪽 메뉴와 휴대폰 앞 세 칸 모두에 현재 칸 표시
        head = head.replace(f'data-sec="{sec}"', f'data-sec="{sec}" aria-current="page"')
    head += crumbs(spec, d)
    if not playground.SHOW_TEST:  # 테스트 칸 숨김(설정은 playground.py 의 SHOW_TEST 한 줄)
        head = re.sub(r"<!--test-->.*?<!--/test-->", "", head, flags=re.S)
    else:
        head = head.replace("<!--test-->", "").replace("<!--/test-->", "")
    foot = fill((PARTS / "footer.html").read_text(encoding="utf-8").strip(), d, missing)
    s = re.sub(r"<!--#header-->.*?<!--/header-->", lambda m: f"<!--#header-->\n{head}\n<!--/header-->", s, flags=re.S)
    return re.sub(r"<!--#footer-->.*?<!--/footer-->", lambda m: f"<!--#footer-->\n{foot}\n<!--/footer-->", s, flags=re.S)


TOY_EN = re.compile(r'(data-ko="([^"]*)" data-en="([^"]*)"[^>]*>)\2')   # 안쪽 글이 한국어 그대로인 칸 → 영어로


def toy_alts(rel, all_langs):
    return "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}">\n' for l in all_langs) \
        + f'<link rel="alternate" hreflang="x-default" href="{SITE}{url_of(rel, "ko")}">\n'


def toy_meta(slug, name, lang):
    """링크 미리보기(og·트위터) 글과 그림. 그림은 _build/play_og.py 가 만든 /img/og/play-<장난감>[-en].png (제작소 이름·장난감 이름·주소가 들어 있다)."""
    en = lang == "en"
    desc = (f"{name} - a toy from the Monglebee Works Playground. No install, just press." if en
            else f"{name} - 설치 없이 바로 눌러 보는 몽글비제작소 놀이터의 장난감이에요.")
    url = f"{SITE}{url_of(f'play/{slug}/index.html', lang)}"
    img = f"{SITE}/img/og/play-{slug}{'-en' if en else ''}.png"
    t, dsc = html.escape(name + (" · Monglebee Playground" if en else " · 몽글비 놀이터")), html.escape(desc)
    return (f'<meta name="description" content="{dsc}">\n<meta property="og:type" content="website">\n'
            f'<meta property="og:site_name" content="{"Monglebee Works" if en else "몽글비제작소"}">\n'
            f'<meta property="og:locale" content="{"en_US" if en else "ko_KR"}">\n<meta property="og:title" content="{t}">\n'
            f'<meta property="og:description" content="{dsc}">\n<meta property="og:url" content="{url}">\n'
            f'<meta property="og:image" content="{img}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
            f'<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="{img}">\n')


def toys(d, en, all_langs, site_pages):
    """놀이터 장난감 쪽(play/<장난감>/index.html)은 손으로 만든 한국어 쪽: 사이트 머리글·바닥글만 새로 끼운다.
    영어판(en/play/<장난감>/)은 같은 쪽에 영어 글을 끼워 만들고, 쪽 안의 EN 단추를 열 때 한 번 눌러 영어로 시작한다.
    영어 이름은 _lang/en.txt 의 toys.<폴더> 열쇠."""
    files = sorted(ROOT.glob("play/*/index.html"))
    pages = [p.relative_to(ROOT).as_posix() for p in files]
    for f, rel in zip(files, pages):
        missing = set()
        s = f.read_text(encoding="utf-8")
        s = re.sub(r'<link rel="alternate"[^>]*>\n?|<link rel="stylesheet" href="/play/toy-phone.css">\n?|<link rel="stylesheet" href="/play/toy-wide.css">\n?|<script src="/play/toy-lang.js"></script>\n?|<meta property="og:[^>]*>\n?|<meta name="(?:twitter:[^"]*|description)"[^>]*>\n?', "", s)
        s = s.replace("</head>", '<link rel="stylesheet" href="/play/toy-phone.css">\n<link rel="stylesheet" href="/play/toy-wide.css">\n<script src="/play/toy-lang.js"></script>\n</head>', 1)
        slug = f.parent.name
        ko_name = re.search(r"<title>(.*?) · ", s).group(1)
        ko = frame(s, d, missing).replace("{{LANGS}}", "").replace("</head>", toy_alts(rel, all_langs) + toy_meta(slug, ko_name, "ko") + "</head>", 1)
        f.write_text(ko, encoding="utf-8")
        name = en[f"toys.{f.parent.name}"]
        e = re.sub(r'(<meta name="mg-crumbs" content=")[^"]*"', lambda m: f'{m[1]}{html.escape(en["play.016"])}=/play/, {html.escape(name)}"', s, count=1)
        e = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(name)} · Monglebee Playground</title>", e, count=1)
        e = TOY_EN.sub(lambda m: m[1] + m[3], e)
        e = e.replace("monglebee-works.github.io/play", "monglebee-works.github.io/en/play")  # 기록 카드 주소
        d_en = {**d, **en}
        e = frame(e, d_en, missing).replace("{{LANGS}}", "").replace('<html lang="ko">', '<html lang="en">', 1)
        e = localize_links(e, "en", set(site_pages) | set(TOY_PAGES))
        e = e.replace("</head>", f'<link rel="canonical" href="{SITE}{url_of(rel, "en")}">\n' + toy_alts(rel, all_langs) + toy_meta(slug, name, "en") + "</head>", 1)
        out = ROOT / url_of(rel, "en").lstrip("/") / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(e, encoding="utf-8")
        if missing:
            print(f"  [play] 글 파일에 없는 열쇠: {', '.join(sorted(missing))}")
    return len(files)


def build_page(rel, lang, d, all_langs, names, pages, missing):
    today = datetime.date.today()
    auto = {f'{a["slug"]}/index.html': a for a in APPS if not a.get("page")}
    s = appdata.detail(auto[rel], lang, d, today) if rel in auto else (SRC / rel).read_text(encoding="utf-8")
    # 한국어판에만 있는 덩어리(앱스토어용 영어 병기)는 다른 언어판에서 뺀다.
    s = re.sub(r"<!--ko-only-->(.*?)<!--/ko-only-->", (lambda m: m.group(1)) if lang == "ko" else "", s, flags=re.S)
    s = fill(s, d, missing)
    s = s.replace("<!--#apps-grid-->", appdata.grid(APPS, lang, d, today))
    s = s.replace("<!--#playground-->", playground.section(d, today)) if "<!--#playground-->" in s else s
    s = frame(s, d, missing)
    s = s.replace('<html lang="ko">', f'<html lang="{lang}">', 1)
    s = re.sub(r'<meta property="og:locale" content="[^"]*">', f'<meta property="og:locale" content="{d["_lang.locale"]}">', s)
    s = localize_links(s, lang, set(pages) | set(TOY_PAGES))
    # 아래 둘은 언어마다 주소가 달라서 링크 바꾸기 뒤에 넣는다.
    s = s.replace("{{LANGS}}", lang_menu(rel, lang, all_langs, names, d))
    alt = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}">\n' for l in all_langs)
    alt += f'<link rel="alternate" hreflang="x-default" href="{SITE}{url_of(rel, "ko")}">\n'
    s = s.replace("</head>", alt + "</head>", 1)
    out = ROOT / url_of(rel, lang).lstrip("/")
    out = out / "index.html" if str(out).endswith("/") or url_of(rel, lang).endswith("/") else out
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")


def sitemap(pages, all_langs):
    today = datetime.date.today().isoformat()
    rows = []
    for rel in sorted(pages):
        if rel == "404.html":
            continue
        alts = "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}"/>' for l in all_langs)
        for l in all_langs:
            rows.append(f"  <url><loc>{SITE}{url_of(rel, l)}</loc><lastmod>{today}</lastmod>{alts}</url>")
    # 놀이터 장난감(play/<장난감>/)은 _src 밖의 손으로 만든 쪽: 폴더를 읽어 언어마다 한 줄씩 더한다.
    for rel in TOY_PAGES:
        alts = "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}"/>' for l in all_langs)
        for l in all_langs:
            rows.append(f"  <url><loc>{SITE}{url_of(rel, l)}</loc><lastmod>{today}</lastmod>{alts}</url>")
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(rows) + "\n</urlset>\n", encoding="utf-8")
    return len(rows)


if __name__ == "__main__":
    all_langs = langs()
    ko = read_lang(LANG / "ko.txt")
    en = read_lang(LANG / "en.txt")
    pages = sorted([p.relative_to(SRC).as_posix() for p in SRC.rglob("*.html")] + appdata.auto_pages(APPS))
    names = {}
    for lang in all_langs:
        names[lang] = read_lang(LANG / f"{lang}.txt").get("_lang.name", lang)
    for lang in all_langs:
        own = read_lang(LANG / f"{lang}.txt")
        d = {**ko, **en, **own} if lang != "ko" else ko
        missing = set()
        for rel in pages:
            build_page(rel, lang, d, all_langs, names, pages, missing)
        gap = sorted(k for k in set(ko) - set(own) if not k.startswith("_"))
        print(f"[{lang}] {len(pages)}쪽 만듦" + (f", 번역 빠짐 {len(gap)}개: {', '.join(gap[:10])}" if lang != "ko" and gap else ""))
        if missing:
            print(f"  [{lang}] 글 파일에 없는 열쇠: {', '.join(sorted(missing))}")
    print(f"놀이터 장난감 {toys(ko, en, all_langs, pages)}쪽에 머리글·바닥글 끼움")
    print(f"sitemap.xml 주소 {sitemap(pages, all_langs)}개")
