"""몽글비 AI 랩(/lab/): 미리보기일 때만 만든다.  LAB_PREVIEW=1 python3 _build/build.py
- 미리보기가 아니면 /lab/ 폴더를 통째로 지운다(지난 미리보기 결과가 남아 공개되지 않게). 메뉴 칸·사이트맵 줄도 미리보기일 때만.
- 원본: _templates/lab/pages.json(쪽 목록·제목·설명) + _templates/lab/<이름>.html(본문) + lab.css·*.js(그대로 복사).
- 모든 처리는 쓰는 사람 기기 안에서 한다. 그래서 바깥 요청이 생기는 구글 태그·바깥 글꼴을 넣지 않는다:
  사이트 모양(assets/site.css)은 @import(바깥 글꼴) 줄만 뺀 lab/site-local.css 로 복사해 쓴다. 카카오 공유는 누를 때만 SDK 를 받는다.
- 한국어만."""
import html, json, os, pathlib, re, shutil
from siteurl import SITE

ROOT = pathlib.Path(__file__).resolve().parent.parent
TPL = ROOT / "_templates" / "lab"
OUT = ROOT / "lab"
PAGES = []   # build() 가 채운다: 사이트맵에 넣을 주소 조각
esc = html.escape


def on():
    return os.environ.get("LAB_PREVIEW") == "1"


HEAD = """<!DOCTYPE html>
<html lang="ko">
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
<meta property="og:image" content="{site}/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="mg-section" content="lab">
<meta name="mg-crumbs" content="{crumbs}">
<link rel="icon" href="/img/jellybee.svg" type="image/svg+xml">
<link rel="stylesheet" href="/lab/site-local.css">
<link rel="stylesheet" href="/lab/lab.css">
</head>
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


def tail(p, by):
    rows = "".join(f'<li><a href="/lab/{n}/"><strong>{esc(by[n]["name"])}</strong><span>{esc(by[n]["line"])}</span></a></li>' for n in p.get("next", []))
    return SHARE.format(rows=rows)


def home_strip(lang):
    """홈 맨 위(쇼츠 바로가기 칸 앞)에 랩으로 가는 한 줄. 미리보기의 한국어 홈에서만, 쇼츠 칸과 같은 모양."""
    if not (on() and lang == "ko"):
        return ""
    return ('<section class="playground on-night shorts-nav lab-strip" style="padding-block: var(--s6) 0" aria-labelledby="lab-t"><div class="container"><div class="pg-fidget">'
            '<h2 id="lab-t">몽글비 AI 랩</h2><ul class="three"><li><a href="/lab/" style="--c: var(--honey)"><span class="fd-icon">'
            '<img class="px" src="/img/px/jellybee-honey.svg" width="16" height="16" alt=""></span><span class="fd-name">쓸모 있는 AI 도구 열기</span></a></li></ul></div></div></section>\n')


def build(frame, lang_menu, ko):
    """frame/lang_menu 는 build.py 의 것(머리글·바닥글·언어 칸을 같은 틀로). 구글 태그(gtm)는 일부러 넣지 않는다."""
    PAGES.clear()
    if not on():
        shutil.rmtree(OUT, ignore_errors=True)
        return 0
    OUT.mkdir(exist_ok=True)
    css = (ROOT / "assets" / "site.css").read_text(encoding="utf-8")
    (OUT / "site-local.css").write_text(re.sub(r"^@import [^\n]*\n", "", css, flags=re.M), encoding="utf-8")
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
        s = HEAD.format(site=SITE, path=path, site_name=esc(ko["404.007"]), title=esc(p["title"]), ogtitle=esc(p["og"]),
                        desc=esc(p["desc"]), crumbs=esc(crumbs), body=body.strip(), scripts=scripts.strip())
        s = frame(s, ko, set()).replace("{{LANGS}}", lang_menu(rel, "ko", ["ko"], names, ko))
        # 랩에는 광고·방문 통계를 붙이지 않는다: 바닥글의 광고 줄을 빼고 통계 문장을 바꾼다
        s = re.sub(r'<p class="foot-bottom foot-friend">.*?</p>\n?', "", s, flags=re.S).replace(ko["common.041"], "이 쪽에는 방문 통계도 광고도 붙이지 않아요.")
        s = s.replace("</head>", f'<link rel="alternate" hreflang="ko" href="{SITE}{path}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{path}">\n</head>', 1)
        out = ROOT / rel; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s, encoding="utf-8")
        PAGES.append(rel)
    return len(PAGES)
