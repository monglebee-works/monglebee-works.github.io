// 세대 번역기 자체 점검.  사용: node _build/test_generation.js
const assert = require("assert"), G = require("../test/generation/dict.js");
G.VOICES.forEach((v, i) => assert(G.count(i) >= 100, `${v} 사전 100개 이상: ${G.count(i)}`));
assert.strictEqual(new Set(G.ROWS.map(r => r[0])).size, G.ROWS.length, "사전에 같은 말이 두 번 없다");
const s = "오늘 정말 고마워. 같이 점심 먹자";
for (const v of G.VOICES) { const o = G.translate(s, v); assert(o && o !== s, v + ": " + o); assert.strictEqual(G.translate(s, v), o, "같은 문장은 늘 같은 결과"); }
assert(G.translate("알겠어요", "mz").startsWith("ㅇㅋ"), "알겠어요→ㅇㅋ");
assert(G.translate("친구를 만나요", "mz").includes("찐친을"), "받침 맞춤");
assert(!/undefined|\{m\}/.test(G.VOICES.map(v => G.translate("괜찮아? 알겠습니다. 도와줘!", v)).join("|")), "미치환 글자 없음");
assert(G.translate("가".repeat(300), "senior").length <= G.MAX + 40, "100자까지");
for (const w of ["할까요?", "갈까요?", "볼까요?"]) for (const v of ["mz", "geup"]) assert(!G.translate(w, v).endsWith("까요?"), w + " " + v);
assert.strictEqual(G.translate("", "mz"), "");
for (const v of G.VOICES) { const e = G.translate("했어요... 진짜?", v); assert(e.startsWith("했어요...") && !/\.\.\.[~^ㅋㅎ]/.test(e), v + ": 말줄임 뒤에 물결·웃음 없음: " + e); }
console.log("세대 번역기 점검 통과", G.VOICES.map((v, i) => `${v} ${G.count(i)}개`).join(", "));
