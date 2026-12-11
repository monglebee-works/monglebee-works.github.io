"""후원 큐알(img/support-qr.svg)을 만든다. 사용: python3 _build/support_qr.py
밖의 큐알 사이트를 부르지 않고 opencv 로 만들어 정적 SVG 로 쓰고, 다시 읽어 주소가 같은지 확인한다. 주소는 URL 한 곳만 고친다."""
import pathlib, sys
import cv2, numpy as np

URL = "https://qr.kakaopay.com/Ej9CKMJr5"
OUT = pathlib.Path(__file__).resolve().parent.parent / "img" / "support-qr.svg"
QUIET = 4  # 둘레 빈 칸(모듈 수)

enc = cv2.QRCodeEncoder.create()
img = enc.encode(URL)
dark = img < 128
ys, xs = np.where(dark)
dark = dark[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
row = dark[0]                       # 맨 윗줄은 찾기 무늬라 첫 덩어리 = 7모듈
n = 0
while row[n]: n += 1
px = n // 7
grid = dark[::px, ::px] if px > 1 else dark
N = grid.shape[0]
assert grid.shape[0] == grid.shape[1] and N % 1 == 0
size = N + 2 * QUIET
path = "".join(f"M{x + QUIET} {y + QUIET}h1v1h-1z" for y in range(N) for x in range(N) if grid[y, x])
OUT.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" shape-rendering="crispEdges">'
               f'<rect width="{size}" height="{size}" fill="#fff"/><path d="{path}" fill="#000"/></svg>\n', encoding="utf-8")
# 확인: SVG 와 같은 모양을 크게 그려 다시 읽는다
big = np.full((size * 10, size * 10), 255, np.uint8)
for y in range(N):
    for x in range(N):
        if grid[y, x]: big[(y + QUIET) * 10:(y + QUIET + 1) * 10, (x + QUIET) * 10:(x + QUIET + 1) * 10] = 0
got, _, _ = cv2.QRCodeDetector().detectAndDecode(big)
print("모듈", N, "읽은 주소:", got)
sys.exit(0 if got == URL else 1)
