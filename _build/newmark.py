"""「새로 나옴」(영어 New) 표시 공통 조각. 놀이터(playground.py)가 쓰고, /test/ 목록도 같은 것을 가져다 쓴다.
- 기준은 이 파일 한 곳: NEW_DAYS 일 안이고 최신 MAX_NEW 개 안이면 표시(newest 로 거른다). 쪽에 박힌 표시는 data-released 를 보고 JS 가 기한 지나면 지운다(JS 한 줄: JS).
- 사용: badge("2026-12-10", d["apps.032"], today) → <span class="tag honey new" ...>  (기한 밖이면 빈 글)
"""
import datetime

NEW_DAYS = 3  # 공개일부터 이 날수 안일 때만 「새로 나옴」
MAX_NEW = 6  # 한 목록에서 많아도 최신 이 개수까지만 붙인다(한꺼번에 다 붙으면 뜻이 없다)
JS = f"document.querySelectorAll('.tag.new[data-released]').forEach(function(t){{if((Date.now()-new Date(t.dataset.released))/864e5>={NEW_DAYS})t.remove()}});"


def is_new(released, today):
    return bool(released) and 0 <= (today - datetime.date.fromisoformat(released)).days < NEW_DAYS


def badge(released, label, today):
    return f'<span class="tag honey new" data-released="{released}">{label}</span>' if is_new(released, today) else ""


def newest(dates, today):
    """공개일 목록(최신순으로 정렬된 것)에서 「새로 나옴」을 붙일 칸의 번호 집합."""
    return {i for i, r in enumerate(dates) if is_new(r, today)} & set(range(MAX_NEW))
