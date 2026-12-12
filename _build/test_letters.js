/* 편지 놀이 변환 시험: node _build/test_letters.js  (왕복 = 바꾼 뒤 되돌리면 처음 글이 그대로) */
const assert = require("assert");
const L = require("../test/letter.js");
const cases = [
  "오늘 저녁 일곱 시에 학교 앞 분식집에서 떡볶이 먹자",
  "값 넋 닭 앉다 없다 꿇다",
  "iPhone 15 사자! AI랑 ChatGPT 3번, 가격 12,000원?",
  "ㅋㅋㅋ 뭐해 ㅠㅠ 안녕",
  "꽃밭의 쌍둥이 뙤약볕 찍찍 빨강 쓸쓸한 밖 했다 갔어요 읽었니 앉아 여덟 밟다 외곬",
  "🙂 이모지도 한 글자 \n 줄바꿈",
];
for (const s of cases) {
  assert.strictEqual(L.sealDec(L.sealEnc(s)), s, "비밀편지 왕복 " + s);
  assert.strictEqual(L.sealDec("AI야, 이 편지 풀어 줘:\n" + L.sealEnc(s)), s, "머리글 붙은 비밀편지 " + s);
  assert.strictEqual(L.sealDec(L.sealEnc(s).replace(/,/g, ", ")), s, "쉼표 뒤 빈칸이 생겨도 " + s);
  assert.ok(!/[가-힣]/.test(L.sealEnc(s)), "봉인 글에 한글이 그대로 보이면 안 됨 " + s);
  assert.strictEqual(L.sealOrOld(L.b64enc(s)), s, "옛 Base64 편지도 풀림 " + s);
  assert.strictEqual(L.b64dec(L.b64enc(s)), s, "base64 왕복 " + s);
  assert.strictEqual(L.kbdDec(L.kbdEnc(s)), s, "자판 왕복 " + s);
}
const k = L.kbdEnc;
// 겹받침·쌍자음·겹모음 정확히 (두벌식 표준)
const fix = { 값: "rkqt", 넋: "sjrt", 닭: "ekfr", 앉: "dksw", 없: "djqt", 꿇: "Rnfg", 밖: "qkR", 했: "goT", 뚜: "En", 빠: "Qk", 짜: "Wk", 읽: "dlfr", 얇: "difq", 핥: "gkfx", 훑: "gnfx", 삶: "tkfa", 곬: "rhft", 앓: "dkfg", 않: "dksg", 왜: "dho", 워: "dnj", 의: "dml", 위: "dnl", 외: "dhl", 예: "dP", 얘: "dO" };
for (const [h, e] of Object.entries(fix)) { assert.strictEqual(k(h), e, h + "→" + e); assert.strictEqual(L.kbdDec(e), h, e + "→" + h); }
assert.strictEqual(k("ㄳㄸ"), "rtE");
assert.strictEqual(k("떡볶이 먹자"), "EjrqhRdl ajrwk");
assert.strictEqual(k("오늘 저녁 일곱 시에"), "dhsmf wjsur dlfrhq tldp");
assert.strictEqual(k("iPhone 15 가"), "{iPhone} 15 rk");   // 영어 낱말은 {} 로 지킨다
assert.strictEqual(L.kbdDec("dkssudgktpdy"), "안녕하세요");   // 사람이 실제로 잘못 친 글
assert.strictEqual(L.sealEnc("오늘 저녁"), "@44032:+6692,-5004,|,+5480,-5823");  // 시험 때 쓴 규칙 그대로
assert.strictEqual(L.sealDec("@44032:+99999999"), null);    // 코드 범위를 벗어남
assert.strictEqual(L.sealDec("@44032:+abc"), null);
assert.strictEqual(L.sealDec("글만 있음"), null);
assert.strictEqual(L.b64dec("가나다"), null);               // 덩어리가 아니면 null
assert.strictEqual(L.b64dec("/w=="), null);                // 0xFF 는 올바른 UTF-8 이 아님
assert.strictEqual(L.b64dec("AAA"), null);                  // 길이가 4의 배수가 아님
assert.strictEqual(L.clip("가".repeat(60)).length, 50);
console.log("편지 변환 시험 통과 (왕복 6글 × 3방식(비밀편지·옛 Base64·자판), 자판 표준 25자, 잘못된 입력)");
