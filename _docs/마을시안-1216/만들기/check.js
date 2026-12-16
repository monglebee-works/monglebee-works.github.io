// 배치 검사: node 만들기/check.js — 없는 조각, 문까지 안 닿는 길, 지도 밖 집을 잡는다
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'); let bad = 0; const no = (m) => { bad++; console.log('✗', m); };
for (const k of ['a', 'b', 'c']) {
  const w = {}; global.window = w; global.matchMedia = () => ({}); (0, eval)(fs.readFileSync(`${R}/조각/${k}.js`, 'utf8')); (0, eval)(fs.readFileSync(`${R}/배치-${k}.js`, 'utf8'));
  const P = w.배치, S = w.조각, ends = P.길.flatMap(([, ...p]) => [p[0], p[p.length - 1]]);
  for (const [n, x, y] of P.놓기) { if (!S[n]) no(`${k}: 조각 없음 ${n}`); else if (n.startsWith('h_') && (x < 60 || x > P.크기[0] - 60 || y - S[n][3] < 0 || y > P.크기[1])) no(`${k}: 지도 밖 ${n}`); }
  if (Object.keys(P.방).length !== 8) no(`${k}: 방 수 ${Object.keys(P.방).length}`);
  for (const [rid, d] of Object.entries(P.방)) { const h = P.놓기.find((o) => o[0] === d.집), near = Math.min(...ends.map(([x, y]) => Math.hypot(x - h[1], (y - h[2]) * 2))); if (near > 190) no(`${k}: ${rid} 집까지 길이 안 닿음(${Math.round(near)})`); }
  for (const [n, x, y] of P.빈땅) if (Math.min(...ends.map((e) => Math.hypot(e[0] - x, e[1] - y - 60))) > 60) no(`${k}: ${n} 빈 땅까지 길이 안 닿음`);
}
console.log(bad ? `${bad}건` : '배치 검사 통과'); process.exit(bad ? 1 : 0);
