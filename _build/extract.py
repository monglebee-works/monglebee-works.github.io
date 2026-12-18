"""페이지 원본의 한국어 글을 꺼내 _lang/ko.txt 로 옮기고, 그 자리에 {{열쇠}} 를 남긴다.
사용: python3 _build/extract.py _src/새페이지.html [_parts/footer.html ...]   (인자가 없으면 _src 전체와 _parts)

- 꺼내는 것: 한글이 든 글 덩어리(문단·제목·목록 칸·단추·링크 등)와 한글이 든 속성(alt, title, aria-label, placeholder, meta content).
- 손대지 않는 것: lang 이나 data-l 이 붙은 상자(여러 언어가 이미 들어 있는 법률·내려받기 글), script, style, svg.
- 같은 글은 한 열쇠를 같이 쓴다. 새로 생긴 열쇠는 en.txt 에 없으니, build.py 가 「번역 빠짐」으로 알려 준다.
"""
import pathlib, re, sys
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANG = ROOT / "_lang"
HANGUL = re.compile("[가-힣]")
VOID = set("area base br col embed hr img input link meta source track wbr".split())
BLOCK = set("div section article header footer nav main aside ul ol li dl dt dd p h1 h2 h3 h4 h5 h6 figure figcaption "
            "table thead tbody tr td th blockquote details summary form fieldset pre hr address".split())
PICK = set("title p h1 h2 h3 h4 h5 h6 li dt dd td th figcaption blockquote summary button label option a span strong em b small i "
           "cite q caption legend time mark abbr".split())
SKIP = {"script", "style", "svg", "template"}
ATTRS = ("alt", "title", "aria-label", "placeholder", "content")


def read_lang(path):
    """## 열쇠 줄 아래부터 다음 ## 줄 전까지가 그 열쇠의 글."""
    out, key = {}, None
    if not path.exists():
        return out
    for line in path.read_text(encoding="utf-8").split("\n"):
        m = re.match(r"^## (\S+)\s*$", line)
        if m:
            key = m.group(1); out[key] = []
        elif key:
            out[key].append(line)
    d = {k: "\n".join(v).strip("\n") for k, v in out.items()}
    if "lab.name" in d:   # 큰 칸 이름은 lab.name 한 곳에서만 바꾼다
        d = {k: v.replace("{{lab.name}}", d["lab.name"]) for k, v in d.items()}
    return d


def write_lang(path, d):
    path.write_text("".join(f"## {k}\n{v}\n\n" for k, v in d.items()), encoding="utf-8")


class Node:
    def __init__(s, tag, attrs, start, inner, parent):
        s.tag, s.attrs, s.start, s.inner, s.parent = tag, dict(attrs), start, inner, parent
        s.end = s.inner_end = None
        s.kids, s.text, s.block = [], False, False


class Tree(HTMLParser):
    def __init__(s, src):
        super().__init__(convert_charrefs=True)
        s.src, s.lines = src, [0]
        for m in re.finditer("\n", src):
            s.lines.append(m.end())
        s.root = Node("#root", [], 0, 0, None); s.cur = s.root; s.tags = []
        s.feed(src); s.close()

    def off(s):
        l, c = s.getpos(); return s.lines[l - 1] + c

    def handle_starttag(s, tag, attrs):
        a = s.off(); txt = s.get_starttag_text()
        s.tags.append((a, txt, dict(attrs)))
        if tag in VOID:
            return
        n = Node(tag, attrs, a, a + len(txt), s.cur); s.cur.kids.append(n); s.cur = n

    def handle_startendtag(s, tag, attrs):
        s.tags.append((s.off(), s.get_starttag_text(), dict(attrs)))

    def handle_endtag(s, tag):
        n = s.cur
        while n is not s.root and n.tag != tag:
            n = n.parent
        if n is s.root:
            return
        a = s.off(); n.inner_end = a; n.end = s.src.index(">", a) + 1
        s.cur = n.parent

    def handle_data(s, d):
        if HANGUL.search(d):
            s.cur.text = True


def mark(n):
    """아래쪽에 한글 글이 있는지, 덩어리 태그가 있는지 위로 올린다."""
    n.skip = n.tag in SKIP or "lang" in n.attrs and n.tag != "html" or "data-l" in n.attrs
    if n.skip:
        n.text = False; return
    for k in n.kids:
        mark(k)
        n.text |= k.text
        n.block |= k.block or k.tag in BLOCK


def pick(n, found, loose):
    if n.skip or not n.text:
        return
    if n.tag in PICK and not n.block and n.inner_end is not None:
        found.append(n); return
    if n.parent and any(HANGUL.search(x) for x in direct_text(n)):
        loose.append(n)
    for k in n.kids:
        pick(k, found, loose)


def direct_text(n):
    s = n.parent and TREE.src
    pos, out = n.inner, []
    for k in n.kids:
        out.append(s[pos:k.start]); pos = k.end or k.inner
    out.append(s[pos:n.inner_end or pos])
    return [re.sub(r"<[^>]*>", "", x) for x in out]


def inside_skip(off, root):
    """그 위치가 lang/data-l/script 상자 안이면 True."""
    def walk(n):
        for k in n.kids:
            if k.start <= off < (k.end or 10**9):
                return k.skip or walk(k)
        return False
    return walk(root)


def extract(path, ko, rev):
    global TREE
    src = path.read_text(encoding="utf-8")
    TREE = t = Tree(src); mark(t.root)
    found, loose = [], []
    pick(t.root, found, loose)
    rel = path.relative_to(ROOT).as_posix()
    prefix = "common" if rel.startswith("_parts/") else re.sub(r"(/index)?\.html$", "", rel.replace("_src/", "", 1)) or "index"
    prefix = prefix.replace("index", "home") if prefix == "index" else prefix
    nums = [int(k.rsplit(".", 1)[1]) for k in ko if k.startswith(prefix + ".") and k.rsplit(".", 1)[1].isdigit()]
    seq = [max(nums, default=0)]

    def key_for(text):
        if text in rev:
            return rev[text]
        seq[0] += 1; k = f"{prefix}.{seq[0]:03d}"
        ko[k] = text; rev[text] = k
        return k

    edits = []
    for n in found:
        inner = src[n.inner:n.inner_end]
        body = inner.strip()
        lead = inner[:len(inner) - len(inner.lstrip())]; tail = inner[len(inner.rstrip()):]
        edits.append((n.inner, n.inner_end, lead + "{{" + key_for(body) + "}}" + tail))
    for a, txt, attrs in t.tags:
        if inside_skip(a, t.root):
            continue
        for name in ATTRS:
            for m in re.finditer(r'\s%s="([^"]*)"' % name, txt):
                v = m.group(1)
                if HANGUL.search(v) and "{{" not in v:
                    edits.append((a + m.start(1), a + m.end(1), "{{" + key_for(v) + "}}"))
    edits.sort(key=lambda e: e[0])
    out, pos = [], 0
    for a, b, new in edits:
        if a < pos:  # 이미 바꾼 덩어리 안의 속성
            continue
        out += [src[pos:a], new]; pos = b
    out.append(src[pos:])
    path.write_text("".join(out), encoding="utf-8")
    left = [f"  <{n.tag}> " + " / ".join(x.strip() for x in direct_text(n) if HANGUL.search(x))[:80] for n in loose]
    return len(edits), left


if __name__ == "__main__":
    LANG.mkdir(exist_ok=True)
    kofile = LANG / "ko.txt"
    ko = read_lang(kofile)
    rev = {v: k for k, v in ko.items()}
    files = [pathlib.Path(x).resolve() for x in sys.argv[1:]] or sorted((ROOT / "_parts").glob("*.html")) + sorted((ROOT / "_src").rglob("*.html"))
    for f in files:
        n, left = extract(f, ko, rev)
        print(f"{f.relative_to(ROOT)}: {n}곳")
        if left:
            print("  못 꺼낸 글(손으로 처리):\n" + "\n".join(left))
    write_lang(kofile, ko)
    print(f"ko.txt 열쇠 {len(ko)}개")
