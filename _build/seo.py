"""검색용 마무리: build.py 가 쪽을 다 지은 뒤 한 번 돈다(다시 돌려도 같은 결과).

- canonical 은 쪽마다 제 주소 한 줄로 맞춘다(손으로 만든 놀이터 한국어 쪽엔 없었다).
- <title> 60자 넘으면 「 · 」「 | 」 뒤 꼬리를 하나씩 뗀다(검색 결과에서 잘리지 않게, og:title 은 그대로).
- 구조화 데이터(JSON-LD, <script id="mg-ld">): 홈 Organization+WebSite, 앱 SoftwareApplication(_src/apps.json 값),
  놀이터 장난감·테스트 WebApplication(무료 웹). 별점·리뷰 수는 넣지 않는다(없는 값 금지).
- 첫 <section> 뒤 그림에 loading="lazy"(첫 화면 그림은 그대로), 바깥 글꼴 css 는 렌더를 막지 않게 늦게 붙인다.
"""
import html, json, pathlib, re
from siteurl import MOVE, SITE, YEAR

ROOT = pathlib.Path(__file__).resolve().parent.parent
LD = re.compile(r'<script type="application/ld\+json" id="mg-ld">.*?</script>\n?', re.S)
FONTS = re.compile(r'(?<!<noscript>)<link rel="stylesheet" href="(https://(?:fonts\.googleapis\.com|cdn\.jsdelivr\.net/(?:npm/galmuri|gh/orioncactus/pretendard))[^"]*)">')
# site.css 가 쓰는 글꼴 둘: 쪽에 없으면 site.css 앞에 단다
SITE_CSS = '<link rel="stylesheet" href="/assets/site.css">'
SITE_FONTS = {"pretendard": "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
              "family=Hahmlet": "https://fonts.googleapis.com/css2?family=Hahmlet:wght@800&amp;display=swap"}
# 한 사이트 = 한 이름(구글 사이트 이름 안내: 단체와 WebSite 의 name·alternateName 을 같게). 네이버 연관채널은 sameAs 를 읽는다.
NAME, ALSO = "몽글비제작소", ["몽글비", "Monglebee"]
SAME_AS = re.findall(r'href="(https://[^"]+)"', re.search(r'<nav class="foot-socials".*?</nav>', (ROOT / "_parts" / "footer.html").read_text(encoding="utf-8"), re.S).group(0))   # 바닥글의 우리 채널 그대로
# 앱 쪽 → 앱 종류·운영체제(앱스토어 분류와 같게). 나머지 값은 apps.json 에서.
APP_KIND = {"diskone": ("UtilitiesApplication", "macOS 14+"), "hankan": ("EducationalApplication", "iPadOS 17+, iOS 17+"),
            "day-planner": ("LifestyleApplication", "iOS, iPadOS")}


def url_of(rel):
    return SITE + "/" + re.sub(r"(^|/)index\.html$", r"\1", rel)


def meta(s, attr, name):
    m = re.search(rf'<meta {attr}="{re.escape(name)}" content="([^"]*)"', s)
    return html.unescape(m.group(1)) if m else ""


def pick(v, lang):
    return v.get(lang) or v.get("ko") if isinstance(v, dict) else v


def ld_for(rel, s, apps, live_tests):
    lang = "en" if rel.startswith("en/") else "ko"
    path = rel[3:] if lang == "en" else rel
    url, desc, home = url_of(rel), meta(s, "name", "description"), f"{SITE}{'/en' if lang == 'en' else ''}/"
    org = {"@type": "Organization", "@id": f"{SITE}/#org", "name": NAME, "alternateName": ALSO,  # 한 단체는 한·영 쪽 모두 같은 이름
           "url": f"{SITE}/", "logo": f"{SITE}/img/og-security-2.png", "sameAs": SAME_AS}
    if path == "index.html":
        return [org, {"@type": "WebSite", "@id": f"{home}#site", "name": NAME, "alternateName": ALSO, "url": home, "inLanguage": lang, "publisher": {"@id": f"{SITE}/#org"}}]
    slug = path.split("/")[0]
    if path == f"{slug}/index.html" and slug in APP_KIND:
        a = next(x for x in apps if x["slug"] == slug)
        cat, os_ = APP_KIND[slug]
        d = {"@type": "SoftwareApplication", "name": pick(a["name"], lang), "description": desc, "url": url, "operatingSystem": os_,
             "applicationCategory": cat, "inLanguage": lang, "publisher": {"@id": f"{SITE}/#org"}}
        if a.get("pic"): d["screenshot"] = SITE + pick(a["pic"], lang)
        if a.get("get", {}).get("url"): d["downloadUrl"] = pick(a["get"]["url"], lang)
        if a.get("free"): d["offers"] = {"@type": "Offer", "price": "0", "priceCurrency": "KRW" if lang == "ko" else "USD"}
        if slug == "diskone":
            version = a.get("version")
            if not version and d.get("downloadUrl"):
                match = re.search(r"diskone-([\d.]+)/", d["downloadUrl"])
                version = match.group(1) if match else ""
            if version: d["softwareVersion"] = version
        return [org, d]
    m = re.fullmatch(r"(play|test)/([\w-]+)/index\.html", path)
    if m and (m[1] == "play" or m[2] in live_tests):
        name = re.split(r" · ", meta(s, "property", "og:title"))[0]
        return [org, {"@type": "WebApplication", "name": name, "description": desc, "url": url, "applicationCategory": "EntertainmentApplication",
                      "operatingSystem": "Any (web browser)", "browserRequirements": "Requires JavaScript", "inLanguage": lang, "isAccessibleForFree": True,
                      "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW" if lang == "ko" else "USD"}, "publisher": {"@id": f"{SITE}/#org"}}]
    return None


def short_title(t):
    while len(html.unescape(t)) > 60:
        cut = max(t.rfind(" · "), t.rfind(" | "))
        if cut <= 0: break
        t = t[:cut]
    return t


def lazy_after_first_section(s):
    i = s.find("</section>", s.find("<main"))
    if i < 0: return s
    t = s[i:]
    # 로고 그림은 머리글과 같은 그림이라 늦게 읽지 않는다
    return s[:i] + re.sub(r"<img\b(?![^>]*\bloading=)", lambda m: m[0] if 'class="logo"' in t[max(0, m.start() - 60):m.start()] else '<img loading="lazy"', t)


def fix(rel, s, apps, live_tests):
    s = LD.sub("", s)
    # canonical 은 쪽마다 제 주소 하나(놀이터 영어판은 한국어 쪽을 읽어 지으므로 겹치지 않게 늘 새로 단다)
    moved = re.search(r'<link rel="canonical" href="([^"]+)"', s) if 'content="0; url=/' in s else None  # 사이트 안 넘김 쪽(lab.py MOVED)은 새 주소를 대표로 둔다
    s = re.sub(r'<link rel="canonical"[^>]*>\n?', "", s)
    s = s.replace("</head>", f'<link rel="canonical" href="{moved[1] if moved else url_of(rel)}">\n</head>', 1)
    # 글자 종류 표시는 <head> 맨 앞에: 통계 코드 뒤면 첫 1024바이트를 넘는데, 새 자리는 응답에 charset 을 적지 않아 글자가 깨질 수 있다
    # 그 바로 뒤에 옛 주소 손님을 새 주소로 보내는 한 줄(siteurl.MOVE). 통계 코드보다 먼저 돌아 옛 주소 방문은 세지 않는다
    s = re.sub(r'\n?<meta name="color-scheme"[^>]*>', "", s)  # 사파리 적응형 다크 모드가 밝은 쪽을 멋대로 어둡게 바꾸지 않게(light only)
    s = re.sub(r'\n?<meta charset="utf-8">', "", s, count=1).replace("\n" + MOVE, "").replace("\n" + YEAR, "").replace("<head>", '<head>\n<meta charset="utf-8">\n<meta name="color-scheme" content="light only">\n' + MOVE + ("\n" + YEAR if "© 20" in s else ""), 1)
    s = re.sub(r"<title>(.*?)</title>", lambda m: f"<title>{short_title(m[1])}</title>", s, count=1, flags=re.S)
    if 'name="robots" content="noindex' not in s:
        g = ld_for(rel, s, apps, live_tests)
        if g:
            j = json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False).replace("</", "<\\/")
            s = s.replace("</head>", f'<script type="application/ld+json" id="mg-ld">{j}</script>\n</head>', 1)
    s = re.sub(r'(class="logo" href="[^"]*"><img) loading="lazy"', r"\1", s)  # 예전 빌드가 붙인 것 걷기(놀이터 쪽은 제 파일을 다시 읽음)
    s = lazy_after_first_section(s)
    if rel == "lab/index.html":   # 랩 첫 쪽 바닥글은 하위 쪽과 같게: 도장·아이콘을 늦게 읽지 않는다(안 그러면 390 화면에서 빈 칸으로 보임)
        i = s.find('<footer class="site-foot">'); s = s[:i] + s[i:].replace(' loading="lazy"', "")
    for key, url in SITE_FONTS.items():
        if key not in s: s = s.replace(SITE_CSS, f'<link rel="stylesheet" href="{url}">\n{SITE_CSS}', 1)
    # 글꼴 css 는 그림을 그린 뒤 붙인다(글자는 기본 글꼴로 먼저 보이고 글꼴이 오면 바뀜). 자바스크립트가 꺼져 있으면 noscript 로.
    return FONTS.sub(lambda m: f'<link rel="stylesheet" href="{m[1]}" media="print" onload="this.media=\'all\'"><noscript><link rel="stylesheet" href="{m[1]}"></noscript>', s)


def run(apps, tests):
    live = {t["slug"] for t in tests if t.get("live")}
    n = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if rel.split("/")[0].startswith((".", "_", "node_modules")) or "<head>" not in (s := p.read_text(encoding="utf-8")):
            continue
        out = fix(rel, s, apps, live)
        if out != s:
            p.write_text(out, encoding="utf-8"); n += 1
    return n


if __name__ == "__main__":
    # 스스로 확인: 꼬리 떼기, 다시 돌려도 같음
    assert short_title("A" * 50 + " · B" * 5) == "A" * 50 + " · B" * 2
    t = '<html><head><title>x</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?a"></head><body><main><section><img src="a"></section><img src="b"></main></body></html>'
    once = fix("play/coin/index.html", t.replace("</head>", '<meta property="og:title" content="동전 · 놀이터"><meta name="description" content="d"></head>'), [], set())
    assert 'loading="lazy"' not in fix("x", '<head></head><main><section></section><a class="logo" href="/"><img src="l"></a></main>', [], set())
    assert fix("x", '<head>\n<script></script>\n<meta charset="utf-8">\n</head>', [], set()).startswith('<head>\n<meta charset="utf-8">\n<script>')
    assert once == fix("play/coin/index.html", once, [], set()) and once.count("mg-ld") == 1 and '<img loading="lazy" src="b"' in once and '<img src="a"' in once
    print("seo.py 스스로 확인 통과")
