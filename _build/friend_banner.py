"""이일 팀장 깜짝 소개 얇은 띠 배너(시안 a로 확정, 2026-12-13). 홈에는 <!--#friend-banner--> 한 줄, 바닥글에는 <!--#friend-foot--> 한 줄만 있다.
build.py 가 한국어판에서만 _parts/friend-banner.html(+ assets/friend-banner.css)로 바꿔 끼우고, 영어판은 빈칸으로 둔다.
고칠 곳(한곳씩):
  - 띠 문구: _lang/ko.txt 의 friend.line (확정 문구), 채널 이름: friend.head (큰 화면에만 보임)
  - 얼굴 그림: FACE  (새 그림이 오면 경로만 바꾼다. 위에서부터 처음 있는 파일을 쓴다)
  - 더 건 자리(놀이터·테스트의 띠, 기술 동향·몽글브리핑의 한 줄)와 한 번에 끄기: _build/build.py 의 FRIEND_ON, FRIEND_SPOTS
  - 홈에서 떼려면: _src/index.html 의 <!--#friend-banner--> 줄만 지우거나 옮긴다.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PARTS = ROOT / "_parts"
FACE_FILES = ["/img/friend/face.png", "/img/friend/face.svg"]   # 얼굴 그림(있는 첫 파일). face.svg 는 빈 자리
YOUTUBE = "https://www.youtube.com/@벤츠이일팀장"
REL = "sponsored noopener"


def face():
    for f in FACE_FILES:
        if (ROOT / f.lstrip("/")).exists():
            return f
    return FACE_FILES[-1]


ON = True   # build.py 의 FRIEND_ON 이 덮어쓴다. False 면 모든 자리가 빈칸
OLD = re.compile(r'<aside class="fb-spot".*?</aside>\n?|<p class="fb-spot foot-friend">.*?</p>\n?', re.S)   # 지난 빌드가 끼운 덩어리(놀이터 장난감은 제자리에서 다시 만드는 쪽이라 먼저 지운다)


def parts(d, fill):
    """(띠, 한 줄 글) — 한국어판이 아니거나 꺼져 있으면 둘 다 빈칸."""
    if not (ON and d["_lang.locale"].startswith("ko")):
        return "", ""
    part = (PARTS / "friend-banner.html").read_text(encoding="utf-8").strip()
    part = part.replace("{{FACE}}", face()).replace("{{YT}}", YOUTUBE).replace("{{REL}}", REL)
    return fill(part, d, set()), f'<a href="{YOUTUBE}" target="_blank" rel="{REL}">{d["friend.foot"]} <span class="foot-ad">{d["friend.ad"]}</span></a>'


def render(s, d, fill):
    """s 안의 자리표시를 바꿔 끼운다. fill = build.fill 과 같은 열쇠 채우기."""
    banner, line = parts(d, fill)
    foot = f'<p class="foot-bottom foot-friend">{line}</p>' if line else ""
    return s.replace("<!--#friend-banner-->", banner).replace("<!--#friend-foot-->", foot)


def place(spots, skip, d, fill):
    """다 만든 한국어 쪽에 build.py 의 FRIEND_SPOTS 대로 띠(banner)나 한 줄(line)을 끼운다. 다시 돌려도 같은 결과.
    끼울 자리 글자가 쪽에 없거나 띠가 이미 있으면 멈춘다(개편 때 조용히 빠지지 않게). 돌려주는 값: {꼴: 끼운 쪽 수}."""
    banner, line = parts(d, fill)
    put = {"banner": f'<aside class="fb-spot" aria-label="{d["friend.ad"]}">\n{banner}\n</aside>\n', "line": f'<p class="fb-spot foot-friend">{line}</p>\n'}
    todo = {}
    for pat, kind, before in spots if banner else []:
        for f in ROOT.glob(pat):
            if f.relative_to(ROOT).as_posix() not in skip:
                todo.setdefault(f, (kind, before))
    count = dict.fromkeys(put, 0)
    for f in sorted(set(todo) | set(ROOT.glob("play/*/index.html"))):
        src = f.read_text(encoding="utf-8"); s = OLD.sub("", src)
        if f in todo:
            kind, before = todo[f]
            if s.count(before) != 1 or (kind == "banner" and 'class="fb"' in s):
                sys.exit(f"이일 팀장 광고 자리 오류: {f.relative_to(ROOT)} 에 「{before}」가 {s.count(before)}번 있거나 띠가 이미 있어요 (build.py 의 FRIEND_SPOTS)")
            s = s.replace(before, put[kind] + before); count[kind] += 1
        if s != src:
            f.write_text(s, encoding="utf-8")
    return count
