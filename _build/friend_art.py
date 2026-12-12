"""이일 팀장 띠 배너 그림(삼각별 둘·은색 차·얼굴 빈 자리)을 SVG 로 만든다.  사용: python3 _build/friend_art.py
결과: img/friend/ 안 star-pixel.svg, star-real.svg, car.svg, face.svg.  진짜 얼굴 그림이 오면 FACE 설정(_build/friend_banner.py)만 바꾼다."""
import pathlib

PAL = {"H": "#131A35", "S": "#F8F0DA", "E": "#131A35", "N": "#22305C", "M": "#354779", "W": "#FFFFFF",
       "T": "#E6BD55", "B": "#131A35", "N2": "#22305C", "C": "#CDD5DC", "D": "#8C98A8", "V": "#A9D0DE", "L": "#E6BD55", "K": "#131A35", "R": "#E290A6"}
CAR = [  # 36칸 너비 세단(옆모습)
    "..........DDDDDDDDDDDD..............",
    "........DDCCCCCCCCCCCCDD............",
    ".......DCCVVVVVCVVVVVVVCCD..........",
    "......DCCVVVVVVCVVVVVVVVCCD.........",
    ".....DCCCVVVVVVCVVVVVVVVCCCD........",
    "..DDDDCCCCCCCCCCCCCCCCCCCCCCDDDDDD..",
    ".DCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCD.",
    ".DCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCLL",
    ".DCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCL",
    ".DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD.",
    "...KKKK................KKKK.........",
    "..KKCCKK..............KKCCKK........",
    "..KKCCKK..............KKCCKK........",
    "...KKKK................KKKK.........",
]

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "img/friend"

def rects(rows):
    out = []
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            c = row[x]
            if c == ".": x += 1; continue
            e = x
            while e < len(row) and row[e] == c: e += 1
            out.append(f'<rect x="{x}" y="{y}" width="{e - x}" height="1" fill="{PAL[c]}"/>')
            x = e
    return "".join(out)

def svg(w, h, body, label, px=True):
    crisp = ' shape-rendering="crispEdges"' if px else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"{crisp} role="img" aria-label="{label}">{body}</svg>'

def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2) ** 0.5

def star_pixel(n=32):  # 몽글비 도트 그림체 삼각별: 남색 둘레 + 은색 바닥 + 가운데에서 위·왼쪽 아래·오른쪽 아래로만 뻗는 세 갈래(아래로 곧은 줄 없음)
    import math
    c = (n - 1) / 2; R = n / 2 - 1.2
    tips = [(c + (R - 0.6) * math.cos(math.radians(a)), c + (R - 0.6) * math.sin(math.radians(a))) for a in (-90, 30, 150)]
    rows = []
    for y in range(n):
        r = ""
        for x in range(n):
            d = ((x - c) ** 2 + (y - c) ** 2) ** 0.5
            arm = False
            for tx, ty in tips:
                dx, dy = tx - c, ty - c; L2 = dx * dx + dy * dy
                t = max(0, min(1, ((x - c) * dx + (y - c) * dy) / L2))
                w = 2.0 * (1 - t) + 0.55  # 가운데는 굵고 끝은 뾰족
                if ((x - c - t * dx) ** 2 + (y - c - t * dy) ** 2) ** 0.5 <= w: arm = True
            r += "N" if (R - 1.5 <= d <= R or (arm and d < R)) else ("C" if d < R else ".")
        rows.append(r)
    return svg(n, n, rects(rows), "별 모양 도트 그림")

def star_real():  # 비교용: 진짜 삼각별 모양(둘레 + 가운데서 뻗는 세 갈래 쐐기)
    import math
    ink, arms = "#22305C", []
    for a in (-90, 30, 150):
        t = math.radians(a); p = math.radians(a + 90)
        tip = (50 + 44 * math.cos(t), 50 + 44 * math.sin(t))
        b1 = (50 + 3.2 * math.cos(p), 50 + 3.2 * math.sin(p)); b2 = (50 - 3.2 * math.cos(p), 50 - 3.2 * math.sin(p))
        arms.append(f'<polygon points="{b1[0]:.1f},{b1[1]:.1f} {tip[0]:.1f},{tip[1]:.1f} {b2[0]:.1f},{b2[1]:.1f}" fill="{ink}"/>')
    return svg(100, 100, f'<circle cx="50" cy="50" r="46" fill="#CDD5DC" stroke="{ink}" stroke-width="5"/>' + "".join(arms), "별 모양 그림", px=False)

FACE = [  # 빈 자리 얼굴: 진짜 그림이 오면 바뀐다
    "......HHHHHHHH......",
    "....HHHHHHHHHHHH....",
    "...HHHHHHHHHHHHHH...",
    "..HHSSSSSSSSSSSSHH..",
    "..HSSSSSSSSSSSSSSH..",
    "..HSSSSSSSSSSSSSSH..",
    "..SSSEESSSSEESSSSS..",
    "..SSSEESSSSEESSSSS..",
    "..SSRRSSSSSSSRRSSS..",
    "..SSRRSSSSSSSRRSSS..",
    "...SSSSSSSSSSSSSS...",
    "...SSSSKSSSSKSSSS...",
    "....SSSSKKKKSSSS....",
    ".....SSSSSSSSSS.....",
    ".....NNNNNNNNNN.....",
    "....NNNNWWWWNNNN....",
    "...NNNNNNWTNNNNNN...",
]
if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    car = rects(CAR); face = rects(FACE)
    (OUT / "car.svg").write_text(svg(len(CAR[0]), len(CAR), car, "은색 차"), encoding="utf-8")
    (OUT / "face.svg").write_text(svg(len(FACE[0]), len(FACE), face, "얼굴 그림 빈 자리"), encoding="utf-8")
    (OUT / "star-pixel.svg").write_text(star_pixel(), encoding="utf-8")
    (OUT / "star-real.svg").write_text(star_real(), encoding="utf-8")
    print("그림 4장 만듦:", OUT)
