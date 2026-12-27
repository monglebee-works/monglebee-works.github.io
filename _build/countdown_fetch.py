"""12/31 서울 카운트다운 길잡이: 서울 실시간 도시데이터(장소별 인구)를 받아 play/countdown/data.json 으로 저장한다.
사용: python3 _build/countdown_fetch.py        (맥에서 손으로 돌린다. 키는 키체인 seoul-opendata-key 에서 읽는다)
      python3 _build/countdown_fetch.py --test (인터넷 없이 추천 규칙만 확인)
키는 화면·로그·파일에 남기지 않는다. 저장하는 JSON 에는 키가 없고, 저장 전에 한 번 더 확인한다.
출처: 서울특별시 「서울시 실시간 도시데이터」, 공공누리 제1유형(출처표시) — data.go.kr/catalog/15146211
"""
import datetime, json, os, pathlib, subprocess, sys, time, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "play/countdown/data.json"
API = "http://openapi.seoul.go.kr:8088/{key}/json/citydata_ppltn/1/5/{area}"
EN = {"보신각": "Bosingak Pavilion", "인사동": "Insadong", "익선동": "Ikseon-dong", "광화문광장": "Gwanghwamun Square",
      "광화문·덕수궁": "Gwanghwamun & Deoksugung", "서촌": "Seochon", "북촌한옥마을": "Bukchon Hanok Village",
      "명동 관광특구": "Myeong-dong", "남산공원": "Namsan Park", "DDP(동대문디자인플라자)": "DDP",
      "홍대 관광특구": "Hongdae", "연남동": "Yeonnam-dong", "합정역": "Hapjeong Stn.", "망원한강공원": "Mangwon Hangang Park",
      "성수카페거리": "Seongsu Cafe Street", "서울숲공원": "Seoul Forest", "뚝섬한강공원": "Ttukseom Hangang Park",
      "잠실 관광특구": "Jamsil", "잠실한강공원": "Jamsil Hangang Park"}
# 연말에 사람이 몰리는 곳과 옆 장소(서울시 도시데이터에 있는 장소 이름만, 지도에서 본 가까운 순; 도보 시간 근거는 없음)
VENUES = [("보신각", ["인사동", "익선동"]),
          ("광화문광장", ["광화문·덕수궁", "서촌", "북촌한옥마을"]),
          ("명동 관광특구", ["남산공원", "DDP(동대문디자인플라자)"]),
          ("홍대 관광특구", ["연남동", "합정역", "망원한강공원"]),
          ("성수카페거리", ["서울숲공원", "뚝섬한강공원"]),
          ("잠실 관광특구", ["잠실한강공원"])]


def next_two(fcst, now):
    """자료 시각보다 늦은 예측 가운데 이른 두 개. 시각 글자("2026-12-13 11:00")는 그대로 견줄 수 있다."""
    return sorted((f for f in fcst if f["FCST_TIME"] > now), key=lambda f: f["FCST_TIME"])[:2]


def fetch(key, area):
    with urllib.request.urlopen(API.format(key=key, area=urllib.parse.quote(area)), timeout=20) as r:
        d = json.load(r)
    rows = d.get("SeoulRtd.citydata_ppltn")
    if not rows:
        return None  # 서울시 쪽 오류(ERROR-500 등): 이 장소는 빈칸
    x = rows[0]
    now = x["PPLTN_TIME"]  # "2026-12-13 10:00"
    # 예측은 정각마다 온다. 자료 시각(예 10:10) 뒤의 첫 두 정각을 1·2번 칸으로(「11시」「12시」).
    fc = [{"h": i + 1, "t": f["FCST_TIME"][11:], "lvl": f["FCST_CONGEST_LVL"],
           "min": int(f["FCST_PPLTN_MIN"]), "max": int(f["FCST_PPLTN_MAX"])}
          for i, f in enumerate(next_two(x.get("FCST_PPLTN") or [], now))]
    return {"ko": area, "en": EN.get(area, area), "lvl": x["AREA_CONGEST_LVL"], "min": int(x["AREA_PPLTN_MIN"]),
            "max": int(x["AREA_PPLTN_MAX"]), "time": now, "fc": fc}


def pick_alt(venue, near):
    """본 장소가 「붐빔」일 때만: 옆 장소 목록(가까운 순으로 적어 둠) 가운데 첫 「여유」 장소. 걸어서 몇 분은 근거 자료가 없어 넣지 않는다."""
    if not venue or venue["lvl"] != "붐빔":
        return None
    return next((n for n in near if n and n["lvl"] == "여유"), None)


def self_test():
    far, near_ok, mid = {"ko": "far", "lvl": "여유"}, {"ko": "near", "lvl": "여유"}, {"ko": "mid", "lvl": "보통"}
    assert pick_alt({"lvl": "붐빔"}, [mid, near_ok, far])["ko"] == "near"  # 보통은 건너뛰고 가까운 여유
    assert pick_alt({"lvl": "약간 붐빔"}, [near_ok]) is None  # 붐빔 아래면 추천 없음
    assert pick_alt({"lvl": "붐빔"}, [None, mid]) is None and pick_alt(None, [near_ok]) is None
    fc = [{"FCST_TIME": t} for t in ("2026-12-13 12:00", "2026-12-13 10:00", "2026-12-13 11:00", "2026-12-13 13:00")]
    assert [f["FCST_TIME"][11:] for f in next_two(fc, "2026-12-13 10:10")] == ["11:00", "12:00"]
    assert [f["FCST_TIME"][11:] for f in next_two(fc, "2026-12-13 11:00")] == ["12:00", "13:00"]
    print("추천·예측 규칙 확인 끝")


def main():
    key = subprocess.run(["security", "find-generic-password", "-s", "seoul-opendata-key", "-w"],
                         capture_output=True, text=True).stdout.strip()
    if not key:
        sys.exit("키체인에 seoul-opendata-key 가 없어요")
    out, cache = [], {}

    # 서울시 응답은 가끔 한 곳만 깨져 온다. run.sh 가 한 번을 19건(NEAR=0 이면 6건)으로 세므로 다시 받기도 그 안에서만(NEAR=0 은 두 번 더: 하루 762+24건, 한도 800)
    left = 8 if os.environ.get("NEAR") == "0" else 19

    def get(area):
        nonlocal left
        if not cache.get(area) and left > 0:
            left -= 1
            try:
                cache[area] = fetch(key, area)
            except Exception as e:  # 오류 글에 주소(키 포함)가 섞일 수 있어 종류만 남긴다
                print(f"  {area}: 받기 실패 ({type(e).__name__})")
        return cache.get(area)

    for wait in (0, 3, 3):   # 여섯 곳을 먼저 한 바퀴, 빈 곳만 두 번까지 다시
        if not all(cache.get(name) for name, _ in VENUES):
            time.sleep(wait)
            for name, _ in VENUES: get(name)
    for name, near in VENUES:
        v = cache.get(name)
        # 옆 장소는 본 장소가 「붐빔」일 때만, 가까운 순으로 첫 「여유」가 나올 때까지만 부른다(서울시 요청 줄이기). NEAR=0 이면 부르지 않는다
        alt = pick_alt(v, (get(n) for n in near)) if os.environ.get("NEAR") != "0" else None
        out.append({"id": name, "ko": name, "en": EN[name], "now": v,
                    "alt": alt and {k: alt[k] for k in ("ko", "en", "lvl")}})
        print(f"  {name}: {v and v['lvl']} → 옆 {alt and alt['ko']}")
    if not any(v["now"] for v in out):   # 여섯 곳이 모두 비면 저장하지 않고 실패로 끝낸다(앞서 받은 값이 남고, run.sh 가 다시 시도·알림)
        sys.exit("여섯 장소가 모두 비어 저장하지 않았어요")
    data = {"fetched": datetime.datetime.now().astimezone().isoformat(timespec="minutes"), "venues": out}
    text = json.dumps(data, ensure_ascii=False, indent=1)
    assert key not in text  # 키가 파일로 새지 않게
    OUT.write_text(text + "\n", encoding="utf-8")
    print(f"저장: {OUT.relative_to(ROOT)} ({data['fetched']})")


if __name__ == "__main__":
    self_test() if "--test" in sys.argv else main()
