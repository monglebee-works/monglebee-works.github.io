// 집 안: 큰 방을 손님 캐릭터로 걸어 다닌다(바닥 누르기·누르고 있기·화살표 키, 두 손가락으로 끌면 둘러보기). 벽·가구·임원은 못 지나간다.
// 가구 자리는 방조각.js, 사람 그림은 사람그림.js. 화면 값(S·ctx·EXEC·NUM …)은 game.js 것을 쓴다.
// 작업자 움직임은 하나: 앉기 → 옆 서류 더미 다녀오기 → 앉기. 지금 하는 일이 없는 부서는 앉아만 있다.
'use strict';
window.방안 = (() => {
  const { 틀, 방 } = window.방자리, 조각표 = window.방조각, [OX, OY] = 틀.뒤모서리, [FA, FB] = 틀.바닥;
  const 빠르기 = 84, 작업걸음 = 40, 몸 = 6, 눈 = 8, 많아도 = 60; // 화면 점/초, 몸 반지름, 길 찾기 눈금, 서류를 쌓는 최대 장수(넘으면 숫자로만)
  const 칸A = Math.floor(FA / 눈), 칸B = Math.floor(FB / 눈), 이름표 = document.getElementById('room-tags');
  let 조각 = null, 다옴 = false, 바탕 = {}, R = null, rid = null, 나 = null, 일꾼 = [], 막 = [], 눌린 = new Set(), 앞때 = 0, 눈길 = [0, 0], 둘러봄 = false, 화면 = null, 깃발 = null, 걸음했나 = false, 다음 = 0, 탈 = false, 들어간번 = 0; // 들어간번: 같은 방에 다시 들어가도 옛 시도의 늦은 실패를 버림
  const 점 = (a, b) => [OX + a - b, OY + (a + b) / 2], 땅 = (x, y) => { const u = x - OX, v = (y - OY) * 2; return [(u + v) / 2, (v - u) / 2]; };

  // ───────── 막힘과 길 ─────────
  const 빈 = (a, b) => a >= 몸 + 3 && b >= 몸 + 3 && a <= FA - 몸 && b <= FB - 몸 && !막.some(([x, y, w, h]) => a > x - 몸 && a < x + w + 몸 && b > y - 몸 && b < y + h + 몸);
  const 곧게 = (p, q) => 빈(...q) && !막.some(([x, y, w, h]) => { // 선분이 몸 반지름만큼 넓힌 가구 네모를 지나는지(끝이 벽 안쪽이면 벽은 안 넘음)
    let t0 = 0, t1 = 1; for (const [s, d, l, r] of [[p[0], q[0] - p[0], x - 몸, x + w + 몸], [p[1], q[1] - p[1], y - 몸, y + h + 몸]]) { if (Math.abs(d) < 1e-9) { if (s <= l || s >= r) return false; continue; } const u = (l - s) / d, v = (r - s) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    return t1 - t0 > 1e-6;
  });
  function 길(p, q) { // 갈 수 있는 눈금을 모두 퍼뜨린 뒤 누른 곳에서 가장 가까운 눈금까지. 가구나 벽을 누르면 그 앞까지 감
    const 자리 = (i) => [(i % 칸A + 0.5) * 눈, (Math.floor(i / 칸A) + 0.5) * 눈], 온 = new Map(), 줄 = [];
    let s = -1, 멀 = Infinity; for (let i = 0; i < 칸A * 칸B; i++) { const c = 자리(i), d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < 멀 && 빈(...c) && (d < 1 || 곧게(p, c))) { 멀 = d; s = i; } }
    if (s < 0) return []; 온.set(s, -1); 줄.push(s);
    for (const i of 줄) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const A = i % 칸A + x, B = Math.floor(i / 칸A) + y, j = B * 칸A + A; if (A < 0 || B < 0 || A >= 칸A || B >= 칸B || 온.has(j) || !빈(...자리(j)) || (x && y && !(빈(...자리(j - y * 칸A)) && 빈(...자리(j - x))))) continue; 온.set(j, i); 줄.push(j); }
    let e = s, 가 = Infinity; for (const i of 줄) { const c = 자리(i), d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d < 가) { 가 = d; e = i; } }
    const r = []; for (let i = e; i >= 0; i = 온.get(i)) r.unshift(자리(i)); if (빈(...q) && 곧게(r.at(-1), q)) r.push(q);
    const o = []; let 곳 = p; while (r.length) { let k = r.length - 1; while (k > 0 && !곧게(곳, r[k])) k--; 곳 = r[k]; o.push(곳); r.splice(0, k + 1); } return o;
  }

  // ───────── 움직임 ─────────
  const 봄 = (w, da, db) => { const x = da - db, y = da + db; if (Math.abs(y) > 0.01) w.뒤 = y < 0; if (Math.abs(x) > 0.01) w.왼 = x < 0; };
  function 옮김(w, a, b) { const x = (a - w.a) - (b - w.b), y = ((a - w.a) + (b - w.b)) / 2; w.온 += Math.hypot(x, y); w.a = a; w.b = b; }
  function 나아감(w, 초, v) { // 화면에서 어느 쪽으로 가든 같은 빠르기로 보이게. 다 오면 true
    let 남 = 초 * v;
    while (w.길.length && 남 > 0) { const [a, b] = w.길[0], da = a - w.a, db = b - w.b, d = Math.hypot(da - db, (da + db) / 2); 봄(w, da, db); if (d <= 남) { 옮김(w, a, b); w.길.shift(); 남 -= d; } else { 옮김(w, w.a + da / d * 남, w.b + db / d * 남); 남 = 0; } }
    return !w.길.length;
  }
  const 쪽 = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function 내걸음(초) {
    let x = 0, y = 0; for (const k of 눌린) { x += 쪽[k][0]; y += 쪽[k][1]; }
    나.걷 = false;
    if (x || y) { // 화살표는 화면 방향. 벽이나 가구에 닿으면 옆으로 미끄러짐
      나.길 = []; 깃발 = null; const d = Math.hypot(x, y), X = x / d * 빠르기 * 초, Y = y / d * 빠르기 * 초, da = X / 2 + Y, db = Y - X / 2; 봄(나, da, db); 움직였음();
      for (const [p, q] of [[da, db], [da, 0], [0, db]]) if ((p || q) && 빈(나.a + p, 나.b + q)) { 옮김(나, 나.a + p, 나.b + q); 나.걷 = true; break; }
    } else if (나.길.length) { 나.걷 = !나아감(나, 초, 빠르기); if (!나.걷) 깃발 = null; }
  }
  const 움직였음 = () => { 둘러봄 = false; if (!걸음했나) { 걸음했나 = true; $('room-hint').hidden = true; } };
  const 바쁨 = () => { const 일 = NUM(rid)?.job; return !!일 && 일 !== '쉬는 중' && 일 !== '확인 안 됨'; };
  function 일꾼걸음(now, 초) {
    if (!일꾼.length || still) return;
    if (바쁨() && now > 다음 && 일꾼.every((w) => w.때 === '앉음')) { const w = 일꾼[Math.floor(Math.random() * 일꾼.length)]; w.때 = '일어섬'; w.t = now; }
    for (const w of 일꾼) {
      if (w.때 === '일어섬' && now - w.t > 450) { w.때 = '가기'; w.길 = [...w.갈길]; w.온 = 0; }
      else if (w.때 === '가기') { if (나아감(w, 초, 작업걸음)) { w.때 = '놓기'; w.t = now; w.뒤 = w.왼 = true; } }
      else if (w.때 === '놓기' && now - w.t > 900) { w.때 = '오기'; w.길 = [...w.갈길].reverse().slice(1).concat([w.자리]); w.온 = 0; }
      else if (w.때 === '오기') { if (나아감(w, 초, 작업걸음)) { w.때 = '앉는중'; w.t = now; } }
      else if (w.때 === '앉는중' && now - w.t > 450) { w.때 = '앉음'; 다음 = now + 2500 + Math.random() * 3500; }
    }
  }

  // ───────── 그리기 ─────────
  function 놓기(n, a, b, dy = 0) { const [x, y, w, h, ax, ay] = 조각표[n], [X, Y] = 점(a, b); ctx.drawImage(조각, x, y, w, h, Math.round(X) - ax, Math.round(Y) - ay - dy, w, h); }
  function 더미(a, b, n, 위) { // 한 건에 한 장. 다섯 장마다 조금씩 어긋나게
    const k = Math.max(0, Math.min(n, 많아도)); for (let i = 0; i < k; i++) { const s = Math.floor(i / 5), x = Math.round(h2(s, a) * 3) - 1, y = Math.round(h2(a, s) * 3) - 1; 놓기(i % 2 ? 'sheet1' : 'sheet0', a + 4 + x, b + 4 + y, 13 + i); }
    if (k) { const s = Math.floor((k - 1) / 5); 놓기(위, a + 4 + Math.round(h2(s, a) * 3) - 1, b + 4 + Math.round(h2(a, s) * 3) - 1, 13 + k); }
  }
  function 사람(이름, i, w, 줄, 칸, dy = 0) { const [X, Y] = 점(w.a, w.b), x = Math.round(X), y = Math.round(Y); if (줄 < 4) { ctx.fillStyle = 'rgba(48,36,66,.26)'; ctx.beginPath(); ctx.ellipse(x - 2, y, 11, 4.5, 0, 0, 7); ctx.fill(); } 사람그림.그리기(ctx, 이름, i, 줄, 칸, x, y + dy); }
  const { 걷칸, 줄번, 일칸, 손님모습 } = 사람그림;
  function 일꾼그림(w, i, now) {
    const 앉 = 사람그림.앉은자리; let 칸 = 2;
    if (w.때 === '앉음') { if (바쁨() && !still) { const t = now + i * 730; 칸 = 일칸(t); } }
    else if (w.때 === '일어섬') 칸 = 3 + (now - w.t > 220 ? 1 : 0); else if (w.때 === '앉는중') 칸 = 4 - (now - w.t > 220 ? 1 : 0);
    else { 사람('작업자', i, w, 줄번(w), w.때 === '놓기' ? 0 : 걷칸(w.온, 작업걸음)); if (w.때 === '가기' && !w.뒤) { const [X, Y] = 점(w.a, w.b); ctx.fillStyle = '#5f6ab4'; ctx.fillRect(Math.round(X) - 5, Math.round(Y) - 16, 10, 8); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(X) - 4, Math.round(Y) - 15, 8, 6); } return; }
    사람('작업자', i, { a: w.a + 앉[0], b: w.b + 앉[1] }, 4, 칸);
  }
  // 작업자 없는 방의 임원: 책상에서 도장을 찍거나(부사장) 장부를 넘김(경영관리). 지금 하는 일이 없으면 그대로 둠
  const 일책상 = { vpdesk: '도장', admdesk: '넘김' }, 종이 = {};
  function 판(fa, fb, 바탕, 테) { // 바닥에 누운 종이 한 장(점 단위로 미리 그려 둠)
    const k = [fa, fb, 바탕, 테].join(); if (종이[k]) return 종이[k];
    const W = fa + fb + 2, H = Math.ceil((fa + fb) / 2) + 2, c = cnv(W, H), g = c.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x - (fb + 1), v = (y - 1) * 2, a = (u + v) / 2, b = (v - u) / 2; if (a < 0 || b < 0 || a >= fa || b >= fb) continue; g.fillStyle = a < 1 || b >= fb - 1 ? 테 : 바탕; g.fillRect(x, y, 1, 1); }
    return (종이[k] = [c, fb + 1, 1]);
  }
  const 판놓기 = (p, a, b, h) => { const [X, Y] = 점(a, b); ctx.drawImage(p[0], Math.round(X) - p[1], Math.round(Y) - p[2] - h); };
  const 숙임 = (now) => (EXEC[rid] && R.놓기.some(([n]) => 일책상[n]) && 바쁨() && !still && (now % 2600) > 700 && (now % 2600) < 1100 ? 1 : 0);
  function 책상일(n, a, b, now) {
    if (!일책상[n] || !바쁨()) return; const t = still ? 0 : now % 2600;
    if (일책상[n] === '도장') { // 새 종이 → 도장이 내려와 찍힘 → 붉은 자국 → 종이를 옆으로 밀고 다음 장
      const A = a + 12, B = b + 40, 밀림 = t > 1900 ? Math.min(12, Math.floor((t - 1900) / 60) * 2) : 0;
      if (t < 2400) { 판놓기(판(12, 10, '#fbf7ec', '#d9d2be'), A, B + 밀림, 26); if (t > 760) 판놓기(판(4, 4, '#cc3d48', '#a8323c'), A + 4, B + 3 + 밀림, 26); }
      const 들림 = t < 600 ? 8 : t < 760 ? 8 - Math.floor((t - 600) / 40) * 2 : t < 1000 ? 0 : 8, [X, Y] = 점(A + 6, B + 5); ctx.fillStyle = '#b0353f'; ctx.fillRect(Math.round(X) - 4, Math.round(Y) - 26 - 들림 - 3, 8, 3); ctx.fillStyle = '#9a6a3c'; ctx.fillRect(Math.round(X) - 1, Math.round(Y) - 26 - 들림 - 10, 3, 7); ctx.fillStyle = '#c08a52'; ctx.fillRect(Math.round(X) - 3, Math.round(Y) - 26 - 들림 - 13, 7, 4);
    } else { // 펼친 장부의 오른쪽 장이 들려 왼쪽으로 넘어감
      const 쪽 = [[14, 0], [10, 3], [6, 5], [2, 6], [-6, 5], [-10, 3], [-14, 0]], i = Math.floor((t - 1200) / 120);
      if (i < 0 || i >= 쪽.length) return; const [w, h] = 쪽[i]; 판놓기(판(16, Math.abs(w), '#fffdf6', '#c9c2ae'), a + 8, b + 41 + Math.min(0, w), 26 + h);
    }
  }
  // 앞뒤: 바닥 자리가 a나 b 쪽으로 완전히 뒤에 있으면 먼저 그림. 겹친 자리(의자와 앉은 이)는 가운데로 견줌
  const 뒤임 = (p, q) => { const x = p.a1 <= q.a0 || p.b1 <= q.b0, y = q.a1 <= p.a0 || q.b1 <= p.b0; return x === y ? p.a0 + p.a1 + p.b0 + p.b1 < q.a0 + q.a1 + q.b0 + q.b1 : x; };
  const 겹침 = (p, q) => p.a0 - p.b1 < q.a1 - q.b0 + 34 && q.a0 - q.b1 < p.a1 - p.b0 + 34;
  function 차례(l) { const r = [], 봤 = new Set(), 넣기 = (p) => { if (봤.has(p)) return; 봤.add(p); for (const q of l) if (q !== p && 겹침(p, q) && 뒤임(q, p)) 넣기(q); r.push(p); }; [...l].sort((p, q) => p.a0 + p.b0 - q.a0 - q.b0).forEach(넣기); return r; }
  function 크기() {
    const W = 틀.너비, H = 틀.높이 - 24, z = Math.max(1, Math.min(Math.round(S.vh * S.dpr / H), Math.floor(S.vw * S.dpr / 290))) / S.dpr; // 화면 점의 정수배라 도트가 고름
    const p = $('room-panel').getBoundingClientRect(), 좁 = S.vw < 700 && S.vh > 480;
    화면 = { z, W, H, 위: 좁 ? $('b-exit').getBoundingClientRect().bottom + 8 : 0, 아래: 좁 && p.top > S.vh * 0.4 ? p.top - 8 : S.vh, 맨위: 8 };
  }
  function 카메라(초) {
    const { z, W, H, 위, 아래, 맨위 } = 화면, [X, Y] = 점(나.a, 나.b), hw = S.vw / 2 / z, hh = (아래 - 위) / 2 / z, 안 = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
    if (!둘러봄) { const k = 초 === null || still ? 1 : 1 - Math.exp(-초 * 5); 눈길[0] += (X - 눈길[0]) * k; 눈길[1] += (Y - 24 - 눈길[1]) * k; }
    눈길 = [안(눈길[0], hw - 4, W - hw + 4), 안(눈길[1], 맨위 + hh - 4, 맨위 + H - hh + 4)];
    return [S.vw / 2 - 눈길[0] * z, (위 + 아래) / 2 - 눈길[1] * z].map((v) => Math.round(v * S.dpr) / S.dpr);
  }
  const 바탕이름 = () => (S.night ? '밤-' : '') + rid; // 밤 그림은 바닥에 햇빛이 없음
  let 원점 = [0, 0];
  function 그리기(now) {
    const 초 = Math.min(0.1, Math.max(0, (now - 앞때) / 1000)); 앞때 = now;
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); ctx.fillStyle = meadow; ctx.fillRect(0, 0, S.vw, S.vh); if (S.night) { ctx.fillStyle = 'rgba(50,60,120,.72)'; ctx.fillRect(0, 0, S.vw, S.vh); }
    if (!다옴 || !바탕[바탕이름()]) return; // 사람·가구·방 그림이 모두 온 뒤에만 그림
    이름표.hidden = false;
    내걸음(초); 일꾼걸음(now, 초); const o = 원점 = 카메라(초), k = 화면.z * S.dpr, e = EXEC[rid];
    ctx.setTransform(k, 0, 0, k, o[0] * S.dpr, o[1] * S.dpr); ctx.imageSmoothingEnabled = false; ctx.drawImage(바탕[바탕이름()], 0, 0);
    if (S.night) for (const [s, p] of R.창) s === 'L' ? 놓기('밤창L', 0, p, 46) : 놓기('밤창R', p, 0, 46);
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffc93c'; if (깃발) { const [x, y] = 점(...깃발); ctx.beginPath(); ctx.ellipse(x, y, 10, 5, 0, 0, 7); ctx.stroke(); }
    const l = 놓을것().map(([n, a, b]) => { const [, , , , , , fa, fb] = 조각표[n], 건 = n === 'tray_ok' ? 값('ok') : n === 'tray_wait' ? 대기장수() : null; return { a0: a, b0: b, a1: a + fa, b1: b + fb, 그림: () => { if (n === 'tray_wait') 판놓기(판(30, 34, 'rgba(58,40,70,.16)', 'rgba(58,40,70,.16)'), a - 4, b + 2, 0); // 바닥에 굽지 않은 받침 그림자
      놓기(n, a, b); 책상일(n, a, b, now); if (건) 더미(a, b, 건, n === 'tray_ok' ? 'top_ok' : 'top_wait'); } }; });
    const 몸통 = (w, 그림) => l.push({ a0: w.a - 4, b0: w.b - 4, a1: w.a + 4, b1: w.b + 4, 그림 });
    if (e && R.임원) { const [a, b] = R.임원, 숨 = !still && Math.floor(now / 700) % 4 === 0 ? -1 : 0; 몸통({ a, b }, () => 사람(rid, 0, { a, b }, 0, 0, R.앉은임원 ? -3 + 숙임(now) : 숨)); }
    일꾼.forEach((w, i) => 몸통(w, () => 일꾼그림(w, i, now)));
    몸통(나, () => { const [x, y] = 점(나.a, 나.b); ctx.strokeStyle = '#ffc93c'; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 13, 6, 0, 0, 7); ctx.stroke(); 사람('손님', 손님모습, 나, 줄번(나), 나.걷 ? 걷칸(나.온, 빠르기) : 0); });
    for (const p of 차례(l)) p.그림();
    ctx.setTransform(1, 0, 0, 1, 0, 0); 이름표자리();
  }

  // ───────── 이름표(서류 더미·임원) ─────────
  const 값 = (k) => { const n = NUM(rid)?.[k]; return Number.isInteger(n) ? n : null; };
  const 대기높이 = { 조금: 4, 보통: 14, 많이: 34 }; // 대기 서류는 숫자 없이 세 단계(조금 1~10건·보통 11~30건·많이 31건 이상)로만 공개됨. 단계마다 쌓는 장수
  const 대기장수 = () => 대기높이[NUM(rid)?.wait] ?? null;
  const 놓을것 = () => R.놓기.filter(([n]) => n !== 'tray_wait' || 대기장수() !== null); // 대기 건수가 공개되기 전에는 빈 받침을 두지 않음
  function 이름표쓰기() { // 건수를 못 읽으면 숫자 줄 없이 이름만
    if (!R) return; 이름표.hidden = !다옴 || !바탕[바탕이름()]; 이름표.replaceChildren();
    const 달기 = (a, b, 글, 높, 건, cls) => { const t = el('span', cls, 글); if (건 !== null) t.append(el('b', '', `${건}건`)); t._at = [a, b, 높]; 이름표.append(t); };
    if (R.더미) { 달기(R.더미.ok[0] + 15, R.더미.ok[1] + 15, '결재한 것', 20 + Math.min(값('ok') ?? 0, 많아도), 값('ok'), 'tag'); if (대기장수() !== null) 달기(R.더미.wait[0] + 15, R.더미.wait[1] + 15, '대기 중', 20 + 대기장수(), null, 'tag wait'); }
    if (EXEC[rid] && R.임원) 달기(...R.임원, EXEC[rid].name, 56, null, 'tag who');
  }
  function 이름표자리() { // 더미가 화면 가장자리에 걸리면 이름표는 잘리지 않게 안쪽으로
    const 곳 = [...이름표.children].map((t) => { const [a, b, h] = t._at, [x, y] = 점(a, b), 폭 = (t._w ||= t.offsetWidth), 반 = 폭 / 2 + 4, X = 원점[0] + x * 화면.z; return { t, 폭, 높: (t._h ||= t.offsetHeight), X: X > -10 && X < S.vw + 10 ? Math.min(Math.max(X, 반), S.vw - 반) : X, Y: ((Y) => (Y > 0 ? Math.max(Y, t._h + 4) : Y))(원점[1] + (y - h) * 화면.z) }; });
    if (곳[1]?.t.classList.contains('wait')) { const [p, q] = 곳, 겹 = (p.폭 + q.폭) / 2 + 4 - (p.X - q.X); if (겹 > 0 && p.Y > q.Y - q.높 && q.Y > p.Y - p.높) q.X = Math.max(q.X - 겹, q.폭 / 2 + 4); } // 두 더미 이름표가 겹치면 「대기 중」을 왼쪽으로 비킴
    for (const { t, X, Y } of 곳) t.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px) translate(-50%,-100%)`;
  }

  // ───────── 들어가기·나가기·누르기 ─────────
  const 그림 = (f) => img(f).catch(() => new Promise((ok) => { setTimeout(ok, 700); }).then(() => img(f))); // 통신이 잠깐 끊기면 한 번 더 부름
  const 준비 = () => Promise.all([사람그림.부르기(그림), 조각 ? 0 : 그림('img/방조각.png').then((i) => { 조각 = i; })]).then(() => { 다옴 = true; });
  function 들어감(r) {
    rid = r; R = 방[r]; 눌린.clear(); 둘러봄 = false; 깃발 = null; 앞때 = performance.now(); 다음 = 앞때 + 1800; 탈 = false;
    막 = 놓을것().map(([n, a, b]) => [a, b, 조각표[n][6], 조각표[n][7]]); if (EXEC[r] && R.임원) 막.push([R.임원[0] - 5, R.임원[1] - 5, 10, 10, '임원']); const 이번 = ++들어간번;
    나 = { a: R.시작[0], b: R.시작[1], 길: [], 뒤: true, 왼: false, 걷: false, 온: 0 };
    일꾼 = R.작업자.slice(0, EXEC[r]?.team ?? 0).map(([a, b]) => { const 옆 = [a - 26, b], [x, y] = R.더미.ok; return { a, b, 자리: [a, b], 갈길: [옆, ...길(옆, [x + 40, y + 15])], 때: '앉음', t: 0, 길: [], 온: 0, 뒤: false, 왼: false }; }); // 의자 뒤 통로로 빠져나와 더미 앞까지(더미에 가리지 않는 쪽)
    이름표쓰기(); 크기(); 카메라(null);
    const f = 바탕이름(); Promise.all([준비(), 바탕[f] || 그림(`img/방안-${f}.png`).then((i) => { 바탕[f] = i; })]).catch(() => { if (rid !== r || 이번 !== 들어간번) return; 탈 = true; $('room-hint').textContent = '방 그림을 못 불러왔어요. 나갔다가 다시 들어와 주세요'; $('room-hint').hidden = false; });
  }
  const 나감 = () => { rid = R = null; 눌린.clear(); 이름표.replaceChildren(); };
  function 누름(x, y) { if (이름표.hidden) return; /* 방 그림이 오기 전에는 원점이 없어 엉뚱한 곳으로 감 */ const p = 땅((x - 원점[0]) / 화면.z, (y - 원점[1]) / 화면.z); 나.길 = 길([나.a, 나.b], p); 깃발 = 나.길.at(-1) ?? null; 움직였음(); }
  function 끌기(dx, dy) { 둘러봄 = true; 눈길[0] -= dx / 화면.z; 눈길[1] -= dy / 화면.z; }
  const 글쇠 = (e, 눌) => { if (!쪽[e.key]) return false; 눌 ? 눌린.add(e.key) : 눌린.delete(e.key); return true; };
  addEventListener('blur', () => 눌린.clear());
  // shortcut: 숫자가 바뀌어 받침이 새로 생긴 자리에 손님이 서 있으면 그 안에 남음. 드문 일이라 그대로 둠
  return { 준비, 들어감, 나감, 그리기, 누름, 끌기, 글쇠, 크기: () => { if (R) { 크기(); 카메라(null); } }, 숫자바뀜: () => { if (R) 막 = [...놓을것().map(([n, a, b]) => [a, b, 조각표[n][6], 조각표[n][7]]), ...막.filter((m) => m[4] === '임원')]; 이름표쓰기(); }, 안내: () => !걸음했나 || 탈, 살핌: () => ({ 나, 일꾼, 막, 빈, 길, 화면, 원점, 점, R }) };
})();
