// 몽글비 마을 구경판(B 호수 마을): 땅(풀·길·물·광장)은 켤 때 점 단위로 그리고, 집·나무·사람은 조각 한 장에서 꺼내 세운다.
// 집을 누르면 방 안 · 임원 오늘 결재·반려 건수와 지금 하는 일(정해진 말) · 문의(카카오톡 채널). 임원을 누르면 미리 써 둔 글로 대화(주민.js·대화.js). 서버·명령은 없음.
// 주소 값(캡처용): 때=밤 · 보기=한눈에 · 방=vp 등 · 이름표=0(가림) · 멈춤=1
'use strict';
const Q = new URLSearchParams(location.search), $ = (i) => document.getElementById(i);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const P = window.배치, SP = window.조각, V = window.VILLAGE, [MW, MH] = P.크기;
const EXEC = Object.fromEntries(V.execs.map((e) => [e.rid, e]));
const S = { night: Q.get('때') === '밤', over: Q.get('보기') === '한눈에', labels: Q.get('이름표') !== '0', cam: [...(innerWidth < 700 ? P.처음폰 || P.처음 : P.처음)], Z: 1, zone: null };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.get('멈춤') === '1';
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const img = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const h2 = (a, b) => { let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, y, s) => { const i = Math.floor(x / s), j = Math.floor(y / s), f = x / s - i, g = y / s - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const E = 360, GW = MW + 2 * E, GH = MH + 2 * E; // 지도 둘레로 더 그리는 땅(한눈에 보기에서 강이 끊기지 않게)
const C = Object.fromEntries(Object.entries(P.색).map(([k, v]) => [k, v.map(hex)]));
const IMG = {};
let A, AL, ground, lightC, meadow;

// ───────── 땅 ─────────
function curve(g, pts) { // 점을 모두 지나는 부드러운 곡선(캣멀롬)
  g.moveTo(...pts[0]);
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] || c; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
}
function mask(draw) { // 쿼터뷰라 세로를 반으로 눌러 그림 → 굵기가 땅에 누운 것처럼 보임
  const c = cnv(GW, GH), g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; g.translate(E, E); draw(g);
  const d = g.getImageData(0, 0, GW, GH).data, o = new Uint8Array(GW * GH); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3]; return o;
}
const strokes = (list, add = 0) => (g) => { g.scale(1, 0.5); for (const [w, ...pts] of list) { g.beginPath(); curve(g, pts.map(([x, y]) => [x, y * 2])); g.lineWidth = w + add; g.stroke(); } };
const blobs = (list, add = 0) => (g) => { for (const [x, y, rx, ry] of list) { g.beginPath(); g.ellipse(x, y, rx + add, (ry ?? rx / 2) + add / 2, 0, 0, 7); g.fill(); } };
function makeGround() {
  const c = cnv(GW, GH), g = c.getContext('2d'), tile = (n) => { const [x, y] = SP[n], t = cnv(128, 128), q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(A, x, y, 128, 128, 0, 0, 128, 128); return q.getImageData(0, 0, 128, 128).data; };
  const g1 = tile('g1'), g2 = tile('g2'), out = g.createImageData(GW, GH), D = out.data;
  const both = (a, b) => (q) => { a(q); q.setTransform(1, 0, 0, 1, E, E); b(q); };
  const road = mask(both(strokes(P.길), blobs(P.마당 || []))), rim = mask(both(strokes(P.길, 9), blobs(P.마당 || [], 9)));
  const W = P.물 || [], L = P.호수 || [], water = mask(both(strokes(W), blobs(L))), shore = mask(both(strokes(W, 22), blobs(L, 22)));
  const isle = mask(blobs(P.섬 || [])), soil = mask((q) => { for (const [x, y, a, b] of P.밭 || []) { q.beginPath(); q.moveTo(x, y); q.lineTo(x + a, y + a / 2); q.lineTo(x + a - b, y + (a + b) / 2); q.lineTo(x - b, y + b / 2); q.fill(); } });
  const pl = P.광장 || [], at = (m, x, y) => (x < -E || y < -E || x >= MW + E || y >= MH + E ? 0 : m[(y + E) * GW + x + E]);
  const wet = (x, y) => at(water, x, y) > 127 && at(isle, x, y) < 128;
  const flow = (x, y) => { const q = smooth(x * 0.6, y * 2.2, 13); return h2(x >> 3, y) > 0.985 ? C.물[4] : C.물[q > 0.8 ? 3 : q < 0.3 ? 1 : 2]; };
  for (let y = -E; y < MH + E; y++) for (let x = -E; x < MW + E; x++) {
    const i = (y + E) * GW + x + E, n = h2(x >> 1, y >> 1), jx = x + Math.round((smooth(x, y, 7) - 0.5) * 9), jy = y + Math.round((smooth(x + 99, y, 7) - 0.5) * 5), k = ((y & 127) * 128 + (x & 127)) * 4;
    const big = smooth(x, y * 2, 150) + (n - 0.5) * 0.09, t = big > 0.56 ? g2 : g1; let r = [t[k], t[k + 1], t[k + 2]];
    if (wet(x, y)) {
      const up = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((d) => !wet(x, y - d)), w = C.물; // 위쪽 둑은 흙 벽이 보이고 그 밑에 물거품
      if (up && up <= 6) r = C.둑[up === 1 ? 2 : up <= 4 ? (h2(x >> 2, y) > 0.7 ? 0 : 1) : 0];
      else if (up && up <= 8) r = w[4];
      else { r = flow(x, y); if (!wet(x, y + 2) || !wet(x - 2, y) || !wet(x + 2, y)) r = w[4]; }
    } else if (at(shore, jx, jy) > 127 || (at(isle, x, y) > 127 && !at(isle, x, y + 8))) r = C.물가[n > 0.86 ? 0 : n < 0.1 ? 2 : 1];
    if (at(soil, x, y) > 127) { const v = ((x / 2 - y) % 10 + 10) % 10; r = C.흙밭[v < 3 ? 0 : v < 7 ? 1 : 2]; }
    if (!wet(x, y)) {
      if (at(road, jx, jy) > 127) { const q = smooth(x, y * 2, 22) + (n - 0.5) * 0.35; r = C.길[q > 0.72 ? 3 : q < 0.26 ? 1 : 2]; if (h2(x >> 2, y >> 1) > 0.988) r = C.길[0]; if (!(at(road, jx, jy - 3) > 127)) r = C.길[1]; }
      else if (at(rim, jx, jy) > 127 && at(road, jx, jy - 2) > 127) r = C.길[0];
    }
    for (const [px, py, rx] of pl) { // 광장: 돌판을 둥글게 깐 자리
      const dx = x - px, dy = (y - py) * 2, d = Math.hypot(dx, dy); if (d > rx + 7) continue;
      if (d > rx) { r = y > py ? C.돌[0] : r; if (y > py && Math.hypot(dx, dy - 10) > rx) r = C.돌[0]; continue; }
      const ring = Math.floor(d / 17), a = (Math.atan2(dy, dx) + Math.PI) * Math.max(1, ring) * 1.1 + ring * 0.5, e = d % 17 < 1.8 || ((a % 1) * d) / Math.max(1, ring * 1.1) < 1.6;
      const s = h2(ring, Math.floor(a)); r = C.돌[e ? 1 : s > 0.72 ? 4 : s < 0.2 ? 2 : 3]; if (ring === Math.floor(rx / 17) - 1) r = e ? C.띠[0] : C.띠[s > 0.5 ? 1 : 2];
    }
    D[i * 4] = r[0]; D[i * 4 + 1] = r[1]; D[i * 4 + 2] = r[2]; D[i * 4 + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  g.setTransform(1, 0, 0, 1, E, E); // 풀포기·들꽃: 길·물·광장을 피해 무리 지어 심음
  const free = (x, y) => !(at(rim, x, y) || at(shore, x, y) || at(soil, x, y) || pl.some(([a, b, q]) => Math.hypot(x - a, (y - b) * 2) < q + 14));
  for (let k = 0; k < (GW * GH) / 1500; k++) {
    const x = Math.floor(h2(k, 1) * GW) - E, y = Math.floor(h2(k, 2) * GH) - E; if (!free(x, y)) continue;
    const z = smooth(x, y * 2, 120), q = h2(k, 3);
    if (z > 0.62 && q > 0.35) { const f = C.들꽃[Math.floor(h2(k >> 3, 4) * C.들꽃.length)]; for (let m = 0; m < 4; m++) { const X = x + Math.floor(h2(k, m + 5) * 22) - 11, Y = y + Math.floor(h2(k, m + 9) * 12) - 6; g.fillStyle = '#6fae4c'; g.fillRect(X, Y + 2, 1, 3); g.fillStyle = `rgb(${f})`; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); g.fillStyle = '#fff3b0'; g.fillRect(X, Y, 1, 1); } }
    else { g.fillStyle = '#7dba50'; g.fillRect(x, y, 1, 3); g.fillRect(x + 2, y - 1, 1, 4); g.fillRect(x + 4, y, 1, 3); g.fillStyle = '#d6f09c'; g.fillRect(x + 1, y - 1, 1, 2); }
  }
  for (let y = 40 - E; y < MH + E; y += 58) for (let x = 20 - E; x < MW + E; x += 76) { // 지도 밖 둘레는 숲으로 끝맺음
    const X = x + Math.round((h2(x, y) - 0.5) * 50), Y = y + Math.round((h2(y, x) - 0.5) * 30), out = Math.max(-X - 20, X - MW - 20, -Y - 10, Y - MH - 50);
    if (out > 0 && h2(X, Y + 3) < 0.8 && !at(shore, X, Y) && !at(rim, X, Y)) OBJ.push({ n: h2(X, 7) > 0.7 ? 'oak' : h2(X, 8) > 0.5 ? 'fir' : 'fir1', x: X, y: Y, z: Y });
  }
  OBJ.sort((a, b) => a.z - b.z);
  ground = c; const m = cnv(128, 128); m.getContext('2d').drawImage(A, SP.g1[0], SP.g1[1], 128, 128, 0, 0, 128, 128); meadow = ctx.createPattern(m, 'repeat');
}
function sprite(g, n, x, y, flip, src = A) { const s = SP[n]; if (!s) throw new Error('조각 없음: ' + n); const [sx, sy, w, h, ax, ay] = s; if (flip) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(src, sx, sy, w, h, -ax, Math.round(y) - ay, w, h); g.restore(); } else g.drawImage(src, sx, sy, w, h, Math.round(x) - ax, Math.round(y) - ay, w, h); }
let OBJ = P.놓기.map(([n, x, y, f]) => ({ n, x, y, f: !!f, z: y + (P.앞뒤?.[n] ?? 0) })).sort((a, b) => a.z - b.z);
function shadows() { // 그림자: 조각 모양을 왼쪽으로 눕힘. 풀빛에 가까운 푸른 초록, 겹쳐도 더 진해지지 않음
  const c = cnv(GW, GH), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.translate(E, E);
  for (const o of OBJ) { if (P.그림자없음.includes(o.n)) continue; const s = SP[o.n], k = s[3] > 90 ? 0.42 : 0.5; g.save(); g.translate(Math.round(o.x), Math.round(o.y) - 2); g.transform(o.f ? -1 : 1, 0, k, 0.2, 0, 0); g.drawImage(A, s[0], s[1], s[2], s[3], -s[4], -s[5], s[2], s[3]); g.restore(); }
  const d = g.getImageData(0, 0, GW, GH), p = d.data; for (let i = 0; i < p.length; i += 4) { const on = p[i + 3] > 100; p[i] = 58; p[i + 1] = 118; p[i + 2] = 128; p[i + 3] = on ? 82 : 0; }
  g.putImageData(d, 0, 0); ground.getContext('2d').drawImage(c, 0, 0);
}
function lights() { // 밤 불빛: 창문·가로등 빛 둘레만 따뜻하게 남기고 나머지는 밤색. 앞 물건에 가려지는 것까지 미리 계산
  const c = cnv(MW, MH), g = c.getContext('2d'); lightC = { c, spots: [] };
  for (const o of OBJ) {
    g.globalCompositeOperation = 'destination-out'; sprite(g, o.n, o.x, o.y, o.f); g.globalCompositeOperation = 'source-over';
    const s = SP[o.n]; if (s[6]) { sprite(g, o.n, o.x, o.y, o.f, AL); lightC.spots.push(o.n === 'lamp' ? [o.x, o.y - 30, 104] : [o.x, o.y - Math.min(60, s[3] * 0.4), Math.max(70, Math.min(180, s[2] * 1.1))]); }
  }
  const h = cnv(MW, MH), q = h.getContext('2d'), L = new Float32Array(MW * MH), base = hex(P.밤색), warm = hex('#fff0c8'), im = q.createImageData(MW, MH), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (const [x, y, r] of lightC.spots) for (let b = Math.max(0, Math.floor(y - r * 0.7)); b < Math.min(MH, y + r * 0.7 + 30); b++) for (let a = Math.max(0, Math.floor(x - r)); a < Math.min(MW, x + r); a++) { const d = Math.hypot(a - x, (b - y - 14) * 1.5) / r; if (d < 1) L[b * MW + a] = 1 - (1 - L[b * MW + a]) * (1 - (1 - d) ** 1.5 * 0.97); }
  for (let i = 0; i < L.length; i++) { const x = i % MW, y = (i / MW) | 0, t = Math.min(1, Math.floor(L[i] * 9 + (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16) / 9); for (let c = 0; c < 3; c++) im.data[i * 4 + c] = base[c] + (warm[c] - base[c]) * t; im.data[i * 4 + 3] = 255; }
  q.putImageData(im, 0, 0);
  lightC.h = h;
}

// ───────── 화면·카메라 ─────────
const cv = $('cv'), ctx = cv.getContext('2d');
// 가까이 보기 배율: 폰 0.5(좁은 폰은 도구실~부사장 방 810폭이 다 들어오게 더 작게), 지도보다 넓은 화면은 정수배, 그 사이(보통 컴퓨터)는 호수 둘레 집이 거의 다 들어오게 0.75~1
const near = () => (S.vw < 700 ? Math.min(0.5, S.vw / 810) : S.vw >= MW ? Math.max(1, Math.round(S.vw / MW)) : Math.max(0.75, Math.min(1, S.vw / 1720, S.vh / 1100)));
function size() {
  S.vw = innerWidth; S.vh = innerHeight; S.dpr = Math.max(1, Math.round(devicePixelRatio || 1)); cv.width = S.vw * S.dpr; cv.height = S.vh * S.dpr;
  S.mini = S.over && S.vw < 700; document.body.classList.toggle('mini', S.mini); for (const [b] of Object.values(made)) b._w = b._h = 0;
  S.box = $('bar').getBoundingClientRect(); const up = S.box.top < S.vh / 2, bar = up ? 28 : S.vh - S.box.top, top = up ? S.box.bottom : $('top').getBoundingClientRect().bottom;
  const fit = Math.min((S.vw + (S.mini ? 16 : -32)) / MW, (S.vh - bar - top - 32) / MH);
  S.Z = S.over ? (S.mini ? Math.max(fit, Math.min((S.vh - bar - top - 24) / 1100, (S.vw - 16) / 1490)) : Math.max(fit, S.vw / GW, S.vh / GH)) : near(); S.bar = bar; S.mid = S.over ? (top + S.vh - bar) / 2 : S.vh / 2; // 휴대폰 한눈에: 지도 전체 폭이 아니라 집 여덟 채 상자(가로 1490)가 화면에 꼭 들어오는 크기
}
function origin() {
  const hw = S.vw / 2 / S.Z, hh = S.vh / 2 / S.Z, cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  const px = (v) => Math.round(v * S.dpr) / S.dpr; // 화면 점에 맞춰 지도 끝과 밤색 칠 사이에 밝은 줄이 안 생기게
  if (S.mini) return [px(S.vw / 2 - 905 * S.Z), px(S.mid - 652 * S.Z)]; // 휴대폰 한눈에: 집 여덟 채 상자(x 162~1648, y 108~1196) 가운데에 맞춤
  if (S.over) return [px((S.vw - MW * S.Z) / 2), px(S.mid - (MH * S.Z) / 2)];
  return [S.vw / 2 - cl(S.cam[0], hw, MW - hw) * S.Z, S.vh / 2 - cl(S.cam[1], hh - 주민.여백(), MH - hh + 주민.여백()) * S.Z].map((v) => Math.round(v * S.dpr) / S.dpr);
}
function draw(now) {
  주민.움직임(now);
  if (S.zone) return drawRoom(now);
  const o = origin(), k = S.Z * S.dpr, t = still ? 0 : now; S.o = o;
  ctx.setTransform(k, 0, 0, k, o[0] * S.dpr, o[1] * S.dpr); const fill = (c) => { ctx.fillStyle = c; ctx.fillRect(-o[0] / S.Z, -o[1] / S.Z, S.vw / S.Z, S.vh / S.Z); }; // 지도 밖도 같은 풀밭
  fill(meadow); ctx.save(); ctx.imageSmoothingEnabled = k % 1 !== 0; ctx.imageSmoothingQuality = 'high'; // 정수배가 아니면 부드럽게 줄임(점이 들쭉날쭉 빠지지 않게)
  ctx.drawImage(ground, -E, -E);
  const live = [];
  live.push(...주민.목록(t));
  for (const [x, y] of P.연기 || []) live.push({ n: 'smoke', x: x + (Math.floor(t / 500) % 3), y: y - (Math.floor(t / 350) % 4), z: 9998 });
  const all = [...OBJ, ...live].sort((a, b) => a.z - b.z);
  ctx.fillStyle = 'rgba(58,118,128,.32)'; for (const p of live) if (p.z < 9000) { ctx.beginPath(); ctx.ellipse(p.x - 3, p.z - 2, p.넓, p.넓 * 0.36, 0, 0, 7); ctx.fill(); }
  for (const p of all) p.그림 ? p.그림() : sprite(ctx, p.n, p.x, p.y, p.f);
  if (S.night) { // 밤: 온 마을을 짙은 밤색으로 곱하고, 창문·가로등 빛과 반딧불이만 다시 밝힘
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; const x0 = Math.round(o[0] * S.dpr), y0 = Math.round(o[1] * S.dpr), x1 = Math.round((o[0] + MW * S.Z) * S.dpr), y1 = Math.round((o[1] + MH * S.Z) * S.dpr); const N = (S.nightC ||= cnv(1, 1)), q = N.getContext('2d'); if (N.width !== cv.width || N.height !== cv.height) { N.width = cv.width; N.height = cv.height; }
    q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = false; q.fillStyle = P.밤색; q.fillRect(0, 0, N.width, N.height); q.drawImage(lightC.h, x0, y0, x1 - x0, y1 - y0); q.setTransform(k, 0, 0, k, o[0] * S.dpr, o[1] * S.dpr); 주민.등불(q); // 걷는 임원과 꿀벌은 저마다 작은 등불을 든 것처럼 둘레 밤색을 옅게
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(N, 0, 0); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(lightC.c, 0, 0); // 빛 지도 가장자리가 번져 지도 끝에 밝은 줄이 생기지 않게
    ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const x = h2(i, 71) * MW, y = h2(i, 72) * MH, on = Math.sin(t / 700 + i * 1.7); if (on > 0 || still) { ctx.fillStyle = 'rgba(230,255,140,.8)'; ctx.fillRect(Math.round(x + Math.sin(t / 2100 + i) * 9), Math.round(y), 2, 2); } } // 반딧불이
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore(); plates(o); 주민.자리(o);
}

// ───────── 오늘 숫자(live.js: 방별 결재·반려 건수, 지금 하는 일 정해진 말) ─────────
// live.js 의 today 가 한국 시각 오늘과 다르면(자정 지남·올리기 멈춤) 어제 숫자를 「오늘」로 보이지 않게 모두 확인 안 됨
const liveFresh = (L, now) => !!L && L.today === new Date(now).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const NUM = (rid) => { const L = window.VILLAGE_LIVE, n = L?.execs?.[rid] ?? null; return n && !liveFresh(L, Date.now()) ? { ok: null, no: null, job: '확인 안 됨' } : n; };
const cnt = (n) => (Number.isInteger(n) ? `${n}건` : '');
function plateText(rid) { if (!EXEC[rid]) return ''; const n = NUM(rid); return n && Number.isInteger(n.ok) ? `결재 ${n.ok}·반려 ${n.no}` : ''; } // 건수를 못 읽은 집은 이름만
function reloadLive() { // 3분마다 live.js 를 다시 읽음(이 파일만 바뀌면 화면 숫자가 따라 바뀜)
  const s = document.createElement('script'); s.src = `./live.js?t=${Date.now()}`;
  s.onload = s.onerror = () => { s.remove(); plateNums(); 주민.숫자바뀜(); if (S.zone) fillRoom(S.zone); };
  document.head.append(s);
}
setInterval(reloadLive, 180_000);

// ───────── 이름표(누르면 그 집 안으로) ─────────
const made = {};
for (const [rid, d] of Object.entries(P.방)) { const b = el('button', 'plate', V.b[rid].name); b.type = 'button'; b.append(el('small')); b.addEventListener('click', () => enter(rid)); $('hot').append(b); made[rid] = [b, d]; }
for (const [name, x, y] of P.빈땅) { const b = el('span', 'plate lot', `${name} 자리`); b.append(el('small', '', '짓는 중인 빈 땅')); $('hot').append(b); made[name] = [b, { 이름표: [x, y] }]; } // 계열사가 들어설 빈 땅: 덜 된 집이 아니라 공사 팻말
function plateNums() { for (const [rid, [b]] of Object.entries(made)) if (P.방[rid]) { const s = b.lastChild, v = plateText(rid); if (s.textContent !== v) { s.textContent = v; b._w = b._h = 0; } b.setAttribute('aria-label', `${V.b[rid].name}${v ? ', 오늘 ' + v : ''}. 누르면 집 안으로`); } }
plateNums();
function plates(o) {
  const put = [], list = Object.values(made).sort((p, q) => p[1].이름표[1] - q[1].이름표[1]);
  for (const [b, d] of list) {
    const [x, y] = d.이름표, w = (b._w ||= b.offsetWidth), h = (b._h ||= b.offsetHeight), R = d.누름 || [x - 60, y, x + 60, y + 60]; // 지붕이 화면 위로 잘리면 이름표는 집 옆 가운데 높이에(지붕을 덮거나 집 앞 길의 임원을 가리지 않게)
    let X = Math.min(Math.max(o[0] + x * S.Z - w / 2, 4), S.vw - w - 4), Y = o[1] + y * S.Z - h - 2;
    if (Y < (X < 134 ? 62 : 8)) { const r = o[0] + R[2] * S.Z + 4, m = Math.max(8, o[1] + ((R[1] + R[3]) / 2) * S.Z - h / 2); X = r + w < S.vw - 4 && !(m < S.box.bottom + 4 && m + h > S.box.top - 4 && r + w > S.box.left - 4 && r < S.box.right + 4) ? r : Math.max(4, o[0] + R[0] * S.Z - w - 4); Y = X < 134 ? Math.max(62, m) : m; }
    const cut = (p, q, r, t) => Math.max(0, Math.min(o[0] + R[2] * S.Z, r) - Math.max(o[0] + R[0] * S.Z, p)) * Math.max(0, Math.min(o[1] + R[3] * S.Z, t) - Math.max(o[1] + R[1] * S.Z, q)), seen = (cut(0, 0, S.vw, S.vh) - (S.over ? 0 : cut(S.box.left, S.box.top, S.box.right, S.box.bottom))) / ((R[2] - R[0]) * (R[3] - R[1]) * S.Z * S.Z); // 집이 판·화면 끝에 반 넘게 가리면 이름표도 숨김
    const on = S.labels && seen > 0.6 && o[0] + R[2] * S.Z > 24 && o[0] + R[0] * S.Z < S.vw - 24 && o[1] + R[3] * S.Z > 60 && Y + h < S.vh - 28 && !(Y + h > S.box.top - 4 && Y < S.box.bottom + 4 && X < S.box.right + 4 && X + w > S.box.left - 4) && !(S.mini && b.classList.contains('lot'));
    if (on) { for (const [a, c, e, f] of put) if (X < a + e + 2 && X + w + 2 > a && Y < c + f + 2 && Y + h + 2 > c) Y = c + f + 2; put.push([X, Y, w, h]); } // 겹치면 아래로
    b._x = X; b._y = Y; b.style.visibility = on ? '' : 'hidden'; b.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`;
  }
}

// ───────── 방 안 ─────────
// 집을 한 번 누르면 바로 방 안. 「나가기」는 늘 왼쪽 위 같은 자리, Esc 도 나감.
const room = $('room'), panel = $('room-panel');
function act(text, href, cls) { const a = el('a', 'act ' + cls, text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
function fillRoom(rid) {
  const b = V.b[rid], e = EXEC[rid], acts = $('room-acts'), nums = $('room-nums'), L = window.VILLAGE_LIVE;
  $('room-h').textContent = b.name;
  acts.replaceChildren(); nums.replaceChildren(); $('room-at').hidden = $('room-rule').hidden = nums.hidden = !e;
  if (e) {
    const n = NUM(rid), m = e.made[0];
    $('room-sub').textContent = `${e.name} · ${e.title}. ${e.job}`;
    for (const [k, v] of [['오늘 결재', cnt(n?.ok)], ['오늘 반려', cnt(n?.no)], ['지금 하는 일', n?.job]]) if (v && v !== '확인 안 됨') { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); nums.append(d); } // 못 읽은 줄은 숨김
    nums.hidden = !nums.children.length;
    const at = L && new Date(L.at);
    $('room-at').textContent = at ? `${at.getMonth() + 1}월 ${at.getDate()}일 ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')} 기준${V.liveNote ? ' · ' + V.liveNote : ''}` : '숫자를 아직 못 읽었어요';
    acts.append(act(`${e.name}에게 물어보기`, V.ask, 'main'));
    if (m) acts.append(act(`대표작 ${m.name} 보기`, m.url, 'sec'));
  } else if (rid === 'post') {
    $('room-sub').textContent = '몽글비제작소에 편지를 남기는 곳. 궁금한 것을 남기면 카카오톡 채널 대화로 답해요';
    acts.append(act('몽글비제작소에 물어보기', V.ask, 'main'));
  } else {
    $('room-sub').textContent = '몽글비제작소가 만든 앱과 장난감을 모아 둔 곳이에요';
    acts.append(act('홈페이지에서 앱 보기', V.apps, 'main'));
  }
}
function enter(rid) {
  주민.끝(false);
  S.zone = rid; fillRoom(rid);
  document.body.classList.add('inroom'); room.hidden = false;
  $('room-h').focus();
}
function leave() {
  if (!S.zone) return;
  const [b, d] = made[S.zone]; S.zone = null;
  document.body.classList.remove('inroom'); room.hidden = true; size();
  if (!S.over && b.style.visibility) S.cam = [...d.이름표]; // 화면 밖 집이면 그 집으로 옮겨 줌
  draw(0); b.focus({ preventScroll: true });
}
function roomLayout() {
  const R = V.room, Pn = panel.getBoundingClientRect(), wide = S.vw >= 900, top = $('b-exit').getBoundingClientRect().bottom + 12;
  const a = wide ? { x: 16, y: 16, w: Pn.left - 32, h: S.vh - 32 } : { x: 0, y: top, w: S.vw, h: Pn.top - 12 - top };
  const f = Math.min(a.w / R.w, a.h / R.h), z = f * S.dpr >= 2 ? Math.floor(f * S.dpr) / S.dpr : Math.max(0.5, f); // 화면 점 기준 정수배, 아주 작은 창만 꼭 맞춤
  return { z, x: Math.round((a.x + (a.w - R.w * z) / 2) * S.dpr) / S.dpr, y: Math.round((a.y + Math.max(0, (a.h - R.h * z) / 2)) * S.dpr) / S.dpr };
}
function rsprite(name, x, y) { const r = V.spr[name]; if (!r || !IMG.spr) return; const [sx, sy, w, h] = r; ctx.drawImage(IMG.spr, sx, sy, w, h, Math.round(x - w / 2), Math.round(y - h), w, h); }
function drawRoom(now) {
  const R = V.room, RR = R.rooms[S.zone], im = IMG['room-' + S.zone], L = roomLayout(), e = EXEC[S.zone], t = still ? 0 : now;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = S.night ? '#2b3150' : '#3d4a3a'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(L.z * S.dpr, 0, 0, L.z * S.dpr, L.x * S.dpr, L.y * S.dpr); ctx.imageSmoothingEnabled = false;
  if (im) ctx.drawImage(im, 0, 0);
  if (e) { ctx.fillStyle = 'rgba(20,26,51,.3)'; ctx.fillRect(R.lead[0] - 5, R.lead[1] - 1, 10, 2); rsprite(V.hat[S.zone] + (Math.floor(t / 700) % 4 === 0 && t ? 2 : 0), R.lead[0], R.lead[1]); }
  RR.seats.slice(0, e?.team ?? 0).forEach(([x, y], i) => { // 팀원 자리(이름 없이 앉은 꿀벌만)
    rsprite(t && Math.floor(t / 1700 + i * 0.7) % 5 === 0 ? 'sit2' : (i % 2 ? 'sit2' : 'sit0'), x, y);
    const f = RR.fronts[i]; if (f && im) ctx.drawImage(im, f[0], f[1], f[2], f[3], f[0], f[1], f[2], f[3]); // 책상 앞판으로 다리를 가림
  });
  RR.items.slice(0, R.shelf).forEach(([x, y], i) => rsprite('app' + (i % 4), x + 4, y));
  rsprite('guestb0', R.w / 2, R.h - 4); // 방을 둘러보는 내 뒷모습
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ───────── 입력 ─────────
function hit(e) { const x = (e.clientX - S.o[0]) / S.Z, y = (e.clientY - S.o[1]) / S.Z; for (const [rid, d] of Object.entries(P.방)) { const [a, b, c, f] = d.누름; if (x >= a && x <= c && y >= b && y <= f) return rid; } return null; }
const pan = (x, y) => { const hw = S.vw / 2 / S.Z, hh = S.vh / 2 / S.Z, cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v))); S.cam = [cl(x, hw, MW - hw), cl(y, hh - 주민.여백(), MH - hh + 주민.여백())]; };
let drag = null;
cv.addEventListener('pointerdown', (e) => { if (S.zone) return; drag = [e.clientX, e.clientY, ...S.cam, 0]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (S.zone) return; if (drag && !S.over) { const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.hypot(dx, dy) > 6) drag[4] = 1; if (drag[4]) pan(drag[2] - dx / S.Z, drag[3] - dy / S.Z); } else cv.style.cursor = hit(e) ? 'pointer' : 'grab'; });
cv.addEventListener('pointercancel', () => { drag = null; });
cv.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (S.zone || d?.[4]) return; const rid = hit(e); if (rid) enter(rid); else if (S.over) { S.cam = [(e.clientX - S.o[0]) / S.Z, (e.clientY - S.o[1]) / S.Z]; view(false); } });
const view = (v) => { 주민.끝(false); S.over = v; $('b-view').textContent = v ? '가까이 보기' : '마을 한눈에'; const m = v && innerWidth < 700; $('hint').textContent = v ? (m ? '집이나 임원을 눌러 보세요' : '집이나 임원을 눌러 보세요. 땅을 누르면 가까이 봐요') : '집이나 임원을 눌러 보세요. 끌면 둘러봐요'; size(); };
const tint = () => { document.body.classList.toggle('night', S.night); $('b-time').textContent = S.night ? '낮으로' : '밤으로'; };
$('b-exit').addEventListener('click', leave);
addEventListener('keydown', (e) => { if (e.key === 'Escape') return 주민.끝() || leave(); const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m && !S.zone && !S.over && !e.target.closest?.('a,button:not(.plate,.npc)')) { pan(S.cam[0] + m[0] * 80, S.cam[1] + m[1] * 80); e.preventDefault(); } });
$('b-view').addEventListener('click', () => view(!S.over)); $('b-time').addEventListener('click', () => { S.night = !S.night; tint(); }); addEventListener('resize', size);
if (V.home) $('b-home').href = V.home;

// ───────── 시작 ─────────
(async () => {
  [A, AL] = await Promise.all([img('img/조각.png'), img('img/조각-빛.png'), document.fonts.ready]);
  await Promise.all([img('img/낱그림.png').then((i) => (IMG.spr = i)), ...Object.keys(V.room.rooms).map((r) => img(`img/방-${r}.png`).then((i) => (IMG['room-' + r] = i), () => {}))]).catch(() => {}); // 방 그림을 못 읽어도 마을은 뜸
  makeGround(); shadows(); lights(); 주민.시작(); tint(); view(S.over); if (Q.get('방') && P.방[Q.get('방')]) enter(Q.get('방'));
  const f = (n) => { draw(n); requestAnimationFrame(f); }; f(0); window.__ready = true;
})().catch(() => { $('hint').textContent = '마을 그림을 못 불러왔어요. 새로 고침해 주세요'; $('acts').hidden = true; });
