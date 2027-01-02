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
import datetime, html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, PARTS, LANG = ROOT / "_src", ROOT / "_parts", ROOT / "_lang"
sys.path.insert(0, str(ROOT / "_build"))
import extract  # noqa: E402
from siteurl import HOST, SITE, put  # noqa: E402
import apps as appdata  # noqa: E402
import playground  # noqa: E402
import briefing  # noqa: E402
import tech  # noqa: E402
import lab  # noqa: E402
import press  # noqa: E402
import friend_banner  # noqa: E402
import shop as shopdata  # noqa: E402
import partners  # noqa: E402

# 이일 팀장 광고(한국어판만). 석 달 뒤 뺄 때: FRIEND_ON 을 False 로 바꾸고 빌드하면 첫 화면 띠·바닥글 한 줄·아래 자리가 한 번에 빠진다.
FRIEND_ON = True
FRIEND_FOOT = '<footer class="site-foot">'   # 띠는 본문이 끝나고 바닥글이 시작되기 바로 앞(결과·공유 단추를 밀지 않는 자리)
FRIEND_SPOTS = [   # (쪽, 꼴: banner 띠 / line 한 줄, 이 글자 바로 앞에 끼움). 한 쪽에 하나, 위에서부터 먼저 맞는 줄을 쓴다
    ("play/index.html", "banner", FRIEND_FOOT),            # 놀이터 목록
    ("play/*/index.html", "banner", FRIEND_FOOT),          # 놀이터 장난감
    ("play/*/r/*/index.html", "banner", FRIEND_FOOT),      # 놀이터 결과 쪽
    ("test/index.html", "banner", FRIEND_FOOT),            # 테스트 목록
    ("test/*/index.html", "banner", FRIEND_FOOT),          # 테스트
    ("test/*/r/*/index.html", "banner", FRIEND_FOOT),      # 테스트 결과 쪽
    ("tech/index.html", "line", '<aside class="kaei-band"'),   # 기술 동향 목록 끝(인증원 띠와 붙지 않게 그 앞)
    ("tech/*/index.html", "line", '<nav class="tc-nav"'),  # 기술 동향 글 끝
    ("tech/mac-storage/*/index.html", "line", '<nav class="tc-nav"'),   # 맥 저장장치 노트 글 끝
    ("briefing/index.html", "line", "</main>"),            # 몽글브리핑 목록 끝
    ("briefing/*/index.html", "line", '<nav class="brf-nav"'),   # 몽글브리핑 글 끝
]
FRIEND_SKIP = {"test/couple-trip/index.html",   # 결과 옆에 띠가 이미 있다(adBox)
               "play/handwriting-contest/index.html", "play/pen-contest/index.html",   # 사진을 받는 글씨자랑(개인정보 방침이 딸린 쪽)
               "play/ladder/index.html", "play/roulette/index.html",   # 카페쉼 탁자에서 여는 쪽: 광고 없음
               "tech/security/index.html"}   # 보안 노트
friend_banner.ON = FRIEND_ON

GTM = (PARTS / "gtm.html").read_text(encoding="utf-8")   # 구글 태그(gtag.js, G-Y33WY2ESCS)+mgTrack: 모든 쪽 <head> 바로 뒤. 고칠 곳은 _parts/gtm.html 한 곳


def gtm(s):
    """<head> 바로 뒤에 구글 태그를 한 번만 끼운다(이미 있으면 그대로)."""
    return s if "G-Y33WY2ESCS" in s else s.replace("<head>", "<head>\n" + GTM, 1)


def read_lang(path):
    return {k: put(v) for k, v in extract.read_lang(path).items()}


KEY = re.compile(r"\{\{([\w/-]+\.[\w.-]+)\}\}")


APPS = appdata.load()
INSIGHT = tech.insight_parts()   # 첫 화면·/insight/ 의 최근 글(한국어 글이라 영어판에도 그대로)
SHOP = shopdata.load()
KO_ONLY = ["sigh/index.html", "play/handwriting-contest/index.html", "play/handwriting-contest/privacy.html", "play/pen-contest/index.html", "play/pen-contest/privacy.html", "play/ladder/index.html", "play/roulette/index.html", "connect/index.html", "readtest/index.html", "hankan/font/index.html"]   # 한국어로만 내는 손으로 만든 쪽
TOY_PAGES = sorted(r for p in ROOT.glob("play/*/index.html") if (r := p.relative_to(ROOT).as_posix()) not in KO_ONLY)
# 테스트·번역기(/test/<이름>/): _src/test/tests.json = 목록(live 가 true 인 것만 보임), _src/test/results.json = 결과별 주소(/test/<이름>/r/<결과>/)
TESTS = json.loads((SRC / "test" / "tests.json").read_text(encoding="utf-8")) if (SRC / "test" / "tests.json").exists() else []
RESULTS = json.loads((SRC / "test" / "results.json").read_text(encoding="utf-8")) if (SRC / "test" / "results.json").exists() else {}
# 서랍: live 가 false 인 테스트는 쪽 파일만 두고 목록·sitemap 에서 빼며 noindex 를 넣는다(주소로 직접 오면 열림).
DRAWER = {t["slug"] for t in TESTS if not t.get("live")}
def drawer(rel): return rel.startswith("test/") and rel.split("/")[1] in DRAWER
def noindex(s): return s.replace("</head>", '<meta name="robots" content="noindex">\n</head>', 1)
RESULT_PAGES = sorted(f"test/{t}/r/{r['key']}/index.html" for t, v in RESULTS.items() for r in v)
# 결과 유형이 정해진 장난감(_src/play-results.json): 결과별 주소 /play/<장난감>/r/<결과>/ 와 결과별 og 그림(play/<장난감>/r/<결과>/og.png, _build/play_og.py 가 만든다)
PLAY_RESULTS = json.loads((SRC / "play-results.json").read_text(encoding="utf-8")) if (SRC / "play-results.json").exists() else {}
PLAY_RESULT_PAGES = sorted(f"play/{t}/r/{r['key']}/index.html" for t, v in PLAY_RESULTS.items() for r in v)


# 영어 글이 아직 없는 _src 쪽: 한국어만 만든다. 영어 글을 _lang/en.txt 에 넣으면 여기서 뺀다.
KO_SRC = {"notice/diskone-next-update.html", "hankan/guide/handwriting-checklist/index.html", "hankan/guide/handwriting-practice-plan/index.html", "hankan/guide/handwriting-font-compare/index.html"}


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
    return put(KEY.sub(one, text))


def crumbs(spec, d):
    if not spec:
        return ""
    items = [f'<li><a href="/">{d["_ui.home"]}</a></li>']
    for bit in [b.strip() for b in re.split(r"(?<=/),", spec) if b.strip()]:   # 주소(/로 끝남) 뒤 쉼표에서만 나눈다: 제목 속 쉼표는 글자
        label, href = (re.fullmatch(r"(.*)=(/\S*)", bit) or re.fullmatch(r"(.*)()", bit)).groups()   # 주소는 끝의 「=/…」만, 제목 속 = 는 글자로 둔다
        label = html.escape(html.unescape(label.strip()))   # 만드는 쪽이 이미 escape 한 값이라 한 번 풀어야 두 번 바뀌지 않음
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


def localize_img(s, lang):
    """화면 그림(.jpg)은 img/<언어>/ 에 같은 이름이 있으면 그 언어 화면 그림으로 바꾼다(없으면 한국어 그림 그대로)."""
    if lang == "ko":
        return s
    return re.sub(r'(src|href)="/img/([\w-]+\.jpg)"', lambda m: f'{m.group(1)}="/img/{lang}/{m.group(2)}"' if (ROOT / "img" / lang / m.group(2)).exists() else m.group(0), s)


def lang_menu(rel, lang, all_langs, names, d):
    cur = ' aria-current="true"'
    items = "".join(
        f'<li><a href="{url_of(rel, l)}" hreflang="{l}" lang="{l}"{cur if l == lang else ""}>{names[l]}</a></li>'
        for l in all_langs)
    return (f'<details class="lang-pick"><summary aria-label="{d["_ui.lang"]}: {names[lang]}">{names[lang]}</summary>'
            f'<ul>{items}</ul></details>')


# 위 메뉴 다섯 칸(회사·제품·솔루션·AI 인사이트·인증원)에 옛 갈래(mg-section)를 묶는다. 놀이터·테스트(젤리비 서랍)는 메뉴 칸이 없어 표시 없음.
SEC_MENU = {"story": "about", "notice": "about", "press": "about", "brand": "about", "friends": "about", "shop": "apps",
            "tech": "insight", "briefing": "insight", "lab": "insight", "play": "", "test": ""}


def frame(s, d, missing):
    """<!--#header--> <!--#footer--> 자리에 머리글(메뉴·길 표시)·바닥글을 끼운다. 다시 돌려도 같은 결과."""
    menu = fill((PARTS / "menu.html").read_text(encoding="utf-8").strip(), d, missing)
    sec = (re.search(r'<meta name="mg-section" content="([^"]*)"', s) or [None, ""])[1]
    spec = (re.search(r'<meta name="mg-crumbs" content="([^"]*)"', s) or [None, ""])[1]
    head = fill((PARTS / "header.html").read_text(encoding="utf-8").strip(), d, missing).replace("{{MENU}}", menu)
    sec = SEC_MENU.get(sec, sec)  # 옛 갈래 이름 → 새 위 메뉴 칸(통합기획안 3-2)
    if sec:  # 위쪽 메뉴와 휴대폰 앞 네 칸 모두에 현재 칸 표시
        head = head.replace(f'data-sec="{sec}"', f'data-sec="{sec}" aria-current="page"')
    head += crumbs(spec, d)
    # AI 랩 칸(메뉴·탭 줄 맨 앞): 랩을 만들 때 모든 언어에. 영어 쪽도 한국어 /lab/ 로 간다(hreflang="ko"). 끄기는 _build/lab.py 의 LAUNCH
    keep = lab.on()
    head = re.sub(r"([ \t]*)<!--lab-->(.*?)<!--/lab-->(\n?)", (lambda m: m.group(1) + m.group(2) + m.group(3)) if keep else "", head, flags=re.S)
    if not playground.SHOW_TEST:  # 테스트 칸 숨김(설정은 playground.py 의 SHOW_TEST 한 줄)
        head = re.sub(r"<!--test-->.*?<!--/test-->", "", head, flags=re.S)
    else:
        head = head.replace("<!--test-->", "").replace("<!--/test-->", "")
    foot = friend_banner.render(fill((PARTS / "footer.html").read_text(encoding="utf-8").strip(), d, missing), d, fill)
    # 표시 주석(<!--#header--> 등)은 마지막에 strip.py 가 지우므로, 손으로 만든 쪽(놀이터·한숨)처럼 제자리에서 다시 만드는 쪽은 표시 없이 머리글·바닥글 덩어리 모양으로도 찾는다.
    if "<!--#header-->" in s:
        s = re.sub(r"<!--#header-->.*?<!--/header-->", lambda m: f"<!--#header-->\n{head}\n<!--/header-->", s, flags=re.S)
    else:
        s = re.sub(r'<a class="skip" href="#main">[^<]*</a>\s*<header class="site-head">.*?</header>(?:\s*<nav class="crumbs".*?</nav>)?', lambda m: head, s, count=1, flags=re.S)
    if "<!--#footer-->" in s:
        return re.sub(r"<!--#footer-->.*?<!--/footer-->", lambda m: f"<!--#footer-->\n{foot}\n<!--/footer-->", s, flags=re.S)
    return re.sub(r'<footer class="site-foot">.*?</footer>', lambda m: foot, s, count=1, flags=re.S)


TOY_EN = re.compile(r'(data-ko="([^"]*)" data-en="([^"]*)"[^>]*>)\2')   # 안쪽 글이 한국어 그대로인 칸 → 영어로

TOY_ARIA_EN = {"기록 카드": "Record card", "기록 카드 미리보기": "Record card preview", "모든 단위": "All units", "다른 장난감": "Other toys", "참은 기록 미리보기": "Record preview",
               "영수증": "Receipt", "안내": "Note", "모아 둔 이름": "Saved names"}   # 화면 낭독용 이름표


def toy_alts(rel, all_langs):
    return "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}">\n' for l in all_langs) \
        + f'<link rel="alternate" hreflang="x-default" href="{SITE}{url_of(rel, "ko")}">\n'


def toy_list(ko, en):
    """놀이터 목록(_src/play/index.html)의 카드 순서대로 [{slug, color, name, desc}] (한·영). 「다른 장난감」 카드와 결과 쪽 아래 카드가 쓴다."""
    src = (SRC / "play" / "index.html").read_text(encoding="utf-8")
    out = []
    for slug, color, key in re.findall(r'<a class="toy[^"]*" href="/play/([\w-]+)/" style="--c: var\(--(\w+)\)">\s*\{\{(play\.\d+)\}\}', src):
        one = lambda d, pat: html.unescape(re.search(pat, d[key], re.S).group(1)).strip()
        out.append({"slug": slug, "color": color, "name": {"ko": one(ko, r"<strong>(.*?)</strong>"), "en": one(en, r"<strong>(.*?)</strong>")},
                    "desc": {"ko": one(ko, r'class="toy-say">(.*?)</span>'), "en": one(en, r'class="toy-say">(.*?)</span>')}})
    return out


def toys_data_js(ko, en):
    """play/toys-data.js: 공유 줄(toy-share.js)이 읽는 장난감 목록과 결과 열쇠. 직접 고치지 않는다."""
    keys = {t: [r["key"] for r in v] for t, v in PLAY_RESULTS.items()}
    (ROOT / "play" / "toys-data.js").write_text("// build.py 가 _src/play/index.html·_src/play-results.json 에서 만든다. 직접 고치지 않는다.\nwindow.MG_TOYS = "
        + json.dumps(toy_list(ko, en), ensure_ascii=False) + ";\nwindow.MG_TOY_RESULTS = " + json.dumps(keys, ensure_ascii=False) + ";\n", encoding="utf-8")


RESULT_TXT = {"ko": {"try": "나도 해 보기", "others": "다른 장난감", "all": "놀이터 전체 보기", "home": "몽글비제작소 홈", "suffix": "몽글비 놀이터", "alt": "{n} 결과 카드"},
              "en": {"try": "Try it too", "others": "Other toys", "all": "See all toys", "home": "Monglebee Works home", "suffix": "Monglebee Playground", "alt": "{n} result card"}}

RESULT_PAGE = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{site_name}">
<meta property="og:locale" content="{locale}">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{site}{path}">
<meta property="og:image" content="{site}{path}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{site}{path}og.png">
<meta name="mg-crumbs" content="{crumbs}">
<link rel="icon" href="/img/jellybee.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&amp;display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/play/toy-result.css">
</head>
<body class="toy-page result-page">
<!--#header--><!--/header-->
<main id="main" class="shell">
<p class="eyebrow">{toyname}</p>
<h1 class="title">{name}</h1>
<p class="intro">{line}</p>
<img class="resultpic" src="{path}og.png" width="1200" height="630" alt="{alt}">
<a class="btn-main" href="{pre}/play/{slug}/?rec=result">{try_}</a>
<h2 class="othersh">{others_h}</h2>
<div class="others">{others}</div>
<p class="tiny"><a href="{pre}/play/">{all_}</a> · <a href="{pre}/">{home}</a></p>
</main>
<!--#footer--><!--/footer-->
</body>
</html>
"""


def toy_results(all_langs, names, ko, en, pages):
    """결과별 쪽: /play/<장난감>/r/<결과>/ (한국어), /en/play/... (영어). 제목·미리보기(og)는 정적 글로 넣는다(크롤러는 자바스크립트를 안 돌림)."""
    count, lst = 0, toy_list(ko, en)
    for lang in all_langs:
        own = read_lang(LANG / f"{lang}.txt")
        d = {**ko, **en, **own} if lang != "ko" else ko
        pre, X, esc = ("" if lang == "ko" else f"/{lang}"), RESULT_TXT.get(lang, RESULT_TXT["en"]), html.escape
        pl = lambda x: x["name"].get(lang, x["name"]["en"])
        for slug, items in PLAY_RESULTS.items():
            i = next(k for k, t in enumerate(lst) if t["slug"] == slug)
            pick = [t for t in lst[i + 1:] + lst[:i]][:3]
            others = "".join(f'<a class="toy" href="{pre}/play/{t["slug"]}/?rec={slug}" style="--c: var(--{t["color"]})"><span class="toy-icon"><img class="px" src="/img/px/play-{t["slug"]}.svg" width="16" height="16" alt=""></span>'
                             f'<span class="toy-body"><strong>{esc(pl(t))}</strong><span class="toy-say">{esc(t["desc"].get(lang, t["desc"]["en"]))}</span></span></a>' for t in pick)
            tn = lst[i]["name"].get(lang, lst[i]["name"]["en"])
            for r in items:
                rel = f"play/{slug}/r/{r['key']}/index.html"
                path = url_of(rel, lang); nm = r["name"][0 if lang == "ko" else 1]; ln = r["line"][0 if lang == "ko" else 1]
                s = RESULT_PAGE.format(title=esc(f"{nm} · {tn} · {X['suffix']}"), desc=esc(ln), site=SITE, path=path, site_name=esc(d["404.007"]), locale=d["_lang.locale"],
                    ogtitle=esc(f"{tn}: {nm}"), crumbs=esc(f"{d['play.016']}={pre}/play/, {tn}={pre}/play/{slug}/, {nm}"), toyname=esc(tn), name=esc(nm), line=esc(ln),
                    alt=esc(X["alt"].replace("{n}", nm)), pre=pre, slug=slug, try_=X["try"], others_h=X["others"], others=others, all_=X["all"], home=X["home"])
                missing = set()
                s = gtm(frame(s, d, missing))
                s = s.replace('<html lang="ko">', f'<html lang="{lang}">', 1)
                s = localize_links(s, lang, set(pages) | set(TOY_PAGES))
                s = s.replace("{{LANGS}}", lang_menu(rel, lang, all_langs, names, d))
                alt = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}">\n' for l in all_langs) + f'<link rel="alternate" hreflang="x-default" href="{SITE}{url_of(rel, "ko")}">\n'
                s = s.replace("</head>", alt + "</head>", 1)
                out = ROOT / path.lstrip("/") / "index.html"
                out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8"); count += 1
    return count


def toy_title(slug, name, d):
    """<title>: 이름 · (검색어 꼬리, 글 파일 seo.<장난감>.title 이 있을 때만) · 놀이터 이름."""
    en = d["_lang.locale"].startswith("en")
    tail = d.get(f"seo.{slug}.title")
    return " · ".join([name] + ([tail] if tail else []) + ["Monglebee Playground" if en else "몽글비 놀이터"])


def toy_meta(slug, name, lang, d):
    """링크 미리보기(og·트위터) 글과 그림. 그림은 _build/play_og.py 가 만든 /img/og/play-<장난감>[-en].png (제작소 이름·장난감 이름·주소가 들어 있다).
    설명문: 글 파일에 seo.<장난감>.desc(사람들이 치는 말을 넣은 한 줄)가 있으면 그것, 없으면 기본 틀."""
    en = lang == "en"
    desc = d.get(f"seo.{slug}.desc") or (f"{name} - a toy from the Monglebee Works Playground. No install, just press." if en
            else f"{name} - 설치 없이 바로 눌러 보는 몽글비제작소 놀이터의 장난감이에요.")
    url = f"{SITE}{url_of(f'play/{slug}/index.html', lang)}"
    img = f"{SITE}/img/og/play-{slug}{'-en' if en else ''}.png"
    t, dsc = html.escape(toy_title(slug, name, d)), html.escape(desc)
    return (f'<meta name="description" content="{dsc}">\n<meta property="og:type" content="website">\n'
            f'<meta property="og:site_name" content="{"Monglebee Works" if en else "몽글비제작소"}">\n'
            f'<meta property="og:locale" content="{"en_US" if en else "ko_KR"}">\n<meta property="og:title" content="{t}">\n'
            f'<meta property="og:description" content="{dsc}">\n<meta property="og:url" content="{url}">\n'
            f'<meta property="og:image" content="{img}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
            f'<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="{img}">\n')


def toys(d, en, all_langs, site_pages, names):
    """놀이터 장난감 쪽(play/<장난감>/index.html)은 손으로 만든 한국어 쪽: 사이트 머리글·바닥글만 새로 끼운다.
    영어판(en/play/<장난감>/)은 같은 쪽에 영어 글을 끼워 만들고, 쪽 안의 EN 단추를 열 때 한 번 눌러 영어로 시작한다.
    영어 이름은 _lang/en.txt 의 toys.<폴더> 열쇠."""
    files = sorted(ROOT.glob("play/*/index.html"))
    pages = [p.relative_to(ROOT).as_posix() for p in files]
    for f, rel in zip(files, pages):
        missing = set()
        s = friend_banner.OLD.sub("", f.read_text(encoding="utf-8"))   # 지난 빌드가 끼운 이일 팀장 띠는 떼고 시작(영어판에 묻어가지 않게)
        s = re.sub(r'<link rel="alternate"[^>]*>\n?|<link rel="stylesheet" href="/play/toy-phone.css">\n?|<link rel="stylesheet" href="/play/toy-wide.css">\n?|<script src="/play/toy-lang.js"></script>\n?|<script src="/play/toys-data.js"></script>\n?|<script src="/play/toy-share.js"></script>\n?|<script src="/mg-image.js"></script>\n?|<script src="/mg-kakao.js"></script>\n?|<meta property="og:[^>]*>\n?|<meta name="(?:twitter:[^"]*|description)"[^>]*>\n?', "", s)
        s = gtm(s).replace("</head>", '<link rel="stylesheet" href="/play/toy-phone.css">\n<link rel="stylesheet" href="/play/toy-wide.css">\n<script src="/play/toy-lang.js"></script>\n<script src="/play/toys-data.js"></script>\n<script src="/mg-image.js"></script>\n<script src="/mg-kakao.js"></script>\n<script src="/play/toy-share.js"></script>\n</head>', 1)
        slug = f.parent.name
        ko_name = re.search(r"<title>(.*?) · ", s).group(1)
        s = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(toy_title(slug, ko_name, d))}</title>", s, count=1)
        ko = frame(s, d, missing).replace("{{LANGS}}", lang_menu(rel, "ko", all_langs, names, d)).replace("</head>", toy_alts(rel, all_langs) + toy_meta(slug, ko_name, "ko", d) + "</head>", 1)
        f.write_text(ko, encoding="utf-8")
        if rel in KO_ONLY:   # 영어판 없음. 언어 표시는 ko_only() 가 고친다
            continue
        name = en[f"toys.{f.parent.name}"]
        e = re.sub(r'(<meta name="mg-crumbs" content=")[^"]*"', lambda m: f'{m[1]}{html.escape(en["play.016"])}=/play/, {html.escape(name)}"', s, count=1)
        e = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(toy_title(slug, name, en))}</title>", e, count=1)
        e = TOY_EN.sub(lambda m: m[1] + m[3], e)
        e = re.sub(r'aria-label="([^"]+)"', lambda m: f'aria-label="{TOY_ARIA_EN.get(m[1], m[1])}"', e)
        e = e.replace(f"{HOST}/play", f"{HOST}/en/play")  # 기록 카드 주소
        d_en = {**d, **en}
        e = frame(e, d_en, missing).replace('<html lang="ko">', '<html lang="en">', 1)
        e = localize_links(e, "en", set(site_pages) | set(TOY_PAGES))
        e = e.replace("{{LANGS}}", lang_menu(rel, "en", all_langs, names, d_en))  # 언어 목록은 링크 영어화 뒤에 끼운다(앞이면 「한국어」 링크도 /en/ 으로 바뀐다)
        e = e.replace("</head>", f'<link rel="canonical" href="{SITE}{url_of(rel, "en")}">\n' + toy_alts(rel, all_langs) + toy_meta(slug, name, "en", en) + "</head>", 1)
        out = ROOT / url_of(rel, "en").lstrip("/") / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(e, encoding="utf-8")
        if missing:
            print(f"  [play] 글 파일에 없는 열쇠: {', '.join(sorted(missing))}")
    return len(files)


def L(o, lang):
    """{"ko": …, "en": …} 칸에서 그 언어 글을(없으면 한국어)."""
    return o.get(lang) or o["ko"]


def tests_grid(lang):
    """/test/ 목록의 카드들. 완성된(live) 테스트만."""
    pre = "" if lang == "ko" else f"/{lang}"
    return "\n".join(
        f'      <a class="toy" href="{pre}/test/{t["slug"]}/" style="--c: var(--{t["color"]})"><span class="toy-icon"><img class="px" src="/img/px/test-{t["slug"]}.svg" width="16" height="16" alt=""></span>'
        f'<span class="toy-body"><strong>{html.escape(L(t["name"], lang))}</strong><span class="toy-say">{html.escape(L(t["desc"], lang))}</span></span></a>'
        for t in TESTS if t.get("live"))


TEST_SEASON = ("morning-card", "2027-01-01")   # /test/ 맨 위 철 맞춤 큰 칸: (테스트, 이 날 0시부터 숨김). 한 줄 글은 test/index.season


def tests_season(lang, d):
    slug, until = TEST_SEASON
    t = next((x for x in TESTS if x["slug"] == slug and x.get("live")), None)
    if not t:
        return ""
    pre = "" if lang == "ko" else f"/{lang}"
    return (f'    <a data-until="{until}" class="toy toy-big season" href="{pre}/test/{slug}/" style="--c: var(--{t["color"]})"><span class="toy-icon"><img class="px" src="/img/px/test-{slug}.svg" width="16" height="16" alt=""></span>'
            f'<span class="toy-body"><span class="toy-tag">{d["test/index.season-tag"]}</span><strong>{html.escape(L(t["name"], lang))}</strong><span class="toy-say">{d["test/index.season"]}</span><span class="btn">{d["home.feat.btn"]}</span></span></a>')


# 놀이터·테스트 목록 카드 위에 이미 있는 결과 카드 그림(og)을 크게 붙인다(12/13 첫인상). 장난감: /img/og/play-<이름>[-en].png, 테스트: /[en/]test/<이름>/og.png
OG_CARD = re.compile(r'(<a\b[^>]*?class="toy(?: toy-big)?(?: season)?" href="((?:/en)?)/(play|test)/([\w-]+)/"[^>]*>)')


def og_cards(s, lang):
    def one(m):
        pre, kind, slug = m[2], m[3], m[4]
        src = f"/img/og/play-{slug}{'-en' if lang == 'en' else ''}.png" if kind == "play" else f"{pre}/test/{slug}/og.png"
        lazy = "" if "season" in m[1] else ' loading="lazy"'   # 맨 위 철 맞춤 칸 그림은 바로 불러온다
        return m[1] + f'<img class="toy-og" src="{src}" width="1200" height="630"{lazy} alt="">'
    return OG_CARD.sub(one, s)


def others(slug, lang, n=3):
    """결과 쪽 아래 「다른 테스트」 카드: 이 테스트 다음 순서부터 n개. 링크 꼬리표 ?rec=<이 테스트> 로 어디서 왔는지 알린다."""
    live = [t for t in TESTS if t.get("live")]
    i = next((k for k, t in enumerate(live) if t["slug"] == slug), -1)
    pick = [t for t in live[i + 1:] + live[:max(i, 0)] if t["slug"] != slug][:n]
    pre = "" if lang == "ko" else f"/{lang}"
    return "".join(
        f'<a class="toy" href="{pre}/test/{t["slug"]}/?rec={slug}" style="--c: var(--{t["color"]})"><span class="toy-icon"><img class="px" src="/img/px/test-{t["slug"]}.svg" width="16" height="16" alt=""></span>'
        f'<span class="toy-body"><strong>{html.escape(L(t["name"], lang))}</strong><span class="toy-say">{html.escape(L(t["desc"], lang))}</span></span></a>' for t in pick)


def test_data_js():
    """test/tests-data.js: 시작 쪽 스크립트가 「다른 테스트」 카드를 그릴 때 읽는 목록(live 만, 한·영)."""
    live = [{"slug": t["slug"], "color": t["color"], "name": t["name"], "desc": t["desc"]} for t in TESTS if t.get("live")]
    (ROOT / "test" / "tests-data.js").write_text("// build.py 가 _src/test/tests.json 에서 만든다. 직접 고치지 않는다.\nwindow.MG_TESTS = " + json.dumps(live, ensure_ascii=False) + ";\n", encoding="utf-8")


VILLAGE_NEWS_MAX = 6   # 마을 소식함에 보이는 소식 수(최근 것부터)


def village_news_js():
    """village/소식.js: 마을 소식함의 「몽글비 소식」이 읽는 목록. 다 만든 소식 쪽(notice/index.html)의 공지 목록을 그대로 옮긴다."""
    row = re.compile(r'<li><a href="([^"]+)"[^>]*><time datetime="([^"]+)">(.*?)</time><div><span class="tag[^"]*">(.*?)</span><h3>(.*?)</h3><p>(.*?)</p></div></a></li>')
    out = {}
    for lang, rel in (("ko", "notice/index.html"), ("en", "en/notice/index.html")):
        posts = re.search(r'<ul class="posts">(.*?)</ul>', (ROOT / rel).read_text(encoding="utf-8"), re.S).group(1)
        rows = row.findall(posts)
        assert len(rows) == posts.count("<li>"), f"{rel}: 공지 줄 꼴이 달라 마을 소식을 못 만듦"
        out[lang] = [{"href": h, "day": d, "date": html.unescape(t), "tag": html.unescape(g), "title": html.unescape(n), "text": html.unescape(p)}
                     for h, d, t, g, n, p in sorted(rows, key=lambda r: r[1], reverse=True)[:VILLAGE_NEWS_MAX]]
    (ROOT / "village" / "소식.js").write_text("// build.py 가 notice/index.html 의 공지 목록에서 만든다. 직접 고치지 않는다.\nwindow.VILLAGE_NEWS = "
        + json.dumps(out, ensure_ascii=False) + ";\n", encoding="utf-8")
    return len(out["ko"])


TEST_RESULT_PAGE = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{site_name}">
<meta property="og:locale" content="{locale}">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{site}{path}">
<meta property="og:image" content="{site}{path}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{site}{path}og.png">
<meta name="mg-section" content="test">
<meta name="mg-crumbs" content="{crumbs}">
<link rel="icon" href="/img/jellybee.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&amp;display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/test/test.css">
</head>
<body class="toy-page test-page">
<!--#header--><!--/header-->
<main id="main" class="shell resultpage">
<p class="eyebrow">{testname}</p>
<h1 class="title">{name}</h1>
<p class="intro">{line}</p>
<img class="resultpic" src="{path}og.png" width="1200" height="630" alt="{alt}">
{more}<a class="btn-main as-link" href="{pre}/test/{slug}/?rec=result">{try_}</a>
<h2 class="othersh">{others_h}</h2>
<div class="others">{others}</div>
<p class="tiny"><a href="{pre}/test/">{all_}</a> · <a href="{pre}/">{home}</a></p>
</main>
<!--#footer--><!--/footer-->
</body>
</html>
"""


def test_results(all_langs, names, ko, en, pages):
    """결과별 쪽: /test/<이름>/r/<결과>/ (한국어), /en/test/<이름>/r/<결과>/ (영어). 제목·미리보기(og)는 정적 글로 넣는다(크롤러는 자바스크립트를 안 돌림).
    og 그림은 _build/play_og.py 가 같은 폴더에 og.png 로 만든다."""
    count = 0
    for lang in all_langs:
        own = read_lang(LANG / f"{lang}.txt")
        d = {**ko, **en, **own} if lang != "ko" else ko
        pre = "" if lang == "ko" else f"/{lang}"
        for slug, items in RESULTS.items():
            t = next(x for x in TESTS if x["slug"] == slug)
            for r in items:
                rel = f"test/{slug}/r/{r['key']}/index.html"
                path = url_of(rel, lang); tn = L(t["name"], lang); nm = L(r["name"], lang)
                esc = html.escape
                more = ""
                if r.get("more"):
                    more = "<ul class=\"more\">" + "".join("<li>" + re.sub(r"§(.*?)§", r'<span lang="ko">\1</span>', esc(x)) + "</li>" for x in L(r["more"], lang)) + "</ul>\n"
                s = TEST_RESULT_PAGE.format(
                    title=esc(f"{nm} · {tn} · {d['test/result.suffix']}"), desc=esc(L(r.get("desc") or r["line"], lang)), site=SITE, path=path, site_name=esc(d["404.007"]),
                    locale=d["_lang.locale"], ogtitle=esc(f"{tn}: {nm}"), crumbs=esc(f"{d['test/result.crumb']}={pre}/test/, {tn}={pre}/test/{slug}/, {nm}"),
                    testname=esc(tn), name=esc(nm), line=re.sub(r"§(.*?)§", r'<span lang="ko">\1</span>', esc(L(r["line"], lang))), alt=esc(d["test/result.alt"].replace("{n}", nm)), more=more, pre=pre, slug=slug,
                    try_=esc(d["test/result.try"]), others_h=esc(d["test/result.others"]), others=others(slug, lang), all_=esc(d["test/result.all"]), home=esc(d["test/common.home"]))
                missing = set()
                s = gtm(frame(s, d, missing))
                s = s.replace('<html lang="ko">', f'<html lang="{lang}">', 1)
                s = localize_links(s, lang, set(pages) | set(TOY_PAGES))
                s = s.replace("{{LANGS}}", lang_menu(rel, lang, all_langs, names, d))
                alt = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}">\n' for l in all_langs)
                alt += f'<link rel="alternate" hreflang="x-default" href="{SITE}{url_of(rel, "ko")}">\n'
                s = s.replace("</head>", alt + "</head>", 1)
                if slug in DRAWER: s = noindex(s)
                out = ROOT / path.lstrip("/") / "index.html"
                out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8"); count += 1
    return count


def diskone_store(lang):
    """디스크원 내려받기 카드 안 앱스토어 단추. _src/diskone/appstore.json 의 url 이 있을 때만 켜진다."""
    store = json.loads((SRC / "diskone" / "appstore.json").read_text(encoding="utf-8")).get("url", "")
    if isinstance(store, dict):
        store = store.get(lang) or store.get("en") or store.get("ko") or ""
    else:
        store = store.strip()
    return f' <a class="btn res-store" href="{html.escape(store)}" target="_blank" rel="noopener">{{{{diskone.appstore}}}}</a>' if store else ""


def build_page(rel, lang, d, all_langs, names, pages, missing):
    today = datetime.date.today()
    auto = {f'{a["slug"]}/index.html': a for a in APPS if not a.get("page")}
    s = appdata.detail(auto[rel], lang, d, today) if rel in auto else (SRC / rel).read_text(encoding="utf-8")
    # 한국어판에만 있는 덩어리(앱스토어용 영어 병기)는 다른 언어판에서 뺀다.
    s = re.sub(r"<!--ko-only-->(.*?)<!--/ko-only-->", (lambda m: m.group(1)) if lang == "ko" else "", s, flags=re.S)
    s = s.replace("<!--#top-apps-->", (PARTS / "top-apps.html").read_text(encoding="utf-8"))   # 대표 앱 둘(첫 화면·/apps/ 같이)
    band = (PARTS / "kaei-band.html").read_text(encoding="utf-8")   # 인증원 띠(통합기획안 4-1): 몽글비 쪽에서 인증원 색이 나오는 유일한 자리
    s = s.replace("<!--#kaei-band-->", band).replace("<!--#kaei-band-insight-->", band)
    s = s.replace("<!--#diskone-store-->", diskone_store(lang))
    s = fill(s, d, missing)
    for k, v in INSIGHT.items():   # 영어 첫 화면은 한국어 글 목록 대신 안내 한 줄(인사이트 쪽은 「한국어 글」 안내와 함께 목록)
        en_note = {"<!--#home-insight-->": "hm.ins.note", "<!--#insight-lab-->": "in.lab.note"}.get(k) if lang != "ko" else None
        s = s.replace(k, d[en_note] if en_note else v if lang == "ko" else v.replace('<b class="tag">보안 노트</b>', '<b class="tag">Security note</b>').replace('<b class="tag">앱 개발에 바로 쓸 것</b>', '<b class="tag">For app developers</b>'))   # 랩 도구는 한국어뿐이라 영어판엔 안내 한 줄
    s = s.replace("<!--#tech-apps-->", appdata.tech_rows(APPS, lang, d))
    s = s.replace("<!--#apps-grid-->", appdata.grid(APPS, lang, d, today))
    s = s.replace("<!--#shop-products-->", shopdata.grid(SHOP, lang, d)).replace("<!--#shop-mini-->", shopdata.mini(SHOP, lang, d))
    s = s.replace("<!--#tests-grid-->", tests_grid(lang)).replace("<!--#tests-season-->", tests_season(lang, d))
    s = s.replace("<!--#season-js-->", f"<script>{playground.SEASON_JS}</script>")
    s = s.replace("<!--#playground-->", playground.section(d, today)) if "<!--#playground-->" in s else s
    s = s.replace("<!--#shorts-nav-->", playground.shorts_nav(d)).replace("<!--#shorts-nav-low-->", playground.shorts_nav(d, "sn-low"))
    s = s.replace("<!--#partners-->", partners.directory(d, lang, today)).replace("<!--#partners-strip-->", partners.strip(d, today))
    s = gtm(frame(friend_banner.render(s, d, fill), d, missing))
    s = s.replace('<html lang="ko">', f'<html lang="{lang}">', 1)
    s = re.sub(r'<meta property="og:locale" content="[^"]*">', f'<meta property="og:locale" content="{d["_lang.locale"]}">', s)
    s = localize_links(s, lang, set(pages) | set(TOY_PAGES))
    if rel in ("play/index.html", "test/index.html"):
        s = og_cards(s, lang)
    s = localize_img(s, lang)
    # 아래 둘은 언어마다 주소가 달라서 링크 바꾸기 뒤에 넣는다.
    s = s.replace("{{LANGS}}", lang_menu(rel, lang, all_langs, names, d))
    alt = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}">\n' for l in all_langs)
    alt += f'<link rel="alternate" hreflang="x-default" href="{SITE}{url_of(rel, "ko")}">\n'
    if rel == "hankan/index.html": alt += f'<link rel="alternate" hreflang="vi" href="{SITE}/hankan/vi/">\n'   # 손으로 만든 베트남어 쪽
    s = s.replace("</head>", alt + "</head>", 1)
    if drawer(rel): s = noindex(s)
    if rel == "index.html" and lang == "ko": s = s.replace("</head>", tech.RSS_LINK + "</head>", 1)   # 한국어 첫 화면에 새 글 목록(rss.xml) 줄
    out = ROOT / url_of(rel, lang).lstrip("/")
    out = out / "index.html" if str(out).endswith("/") or url_of(rel, lang).endswith("/") else out
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")


# 한국어만 내는 손으로 만든 쪽(실험용): 머리글·바닥글·구글 태그만 끼운다. 영어판·놀이터 목록에는 넣지 않는다(사이트맵에는 seo_check 가 요구해서 넣는다).
VILLAGE = ["village/index.html"]   # 손으로 만든 따로 선 쪽(마을 구경): 사이트맵에 한국어로만 한 줄


def ko_only(ko, all_langs, names):
    for rel in KO_ONLY:
        f = ROOT / rel
        s = re.sub(r'<link rel="alternate"[^>]*>\n?', "", f.read_text(encoding="utf-8"))
        s = gtm(frame(s, ko, set())).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], names, ko))
        path = url_of(rel, "ko")
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
        f.write_text(s, encoding="utf-8")
    return len(KO_ONLY)


def sm_alts(rel, all_langs):
    return "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{url_of(rel, l)}"/>' for l in all_langs) \
        + f'<xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{url_of(rel, "ko")}"/>'


# 보조 사이트맵(sitemap-core.xml): 서치 콘솔에 따로 내는 핵심 쪽 묶음. 쪽을 더하거나 뺄 때 여기 한 줄.
CORE = ["index.html", "en/index.html", "diskone/index.html", "en/diskone/index.html", "diskone/help/index.html",
        "diskone/help/system-data/index.html", "diskone/help/trash-space/index.html", "diskone/help/update-space/index.html",
        "diskone/help/before-recovery/index.html", "hankan/index.html", "hankan/guide/bad-handwriting/index.html", "hankan/guide/handwriting-font/index.html", "hankan/guide/ipad-apple-pencil/index.html", "hankan/guide/handwriting-checklist/index.html", "hankan/guide/handwriting-practice-plan/index.html", "hankan/guide/handwriting-font-compare/index.html", "diskone/help/ssd-health/index.html", "diskone/help/disk-speed/index.html", "en/hankan/index.html", "hankan/vi/index.html", "vi/ten-tieng-han/index.html", "apps/index.html", "day-planner/index.html",
        "play/index.html", "play/countdown/index.html", "play/resolution-expiry/index.html", "play/late-snack/index.html", "play/silly-award/index.html",
        "play/useless/index.html", "play/hold/index.html", "play/backward-clock/index.html", "test/index.html", "village/index.html"]


def sitemap_core(today):
    missing = [r for r in CORE if not (ROOT / r).exists()]
    assert not missing, f"sitemap-core 에 없는 쪽: {missing}"
    rows = "".join(f"  <url><loc>{SITE}{url_of(r, 'ko')}</loc><lastmod>{today}</lastmod></url>\n" for r in CORE)
    (ROOT / "sitemap-core.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows + "</urlset>\n", encoding="utf-8")


def hosting():
    """올리는 자리(Cloudflare Workers 정적 파일) 설정과 robots.txt. _headers·_redirects 는 밖에 안 보인다.
    .html 주소는 그대로 200 으로 연다: 그냥 두면 307 로 끝이 잘린 주소로 넘어가 대표 주소·검색 확인 파일과 어긋난다."""
    pages = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*.html")
                   if p.name not in ("index.html", "404.html") and not any(x.startswith((".", "_")) for x in p.relative_to(ROOT).parts))
    (ROOT / "_redirects").write_text("# build.py 가 만든다\n" + "".join(f"/{p} /{p[:-5]} 200\n" for p in pages), encoding="utf-8")
    (ROOT / "_headers").write_text("# build.py 가 만든다. 첫 묶음은 예전 주소에 열려 있던 쪽도 자료를 읽게, 둘째 묶음은 시험 주소가 검색에 안 잡히게\n"
        "/*\n  Access-Control-Allow-Origin: *\n\nhttps://:project.:subdomain.workers.dev/*\n  X-Robots-Tag: noindex\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\nSitemap: {SITE}/sitemap-core.xml\n", encoding="utf-8")
    return len(pages)


def sitemap(pages, all_langs):
    today = datetime.date.today().isoformat()
    rows = []
    for rel in sorted(pages):
        if rel in ("404.html", "kakao-channel/index.html") or drawer(rel):
            continue
        ls = ["ko"] if rel in KO_SRC else all_langs
        alts = sm_alts(rel, ls)
        for l in ls:
            rows.append(f"  <url><loc>{SITE}{url_of(rel, l)}</loc><lastmod>{today}</lastmod>{alts}</url>")
    # 놀이터 장난감(play/<장난감>/)은 _src 밖의 손으로 만든 쪽: 폴더를 읽어 언어마다 한 줄씩 더한다.
    for rel in TOY_PAGES + PLAY_RESULT_PAGES:
        alts = sm_alts(rel, all_langs)
        for l in all_langs:
            rows.append(f"  <url><loc>{SITE}{url_of(rel, l)}</loc><lastmod>{today}</lastmod>{alts}</url>")
    for rel in RESULT_PAGES:   # 테스트 결과별 쪽
        if drawer(rel): continue
        alts = sm_alts(rel, all_langs)
        for l in all_langs:
            rows.append(f"  <url><loc>{SITE}{url_of(rel, l)}</loc><lastmod>{today}</lastmod>{alts}</url>")
    for rel in briefing.PAGES + tech.PAGES + lab.PAGES + KO_ONLY + VILLAGE + press.PAGES + ["hankan/vi/index.html", "vi/ten-tieng-han/index.html"]:   # 한국어만 내는 쪽(몽글브리핑, 실험용 한숨 버튼, 마을)
        if rel in ("connect/index.html", "readtest/index.html"): continue   # 시험판 받는 쪽: noindex
        rows.append(f"  <url><loc>{SITE}{url_of(rel, 'ko')}</loc><lastmod>{today}</lastmod></url>")
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(rows) + "\n</urlset>\n", encoding="utf-8")
    sitemap_core(today)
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
        mine = pages if lang == "ko" else [p for p in pages if p not in KO_SRC]
        for rel in mine:
            build_page(rel, lang, d, ["ko"] if rel in KO_SRC else all_langs, names, mine, missing)
        gap = sorted(k for k in set(ko) - set(own) if not k.startswith("_"))
        print(f"[{lang}] {len(mine)}쪽 만듦" + (f", 번역 빠짐 {len(gap)}개: {', '.join(gap[:10])}" if lang != "ko" and gap else ""))
        if missing:
            print(f"  [{lang}] 글 파일에 없는 열쇠: {', '.join(sorted(missing))}")
    print(f"놀이터 장난감 {toys(ko, en, all_langs, pages, names)}쪽에 머리글·바닥글 끼움")
    print(f"한국어만 쪽 {ko_only(ko, all_langs, names)}쪽에 머리글·바닥글 끼움")
    test_data_js()
    print(f"몽글브리핑 {briefing.build(frame, gtm, lang_menu, ko)}쪽 만듦(한국어만)")
    print(f"AI·IT 기술 동향 {tech.build(frame, gtm, lang_menu, ko, en, lambda s, lang: localize_links(s, lang, set(pages)))}쪽 만듦(영어는 연재만)")
    print(f"보도자료 {press.build(frame, gtm, lang_menu, ko)}쪽 만듦(한국어만)")
    print(f"AI 랩 {lab.build(frame, lang_menu, ko)}쪽 만듦(미리보기일 때만, 한국어만)")
    print(f"테스트 결과별 쪽 {test_results(all_langs, names, ko, en, pages)}쪽 만듦")
    toys_data_js(ko, en)
    print(f"마을 소식함 소식 {village_news_js()}줄 만듦")
    print(f"놀이터 결과 쪽 {toy_results(all_langs, names, ko, en, pages)}쪽 만듦")
    fb = friend_banner.place(FRIEND_SPOTS, FRIEND_SKIP, ko, fill)
    print(f"이일 팀장 광고 자리: 띠 {fb['banner']}쪽, 한 줄 {fb['line']}쪽 (첫 화면 띠·바닥글 한 줄·couple-trip 은 따로)")
    print(f"sitemap.xml 주소 {sitemap(pages, all_langs)}개")
    print(f"올리는 자리 설정(_headers·_redirects·robots.txt): .html 주소 {hosting()}개")
    import seo  # noqa: E402  (canonical·제목 길이·구조화 데이터·그림 늦게 읽기·글꼴 css, _build/seo.py)
    print(f"검색 마무리 {seo.run(APPS, TESTS)}쪽 고침")
    import strip  # noqa: E402  (맨 마지막: 나가는 모든 쪽에서 만든 사람용 주석을 지운다. 틀의 주석은 그대로)
    print(f"만든 사람용 주석 지움: {strip.run()}쪽 고침")
    print(f"rss.xml 새 글 {tech.rss()}편")
