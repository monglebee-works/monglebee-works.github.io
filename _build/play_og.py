"""놀이터 장난감 링크 미리보기 그림(1200x630) 원본 쪽을 만든다.  사용: python3 _build/play_og.py
→ _build/.og-sheet.html (그림 장난감 36장 + 결과 32장이 쌓인 쪽. 결과 칸은 data-out 에 저장 위치). 이 쪽을 브라우저로 열어 칸마다 캡처해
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
    if not (ROOT / "img" / "px" / f"play-{slug}.svg").exists():
        continue  # 도트 아이콘이 없는 쪽(카운트다운 길잡이 등)은 og 그림을 따로 만든다
    ko_name = re.search(r"<title>(.*?) · ", p.read_text(encoding="utf-8")).group(1)
    icon = base64.b64encode((ROOT / "img" / "px" / f"play-{slug}.svg").read_bytes()).decode()
    for lang, name, works, play in (("ko", ko_name, "몽글비제작소", "놀이터"), ("en", en[f"toys.{slug}"], "Monglebee Works", "Playground")):
        sfx = "-en" if lang == "en" else ""
        url = f"monglebee-works.github.io{'/en' if lang == 'en' else ''}/play/{slug}/"
        cards.append(f'<div class="og" id="og-{slug}{sfx}" lang="{lang}"><img src="data:image/svg+xml;base64,{icon}" alt="">'
                     f'<div><p class="w">{works} {play}</p><h1>{html.escape(name)}</h1><p class="u">{url}</p></div></div>')
# 결과별 그림: 결과 이름이 크게, 장난감 이름·제작소 이름·결과 주소. 저장 위치는 칸의 data-out (play/<장난감>/r/<결과>/og.png, 영어는 en/ 아래).
import json
for slug, items in json.loads((ROOT / "_src" / "play-results.json").read_text(encoding="utf-8")).items():
    ko_name = re.search(r"<title>(.*?) · ", (ROOT / "play" / slug / "index.html").read_text(encoding="utf-8")).group(1)
    icon = base64.b64encode((ROOT / "img" / "px" / f"play-{slug}.svg").read_bytes()).decode()
    for r in items:
        for lang, i, works, tn in (("ko", 0, "몽글비제작소 놀이터", ko_name), ("en", 1, "Monglebee Works Playground", en[f"toys.{slug}"])):
            pre = "en/" if lang == "en" else ""
            cards.append(f'<div class="og res" id="ogr-{slug}-{r["key"]}-{lang}" data-out="{pre}play/{slug}/r/{r["key"]}/og.png" lang="{lang}"><img src="data:image/svg+xml;base64,{icon}" alt="">'
                         f'<div><p class="w">{works}</p><p class="t">{html.escape(tn)}</p><h1>{html.escape(r["name"][i])}</h1><p class="u">monglebee-works.github.io/{pre}play/{slug}/r/{r["key"]}/</p></div></div>')
css = """body{margin:0;background:#22305C}.og{width:1200px;height:630px;box-sizing:border-box;background:#131A35;border:24px solid #22305C;
display:flex;align-items:center;gap:56px;padding:0 70px;position:relative;overflow:hidden}
.og img{width:300px;height:300px;image-rendering:pixelated;flex:none;background:#22305C;border:8px solid #354779;box-shadow:12px 12px 0 #E290A6}
.w{font:400 38px 'Galmuri11',sans-serif;color:#E6BD55;margin:0 0 22px}
h1{word-break:keep-all;text-wrap:balance;font:800 60px/1.2 'Hahmlet',serif;color:#F8F0DA;margin:0 0 28px}.t{font:400 30px 'Gowun Dodum',sans-serif;color:#E290A6;margin:0 0 14px}.res h1{font-size:54px;margin:0 0 24px}.res .u{white-space:normal;overflow-wrap:anywhere;font-size:26px;line-height:1.3}.u{white-space:nowrap;font:400 30px 'Gowun Dodum',sans-serif;color:#A9D0DE;margin:0}"""
(ROOT / "_build" / ".og-sheet.html").write_text(
    f'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@800&family=Gowun+Dodum&display=swap">'
    f'<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css"><style>{css}</style>' + "".join(cards), encoding="utf-8")
print(len(cards), "장")
