"""기술협력 파트너: _src/partners.json 한 파일에서 파트너 쪽의 협력사 자리와 첫 화면 로고 띠가 함께 나온다.
- 서명일(signed)이 없거나 오늘보다 뒤인 회사는 나오지 않고, 나올 회사가 없으면 자리째 없다.
- 첫 화면 띠는 아래 HOME_STRIP 을 True 로 바꾸면 켜진다. 시험: python3 _build/test_partners.py
- companies 한 칸: {"slug": "영문이름", "name": "회사 이름", "field": "storage|chip|camera|retail", "country": {"ko": "독일", "en": "Germany"},
  "logo": "/img/partners/영문이름.svg", "product": {"ko": "…", "en": "…"}, "url": "https://공식 판매처", "signed": "2027-01-05"}"""
import datetime, html, json, pathlib

HOME_STRIP = False
FIELDS = ["storage", "chip", "camera", "retail"]
ITEMS = json.loads((pathlib.Path(__file__).resolve().parent.parent / "_src" / "partners.json").read_text(encoding="utf-8"))["companies"]
FILTER_JS = ("(function(){var b=document.querySelectorAll('.pd-nations button');b.forEach(function(x){x.onclick=function(){b.forEach(function(y){y.setAttribute('aria-pressed',y===x)});"
             "document.querySelectorAll('.pd-group').forEach(function(g){var n=0;g.querySelectorAll('li').forEach(function(l){l.hidden=!!x.value&&l.dataset.nation!==x.value;n+=!l.hidden});g.hidden=!n})}})})()")


FOCUS_JS = ("document.querySelector('.pl-view').addEventListener('focusin',function(e){if(e.target.matches(':focus-visible'))e.target.scrollIntoView({block:'nearest',inline:'nearest'})})")   # 반쯤 잘린 로고도 초점이 가면 다 보이게


def signed(items, today):
    return [p for p in items if p.get("signed") and datetime.date.fromisoformat(p["signed"]) <= today]


def directory(d, lang, today):
    ps = signed(ITEMS, today)
    if not ps:
        return ""
    def card(p):
        assert p["url"].startswith("https://"), p["slug"]
        e = {k: html.escape(p[k][lang] if isinstance(p[k], dict) else p[k]) for k in ("slug", "name", "country", "logo", "product", "url")}
        return (f'<li id="p-{e["slug"]}" data-nation="{e["country"]}"><img src="{e["logo"]}" width="144" height="40" alt=""><h4>{e["name"]}</h4>'
                f'<p>{e["product"]}</p><p class="pd-nation">{e["country"]}</p><a href="{e["url"]}" target="_blank" rel="noopener">{d["pd.shop"]}<span class="visually-hidden"> {e["name"]}</span></a></li>')
    groups = "".join(f'<section class="pd-group"><h3>{d["pd." + f]}</h3><ul>{"".join(map(card, own))}</ul></section>'
                     for f in FIELDS if (own := [p for p in ps if p["field"] == f]))
    nations = sorted({p["country"][lang] for p in ps})
    pick = "".join(f'<button type="button" value="{html.escape(v)}" aria-pressed="{"false" if v else "true"}">{html.escape(v) or d["pd.all"]}</button>' for v in ["", *nations])
    pick = f'<div class="pd-nations" role="group" aria-label="{d["pd.nation"]}">{pick}</div>' if len(ps) > 5 and len(nations) > 1 else ""   # 회사가 적으면 나라 고르기는 군더더기
    few = "" if len(ps) > 5 else " pd-few"   # 다섯 곳까지는 한 회사가 한 줄을 다 쓴다
    return (f'<section class="band{few}" aria-labelledby="pd-t"><div class="container"><div class="sec-row"><h2 id="pd-t">{d["pd.t"]}</h2>{pick}</div>{groups}</div></section>'
            + (f"<script>{FILTER_JS}</script>" if pick else ""))


def strip(d, today):
    ps = signed(ITEMS, today) if HOME_STRIP else []
    if not ps:
        return ""
    def row(extra="", tab=""):
        return f"<ul{extra}>" + "".join(f'<li><a href="/partners/#p-{html.escape(p["slug"])}"{tab}><img src="{html.escape(p["logo"])}" width="144" height="40" alt="{html.escape(p["name"])}"></a></li>' for p in ps) + "</ul>"
    flow = len(ps) > 2   # 한두 곳이면 흐르지 않고 그대로 선다. 이어 붙인 둘째 줄은 첫 줄이 화면보다 길어서(corp.css .pl ul) 같은 로고가 함께 보이지 않는다
    stop = f'<label class="pl-stop"><input type="checkbox">{d["pl.stop"]}</label>' if flow else ""
    return (f'<section class="pl{" flow" if flow else ""}" aria-labelledby="pl-t"><div class="container"><div class="pl-head"><h2 id="pl-t">{d["pt.h1"]}</h2>{stop}</div>'
            f'<div class="pl-view" style="--sec: {max(len(ps), 7) * 6}s">{row()}{row(" aria-hidden=true", " tabindex=-1") if flow else ""}</div></div></section>' + (f"<script>{FOCUS_JS}</script>" if flow else ""))
