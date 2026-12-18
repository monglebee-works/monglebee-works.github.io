// 문장 다듬기 시험: node _build/test_lab_polish.js
// 고칠 곳은 정확히 찾고, 멀쩡한 글은 건드리지 않는지 본다.
const assert = require('assert');
const { check, apply, why, prompt, WHO, GOAL, MAX } = require('../_templates/lab/polish.js');
const got = (t, w = 'boss', g = 'soft') => check(t, w, g).fixes.map(f => `${f.kind}:${f.from}→${f.to}`);
const all = (t, w, g) => { const r = check(t, w, g); return apply(t, r.fixes, r.fixes.map(() => true)); };

// [글, 받는 사람, 목표, 꼭 있어야 할 지적들]
const FIND = [
  ['팀장님 ㅇㅋ 알겠어.', 'boss', 'soft', ['줄임말:ㅇㅋ→알겠습니다', '반말:알겠어→알겠어요']],
  ['담주 금욜에 드릴게요.', 'biz', 'soft', ['줄임말:담주→다음 주', '줄임말:금욜→금요일']],
  ['담주에 샘께 드릴게요.', 'boss', 'soft', ['줄임말:담주→다음 주', '줄임말:샘→선생님']],
  ['감사합니다!! 잘 부탁드려요~~', 'guest', 'soft', ['문장부호:!!→!', '문장부호:~~→']],
  ['정말요?? 알겠습니다.', 'boss', 'soft', ['문장부호:??→?']],
  ['수고하셨어요 ㅎㅎ 내일 봬요 ㅠㅠ', 'boss', 'soft', ['자모:ㅎㅎ→', '자모:ㅠㅠ→']],
  ['감사해염. 내일 가세여.', 'boss', 'soft', ['줄임말:염→요', '줄임말:여→요']],
  ['자료는 첨부했습니다. 확인하고 연락 줘.', 'biz', 'soft', ['반말:줘→주세요']],
  ['자료는 첨부했습니다. 내일 다시 보냈어.', 'biz', 'soft', ['반말:보냈어→보냈습니다']],
  ['참석해 주시길 바랍니다. 자료도 읽어 주시길 바랍니다.', 'boss', 'soft', ['겹침:바랍니다→null']],
  ['영수증 확인하세요.', 'guest', 'soft', ['시키는 말:확인하세요→확인해 주세요']],
  ['서류를 제출하십시오.', 'biz', 'polite', ['시키는 말:제출하십시오→제출해 주십시오']],
  ['주문하신 커피 나오셨습니다.', 'guest', 'soft', ['사물 높임:나오셨습니다→나왔습니다']],
  ['가격은 4,500원이세요.', 'guest', 'soft', ['사물 높임:원이세요→원이에요']],
  ['다음 주쯤 될 것 같습니다.', 'biz', 'clear', ['흐린 말:것 같습니다→null']],
  ['밥 먹었어? 오늘 볼래?', 'friend', 'polite', ['반말:먹었어→먹었어요']],
  // 관문 반려 때 놓친 반말: -ㄹ게, 받침 없는 말 + 야, 줘
  ['자료 확인했습니다. 내일 보낼게.', 'boss', 'soft', ['반말:보낼게→보낼게요']],
  ['그건 내가 할게! 감사합니다.', 'boss', 'soft', ['반말:할게→할게요']],
  ['나 먼저 갈게. 수고하셨습니다.', 'biz', 'soft', ['반말:갈게→갈게요']],
  ['회의 몇 시야?? 알려 주세요.', 'boss', 'soft', ['반말:시야→null']],
  ['파일 확인해 줘. 감사합니다.', 'boss', 'soft', ['반말:줘→주세요']],
  ['자료 좀 보내 줘요? 아니 보내 줘.', 'boss', 'soft', ['반말:줘→주세요']],
];
for (const [t, w, g, want] of FIND) { const r = got(t, w, g); for (const x of want) assert(r.includes(x), `${t} [${w}/${g}] 에서 ${x} 를 못 찾음: ${r}`); }

// 긴 문장: 짧게는 60자, 나머지는 90자 넘으면
const long = '이번 일정은 다음 주 화요일 오후로 미뤄졌고 장소는 처음 말씀드린 곳에서 바뀌어 본관 3층 큰 방으로 정해졌으니 오실 때 참고해 주시고 혹시 어려우시면 미리 알려 주세요.';
assert(got(long, 'boss', 'short').some(x => x.startsWith('긴 문장:')));
assert(got(long, 'boss', 'soft').some(x => x.startsWith('긴 문장:')));
assert(got(long, 'friend', 'soft').some(x => x.startsWith('긴 문장:')));
assert(!got('회의 자료를 내일 오전까지 보내 드릴게요. 확인 부탁드려요.', 'boss', 'short').some(x => x.startsWith('긴 문장:')));

// 건드리면 안 되는 멀쩡한 글: 지적 0
const FINE = [
  ['안녕하세요. 지난주 보내 주신 견적서 잘 받았습니다. 금요일까지 회신드리겠습니다. 감사합니다.', 'biz', 'soft'],
  ['팀장님, 내일 회의 자료는 오전 10시까지 메일로 보내 드리겠습니다.', 'boss', 'polite'],
  ['첨부 파일 확인 부탁드려요. 그럼 이만 줄일게요.', 'boss', 'soft'],
  ['넘어진 곳은 괜찮으세요? 근처 병원 연락처를 보내 드릴게요.', 'boss', 'soft'],   // 넘어진의 넘
  ['근데요, 그 부분은 제가 다시 볼게요.', 'boss', 'soft'],   // 근데요는 낱말 끝이 아님
  ['예약하신 시간은 오후 3시예요. 늦으시면 미리 알려 주세요.', 'guest', 'soft'],
  ['안녕하세요. 좋은 하루 보내세요.', 'guest', 'soft'],
  ['확인 부탁드립니다.\n- 일시: 12월 20일(금) 오후 3시\n- 장소: 2층 작은방\n참석 여부를 알려 주세요.', 'boss', 'soft'],
  ['ㅋㅋ 낼 봐! 진짜 고마워!! 근데 넘 피곤해 ㅠㅠ', 'friend', 'soft'],   // 친구에게는 줄임말·반말·부호를 보지 않음
  ['감사합니다. 앞으로도 잘 부탁드립니다. 감사합니다.', 'biz', 'soft'],     // 감사합니다 두 번은 흔한 인사
  ['선생님, 숙제는 내일까지 낼게요.', 'boss', 'soft'],
  ['내일 오후 2시에 회의실에서 뵙겠습니다.', 'boss', 'clear'],
  ['궁금한 점은 언제든 문의하세요. 편하게 연락하세요.', 'guest', 'soft'],   // 흔한 안내 문구
  ['넓은 분야에서 일하고 있어요. 그럼 다음에 뵐게요.', 'boss', 'soft'],
];
for (const [t, w, g] of FINE) { const r = got(t, w, g); assert.deepStrictEqual(r, [], `멀쩡한 글인데 지적함 [${w}/${g}] ${t}: ${r}`); }

// 받아들이기: 고칠 말이 있는 것만 바뀌고, 빼기 뒤 빈칸이 겹치지 않음
assert.strictEqual(all('팀장님 ㅇㅋ 알겠어.', 'boss', 'soft'), '팀장님 알겠습니다 알겠어요.');
assert.strictEqual(all('감사합니다 ㅎㅎ 내일 봬요!!', 'boss', 'soft'), '감사합니다 내일 봬요!');
assert.strictEqual(all('ㅋㅋ 넵 알겠습니다.', 'boss', 'soft'), '넵 알겠습니다.');
const r1 = check('참석해 주시길 바랍니다. 자료도 읽어 주시길 바랍니다.', 'boss', 'soft');
assert.strictEqual(apply('참석해 주시길 바랍니다. 자료도 읽어 주시길 바랍니다.', r1.fixes, r1.fixes.map(() => true)), '참석해 주시길 바랍니다. 자료도 읽어 주시길 바랍니다.');   // 겹침은 표시만
const r2 = check('담주 ㅇㅋ', 'boss', 'soft');
assert.strictEqual(apply('담주 ㅇㅋ', r2.fixes, [true, false]), '다음 주 ㅇㅋ');   // 고른 것만

// 토씨: 받침 없는 말은 「는」
assert(check('담주 봬요.', 'boss').fixes[0].why.startsWith('「담주」는'));
assert(check('샘 봬요.', 'boss').fixes[0].why.startsWith('「샘」은'));

// 틀린 입력
assert.strictEqual(why(''), '다듬을 글을 넣어 주세요.');
assert.strictEqual(why('   \n '), '다듬을 글을 넣어 주세요.');
assert.match(why('😀✨🙏'), /글자가 없어요/);
assert.match(why('!!!'), /글자가 없어요/);
assert.match(why('가'), /2자 이상/);
assert.match(why('Hello, thanks for the file.'), /한국어 글만/);
assert.strictEqual(why('Hello, thanks for the file.', true), '');   // 부탁 문장으로는 보낼 수 있음
assert.strictEqual(why('ㅇㅋ'), '');   // 자모만 있어도 살펴본다
assert.deepStrictEqual(got('ㅇㅋ', 'boss', 'soft'), ['줄임말:ㅇㅋ→알겠습니다']);
const big = '감사합니다!! '.repeat(1000);
const rb = check(big, 'boss', 'soft');
assert(rb.long && rb.fixes.every(f => f.at < MAX), '5천 자 넘는 글은 앞만 봄');

// 부탁 문장: 받는 사람·목표·찾은 종류·원문이 들어가고, 이름은 그대로
const p = prompt('담주 ㅇㅋ', 'biz', 'clear', ['줄임말', '반말']);
assert(p.includes(WHO.biz.ask) && p.includes(GOAL.clear.ask) && p.includes('줄임말은 풀어 쓰기, 반말 끝맺음을 존댓말로') && p.endsWith('"""\n담주 ㅇㅋ\n"""'));
assert(!prompt('글', 'friend', 'soft').includes('특히'));
for (const w of Object.keys(WHO)) for (const g of Object.keys(GOAL)) assert(!/undefined/.test(prompt('글', w, g, ['긴 문장'])), `${w}/${g}`);

console.log(`문장 다듬기 시험 통과: 찾기 ${FIND.length}, 멀쩡한 글 ${FINE.length}, 받아들이기 5, 틀린 입력 10, 부탁 문장 ${2 + 16}`);
