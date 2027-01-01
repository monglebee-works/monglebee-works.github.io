/* 사다리타기·룰렛 무작위 시험: node _build/test_pick.js
   사다리 2~12명, 룰렛 2~8명에서 많이 돌려 고르게 뽑히는지(카이제곱), 사다리를 그림대로 따라간 끝과 결과가 같은지, 판이 멈춘 자리와 뽑힌 사람이 같은지 본다. */
const assert = require("assert");
const P = require("../play/pick.js");
const { Worker, isMainThread, workerData } = require("worker_threads");   // 사람 수마다 따로 동시에 돌려 금방 끝낸다
const N = 40000, WHEEL = 8;   // 룰렛은 8명까지
const LIMIT = { 1: 19.5, 2: 23.0, 3: 25.9, 4: 28.5, 5: 30.9, 6: 33.1, 7: 35.3, 8: 37.3, 9: 39.3, 10: 41.3, 11: 43.2 };   // 카이제곱 0.001% 자리: 고른데도 걸릴 일은 한 줄에 10만 번 중 1번
const even = (hits, name) => {
  const e = N / hits.length, x = hits.reduce((s, h) => s + (h - e) ** 2 / e, 0), pct = hits.map(h => (h / N * 100).toFixed(2));
  console.log(`${name} ${hits.length}명: 가장 적게 ${Math.min(...pct)}% 가장 많이 ${Math.max(...pct)}% (고르면 ${(100 / hits.length).toFixed(2)}%), 카이제곱 ${x.toFixed(1)} < ${LIMIT[hits.length - 1]}`);
  assert.ok(x < LIMIT[hits.length - 1], name + " 치우침 " + hits);
};
/* walk 를 쓰지 않고, 그려진 가로대 선분만 보고 내려간다 */
const follow = (rows, c) => {
  const bars = rows.flatMap((r, y) => r.flatMap((on, g) => on ? [{ y, a: g, b: g + 1 }] : []));
  for (let y = -1; ;) { const next = bars.filter(b => b.y > y && (b.a === c || b.b === c)).sort((p, q) => p.y - q.y)[0]; if (!next) return c; c = next.a === c ? next.b : next.a; y = next.y; }
};
/* 나머지 자락을 버리는지: 2^32 - 1 은 3으로 나눈 자락(1개)이라 버리고 다음 값을 써야 한다 */
const real = crypto.getRandomValues.bind(crypto), fake = [2 ** 32 - 1, 7]; let calls = 0;
crypto.getRandomValues = a => { a[0] = fake[calls++]; return a; };
assert.strictEqual(P.rand(3), 1); assert.strictEqual(calls, 2);
crypto.getRandomValues = real;

let walked = 0;
if (isMainThread) {
  let left = P.MAX - P.MIN + 1;
  for (let n = P.MIN; n <= P.MAX; n++) new Worker(__filename, { workerData: n }).on("exit", c => { if (c) process.exitCode = 1; if (!--left) console.log(process.exitCode ? "실패" : "모두 통과"); });
} else {
  const n = workerData;
  const a = Array(n).fill(0), b = Array(n).fill(0), all = P.parts(n);
  for (let i = 0; i < N; i++) {
    const rows = P.ladder(n), slots = P.shuffle(Array.from({ length: n }, (_, k) => k === 0));
    const ends = rows[0].concat(0).map((_, k) => P.walk(rows, k).at(-1)[0]);
    assert.strictEqual(new Set(ends).size, n, "두 사람이 한 칸에 도착");
    ends.forEach((e, k) => { assert.strictEqual(e, follow(rows, k), "길과 결과가 다름"); walked++; });
    a[ends.findIndex(e => slots[e])]++;
    if (n > WHEEL) continue;
    const t = P.aim(n); assert.strictEqual(P.under(t.end, all) % n, t.who, "멈춘 자리와 뽑힌 사람이 다름"); b[t.who]++;
  }
  even(a, "사다리타기"); if (n <= WHEEL) even(b, "룰렛");
  if (n <= WHEEL) for (const [push, how] of [[3, "세게"], [0.1, "살살"], [-3, "반대로 세게"], [-0.1, "반대로 살살"]]) {
    const c = Array(n).fill(0); for (let i = 0; i < N; i++) { const t = P.aim(n, push); assert.ok(push * t.end > 0); assert.strictEqual(P.under(t.end, all) % n, t.who, "밀어 돌린 자리와 뽑힌 사람이 다름"); c[t.who]++; }
    even(c, `룰렛 밀기(${how})`);
  }
  console.log(`  ${n}명 ${N}번씩: 사다리 ${walked}길의 끝과 결과가 모두 같음${n <= WHEEL ? ", 룰렛 멈춘 자리와 뽑힌 사람이 모두 같음" : ""}`);
}
