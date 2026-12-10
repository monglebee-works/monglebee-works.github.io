"""검수·캡처용 글씨 획 만들기: python3 _build/qa_strokes.py → _build/qa_strokes.json
글꼴(한국어 AppleGothic, 영어 Bradley Hand)의 글자 윤곽을 점으로 뽑아 카드 위 0~1 비율 좌표 획으로 만든다. qa_play_card.mjs 가 이 점을 포인터 이벤트로 따라 긋는다."""
import json, math, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

class Flat(BasePen):
    def __init__(s, gs): super().__init__(gs); s.out = []; s.cur = None; s.p = (0, 0)
    def _moveTo(s, p): s.cur = [p]; s.p = p
    def _lineTo(s, p): s.cur.append(p); s.p = p
    def _curveToOne(s, a, b, c):
        p0 = s.p
        for i in range(1, 9):
            t = i / 8; u = 1 - t
            s.cur.append((u**3*p0[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t**3*c[0], u**3*p0[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t**3*c[1]))
        s.p = c
    def _qCurveToOne(s, a, c):
        p0 = s.p
        for i in range(1, 7):
            t = i / 6; u = 1 - t
            s.cur.append((u*u*p0[0]+2*u*t*a[0]+t*t*c[0], u*u*p0[1]+2*u*t*a[1]+t*t*c[1]))
        s.p = c
    def _closePath(s):
        if s.cur: s.cur.append(s.cur[0]); s.out.append(s.cur); s.cur = None
    _endPath = _closePath

def heart(cx, cy, r):   # 글꼴에 ♥ 가 없을 때를 위한 하트 곡선 (한 획)
    pts = []
    for i in range(61):
        t = i / 60 * 2 * math.pi
        pts.append((cx + r * 16 * math.sin(t) ** 3 / 16, cy - r * (13 * math.cos(t) - 5 * math.cos(2*t) - 2 * math.cos(3*t) - math.cos(4*t)) / 16))
    return pts

def line(font, text, W=1080, H=1350, cy=0.35, size=0.105, maxw=0.72):
    f = TTFont(font[0], fontNumber=font[1]) if len(font) > 1 else TTFont(font[0]); gs = f.getGlyphSet(); cm = f.getBestCmap(); upm = f['head'].unitsPerEm
    x, strokes, adv = 0, [], []
    for ch in text:
        if ch == ' ': x += upm * .35; continue
        g = cm.get(ord(ch))
        if not g: adv.append(('?', ch, x)); x += upm * .8; continue
        pen = Flat(gs); gs[g].draw(pen)
        strokes += [[(px + x, py) for px, py in c] for c in pen.out]
        x += gs[g].width
    total = x
    s = min(size * H / upm, maxw * W / total)   # 글자 높이와 줄 너비 안에서 크기
    w = total * s
    res = [[((px * s + (W - w) / 2) / W, (cy * H - py * s) / H) for px, py in c] for c in strokes]
    return res, w / W

def build():
    R = pathlib.Path(__file__).resolve().parent
    ko = ('/System/Library/Fonts/AppleSDGothicNeo.ttc', 0)
    en = ('/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf',)
    out = {}
    for lang, f, l1, l2 in (('ko', ko, '메리 크리스마스', '고마워 '), ('en', en, 'Merry Christmas', 'Thank you')):
        a, _ = line(f, l1, cy=0.30, size=.11)
        b, w = line(f, l2, cy=0.50, size=.11)
        if lang == 'ko':   # 하트: 두 번째 줄 끝에 붙인다
            hx = (1 + w) / 2 + .02 - .05 + 0.0; hs = heart(0, 0, 1)
            b.append([(0.5 + w / 2 + 0.01 + px * 0.045, 0.478 + py * 0.045) for px, py in hs])
        out[lang] = a + b
    (R / 'qa_strokes.json').write_text(json.dumps(out), encoding='utf-8')
    print({k: (len(v), sum(map(len, v))) for k, v in out.items()})
build()
