// 요약 낱말 뽑기 시험(요약 쪽은 내렸고, 제목 만들기가 summary.js 를 같이 쓴다). 사용: node _build/test_lab_summary.js
// 추려 보기가 원문 문장만 원래 순서로 고르는지, 핵심 낱말, 틀린 입력 여섯 가지, 붙여 넣을 문장에 글 전문이 들어가는지 본다.
const assert = require('assert');
const { pick, keywords, why, prompt, LENGTH, MAX } = require('../_templates/lab/summary.js');

const NEWS = [
  '시는 내년부터 동네 도서관 열 곳의 문 여는 시간을 밤 열 시까지 늘린다고 밝혔다.',
  '도서관 연장 운영은 시민 설문에서 가장 많이 나온 요청이었다.',
  '시는 이를 위해 사서 스무 명을 새로 뽑고 자원봉사자도 모집한다.',
  '연장 운영 도서관은 시 누리집에서 확인할 수 있다.',
  '한편 주말에는 어린이 책 읽기 모임도 새로 열린다.',
  '어린이 모임은 도서관마다 한 달에 두 번 열린다.',
  '시 관계자는 도서관이 밤에도 동네 사랑방이 되길 바란다고 말했다.',
].join(' ');

for (const [k, n] of [['three', 3], ['para', 5]]) {
  const p = pick(NEWS, LENGTH[k].n);
  assert.strictEqual(p.length, n, k);
  p.forEach(s => assert(NEWS.includes(s), '원문에 없는 문장: ' + s));
  const at = p.map(s => NEWS.indexOf(s)); assert.deepStrictEqual(at, [...at].sort((a, b) => a - b), '원래 순서');
}
assert(pick(NEWS, 3)[0].startsWith('시는 내년부터'), '첫 문장 가중');
assert.deepStrictEqual(pick('짧은 글이에요. 두 문장뿐이에요.', 3), ['짧은 글이에요.', '두 문장뿐이에요.']);
const k = keywords(NEWS);
assert(k.includes('도서관'), '핵심 낱말: ' + k.join(','));
assert(!k.some(w => /[은는이가을를]$/.test(w) && w.length === 1));

// 틀린 입력 여섯 가지
assert(why('').includes('넣어 주세요'));
assert(why('  \n ').includes('넣어 주세요'));
assert(why('짧은 글이야').includes('10자'));
assert(why('This news article is written only in English words.').includes('한국어'));
assert(why('😀😀😀😀😀😀😀😀😀😀😀').includes('이모지'));
const big = (NEWS + " ").repeat(100);
assert(big.length > MAX && why(big) === '' && pick(big.slice(0, MAX), 3).length === 3);

// 붙여 넣을 문장에는 넣은 글 전문이 그대로 들어간다
assert(prompt(NEWS, 'three').includes(NEWS) && prompt(NEWS, 'words').includes('핵심 낱말'));

console.log(`요약 시험 통과: 세 줄 ${pick(NEWS, 3).length}문장, 한 문단 ${pick(NEWS, 5).length}문장, 핵심 낱말 ${k.join('·')}`);
