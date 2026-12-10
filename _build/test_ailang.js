/* 비밀편지 변환 시험: node _build/test_ailang.js  (16진수 왕복·한글 안 남음·잘못된 글 거르기·받는 사람 링크 읽기) */
const assert = require("assert");
const A = require("../test/sealed-letter.js");
const HAN = /[ᄀ-ᇿ㄰-㆏가-힯]/;
for (const s of ["고생했어여", "ㅋㅋ 진짜?", "생일 축하해 🎂", "Hello, AI! 12:30", "첫 줄\n둘째 줄", "a"]) {
  const h = A.seal(s); assert.ok(!HAN.test(h), "한글이 남음: " + s); assert.ok(/^[0-9a-f]{2}( [0-9a-f]{2})*$/.test(h), "모양 " + h); assert.strictEqual(A.open(h), s, "왕복 " + s);
}
assert.strictEqual(A.seal("오늘"), "ec 98 a4 eb 8a 98"); assert.strictEqual(A.sealRaw("오늘"), "ec98a4eb8a98");
assert.strictEqual(A.open("EC 98 A4"), "오"); assert.strictEqual(A.open("zz"), null); assert.strictEqual(A.open("ec 9"), null); assert.strictEqual(A.open("ff"), null); assert.strictEqual(A.open(""), null);
assert.strictEqual(Array.from(A.clipLetter("가".repeat(99))).length, A.LETTER_MAX); assert.strictEqual(A.clipLetter("1\n2\n3\n4\n5\n6\n7").split("\n").length, 5); assert.strictEqual(Array.from(A.clipName("가".repeat(30))).length, A.NAME_MAX);
const m = A.parse(A.hashOf("민지", "고생했어여\nㅋㅋ")); assert.deepStrictEqual(m, { to: "민지", letter: "고생했어여\nㅋㅋ" });
assert.strictEqual(A.parse(""), null); assert.strictEqual(A.parse("#h=zz"), null); assert.strictEqual(A.parse("#t=a&h="), null); assert.strictEqual(A.parse("#t=a&h=ff"), null);
assert.strictEqual(A.parse("#t=" + encodeURIComponent("<b>x</b>") + "&h=" + A.sealRaw("hi")).to, "<b>x</b>");   // 글로 들어가면 안 되는 모양은 화면 쪽이 textContent 로만 쓴다
console.log("비밀편지 변환 시험 통과");
