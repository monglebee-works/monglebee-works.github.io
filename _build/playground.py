"""홈 맨 위 「오늘의 놀이터」 칸. build.py 가 _src/index.html 의 <!--#playground--> 자리에 끼운다.
- 장난감 목록·이름·한 줄·그림은 하드코딩하지 않는다: 원본은 _src/play/index.html(목록·색·순서)과 _lang 의 play.NNN(카드 글).
- 공개일은 _src/play-dates.json (없으면 git 에 처음 올라간 날). 「새로 나옴」 기준은 newmark.py.
- 「지금 해 볼 만한 것」 세 칸은 TOP(방문 상위, 주 1회 손으로 바꿈) 순서. 맨 위 큰 칸은 SEASON 기간엔 철 맞춤 장난감, 지나면 FEATURE 테스트.
"""
import datetime, json, pathlib, re, subprocess
import newmark
import apps as appdata

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOW_TEST = True  # /test/ 목록 쪽이 생기면 True 로 바꾸고 build.py 를 다시 돌린다: 위쪽 메뉴·휴대폰 아래 줄·홈 세 칸의 「테스트」가 같이 켜진다
YOUTUBE = "https://www.youtube.com/channel/UClo0oDogUTN2ZOQ6G0OOVEg"  # 유튜브 채널 주소(한 곳)
# 「지금 해 볼 만한 것」 세 칸 = 방문 상위 순서. 주 1회 몽몽이 반응표(애널리틱스 방문 순) 보고 이 한 줄만 바꾼다. 앞에서 SHOW 개가 보인다.
TOP = ["resolution-expiry", "late-snack", "backward-clock", "silly-award"]  # 반응표 12/13: 결심 5·야식 4·거꾸로 시계 3·상장 3
SHOW = 3
# 철 맞춤 맨 위 큰 칸: (장난감, 이 날 0시부터 원래 대표 칸으로). 그동안 세 칸에서는 이 장난감을 빼고 다음 것을 보인다. 날짜가 지나면 쪽 안 스크립트가 저절로 바꾼다.
SEASON = ("resolution-expiry", "2027-01-01")
# 만지작 칸: 손으로 만지는 장난감만 한 줄. 새로 만들지 않고 기존 것만, 순서는 반응표 방문 순(12/13: 쓸모없는 앱 3·동의 단추 1·지구 스크롤 1·엄지 0·한숨 0, 같은 수는 반응표에 적힌 순)
FIDGET = ["useless", "agree-button", "earth-scroll", "thumb", "sigh-meter"]
MINI = 3  # 놀이터 바로가기 칸에 보이는 오늘의 놀이터 수
TOY = re.compile(r'<a class="toy[^"]*" href="/play/([\w-]+)/" style="--c: ([^"]+)">\s*\{\{(play\.\d+)\}\}')


def released(slug, dates):
    if slug in dates:
        return dates[slug]
    out = subprocess.run(["git", "log", "--diff-filter=A", "--format=%ad", "--date=short", "--", f"play/{slug}/index.html"],
                         cwd=ROOT, capture_output=True, text=True).stdout.split()
    return out[-1] if out else ""


def toys(d):
    src = (ROOT / "_src/play/index.html").read_text(encoding="utf-8")
    dates = json.loads((ROOT / "_src/play-dates.json").read_text(encoding="utf-8"))
    rows = []
    for pos, (slug, color, key) in enumerate(TOY.findall(src)):
        body = re.sub(r'<span class="(toy-tag|btn)">.*?</span>', "", d[key], flags=re.S)  # 맨 위 큰 카드의 말머리·단추는 뺀다
        rows.append((released(slug, dates), pos, slug, color, body))
    return rows


def count_apps():
    return sum(1 for a in appdata.load() if not a.get("toy"))


def count_tests():
    """공개(live) 테스트 수. tests.json 이 없으면 0 → 개수 표시를 뺀다."""
    f = ROOT / "_src/test/tests.json"
    return sum(1 for t in json.loads(f.read_text()) if t.get("live")) if f.exists() else 0


def door(cls, title, one, href, btn, n, d, extra=""):
    num = f'<span class="tag">{d["home.065"].replace("{n}", str(n))}</span>' if n else ""
    return (f'<li class="door {cls}"><h3><a href="{href}">{title}</a>{num}</h3><p>{one}</p>{extra}'
            f'<a class="btn" href="{href}">{btn}</a></li>')


FEATURE = "ai-letter"  # 홈 맨 위 대표로 올릴 테스트(슬러그 한 곳). 이름·한 줄은 _src/test/tests.json 에서 읽는다.


def feature(d, after=""):
    """홈 맨 위 대표 칸: 이름 · 한 줄 소개 · 바로 해 보기 단추(가짜 인기 표현 없음)."""
    f = ROOT / "_src/test/tests.json"
    t = next((x for x in json.loads(f.read_text()) if x["slug"] == FEATURE and x.get("live")), None) if f.exists() else None
    if not t:
        return ""
    lang = "en" if d["_lang.locale"].startswith("en") else "ko"
    hide = f' data-after="{after}" hidden' if after else ""
    return (f'<div class="pg-feature"{hide}><span class="pf-icon"><img class="px" src="/img/px/test-{t["slug"]}.svg" width="16" height="16" alt=""></span>'
            f'<div class="pf-body"><h2>{t["name"][lang]}</h2><p>{t["desc"][lang]}</p></div>'
            f'<a class="btn" href="/test/{t["slug"]}/">{d["home.feat.btn"]}</a></div>')


def season_feature(d, rows):
    """철 맞춤 큰 칸(장난감). data-until 날짜가 지나면 SEASON_JS 가 숨기고 원래 대표 칸(data-after)을 보인다."""
    slug, until = SEASON
    body = next((r[4] for r in rows if r[2] == slug), None)
    if not body:
        return ""
    name = re.search(r"<strong>(.*?)</strong>", body, re.S).group(1)
    say = re.search(r'class="toy-say">(.*?)</span>', body, re.S).group(1)
    return (f'<div class="pg-feature" data-until="{until}"><span class="pf-icon"><img class="px" src="/img/px/play-{slug}.svg" width="16" height="16" alt=""></span>'
            f'<div class="pf-body"><h2>{name}</h2><p>{say}</p></div>'
            f'<a class="btn" href="/play/{slug}/">{d["home.feat.btn"]}</a></div>')


# data-until="YYYY-MM-DD" 는 그날 0시(이 기기 시각)부터 숨기고, data-after 는 그때부터 보인다(처음엔 hidden). 홈·놀이터 목록이 같이 쓴다.
SEASON_JS = ("(function(){var n=new Date();function on(v){var p=v.split('-');return n>=new Date(+p[0],p[1]-1,+p[2])}"
             "document.querySelectorAll('[data-until]').forEach(function(e){if(on(e.dataset.until))e.hidden=true});"
             "document.querySelectorAll('[data-after]').forEach(function(e){if(on(e.dataset.after))e.hidden=false})})();")


# 홈 맨 위 「쇼츠에서 보셨나요?」 바로가기 셋(할 일 666). 쇼츠 프로필 링크가 홈으로 오므로 첫 칸에 둔다. ?from=shorts 로 애널리틱스에서 따로 센다.
SHORTS = [("/diskone/", "shorts-ssd", "var(--sky)", "home.074"), ("/test/ai-letter/", "test-ai-letter", "var(--honey)", "home.075"),
          ("/play/", "play-useless", "var(--mint)", "home.076")]


def shorts_nav(d):
    li = "".join(f'<li><a href="{u}?from=shorts" style="--c: {c}"><span class="fd-icon"><img class="px" src="/img/px/{i}.svg" width="16" height="16" alt=""></span>'
                 f'<span class="fd-name">{d[k]}</span></a></li>' for u, i, c, k in SHORTS)
    return (f'<section class="playground on-night shorts-nav" aria-labelledby="sn-t"><div class="container"><div class="pg-fidget">'
            f'<h2 id="sn-t">{d["home.073"]}</h2><ul class="three">{li}</ul></div></div></section>')


def section(d, today):
    rows = toys(d)
    by = {r[2]: r for r in rows}
    order = sorted(rows, key=lambda r: (r[0], r[1]), reverse=True)  # 놀이터 바로가기 칸: 최신 공개 먼저
    fresh = newmark.newest([r[0] for r in order], today)
    fresh_slugs = {order[i][2] for i in fresh}
    cards, mini = [], []
    # 세 칸: TOP 순서. 철 맞춤 큰 칸에 올라간 장난감은 그동안 숨기고(data-after) TOP 다음 것이 채운다(data-until). 날짜가 지나면 쪽 안 스크립트가 바꾼다.
    top = [by[t] for t in TOP if t in by]
    season = any(r[2] == SEASON[0] for r in top[:SHOW])
    items = [(r, f' data-after="{SEASON[1]}" hidden' if r[2] == SEASON[0] else "") for r in top[:SHOW]]
    if season and len(top) > SHOW:
        items.append((top[SHOW], f' data-until="{SEASON[1]}"'))
    for (rel, _, slug, color, body), attr in items:
        b = newmark.badge(rel, d["apps.032"], today) if slug in fresh_slugs else ""
        body = body.replace('<span class="toy-body">', f'<span class="toy-body">{b}', 1) if b else body
        cards.append(f'<li{attr}><a class="toy" href="/play/{slug}/" style="--c: {color}">{body}</a></li>')
    for i, (rel, _, slug, color, body) in enumerate(order):
        name = re.search(r"<strong>(.*?)</strong>", body, re.S).group(1)
        icon = re.search(r'<img [^>]*src="([^"]+)"', body).group(1)
        mini.append(f'<li{"" if i < MINI else " hidden"}><a href="/play/{slug}/"><img class="px" src="{icon}" width="16" height="16" alt="">{name}</a></li>')
    js = ("(function(){function mix(g,n){if(!g)return;var l=[].slice.call(g.children),i,j,t;"
          "for(i=l.length-1;i>0;i--){j=Math.floor(Math.random()*(i+1));t=l[i];l[i]=l[j];l[j]=t}"
          "l.forEach(function(x,k){x.hidden=k>=n;g.appendChild(x)})}"
          f"mix(document.querySelector('.pg-mini'),{MINI})}})();{SEASON_JS}{newmark.JS}")
    fid = []
    for slug in FIDGET:
        if slug in by:
            body = by[slug][4]
            name = re.search(r"<strong>(.*?)</strong>", body, re.S).group(1)
            fid.append(f'<li><a href="/play/{slug}/" style="--c: {by[slug][3]}"><span class="fd-icon"><img class="px" src="/img/px/play-{slug}.svg" width="16" height="16" alt=""></span><span class="fd-name">{name}</span></a></li>')
    # 끝 단추는 말랑벌 출시 뒤 켬(hidden 만 지우면 된다)
    fidget = (f'<div class="pg-fidget"><h3>{d["home.071"]}</h3><ul>{"".join(fid)}</ul>'
              f'<a class="btn line" href="/apps/" hidden>{d["home.072"]}</a></div>') if fid else ""
    big = season_feature(d, rows)
    big += feature(d, SEASON[1] if big else "")
    doors = (door("d-apps", d["home.057"], d["home.058"], "/apps/", d["home.059"], count_apps(), d)
             + door("d-play", d["home.060"], d["home.061"], "/play/", d["home.054"], len(rows), d, f'<ul class="pg-mini">{"".join(mini)}</ul>')
             + (door("d-test", d["home.062"], d["home.063"], "/test/", d["home.064"], count_tests(), d) if SHOW_TEST else ""))
    return (f'<section class="playground on-night" aria-labelledby="pg-t"><div class="container">'
            f'{big}<p class="pg-intro">{d["home.055"]}</p>'
            f'<p class="pg-shorts"><a class="yt" href="{YOUTUBE}" target="_blank" rel="noopener" aria-label="{d["home.067"]}" title="{d["home.067"]}"><img class="px" src="/img/px/youtube.svg" width="28" height="28" alt=""><span>{d["home.068"]}</span></a><a class="yt wp" href="https://monglebeeworks.wordpress.com/" target="_blank" rel="noopener"><span>{d["home.069"]}</span></a></p>'
            f'<div class="pg-head"><h2 id="pg-t">{d["home.052"]}</h2><a class="btn line" href="/play/">{d["home.054"]}</a></div>'
            f'<ul class="pg-grid">{"".join(cards)}</ul>{fidget}'
            f'<h2 class="visually-hidden">{d["home.056"]}</h2><ul class="doors{"" if SHOW_TEST else " two"}">{doors}</ul></div><script>{js}</script></section>')
