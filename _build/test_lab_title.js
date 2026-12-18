// 제목 만들기 시험: node _build/test_lab_title.js
const assert = require('assert');
const T = require('../_templates/lab/title.js');

// 길이: 눈에 보이는 글자 하나가 한 자, 공백 포함
assert.strictEqual(T.len('동네 도서관'), 6);
assert.strictEqual(T.len('주말 👨‍👩‍👧 나들이'), 8);
assert.strictEqual(T.clip('가나다라마바', 4), '가나다라…');
assert.strictEqual(T.clip('가나다', 4), '가나다');

// 매체별 상태
const k20 = '가'.repeat(20), k21 = '가'.repeat(21);
assert.strictEqual(T.measure(k20, 'kakao').state, 'ok');
assert.strictEqual(T.measure(k21, 'kakao').state, 'over');
assert.strictEqual(T.measure('가'.repeat(26), 'naver').state, 'cut');
assert.strictEqual(T.measure('가'.repeat(26), 'naver').shown, '가'.repeat(25) + '…');
assert.strictEqual(T.measure('가'.repeat(80), 'shorts').state, 'cut');
assert.strictEqual(T.measure('가'.repeat(101), 'shorts').state, 'over');
assert.strictEqual(T.measure('가'.repeat(500), 'insta').state, 'cut');   // 인스타는 입력 한도를 두지 않음(공식 근거 없음)
// 공식 근거가 있는 값만 한도로 쓴다
assert.deepStrictEqual(Object.entries(T.MEDIA).filter(([, m]) => m.hard).map(([k, m]) => [k, m.hard]), [['shorts', 100], ['kakao', 20]]);
for (const m of Object.values(T.MEDIA)) if (m.hard !== m.show) assert(/대략/.test(m.src), m.name + ' 안내에 대략이 없음');

// 과장 말 알림
assert.deepStrictEqual(T.measure('충격! 역대급 할인', 'naver').hype, ['충격', '역대급']);
assert.deepStrictEqual(T.measure('동네 도서관 주말 안내', 'naver').hype, []);

// 받침에 맞춘 조사
assert.strictEqual(T.josa('도서관', '과', '와'), '과');
assert.strictEqual(T.josa('모임', '과', '와'), '과');
assert.strictEqual(T.josa('어린이', '과', '와'), '와');

// 글에서 후보: 낱말은 글에서만, 숫자를 지어내지 않음, 과장 말 없음
const text = `동네 도서관이 이번 주말부터 저녁 아홉 시까지 문을 엽니다. 도서관은 어린이 자료실도 함께 엽니다.
어린이 자료실에서는 그림책 모임이 열립니다. 도서관 모임은 누구나 신청할 수 있습니다. 모임 신청은 도서관 누리집에서 합니다.`;
const cs = T.candidates(text);
assert(cs.length >= 3, '후보가 셋보다 적음: ' + cs);
for (const c of cs) {
  assert(!/\d/.test(c), '숫자가 들어간 후보: ' + c);
  assert.deepStrictEqual(T.hype(c), [], '과장 말이 들어간 후보: ' + c);
}
assert(cs[0].includes('도서관'), '가장 많이 나온 낱말이 첫 후보에 없음: ' + cs[0]);
// 핵심 낱말이 둘 넘으면 첫 후보에 낱말이 둘 들어가고, 낱말 하나짜리 틀은 맨 뒤
assert(cs[0].includes('도서관') && cs[0].includes('어린이'), '첫 후보에 낱말 둘이 없음: ' + cs[0]);
assert.strictEqual(cs[cs.length - 1], '도서관 알아보기');
assert(cs.includes('도서관 알아보기'));
assert(!cs.some(c => /이것만|알면 돼요/.test(c)), '장담하는 틀: ' + cs);
assert(cs.some(c => /도서관과 /.test(c)), '받침 조사: ' + cs);
assert.deepStrictEqual(T.candidates('정리 방법을 적었어요. 정리 순서를 알려 드려요. 서랍 정리가 먼저예요.').filter(c => c.endsWith('하는 법')), ['정리 하는 법']);
assert.deepStrictEqual(T.candidates('반복되는 낱말이 하나도 없는 짧지 않은 글입니다 정말로요'), []);

// 조사가 붙은 채 뽑힌 낱말(「주말에」)은 떼고 끼운다, 어린이·회의 같은 낱말 끝은 그대로
const cj = T.candidates('주말에는 도서관이 늦게까지 열어요. 주말에는 모임도 있어요. 도서관 모임은 주말에는 붐벼요. 도서관 회의 회의');
assert(!cj.some(c => /주말에/.test(c)), '조사 남음: ' + cj);
assert(cj.some(c => /주말/.test(c)), '주말이 빠짐: ' + cj);
// 부탁 문장은 영어·짧은 글도 된다
assert.strictEqual(T.whyAsk('This is an English paragraph.'), '');
assert.strictEqual(T.whyAsk('짧은 글'), '');
assert(T.whyAsk('  ').includes('넣어 주세요'));
assert(T.whyAsk('😀✨').includes('글자가 없어요'));

// 틀린 입력 여섯(글 칸)
const bad = [['', '넣어 주세요'], ['   \n ', '넣어 주세요'], ['😀😀😀✨✨', '글자가 없어요'], ['짧은 글이에요', '20자 넘게'],
  ['This is an English paragraph about libraries and weekend hours.', '한국어 글에서만']];
for (const [i, w] of bad) assert(T.why(i).includes(w), JSON.stringify(i) + ' → ' + T.why(i));
assert.strictEqual(T.why(text), '');
// 여섯째: 뽑을 낱말이 없는 글은 why 를 지나도 후보 0개(화면에서 안내)
assert.strictEqual(T.why('반복되는 낱말이 하나도 없는 짧지 않은 글입니다 정말로요'), '');
// 제목 칸
assert(T.whyTitles('').includes('한 줄에 하나씩'));
assert(T.whyTitles('😀\n✨').includes('글자가 없어요'));
assert.strictEqual(T.whyTitles('\n동네 도서관 안내\n\n'), '');
assert.deepStrictEqual(T.lines('\n가\n  \n 나 \n'), ['가', '나']);

// 부탁 문장: 매체·길이·과장 금지·지어낸 숫자 금지
const p = T.prompt('본문', 'kakao');
assert(p.includes('카톡 채널 메시지 제목 후보 5개'));
assert(p.includes('20자 안쪽(공백 포함)'));
assert(p.includes('지어내지 말고') && p.includes('과장·낚시'));
assert(T.prompt('본문', 'naver').includes('25자 안팎으로(검색 결과에서 대략 이만큼 보여요)'));
assert(T.prompt('본문', 'shorts').includes('60자 안팎'));

console.log(`제목 만들기 시험 통과: 매체 4, 후보 ${cs.length}개(${cs.join(' / ')}), 틀린 입력 6, 부탁 문장 4매체`);
