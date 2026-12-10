// 맥북 배터리 수명 계산기 계산 시험.  사용: node _build/test_battery_life.js
const assert = require("assert"), { battery, fmt } = require("../assets/battery-life.js");
// 1) 남은 사이클·속도: 412사이클을 24개월에 썼다면 588 ÷ (412÷24) = 34.25개월 → 2.9년
let r = battery(412, 92, 24); assert.strictEqual(r.left, 588); assert.strictEqual(r.reached, false); assert.strictEqual(r.capLeft, 12);
assert.strictEqual(fmt(r.months / 12), "2.9");
assert.strictEqual(battery(412, 92).months, null);            // 쓴 개월을 안 넣으면 햇수는 안 보여 준다
assert.strictEqual(battery(300, 95, 12, 500).left, 200);      // 구형(최대 500)
// 2) 교체 시기: 최대 사이클 도달 또는 용량 80% 이하(애플 기준)
assert.strictEqual(battery(1000, 90, 30).reached, true); assert.strictEqual(battery(1000, 90, 30).left, 0);
assert.strictEqual(battery(1500, 99).left, 0);                // 넘어도 음수 없음
assert.strictEqual(battery(200, 80).reached, true); assert.strictEqual(battery(200, 81).reached, false);
assert.strictEqual(battery(1000, 90, 30).months, null);       // 이미 도달했으면 시기 계산 안 함
// 3) 잘못된 입력은 null (말이 안 되는 값은 오류 안내로)
[[-1, 90], [NaN, 90], [100, 0], [100, 101], [100, NaN], [1e6, 90], [Infinity, 90]].forEach(a => assert.strictEqual(battery(a[0], a[1]), null, String(a)));
assert.strictEqual(battery(0, 100, 5).months, null);          // 사이클 0이면 속도를 알 수 없음
console.log("계산 시험 통과 (3가지)");
