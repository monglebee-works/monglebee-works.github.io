// 마을 시안 화면: 땅(풀·길·물·광장)은 켤 때 점 단위로 그리고, 집·나무·사람은 조각 한 장에서 꺼내 세운다.
// 주소 값: 안=a|b|c · 때=낮|밤 · 이름표=0(가림) · 보기=한눈에 · 방=vp 등
'use strict';
const Q = new URLSearchParams(location.search), $ = (i) => document.getElementById(i);
const P = window.배치, SP = window.조각, V = window.VILLAGE, [MW, MH] = P.크기;
const EXEC = Object.fromEntries(V.execs.map((e) => [e.rid, e]));
const S = { night: Q.get('때') === '밤', over: Q.get('보기') === '한눈에', labels: Q.get('이름표') !== '0', cam: [...(innerWidth < 700 ? P.처음폰 || P.처음 : P.처음)], Z: 1, zone: null };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.get('멈춤') === '1';
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const img = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const h2 = (a, b) => { let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, y, s) => { const i = Math.floor(x / s), j = Math.floor(y / s), f = x / s - i, g = y / s - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const E = 360, GW = MW + 2 * E, GH = MH + 2 * E; // 지도 둘레로 더 그리는 땅(한눈에 보기에서 강·절벽이 끊기지 않게)
const C = Object.fromEntries(Object.entries(P.색).map(([k, v]) => [k, v.map(hex)]));
let A, AL, ground, lightC, meadow;

// ── 땅 ──
function curve(g, pts) { // 점을 모두 지나는 부드러운 곡선(캣멀롬). 모서리가 꺾이지 않는다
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
  if (P.언덕) { // 절벽 윗면에 올라온 길은 절벽 다음에 한 번 더 칠한다
    g.setTransform(1, 0, 0, 1, E, E); hills(g); const up = mask(strokes(P.윗길 || [])), d = g.getImageData(0, 0, GW, GH), q = d.data;
    for (let y = -E; y < MH + E; y++) for (let x = -E; x < MW + E; x++) { const v = at(up, x + Math.round((smooth(x, y, 7) - 0.5) * 9), y + Math.round((smooth(x + 99, y, 7) - 0.5) * 5)); if (v < 128) continue; const z = smooth(x, y * 2, 22) + (h2(x >> 1, y >> 1) - 0.5) * 0.35, r = C.길[z > 0.72 ? 3 : z < 0.26 ? 1 : 2], i = ((y + E) * GW + x + E) * 4; q[i] = r[0]; q[i + 1] = r[1]; q[i + 2] = r[2]; }
    (P.윗물 || []).forEach(([x0, x1, top], n) => { // 절벽 끝에서 폭포로 이어지는 물(절벽 모서리 선까지만)
      const [a, , foot, slope, h] = P.폭포[n]; for (let x = x0 - 8; x < x1 + 8; x++) for (let y = top; y < foot - h + ((x - a) / 2) * slope; y++) { const e = Math.min(x - x0, x1 - 1 - x), r = e < 0 ? C.물가[h2(x >> 1, y >> 1) > 0.86 ? 0 : 1] : e < 2 ? C.물[4] : flow(x, y), i = ((y + E) * GW + x + E) * 4; if (e < 0 && q[i + 2] > q[i]) continue; q[i] = r[0]; q[i + 1] = r[1]; q[i + 2] = r[2]; }
    });
    g.putImageData(d, 0, 0);
  }
  g.setTransform(1, 0, 0, 1, E, E); // 풀포기·들꽃: 길·물·광장을 피해 무리 지어 심음
  const free = (x, y) => !(at(rim, x, y) || at(shore, x, y) || at(soil, x, y) || pl.some(([a, b, q]) => Math.hypot(x - a, (y - b) * 2) < q + 14));
  for (let k = 0; k < (GW * GH) / 1500; k++) {
    const x = Math.floor(h2(k, 1) * GW) - E, y = Math.floor(h2(k, 2) * GH) - E; if (!free(x, y) || (P.막힘 && P.막힘(x, y))) continue;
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
// 언덕: 칸마다 높이(블록 수). 앞 칸이 더 낮으면 그 차이만큼 절벽 블록을 쌓는다
const cellXY = (i, j) => [920 + (i - j) * 32, (i + j) * 16];
function hills(g) {
  const H = P.언덕, N = 60; g.fillStyle = 'rgba(58,118,128,.30)';
  for (let s = -40; s < 2 * N + 20; s++) for (let i = -20; i <= s + 20; i++) { const j = s - i, h = H(i, j), l = H(i, j + 1); if (h > l) { const [x, y] = cellXY(i, j), k = (h - l) * 24, b = y - 32 * l; g.beginPath(); g.moveTo(x - 32, b); g.lineTo(x, b + 16); g.lineTo(x - k, b + 16 + k * 0.16); g.lineTo(x - 32 - k, b + k * 0.16); g.fill(); } }
  for (let s = -40; s < 2 * N + 20; s++) for (let i = -20; i <= s + 20; i++) {
    const j = s - i, h = H(i, j), low = Math.min(H(i + 1, j), H(i, j + 1)), [x, y] = cellXY(i, j); if (x < -E - 40 || x > MW + E + 40 || y > MH + E + 100 || y < -E - 60) continue;
    for (let l = low; l < h; l++) sprite(g, (l < h - 1 ? 'ck' : 'cl') + Math.floor(h2(i * 7 + l, j) * 7), x, y + 16 - 32 * l);
  }
}
function falls(t) { // 폭포: 벽면을 따라 떨어지는 물줄기(위는 짙고 아래는 물거품)
  for (const [x0, x1, y0, slope, h] of P.폭포 || []) for (let x = x0; x < x1; x += 2) {
    const b = y0 + Math.floor((x - x0) / 2) * slope, f = Math.floor(h2(x, 9) * 40);
    for (let k = -6; k < h; k += 4) { const q = h2(x >> 1, Math.floor((k + f - Math.floor(t / 90) * 4) / 8)); ctx.fillStyle = `rgb(${C.물[k < 0 ? 3 : q > 0.72 ? 4 : q > 0.35 ? 3 : 2]})`; ctx.fillRect(x, Math.round(b - h + k), 2, 4); }
    ctx.fillStyle = '#f4fdff'; if (h2(x, Math.floor(t / 200)) > 0.25) ctx.fillRect(x - 1, Math.round(b - 3 + h2(x, Math.floor(t / 160)) * 5), 4, 3);
  }
}
function sprite(g, n, x, y, flip, src = A) { const s = SP[n]; if (!s) throw new Error('조각 없음: ' + n); const [sx, sy, w, h, ax, ay] = s; if (flip) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(src, sx, sy, w, h, -ax, Math.round(y) - ay, w, h); g.restore(); } else g.drawImage(src, sx, sy, w, h, Math.round(x) - ax, Math.round(y) - ay, w, h); }
let OBJ = P.놓기.map(([n, x, y, f]) => ({ n, x, y, f: !!f, z: y + (P.앞뒤?.[n] ?? 0) })).sort((a, b) => a.z - b.z);
function shadows() { // 그림자: 조각 모양을 왼쪽으로 눕힘. 풀빛에 가까운 푸른 초록, 겹쳐도 더 진해지지 않음
  const c = cnv(GW, GH), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.translate(E, E);
  for (const o of OBJ) { if (P.그림자없음.includes(o.n)) continue; const s = SP[o.n], k = s[3] > 90 ? 0.42 : 0.5; g.save(); g.translate(Math.round(o.x), Math.round(o.y) - 2); g.transform(o.f ? -1 : 1, 0, k, 0.2, 0, 0); g.drawImage(A, s[0], s[1], s[2], s[3], -s[4], -s[5], s[2], s[3]); g.restore(); }
  const d = g.getImageData(0, 0, GW, GH), p = d.data; for (let i = 0; i < p.length; i += 4) { const on = p[i + 3] > 100; p[i] = 58; p[i + 1] = 118; p[i + 2] = 128; p[i + 3] = on ? 82 : 0; }
  g.putImageData(d, 0, 0); ground.getContext('2d').drawImage(c, 0, 0);
}
function lights() { // 밤 불빛: 앞 물건에 가려지는 것까지 미리 계산
  const c = cnv(MW, MH), g = c.getContext('2d'); lightC = { c, spots: [] };
  for (const o of OBJ) {
    g.globalCompositeOperation = 'destination-out'; sprite(g, o.n, o.x, o.y, o.f); g.globalCompositeOperation = 'source-over';
    const s = SP[o.n]; if (s[6]) { sprite(g, o.n, o.x, o.y, o.f, AL); lightC.spots.push(o.n === 'lamp' ? [o.x, o.y - 30, 96] : [o.x, o.y - Math.min(60, s[3] * 0.4), Math.max(60, Math.min(170, s[2] * 1.05))]); }
  }
  const h = cnv(MW, MH), q = h.getContext('2d'), L = new Float32Array(MW * MH), base = hex(P.밤색), warm = hex('#fff0c8'), im = q.createImageData(MW, MH), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (const [x, y, r] of lightC.spots) for (let b = Math.max(0, Math.floor(y - r * 0.7)); b < Math.min(MH, y + r * 0.7 + 30); b++) for (let a = Math.max(0, Math.floor(x - r)); a < Math.min(MW, x + r); a++) { const d = Math.hypot(a - x, (b - y - 14) * 1.5) / r; if (d < 1) L[b * MW + a] = 1 - (1 - L[b * MW + a]) * (1 - (1 - d) ** 1.5 * 0.95); }
  for (let i = 0; i < L.length; i++) { const x = i % MW, y = (i / MW) | 0, t = Math.min(1, Math.floor(L[i] * 9 + (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16) / 9); for (let c = 0; c < 3; c++) im.data[i * 4 + c] = base[c] + (warm[c] - base[c]) * t; im.data[i * 4 + 3] = 255; }
  q.putImageData(im, 0, 0);
  lightC.h = h;
}

// ── 그리기 ──
const cv = $('cv'), ctx = cv.getContext('2d');
function size() {
  S.vw = innerWidth; S.vh = innerHeight; S.dpr = Math.max(1, Math.round(devicePixelRatio || 1)); cv.width = S.vw * S.dpr; cv.height = S.vh * S.dpr;
  S.mini = S.over && S.vw < 700; document.body.classList.toggle('mini', S.mini); for (const [b] of Object.values(made)) b._w = b._h = 0;
  S.box = $('bar').getBoundingClientRect(); const up = S.box.top < S.vh / 2, bar = up ? 28 : S.vh - S.box.top, top = up ? S.box.bottom : $('top').getBoundingClientRect().bottom;
  const fit = Math.min((S.vw + (S.mini ? 16 : -32)) / MW, (S.vh - bar - top - 32) / MH);
  S.Z = S.over ? (S.mini ? fit : Math.max(fit, S.vw / GW, S.vh / GH)) : S.vw < 700 ? 0.5 : Math.max(1, Math.round(S.vw / MW)); S.bar = bar; S.mid = S.over ? (top + S.vh - bar) / 2 : S.vh / 2;
}
function origin() {
  if (S.over) return [(S.vw - MW * S.Z) / 2, S.mid - (MH * S.Z) / 2];
  const hw = S.vw / 2 / S.Z, hh = S.vh / 2 / S.Z, cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  return [S.vw / 2 - cl(S.cam[0], hw, MW - hw) * S.Z, S.vh / 2 - cl(S.cam[1], hh, MH - hh) * S.Z].map((v) => Math.round(v * S.dpr) / S.dpr);
}
function draw(now) {
  const o = origin(), k = S.Z * S.dpr, t = still ? 0 : now; S.o = o;
  ctx.setTransform(k, 0, 0, k, o[0] * S.dpr, o[1] * S.dpr); const fill = (c) => { ctx.fillStyle = c; ctx.fillRect(-o[0] / S.Z, -o[1] / S.Z, S.vw / S.Z, S.vh / S.Z); }; // 지도 밖도 같은 풀밭
  fill(meadow); ctx.save(); ctx.imageSmoothingEnabled = S.over; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(ground, -E, -E); falls(t);
  const live = [];
  for (const [rid, d] of Object.entries(P.방)) if (d.임원) live.push({ n: 'p_' + rid, x: d.임원[0], y: d.임원[1] - (Math.floor(t / 600 + rid.length) % 4 === 0 ? 1 : 0), z: d.임원[1] });
  live.push({ n: 'p_guest', x: P.손님[0], y: P.손님[1], z: P.손님[1] });
  P.벌.forEach(([x, y], i) => live.push({ n: i % 2 ? 'p_bee2' : 'p_bee1', x: x + Math.round(Math.sin(t / 1400 + i * 2) * 26), y: y + Math.round(Math.cos(t / 900 + i) * 6), z: 9999, f: Math.cos(t / 1400 + i * 2) < 0 }));
  for (const [x, y] of P.연기 || []) live.push({ n: 'smoke', x: x + (Math.floor(t / 500) % 3), y: y - (Math.floor(t / 350) % 4), z: 9998 });
  const all = [...OBJ, ...live].sort((a, b) => a.z - b.z);
  ctx.fillStyle = 'rgba(58,118,128,.32)'; for (const p of live) if (p.z < 9000) { ctx.beginPath(); ctx.ellipse(p.x - 3, p.z - 2, 14, 5, 0, 0, 7); ctx.fill(); }
  for (const p of all) sprite(ctx, p.n, p.x, p.y, p.f);
  if (S.night) {
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(lightC.h, 0, 0); ctx.fillStyle = P.밤색; ctx.beginPath(); ctx.rect(-o[0] / S.Z, -o[1] / S.Z, S.vw / S.Z, S.vh / S.Z); ctx.rect(0, 0, MW, MH); ctx.fill('evenodd'); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(lightC.c, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const x = h2(i, 71) * MW, y = h2(i, 72) * MH, on = Math.sin(t / 700 + i * 1.7); if (on > 0 || still) { ctx.fillStyle = 'rgba(230,255,140,.8)'; ctx.fillRect(Math.round(x + Math.sin(t / 2100 + i) * 9), Math.round(y), 2, 2); } } // 반딧불이
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore(); plates(o);
}
// ── 이름표와 누르는 자리 ──
const made = {};
for (const [rid, d] of Object.entries(P.방)) { const b = document.createElement('button'); b.className = 'plate'; b.type = 'button'; b.textContent = V.b[rid].name; const n = window.VILLAGE_LIVE?.execs?.[rid]; if (n && Number.isInteger(n.ok)) { const t = document.createElement('small'); t.textContent = `결재 ${n.ok}·반려 ${n.no}`; b.append(t); } b.addEventListener('click', () => enter(rid)); $('hot').append(b); made[rid] = [b, d]; }
for (const [name, x, y] of P.빈땅) { const b = document.createElement('span'); b.className = 'plate lot'; b.textContent = `${name} 자리`; $('hot').append(b); made[name] = [b, { 이름표: [x, y] }]; }
function plates(o) {
  const put = [], list = Object.values(made).sort((p, q) => p[1].이름표[1] - q[1].이름표[1]);
  for (const [b, d] of list) {
    const [x, y] = d.이름표, w = (b._w ||= b.offsetWidth), h = (b._h ||= b.offsetHeight), X = Math.min(Math.max(o[0] + x * S.Z - w / 2, 4), S.vw - w - 4), R = d.누름 || [x - 60, y, x + 60, y + 60]; // 지붕이 화면 위로 잘리면 이름표는 집 발치에
    let Y = o[1] + y * S.Z - h - 2; if (Y < 8 || (X < 134 && Y < 58)) Y = Math.max(X < 134 ? 62 : 8, o[1] + R[3] * S.Z + 4);
    const cut = (p, q, r, t) => Math.max(0, Math.min(o[0] + R[2] * S.Z, r) - Math.max(o[0] + R[0] * S.Z, p)) * Math.max(0, Math.min(o[1] + R[3] * S.Z, t) - Math.max(o[1] + R[1] * S.Z, q)), seen = (cut(0, 0, S.vw, S.vh) - (S.over ? 0 : cut(S.box.left, S.box.top, S.box.right, S.box.bottom))) / ((R[2] - R[0]) * (R[3] - R[1]) * S.Z * S.Z); // 집이 판·화면 끝에 반 넘게 가리면 이름표도 숨김
    const on = S.labels && seen > 0.6 && o[0] + R[2] * S.Z > 24 && o[0] + R[0] * S.Z < S.vw - 24 && o[1] + R[3] * S.Z > 60 && Y + h < S.vh - 28 && !(Y + h > S.box.top - 4 && Y < S.box.bottom + 4 && X < S.box.right + 4 && X + w > S.box.left - 4) && !(S.mini && b.classList.contains('lot'));
    if (on) { for (const [a, c, e, f] of put) if (X < a + e + 2 && X + w + 2 > a && Y < c + f + 2 && Y + h + 2 > c) Y = c + f + 2; put.push([X, Y, w, h]); } // 겹치면 아래로
    b.style.visibility = on ? '' : 'hidden'; b.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`;
  }
}
function hit(e) { const x = (e.clientX - S.o[0]) / S.Z, y = (e.clientY - S.o[1]) / S.Z; for (const [rid, d] of Object.entries(P.방)) { const [a, b, c, f] = d.누름; const m = d.임원; if ((x >= a && x <= c && y >= b && y <= f) || (m && Math.abs(x - m[0]) < 22 && y > m[1] - 52 && y < m[1] + 4)) return rid; } return null; }
const pan = (x, y) => { const hw = S.vw / 2 / S.Z, hh = S.vh / 2 / S.Z; S.cam = [Math.min(MW - hw, Math.max(hw, x)), Math.min(MH - hh, Math.max(hh, y))]; };
let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, ...S.cam, 0]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (drag && !S.over) { const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.hypot(dx, dy) > 6) drag[4] = 1; if (drag[4]) { pan(drag[2] - dx / S.Z, drag[3] - dy / S.Z); } } else cv.style.cursor = hit(e) ? 'pointer' : 'grab'; });
cv.addEventListener('pointercancel', () => { drag = null; });
cv.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (d?.[4]) return; const rid = hit(e); if (rid) enter(rid); else if (S.over) { S.cam = [(e.clientX - S.o[0]) / S.Z, (e.clientY - S.o[1]) / S.Z]; view(false); } });
function enter(rid) { // 한 번 누르면 방(시안에서는 방 소개 판까지만)
  const e = EXEC[rid], r = $('room'), p = e && SP['p_' + rid]; S.zone = rid; $('room-h').textContent = V.b[rid].name;
  $('room-sub').textContent = e ? `${e.name} · ${e.title}. ${e.job}` : rid === 'post' ? '몽글비제작소에 편지를 남기는 곳이에요' : '몽글비제작소가 만든 앱과 장난감을 모아 둔 곳이에요';
  const c = $('room-img'), s = p || SP[P.방[rid].집]; c.width = s[2]; c.height = s[3]; c.style.width = s[2] * (p ? 3 : 1) + 'px'; c.getContext('2d').drawImage(A, s[0], s[1], s[2], s[3], 0, 0, s[2], s[3]); r.hidden = false; behind(true); $('b-exit').focus();
}
const behind = (off) => { for (const i of ['hot', 'bar', 'credit']) $(i).inert = off; }; // 방 판이 열린 동안 뒤쪽은 탭으로 못 감
const leave = () => { if (!S.zone) return; const [b, d] = made[S.zone]; S.zone = null; $('room').hidden = true; behind(false); if (b.style.visibility) { S.cam = [...d.이름표]; draw(0); } b.focus({ preventScroll: true }); }; // 화면 밖 집이면 그 집으로 옮겨 준다
const view = (v) => { S.over = v; $('b-view').textContent = v ? '가까이 보기' : '마을 한눈에'; $('hint').textContent = v ? '집을 누르면 바로 들어가요' : '집을 누르면 들어가고, 끌면 둘러봐요'; size(); };
const tint = () => { document.body.classList.toggle('night', S.night); $('b-time').textContent = S.night ? '낮으로' : '밤으로'; };
$('b-exit').addEventListener('click', leave); addEventListener('keydown', (e) => { if (e.key === 'Escape') return leave(); const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m && !S.zone && !S.over) { pan(S.cam[0] + m[0] * 80, S.cam[1] + m[1] * 80); e.preventDefault(); } });
$('b-view').addEventListener('click', () => view(!S.over)); $('b-time').addEventListener('click', () => { S.night = !S.night; tint(); }); addEventListener('resize', size);
(async () => {
  const k = Q.get('안') || 'a'; [A, AL] = await Promise.all([img(`조각/${k}.png`), img(`조각/${k}-빛.png`), document.fonts.ready]);
  makeGround(); shadows(); lights(); tint(); view(S.over); if (Q.get('방')) enter(Q.get('방'));
  const f = (n) => { draw(n); requestAnimationFrame(f); }; f(0); window.__ready = true;
})().catch(() => { $('hint').textContent = '마을 그림을 못 불러왔어요. 새로 고침해 주세요'; $('acts').hidden = true; });
