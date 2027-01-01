"""협력사 자리 시험: python3 _build/test_partners.py — 서명한 회사만 나오고, 없으면 자리째 없다."""
import datetime, partners
D = {k: k for k in ["pd.t", "pd.all", "pd.nation", "pd.shop", "pl.stop", "pt.h1", *("pd." + f for f in partners.FIELDS)]}
today = datetime.date(2027, 1, 5)
def co(slug, **k): return {"slug": slug, "name": slug, "field": "chip", "country": {"ko": "가", "en": "A"}, "logo": "/x.svg", "product": {"ko": "", "en": ""}, "url": "https://x.example", **k}
no = [co("none"), co("blank", signed=""), co("later", signed="2027-01-06")]
partners.HOME_STRIP = True
partners.ITEMS = no
assert partners.directory(D, "ko", today) == "" == partners.strip(D, today)
partners.ITEMS = no + [co("today", signed="2027-01-05"), co("past", signed="2026-12-31")]
for out in (partners.directory(D, "ko", today), partners.strip(D, today)):
    assert "p-today" in out and "p-past" in out and not any("p-" + p["slug"] in out for p in no), out
partners.HOME_STRIP = False
assert partners.strip(D, today) == ""
print("협력사 자리 시험 통과: 서명 없음, 빈 서명일, 내일 서명은 빠지고 오늘과 어제 서명만 나옴")
