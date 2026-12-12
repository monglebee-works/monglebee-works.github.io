"""이일 팀장 깜짝 소개 얇은 띠 배너(시안 a로 확정, 2026-12-13). 홈에는 <!--#friend-banner--> 한 줄, 바닥글에는 <!--#friend-foot--> 한 줄만 있다.
build.py 가 한국어판에서만 _parts/friend-banner.html(+ assets/friend-banner.css)로 바꿔 끼우고, 영어판은 빈칸으로 둔다.
고칠 곳(한곳씩):
  - 띠 문구: _lang/ko.txt 의 friend.line (사장님 확정 문구), 채널 이름: friend.head (큰 화면에만 보임)
  - 얼굴 그림: FACE  (몽몽이 팀 그림이 오면 경로만 바꾼다. 위에서부터 처음 있는 파일을 쓴다)
  - 홈에서 떼려면: _src/index.html 의 <!--#friend-banner--> 줄만 지우거나 옮긴다.
"""
import pathlib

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


def render(s, d, fill):
    """s 안의 자리표시를 바꿔 끼운다. fill = build.fill 과 같은 열쇠 채우기."""
    ko = d["_lang.locale"].startswith("ko")
    banner, foot = "", ""
    if ko:
        part = (PARTS / "friend-banner.html").read_text(encoding="utf-8").strip()
        part = part.replace("{{FACE}}", face()).replace("{{YT}}", YOUTUBE).replace("{{REL}}", REL)
        banner = fill(part, d, set())
        foot = (f'<p class="foot-bottom foot-friend"><a href="{YOUTUBE}" target="_blank" rel="{REL}">{d["friend.foot"]} <span class="foot-ad">{d["friend.ad"]}</span></a></p>')
    s = s.replace("<!--#friend-banner-->", banner).replace("<!--#friend-foot-->", foot)
    return s
