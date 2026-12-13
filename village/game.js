// 몽글비 마을 구경판: 걷기 · 건물 · 임원 소개 · 문의(카카오톡 채널)만. 서버·대화·명령·회사 안 자료는 없음.
'use strict';
const V = window.VILLAGE;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const yeyo = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? '이에요' : '예요'); };
const iga = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? '이' : '가'); };
const SPEED = 60;
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const EXEC = Object.fromEntries(V.execs.map((e) => [e.rid, e]));

// ───────── 걷는 칸·길찾기 ─────────
const WK = V.walk, BITS = Uint8Array.from(atob(WK.bits), (c) => c.charCodeAt(0));
const npcCell = new Set();
for (const b of Object.values(V.b)) for (let j = 0; j < WK.h; j++) for (let i = 0; i < WK.w; i++) if (Math.hypot((i + 0.5) * WK.cell - b.npc[0], (j + 0.5) * WK.cell - b.npc[1]) < 9) npcCell.add(j * WK.w + i);
const freeCell = (i, j) => i >= 0 && j >= 0 && i < WK.w && j < WK.h && ((BITS[(j * WK.w + i) >> 3] >> ((j * WK.w + i) & 7)) & 1) === 1 && !npcCell.has(j * WK.w + i);
const freeAt = (x, y) => freeCell(Math.floor(x / WK.cell), Math.floor(y / WK.cell));
function nearestFree(x, y) {
  const i0 = Math.floor(x / WK.cell), j0 = Math.floor(y / WK.cell);
  for (let r = 0; r < 12; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (Math.max(Math.abs(di), Math.abs(dj)) === r && freeCell(i0 + di, j0 + dj)) return [i0 + di, j0 + dj];
  return null;
}
const clear = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2); for (let s = 1; s <= n; s++) if (!freeAt(ax + (bx - ax) * s / n, ay + (by - ay) * s / n)) return false; return true; };
function findPath(ax, ay, bx, by) { // 칸 너비 우선 찾기(8방향) → 곧게 보이는 데까지 펴기
  const s = nearestFree(ax, ay), t = nearestFree(bx, by);
  if (!s || !t) return null;
  const W = WK.w, prev = new Int32Array(W * WK.h).fill(-1), q = [s[1] * W + s[0]], goal = t[1] * W + t[0];
  prev[q[0]] = q[0];
  for (let h = 0; h < q.length && prev[goal] < 0; h++) {
    const c = q[h], i = c % W, j = (c - i) / W;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj, n = nj * W + ni;
      if (!freeCell(ni, nj) || prev[n] >= 0 || (di && dj && (!freeCell(i + di, j) || !freeCell(i, j + dj)))) continue;
      prev[n] = c; q.push(n);
    }
  }
  if (prev[goal] < 0) return null;
  const cells = []; for (let c = goal; ; c = prev[c]) { cells.push([(c % W + 0.5) * WK.cell, (Math.floor(c / W) + 0.5) * WK.cell]); if (prev[c] === c) break; }
  cells.reverse();
  const out = []; let from = [ax, ay];
  for (let k = 1; k < cells.length; k++) if (!clear(from[0], from[1], cells[k][0], cells[k][1])) { out.push(cells[k - 1]); from = cells[k - 1]; }
  out.push(cells[cells.length - 1]);
  return out;
}

// ───────── 상태·그림 ─────────
const S = {
  me: { x: V.plaza[0] - 4, y: V.plaza[1] - 49, path: null, then: null, face: 'f', flip: false, t: 0 },
  cam: { x: 0, y: 0 }, home: true, Z: 3, vw: 0, vh: 0, dpr: 1, over: false, bg: null, occ: [], spr: null, barH: 0,
};
const IMG = {};
const load = (n, f) => new Promise((ok) => { const i = new Image(); i.onload = () => { IMG[n] = i; ok(); }; i.onerror = ok; i.src = `img/${f}.png`; });
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function prepare() {
  S.bg = IMG.map; S.spr = IMG.spr;
  S.occ = V.occ.map((o) => { // 사람 뒤에 오는 건물·나무 조각: 지도에서 오려 가림판 모양으로 깎음
    const [mx, my, w, h] = o.m, c = cnv(w, h), g = c.getContext('2d');
    g.drawImage(IMG.map, o.x, o.y, w, h, 0, 0, w, h);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(IMG.occ, mx, my, w, h, 0, 0, w, h);
    return { ...o, c, w, h };
  });
}

// ───────── 화면·카메라 ─────────
const cv = $('cv'), ctx = cv.getContext('2d');
// 한눈에: 지도 액자 + 「마을 안내」 판을 남는 자리(넓은 화면은 옆, 좁은 화면은 아래)에 함께 놓음
const guide = $('guide'), GAP = 24, FR = 10;
function overview() {
  const [mw, mh] = V.map, top = $('top').getBoundingClientRect().bottom + 16, bot = S.vh - S.barH - 16, aw = S.vw - 2 * GAP, ah = bot - top;
  const fit = (w, h) => Math.min((w - 2 * FR) / mw, (h - 2 * FR) / mh);
  guide.hidden = false; guide.style.maxHeight = '';
  guide.style.width = '280px'; const sideH = guide.offsetHeight;
  const bw = Math.min(aw, 640); guide.style.width = bw + 'px'; const belowH = guide.offsetHeight;
  const zs = sideH <= ah ? fit(aw - 280 - GAP, ah) : 0, zb = fit(aw, ah - belowH - GAP);
  const room = Math.max(zs, zb) >= 0.5, side = !room || zs >= zb; // 자리가 모자라면(폰 가로) 작은 지도 + 옆에 스크롤되는 안내 판, 지도 위 이름표·누르는 자리는 숨김
  S.tight = !room;
  if (S.tight) guide.style.maxHeight = ah + 'px';
  const Z = room ? Math.max(zs, zb) : fit(aw - 280 - GAP, ah), w = mw * Z + 2 * FR, h = mh * Z + 2 * FR;
  let mx, my, gx, gy;
  if (side) { const sw = S.tight ? Math.min(560, aw - w - GAP) : 280; guide.style.width = sw + 'px'; const gw = w + GAP + sw; mx = (S.vw - gw) / 2; my = top + (ah - h) / 2; gx = mx + w + GAP; gy = top + Math.max(0, (ah - guide.offsetHeight) / 2); }
  else { guide.style.width = bw + 'px'; const gh = h + GAP + belowH; mx = (S.vw - w) / 2; my = top + (ah - gh) / 2; gx = (S.vw - bw) / 2; gy = my + h + GAP; }
  guide.style.transform = `translate(${Math.round(gx)}px,${Math.round(gy)}px)`;
  S.Z = Z; S.ov = { x: Math.round((mx + FR) * S.dpr) / S.dpr, y: Math.round((my + FR) * S.dpr) / S.dpr };
}
function resize() {
  S.vw = innerWidth; S.vh = innerHeight; S.dpr = Math.max(1, Math.round(devicePixelRatio || 1));
  cv.width = S.vw * S.dpr; cv.height = S.vh * S.dpr; cv.style.width = S.vw + 'px'; cv.style.height = S.vh + 'px';
  S.barH = S.vh - $('bar').getBoundingClientRect().top;
  if (S.over) { overview(); const t = $('hint').textContent; viewText(); if ($('hint').textContent !== t) { S.barH = S.vh - $('bar').getBoundingClientRect().top; overview(); } } // 좁은 화면 여부에 따라 안내 문구가 바뀌면 아래 판 높이를 다시 잼
  else { guide.hidden = true; S.tight = false; S.Z = Math.max(2, Math.floor(S.vh / 320), Math.ceil(S.vw / V.map[0])); } // 가까이 보기는 지도가 화면 너비를 늘 채움(지도 밖 빈 곳 없음)
}
function origin() {
  if (S.over) return S.ov;
  const Z = S.Z, [mw, mh] = V.map, hw = S.vw / 2 / Z, hh = (S.vh - S.barH) / 2 / Z;
  const cx = mw <= 2 * hw ? mw / 2 : Math.max(hw, Math.min(mw - hw, S.cam.x));
  const cy = mh <= 2 * hh ? mh / 2 : Math.max(hh, Math.min(mh - hh, S.cam.y));
  return { x: Math.round((S.vw / 2 - cx * Z) * S.dpr) / S.dpr, y: Math.round(((S.vh - S.barH) / 2 - cy * Z) * S.dpr) / S.dpr };
}
const toScreen = (x, y, o = origin()) => ({ x: o.x + x * S.Z, y: o.y + y * S.Z });
const toMap = (sx, sy, o = origin()) => ({ x: (sx - o.x) / S.Z, y: (sy - o.y) / S.Z });

// ───────── 걷기 ─────────
function walkTo(x, y, then = null) {
  const p = findPath(S.me.x, S.me.y, x, y);
  if (!p) return;
  S.me.path = p; S.me.then = then; S.home = false; S.look = null;
}
// 처음 자리(걷기 전): 아래 판 위 보이는 칸에 부사장 방 문·콩콩이까지 들어오게 카메라를 내림
function camY() {
  const y = S.me.y - 17, v = V.b.vp;
  if (!S.home || !v) return y;
  const hh = (S.vh - S.barH) / 2 / S.Z;
  return Math.max(y, Math.min(Math.max(v.npc[1], v.door[1]) + 12 - hh, S.me.y - 36 + hh));
}
function step(dt) {
  const m = S.me;
  if (m.path?.length) {
    const [tx, ty] = m.path[0], dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), s = SPEED * dt;
    if (Math.abs(dy) > 0.3) m.face = dy < 0 ? 'b' : 'f';
    if (Math.abs(dx) > 0.3) m.flip = dx < 0;
    if (d <= s) { m.x = tx; m.y = ty; m.path.shift(); if (!m.path.length) { m.path = null; const t = m.then; m.then = null; if (t) t(); } }
    else { m.x += dx / d * s; m.y += dy / d * s; }
    m.t += dt;
  } else m.t = 0;
  const k = Math.min(1, dt * 6), L = S.look; // 카메라는 살짝 늦게 따라감. 키보드 초점이 지도 단추에 있으면 그쪽을 봄
  S.cam.x += ((L ? L[0] : m.x) - S.cam.x) * k; S.cam.y += ((L ? L[1] : camY()) - S.cam.y) * k;
}

// ───────── 그리기 ─────────
function sprite(name, x, y, flip = false) { // (x,y) = 발 가운데
  const r = V.spr[name]; if (!r || !S.spr) return null;
  const [sx, sy, w, h] = r, dx = Math.round(x - w / 2), dy = Math.round(y - h);
  if (flip) { ctx.save(); ctx.translate(dx + w, dy); ctx.scale(-1, 1); ctx.drawImage(S.spr, sx, sy, w, h, 0, 0, w, h); ctx.restore(); }
  else ctx.drawImage(S.spr, sx, sy, w, h, dx, dy, w, h);
  return { x: dx, y: dy, w, h };
}
const X0 = V.map[0] / 2;
const behind = (o, x, y) => (o.box ? !(y + (x - X0) / 2 > o.box[0] + o.box[2] || y - (x - X0) / 2 > o.box[1] + o.box[3]) : y < o.foot);
function people(now) {
  const out = [];
  for (const [rid, b] of Object.entries(V.b)) {
    if (!EXEC[rid]) continue;
    out.push({ rid, img: V.hat[rid] + (motion && Math.floor(now / 700 + rid.length) % 4 === 0 ? 2 : 0), x: b.npc[0], y: b.npc[1], flip: b.side === 'R' });
  }
  const m = S.me, fr = m.t > 0 ? 1 + Math.floor(m.t * 8) % 4 : 0;
  out.push({ img: 'guest' + (m.face === 'b' ? 'b' : '') + fr, x: m.x, y: m.y, flip: m.flip });
  for (let n = 0; n < 2; n++) { const a = (motion ? now / 900 : 0) + n * Math.PI; out.push({ deco: 1, img: 'mem' + (Math.floor(now / 120 + n) % 3), x: V.hive[0] + Math.cos(a) * 14, y: V.hive[1] + Math.sin(a) * 5, flip: Math.cos(a) < 0 }); }
  return out.sort((a, b) => a.y - b.y);
}
function draw(now) {
  const o = origin();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#3a2414'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (S.over) { // 한눈에: 지도를 나무판 액자에 끼운 모양(아래 판·제목 판과 같은 나무색)
    const d = S.dpr, x = o.x * d, y = o.y * d, w = V.map[0] * S.Z * d, h = V.map[1] * S.Z * d, f = FR * d, e = 2 * d;
    ctx.fillStyle = '#2b1d12'; ctx.fillRect(x - f, y - f, w + 2 * f, h + 2 * f);
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - f + e, y - f + e, w + 2 * f - 2 * e, h + 2 * f - 2 * e);
  }
  ctx.setTransform(S.Z * S.dpr, 0, 0, S.Z * S.dpr, o.x * S.dpr, o.y * S.dpr);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(S.bg, 0, 0);
  const ps = people(now);
  for (const p of ps) {
    if (p.deco) { sprite(p.img, p.x, p.y - 16, p.flip); continue; }
    ctx.fillStyle = 'rgba(20,26,51,.35)'; ctx.fillRect(Math.round(p.x - 6), Math.round(p.y - 1), 12, 2);
    p.r = sprite(p.img, p.x, p.y, p.flip);
  }
  for (const p of ps) { // 뒤에 선 사람 위로 건물·나무를 다시 덮음
    if (!p.r) continue;
    for (const oc of S.occ) {
      if (oc.x > p.r.x + p.r.w || oc.x + oc.w < p.r.x || oc.y > p.r.y + p.r.h || oc.y + oc.h < p.r.y || !behind(oc, p.x, p.y)) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(p.r.x, p.r.y, p.r.w, p.r.h); ctx.clip(); ctx.drawImage(oc.c, oc.x, oc.y); ctx.restore();
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  layout(o);
}

// ───────── 누르는 자리(단추)·이름표 ─────────
const hot = $('hot'), hots = new Map();
function hotBtn(id, label, act, at) {
  let b = hots.get(id);
  if (!b) { b = el('button', 'hot'); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', (e) => { e.stopPropagation(); act(); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { S.over = false; viewText(); resize(); S.look = [at[0], at[1] - 20]; } }); hot.append(b); hots.set(id, b); }
  return b;
}
function plate(id, text) { let p = hots.get(id); if (!p) { p = el('span', 'plate', text); p.setAttribute('aria-hidden', 'true'); hot.append(p); hots.set(id, p); } return p; }
const put = (b, x, y, w, h) => { b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; b.style.width = Math.round(w) + 'px'; b.style.height = Math.round(h) + 'px'; };
function layout(o) {
  for (const [rid, b] of Object.entries(V.b)) {
    const d = S.over ? toScreen((b.door[0] + b.label[0]) / 2, (b.door[1] + b.label[1]) / 2, o) : toScreen(b.door[0], b.door[1] - 6, o), w = S.over && S.Z < 0.6 ? 44 : Math.max(56, 14 * S.Z), n = toScreen(b.npc[0], b.npc[1], o); // 아주 작은 한눈에(폰 가로)는 44px. 한눈에서는 건물 한가운데를 누름(문끼리 너무 가까움)
    const mid = EXEC[rid] && !S.over ? (n.x + d.x) / 2 : null; // 문 옆 임원과는 가운데 선에서 나눔
    let dl = mid !== null && n.x < d.x ? Math.max(d.x - w / 2, mid) : d.x - w / 2, dr = mid !== null && n.x > d.x ? Math.min(d.x + w / 2, mid) : d.x + w / 2;
    if (dr - dl < 44) { if (mid !== null && n.x < d.x) dr = dl + 44; else dl = dr - 44; } // 누르는 자리는 44px 이상(임원 반대쪽으로 넓힘)
    if (d.x > 0 && d.x < S.vw) { const k = Math.max(0, -dl) - Math.max(0, dr - S.vw); dl += k; dr += k; } // 화면 끝에 걸친 문은 화면 안으로 밀어 넣음
    const db = hotBtn('door-' + rid, `${b.name}. 누르면 건물 소개`, () => openPlace(rid), b.door);
    put(db, dl, d.y - w / 2, dr - dl, w);
    const lp = toScreen(b.label[0], b.label[1], o), pl = plate('plate-' + rid, b.name), pw = pl.offsetWidth, ph = pl.offsetHeight;
    const T = $('top').getBoundingClientRect(), vis = d.x > 0 && d.x < S.vw && d.y > 0 && d.y < S.vh - S.barH; // 건물이 화면에 있으면 이름표를 화면 안으로 붙여 보임
    let lx = Math.min(Math.max(lp.x - pw / 2, 4), S.vw - pw - 4), ly = Math.min(Math.max(lp.y - ph, 4), S.vh - S.barH - ph - 4);
    if (lx < T.right && ly < T.bottom) ly = Math.max(ly, T.bottom + 4); // 제목 판과 겹치면 그 아래로
    pl.style.transform = `translate(${Math.round(lx)}px,${Math.round(ly)}px)`;
    pl.style.visibility = vis && !S.tight ? '' : 'hidden'; db.hidden = !vis || S.tight; // 화면 밖 건물은 이름표·누르는 자리 모두 없음
    const nb = hots.get('npc-' + rid); if (nb) nb.hidden = S.over;
    if (!EXEC[rid] || S.over) continue; // 한눈에서는 건물만 누름(임원은 건물 카드·마을 안내에서 만남)
    const e = EXEC[rid], nw = Math.max(48, 26 * S.Z), nh = Math.max(56, 34 * S.Z);
    let l = n.x - nw / 2, r = n.x + nw / 2;
    if (n.x < d.x) { r = Math.min(r, mid); l = Math.min(l, r - 48); } else { l = Math.max(l, mid); r = Math.max(r, l + 48); }
    const nbt = hotBtn('npc-' + rid, `${e.name} ${e.title}. 누르면 소개`, () => meet(rid), b.npc);
    put(nbt, l, n.y - nh, r - l, nh); nbt.hidden = n.x < 0 || n.x > S.vw || n.y - nh / 2 < 0 || n.y - nh / 2 > S.vh - S.barH; // 몸이 화면 밖인 임원은 단추 조각을 남기지 않음
  }
}

// ───────── 소개 카드 ─────────
const card = $('card'), inner = $('card-in');
function faceOf(name) { const c = cnv(28, 36), r = V.spr[name], g = c.getContext('2d'); if (r && S.spr) g.drawImage(S.spr, r[0], r[1], r[2], r[3], Math.round((28 - r[2]) / 2), 36 - r[3], r[2], r[3]); c.className = 'face'; c.setAttribute('aria-hidden', 'true'); return c; }
function head(title, sub, face) {
  const h = el('header'); if (face) h.append(face);
  const w = el('div', 'who'), h2 = el('h2', '', title); h2.id = 'card-h'; h2.tabIndex = -1; w.append(h2); if (sub) w.append(el('p', 'sub', sub));
  const x = el('button', 'x', '닫기'); x.type = 'button'; x.addEventListener('click', () => card.close());
  h.append(w, x); return h;
}
const row = (t, ...kids) => { const s = el('section'); s.append(el('h3', '', t), ...kids); return s; };
const link = (text, href, cls) => { const a = el('a', 'act ' + cls, text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
function show(...kids) { inner.replaceChildren(...kids); if (!card.open) card.showModal(); inner.querySelector('h2')?.focus?.(); }
function openExec(rid) {
  const e = EXEC[rid], b = V.b[rid], m = e.made[0], mk = el('div');
  if (m) mk.append(el('p', 'line', `${m.name} · ${m.kind}`));
  const acts = el('div', 'acts');
  acts.append(link(`${e.name}에게 물어보기`, V.ask, 'main'));
  if (m) acts.append(link('대표작 보기', m.url, 'sec'));
  show(head(e.name, `${e.title} · ${b.name}`, faceOf(V.hat[rid] + '0')), el('p', 'intro', `저는 ${e.title} ${yeyo(e.name)}`), row('맡은 일', el('p', 'line', e.job)), ...(m ? [row('대표작', mk)] : []), acts,
    el('p', 'note', '몽글비제작소 카카오톡 채널 대화로 이어져요'));
}
function openPlace(rid) {
  const b = V.b[rid], e = EXEC[rid], acts = el('div', 'acts');
  if (e) {
    const go = el('button', 'act main', `${e.name} 만나러 가기`); go.type = 'button'; go.addEventListener('click', () => { card.close(); meet(rid); });
    acts.append(go);
    show(head(b.name, `${e.title} ${iga(e.name)} 있는 곳`), el('p', 'intro', e.job), acts);
  } else if (rid === 'post') {
    acts.append(link('몽글비제작소에 물어보기', V.ask, 'main'));
    show(head(b.name, '몽글비제작소에 편지를 남기는 곳'), el('p', 'intro', '궁금한 것을 남기면 카카오톡 채널 대화로 답해요'), acts);
  } else {
    acts.append(link('홈페이지에서 앱 보기', V.apps, 'main'));
    show(head(b.name, '몽글비제작소가 만든 것들'), el('p', 'intro', '몽글비제작소에서 만든 앱과 장난감을 모아 둔 곳이에요'), acts);
  }
}
function meet(rid) { // 카드는 바로 열고, 손님 캐릭터는 임원 옆으로 걸어감
  openExec(rid);
  const b = V.b[rid]; walkTo(b.npc[0] + (b.side === 'R' ? 24 : -24), b.npc[1] + 4);
}
card.addEventListener('click', (e) => { if (e.target === card) card.close(); }); // 카드 밖(뒤 그림자)을 누르면 닫힘

// ───────── 입력 ─────────
cv.addEventListener('pointerup', (e) => {
  if (card.open) return;
  const p = toMap(e.clientX, e.clientY);
  if (S.over) { S.over = false; viewText(); resize(); S.me.x = S.cam.x = p.x; S.me.y = p.y; const f = nearestFree(p.x, p.y); if (f) { S.me.x = (f[0] + 0.5) * WK.cell; S.me.y = (f[1] + 0.5) * WK.cell; } S.home = false; S.cam.y = S.me.y - 17; viewText(); return; }
  walkTo(p.x, p.y);
});
for (const [rid, b] of Object.entries(V.b)) { // 마을 안내: 건물 바로 가기
  const e = EXEC[rid], x = el('button', '', b.name); x.type = 'button';
  if (e) x.append(el('span', '', e.name));
  x.addEventListener('click', () => openPlace(rid));
  $('guide-list').append(x);
}
const viewText = () => { $('b-view').textContent = S.over ? '가까이 보기' : '마을 한눈에'; $('hint').textContent = S.over ? (S.tight ? '마을 안내에서 건물을 고르면 소개를 볼 수 있어요. 땅을 누르면 그곳으로 가까이 가요' : '건물을 누르면 소개를 볼 수 있어요. 땅을 누르면 그곳으로 가까이 가요') : '땅을 누르면 걸어가요. 임원을 누르면 소개를 볼 수 있어요'; };
$('b-view').addEventListener('click', () => { S.over = !S.over; viewText(); resize(); });
$('b-home').href = V.home;
addEventListener('resize', resize);

// ───────── 시작 ─────────
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.over) step(dt);
  if (S.bg) draw(now);
  requestAnimationFrame(frame);
}
Promise.all([load('map', '마을'), load('occ', '가림'), load('spr', '낱그림')]).then(() => {
  prepare(); resize(); S.cam.x = S.me.x; S.cam.y = camY();
  requestAnimationFrame(frame);
  window.__ready = true;
});
