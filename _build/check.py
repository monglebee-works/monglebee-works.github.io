"""만든 페이지 모두 점검.  사용: python3 _build/check.py  (먼저 python3 _build/build.py)
- 로고→그 언어 홈, 머리글·바닥글, 언어 고르기 메뉴, hreflang
- 사이트 안 링크가 실제 파일로 가는지, 꼭 있어야 할 바깥 링크
- play/<장난감>/ 은 손으로 만든 한국어 쪽(언어 메뉴 없음): 머리글·바닥글은 보고, 로고·언어 칸은 「홈 링크(/)·놀이터 링크(/play/)」로 채운다
- 한국어 첫 화면에 이일 팀장 광고 띠와 바닥글 한 줄이 있는지
- 놀이터 기록 카드 글꼴이 카드 글자를 모두 담는지 (fontcheck.py)
- 채워지지 않은 {{열쇠}}, 영어판에 남은 한글(lang/data-l 상자 안과 언어 이름은 괜찮음)"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from extract import Tree, mark, inside_skip, HANGUL  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
MUST = ["https://apps.apple.com/kr/app/id6840704845",
        "https://blog.naver.com/monglebeeworks", "https://monglebeeworks.wordpress.com", "https://pf.kakao.com/_fnmxmX/chat",
        "https://buymeacoffee.com/monglebee", "https://qr.kakaopay.com/Ej9CKMJr5", "https://forms.gle/jWrK1m8yUphV5yp27",
        "mailto:hello@monglebee.com"]


def hangul_left(src):
    """lang·data-l 상자, script, 주석 밖에 남은 한글(글과 속성)."""
    t = Tree(src); mark(t.root); out = []
    def walk(n):
        if n.skip:
            return
        pos = n.inner
        for k in n.kids:
            if HANGUL.search(re.sub(r"<!--.*?-->", "", src[pos:k.start], flags=re.S)):
                out.append(re.sub(r"\s+", " ", src[pos:k.start]).strip()[:40])
            walk(k); pos = k.end or k.inner
        if n.inner_end is not None and HANGUL.search(re.sub(r"<!--.*?-->", "", src[pos:n.inner_end], flags=re.S)):
            out.append(re.sub(r"\s+", " ", src[pos:n.inner_end]).strip()[:40])
    walk(t.root)
    for a, txt, attrs in t.tags:
        if not inside_skip(a, t.root) and any(HANGUL.search(v or "") for v in attrs.values()):
            out.append(txt[:60])
    return out


pages = sorted(p for p in ROOT.rglob("*.html")
               if not any(x.startswith((".", "_")) for x in p.relative_to(ROOT).parts) and not p.name.startswith(("google", "naver")))
bad, allsrc = 0, ""
print("| 페이지 | 로고→홈 | 머리글·바닥글 | 언어 메뉴·hreflang | 깨진 안쪽 링크 | 남은 열쇠·한글 |\n|---|---|---|---|---|---|")
for p in pages:
    s = p.read_text(encoding="utf-8"); allsrc += s
    rel = p.relative_to(ROOT).as_posix()
    lang = (re.search(r'<html lang="([\w-]+)"', s) or [None, "?"])[1]
    prefix = "" if lang == "ko" else f"{lang}/"
    home = f'<a class="logo" href="/{prefix}">' in s
    frame = 'class="site-head"' in s and 'class="site-foot"' in s
    langs = 'class="lang-pick"' in s and 'hreflang="x-default"' in s
    broken = []
    toy = bool(re.match(r"(en/)?play/[^/]+/index\.html", rel))
    if toy:  # 놀이터 장난감 쪽: 언어는 쪽 안의 EN 단추로 바꾼다. 홈(/)·놀이터(/play/) 링크를 본다.
        home = langs = f'<a class="logo" href="/{prefix}">' in s and f'href="/{prefix}play/"' in s
    for href in set(re.findall(r'(?:href|src)="(/[^"#?]*)', s)):
        t = ROOT / href.lstrip("/")
        if not (t.is_file() or (t / "index.html").is_file()):
            broken.append(href)
    left = re.findall(r"\{\{[^}]*\}\}", s) + (hangul_left(s) if lang != "ko" and not toy else [])
    if rel == "lab/consulting/proposal/index.html":  # 손으로 만든 한 장 제안서(인쇄용): 사이트 틀 대신 맨 위 길 표시(홈·AI 랩) 확인
        home = frame = langs = 'class="mg-back"' in s and 'href="/lab/"' in s
    if rel.startswith("vi/"):  # 손으로 만든 베트남어 쪽(사이트 틀·언어판 없음): 한칸 베트남 안내와 홈으로 가는 길 확인
        home = frame = langs = 'href="/hankan/vi/"' in s and 'href="/"' in s
    if rel == "issue/index.html":  # 「오늘의 이슈·숫자」: 공개한 한 장짜리 화면(사이트 틀·언어판 없음, 메뉴·목록·sitemap 에 없음). 홈으로 가는 길이 있고 noindex 가 없는지 확인
        home = frame = langs = 'href="/"' in s and 'content="noindex' not in s
    ok = home and frame and langs and not broken and not left
    bad += not ok
    print(f"| /{rel} | {'O' if home else 'X'} | {'O' if frame else 'X'} | {'O' if langs else 'X'} | "
          f"{', '.join(sorted(broken)) or '없음'} | {' / '.join(left[:3]) or '없음'} |")
missing = [u for u in MUST if u not in allsrc]
print(f"\n페이지 {len(pages)}쪽, 문제 있는 페이지 {bad}쪽. 빠진 바깥 링크: {', '.join(missing) or '없음'}")
import email.utils, xml.etree.ElementTree as ET  # noqa: E402  rss.xml: xml로 읽힘, 30편 안쪽, 주소가 우리 쪽 실제 파일, 날짜가 새것부터
its = ET.parse(ROOT / "rss.xml").getroot().findall("channel/item")
days = [email.utils.parsedate_to_datetime(i.findtext("pubDate")) for i in its]
rss_bad = [u for u in (i.findtext("link") for i in its) if not u.startswith("https://monglebee.com/") or not (ROOT / u[22:] / "index.html").is_file()]
rss_bad += [] if 0 < len(its) <= 30 and days == sorted(days, reverse=True) else ["편수·날짜 순서"]
print(f"rss.xml {len(its)}편, 문제: {', '.join(rss_bad) or '없음'}")
home_ko = (ROOT / "index.html").read_text(encoding="utf-8")  # 이일 팀장 광고 띠: 개편 때 조용히 빠진 적이 있어(2026-12-21) 한국어 첫 화면의 띠와 바닥글 한 줄을 본다
friend_bad = [n for n, m in (("첫 화면 띠(_src/index.html 의 <!--#friend-banner-->)", 'class="fb-a"'), ("바닥글 줄(_parts/footer.html 의 <!--#friend-foot-->)", 'class="foot-bottom foot-friend"')) if m not in home_ko and re.search(r"^FRIEND_ON = True", (ROOT / "_build" / "build.py").read_text(encoding="utf-8"), re.M)]   # 일부러 끈 때(FRIEND_ON = False)는 보지 않는다
print(f"이일 팀장 띠, 빠진 곳: {', '.join(friend_bad) or '없음'}")
import fontcheck  # noqa: E402  놀이터 기록 카드 글꼴에 모든 글자가 있는지
font_bad = fontcheck.main()
sys.exit(1 if bad or missing or font_bad or rss_bad or friend_bad else 0)
