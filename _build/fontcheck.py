"""놀이터 기록 카드 글꼴 점검.  사용: python3 _build/fontcheck.py   (check.py 도 끝에서 부른다)
카드에 쓰는 글꼴 파일(구글 글꼴은 글자 묶음별 조각 파일 전부)의 글자표(cmap)를 모아,
장난감 7개 쪽과 play/toy-card.js 의 글 조각(따옴표 안 글: 칭찬·단어 목록, 카드 고정 글)의 모든 글자가 있는지 본다.
빠진 글자가 있으면 글꼴별로 적고 1 을 돌려준다. 글꼴 파일은 _build/.font-cache/ 에 받아 둔다.
fontTools·brotli 가 필요하다 (pip3 install --user fonttools brotli)."""
import io, pathlib, re, sys, urllib.request, hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = ROOT / "_build" / ".font-cache"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"  # woff2 조각을 받으려면 요즘 브라우저 이름이 필요
GOOGLE = "https://fonts.googleapis.com/css2?family=Hahmlet:wght@800&family=Gowun+Dodum&display=swap"  # 장난감 쪽 <link> 와 같은 주소
GALMURI = "https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/"
# 카드에서 글꼴마다 그리는 글: 큰 글씨(Hahmlet)·작은 글씨(Gowun Dodum)는 모든 글 조각, 도트 글씨(Galmuri11)는 머리 이름과 VS 만
PIXEL_TEXT = "몽글비 놀이터 Monglebee Playground VS 몽글비제작소 Monglebee Works &"


def get(url):
    f = CACHE / hashlib.sha1(url.encode()).hexdigest()
    if not f.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        f.write_bytes(urllib.request.urlopen(req, timeout=30).read())
    return f.read_bytes()


def cmap(data):
    from fontTools.ttLib import TTFont
    return set(TTFont(io.BytesIO(data)).getBestCmap())


def fonts():
    """글꼴 이름 → 모든 조각 글자표의 합"""
    out = {}
    css = get(GOOGLE).decode()
    for block in re.findall(r"@font-face\s*{(.*?)}", css, re.S):
        fam = re.search(r"font-family:\s*'([^']+)'", block)[1]
        url = re.search(r"url\((https://[^)]+)\)", block)[1]
        out.setdefault(fam, set()).update(cmap(get(url)))
    out["Galmuri11"] = cmap(get(GALMURI + "Galmuri11.woff2"))
    return out


def needed():
    """장난감 쪽 안쪽 스크립트와 toy-card.js 의 따옴표 안 글자 (한글·영문·숫자·문장부호)"""
    src = (ROOT / "play" / "toy-card.js").read_text(encoding="utf-8")
    src += (ROOT / "test" / "test-card.js").read_text(encoding="utf-8")   # 테스트·번역기 카드
    for p in sorted(ROOT.glob("play/*/index.html")) + sorted(ROOT.glob("test/*/index.html")):
        src += "".join(re.findall(r"<script>(.*?)</script>", p.read_text(encoding="utf-8"), re.S))
    for d in sorted(ROOT.glob("test/*/dict.js")):   # 번역기 사전 글자도 카드에 나온다
        src += d.read_text(encoding="utf-8")
    src = "\n".join(l for l in src.splitlines() if not l.lstrip().startswith("//"))  # 주석 줄은 카드에 안 나온다
    text = "".join("".join(m) for m in re.findall(r"'([^'\n]*)'|\"([^\"\n]*)\"|`([^`]*)`", src))
    text = re.sub(r"\$\{[^}]*\}", "", text)  # 글 틀 안 계산식은 글자가 아니다
    # 날짜 글자(Intl 이 만드는 년·월·일과 영어 달 이름)도 넣는다
    text += "0123456789년월일 ,January February March April May June July August September October November December"
    return {c for c in text if c.isprintable() and not c.isspace()}


def main():
    try:
        have = fonts()
    except Exception as e:  # 인터넷이 없으면 점검을 건너뛴다(실패로 치지 않음)
        print(f"글꼴 점검 건너뜀: 글꼴을 받지 못함 ({e})")
        return 0
    need = needed()
    pixel = {c for c in PIXEL_TEXT if not c.isspace()}
    bad = 0
    for fam, chars in (("Hahmlet", need), ("Gowun Dodum", need), ("Galmuri11", pixel)):
        miss = sorted(c for c in chars if ord(c) not in have.get(fam, set()))
        bad += len(miss)
        print(f"글꼴 {fam}: 점검 글자 {len(chars)}자, 빠진 글자 {len(miss)}자" + (f" → {''.join(miss)}" if miss else ""))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
