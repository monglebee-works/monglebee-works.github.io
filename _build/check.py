"""모든 페이지 점검: 홈 링크(머리글 로고), 머리글·바닥글, 사이트 안 링크가 실제 파일로 가는지, 꼭 있어야 할 바깥 링크.
사용: python3 _build/check.py"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
MUST = ["https://github.com/monglebee-works/monglebee-works.github.io/releases/download/diskone-1.0/DiskOne-1.0.dmg",
        "https://blog.naver.com/monglebeeworks", "https://monglebeeworks.wordpress.com", "https://pf.kakao.com/_hxeaeX/chat",
        "https://buymeacoffee.com/monglebee", "https://testflight.apple.com/join/XUQHpeX6", "https://forms.gle/jWrK1m8yUphV5yp27",
        "https://link.coupang.com/a/jjS2usTH40", "https://link.coupang.com/a/jjS4bW8sOi", "mailto:monglebeekorea@gmail.com"]
pages = sorted(p for p in ROOT.rglob("*.html") if not any(x.startswith((".", "_")) for x in p.relative_to(ROOT).parts))
bad, allsrc = 0, ""
print("| 페이지 | 로고→홈 | 머리글 | 바닥글 | 깨진 안쪽 링크 |\n|---|---|---|---|---|")
for p in pages:
    s = p.read_text(encoding="utf-8"); allsrc += s
    home = '<a class="logo" href="/">' in s
    head = 'class="site-head"' in s; foot = 'class="site-foot"' in s
    broken = []
    for href in set(re.findall(r'(?:href|src)="(/[^"#?]*)', s)):
        t = ROOT / href.lstrip("/")
        if not (t.is_file() or (t / "index.html").is_file()):
            broken.append(href)
    ok = home and head and foot and not broken
    bad += not ok
    print(f"| /{p.relative_to(ROOT)} | {'O' if home else 'X'} | {'O' if head else 'X'} | {'O' if foot else 'X'} | {', '.join(sorted(broken)) or '없음'} |")
missing = [u for u in MUST if u not in allsrc]
print(f"\n페이지 {len(pages)}쪽, 문제 있는 페이지 {bad}쪽. 빠진 바깥 링크: {', '.join(missing) or '없음'}")
sys.exit(1 if bad or missing else 0)
