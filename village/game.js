// 몽글비 마을 구경판(B 호수 마을): 땅(풀·길·물·광장)은 켤 때 점 단위로 그리고, 집·나무는 조각 한 장에서 꺼내 세운다. 사람은 사람그림.js.
// 집을 누르면 방 안 · 임원 오늘 결재·반려 건수와 지금 하는 일(정해진 말) · 문의(카카오톡 채널). 임원을 누르면 미리 써 둔 글로 대화(주민.js·대화.js). 서버·명령은 없음.
// 주소 값(캡처용): 때=밤 · 보기=한눈에 · 방=vp 등 · 이름표=0(가림) · 멈춤=1
'use strict';
const Q = new URLSearchParams(location.search), $ = (i) => document.getElementById(i);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const P = window.배치, SP = window.조각, V = window.VILLAGE, [MW, MH] = P.크기;
const EXEC = Object.fromEntries(V.execs.map((e) => [e.rid, e]));
const S = { night: Q.get('때') === '밤', over: Q.get('보기') === '한눈에', labels: Q.get('이름표') !== '0', cam: [...(innerWidth < 700 ? P.처음폰 || P.처음 : P.처음)], Z: 1, 확: 1, zone: null };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.get('멈춤') === '1';
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const img = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const h2 = (a, b) => { let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, y, s) => { const i = Math.floor(x / s), j = Math.floor(y / s), f = x / s - i, g = y / s - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const E = 360, GW = MW + 2 * E, GH = MH + 2 * E; // 지도 둘레로 더 그리는 땅(한눈에 보기에서 강이 끊기지 않게)
const C = Object.fromEntries(Object.entries(P.색).map(([k, v]) => [k, v.map(hex)]));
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
  S.wet = (x, y) => wet(Math.round(x), Math.round(y)); // 손님이 못 들어가는 물(주민.js)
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
const 큰배 = 2.5, 작은배 = () => Math.min(1, Math.max(S.vw / GW, S.vh / GH) / near()); // 마을 크기 끝: 원래의 2.5배까지, 작게는 그려 둔 땅이 화면을 다 채우는 데까지
function size() {
  S.vw = cv.clientWidth || S.vw || 390; S.vh = cv.clientHeight || S.vh || 844; /* innerWidth 는 아이폰 브라우저가 커진 동안 작아짐. 숨은 창은 0: 그대로 쓰면 화면 자리가 NaN 이 되어 안 돌아옴 */ S.dpr = Math.max(1, Math.round(devicePixelRatio || 1)); const 가로 = S.vw * S.dpr, 세로 = S.vh * S.dpr; if (cv.width !== 가로) cv.width = 가로; if (cv.height !== 세로) cv.height = 세로;
  S.mini = S.over && S.vw < 700; document.body.classList.toggle('mini', S.mini); for (const [b] of Object.values(made)) b._w = b._h = 0; 방안.크기();
  S.box = $('bar').getBoundingClientRect(); const up = S.box.top < S.vh / 2, bar = up ? 28 : S.vh - S.box.top, top = up ? S.box.bottom : $('top').getBoundingClientRect().bottom;
  const fit = Math.min((S.vw + (S.mini ? 16 : -32)) / MW, (S.vh - bar - top - 32) / MH);
  S.Z = S.over ? (S.mini ? Math.max(fit, Math.min((S.vh - bar - top - 24) / 1100, (S.vw - 16) / 1490)) : Math.max(fit, S.vw / GW, S.vh / GH)) : near() * (S.확 = Math.min(큰배, Math.max(작은배(), S.확))); S.bar = bar; S.mid = S.over ? (top + S.vh - bar) / 2 : S.vh / 2; // 휴대폰 한눈에: 지도 전체 폭이 아니라 집 여덟 채 상자(가로 1490)가 화면에 꼭 들어오는 크기
  document.body.style.setProperty('--k', Math.max(1, S.Z)); $('b-size').hidden = S.over || Math.abs(S.확 - 1) < 0.005; S.머리 = $('top').getBoundingClientRect().right + 8; S.챗 = null;
}
function 크게(배, x, y) { // 마을 그림만 배만큼 키우고 줄임. 화면 자리 (x, y) 에 보이던 땅은 그 자리에 둠
  if (S.zone || 주민.대화중()) return;
  const o = origin(), z = S.Z, 땅 = [(x - o[0]) / z, (y - o[1]) / z];
  if (S.over) { if (배 <= 1) return; view(false); S.확 = z / near(); } // 한눈에 보다가 키우면 가까이 보기로
  S.확 *= 배; size(); pan(땅[0] + (S.vw / 2 - x) / S.Z, 땅[1] + (S.vh / 2 - y) / S.Z); S.o = origin();
}
// 카메라 세로 끝. 세로가 600 미만인 휴대폰(작은 폰·눕힌 폰)은 안내 상자가 화면 아래쪽을 크게 덮어 아래쪽 집(경영관리실·우체통)이 통째로 가려지므로, 걸어 내려가면 마을을 안내 상자 높이만큼만 위로 밀어 올림. 세로 600 이상은 그대로
function 세로(v, hh) {
  const m = 주민.여백(), a = hh - m, b = MH - hh + m, 밀기 = S.vh < 600 && !S.over ? Math.max(0, S.vh - S.box.top) / S.Z : 0, 가운데 = (a + b) / 2;
  return a > b ? Math.min(가운데 + 밀기, Math.max(가운데, v)) : Math.min(b + 밀기, Math.max(a, v));
}
function origin() {
  const hw = S.vw / 2 / S.Z, hh = S.vh / 2 / S.Z, cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
  const px = (v) => Math.round(v * S.dpr) / S.dpr; // 화면 점에 맞춰 지도 끝과 밤색 칠 사이에 밝은 줄이 안 생기게
  if (S.mini) return [px(S.vw / 2 - 905 * S.Z), px(S.mid - 652 * S.Z)]; // 휴대폰 한눈에: 집 여덟 채 상자(x 162~1648, y 108~1196) 가운데에 맞춤
  if (S.over) return [px((S.vw - MW * S.Z) / 2), px(S.mid - (MH * S.Z) / 2)];
  return [S.vw / 2 - cl(S.cam[0], hw, MW - hw) * S.Z, S.vh / 2 - 세로(S.cam[1], hh) * S.Z].map((v) => Math.round(v * S.dpr) / S.dpr);
}
function draw(now) {
  누르는동안(now); 주민.움직임(now);
  if (S.zone) return 방안.그리기(now);
  const o = origin(), k = S.Z * S.dpr, t = still ? 0 : now; S.o = o;
  ctx.setTransform(k, 0, 0, k, o[0] * S.dpr, o[1] * S.dpr); const fill = (c) => { ctx.fillStyle = c; ctx.fillRect(-o[0] / S.Z, -o[1] / S.Z, S.vw / S.Z, S.vh / S.Z); }; // 지도 밖도 같은 풀밭
  fill(meadow); ctx.save(); ctx.imageSmoothingEnabled = k % 1 !== 0; ctx.imageSmoothingQuality = 'high'; // 정수배가 아니면 부드럽게 줄임(점이 들쭉날쭉 빠지지 않게)
  ctx.drawImage(ground, -E, -E);
  const live = [];
  live.push(...주민.목록(t));
  for (const [x, y] of P.연기 || []) live.push({ n: 'smoke', x: x + (Math.floor(t / 500) % 3), y: y - (Math.floor(t / 350) % 4), z: 9998 });
  const all = [...OBJ, ...live].sort((a, b) => a.z - b.z);
  for (const p of live) p.그림자?.();
  for (const p of all) p.그림 ? p.그림() : sprite(ctx, p.n, p.x, p.y, p.f);
  if (S.night) { // 밤: 온 마을을 짙은 밤색으로 곱하고, 창문·가로등 빛과 반딧불이만 다시 밝힘
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; const x0 = Math.round(o[0] * S.dpr), y0 = Math.round(o[1] * S.dpr), x1 = Math.round((o[0] + MW * S.Z) * S.dpr), y1 = Math.round((o[1] + MH * S.Z) * S.dpr); const N = (S.nightC ||= cnv(1, 1)), q = N.getContext('2d'); if (N.width !== cv.width || N.height !== cv.height) { N.width = cv.width; N.height = cv.height; }
    q.setTransform(1, 0, 0, 1, 0, 0); q.imageSmoothingEnabled = false; q.fillStyle = P.밤색; q.fillRect(0, 0, N.width, N.height); q.drawImage(lightC.h, x0, y0, x1 - x0, y1 - y0); q.setTransform(k, 0, 0, k, o[0] * S.dpr, o[1] * S.dpr); 주민.등불(q); // 사람과 꿀벌은 저마다 작은 등불을 든 것처럼 둘레 밤색을 옅게(두 모습이 똑같이)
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
  s.onload = s.onerror = () => { s.remove(); plateNums(); 주민.숫자바뀜(); if (S.zone) { fillRoom(S.zone); 방안.숫자바뀜(); } };
  document.head.append(s);
}
setInterval(reloadLive, 180_000);

// ───────── 이름표(누르면 그 집 안으로) ─────────
const made = {};
for (const [rid, d] of Object.entries(P.방)) { const b = el('button', 'plate', V.b[rid].name); b.type = 'button'; b.append(el('small')); 단추누름(b, rid, () => 주민.집가기(rid)); $('hot').append(b); made[rid] = [b, d]; }
for (const [name, x, y] of P.빈땅) { const b = el('span', 'plate lot', `${name} 자리`); b.append(el('small', '', '짓는 중인 빈 땅')); $('hot').append(b); made[name] = [b, { 이름표: [x, y] }]; } // 계열사가 들어설 빈 땅: 덜 된 집이 아니라 공사 팻말
if (window.소식함) { const b = el('button', 'plate box', window.소식함.이름); b.type = 'button'; 단추누름(b, null, () => { 소식연때 = performance.now(); window.소식함.열기(b); }); $('hot').append(b); made.소식함 = [b, { 이름표: [430, 1037], 누름: [415, 1037, 445, 1076] }]; } // 우체국 옆 우체통(소식함.js)
function plateNums() { for (const [rid, [b]] of Object.entries(made)) if (P.방[rid]) { const s = b.lastChild, v = plateText(rid); if (s.textContent !== v) { s.textContent = v; b._w = b._h = 0; } b.setAttribute('aria-label', `${V.b[rid].name}${v ? ', 오늘 ' + v : ''}. 누르면 집 안으로`); } }
plateNums();
function plates(o) {
  if (!S.챗) { const r = document.querySelector('#chat .open')?.getBoundingClientRect(); if (r?.width) S.챗 = r; } // 「방문자 채팅」 단추 자리: 집 이름표가 그 뒤에 비치지 않게 아래로 비킴
  const put = S.챗 ? [[S.챗.left, S.챗.top, S.챗.width, S.챗.height]] : [], list = Object.values(made).sort((p, q) => p[1].이름표[1] - q[1].이름표[1]);
  for (const [b, d] of list) {
    const [x, y] = d.이름표, w = (b._w ||= b.offsetWidth), h = (b._h ||= b.offsetHeight), R = d.누름 || [x - 60, y, x + 60, y + 60]; // 지붕이 화면 위로 잘리면 이름표는 집 옆 가운데 높이에(지붕을 덮거나 집 앞 길의 임원을 가리지 않게)
    let X = Math.min(Math.max(o[0] + x * S.Z - w / 2, 4), S.vw - w - 4), Y = o[1] + y * S.Z - h - 2;
    if (Y < (X < S.머리 ? 62 : 8)) { const r = o[0] + R[2] * S.Z + 4, m = Math.max(8, o[1] + ((R[1] + R[3]) / 2) * S.Z - h / 2); X = r + w < S.vw - 4 && !(m < S.box.bottom + 4 && m + h > S.box.top - 4 && r + w > S.box.left - 4 && r < S.box.right + 4) ? r : Math.max(4, o[0] + R[0] * S.Z - w - 4); Y = X < S.머리 ? Math.max(62, m) : m; }
    const cut = (p, q, r, t) => Math.max(0, Math.min(o[0] + R[2] * S.Z, r) - Math.max(o[0] + R[0] * S.Z, p)) * Math.max(0, Math.min(o[1] + R[3] * S.Z, t) - Math.max(o[1] + R[1] * S.Z, q)), seen = (cut(0, 0, S.vw, S.vh) - (S.over ? 0 : cut(S.box.left, S.box.top, S.box.right, S.box.bottom))) / ((R[2] - R[0]) * (R[3] - R[1]) * S.Z * S.Z); // 집이 판·화면 끝에 반 넘게 가리면 이름표도 숨김
    let on = S.labels && seen > 0.6 && o[0] + R[2] * S.Z > 24 && o[0] + R[0] * S.Z < S.vw - 24 && o[1] + R[3] * S.Z > 60 && Y + h < S.vh - 28 && !(Y + h > S.box.top - 4 && Y < S.box.bottom + 4 && X < S.box.right + 4 && X + w > S.box.left - 4) && !(S.mini && b.classList.contains('lot'));
    if (on) { for (const [a, c, e, f] of put) if (X < a + e + 2 && X + w + 2 > a && Y < c + f + 2 && Y + h + 2 > c) Y = c + f + 2; on = Y + h < S.vh - 28 && !(Y + h > S.box.top - 4 && Y < S.box.bottom + 4 && X < S.box.right + 4 && X + w > S.box.left - 4); if (on) put.push([X, Y, w, h]); } // 겹치면 아래로, 밀려서 화면 끝·안내판에 걸리면 숨김
    b._x = X; b._y = Y; b.style.visibility = on ? '' : 'hidden'; b.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`;
  }
}

// ───────── 방 안 ─────────
// 집을 누르면 손님이 문 앞까지 걸어간 뒤 방 안(문 앞이면 바로). 「나가기」는 늘 왼쪽 위 같은 자리, Esc 도 나감.
const room = $('room'), MAP_LABEL = cv.getAttribute('aria-label');
function act(text, href, cls) { const a = el('a', 'act ' + cls, text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
function fillRoom(rid) {
  const b = V.b[rid], e = EXEC[rid], acts = $('room-acts'), nums = $('room-nums'), L = window.VILLAGE_LIVE;
  $('room-h').textContent = b.name;
  acts.replaceChildren(); nums.replaceChildren(); $('room-at').hidden = $('room-rule').hidden = nums.hidden = !e;
  if (e) {
    const n = NUM(rid), m = e.made[0];
    const job = n?.job && n.job !== '확인 안 됨' ? n.job : '';
    $('room-sub').textContent = `${e.name} · ${e.title}`; $('room-job').textContent = job ? `지금 하는 일: ${job}` : e.job;
    for (const [k, v] of [['오늘 결재', cnt(n?.ok)], ['오늘 반려', cnt(n?.no)]]) if (v) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); nums.append(d); } // 못 읽은 줄은 숨김
    nums.hidden = !nums.children.length;
    const at = L && new Date(L.at);
    $('room-at').textContent = at ? `${at.getMonth() + 1}월 ${at.getDate()}일 ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')} 기준${V.liveNote ? ' · ' + V.liveNote : ''}` : '숫자를 아직 못 읽었어요';
    acts.append(act(`${e.name}에게 물어보기`, V.ask, 'main'));
    if (m) acts.append(act(`대표작 ${m.name} 보기`, m.url, 'sec'));
  } else if (rid === 'post') {
    $('room-sub').textContent = '몽글비제작소에 편지를 남기는 곳'; $('room-job').textContent = '궁금한 것을 남기면 카카오톡으로 답해요';
    acts.append(act('몽글비제작소에 물어보기', V.ask, 'main'));
  } else {
    $('room-sub').textContent = '앱과 장난감을 모아 둔 곳'; $('room-job').textContent = '모두 몽글비제작소가 만들었어요';
    acts.append(act('홈페이지에서 앱 보기', V.apps, 'main'));
  }
}
function enter(rid) {
  주민.끝(false); 누른 = null;
  S.zone = rid; $('room-more').open = !EXEC[rid]; fillRoom(rid); // 임원이 없는 두 집은 물어보기·앱 보기 단추가 바로 보이게
  document.body.classList.add('inroom'); room.hidden = false; $('room-hint').hidden = !방안.안내();
  cv.setAttribute('aria-label', `${V.b[rid].name} 안. 바닥을 누르거나 화살표 키로 걸어 다녀요`); cv.style.cursor = 'pointer';
  방안.들어감(rid); $('room-h').focus();
}
function leave() {
  if (!S.zone) return;
  const [b, d] = made[S.zone]; S.zone = null; 누른 = null; 방안.나감(); cv.setAttribute('aria-label', MAP_LABEL);
  document.body.classList.remove('inroom'); room.hidden = true; size();
  if (!S.over && b.style.visibility) S.cam = [...d.이름표]; // 화면 밖 집이면 그 집으로 옮겨 줌
  draw(0); b.focus({ preventScroll: true });
}
$('room-more').addEventListener('toggle', 방안.크기);

// ───────── 입력 ─────────
function hit(e) { if (!S.o) return null; /* 그림이 오기 전 */ const x = (e.clientX - S.o[0]) / S.Z, y = (e.clientY - S.o[1]) / S.Z; for (const [rid, d] of Object.entries(P.방)) { const [a, b, c, f] = d.누름; if (x >= a && x <= c && y >= b && y <= f) return rid; } return null; }
const pan = (x, y) => { const hw = S.vw / 2 / S.Z, hh = S.vh / 2 / S.Z, cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v))); S.cam = [cl(x, hw, MW - hw), 세로(y, hh)]; };
// 한 손가락(왼쪽 단추)은 걷기만: 짧게 누르면 그곳까지, 누르고 있으면 그쪽으로 계속(움직이면 따라감). 두 손가락은 마을 키우기·줄이기와 둘러보기. 휠도 키우기·줄이기
const 손 = new Map(); let 땅때 = -1e9, 갈집 = null, 누른 = null, 벌림 = null, 벌림끝 = -1e9; // 닿아 있는 손가락들, 땅이나 집을 마지막에 누른 때와 그 집·화면 자리(땅이면 null), 걷기로 쓰는 하나, 두 손가락 상태
const 적음 = (때, 집) => { 땅때 = 때; 갈집 = 집; };
const 걷자 = (x, y, 때) => { if (!S.o) return; if (S.zone) return 방안.누름(x, y); 적음(때, null); /* 처리된 때가 아니라 실제로 누른 때: 화면이 느려도 간격이 맞음 */ 주민.가기((x - S.o[0]) / S.Z, (y - S.o[1]) / S.Z); };
const 막눌림 = (때) => 때 - 땅때 < 700; // 앞 누름에서 0.7초 안이면 막 누르는 중
const 집으로 = (집, 때, x, y) => { 적음(때, { 집, x, y }); 주민.집가기(집); };
// 누름이 무엇인지는 손가락이 닿은 순간 정함(빨리 이어 누르면 다음 누름이 앞 누름의 click 보다 먼저 올 수 있음). 막 누르다 눌린 집은 땅으로 보되, 앞에 정한 집을 또 누르거나 같은 자리(24점 안)를 톡톡 누르면 그 집: 첫 누름에 화면이 움직여 밑에 딴것이 와도 들어가게
const 정함 = (e, 집) => {
  if (갈집 && e.timeStamp - 땅때 < 톡톡 && Math.hypot(e.clientX - 갈집.x, e.clientY - 갈집.y) < 24) return { 막: true, 집: 갈집.집 }; // 천천히 두 번 톡톡도 그 집
  const 막 = 막눌림(e.timeStamp); return { 막, 집: !막 ? 집 : 갈집?.집 === 집 ? 집 : null };
};
// 막 열린 창(대화·소식함)에 닿은 이어 누름인지: 열리고 0.5초 안이거나, 창을 연 그 자리를 또 톡톡 누른 것. 자판은 여기로 안 옴
const 톡톡 = 900; let 앞누름 = null, 이누름 = null; // 톡톡: 같은 자리를 두 번 누른 것으로 보는 사이(밀리초). 마지막 두 누름의 때와 화면 자리
const 연누름 = (연때) => !!이누름 && (이누름.때 - 연때 < 500 || (!!앞누름 && 앞누름.때 <= 연때 && 이누름.때 - 앞누름.때 < 톡톡 && Math.hypot(이누름.x - 앞누름.x, 이누름.y - 앞누름.y) < 24));
addEventListener('pointerdown', (e) => { 앞누름 = 이누름; 이누름 = { 때: e.timeStamp, x: e.clientX, y: e.clientY }; }, true);
let 소식연때 = -1e9; // 우체통을 톡톡 누른 두 번째가 막 열린 소식 줄에 닿아 새 창이 열리지 않게
addEventListener('click', (e) => { if (e.detail && e.target.closest?.('#news') && 연누름(소식연때)) { e.preventDefault(); e.stopPropagation(); } }, true);
// 땅이나 안내 글처럼 단추가 아닌 곳은(채팅 판은 빼고) 닿기만 해도 막 누르는 중으로 침(떼는 신호가 안 와도, 안내 상자를 연달아 누르다 우체통·임원에 닿아도 안 열리게). 누른 자리 처리 뒤에 적음
addEventListener('pointerdown', (e) => { if (e.button) return; if (!S.zone && !e.target.closest?.('button,a,#talk,#news,#chat')) { 땅때 = Math.max(땅때, e.timeStamp); if (e.target !== cv) 갈집 = null; } });
function 단추누름(b, 집, 할일) { // 이름표는 그 집, 임원은 null. 할일: 쉬었다 누르거나 자판으로 골랐을 때
  let 눌 = null;
  b.addEventListener('pointerdown', (e) => {
    눌 = null; if (e.button || !e.isPrimary) return; /* 오른쪽 단추·두 번째 손가락은 셈에 안 넣음 */ if (document.elementFromPoint(e.clientX, e.clientY) === cv) return 그림판누름(e); // 안드로이드 크롬은 손끝 곁의 단추로 누름을 끌어옴: 실제로 닿은 곳이 그림판이면 그림판 누름
    눌 = 정함(e, 집); if (눌.막 || 집) 적음(e.timeStamp, 눌.집 && { 집: 눌.집, x: e.clientX, y: e.clientY });
  });
  b.addEventListener('pointercancel', () => { 눌 = null; });
  b.addEventListener('click', (e) => {
    const 앞 = 눌; 눌 = null; if (!e.detail) return 할일();
    if (!앞) { if (!막눌림(e.timeStamp)) 할일(); return; } // 그림판에서 시작해 이미 처리된 누름의 click 이 곁의 단추로 온 것은 버림
    if (앞.집) 집으로(앞.집, e.timeStamp, e.clientX, e.clientY); else if (앞.막) 걷자(e.clientX, e.clientY, e.timeStamp); else if (!주민.연바로()) 할일(); // 임원을 톡톡 누른 두 번째가 다시 그 임원에 닿으면 버림
  });
}
const 두손 = () => { const [a, b] = [...손.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
const 커져있음 = () => (window.visualViewport?.scale || 1) > 1.01; // 브라우저가 이미 화면을 키운 채: 두 손가락은 브라우저에 맡겨 되돌릴 수 있게
function 누르는동안(now) { // draw 가 매 프레임 부름
  if (!누른 || now - 누른.때 < 160) return; // 이보다 짧으면 뗄 때 처리(두 손가락의 첫 손가락에 걸음이 튀지 않게)
  if (누른.집) { if (!누른.감) { 누른.감 = true; 집으로(누른.집, now, 누른.x0, 누른.y0); } return; } // 집을 누른 채면 그 집으로
  if (now - 누른.앞 < 100) return; 누른.앞 = now; 누른.감 = true; 걷자(누른.x, 누른.y, now);
}
const 그림판누름 = (e) => { if (e.button || !e.isPrimary || 주민.연바로()) return; /* 임원을 톡톡 누른 두 번째가 땅에 닿아 막 연 대화를 닫지 않게 */ cv.setPointerCapture(e.pointerId); 누른 = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, 때: performance.now(), 앞: -1e9, 감: false, 집: S.zone ? null : 정함(e, hit(e)).집 }; };
cv.addEventListener('pointerdown', 그림판누름);
addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; if (e.isPrimary) 손.clear(); 손.set(e.pointerId, [e.clientX, e.clientY]); if (손.size > 1 && !커져있음()) { 누른 = null; 벌림 = 두손(); } });
addEventListener('pointermove', (e) => {
  if (손.has(e.pointerId)) 손.set(e.pointerId, [e.clientX, e.clientY]);
  if (벌림) { const g = 두손(), dx = g.x - 벌림.x, dy = g.y - 벌림.y; if (S.zone) 방안.끌기(dx, dy); else if (S.over) { if (g.d > 벌림.d * 1.08) 크게(g.d / 벌림.d, g.x, g.y); else return; } else if (!주민.대화중()) { pan(S.cam[0] - dx / S.Z, S.cam[1] - dy / S.Z); S.o = origin(); 크게(g.d / 벌림.d, g.x, g.y); } 벌림 = g; }
  else if (누른?.id === e.pointerId) { 누른.x = e.clientX; 누른.y = e.clientY; if (Math.hypot(e.clientX - 누른.x0, e.clientY - 누른.y0) > 12) 누른.집 = null; }
  else if (e.target === cv && !S.zone) cv.style.cursor = hit(e) ? 'pointer' : 'default';
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => {
  손.delete(e.pointerId); if (벌림) { 벌림끝 = performance.now(); 벌림 = 손.size > 1 ? 두손() : null; }
  if (누른?.id !== e.pointerId) return; const d = 누른; 누른 = null; if (n === 'pointercancel') return;
  if (!d.집) 걷자(e.clientX, e.clientY, e.timeStamp); else if (!d.감) 집으로(d.집, e.timeStamp, d.x0, d.y0); else 적음(e.timeStamp, { 집: d.집, x: d.x0, y: d.y0 }); // 마지막에 누른 곳까지. 집을 누르고 있었으면 뗀 때만 적음
});
addEventListener('blur', () => { 누른 = 벌림 = null; 손.clear(); });
addEventListener('click', (e) => { if (e.detail && performance.now() - 벌림끝 < 350) { e.preventDefault(); e.stopPropagation(); } }, true); // 두 손가락을 떼면서 단추가 눌리지 않게
addEventListener('wheel', (e) => {
  if (커져있음()) return; const 판 = e.target.closest?.('#room-panel,#talk,#bar'); if (e.ctrlKey || !판) e.preventDefault(); if (판) return;
  크게(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 16 : 1))) * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
}, { passive: false });
let 몸짓 = 1; // 맥 사파리는 트랙패드 핀치를 휠이 아니라 이것으로 알림(아이폰 손가락은 위에서 이미 다룸)
for (const n of ['gesturestart', 'gesturechange']) addEventListener(n, (e) => { if (커져있음()) return; e.preventDefault(); if (손.size) return; if (n === 'gesturechange') 크게(e.scale / 몸짓, e.clientX, e.clientY); 몸짓 = n === 'gesturestart' ? 1 : e.scale; }, { passive: false });
const 커짐표시 = () => document.documentElement.classList.toggle('bigger', 커져있음()); window.visualViewport?.addEventListener('resize', 커짐표시); 커짐표시();
$('b-size').addEventListener('click', () => { const c = origin(), 가운데 = [(S.vw / 2 - c[0]) / S.Z, (S.vh / 2 - c[1]) / S.Z]; S.확 = 1; size(); pan(...가운데); $('b-view').focus({ preventScroll: true }); }); // 단추가 사라지므로 초점은 바로 옆 일로
const view = (v) => { 주민.끝(false); S.over = v; $('b-view').textContent = v ? '가까이 보기' : '마을 한눈에'; size(); };
const tint = () => { document.body.classList.toggle('night', S.night); $('b-time').textContent = S.night ? '낮으로' : '밤으로'; };
$('b-exit').addEventListener('click', leave);
addEventListener('keydown', (e) => { if (e.key === 'Escape') return 주민.끝() || leave(); if (S.zone) { if (방안.글쇠(e, true)) e.preventDefault(); return; } if (!S.over && !e.target.closest?.('a,button:not(.plate,.npc)') && 주민.글쇠(e, true)) e.preventDefault(); });
addEventListener('keyup', (e) => { 방안.글쇠(e, false); 주민.글쇠(e, false); });
$('b-view').addEventListener('click', () => view(!S.over)); $('b-time').addEventListener('click', () => { S.night = !S.night; tint(); }); addEventListener('resize', size);
if (V.home) $('b-home').href = V.home;
if (matchMedia('(hover: hover) and (min-width: 700px)').matches) $('room-hint').textContent = '바닥을 누르거나 화살표 키로 걸어요';

// ───────── 시작 ─────────
(async () => {
  [A, AL] = await Promise.all([img('img/조각.png'), img('img/조각-빛.png'), 사람그림.부르기(img), document.fonts.ready]);
  makeGround(); shadows(); lights(); 주민.시작(); tint(); view(S.over); if (Q.get('방') && P.방[Q.get('방')]) enter(Q.get('방'));
  const f = (n) => { draw(n); requestAnimationFrame(f); }; f(0); window.__ready = true; 방안.준비().catch(() => {}); // 방 그림은 마을이 뜬 뒤에 미리 부름
})().catch(() => { $('hint').textContent = '마을 그림을 못 불러왔어요. 새로 고침해 주세요'; $('acts').hidden = true; });
