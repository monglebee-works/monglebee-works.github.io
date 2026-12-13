"""_src/apps.json 한 파일에서 앱 목록(띠·카드·기기 단추)과 자동 소개 페이지를 만든다. build.py 가 부른다.
- 새 앱: apps.json 에 한 줄(항목)만 더하고 python3 _build/build.py. (소개 페이지가 없으면 /<slug>/ 가 자동으로 생긴다.)
- 화면에 보이는 고정 글(「무료」「곧 나와요」 등)은 _lang/ko.txt·en.txt 의 apps.031~ 열쇠.
"""
import datetime, html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
NEW_DAYS = 14  # 출시 뒤 「새로 나옴」을 보이는 날수
E = html.escape


def load():
    return json.loads((ROOT / "_src" / "apps.json").read_text(encoding="utf-8"))["apps"]


def auto_pages(apps):
    """소개 페이지가 따로 없는 앱의 자동 페이지 경로 (_src 기준)."""
    return [f'{a["slug"]}/index.html' for a in apps if not a.get("page")]


def pick(v, lang):
    return v.get(lang) or v.get("en") or v.get("ko") or ""


def is_new(a, today):
    if a["status"] != "out" or not a.get("free") or not a.get("released"):
        return False
    return 0 <= (today - datetime.date.fromisoformat(a["released"])).days < NEW_DAYS


def url(a):
    return a.get("page") or f'/{a["slug"]}/'


def devices(a, lang, d):
    names = {"mac": d["apps.035"], "iphone": d["apps.036"], "ipad": d["apps.037"], "web": d["apps.049"]}
    return [names[x] for x in a["devices"]]


def tags(a, lang, d, today):
    t = []
    if is_new(a, today):
        t.append(f'<span class="tag honey new" data-released="{a["released"]}">{d["apps.032"]}</span>')
    if a["status"] == "beta":
        t.append(f'<span class="tag honey">{E(pick(a["stage"], lang)) if a.get("stage") else d["apps.048"]}</span>')  # stage: 앱마다 「베타」 대신 쓸 꼬리표
    t += [f'<span class="tag sky">{E(x)}</span>' for x in devices(a, lang, d)]
    if a.get("badge"):
        t.append(f'<span class="tag mint">{E(pick(a["badge"], lang))}</span>')
    if a.get("free"):
        t.append(f'<span class="tag pink">{d["apps.033"]}</span>')
    return "".join(t)


def only_line(a, lang, d):
    """「어느 기기 전용」 한 줄."""
    if a.get("only"):  # 앱마다 따로 정한 한 줄(예: 「아이패드용」)
        return E(pick(a["only"], lang))
    names = devices(a, lang, d)
    if not names:
        return E(pick(a["badge"], lang)) if a.get("badge") else ""
    sep = d["apps.046"]
    return d["apps.041"].replace("{d}", (f" {sep} " if sep.isascii() else sep).join(names))


def pic(a, lang, d):
    if a.get("pic"):
        w, h = a["pic_size"]
        return f'<img src="{E(pick(a["pic"], lang)) if isinstance(a["pic"], dict) else a["pic"]}" width="{w}" height="{h}" loading="lazy" alt="{E(pick(a["alt"], lang))}">'
    return f'<span class="ph" role="img" aria-label="{d["apps.043"]}"><img class="px" src="/img/px/jellybee-shift-honey.svg" width="96" height="96" alt=""></span>'


def get_btn(a, lang, d, cls="btn"):
    if a.get("toy"):  # 웹 장난감: 받기 대신 바로 해 보기
        return f'<a class="{cls}" href="{url(a)}">{d["apps.050"]}</a>'
    u = a["get"]["url"]
    u = pick(u, lang) if isinstance(u, dict) else u  # 주소도 {"ko":…,"en":…} 로 언어별 가능
    if a["status"] in ("out", "beta") and u:
        external = ' target="_blank" rel="noopener"' if u.startswith("https://apps.apple.com/") else ""
        return f'<a class="{cls}" href="{E(u)}"{external}>{E(pick(a["get"]["label"], lang))}</a>'
    label = pick(a["get"].get("label") or {}, lang)
    if not u and a["status"] != "soon" and label:  # 주소 없이 글만: 「곧 나와요」와 같은 회색 단추 모양, 글만 다름
        return f'<span class="{cls} soon-btn" aria-disabled="true">{E(label)}</span>'
    return f'<span class="{cls} soon-btn" aria-disabled="true">{d["apps.034"]}</span>'


def card(a, lang, d, today):
    soon = a["status"] == "soon"
    return (
        f'<li class="app-card{" soon" if soon else ""}" data-dev="{" ".join(a["devices"])}">'
        f'<figure class="app-pic">{pic(a, lang, d)}</figure>'
        f'<div class="app-body"><div class="facts">{tags(a, lang, d, today)}</div>'
        f'<h3><a class="app-link" href="{url(a)}">{E(pick(a["name"], lang))}</a></h3>'
        f'<p class="one">{E(pick(a["one"], lang))}</p>'
        + (f'<p>{E(pick(a["more"], lang))}</p>' if a.get("more") else "") +
        f'<p class="only">{only_line(a, lang, d)}</p>'
        f'<div class="actions">{get_btn(a, lang, d)}</div></div></li>')


def feat_app(apps):
    cand = [a for a in apps if a["status"] == "out" and a.get("free") and a.get("released") and not a.get("toy")]
    return max(cand, key=lambda x: x["released"]) if cand else None


def featured(apps, lang, d, today):
    a = feat_app(apps)
    if not a:
        return ""
    return (
        f'<section class="app-new" aria-labelledby="new-t"><h2 id="new-t">{d["apps.031"]}</h2>'
        f'<article class="app-feat"><figure class="app-pic">{pic(a, lang, d)}</figure>'
        f'<div class="app-body"><div class="facts">{tags(a, lang, d, today)}</div>'
        f'<h3>{E(pick(a["name"], lang))}</h3><p class="one">{E(pick(a["one"], lang))}</p>'
        f'<p class="only">{only_line(a, lang, d)}</p>'
        f'<div class="actions">{get_btn(a, lang, d)}<a class="btn line" href="{url(a)}">{d["apps.042"]}</a></div></div></article></section>')


JS = ("<script>(function(){var b=document.querySelectorAll('.app-filter button'),c=document.querySelectorAll('.app-card');"
      "b.forEach(function(x){x.addEventListener('click',function(){var f=x.dataset.f;"
      "b.forEach(function(y){y.setAttribute('aria-pressed',y===x)});"
      "c.forEach(function(k){k.hidden=f==='all'?k.hasAttribute('data-feat'):(' '+k.dataset.dev+' ').indexOf(' '+f+' ')<0})})});"
      "document.querySelectorAll('.tag.new').forEach(function(t){if((Date.now()-new Date(t.dataset.released))/864e5>=14)t.remove()})})();</script>")


def grid(apps, lang, d, today):
    real = [a for a in apps if not a.get("toy")]  # 진짜 앱 먼저, 웹 장난감(toy)은 맨 뒤
    fa = feat_app(apps)
    order = [a for st in ("out", "beta", "soon") for a in real if a["status"] == st] + [a for a in apps if a.get("toy")]
    chips = "".join(f'<button type="button" data-f="{k}" aria-pressed="{str(k == "all").lower()}">{d[v]}</button>'
                    for k, v in (("all", "apps.038"), ("mac", "apps.035"), ("iphone", "apps.036"), ("ipad", "apps.037"), ("web", "apps.049")))
    return (f'{featured(apps, lang, d, today)}<section class="app-all" aria-labelledby="all-t"><h2 id="all-t">{d["apps.040"]}</h2>'
            f'<div class="app-filter" role="group" aria-label="{d["apps.039"]}">{chips}</div>'
            f'<ul class="app-grid">{"".join(feat_card(a, lang, d, today, fa) for a in order)}</ul></section>{JS}')


def feat_card(a, lang, d, today, fa):
    """큰 칸에 나온 앱은 「전체」 목록 줄에서 숨기고, 기기 거르기를 누르면 보인다."""
    c = card(a, lang, d, today)
    return c.replace('<li class="app-card', '<li data-feat hidden class="app-card', 1) if a is fa else c


def detail(a, lang, d, today):
    """자동 소개 페이지 전체 (build.py 가 머리글·바닥글·언어 메뉴를 끼운다)."""
    name, one = E(pick(a["name"], lang)), E(pick(a["one"], lang))
    en = E(a["name"].get("en", "")) if lang == "ko" else ""
    title = f'{name} | {d["404.007"]}'
    page = f'/{a["slug"]}/'
    get = f'<p class="note">{d["apps.044"]}</p>' if a["status"] == "soon" else ""
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{one}">
<link rel="canonical" href="https://monglebee-works.github.io{page}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{d["404.007"]}">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{one}">
<meta property="og:url" content="https://monglebee-works.github.io{page}">
<meta property="og:image" content="https://monglebee-works.github.io/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="mg-section" content="apps">
<meta name="mg-crumbs" content="{d["common.003"]}=/apps/, {name}">
<link rel="icon" href="/img/jellybee.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&amp;display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<!--#header--><!--/header-->
<main id="main">
<section class="page-head app-head on-night" aria-labelledby="t">
  <div class="container">
    <div>
      <div class="facts">{tags(a, lang, d, today)}</div>
      <h1 id="t" style="margin-top: var(--s4)">{name}</h1>
      {f'<p class="en-name">{en}</p>' if en else ''}
      <p class="lead">{one}</p>
      <p class="only">{only_line(a, lang, d)}</p>
      <div class="actions">{get_btn(a, lang, d)}<a class="btn line" href="/apps/">{d["apps.047"]}</a></div>
      {get}
    </div>
    <figure class="screen app-shot app-pic-big">{pic(a, lang, d)}</figure>
  </div>
</section>
</main>
<!--#footer--><!--/footer-->
</body>
</html>
'''
