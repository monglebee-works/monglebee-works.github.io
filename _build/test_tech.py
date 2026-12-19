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
(ROOT_IMG := pathlib.Path(tech.ROOT) / "tech" / "img").mkdir(exist_ok=True); (ROOT_IMG / "_t.png").write_bytes(b"x")
try: assert 'src="/tech/img/_t.png"' in page("e.md", base.replace("갈래: IT", "갈래: IT\n그림: _t.png"))
finally: (ROOT_IMG / "_t.png").unlink()
try: page("f.md", base.replace("갈래: IT", "갈래: IT\n그림: 없는파일.png")); raise SystemExit("없는 그림을 막지 못함")
except AssertionError: pass
print("기술 동향 시험 통과: 써 본 결과 숨김·보임, 틀린 글 막기 3, 그림 선택 칸")
