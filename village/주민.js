// 마을 길을 걷는 임원(누르면 미리 써 둔 글로 대화)과 동네 주민(구경만), 서류를 나르는 작은 꿀벌. 화면 값(S·P·EXEC …)은 game.js, 사람 그림은 사람그림.js 것을 쓴다.
// 임원·주민·꿀벌 길은 배치.js 의 길을 잘게 나눈 점이고, 집·나무·소품에 닿는 점은 빼서 아예 못 지나간다(물은 다리로만 건너게 배치.js 길을 그려 둠).
// 손님은 길 밖 풀밭도 걷는다: 지도를 8점 칸으로 나눠 물·집·나무 몸통·소품 칸만 막고(다리 위 길 칸은 열림), 너비 우선 찾기 뒤 곧게 펴서 감.
'use strict';
window.주민 = (() => {
  const 사이 = 12, 걸음 = 32, 날갯짓 = 74, 동네 = 430, 주민동네 = 230, 내빠르기 = 120; // 길 점 간격, 임원·꿀벌 빠르기(지도 점/초), 임원이 집에서·주민이 처음 자리에서 벗어나는 거리, 손님 빠르기
  const 물음 = [['일', '무슨 일 하세요?'], ['지금', '지금 뭐 하세요?'], ['만든것', '만든 것 보여 주세요'], ['좋아', '뭘 좋아하세요?']];
  const 점 = [], 이웃 = [], 임원 = [], 동네사람 = [], 벌 = [], 차례 = {}, 나 = { x: 0, y: 0, 길: [], 왼: false, 뒤: false, 온: 0, 걷: false, 집: null }, 눌린 = new Set(); let 집앞 = {}, 앞때 = 0, 말 = null, 되돌림 = false, 연때 = 0, 앞숫자 = null; // 되돌림: 한눈에 보다가 말을 걸었으면 대화가 끝난 뒤 다시 한눈에
  const 누구 = document.getElementById('who'), 창 = document.getElementById('talk');

  // ───────── 길 ─────────
  function 막힘(x, y) {
    if (x < 24 || y < 70 || x > MW - 24 || y > MH - 24) return true;
    for (const { 누름: [a, b, c, d] } of Object.values(P.방)) if (x > a - 4 && x < c + 4 && y > b && y < d + 4) return true;
    for (const [n, X, Y] of P.놓기) {
      if (/^(h_|fl|fs|bridge|tuft|g\d)/.test(n)) continue;
      const r = /^(oak|cherry|fir|pine)/.test(n) ? 12 : SP[n][2] / 2, d = /^(oak|cherry|fir|pine|lamp)/.test(n) ? 6 : Math.min(24, SP[n][3] / 2); if (Math.abs(x - X) < r + 5 && y > Y - d - 2 && y < Y + 5) return true;
    }
    return false;
  }
  const 거리 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const 가까운 = (p, 안 = Infinity, 뺄 = null) => { let m = -1, s = 안; 점.forEach((q, i) => { const d = 거리(p, q); if (d < s && !뺄?.has(i)) { s = d; m = i; } }); return m; };
  const 트임 = (p, q) => { const n = Math.ceil(거리(p, q) / 4); for (let i = 1; i < n; i++) if (막힘(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)) return false; return true; };
  const 잇기 = (a, b, 봄) => { if (a !== b && a >= 0 && b >= 0 && !이웃[a].includes(b) && (!봄 || 트임(점[a], 점[b]))) { 이웃[a].push(b); 이웃[b].push(a); } };
  function 길놓기() {
    const 둘레 = P.광장.flatMap(([x, y, r]) => [Array.from({ length: 17 }, (_, i) => [x + Math.cos(i * Math.PI / 8) * r * 0.66, y + Math.sin(i * Math.PI / 8) * r * 0.36])]); // 분수를 돌아가는 길
    for (const pts of [...P.길.map(([, ...p]) => p), ...둘레]) {
      let 앞 = -1; const 내것 = new Set();
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] || c, n = Math.max(1, Math.round(거리(b, c) / 사이));
        for (let k = i ? 1 : 0; k <= n; k++) { // game.js curve() 와 같은 곡선
          const t = k / n, u = 1 - t, p = [0, 1].map((j) => u ** 3 * b[j] + 3 * u * u * t * (b[j] + (c[j] - a[j]) / 6) + 3 * u * t * t * (c[j] - (d[j] - b[j]) / 6) + t ** 3 * c[j]);
          let m = 가까운(p, 8); if (m < 0) { if (막힘(...p)) { 앞 = -1; continue; } m = 점.push(p.map(Math.round)) - 1; 이웃.push([]); }
          if (앞 >= 0) 잇기(앞, m); 앞 = m; 내것.add(m);
        }
      }
      for (const p of [pts[0], pts.at(-1)]) { const a = 가까운(p, 20); if (a >= 0 && 내것.has(a)) 잇기(a, 가까운(점[a], 34, 내것), true); } // 길 끝이 다른 길 옆에서 끝나면 이음
    }
    점.forEach((p, i) => { if (이웃[i].length === 1) { const 곁 = new Set([i, ...이웃[i], ...이웃[이웃[i][0]]]); const j = 가까운(p, 30, 곁); if (j >= 0) 잇기(i, j, true); } }); // 가로등·벤치를 비켜 간 짧은 틈
    let 큰 = new Set(); 점.forEach((_, i) => { if (!큰.has(i)) { const s = 퍼짐(i); if (s.size > 큰.size) 큰 = new Set(s.keys()); } });
    점.forEach((_, i) => { if (!큰.has(i)) 점[i] = [NaN, NaN]; }); // 외딴 길 조각은 안 씀
    for (const [rid, d] of Object.entries(P.방)) 집앞[rid] = 가까운([(d.누름[0] + d.누름[2]) / 2 + 20, d.누름[3] + 24]);
  }
  // ───────── 손님이 걷는 땅(칸) ─────────
  const 칸 = 8; let 칸W, 칸H, 열림; // 크기는 game.js 가 읽힌 뒤 땅놓기에서 정함
  const 칸번호 = (x, y) => Math.min(칸H - 1, Math.max(0, Math.floor(y / 칸))) * 칸W + Math.min(칸W - 1, Math.max(0, Math.floor(x / 칸)));
  const 칸점 = (k) => [(k % 칸W) * 칸 + 칸 / 2, Math.floor(k / 칸W) * 칸 + 칸 / 2];
  const 갈수 = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && !!열림[칸번호(x, y)];
  function 땅놓기() {
    칸W = Math.ceil(MW / 칸); 칸H = Math.ceil(MH / 칸); 열림 = new Uint8Array(칸W * 칸H); const 다리 = new Uint8Array(열림.length); // 길 점이 지나는 칸과 그 둘레는 물 위라도 열림(물은 다리로만 건너게 길을 그려 둠)
    for (const [x, y] of 점) if (x > 0) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) 다리[칸번호(x + a * 칸, y + b * 칸)] = 1;
    for (let k = 0; k < 열림.length; k++) { const [x, y] = 칸점(k); 열림[k] = !막힘(x, y) && (다리[k] || !S.wet(x, y)) ? 1 : 0; }
  }
  function 곧음(p, q) { // 선분이 지나는 칸을 세로줄마다 빠짐없이 봄(띄엄띄엄 보면 막힌 칸 모서리를 스침). 틈: 모서리에 닿기만 해도 막힘
    const [[x0, y0], [x1, y1]] = p[0] <= q[0] ? [p, q] : [q, p], 틈 = 0.01, 높이 = (x) => y0 + (y1 - y0) * (Math.min(x1, Math.max(x0, x)) - x0) / (x1 - x0);
    for (let i = Math.floor((x0 - 틈) / 칸); i <= Math.floor((x1 + 틈) / 칸); i++) {
      const [a, b] = x1 - x0 < 틈 ? [y0, y1] : [높이(i * 칸), 높이((i + 1) * 칸)];
      for (let j = Math.floor((Math.min(a, b) - 틈) / 칸); j <= Math.floor((Math.max(a, b) + 틈) / 칸); j++) if (!열림[j * 칸W + i]) return false;
    }
    return true;
  }
  function 찾기(x, y, tx, ty) { // 지금 자리에서 닿는 칸 중 누른 곳에 가장 가까운 칸까지. 길은 [x, y] 점들
    let s = 칸번호(x, y);
    if (!열림[s]) { let m = Infinity; for (let k = 0; k < 열림.length; k++) if (열림[k]) { const d = 거리(칸점(k), [x, y]); if (d < m) { m = d; s = k; } } }
    const 온 = new Int32Array(열림.length).fill(-1), q = new Int32Array(열림.length), t = 칸번호(tx, ty); let 끝칸 = s, 최소 = 거리(칸점(s), [tx, ty]), 끝 = 1; 온[s] = s; q[0] = s;
    for (let h = 0; h < 끝 && 끝칸 !== t; h++) {
      const k = q[h], i = k % 칸W, j = (k - i) / 칸W;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const I = i + a, J = j + b, n = J * 칸W + I;
        if (I < 0 || J < 0 || I >= 칸W || J >= 칸H || 온[n] >= 0 || !열림[n] || (a && b && (!열림[j * 칸W + I] || !열림[J * 칸W + i]))) continue; // 대각선은 모서리를 깎지 않게
        온[n] = k; q[끝++] = n; const d = 거리(칸점(n), [tx, ty]); if (d < 최소) { 최소 = d; 끝칸 = n; }
      }
    }
    const 칸들 = []; for (let k = 끝칸; k !== s; k = 온[k]) 칸들.unshift(칸점(k));
    if (끝칸 === t && 갈수(tx, ty)) 칸들.push([tx, ty]); // 누른 곳이 열린 칸이면 그 점까지
    const 점들 = [[x, y], ...칸들], 길 = []; // 앞에서부터 곧게 보이는 가장 먼 점으로 건너뛰어 지그재그를 폄
    for (let i = 0; i < 점들.length - 1;) { let j = i + 1; while (j + 1 < 점들.length && 곧음(점들[i], 점들[j + 1])) j++; 길.push(점들[j]); i = j; }
    return 길;
  }
  const 퍼짐 = (s) => { const 온 = new Map([[s, -1]]), q = [s]; for (const i of q) for (const j of 이웃[i]) if (!온.has(j)) { 온.set(j, i); q.push(j); } return 온; };
  const 가는길 = (a, b) => { const 온 = 퍼짐(b), r = [a]; if (!온.has(a)) return r; while (r.at(-1) !== b) r.push(온.get(r.at(-1))); return r; };
  const 문 = (rid) => { const [a, , c, d] = P.방[rid].누름; return [(a + c) / 2 + 14, d]; }, 나는길 = (a, rid) => [...가는길(a, 집앞[rid]).slice(1), 문(rid)]; // 벌은 길을 따라가다 문 앞까지 들어감
  const 아무 = (a) => a[Math.floor(Math.random() * a.length)];
  const 붙음 = (p, q, k = 배()) => Math.abs(p[0] - q[0]) < 56 * k && Math.abs(p[1] - q[1]) < 92 * k; // 두 사람 몸과 머리 위 이름표가 닿을 만큼 가까움(k: 사람 그림 한 점이 지도 몇 점인지. 휴대폰에서는 사람이 지도보다 크게 그려져 더 떼야 함)
  const 남들 = (w) => [...임원, ...동네사람, 나].filter((o) => o !== w);
  const 집그림 = [], 보이는집표 = () => Object.values(made).map(([b]) => b).filter((b) => b.style.visibility !== 'hidden'); // 집 그림 상자(지도 점, 시작에서 채움), 보이는 집 이름표
  const 화면안 = ([x, y]) => { const o = S.o, X = o[0] + x * S.Z, Y = o[1] + y * S.Z; return X > 50 && X < innerWidth - 50 && Y > 100 && Y < innerHeight * 0.68; }; // 옮겨 세울 때 보이는 자리를 먼저(320에서도 임원이 화면 밖으로 밀려나지 않게)
  function 나쁜([x, y], w) { // 임원이 이 자리에 서면 이름표가 화면 끝에 반쯤 잘리거나, 집·등대 그림이나 집 이름표·맨 위 단추 띠에 닿거나, 집 이름표가 몸을 덮음(그러면 이름표가 집을 가리거나 숨게 됨)
    const o = S.o; if (!o || S.mini || !w.단추) return false;
    const Z = S.Z, K = Math.max(1, Z), X = o[0] + x * Z, Y = o[1] + y * Z, t = Y - 66 * K - 23, 반 = (w._tw || 64) / 2 + 4, 닿 = (a, b, c, d) => X + 반 > a && X - 반 < c && t + 24 > b && t - 4 < d;
    return t < 62 || (X + 반 > 0 && X - 반 < 4) || (X - 반 < innerWidth && X + 반 > innerWidth - 4) || 집그림.some(([a, b, c, d]) => 닿(o[0] + a * Z, o[1] + b * Z, o[0] + c * Z, o[1] + d * Z)) || 보이는집표().some((b) => 닿(b._x, b._y, b._x + b._w, b._y + b._h) || (X + 20 * K > b._x && X - 20 * K < b._x + b._w && Y > b._y && Y - 60 * K < b._y + b._h));
  }

  // ───────── 움직임 ─────────
  function 나아감(w, 초, 빠르기) { // 길 점을 차례로 밟음. 다 오면 true. 온: 걸어온 거리(발 그림을 고름)
    let 남 = 초 * 빠르기;
    while (w.길.length && 남 > 0) { const q = w.길[0], [x, y] = 점[q] ?? q, d = Math.hypot(x - w.x, y - w.y); if (Math.abs(y - w.y) > d * 0.25) w.뒤 = y < w.y; /* 옆으로 갈 때는 앞뒤를 바꾸지 않음 */ w.온 += Math.min(d, 남); if (d <= 남) { w.x = x; w.y = y; w.길.shift(); if (점[q]) w.곳 = q; 남 -= d; } else { if (Math.abs(x - w.x) > 1) w.왼 = x < w.x; w.x += (x - w.x) / d * 남; w.y += (y - w.y) / d * 남; 남 = 0; } }
    return !w.길.length;
  }
  function 갈곳(w) { // 자기 집 둘레에서, 다른 임원이 있거나 갈 곳과 겹치지 않게. 임원은 이름표가 집을 덮거나 숨는 자리로는 가지도 지나지도 않음(지금 그런 자리면 빠져나가는 길은 됨)
    const 집 = 점[w.집], 다른 = 남들(w).flatMap((o) => [[o.x, o.y], 점[o.길.at(-1) ?? o.곳] ?? [o.x, o.y]]), 탈 = w.숨 || 나쁜([w.x, w.y], w);
    const 되는 = 점.map((_, i) => i).filter((i) => 점[i][0] > 0 && 거리(점[i], 집) < (w.동네 || 동네) && Math.hypot(점[i][0] - w.x, 점[i][1] - w.y) > 120 && 다른.every((p) => 거리(p, 점[i]) > 90 && !붙음(p, 점[i])) && !나쁜(점[i], w));
    if (!되는.length) { w.쉼 = 1; return []; } const 길 = 가는길(w.곳, 아무(되는)); if (길.some((i) => 거리(점[i], 집) > (w.동네 || 동네) * 1.3) || (!탈 && 길.some((i) => 나쁜(점[i], w)))) { w.쉼 = 1; return []; } return 길.slice(1); // 길 중간이 동네를 멀리 벗어나면 이번엔 안 감
  }
  function 비켜걷기(w, 초) { // 한 걸음 가 보고 남과 몸이 닿으면서 더 가까워지면 그 걸음을 무름. 1.5초 넘게 막히면 다른 곳으로
    const 전 = [w.x, w.y, w.길.slice(), w.곳, w.온, w.왼, w.뒤], 다 = 나아감(w, 초, 걸음);
    if (!남들(w).some((o) => 붙음([w.x, w.y], [o.x, o.y]) && 거리([w.x, w.y], [o.x, o.y]) < 거리([전[0], 전[1]], [o.x, o.y]))) { w.막 = 0; return 다; }
    [w.x, w.y, w.길, w.곳, w.온, w.왼, w.뒤] = 전; w.걷 = false; if ((w.막 = (w.막 || 0) + 초) > 1.5) { w.막 = 0; w.길 = []; w.쉼 = 0.3 + Math.random(); } return false;
  }
  function 떼기() { // 처음 자리·화면 크기가 바뀐 뒤 몸이 닿게 서 있거나 이름표가 집을 덮는 자리에 선 사람은 가까운 빈 길 점으로 옮김(집 이름표가 새 화면에 놓인 뒤에 봄)
    const k = 배(); if (떼기.k === k || Object.values(made).some(([b]) => !b._w)) return; 떼기.k = k;
    for (const w of [...임원, ...동네사람.filter((o) => !o.앉음)]) { if (w === 말) continue; if (!남들(w).some((o) => 붙음([w.x, w.y], [o.x, o.y], k)) && !나쁜([w.x, w.y], w)) { if (w.길.some((i) => 나쁜(점[i], w))) w.길 = []; continue; } // 임원이 먼저 보이는 자리를 잡고, 걷는 주민은 뒤에 돌며 임원과 닿으면 비킴
      let 곳 = -1, 멀 = Infinity; 점.forEach((p, i) => { const r = 거리(p, [w.x, w.y]), d = r + (화면안(p) ? 0 : 2000); if (p[0] > 0 && d < 멀 && r < 600 && !나무뒤(p) && !나쁜(p, w) && 남들(w).filter((o) => !w.단추 || o.단추 || o.앉음 || o === 나).every((o) => !붙음(p, [o.x, o.y], k) && !(o.길.length && 붙음(p, 점[o.길.at(-1)] ?? o.길.at(-1), k)))) { 멀 = d; 곳 = i; } });
      if (곳 >= 0) { [w.x, w.y] = 점[곳]; w.곳 = 곳; w.길 = []; } }
  }
  function 움직임(now) {
    떼기();
    const 초 = Math.min(0.1, Math.max(0, (now - 앞때) / 1000)); 앞때 = now; 내걸음(초); if (still) return;
    for (const w of 임원) {
      w.걷 = false; if (w.잡음 || 말?.rid === w.rid || (올림 && w.단추.matches(':hover')) || (!w.보냄 && w.단추.matches(':focus-visible'))) continue; // 마우스를 올리거나 키보드로 고르면 기다림
      if (!w.길.length && w.쉼 > 0.3 && (w.숨 || 나쁜([w.x, w.y], w))) w.쉼 = 0.3; // 이름표가 숨거나 집을 덮는 자리에서는 오래 쉬지 않고 옮김
      if (w.쉼 > 0) { w.쉼 -= 초; continue; }
      if (!w.길.length) w.길 = 갈곳(w);
      w.걷 = w.길.length > 0; if (비켜걷기(w, 초)) { w.쉼 = 1.5 + Math.random() * 3; w.걷 = false; }
    }
    for (const w of 동네사람) { if (w.앉음) continue; if (w.쉼 > 0) { w.쉼 -= 초; continue; } if (!w.길.length) w.길 = 갈곳(w); w.걷 = w.길.length > 0; if (비켜걷기(w, 초)) { w.쉼 = 1 + Math.random() * 3; w.걷 = false; } }
    for (const b of [...벌]) {
      if (b.쉼 > 0) { b.쉼 -= 초; continue; }
      if (!나아감(b, 초, b.급 ? 날갯짓 * 2.2 : 날갯짓)) continue;
      if (b.급) { const t = made[b.갈]?.[0]; t?.classList.add('got'); setTimeout(() => t?.classList.remove('got'), 1800); 벌.splice(벌.indexOf(b), 1); continue; }
      b.쉼 = 1.4; b.갈 = 아무(Object.keys(집앞).filter((r) => r !== b.갈)); b.길 = 나는길(b.곳, b.갈);
    }
  }
  // 손님(나): 바깥 풀밭·길·다리를 걷는다. 바닥을 누르면 그곳(막힌 곳이면 그 곁)까지, 집을 누르면 문 앞까지 간 뒤 들어감. 화살표는 누르는 동안 그쪽으로, 막히면 멈춤. 카메라가 따라옴
  const 쪽 = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function 내걸음(초) {
    if (S.zone) return;
    let dx = 0, dy = 0; for (const k of 눌린) { dx += 쪽[k][0]; dy += 쪽[k][1]; }
    if (dx || dy) {
      const n = Math.hypot(dx, dy), x = 나.x + dx / n * 내빠르기 * 초, y = 나.y + dy / n * 내빠르기 * 초;
      나.길 = []; 나.집 = null; if (dx) 나.왼 = dx < 0; if (dy) 나.뒤 = dy < 0; const 됨 = (x, y) => 갈수(x, y) && 갈수((나.x + x) / 2, (나.y + y) / 2); /* 화면이 늦으면 한 걸음이 칸보다 커져서 가운데도 봄 */ const [X, Y] = 됨(x, y) ? [x, y] : dx && dy && 됨(나.x + Math.sign(dx) * 내빠르기 * 초, 나.y) ? [나.x + Math.sign(dx) * 내빠르기 * 초, 나.y] : dx && dy && 됨(나.x, 나.y + Math.sign(dy) * 내빠르기 * 초) ? [나.x, 나.y + Math.sign(dy) * 내빠르기 * 초] : []; /* 비스듬히 벽에 닿으면 벽을 따라 미끄러짐 */ 나.걷 = X !== undefined; if (나.걷) { 나.온 += 내빠르기 * 초; 나.x = X; 나.y = Y; }
    } else {
      나.걷 = 나.길.length > 0; if (!나.걷) return;
      if (still) { [나.x, 나.y] = 나.길.at(-1); 나.길 = []; } else 나아감(나, 초, 내빠르기);
      if (!나.길.length && 나.집) { const rid = 나.집; 나.집 = null; 나.걷 = false; if (거리([나.x, 나.y], 점[집앞[rid]]) < 40) return enter(rid); } // 문 앞까지 못 갔으면 안 들어감
    }
    if (!S.over && !말 && 손.size < 2) { const f = still ? 1 : Math.min(1, 초 * 5); pan(S.cam[0] + (나.x - S.cam[0]) * f, S.cam[1] + (나.y - 20 - S.cam[1]) * f); }
  }
  function 가기(x, y) { 끝(false); 나.집 = null; 나.길 = 찾기(나.x, 나.y, x, y); }
  function 집가기(rid) { // 문 앞에 서 있으면 바로 들어가고, 멀면 문 앞까지 걸어간 뒤 들어감
    const p = 점[집앞[rid]];
    if (거리([나.x, 나.y], p) < 30) return enter(rid);
    가기(...p); 나.집 = 나.길.length ? rid : null; // 갈 길이 없으면 포기
  }
  const 글쇠 = (e, 눌) => { if (!쪽[e.key]) return false; if (눌) { 끝(false); 눌린.add(e.key); } else 눌린.delete(e.key); return true; };
  addEventListener('blur', () => 눌린.clear());
  const 올림 = matchMedia('(hover: hover)').matches;
  function 숫자바뀜() { // live.js 를 다시 읽어 결재·반려 건수가 바뀐 집으로 꿀벌이 서류를 들고 감
    const 새 = Object.fromEntries(Object.keys(EXEC).map((r) => [r, plateText(r)]));
    if (앞숫자 && !still) for (const r of Object.keys(새)) if (새[r] !== 앞숫자[r] && !벌.some((b) => b.급 && b.갈 === r)) { const s = 집앞[r === 'vp' ? 'post' : 'vp']; 벌.push({ x: 점[s][0], y: 점[s][1], 곳: s, 길: 나는길(s, r), 갈: r, 급: true, 쉼: 0, n: 벌.length, 온: 0 }); }
    앞숫자 = 새;
  }

  // ───────── 그리기 ─────────
  // 사람과 벌은 마을이 작게 보여도 도트 하나가 화면 점 하나보다 작아지지 않게 그림(휴대폰 한눈에만 조금 작게)
  const 배 = () => (S.mini ? 0.62 : Math.max(1, S.Z)) / S.Z;
  function 놓기(x, y, 그림) { // 발 자리를 화면 점에 맞추고 사람 크기로
    const k = 배(), px = S.Z * S.dpr; ctx.save(); ctx.translate(Math.round(x * px) / px, Math.round(y * px) / px); ctx.scale(k, k); ctx.imageSmoothingEnabled = S.mini; 그림(); ctx.restore();
  }
  // 꿀벌은 모든 것 위로 날지만 사람과 겹칠 때는 그 뒤로 지나가서 얼굴을 안 가림
  const 벌높이 = (b, k) => [...임원, ...동네사람, 나].reduce((z, w) => (Math.abs(b.x - w.x) < 40 * k && b.y - 30 * k > w.y - 78 * k && b.y - 56 * k < w.y ? Math.min(z, w.y - 0.5) : z), 9999);
  function 등불(g) { // 밤 빛 지도에 가로등처럼 가장자리가 옅어지는 빛
    const k = 배(), 빛 = (x, y, r) => { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, 'rgba(255,244,214,.9)'); c.addColorStop(0.45, 'rgba(255,240,200,.66)'); c.addColorStop(1, 'rgba(255,232,180,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const w of [...임원, ...동네사람, 나]) 빛(w.x, w.y - 24 * k, 52 * k); for (const b of 벌) 빛(b.x, b.y - 42 * k, 28 * k);
  }
  function 목록(t) {
    const k = 배(), r = [];
    const 사람 = (w, 이름, i, 줄, 칸, 숨 = 0) => r.push({ x: w.x, y: w.y, z: w.y, 그림자: () => 놓기(w.x, w.y, () => 사람그림.그림자(ctx, 이름, i, 줄, 칸)), 그림: () => 놓기(w.x, w.y, () => 사람그림.그리기(ctx, 이름, i, 줄, 칸, 0, -숨)) });
    const 걷기 = (w, 이름, i, 빠르기, 앞) => 사람(w, 이름, i, 사람그림.줄번(w.걷 || !앞 ? w : { 왼: w.왼 }), w.걷 ? 사람그림.걷칸(w.온 / k, 빠르기 / k) : 0, 앞 && !w.걷 && Math.floor(t / 600 + i) % 4 === 0 ? 1 : 0); // 앞: 서 있을 때는 앞을 봄
    임원.forEach((w, i) => 걷기(w, w.rid, i, 걸음, true));
    동네사람.forEach((w, i) => { if (!w.앉음) return 걷기(w, '작업자', i, 걸음, true); const [a, b] = P.벤치앉기; r.push({ x: w.x, y: w.y, z: w.y + 0.5, 그림: () => 놓기(w.x, w.y, () => 사람그림.그리기(ctx, '작업자', i, 4, still ? 0 : 사람그림.일칸(t), a, b)) }); });
    벌.forEach((b) => r.push({ x: b.x, y: b.y, z: b.y, 그림자: () => { ctx.fillStyle = 'rgba(58,118,128,.32)'; ctx.beginPath(); ctx.ellipse(b.x - 3, b.y - 2, 7 * k, 2.5 * k, 0, 0, 7); ctx.fill(); }, 그림: () => {} }, { x: b.x, y: b.y, z: 벌높이(b, k), 그림: () => 놓기(b.x, b.y - 22 * k + Math.sin(t / 260 + b.n * 2) * 3 * k, () => 사람그림.그리기(ctx, '꿀벌', 0, 사람그림.줄번(b), still ? 0 : Math.floor(t / 90 + b.n) % 4, 0, 0)) }));
    걷기(나, '손님', 사람그림.손님모습, 내빠르기, false);
    return r;
  }
  function 자리(o) { // 임원 단추(이름표 + 누르는 자리)와 말풍선을 그림에 맞춰 옮김
    for (const w of 임원) {
      const X = o[0] + w.x * S.Z, Y = o[1] + w.y * S.Z, 가림 = X < 8 || X > S.vw - 8 || Y < 40 || Y > S.vh - 24 || (X > S.box.left - 10 && X < S.box.right + 10 && Y > S.box.top - 2 && Y - 46 < S.box.bottom);
      w.단추.style.visibility = 가림 && document.activeElement !== w.단추 ? 'hidden' : ''; w.단추.style.transform = `translate(${Math.round(X)}px,${Math.round(Y + 6)}px) translate(-50%,-100%)`;
    }
    { const 놓인 = [], 집표 = 보이는집표(), K = Math.max(1, S.Z), 키 = 66 * K + 23, 틈 = 4; // 키: 발에서 이름표 위끝까지(그림 칸 66점 위 + 이름표 20 + 틈 3). 틈: 이름표끼리·집 이름표와 늘 띄울 화면 점
      for (const w of [...임원].sort((a, b) => (b === 말) - (a === 말) || b.y - a.y)) {
        const X = w.x * S.Z, Y = w.y * S.Z, 반 = (w._tw ||= w.단추.children[0].offsetWidth) / 2, 표 = (위) => { const x = o[0] + X, y = o[1] + Y - 키 - 위; return 집표.some((b) => x + 반 + 틈 > b._x && x - 반 - 틈 < b._x + b._w && y + 20 + 틈 > b._y && y - 틈 < b._y + b._h); };
        let 위 = 0; while (위 <= 24 && (놓인.some(([x, y, h]) => Math.abs(x - X) < h + 반 + 틈 && Math.abs(y - (Y - 위)) < 20 + 틈) || (!말 && 표(위)))) 위 += 6; // 다른 이름표·집 이름표에 닿으면 위로 조금씩 비킴
        const 몸가림 = !말 && 집표.some((b) => Math.abs(o[0] + X - b._x - b._w / 2) < b._w / 2 - 6 * K && o[1] + Y - 30 * K > b._y && o[1] + Y - 30 * K < b._y + b._h), 숨 = 몸가림 || (위 > 0 && (!!말 || 위 > 24 || o[1] + Y - 키 - 위 < 62)); // 집 이름표가 몸을 덮었거나, 비킬 자리가 없거나 맨 위 단추 띠에 닿거나 대화 중이면 이름 글자만 잠깐 숨김(누르기·화면 읽기 이름은 그대로)
        w.단추.children[0].style.translate = 위 && !숨 ? `0 ${-위}px` : ''; w.단추.children[0].style.visibility = 숨 ? 'hidden' : ''; if (!말) w.숨 = 숨; if (!숨) 놓인.push([X, Y - 위, 반]);
      } }
    if (!말) return;
    const w = 말, { X, 키, W, H, 좌, 위, 아래 } = 자(w, o), Y = o[1] + w.y * S.Z, 밑 = w.밑;
    창.classList.toggle('below', 밑); 창.style.transform = `translate(${Math.round(좌)}px,${Math.round(밑 ? Math.min(Y + 18, 아래 - H) : Math.max(위, Y - 키 - 12 - H))}px)`; 창.style.setProperty('--tail', `${Math.round(Math.min(Math.max(X - 좌, 24), W - 24))}px`);
  }
  function 자(w, o) { // 말풍선을 놓을 수 있는 범위(화면 점)
    const X = o[0] + w.x * S.Z, 키 = Math.max(사람그림.키 * Math.max(1, S.Z) + 24, w.단추.offsetHeight - 2), W = 창.offsetWidth, H = 창.offsetHeight, 좌 = Math.min(Math.max(X - W / 2, 12), S.vw - W - 12);
    return { X, 키, W, H, 좌, 위: 좌 + W > S.box.left && 좌 < S.box.right ? S.box.bottom + 8 : 8, 아래: $('credit').getBoundingClientRect().top - 8 };
  }
  function 맞춤(처음) { // 말풍선과 임원이 함께 보이게 지도를 옮김. 위아래는 말을 걸 때 한 번만 정함
    const w = 말; if (처음) pan(w.x, S.cam[1]);
    for (const 밑 of 처음 ? [false, true] : [w.밑]) {
      const { 키, H, 위, 아래 } = 자(w, origin()), 여유 = !처음 ? 0 : S.vh < 480 ? 52 : 100, 낮 = 밑 ? 위 + 키 : 위 + H + 여유 + 12 + 키, 높 = 밑 ? 아래 - 18 - H - 여유 : 아래; // 여유: 답이 길어지고 링크 단추가 붙을 때 커지는 만큼
      const y = () => origin()[1] + w.y * S.Z, 갈 = Math.max(낮, Math.min(높, y())); pan(S.cam[0], S.cam[1] + (y() - 갈) / S.Z); w.밑 = 밑; if (y() >= 낮 - 1 && y() <= 높 + 1) return;
    }
  }

  // ───────── 대화 ─────────
  function 채움(글, 일) { const k = 일.charCodeAt(일.length - 1) - 0xac00, c = k >= 0 && k < 11172 && k % 28 > 0; return 글.replace('{일}', () => 일).replace('{예요}', c ? '이에요' : '예요').replace('{이라오}', c ? '이라오' : '라오'); }
  function 지금말(rid) { const 일 = NUM(rid)?.job, d = window.대화[rid]; return 일 === '' || 일 === '쉬는 중' ? d.쉼 : !일 || 일 === '확인 안 됨' ? d.모름 : 채움(d.지금, 일); }
  function 답(무엇, 물은말) {
    const d = window.대화[말.rid], [글, ...길] = 무엇 === '만든것' ? d.만든것 : [무엇 === '지금' ? 지금말(말.rid) : d[무엇]];
    $('talk-q').textContent = 물은말; $('talk-q').hidden = false; $('talk-a').textContent = 글; 길단추(길); 맞춤();
  }
  const 길단추 = (길) => { $('talk-go').replaceChildren(...길.map(([글, 주소]) => act(글, 주소, 'main'))); $('talk-go').hidden = !길.length; };
  function 말걸기(rid) {
    const 한눈에 = S.over; if (한눈에) view(false);
    const w = 임원.find((o) => o.rid === rid), d = window.대화[rid], e = EXEC[rid], n = (차례[rid] = (차례[rid] ?? -1) + 1);
    말 = w; 되돌림 ||= 한눈에; w.잡음 = false; $('talk-h').textContent = `${e.name} · ${e.title}`; $('talk-q').hidden = true; $('talk-a').textContent = `${d.첫마디[n % d.첫마디.length]} ${d.소개}`; 길단추([]);
    나.집 = null; 나.길 = []; /* 걷던 중이면 그 자리에 멈춤: 방에 들어가거나 화면이 손님을 따라가며 막 연 대화가 닫히거나 밀리지 않게 */
    창.hidden = false; 연때 = performance.now(); document.body.classList.add('talking'); size(); 맞춤(true); $('talk-h').focus({ preventScroll: true });
  }
  function 끝(돌아감 = true) { if (!말) return false; const w = 말; 말 = null; 창.hidden = true; document.body.classList.remove('talking'); if (되돌림) { 되돌림 = false; view(true); } else { size(); pan(...S.cam); } w.쉼 = 0.4; w.보냄 = true; if (돌아감) { draw(앞때); w.단추.focus({ preventScroll: true }); } return true; }

  const 나무뒤 = ([x, y]) => P.놓기.some(([n, X, Y]) => /^(oak|cherry|fir)/.test(n) && Math.abs(x - X) < SP[n][2] / 2 - 10 && Y > y && Y - y < SP[n][3]); // 첫 화면에서 임원이 나무에 가려 서 있지 않게
  function 시작() {
    for (const [n, x, y] of P.놓기) if (/^h_/.test(n)) { const [, , W, H, ax, ay] = SP[n]; 집그림.push([x - ax, y - ay, x - ax + W, y - ay + H]); }
    길놓기(); 땅놓기(); [나.x, 나.y] = 점[가까운(P.손님)]; // 손님은 처음 자리 곁 길 위에서 시작
    for (const rid of Object.keys(EXEC)) if (P.방[rid] && window.대화[rid]) { // 집에서 호수 쪽으로 조금 걸어 나온 자리에서 시작(첫 화면에 여섯이 다 보이게)
      const b = el('button', 'npc'), 집 = 집앞[rid], s = 가는길(집, 가까운(P.처음)).slice(0, 18).findLast((i) => !나무뒤(점[i])) ?? 집, w = { rid, 집, 곳: s, x: 점[s][0], y: 점[s][1], 길: [], 쉼: Math.random() * 1.5, 단추: b, 왼: false, 뒤: false, 온: 0, 걷: false };
      b.type = 'button'; b.append(el('span', '', EXEC[rid].name)); b.setAttribute('aria-label', `${EXEC[rid].name}, ${EXEC[rid].title}. 누르면 말 걸기`);
      b.addEventListener('pointerdown', () => { w.잡음 = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { w.잡음 = false; }); // 누르는 동안 멈춰서 손끝에서 안 빠져나가게
      b.addEventListener('blur', () => { w.보냄 = false; }); 단추누름(b, null, () => 말걸기(rid)); /* 땅을 막 누르던 손가락 밑에 임원이 오면 대화 대신 그쪽으로 걸음. 자판(detail 0)은 늘 대화 */ 누구.append(b); 임원.push(w);
    }
    { const [x, y] = P.앉은주민; 동네사람.push({ x, y, 길: [], 앉음: true }); } for (const p of P.걷는주민) { const s = 가까운(p); 동네사람.push({ 집: s, 곳: s, x: 점[s][0], y: 점[s][1], 동네: 주민동네, 길: [], 쉼: Math.random(), 왼: false, 뒤: false, 온: 0, 걷: false }); }
    const 집들 = Object.keys(집앞); for (let i = 0; i < 5; i++) { const a = 집들[i], z = 집들[(i + 3) % 집들.length], 길 = 가는길(집앞[a], 집앞[z]), 몇 = Math.floor(길.length * (0.25 + i * 0.12)), p = 점[길[몇]]; 벌.push({ x: p[0], y: p[1], 곳: 길[몇], 길: [...길.slice(몇 + 1), 문(z)], 갈: z, 쉼: 0, n: i, 온: 0 }); }
    for (const [k, 글] of 물음) { const b = el('button', '', 글); b.type = 'button'; b.addEventListener('click', () => 답(k, 글)); $('talk-ask').append(b); }
    창.addEventListener('click', (e) => { if (e.detail && 연누름(연때)) { e.preventDefault(); e.stopPropagation(); } }, true); // 이어 누르던 손가락이 막 열린 창의 단추에 닿지 않게(자판은 그대로)
    $('talk-x').addEventListener('click', () => 끝()); 숫자바뀜();
  }
  const 연바로 = () => !!말 && 연누름(연때);
  const 여백 = () => (말 ? 500 : 0); // 대화하는 동안만 지도 위아래 바깥(숲)까지 옮길 수 있음: 작은 휴대폰에서 말풍선과 임원이 함께 들어가게
  return { 시작, 여백, 움직임, 목록, 등불, 자리, 숫자바뀜, 끝, 말걸기, 대화중: () => !!말, 연바로, 가기, 집가기, 글쇠, 살핌: { 점, 이웃, 임원, 동네사람, 벌, 나, 갈수, 집앞, 나쁜 } };
})();
