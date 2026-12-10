/* AI어 변환 시험: node _build/test_ailang.js  (16진수 왕복·되돌리기 실패·압축형/혼합형 모양·보이지 않는 글자 없음) */
const assert = require("assert");
const A = require("../test/ai-lang.js");
for (const s of ["오늘 저녁 일곱 시에 학교 앞 분식집에서 떡볶이 먹자", "Hello, AI! 12:30", "🙂 이모지 ㅋㅋ", "a"]) assert.strictEqual(A.hexDec(A.convert(s)), s, "16진수 왕복 " + s);
assert.strictEqual(A.convert("오늘"), "ec 98 a4 eb 8a 98");
assert.strictEqual(A.hexDec("EC 98 A4"), "오"); assert.strictEqual(A.hexDec("zz"), null); assert.strictEqual(A.hexDec("ec 9"), null); assert.strictEqual(A.hexDec("ff"), null);
assert.strictEqual(A.clip("가".repeat(60)).length, 40);
const invisible = /[​-‏⁠-⁤﻿­᠎‪-‮⁦-⁩]/;
for (const s of ["오늘 저녁 일곱 시에 학교 앞 분식집에서 떡볶이 먹자", "내일 회의가 10시에서 11시 30분으로 미뤄졌어요", "Mom left kimchi stew on the stove, so heat it up"]) {
  for (const m of ["convert", "compress", "mixed"]) { const o = A[m](s); assert.ok(o && !invisible.test(o), m + " 비어 있거나 보이지 않는 글자 " + s); }
  assert.notStrictEqual(A.compress(s), s);
}
assert.ok(A.compress("오늘 저녁 떡볶이 먹자").includes("🌞"));
assert.ok(/[؀-ۿ]/.test(A.mixed("오늘 저녁 일곱 시에 학교 앞 분식집에서 떡볶이 먹자")), "혼합형에 아랍어");
console.log("AI어 변환 시험 통과");
