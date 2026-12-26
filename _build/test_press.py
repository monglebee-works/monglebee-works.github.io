"""보도자료 시험: python3 _build/test_press.py — 쪽에 나온 글과 복사할 글이 원고와 글자까지 같은지 본다."""
import html, re
import press

for f in sorted((press.ROOT / "_src" / "press").glob("*.md")):
    p = press.parse(f); want = press.plain(p["src"])
    s = (press.ROOT / "press" / p["slug"] / "index.html").read_text(encoding="utf-8")
    text = lambda x: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", x.replace("<li>", "\n- ")))).strip()
    seen = " ".join(text(re.search(pat, s, re.S)[1]) for pat in (r"<h1>(.*?)</h1>", r'<p class="pr-sub">(.*?)</p>', r'<div class="pr-body">(.*?)</div>'))
    assert seen == re.sub(r"\s+", " ", want), f"{f.name}: 쪽의 글이 원고와 다름"
    assert html.unescape(re.search(r'data-copy="([^"]*)"', s)[1]) == want, f"{f.name}: 복사할 글이 원고와 다름"
print("보도자료 시험 통과: 쪽의 글과 복사할 글이 원고와 같음")
