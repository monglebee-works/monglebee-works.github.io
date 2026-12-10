// SSD 수명 계산기 계산 시험.  사용: node _build/test_ssd_life.js
const assert = require("assert"), { years, fmt, TBW_BY_SIZE } = require("../assets/ssd-life.js");
assert.strictEqual(fmt(years(150, 20)), "20.5");   // 256GB 150TBW, 하루 20GB
assert.strictEqual(fmt(years(600, 50)), "32.9");   // 1TB 600TBW, 하루 50GB
assert.strictEqual(fmt(years(300, 100)), "8.2");   // 512GB 300TBW, 하루 100GB
assert.strictEqual(years(150, 0), null); assert.strictEqual(years(0, 20), null); assert.strictEqual(years(NaN, 20), null);
assert.strictEqual(years(150, 1e9), null); assert.strictEqual(years(-5, 20), null); // 말이 안 되는 큰 수·음수
assert.strictEqual(TBW_BY_SIZE["256"], 150);
console.log("계산 시험 통과 (3가지 + 잘못된 입력)");
