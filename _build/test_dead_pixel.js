// 화면 불량화소 검사 순서 시험.  사용: node _build/test_dead_pixel.js
const assert = require("assert"), { COLORS, step } = require("../assets/dead-pixel.js");
assert.strictEqual(COLORS.length, 6);
assert.strictEqual(step(0, 1, 6), 1); assert.strictEqual(step(4, 1, 6), 5);
assert.strictEqual(step(5, 1, 6), -1);                       // 마지막에서 다음 = 끝
assert.strictEqual(step(0, -1, 6), 0); assert.strictEqual(step(3, -1, 6), 2); // 처음에서 이전 = 그대로
console.log("순서 시험 통과");
