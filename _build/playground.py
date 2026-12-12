"""홈 맨 위 「오늘의 놀이터」 칸. build.py 가 _src/index.html 의 <!--#playground--> 자리에 끼운다.
- 장난감 목록·이름·한 줄·그림은 하드코딩하지 않는다: 원본은 _src/play/index.html(목록·색·순서)과 _lang 의 play.NNN(카드 글).
- 공개일은 _src/play-dates.json (없으면 git 에 처음 올라간 날). 「새로 나옴」 기준은 newmark.py.
- 처음 보이는 SHOW 개: 공개일 최신순(자바스크립트가 꺼져도 이 고정 SHOW 개가 보인다). JS 는 들어올 때마다 전체를 섞어 SHOW 개를 보인다(새 장난감이 있으면 한 칸은 새 것).
"""
import datetime, json, pathlib, re, subprocess
import newmark
import apps as appdata

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOW_TEST = True  # /test/ 목록 쪽이 생기면 True 로 바꾸고 build.py 를 다시 돌린다: 위쪽 메뉴·휴대폰 아래 줄·홈 세 칸의 「테스트」가 같이 켜진다
YOUTUBE = "https://www.youtube.com/channel/UClo0oDogUTN2ZOQ6G0OOVEg"  # 유튜브 채널 주소(한 곳)
SHOW = 6  # 「지금 많이 하는 것」 띠에 보이는 카드 수(휴대폰은 CSS가 앞 4개만)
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


def feature(d):
    """홈 맨 위 대표 칸: 이름 · 한 줄 소개 · 바로 해 보기 단추(가짜 인기 표현 없음)."""
    f = ROOT / "_src/test/tests.json"
    t = next((x for x in json.loads(f.read_text()) if x["slug"] == FEATURE and x.get("live")), None) if f.exists() else None
    if not t:
        return ""
    lang = "en" if d["_lang.locale"].startswith("en") else "ko"
    return (f'<div class="pg-feature"><span class="pf-icon"><img class="px" src="/img/px/test-{t["slug"]}.svg" width="16" height="16" alt=""></span>'
            f'<div class="pf-body"><h2>{t["name"][lang]}</h2><p>{t["desc"][lang]}</p></div>'
            f'<a class="btn" href="/test/{t["slug"]}/">{d["home.feat.btn"]}</a></div>')


def section(d, today):
    rows = toys(d)
    order = sorted(rows, key=lambda r: (r[0], r[1]), reverse=True)  # 최신 공개 먼저, 같은 날은 목록 뒤쪽(나중에 추가)이 먼저
    # 제목 「지금 해 볼 만한 것」은 실제 집계가 아니라 섞은 것이라서다. 고트카운터 집계가 생기면 home.052 를 「지금 많이 하는 것」으로 바꾸고 order 를 집계 순으로 바꾼다.
    # 나중에 /test/ 목록이 생기면 같은 모양의 카드를 rows 에 더해 섞는다(newmark.badge 와 같은 표시를 쓴다).
    fresh = newmark.newest([r[0] for r in order], today)
    cards, mini = [], []
    for i, (rel, _, slug, color, body) in enumerate(order):
        b = newmark.badge(rel, d["apps.032"], today) if i in fresh else ""
        body = body.replace('<span class="toy-body">', f'<span class="toy-body">{b}', 1) if b else body
        cards.append(f'<li{"" if i < SHOW else " hidden"}><a class="toy" href="/play/{slug}/" style="--c: {color}">{body}</a></li>')
        name = re.search(r"<strong>(.*?)</strong>", body, re.S).group(1)
        icon = re.search(r'<img [^>]*src="([^"]+)"', body).group(1)
        mini.append(f'<li{"" if i < MINI else " hidden"}><a href="/play/{slug}/"><img class="px" src="{icon}" width="16" height="16" alt="">{name}</a></li>')
    js = ("(function(){function mix(g,n,pri){if(!g)return;var l=[].slice.call(g.children),i,j,t;"
          "for(i=l.length-1;i>0;i--){j=Math.floor(Math.random()*(i+1));t=l[i];l[i]=l[j];l[j]=t}"
          "if(pri)for(i=0;i<l.length;i++)if(l[i].querySelector('.tag.new')){l.unshift(l.splice(i,1)[0]);break}"
          "l.forEach(function(x,k){x.hidden=k>=n;g.appendChild(x)})}"
          f"mix(document.querySelector('.pg-grid'),{SHOW},1);mix(document.querySelector('.pg-mini'),{MINI},0)}})();{newmark.JS}")
    doors = (door("d-apps", d["home.057"], d["home.058"], "/apps/", d["home.059"], count_apps(), d)
             + door("d-play", d["home.060"], d["home.061"], "/play/", d["home.054"], len(rows), d, f'<ul class="pg-mini">{"".join(mini)}</ul>')
             + (door("d-test", d["home.062"], d["home.063"], "/test/", d["home.064"], count_tests(), d) if SHOW_TEST else ""))
    return (f'<section class="playground on-night" aria-labelledby="pg-t"><div class="container">'
            f'{feature(d)}<p class="pg-intro">{d["home.055"]}</p>'
            f'<p class="pg-shorts"><a href="/play/">{d["home.066"]}</a><a class="yt" href="{YOUTUBE}" target="_blank" rel="noopener" aria-label="{d["home.067"]}" title="{d["home.067"]}"><img class="px" src="/img/px/youtube.svg" width="28" height="28" alt=""><span>{d["home.068"]}</span></a><a class="yt wp" href="https://monglebeeworks.wordpress.com/" target="_blank" rel="noopener"><span>{d["home.069"]}</span></a></p>'
            f'<div class="pg-head"><h2 id="pg-t">{d["home.052"]}</h2><a class="btn line" href="/play/">{d["home.054"]}</a></div>'
            f'<ul class="pg-grid">{"".join(cards)}</ul>'
            f'<h2 class="visually-hidden">{d["home.056"]}</h2><ul class="doors{"" if SHOW_TEST else " two"}">{doors}</ul></div><script>{js}</script></section>')
