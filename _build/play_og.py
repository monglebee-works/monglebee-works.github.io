"""놀이터 장난감 링크 미리보기 그림(1200x630) 원본 쪽을 만든다.  사용: python3 _build/play_og.py
→ _build/.og-sheet.html (장난감 21종 + 결과 16종, 한국어와 영어 74칸). 이 쪽을 브라우저로 열어 칸(.og)마다 캡처해
칸의 data-out 자리에 저장한다 (칸 하나씩 element screenshot, 팔레트 PNG 로 줄인다).
모양은 자랑 카드(play/toy-card.js)와 같다. 카톡이 가운데 정사각형만 보여 줘도 이름이 남게 글은 가운데 570px 안에 둔다.
"""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "_build"))
from extract import read_lang  # noqa: E402
from siteurl import HOST  # noqa: E402

en = read_lang(ROOT / "_lang" / "en.txt")
KEEP = {"handwriting-contest", "pen-contest", "handwriting-card"}  # 그림을 따로 만든 쪽. 여기서 덮어쓰지 않는다
LANGS = (("ko", "", "몽글비 놀이터"), ("en", "en/", "Monglebee Playground"))
cards = []


def names(slug):
    return re.search(r"<title>(.*?) · ", (ROOT / "play" / slug / "index.html").read_text(encoding="utf-8")).group(1), en[f"toys.{slug}"]


def card(out, lang, band, title, foot):
    title = html.escape(title).replace(". ", ".<br>").replace("-", "-\u2060")  # 문장 끝에서 줄을 바꾸고, 붙임표에서는 안 끊는다
    title = title.replace("한 번만", "한\u00a0번만").replace("찍기 전", "찍기\u00a0전")
    cards.append(f'<div class="og" data-out="{out}" lang="{lang}"><p class="band">{html.escape(band)}</p>'
                 f'<h1><span>{title}</span></h1><p class="foot">{foot}</p></div>')


for p in sorted(ROOT.glob("play/*/index.html")):
    slug = p.parent.name
    if slug in KEEP or not (ROOT / "img" / "px" / f"play-{slug}.svg").exists():
        continue  # 도트 아이콘이 없는 쪽은 장난감이 아니다(안내 쪽 등)
    for (lang, pre, play), name in zip(LANGS, names(slug)):
        card(f"img/og/play-{slug}{'-en' if pre else ''}.png", lang, play, name, f"{HOST}/{pre}play/{slug}/")
# 결과별 그림: 띠에 장난감 이름, 상자에 결과 이름
for slug, items in json.loads((ROOT / "_src" / "play-results.json").read_text(encoding="utf-8")).items():
    for r in items:
        for (lang, pre, play), toy, name in zip(LANGS, names(slug), r["name"]):
            card(f"{pre}play/{slug}/r/{r['key']}/og.png", lang, toy, name, f"<b>{play}</b> {HOST}/{pre}play/")
css = """body{margin:0}p,h1{margin:0}
.og{width:1200px;height:630px;box-sizing:border-box;background:#F6F6F3;color:#1E1E22;font-family:'Pretendard Variable',sans-serif;text-align:center;display:flex;flex-direction:column;overflow:hidden}
.band{background:#FFC93C;border-bottom:6px solid #1E1E22;font-weight:800;font-size:46px;line-height:104px;white-space:nowrap}
h1{flex:1;margin:40px 80px 0;border:6px solid #1E1E22;background:#FDFDFB;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:88px;line-height:1.2;letter-spacing:-.02em}
h1 span{max-width:570px;word-break:keep-all;text-wrap:balance}[lang=en] h1{font-size:68px}[lang=en] .band{font-size:42px}[lang=en] .foot{font-size:26px}
.foot{font-weight:500;font-size:30px;line-height:88px;color:#55555D;white-space:nowrap}.foot b{font-weight:800;color:#1E1E22;margin-right:8px}"""
(ROOT / "_build" / ".og-sheet.html").write_text(
    '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">'
    f"<style>{css}</style>" + "".join(cards), encoding="utf-8")
print(len(cards), "장")
