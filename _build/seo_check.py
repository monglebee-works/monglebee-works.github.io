"""검색 점검: 지어진 쪽(.html) 모두의 제목·설명·og·canonical·hreflang·구조화 데이터·noindex·사이트맵을 본다.  사용: python3 _build/seo_check.py [--list]
문제 수를 출력하고, 문제가 있으면 끝 코드 1. --list 는 쪽마다 제목·설명을 탭으로 찍는다(전후 표 만들 때)."""
import collections, html, json, pathlib, re, sys
from siteurl import MOVE, OLD_HOST, SITE

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = {"404.html", "googlec4a351fd4dddfdac.html", "naver0773375c2d786dfac104ff315a969f24.html"}


def pages():
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if rel.split("/")[0].startswith((".", "_", "node_modules")) or rel in SKIP or rel.startswith("en/404"):
            continue
        yield rel, p.read_text(encoding="utf-8", errors="replace")


def meta(s, attr, name):
    m = re.search(rf'<meta {attr}="{re.escape(name)}" content="([^"]*)"', s)
    return html.unescape(m.group(1)) if m else None


def url(rel):
    return SITE + "/" + re.sub(r"(^|/)index\.html$", r"\1", rel)


def old_host():
    """예전 주소가 남은 공개 파일. 저장소·내려받기 주소와 앱이 읽는 appcast 의 제 주소는 일부러 남긴다."""
    for p in sorted(ROOT.rglob("*")):
        rel = p.relative_to(ROOT).as_posix()
        if p.suffix not in (".html", ".js", ".json", ".xml", ".txt", ".css", ".svg") or any(x.startswith((".", "_")) for x in p.relative_to(ROOT).parts) or rel == "diskone/appcast.xml":
            continue
        if OLD_HOST in p.read_text(encoding="utf-8", errors="replace").replace("github.com/monglebee-works/" + OLD_HOST, "").replace(MOVE, ""):
            yield rel


def main():
    smap = set(re.findall(r"<loc>([^<]+)</loc>", (ROOT / "sitemap.xml").read_text(encoding="utf-8")))
    probs, rows = collections.defaultdict(list), []
    titles, descs = collections.defaultdict(list), collections.defaultdict(list)
    for rel, s in pages():
        if "http-equiv=\"refresh\"" in s:   # 옮긴 주소 안내 쪽
            continue
        t = re.search(r"<title>(.*?)</title>", s, re.S)
        t = html.unescape(t.group(1)).strip() if t else None
        d = meta(s, "name", "description")
        noidx = 'name="robots" content="noindex' in s
        rows.append((rel, t or "", d or ""))
        P = lambda k: probs[k].append(rel)
        if s.encode().find(b'charset="utf-8"') not in range(0, 1000): P("글자 종류 표시가 1024바이트 뒤")
        if not t: P("제목 없음")
        elif len(t) > 60: P("제목 60자 넘음")
        if not d: P("설명 없음")
        elif len(d) > 160: P("설명 160자 넘음")
        if not meta(s, "property", "og:title"): P("og:title 없음")
        if not meta(s, "property", "og:description"): P("og:description 없음")
        can = re.findall(r'<link rel="canonical" href="([^"]*)"', s)
        if len(can) != 1: P(f"canonical {len(can)}개")
        elif can[0] != url(rel) and not noidx: P("canonical 이 제 주소 아님")
        hl = set(re.findall(r'<link rel="alternate" hreflang="([^"]+)"', s))
        if not rel.startswith(("briefing/", "tech/", "lab/", "sigh/", "press/", "vi/")) and not {"ko", "en", "x-default"} <= hl: P("hreflang 짝 모자람")
        for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
            try: json.loads(j)
            except ValueError: P("JSON-LD 깨짐")
        if not noidx:
            if url(rel) not in smap: P("사이트맵에 없음")
            if t: titles[t].append(rel)
            if d: descs[d].append(rel)
        elif url(rel) in smap: P("noindex 인데 사이트맵에 있음")
    probs["예전 주소 남음"] = list(old_host())
    for t, rs in titles.items():
        if len(rs) > 1: probs["제목 중복"] += rs
    for d, rs in descs.items():
        if len(rs) > 1: probs["설명 중복"] += rs
    if "--list" in sys.argv:
        for r in rows: print("\t".join(r))
        return 0
    for k, v in sorted(probs.items()):
        if not v: continue
        print(f"{k}: {len(v)}쪽  예) {', '.join(v[:4])}")
    n = len({r for v in probs.values() for r in v})
    print(f"검사 {len(rows)}쪽, 문제 있는 쪽 {n}")
    return 1 if n else 0


if __name__ == "__main__":
    sys.exit(main())
