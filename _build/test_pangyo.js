// 판교어 번역기 자체 점검.  사용: node _build/test_pangyo.js
const assert = require("assert"), P = require("../test/pangyo/dict.js");
assert(P.DICT.length >= 150, "사전 150개 이상: " + P.DICT.length);
assert(P.DICT.every(([a, b]) => a.length >= 2 && b), "사전 칸은 두 글자 이상 + 값 있음");
assert.strictEqual(new Set(P.DICT.map(d => d[0])).size, P.DICT.length, "사전에 같은 말이 두 번 없다");
const a = P.translate("내일 회의 자료 확인해 주세요");
assert(a.includes("투머로우") && a.includes("싱크") && a.includes("도큐먼트") && a.includes("컨펌"), a);
assert.strictEqual(P.translate("내일 회의 자료 확인해 주세요"), a, "같은 문장은 늘 같은 결과");
assert(P.translate("회의를 시작합시다").includes("싱크를"), "조사 그대로: 회의를→싱크를");
assert(P.translate("결정을 했다").includes("디시전을"), "받침 맞춤: 결정을→디시전을");
assert(P.translate("논의를 했다").includes("얼라인을"), "받침 맞춤: 논의를→얼라인을");
assert(P.translate("역할이 중요해요").includes("R&R이"), "영문 받침: R&R이");
assert(P.translate("점심 같이 먹자").includes("런치"), "점심→런치");
assert(P.translate("가".repeat(300)).length <= P.MAX + 40, "입력은 100자까지만 바꾼다");
assert.strictEqual(P.translate(""), "", "빈 입력");
assert(!/undefined|\{m\}/.test(["일정 알려줘?", "오늘은 쉬어요.", "회의실 잡아 주세요!", "도와줘"].map(P.translate).join("|")), "빈 칸·미치환 글자 없음");
const e = P.translate("빨라요... 진짜?"); assert(e.startsWith("빨라요... ") && !/빨라요\.(?!\.)/.test(e), "말줄임 묶음은 쪼개지 않는다: " + e);
console.log("판교어 번역기 점검 통과 (사전 " + P.DICT.length + "개)");
