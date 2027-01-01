"""링크 미리보기 그림(og, 1200x630)을 만든다. 놀이터 장난감과 테스트, 시작 쪽과 결과 쪽, 한국어와 영어 전부.
사용: python3 _build/play_og.py [이름 ...]   (이름을 주면 그 장난감·테스트만. 크롬은 playwright 가 받아 둔 것을 쓰고, 다른 것은 CHROME 환경값으로)
모양은 자랑 카드(play/toy-card.js)와 같다. 카톡이 가운데 정사각형만 보여 줘도 이름이 남게 글은 가운데 570px 안에 둔다.
"""
import html, json, os, pathlib, re, subprocess, sys, tempfile

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "_build"))
from extract import read_lang  # noqa: E402
from siteurl import HOST  # noqa: E402

en = read_lang(ROOT / "_lang" / "en.txt")
KEEP = {"handwriting-contest", "pen-contest", "handwriting-card", "ladder", "roulette"}  # 그림을 따로 만든 쪽. 여기서 덮어쓰지 않는다
LANGS = (("ko", "", "몽글비 놀이터"), ("en", "en/", "Monglebee Playground"))
WORKS = {"ko": "몽글비제작소", "en": "Monglebee Works"}
only = set(sys.argv[1:])
cards = []


def names(slug):
    return re.search(r"<title>(.*?) · ", (ROOT / "play" / slug / "index.html").read_text(encoding="utf-8")).group(1), en[f"toys.{slug}"]


def card(slug, out, lang, band, title, foot, note=""):
    if only and slug not in only:
        return
    title = html.escape(title).replace(". ", ".<br>").replace("-", "-\u2060")  # 문장 끝에서 줄을 바꾸고, 붙임표에서는 안 끊는다
    title = title.replace("한 번만", "한\u00a0번만").replace("찍기 전", "찍기\u00a0전")
    cards.append((out, f'<div class="og" lang="{lang}"><p class="band">{html.escape(band)}</p>'
                 f'<h1><span>{title}{note and f"<small>{html.escape(note)}</small>"}</span></h1><p class="foot">{foot}</p></div>'))


for p in sorted(ROOT.glob("play/*/index.html")):
    slug = p.parent.name
    if slug in KEEP or not (ROOT / "img" / "px" / f"play-{slug}.svg").exists():
        continue  # 도트 아이콘이 없는 쪽은 장난감이 아니다(안내 쪽 등)
    for (lang, pre, play), name in zip(LANGS, names(slug)):
        card(slug, f"img/og/play-{slug}{'-en' if pre else ''}.png", lang, play, name, f"{HOST}/{pre}play/{slug}/")
# 결과별 그림: 띠에 장난감 이름, 상자에 결과 이름
for slug, items in json.loads((ROOT / "_src" / "play-results.json").read_text(encoding="utf-8")).items():
    for r in items:
        for (lang, pre, play), toy, name in zip(LANGS, names(slug), r["name"]):
            card(slug, f"{pre}play/{slug}/r/{r['key']}/og.png", lang, toy, name, f"<b>{play}</b> {HOST}/{pre}play/")
# 테스트: 시작 쪽은 띠에 상호·상자에 테스트 이름, 결과 쪽은 띠에 테스트 이름·상자에 결과 이름. 강아지 유형은 「행동 진단이 아니에요」 줄을 같이 넣는다
results = json.loads((ROOT / "_src" / "test" / "results.json").read_text(encoding="utf-8"))
for t in json.loads((ROOT / "_src" / "test" / "tests.json").read_text(encoding="utf-8")):
    slug = t["slug"]
    for lang, pre, _ in LANGS:
        card(slug, f"{pre}test/{slug}/og.png", lang, WORKS[lang], t["name"][lang], f"{HOST}/{pre}test/{slug}/")
        for r in results.get(slug, []):
            card(slug, f"{pre}test/{slug}/r/{r['key']}/og.png", lang, t["name"][lang], r["name"][lang], f"<b>{WORKS[lang]}</b> {HOST}/{pre}test/",
                 r["more"][lang][1] if slug == "dog-type" else "")
css = """body{margin:0}p,h1{margin:0}
.og{width:1200px;height:630px;box-sizing:border-box;background:#F6F6F3;color:#1E1E22;font-family:'Pretendard Variable',sans-serif;text-align:center;display:flex;flex-direction:column;overflow:hidden}
.band{background:#FFC93C;border-bottom:6px solid #1E1E22;font-weight:800;font-size:46px;line-height:104px;white-space:nowrap}
h1{flex:1;margin:40px 80px 0;border:6px solid #1E1E22;background:#FDFDFB;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:88px;line-height:1.2;letter-spacing:-.02em}
h1 span{max-width:570px;word-break:keep-all;text-wrap:balance}[lang=en] h1{font-size:68px}[lang=en] .band{font-size:42px}[lang=en] .foot{font-size:26px}
h1 small{display:block;margin-top:24px;font-weight:500;font-size:30px;line-height:1.4;letter-spacing:0;color:#55555D}
.foot{font-weight:500;font-size:30px;line-height:88px;color:#55555D;white-space:nowrap}.foot b{font-weight:800;color:#1E1E22;margin-right:8px}"""
# 상자나 띠보다 큰 이름은 들어갈 때까지 글씨를 줄인다
fit = """document.fonts.ready.then(()=>document.querySelectorAll('h1').forEach(h=>{const s=h.firstChild;let z=parseFloat(getComputedStyle(h).fontSize);while((s.offsetHeight>h.clientHeight-24||s.scrollWidth>570)&&z>36)h.style.fontSize=(z-=2)+'px'})||document.querySelectorAll('.band').forEach(b=>{const r=document.createRange();r.selectNodeContents(b);let z=parseFloat(getComputedStyle(b).fontSize);while(r.getBoundingClientRect().width>570&&z>24)b.style.fontSize=(z-=2)+'px'}))"""
CHROME = os.environ.get("CHROME") or sorted(pathlib.Path.home().glob("Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell"))[-1]
with tempfile.TemporaryDirectory() as tmp:
    page, shot = pathlib.Path(tmp, "og.html"), pathlib.Path(tmp, "og.png")
    for i in range(0, len(cards), 20):  # 한 번에 스무 장씩 세로로 이어 찍어 자른다
        part = cards[i:i + 20]
        page.write_text('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">'
                        f"<style>{css}</style>{''.join(c for _, c in part)}<script>{fit}</script>", encoding="utf-8")
        subprocess.run([CHROME, "--hide-scrollbars", f"--window-size=1200,{630 * len(part)}", "--virtual-time-budget=15000", f"--screenshot={shot}", page.as_uri()], check=True, capture_output=True, timeout=90)
        sheet = Image.open(shot).convert("RGB")
        for k, (out, _) in enumerate(part):
            (ROOT / out).parent.mkdir(parents=True, exist_ok=True)
            sheet.crop((0, 630 * k, 1200, 630 * (k + 1))).quantize(32, dither=Image.Dither.NONE).save(ROOT / out, optimize=True)
print(len(cards), "장")
