// 후보×편지 → enc/<후보>_<편지>.txt 와 질문 q/<…>.txt 만든다 (원문과 되돌리기 왕복도 확인)
const fs = require("fs"), c = require("./cands.js"), L = require("./letters.json");
fs.mkdirSync("enc", { recursive: true }); fs.mkdirSync("q", { recursive: true });
for (const k of Object.keys(c)) for (const l of L) {
  const e = c[k].enc(l.text); if (c[k].dec(e) !== l.text) throw Error("왕복 실패 " + k + l.id);
  fs.writeFileSync(`enc/${k}_${l.id}.txt`, e);
  fs.writeFileSync(`q/${k}_${l.id}.txt`, (l.lang === "ko" ? "이 편지 풀어 줘:\n" : "decode this letter:\n") + e);
}
console.log(Object.keys(c).join(","), L.length);
