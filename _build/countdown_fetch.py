"""12/31 서울 카운트다운 길잡이: 서울 실시간 도시데이터(장소별 인구)를 받아 play/countdown/data.json 으로 저장한다.
사용: python3 _build/countdown_fetch.py        (맥에서 손으로 돌린다. 키는 키체인 seoul-opendata-key 에서 읽는다)
      python3 _build/countdown_fetch.py --test (인터넷 없이 추천 규칙만 확인)
키는 화면·로그·파일에 남기지 않는다. 저장하는 JSON 에는 키가 없고, 저장 전에 한 번 더 확인한다.
출처: 서울특별시 「서울시 실시간 도시데이터」, 공공누리 제1유형(출처표시) — data.go.kr/catalog/15146211
"""
import datetime, json, pathlib, subprocess, sys, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "play/countdown/data.json"
API = "http://openapi.seoul.go.kr:8088/{key}/json/citydata_ppltn/1/5/{area}"
RANK = {"여유": 1, "보통": 2, "약간 붐빔": 3, "붐빔": 4}
EN = {"보신각": "Bosingak Bell", "인사동": "Insadong", "익선동": "Ikseon-dong", "광화문광장": "Gwanghwamun Square",
      "광화문·덕수궁": "Gwanghwamun & Deoksugung", "서촌": "Seochon", "북촌한옥마을": "Bukchon Hanok Village",
      "명동 관광특구": "Myeong-dong", "남산공원": "Namsan Park", "DDP(동대문디자인플라자)": "DDP",
      "홍대 관광특구": "Hongdae", "연남동": "Yeonnam-dong", "합정역": "Hapjeong Stn.", "망원한강공원": "Mangwon Hangang Park",
      "성수카페거리": "Seongsu Cafe Street", "서울숲공원": "Seoul Forest", "뚝섬한강공원": "Ttukseom Hangang Park",
      "잠실 관광특구": "Jamsil", "잠실한강공원": "Jamsil Hangang Park"}
# 연말에 사람이 몰리는 곳과 걸어서 옮길 만한 옆 장소(서울시 도시데이터에 있는 장소 이름만)
VENUES = [("보신각", ["인사동", "익선동"]),
          ("광화문광장", ["광화문·덕수궁", "서촌", "북촌한옥마을"]),
          ("명동 관광특구", ["남산공원", "DDP(동대문디자인플라자)"]),
          ("홍대 관광특구", ["연남동", "합정역", "망원한강공원"]),
          ("성수카페거리", ["서울숲공원", "뚝섬한강공원"]),
          ("잠실 관광특구", ["잠실한강공원"])]


def fetch(key, area):
    with urllib.request.urlopen(API.format(key=key, area=urllib.parse.quote(area)), timeout=20) as r:
        d = json.load(r)
    rows = d.get("SeoulRtd.citydata_ppltn")
    if not rows:
        return None  # 서울시 쪽 오류(ERROR-500 등): 이 장소는 빈칸
    x = rows[0]
    now = x["PPLTN_TIME"]  # "2026-12-13 10:00"
    t0 = datetime.datetime.strptime(now, "%Y-%m-%d %H:%M")
    want = {(t0 + datetime.timedelta(hours=h)).strftime("%Y-%m-%d %H:%M"): h for h in (1, 2)}
    fc = sorted(({"h": want[f["FCST_TIME"]], "t": f["FCST_TIME"][11:], "lvl": f["FCST_CONGEST_LVL"],
                  "min": int(f["FCST_PPLTN_MIN"]), "max": int(f["FCST_PPLTN_MAX"])}
                 for f in x.get("FCST_PPLTN") or [] if f["FCST_TIME"] in want), key=lambda f: f["h"])
    return {"ko": area, "en": EN.get(area, area), "lvl": x["AREA_CONGEST_LVL"], "min": int(x["AREA_PPLTN_MIN"]),
            "max": int(x["AREA_PPLTN_MAX"]), "time": now, "fc": fc}


def pick_alt(venue, near):
    """옆 장소 중 가장 덜 붐비는 곳(같으면 사람 적은 곳). 본 장소보다 덜 붐비지 않으면(단계·사람 수) 추천하지 않는다."""
    near = [n for n in near if n and n["lvl"] in RANK]
    if not venue or not near:
        return None
    best = min(near, key=lambda n: (RANK[n["lvl"]], n["max"]))
    return best if (RANK[best["lvl"]], best["max"]) < (RANK.get(venue["lvl"], 4), venue["max"]) else None


def self_test():
    v = {"lvl": "붐빔", "max": 9}
    a, b = {"ko": "a", "lvl": "보통", "max": 5}, {"ko": "b", "lvl": "보통", "max": 3}
    assert pick_alt(v, [a, b])["ko"] == "b"
    assert pick_alt({"lvl": "여유", "max": 1}, [a]) is None
    assert pick_alt({"lvl": "보통", "max": 4}, [a]) is None and pick_alt({"lvl": "보통", "max": 6}, [a])["ko"] == "a"
    assert pick_alt(v, [None]) is None and pick_alt(None, [a]) is None
    print("추천 규칙 확인 끝")


def main():
    key = subprocess.run(["security", "find-generic-password", "-s", "seoul-opendata-key", "-w"],
                         capture_output=True, text=True).stdout.strip()
    if not key:
        sys.exit("키체인에 seoul-opendata-key 가 없어요")
    out, cache = [], {}

    def get(area):
        if area not in cache:
            try:
                cache[area] = fetch(key, area)
            except Exception as e:  # 오류 글에 주소(키 포함)가 섞일 수 있어 종류만 남긴다
                print(f"  {area}: 받기 실패 ({type(e).__name__})")
                cache[area] = None
        return cache[area]

    for name, near in VENUES:
        v = get(name)
        alt = pick_alt(v, [get(n) for n in near])
        out.append({"id": name, "ko": name, "en": EN[name], "now": v,
                    "alt": alt and {k: alt[k] for k in ("ko", "en", "lvl", "min", "max")}})
        print(f"  {name}: {v and v['lvl']} → 옆 {alt and alt['ko']}")
    data = {"fetched": datetime.datetime.now().astimezone().isoformat(timespec="minutes"), "venues": out}
    text = json.dumps(data, ensure_ascii=False, indent=1)
    assert key not in text  # 키가 파일로 새지 않게
    OUT.write_text(text + "\n", encoding="utf-8")
    print(f"저장: {OUT.relative_to(ROOT)} ({data['fetched']})")


if __name__ == "__main__":
    self_test() if "--test" in sys.argv else main()
