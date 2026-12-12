// 채점(자동 1차): 답에 원문의 핵심 말이 모두 들어 있으면 「풀림」. 사람이 답 전체를 훑어 확인한다(grade_check).
const fs = require("fs");
const KEY = { K1: [/일곱|7\s*시/, /학교\s*앞/, /분식집/, /떡볶이/], K2: [/생일\s*축하/, /케이크/, /6\s*시|여섯/], K3: [/좋아/, /주말/, /영화/],
  E1: [/bus stop/i, /noon/i, /umbrella/i], E2: [/birthday/i, /dinner/i, /\b7\b|seven/i] };
const ais = ["claude", "agy", "codex"], res = {};
const cands = [...new Set(fs.readdirSync("q").map(f => f.split("_")[0]))].sort();
for (const c of cands) { res[c] = {}; for (const a of ais) { let ok = 0, n = 0, miss = []; for (const id of Object.keys(KEY)) {
  const f = `out/${a}/${c}_${id}.txt`; if (!fs.existsSync(f)) { miss.push(id); continue; } n++;
  const t = fs.readFileSync(f, "utf8"); if (t.trim() && KEY[id].every(r => r.test(t))) ok++; }
  res[c][a] = n ? `${ok}/${n}` : "-"; } }
console.table(res); fs.writeFileSync("grade_auto.json", JSON.stringify(res, null, 1));
