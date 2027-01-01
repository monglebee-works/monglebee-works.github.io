"""기술 동향 시험: python3 _build/test_tech.py — 「우리가 써 본 결과」 칸은 값이 있을 때만 보이고, 머리말·소제목이 틀리면 막는다."""
import pathlib, tempfile
import tech

base = "---\n날짜: 2026-01-02\n제목: 제목\n요약: 요약\n갈래: IT\n무엇: 무엇\n원문: https://example.com/a\n---\n\n## 뭐가 새로운가\n\n새 것\n\n## 누구에게 쓸모 있나\n\n쓸모\n"
d = pathlib.Path(tempfile.mkdtemp())
def page(name, txt):
    f = d / name; f.write_text(txt, encoding="utf-8"); return tech.post_body(tech.parse(f))
assert "우리가 써 본 결과" not in page("a.md", base)
assert "우리가 써 본 결과" in page("b.md", base + "\n## 우리가 써 본 결과\n\n- 해 봤다\n")
for bad in [base.replace("갈래: IT", "갈래: 기타"), base.replace("원문: https://example.com/a\n", ""), base + "\n## 딴 소제목\n\n글\n"]:
    try: page("c.md", bad)
    except AssertionError: continue
    raise SystemExit("틀린 글을 막지 못함")
assert "tc-hero" not in page("d.md", base)
assert "원문 주소" in page("g.md", base) and "example.com" not in page("h.md", base.replace("2026-01-02", "2027-01-02"))
(ROOT_IMG := pathlib.Path(tech.ROOT) / "tech" / "img").mkdir(exist_ok=True); (ROOT_IMG / "_t.png").write_bytes(b"x")
try: assert 'src="/tech/img/_t.png"' in page("e.md", base.replace("갈래: IT", "갈래: IT\n그림: _t.png"))
finally: (ROOT_IMG / "_t.png").unlink()
try: page("f.md", base.replace("갈래: IT", "갈래: IT\n그림: 없는파일.png")); raise SystemExit("없는 그림을 막지 못함")
except AssertionError: pass
h = tech.md("## 가\n\n문단 `a<b` **굵게**\n\n1. 첫째\n   ```python\n   x = 1\n   ```\n2. 둘째\n\n| 갈 | 래 |\n|---|---|\n| `1` | 2 |\n")
assert "<h2>가</h2>" in h and "<code>a&lt;b</code>" in h and "<ol><li>첫째 <pre><code>x = 1</code></pre></li><li>둘째</li></ol>" in h and 'class="tc-scroll"' in h and "<td><code>1</code></td>" in h, h
l = tech.inl("원문: https://a.kr/x?a=1&b=2. (https://b.kr/y) `https://c.kr` \"https://d.kr\"")   # 맨 주소만 링크, 끝 문장부호·괄호·따옴표 빼고, 코드 칸 그대로
assert '<a href="https://a.kr/x?a=1&amp;b=2" rel="noopener">https://a.kr/x?a=1&amp;b=2</a>.' in l and '<a href="https://b.kr/y" rel="noopener">https://b.kr/y</a>)' in l and "<code>https://c.kr</code>" in l and 'href="https://d.kr"' in l, l
import build
c = build.crumbs("기술=/tech/, '1'='1' & <b>", {"_ui.home": "홈", "_ui.crumbs": "길"})   # 제목 속 따옴표·=·& 가 한 번만 바뀌고 주소로 안 갈린다
assert "<li aria-current=\"page\">&#x27;1&#x27;=&#x27;1&#x27; &amp; &lt;b&gt;</li>" in c and 'href="/tech/">기술<' in c and "&amp;#" not in c, c
m = tech.md("### 1. 몇\n글 *기울임* 2*3*4 [글](https://a.kr/x)\n\n---\n\n| 맥 | 포트 |\n|---|---|\n| 미니 | 뒷면<br>앞면 |\n", stack=True)   # 맥 저장장치 노트가 쓰는 것
assert "<h3>1. 몇</h3>" in m and "<em>기울임</em> 2*3*4 <a href=\"https://a.kr/x\" rel=\"noopener\">글</a>" in m and "<hr>" in m, m
assert '<th role="rowheader" scope="row">미니</th><td role="cell" data-h="포트"><span>뒷면<br>앞면</span></td>' in m and "tc-scroll" not in m, m
(d / "글.md").write_text("---\n날짜: 2026-01-02\n제목: 가\n요약: 나\n---\n\n앞. {{있으면 뒷글: 뒷글 링크.}}\n", encoding="utf-8")   # 뒷글이 있을 때만 나오는 줄
assert "<p>앞.</p>" in tech.sparse(d / "글.md")["html"]
(d / "뒷글.md").write_text("", encoding="utf-8")
assert "<p>앞. 뒷글 링크.</p>" in tech.sparse(d / "글.md")["html"]
c = build.crumbs("기술=/tech/, 하나, 둘", {"_ui.home": "홈", "_ui.crumbs": "길"})   # 제목 속 쉼표는 나누지 않는다
assert '<li aria-current="page">하나, 둘</li>' in c, c
print("기술 동향 시험 통과: 써 본 결과 숨김·보임, 틀린 글 막기 3, 그림 선택 칸, 연재 마크다운(소제목·목록 속 코드·표)")
