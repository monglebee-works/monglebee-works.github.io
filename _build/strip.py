"""공개 쪽 HTML 에서 만든 사람용 주석(<!-- ... -->)을 지운다. 틀(_src·_templates·_parts)의 주석은 그대로 두고, build.py 맨 마지막에 나가는 쪽만 정리한다.
- 건드리지 않는 것: <script>·<style>·<pre>·<textarea> 안 글자, 조건부 주석(<!--[if ...]> ... <![endif]-->).
- 주석만 있던 줄은 줄째 지운다(빈 줄이 남지 않게). 줄 중간 주석은 그 자리만 지운다.
- 쓰임: build.py 끝에서 strip.public_pages() 로 모은 쪽마다 strip.clean(). 시험: python3 _build/strip.py [쪽...]  (주석만 뺀 나머지가 같은지 html.parser 로 비교)"""
import pathlib, re, sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
_MARK = "\0"
_PAT = re.compile(
    r"(<(script|style|pre|textarea)\b[^>]*>.*?</\2\s*>)"       # 1: 그대로 두는 덩어리
    r"|(<!--\s*\[if[^\]]*\]>.*?<!\[endif\]\s*-->)"               # 3: 조건부 주석(IE 식)
    r"|(<!--.*?-->)", re.S | re.I)                              # 4: 지울 주석
_LINE = re.compile(r"^[ \t]*\0[ \t\0]*\r?\n", re.M)


def clean(s):
    assert _MARK not in s
    s = _PAT.sub(lambda m: _MARK if m.group(4) else m.group(0), s)
    return _LINE.sub("", s).replace(_MARK, "")


def public_pages():
    """밖에 나가는 .html (.assetsignore 처럼 밑줄·점으로 시작하는 폴더·파일 제외)."""
    return sorted(p for p in ROOT.rglob("*.html") if not any(x.startswith((".", "_")) for x in p.relative_to(ROOT).parts))


def run():
    n = 0
    for p in public_pages():
        a = p.read_text(encoding="utf-8"); b = clean(a)
        if a != b:
            p.write_text(b, encoding="utf-8"); n += 1
    return n


class _Events(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False); self.ev = []
    def handle_starttag(self, t, a): self.ev.append(("s", t, tuple(a)))
    def handle_startendtag(self, t, a): self.ev.append(("e", t, tuple(a)))
    def handle_endtag(self, t): self.ev.append(("x", t))
    def handle_data(self, d):
        d = re.sub(r"\s+", " ", d).strip()
        if d: self.ev.append(("d", d))
    def handle_entityref(self, n): self.ev.append(("d", "&" + n))
    def handle_charref(self, n): self.ev.append(("d", "&#" + n))
    def handle_decl(self, d): self.ev.append(("decl", d))


def events(s):
    p = _Events(); p.feed(s); p.close()
    out = []   # 붙은 글 조각을 합쳐 주석 있고 없고에 따른 쪼개짐 차이를 없앤다
    for e in p.ev:
        if e[0] == "d" and out and out[-1][0] == "d": out[-1] = ("d", out[-1][1] + " " + e[1])
        else: out.append(e)
    return out


if __name__ == "__main__":
    bad = 0
    for p in ([pathlib.Path(a) for a in sys.argv[1:]] or public_pages()):
        a = p.read_text(encoding="utf-8")
        if events(a) != events(clean(a)):
            bad += 1; print("달라짐:", p)
    print("쪽", "이상 없음" if not bad else f"{bad}쪽 달라짐"); sys.exit(1 if bad else 0)
