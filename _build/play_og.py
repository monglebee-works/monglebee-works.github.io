"""놀이터 장난감 링크 미리보기 그림(1200x630) 원본 쪽을 만든다.  사용: python3 _build/play_og.py
→ _build/.og-sheet.html (그림 36장이 위아래로 쌓인 쪽, 각 칸 id=og-<장난감>[-en]). 이 쪽을 브라우저로 열어 칸마다 캡처해
img/og/play-<장난감>[-en].png 로 저장한다 (캡처 순서는 _docs 메모 참고: 칸 하나씩 element screenshot).
"""
import base64, html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "_build"))
from extract import read_lang  # noqa: E402

en = read_lang(ROOT / "_lang" / "en.txt")
cards = []
for p in sorted(ROOT.glob("play/*/index.html")):
    slug = p.parent.name
    ko_name = re.search(r"<title>(.*?) · ", p.read_text(encoding="utf-8")).group(1)
    icon = base64.b64encode((ROOT / "img" / "px" / f"play-{slug}.svg").read_bytes()).decode()
    for lang, name, works, play in (("ko", ko_name, "몽글비제작소", "놀이터"), ("en", en[f"toys.{slug}"], "Monglebee Works", "Playground")):
        sfx = "-en" if lang == "en" else ""
        url = f"monglebee-works.github.io{'/en' if lang == 'en' else ''}/play/{slug}/"
        cards.append(f'<div class="og" id="og-{slug}{sfx}" lang="{lang}"><img src="data:image/svg+xml;base64,{icon}" alt="">'
                     f'<div><p class="w">{works} {play}</p><h1>{html.escape(name)}</h1><p class="u">{url}</p></div></div>')
css = """body{margin:0;background:#000}.og{width:1200px;height:630px;box-sizing:border-box;background:#131A35;border:24px solid #22305C;
display:flex;align-items:center;gap:56px;padding:0 70px;position:relative;overflow:hidden}
.og img{width:300px;height:300px;image-rendering:pixelated;flex:none;background:#22305C;border:8px solid #354779;box-shadow:12px 12px 0 #E290A6}
.w{font:400 38px 'Galmuri11',sans-serif;color:#E6BD55;margin:0 0 22px}
h1{word-break:keep-all;font:800 60px/1.2 'Hahmlet',serif;color:#F8F0DA;margin:0 0 28px}.u{white-space:nowrap;font:400 30px 'Gowun Dodum',sans-serif;color:#A9D0DE;margin:0}"""
(ROOT / "_build" / ".og-sheet.html").write_text(
    f'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@800&family=Gowun+Dodum&display=swap">'
    f'<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css"><style>{css}</style>' + "".join(cards), encoding="utf-8")
print(len(cards), "장")
