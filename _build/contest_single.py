"""글씨자랑 시험판: 눌러 볼 수 있는 html 한 장.  사용: python3 _build/contest_single.py <놓을 폴더> [이름 끝에 붙일 말]
쪽을 읽어 모양과 코드를 한 파일에 담는다. 머리글·바닥글, 방문 집계, 공유 단추는 빼고, 카페쉼에서 연 모습으로 보인다.
서버는 부르지 않는다: 등수판은 여기 적은 가짜 숫자고, 어떤 글씨도 올라가지 않는다. 주소 끝에 ?ch=뚫 을 붙이면 도전 주소처럼 열린다."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
end = "".join(sys.argv[2:3])
read = lambda p: (ROOT / p).read_text(encoding="utf-8")
s = read("play/handwriting-contest/index.html")
css = "".join(read(p) for p in ("assets/site.css", "play/pick.css", "play/contest.css", "play/toy-phone.css", "play/toy-wide.css")) + "".join(re.findall(r"<style>(.*?)</style>", s, re.S))
fonts = "".join(f'<link rel="stylesheet" href="{u}">' for u in dict.fromkeys(re.findall(r'href="(https://(?:fonts\.googleapis\.com/css2|cdn\.jsdelivr\.net)[^"]+)"', s)))
main = re.search(r"<main.*?</main>", s, re.S)[0].replace('<button id="share"', '<button id="share" hidden')
own = re.findall(r'<script src="(/play/handwriting-contest/[^"]+)"', s)   # 이 쪽만 쓰는 코드
code = [read(p.lstrip("/")) for p in ("play/pick.js", "play/contest.js", *own)] + [re.findall(r"<script>(.*?)</script>", s, re.S)[-1]]
assert "mgContest(" in code[-1]
fake = f"""window.mgCard = {{ draw() {{}} }};
window.fetch = async u => ({{ json: async () => String(u).includes('letters.json') ? {read("play/handwriting-contest/letters.json")} : {{ hi: [[30, 3], [50, 8], [70, 5], [85, 1]], lo: [[12, 2], [30, 6], [60, 7]] }} }});"""
(out / f"글씨자랑-시험판-여럿이{end}.html").write_text(f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>글씨자랑 시험판</title>{fonts}<style>{css}</style></head>
<body class="toy-page toy-wide" data-from="cafeshim">{main}
{"".join(f"<script>{c}</script>" for c in [fake, *code])}</body></html>""", encoding="utf-8")
print(out / f"글씨자랑-시험판-여럿이{end}.html")
