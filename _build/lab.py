"""몽글비 AI 랩(/lab/). LAUNCH = True 면 늘 만든다(메뉴·탭 줄·사이트맵 포함). False 면 LAB_PREVIEW=1 일 때만.
- 만들지 않을 때는 /lab/ 폴더를 통째로 지운다(지난 결과가 남아 공개되지 않게).
- 랩 첫 화면 「AI 에이전트 원클릭 세팅기」 칸 모양 시안: LOOK = "a"(목록 줄, 기본) 또는 "b"(꿀색 큰 칸). 고르는 곳은 여기 한 줄, 모양은 lab.css 의 [data-look="b"].
- 원본: _templates/lab/pages.json(쪽 목록·제목·설명) + _templates/lab/<이름>.html(본문) + lab.css·*.js(그대로 복사).
- 모든 처리는 쓰는 사람 기기 안에서 한다. 그래서 우리 쪽에서는 구글 태그·바깥 글꼴을 넣지 않는다(공개 주소에는 클라우드플레어 방문 통계 꼬리표가 따로 붙는다):
  사이트 모양(assets/site.css)은 lab/site-local.css 로 복사해 쓴다. 카카오 공유는 누를 때만 SDK 를 받는다.
- 한국어만."""
import html, json, os, pathlib, re, shutil
from siteurl import SITE

ROOT = pathlib.Path(__file__).resolve().parent.parent
TPL = ROOT / "_templates" / "lab"
OUT = ROOT / "lab"
PAGES = []   # build() 가 채운다: 사이트맵에 넣을 주소 조각
esc = html.escape


LAUNCH = True   # 런칭 판: 미리보기 값 없이 만든다
LOOK = "a"      # 시안 고르기: "a" 또는 "b"
# 쪽마다 바닥 문장: True 면 LOCAL_LINE, 글이면 그 쪽만의 문장, 없거나 False 면 쓰지 않음. 서버로 보내는 도구를 더하면 그 쪽은 False 로 둔다(값이 없으면 False).
LOCAL_ONLY = {"": False, "setting": True, "count": True, "resize": True, "pdf": True,
              "title": "길이 재기와 제목 후보는 이 기기 안에서 만들고, 쓴 글은 우리 쪽으로 오지 않아요.",
              "prompt": "부탁 문장은 이 기기 안에서 만들고, 쓴 글은 우리 쪽으로 오지 않아요.",
              "polish": "고칠 곳 찾기는 이 기기 안에서 하고, 쓴 글은 우리 쪽으로 오지 않아요.",
              "name": "이름 후보는 이 기기 안에서 만들고, 넣은 말은 우리 쪽으로 오지 않아요.",
              "bg": "배경 지우기는 이 기기 안에서 하고, 고른 사진은 우리 쪽으로 오지 않아요.",
              "upscale": "그림 키우기는 이 기기 안에서 하고, 고른 사진은 우리 쪽으로 오지 않아요.",
              "bgswap": "배경 바꾸기는 이 기기 안에서 하고, 고른 사진은 우리 쪽으로 오지 않아요."}   # 붙여 넣는 순간 다른 사이트로 간다는 안내와 부딪히지 않게
LOCAL_LINE = "쓴 글과 고른 파일은 이 기기 밖으로 나가지 않아요."
STATS = "방문 통계를 위해 클라우드플레어 웹 애널리틱스를 씁니다. 이 통계는 쿠키를 쓰지 않습니다."   # 구글 태그가 없는 쪽의 통계 문장


def foot_line(slug):
    v = LOCAL_ONLY.get(slug, False)
    return v if isinstance(v, str) else (LOCAL_LINE if v else "")


def on():
    return LAUNCH or os.environ.get("LAB_PREVIEW") == "1"


HEAD = """<!DOCTYPE html>
<html lang="ko" data-look="{look}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{site_name}">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{site}{path}">
<meta property="og:image" content="{site}{ogimg}">
<meta name="twitter:card" content="summary_large_image">
<meta name="mg-section" content="lab">
<meta name="mg-crumbs" content="{crumbs}">
<link rel="icon" href="/img/jellybee.svg" type="image/svg+xml">
<link rel="stylesheet" href="/lab/site-local.css">
<link rel="stylesheet" href="/lab/lab.css">
{ld}</head>
<body class="lab-page">
<!--#header--><!--/header-->
<main id="main" class="lab-wrap">
{body}
</main>
<!--#footer--><!--/footer-->
{scripts}
</body>
</html>
"""


# 도구 쪽 공통 꼬리: 알려 주기(카톡·다른 앱·주소 복사) + 이어서 하기. 본문의 <!--#lab-share--> 자리에 들어간다.
SHARE = """<section class="lab-sec lab-share" aria-labelledby="share-h">
<h2 id="share-h">이 도구 알려 주기</h2>
<p class="lab-note">도구 주소만 보내요. 쓴 글과 고른 파일은 주소에 들어가지 않아요. 받은 사람에게는 이 도구가 바로 열려요.</p>
<div class="lab-row">
<button type="button" class="lab-btn lab-kakao" data-share="kakao">카카오톡</button>
<button type="button" class="lab-btn lab-quiet" data-share="sns">다른 앱으로</button>
<button type="button" class="lab-btn lab-quiet" data-share="copy">주소 복사</button>
</div>
<p class="lab-say" role="status" data-share-say></p>
</section>
<section class="lab-sec lab-next" aria-labelledby="next-h">
<h2 id="next-h">이어서 하기</h2>
<ul class="lab-list">{rows}</ul>
</section>"""


# 도구 쪽 하나의 틀(2판): pages.json 에 "faq" 가 있는 쪽은 본문의 <!--#lab-share--> 자리에 아래 순서로 넣는다.
# 결과 알려 주기(해 본 결과 한 줄 + 주소, 한 줄은 도구 js 가 window.lab.line 에 넣음) → 광고 자리(비워 두고 숨김) → 이 도구 다음엔(next 앞 둘)
# → 쓰는 법(how) → 이럴 때 쓰세요(when) → 자주 묻는 질문(faq, 검색용 구조화 자료도 머리에). 바닥 문장은 LOCAL_ONLY.
SHARE2 = """<section class="lab-sec lab-share" aria-labelledby="share-h">
<h2 id="share-h">결과 공유</h2>
<p class="lab-note">결과 한 줄과 이 페이지 주소만 공유합니다. 입력한 글과 선택한 파일은 보내지 않습니다.</p>
<div class="lab-row">
<button type="button" class="lab-btn lab-kakao" data-share="kakao">카카오톡</button>
<button type="button" class="lab-btn lab-quiet" data-share="sns">다른 앱으로</button>
<button type="button" class="lab-btn lab-quiet" data-share="copy">결과·주소 복사</button>
</div>
<p class="lab-say" role="status" data-share-say></p>
</section>
<div class="lab-ad" data-ad-slot hidden></div>
<section class="lab-sec lab-next" aria-labelledby="next-h">
<h2 id="next-h">함께 쓰는 도구</h2>
<ul class="lab-list">{rows}</ul>
</section>
<section class="lab-sec lab-how" aria-labelledby="how-h">
<h2 id="how-h">사용 방법</h2>
<ol>{how}</ol>
</section>
<section class="lab-sec lab-how" aria-labelledby="when-h">
<h2 id="when-h">이런 경우에 유용합니다</h2>
<ul>{when}</ul>
</section>
<section class="lab-sec lab-faq" aria-labelledby="faq-h">
<h2 id="faq-h">자주 묻는 질문</h2>
{faq}
</section>"""


def tail(p, by):
    nxt = p.get("next", [])[:2] if "faq" in p else p.get("next", [])
    rows = "".join(f'<li><a href="/lab/{n}/"><strong>{esc(by[n]["name"])}</strong><span>{esc(by[n]["line"])}</span></a></li>' for n in nxt)
    if "faq" not in p:
        return SHARE.format(rows=rows)
    li = lambda xs: "".join(f"<li>{esc(x)}</li>" for x in xs)
    faq = "\n".join(f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in p["faq"])
    return SHARE2.format(rows=rows, how=li(p["how"]), when=li(p["when"]), faq=faq)


def ld(p):
    """자주 묻는 질문을 검색용 구조화 자료(FAQPage)로. 쪽 안의 글과 같은 내용."""
    if "faq" not in p:
        return ""
    d = {"@context": "https://schema.org", "@type": "FAQPage",
         "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in p["faq"]]}
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False).replace("</", "<\\/") + "</script>\n"


def build(frame, lang_menu, ko):
    """frame/lang_menu 는 build.py 의 것(머리글·바닥글·언어 칸을 같은 틀로). 구글 태그(gtm)는 일부러 넣지 않는다."""
    PAGES.clear()
    if not on():
        shutil.rmtree(OUT, ignore_errors=True)
        return 0
    OUT.mkdir(exist_ok=True)
    css = (ROOT / "assets" / "site.css").read_text(encoding="utf-8")
    (OUT / "site-local.css").write_text(css.replace('"Hah' + 'mlet", ', ""), encoding="utf-8")
    for f in TPL.iterdir():
        if f.suffix in (".css", ".js"):
            shutil.copyfile(f, OUT / f.name)
    names = {"ko": ko.get("_lang.name", "한국어")}
    ps = json.loads((TPL / "pages.json").read_text(encoding="utf-8"))
    by = {p["slug"]: p for p in ps}
    for p in ps:
        rel = f'lab/{p["slug"] + "/" if p["slug"] else ""}index.html'
        path = "/" + rel[:-len("index.html")]
        body = (TPL / f'{p["slug"] or "index"}.html').read_text(encoding="utf-8").replace("<!--#lab-share-->", tail(p, by) if p["slug"] else "")
        scripts = "".join(f'<script src="/lab/{s}" defer></script>\n' for s in p.get("js", []))
        if p["slug"]:   # 도구 쪽: 공유 줄이 카카오 공유를 쓸 때만 mg-kakao.js 를 읽는다(SDK 는 누를 때 받음)
            scripts = '<script src="/mg-kakao.js" defer></script>\n<script src="/lab/lab.js" defer></script>\n' + scripts
        else:
            scripts = '<script src="/lab/lab.js" defer></script>\n' + scripts
        crumbs = "몽글비 AI 랩" if not p["slug"] else f'몽글비 AI 랩=/lab/, {p["name"]}'
        s = HEAD.format(look=LOOK, site=SITE, path=path, site_name=esc(ko["404.007"]), title=esc(p["title"]), ogtitle=esc(p["og"]),
                        desc=esc(p["desc"]), crumbs=esc(crumbs), body=body.strip(), scripts=scripts.strip(),
                        ogimg=esc(p.get("ogimg", "/img/og-security-2.png")), ld=ld(p))
        s = frame(s, ko, set()).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], names, ko))
        # 바닥글: 친구 광고 줄은 지금 빼 둔다(광고 자리는 나중에 정함). 통계 문장 자리에는 STATS 를 쓰고, 기기 안에서만 도는 쪽(LOCAL_ONLY)은 그 앞에 「기기 밖으로 안 나감」을 붙인다.
        # 공개 주소는 클라우드플레어가 방문 통계 꼬리표를 붙이므로 「통계 없음」·「광고 없음」은 쓰지 않는다.
        s = re.sub(r'<p class="foot-bottom foot-friend">.*?</p>\n?', "", s, flags=re.S).replace(ko["common.041"], " ".join(filter(None, [foot_line(p["slug"]), STATS])))
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
        out = ROOT / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
        PAGES.append(rel)
    build_sub(frame, lang_menu, ko)
    return len(PAGES)


# ---- 컨설팅·강의·AI 실험·제안서 (_src/lab/*.frag, 모양은 consult.css 의 lc- 이름: 도구 쪽 lab.css 와 겹치지 않게) ----
SRC = ROOT / "_src" / "lab"
SUBHEAD = HEAD.split("{ld}")[0].replace('<html lang="ko" data-look="{look}">', '<html lang="ko">').replace(
    '<link rel="stylesheet" href="/lab/lab.css">', '<link rel="stylesheet" href="/lab/consult.css">') + """</head>
<body class="lc-page">
<!--#header--><!--/header-->
<main id="main" class="lc-wrap">
{body}
</main>
<!--#footer--><!--/footer-->
</body>
</html>
"""


def frag(name, ko):
    s = (SRC / f"{name}.frag").read_text(encoding="utf-8").replace("{{lab.name}}", ko["lab.name"])
    return s.replace("<!--CONTACT-->", (SRC / "contact.frag").read_text(encoding="utf-8").strip())


def log_rows():
    lines = json.loads((SRC / "experiment.json").read_text(encoding="utf-8"))["lines"]
    if not lines:
        return "<p>아직 기록이 없습니다. 실제 지출이나 수익이 발생하면 이 페이지에 추가합니다.</p>"
    rows = "\n".join(f'<li>{esc(l["date"])} · {esc(l["stage"])} · {esc(l["what"])} {esc(l["balance"])}</li>' for l in lines)
    return f'<ol class="lc-log">\n{rows}\n</ol>\n<p>다음 기록은 실제 지출이나 수익이 발생하면 이 페이지에 추가합니다.</p>'


MOVED = {"lab/consulting/index.html": "/solutions/consulting/", "lab/class/index.html": "/solutions/course/"}


def build_sub(frame, lang_menu, ko):
    n = ko["lab.name"]; names = {"ko": ko.get("_lang.name", "한국어")}
    exp = frag("experiment", ko).replace("<!--LOG-->", log_rows())
    spec = [
        # 컨설팅·강의는 솔루션으로 옮김(통합기획안 3-2). 옛 주소 /lab/consulting/·/lab/class/ 는 아래 MOVED 가 넘김 쪽으로 남긴다
        ("solutions/consulting/index.html", "소규모 회사 AI 도입 컨설팅 · 몽글비제작소 솔루션", "매일 수작업으로 처리하던 반복 업무를 AI로 자동화할 수 있도록, 회사의 업무 흐름에 맞춰 AI 도구를 함께 설정합니다.",
         "솔루션=/solutions/, 소규모 회사 AI 도입 컨설팅", frag("consulting", ko)),
        ("solutions/course/index.html", "AI 직원 만들기 강의 · 몽글비제작소 솔루션", "코딩 경험이 없어도 업무를 돕는 AI 직원을 직접 만들어 보는 강의입니다. 바이브 코딩 첫걸음부터 다섯 과정을 소개합니다.", "솔루션=/solutions/, AI 직원 만들기 강의", frag("class", ko)),
        ("lab/experiment/index.html", f"AI 20만 원 실험실 · {n}", "AI 에이전트가 스스로 20만 원의 수익을 낼 수 있는지 실험하고 결과를 기록합니다.", f"{n}=/lab/, 실험", exp),
    ]
    for rel, title, desc, crumbs, body in spec:
        path = "/" + rel[:-len("index.html")]
        s = SUBHEAD.format(site=SITE, path=path, site_name=esc(ko["404.007"]), title=esc(title), desc=esc(desc),
                           ogtitle=esc(title.split(" · ")[0]), crumbs=esc(crumbs), ogimg="/img/og-security-2.png", body=body)
        if rel.startswith("solutions/"):
            s = s.replace('content="lab"', 'content="solutions"', 1)
        s = frame(s, ko, set()).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], names, ko))
        s = re.sub(r'<p class="foot-bottom foot-friend">.*?</p>\n?', "", s, flags=re.S).replace(ko["common.041"], STATS)
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
        out = ROOT / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
        PAGES.append(rel)
    for old_rel, to in MOVED.items():   # 옛 주소는 살려 두고 새 주소로 넘긴다(카톡·검색으로 퍼진 링크용)
        out = ROOT / old_rel; out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(f'<!DOCTYPE html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<title>페이지 이전 안내 · 몽글비제작소</title>\n'
                       f'<link rel="canonical" href="{SITE}{to}">\n<meta name="robots" content="noindex">\n<meta http-equiv="refresh" content="0; url={to}">\n</head>\n'
                       f'<body><p>이 페이지는 <a href="{to}">{SITE}{to}</a> 로 이전했습니다.</p><p>{STATS}</p></body>\n</html>\n', encoding="utf-8")
    # 제안서: 다른 하위 쪽과 같은 틀(머리글·바닥글·바탕·글꼴), 모양은 consult.css 의 .lc-prop
    ptitle = "컨설팅과 강의 제안서 · " + n
    pdesc = "몽글비제작소의 실제 업무 기록을 바탕으로 한 소규모 회사 AI 도입 컨설팅과 AI 강의 제안서입니다."
    path = "/lab/consulting/proposal/"
    body = frag("proposal", ko)
    s = SUBHEAD.replace('<main id="main" class="lc-wrap">', '<main id="main" class="lc-prop">').format(
        site=SITE, path=path, site_name=esc(ko["404.007"]), title=esc(ptitle), desc=esc(pdesc), ogtitle="컨설팅과 강의 제안서",
        crumbs=esc(f"{n}=/lab/, 컨설팅=/lab/consulting/, 제안서"), ogimg="/img/og-security-2.png", body=body)
    s = frame(s, ko, set()).replace("{{LANGS}}", lang_menu("lab/consulting/proposal/index.html", "ko", ["ko"], names, ko))
    s = re.sub(r'<p class="foot-bottom foot-friend">.*?</p>\n?', "", s, flags=re.S).replace(ko["common.041"], STATS)
    s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
    out = ROOT / "lab/consulting/proposal/index.html"; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
    PAGES.append("lab/consulting/proposal/index.html")
