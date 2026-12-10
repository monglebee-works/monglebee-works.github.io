"""손글씨 연습지 PDF 만들기.  사용: python3 _build/practice_pdf.py   → hankan/pdf/*.pdf
설치 없이 되도록 PDF 를 직접 쓴다(선·글자 윤곽만 그림, 글꼴 파일은 PDF 안에 안 넣음).
글자는 Gowun Dodum(OFL)의 윤곽을 길로 바꿔 그린다. 글꼴은 _build/.font-cache/ 에 없으면 받아 둔다.
fontTools 필요. 연습지를 더하려면 SHEETS 에 한 줄 + 그리는 함수 하나."""
import pathlib, urllib.request, zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "hankan" / "pdf"
FONT = ROOT / "_build" / ".font-cache" / "GowunDodum-Regular.ttf"
FONT_URL = "https://github.com/google/fonts/raw/main/ofl/gowundodum/GowunDodum-Regular.ttf"

# ---- 설정 한곳 ----
MM = 72 / 25.4
W, H = 210 * MM, 297 * MM
MARGIN = 10 * MM                      # 좌우·위 여백
FOOT_H = 12 * MM                      # 아래 띠 높이
LINE = (0.62, 0.62, 0.62)             # 인쇄해도 연한 선
GUIDE = (0.80, 0.80, 0.80)            # 십자·보조선
BAND = (0.95, 0.95, 0.95)             # 아래 띠 바탕
INK = (0.35, 0.35, 0.35)
FOOT_TEXT = "한칸 문방구 · 몽글비제작소 · monglebee-works.github.io/hankan"
TIP_TEXT = "아이패드에서는 한칸 문방구 앱으로 쓰면 더 좋아요"
PAGES = 2                             # 파일마다 쪽 수


class Page:
    def __init__(self):
        self.ops = []

    def color(self, rgb, stroke=True):
        self.ops.append("%.3f %.3f %.3f %s" % (*rgb, "RG" if stroke else "rg"))

    def width(self, w, dash=None):
        self.ops.append("%.2f w" % w)
        self.ops.append("[%s] 0 d" % (" ".join("%.2f" % x for x in dash) if dash else ""))

    def line(self, x1, y1, x2, y2):
        self.ops.append("%.2f %.2f m %.2f %.2f l S" % (x1, y1, x2, y2))

    def rect(self, x, y, w, h, fill=False):
        self.ops.append("%.2f %.2f %.2f %.2f re %s" % (x, y, w, h, "f" if fill else "S"))

    def text(self, s, x, y, size, rgb, anchor="l"):
        """윤곽 글자. anchor: l 왼쪽 맞춤 / c 가운데."""
        from fontTools.pens.basePen import BasePen
        from fontTools.ttLib import TTFont
        f = _font()
        gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
        k, adv = size / upm, f["hmtx"]
        total = sum(adv[cmap[ord(c)]][0] for c in s) * k
        x -= total / 2 if anchor == "c" else 0
        ops = self.ops

        class P(BasePen):
            def __init__(p, gset, ox):
                super().__init__(gset); p.ox = ox
            def pt(p, q): return "%.2f %.2f" % (p.ox + q[0] * k, y + q[1] * k)
            def _moveTo(p, q): ops.append(p.pt(q) + " m")
            def _lineTo(p, q): ops.append(p.pt(q) + " l")
            def _curveToOne(p, a, b, c): ops.append(" ".join(p.pt(q) for q in (a, b, c)) + " c")
            def _closePath(p): ops.append("h")

        self.color(rgb, stroke=False)
        for c in s:
            g = cmap[ord(c)]
            if c != " ":
                gs[g].draw(P(gs, x))
                ops.append("f")
            x += adv[g][0] * k

    def footer(self):
        self.color(BAND, stroke=False)
        self.rect(0, 0, W, FOOT_H, fill=True)
        self.text(FOOT_TEXT, W / 2, FOOT_H / 2 - 3.2, 9, INK, "c")

    def tip(self):
        self.text(TIP_TEXT, MARGIN, H - MARGIN - 3, 9, INK)


_F = []
def _font():
    if not _F:
        from fontTools.ttLib import TTFont
        if not FONT.exists():
            FONT.parent.mkdir(parents=True, exist_ok=True)
            FONT.write_bytes(urllib.request.urlopen(FONT_URL, timeout=60).read())
        _F.append(TTFont(FONT))
    return _F[0]


def write_pdf(path, pages, title):
    objs = [b"<< /Type /Catalog /Pages 2 0 R >>", None]
    kids = []
    for i, p in enumerate(pages):
        body = zlib.compress("\n".join(p.ops).encode())
        pid, cid = 3 + 2 * i, 4 + 2 * i
        kids.append("%d 0 R" % pid)
        objs.append(("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2f %.2f] /Contents %d 0 R /Resources << >> >>" % (W, H, cid)).encode())
        objs.append(("<< /Length %d /Filter /FlateDecode >>\nstream\n" % len(body)).encode() + body + b"\nendstream")
    objs[1] = ("<< /Type /Pages /Kids [%s] /Count %d >>" % (" ".join(kids), len(pages))).encode()
    info = len(objs) + 1
    objs.append(("<< /Title (%s) /Creator (Monglebee Works) >>" % title.encode("ascii", "ignore").decode()).encode())
    out, offs = bytearray(b"%PDF-1.4\n"), []
    for n, o in enumerate(objs, 1):
        offs.append(len(out)); out += b"%d 0 obj\n" % n + o + b"\nendobj\n"
    x = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1)
    for o in offs:
        out += b"%010d 00000 n \n" % o
    out += b"trailer\n<< /Size %d /Root 1 0 R /Info %d 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objs) + 1, info, x)
    path.write_bytes(bytes(out))


# ---- 연습지 그림 ----
TOP = H - MARGIN - 8 * MM            # 첫 쪽 안내 줄 아래부터 격자 시작
BOTTOM = FOOT_H + 6 * MM


def cells(cell_mm, dash_guide=True):
    """정사각 칸. 칸 크기에 맞게 가능한 만큼 채우고 가운데 맞춤. 십자 점선 안내선."""
    def draw(pg):
        c = cell_mm * MM
        cols, rows = int((W - 2 * MARGIN) // c), int((TOP - BOTTOM) // c)
        x0, y0 = (W - cols * c) / 2, TOP
        pg.width(0.5); pg.color(LINE)
        for i in range(cols + 1): pg.line(x0 + i * c, y0, x0 + i * c, y0 - rows * c)
        for j in range(rows + 1): pg.line(x0, y0 - j * c, x0 + cols * c, y0 - j * c)
        if dash_guide:
            pg.width(0.3, (2, 2)); pg.color(GUIDE)
            for i in range(cols):
                pg.line(x0 + (i + .5) * c, y0, x0 + (i + .5) * c, y0 - rows * c)
            for j in range(rows):
                pg.line(x0, y0 - (j + .5) * c, x0 + cols * c, y0 - (j + .5) * c)
    return draw


def grid(draw):
    c = 5 * MM
    cols, rows = int((W - 2 * MARGIN) // c), int((TOP - BOTTOM) // c)
    x0, y0 = (W - cols * c) / 2, TOP
    for strong in (False, True):
        pg_w, col = (0.5, LINE) if strong else (0.25, GUIDE)
        draw.width(pg_w); draw.color(col)
        for i in range(cols + 1):
            if (i % 5 == 0) == strong: draw.line(x0 + i * c, y0, x0 + i * c, y0 - rows * c)
        for j in range(rows + 1):
            if (j % 5 == 0) == strong: draw.line(x0, y0 - j * c, x0 + cols * c, y0 - j * c)


def manuscript(pg):
    """원고지 400자: 20×20칸. 위에 제목·이름 줄."""
    n, c = 20, 9 * MM
    x0, y0 = (W - n * c) / 2, TOP - 12 * MM
    pg.width(0.5); pg.color(LINE)
    pg.line(x0, TOP - 7 * MM, x0 + 9 * c, TOP - 7 * MM); pg.line(x0 + 11 * c, TOP - 7 * MM, x0 + n * c, TOP - 7 * MM)
    pg.text("제목", x0, TOP - 6 * MM, 8, INK); pg.text("이름", x0 + 11 * c, TOP - 6 * MM, 8, INK)
    for i in range(n + 1): pg.line(x0 + i * c, y0, x0 + i * c, y0 - n * c)
    for j in range(n + 1): pg.line(x0, y0 - j * c, x0 + n * c, y0 - j * c)


def ruled(pg):
    """필사용 줄: 9mm 간격 줄 + 가운데 점선. 위에 날짜·이름 줄."""
    gap = 9 * MM
    pg.width(0.5); pg.color(LINE)
    pg.text("날짜", MARGIN, TOP - 6 * MM, 8, INK); pg.text("이름", W / 2 + 10 * MM, TOP - 6 * MM, 8, INK)
    pg.line(MARGIN + 11 * MM, TOP - 7 * MM, W / 2 - 5 * MM, TOP - 7 * MM); pg.line(W / 2 + 21 * MM, TOP - 7 * MM, W - MARGIN, TOP - 7 * MM)
    y = TOP - 16 * MM
    while y > BOTTOM:
        pg.width(0.5); pg.color(LINE); pg.line(MARGIN, y, W - MARGIN, y)
        pg.width(0.3, (2, 2)); pg.color(GUIDE); pg.line(MARGIN, y + gap / 2, W - MARGIN, y + gap / 2)
        y -= gap


# 파일 이름, 쪽 제목(영문 메타), 그리는 함수
SHEETS = [
    ("hankan-kan-large.pdf", "Hankan large square", cells(20)),
    ("hankan-kan-medium.pdf", "Hankan medium square", cells(13)),
    ("hankan-grid.pdf", "Hankan graph paper", grid),
    ("hankan-manuscript-400.pdf", "Hankan manuscript paper", manuscript),
    ("hankan-ruled.pdf", "Hankan ruled lines", ruled),
]


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, title, draw in SHEETS:
        pages = []
        for n in range(PAGES):
            pg = Page()
            draw(pg)
            pg.footer()
            if n == 0:
                pg.tip()
            pages.append(pg)
        write_pdf(OUT / name, pages, title)
        print(name, (OUT / name).stat().st_size, "bytes")


if __name__ == "__main__":
    build()
