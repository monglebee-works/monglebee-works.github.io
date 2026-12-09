"""머리글·길 표시·바닥글을 모든 페이지에 넣는다.  사용: python3 _build/build.py

- 머리글·바닥글 원본: _parts/header.<언어>.html, menu.<언어>.html, footer.<언어>.html
  (페이지의 <html lang="..">을 보고 고른다. 그 언어 파일이 없으면 ko)
- 페이지 안 표시:  <!--#header--><!--/header-->  와  <!--#footer--><!--/footer-->  사이를 바꿔 끼운다.
- 길 표시: <meta name="mg-crumbs" content="앱=/apps/, 디스크원=/diskone/, 도움말">  (마지막은 지금 페이지)
- 메뉴 표시: <meta name="mg-section" content="apps">  → 그 메뉴에 aria-current
"""
import pathlib, re, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
PARTS = ROOT / "_parts"

def part(name, lang):
    p = PARTS / f"{name}.{lang}.html"
    return (p if p.exists() else PARTS / f"{name}.ko.html").read_text(encoding="utf-8").strip()

def meta(src, name):
    m = re.search(r'<meta name="%s" content="([^"]*)"' % name, src)
    return m.group(1) if m else ""

def crumbs(spec, lang):
    if not spec:
        return ""
    home = "홈" if lang == "ko" else "Home"
    items = [f'<li><a href="/">{home}</a></li>']
    for bit in [b.strip() for b in spec.split(",") if b.strip()]:
        label, _, href = bit.partition("=")
        label = html.escape(label.strip())
        items.append(f'<li><a href="{href.strip()}">{label}</a></li>' if href else f'<li aria-current="page">{label}</li>')
    return f'\n<nav class="crumbs" aria-label="지금 위치"><div class="container"><ol>{"".join(items)}</ol></div></nav>'

def build(path):
    src = path.read_text(encoding="utf-8")
    if "<!--#header-->" not in src:
        return False
    lang = (re.search(r'<html lang="([a-z]{2})', src) or [None, "ko"])[1]
    menu = part("menu", lang)
    sec = meta(src, "mg-section")
    if sec:
        menu = menu.replace(f'data-sec="{sec}"', f'data-sec="{sec}" aria-current="page"')
    head = part("header", lang).replace("{{MENU}}", menu) + crumbs(meta(src, "mg-crumbs"), lang)
    out = re.sub(r"<!--#header-->.*?<!--/header-->", lambda m: f"<!--#header-->\n{head}\n<!--/header-->", src, flags=re.S)
    out = re.sub(r"<!--#footer-->.*?<!--/footer-->", lambda m: f"<!--#footer-->\n{part('footer', lang)}\n<!--/footer-->", out, flags=re.S)
    if out != src:
        path.write_text(out, encoding="utf-8")
    return True

if __name__ == "__main__":
    pages = [p for p in ROOT.rglob("*.html") if not any(x.startswith((".", "_")) for x in p.relative_to(ROOT).parts)]
    done = [str(p.relative_to(ROOT)) for p in sorted(pages) if build(p)]
    missing = sorted(set(str(p.relative_to(ROOT)) for p in pages) - set(done))
    print(f"{len(done)}쪽 반영")
    if missing:
        print("표시(<!--#header-->)가 없는 페이지:", ", ".join(missing))
