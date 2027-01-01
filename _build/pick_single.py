"""사다리타기·룰렛 시험판: 눌러 볼 수 있는 html 한 장씩.  사용: python3 _build/pick_single.py <놓을 폴더> [이름 끝에 붙일 말]
쪽을 읽어 모양과 코드를 한 파일에 담는다. 사이트 머리글·바닥글, 방문 집계, 공유 단추는 빼고, 카페쉼에서 연 모습(주문으로 돌아가기)으로 보인다."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
end = "".join(sys.argv[2:3])
read = lambda p: (ROOT / p).read_text(encoding="utf-8")
css = "".join(read(p) for p in ("assets/site.css", "play/pick.css", "play/toy-phone.css", "play/toy-wide.css"))
FONT = '<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">'
for slug, name in (("ladder", "사다리타기"), ("roulette", "룰렛")):
    s = read(f"play/{slug}/index.html")
    main = re.search(r"<main.*?</main>", s, re.S)[0]
    main = re.sub(r'<br><a id="other"[^>]*>.*?</a>', '<a id="other" href="" hidden></a>', main).replace('id="share" class="share"', 'id="share" class="share" hidden')
    code = re.findall(r"<script>(.*?)</script>", s, re.S)[-1]
    assert "mgPick" in code
    (out / f"{name}-시험판{end}.html").write_text(f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{name} 시험판</title>{FONT}<style>{css}</style></head>
<body class="toy-page toy-wide pick" data-from="cafeshim">{main}
<script>window.mgCard = {{ draw() {{}} }};{read("play/pick.js")}</script><script>{code}</script></body></html>""", encoding="utf-8")
    print(out / f"{name}-시험판{end}.html")
