// 문장 바꿔 쓰기 시험: node _build/test_lab_rewrite.js
// 말투마다 바꿀 것은 정확히 바꾸고, 헷갈리는 것은 그대로 두는지 본다.
const assert = require('assert');
const { convert, why, prompt, keepList, MAX } = require('../_templates/lab/rewrite.js');
const one = (s, t, keep) => convert(s, t, keep).text;

// [원문, 존댓말, 반말, 회사 말투]
const CASES = [
  ['오늘 모임을 합니다.', '오늘 모임을 해요.', '오늘 모임을 해.', '오늘 모임을 합니다.'],
  ['자료는 미리 보냈습니다.', '자료는 미리 보냈어요.', '자료는 미리 보냈어.', '자료는 미리 보냈습니다.'],
  ['밥 먹었어?', '밥 먹었어요?', '밥 먹었어?', '밥 먹었습니까?'],
  ['내일은 쉬는 날입니다.', '내일은 쉬는 날이에요.', '내일은 쉬는 날이야.', '내일은 쉬는 날입니다.'],
  ['여기는 학교예요.', '여기는 학교예요.', '여기는 학교야.', '여기는 학교입니다.'],
  ['저는 학생이에요.', '저는 학생이에요.', '저는 학생이야.', '저는 학생입니다.'],
  ['결과가 좋다.', '결과가 좋아요.', '결과가 좋다.', '결과가 좋습니다.'],
  ['지금 집에 간다.', '지금 집에 가요.', '지금 집에 간다.', '지금 집에 갑니다.'],
  ['책을 읽는다.', '책을 읽어요.', '책을 읽는다.', '책을 읽습니다.'],
  ['이건 큰 문제가 아니에요.', '이건 큰 문제가 아니에요.', '이건 큰 문제가 아니야.', '이건 큰 문제가 아닙니다.'],
  ['잘 모르겠어요.', '잘 모르겠어요.', '잘 모르겠어.', '잘 모르겠습니다.'],
  ['답을 몰라요.', '답을 몰라요.', '답을 몰라.', '답을 모릅니다.'],
  ['곧 끝날 거예요.', '곧 끝날 거예요.', '곧 끝날 거야.', '곧 끝날 겁니다.'],
  ['선생님이 오십니다.', '선생님이 오세요.', '선생님이 오십니다.', '선생님이 오십니다.'],
  ['언제 갑니까?', '언제 가요?', '언제 가?', '언제 갑니까?'],
  ['정말 재미있네요.', '정말 재미있네요.', '정말 재미있네.', '정말 재미있네요.'],
  ['그렇죠?', '그렇죠?', '그렇지?', '그렇죠?'],
  ['이번 계획이다.', '이번 계획이에요.', '이번 계획이다.', '이번 계획입니다.'],
  ['문을 엽니다.', '문을 열어요.', '문을 열어.', '문을 엽니다.'],
  ['좀 도와줘.', '좀 도와줘요.', '좀 도와줘.', '좀 도와줘.'],   // 시키는 말은 합쇼체로 바꾸지 않음
];
for (const [src, y, c, f] of CASES) {
  assert.strictEqual(one(src, 'polite'), y, `존댓말: ${src}`);
  assert.strictEqual(one(src, 'soft'), y, `부드럽게: ${src}`);
  assert.strictEqual(one(src, 'casual'), c, `반말: ${src}`);
  assert.strictEqual(one(src, 'formal'), f, `회사 말투: ${src}`);
}

// 헷갈리면 바꾸지 않고 「그대로 둔 곳」으로 센다
const SAME = [
  ['물건을 삽니다.', 'polite'],   // 사다·살다
  ['노래를 듣습니다.', 'polite'],   // 듣다는 낱말 표에 없음(들어요)
  ['그건 제 고양이야.', 'formal'],   // 고양이+야 / 고양+이야
  ['많이 도와요.', 'formal'],   // 돕다 → 「도옵니다」가 되지 않게
  ['저녁은 먼저 먹어.', 'formal'],   // 시키는 말 → 「먹습니다」가 되지 않게
  ['표는 내가 살게.', 'polite'],   // -ㄹ게 는 모름, 표시만
  // 관문 검토에서 나온 틀린 바꿈(1차 반려)
  ['일을 동생에게 맡깁니다.', 'polite'],   // 「깁니다(길다)」로 읽혀 「맡길어요」가 되면 안 됨
  ['반 아이들을 이끕니다.', 'polite'],
  ['쓰레기를 줄입니다.', 'polite'],   // 줄이다: 이름씨+입니다가 아님
  ['산이 잘 보입니다.', 'polite'],
  ['로봇이 움직입니다.', 'casual'],
  ['물을 끓입니다.', 'polite'],
  ['이 말은 자주 쓰입니다.', 'polite'],
  ['감기 조심해요.', 'formal'],   // 권하는 말 → 「조심합니다」가 되면 뜻이 바뀜
  ['같이 먹어요.', 'formal'],
  ['가만히 있어!', 'formal'],
  ['여기 앉아요.', 'formal'],
  ['이건 스티커요.', 'formal'],
  ['이건 내 꺼요.', 'formal'],
  ['확인해 주십시오.', 'casual'],
  ['같이 가자.', 'polite'],
  ['밥 먹었니?', 'polite'],
  ['어디 가?', 'formal'],
  ['잘 지내?', 'polite'],
  ['이쪽으로 앉으세요.', 'formal'],   // 세요: 부탁인지 알 수 없음
  ['이쪽으로 앉으세요.', 'casual'],
  ['신발을 신다.', 'formal'],   // 신다 → 「십니다」가 되지 않게
  ['새가 하늘을 날다.', 'formal'],   // ㄹ 받침(낱말 표 밖)
];
for (const [src, t] of SAME) {
  const r = convert(src, t);
  assert.strictEqual(r.text, src, `그대로: ${src} (${t})`);
  assert.strictEqual(r.n.unsure, 1, `표시: ${src} (${t})`);
}
// 마침표 없는 줄 끝(목록·제목)의 이름씨는 건드리지 않음
assert.strictEqual(one('장소: 베란다', 'formal'), '장소: 베란다');
assert.strictEqual(one('이건 베란다.', 'formal'), '이건 베란다.');
assert.strictEqual(one('준비물: 스피커', 'polite'), '준비물: 스피커');
assert.strictEqual(one('지난여름엔 동해', 'polite'), '지난여름엔 동해');
// 끝에 이모지·~·ㅎㅎ 가 붙어도 문장 끝으로 본다
assert.strictEqual(one('감사해요 😊', 'casual'), '감사해 😊');
assert.strictEqual(one('좋아요~', 'formal'), '좋습니다~');
assert.strictEqual(one('알겠어요ㅎㅎ', 'casual'), '알겠어ㅎㅎ');
// 이름씨로 끝나는 문장·「올해」는 건드리지 않음
assert.strictEqual(one('이건 비밀.', 'formal'), '이건 비밀.');
assert.strictEqual(one('벌써 올해.', 'formal'), '벌써 올해.');
assert.strictEqual(one('새해요.', 'formal'), '새해요.');

// 여러 문장·줄바꿈·따옴표, 바뀐 곳 표시
const long = '안녕하세요.\n오늘 모임을 합니다.\n그는 "좋아요"라고 했습니다.\n준비물은 공책입니다';
const r = convert(long, 'casual');
assert.strictEqual(r.text, '안녕하세요.\n오늘 모임을 해.\n그는 "좋아요"라고 했어.\n준비물은 공책이야');
assert.strictEqual(r.n.chg, 3); assert.strictEqual(r.n.unsure, 1);
assert.deepStrictEqual(r.parts.filter(p => p.k === 'chg').map(p => [p.was, p.t]), [['합니다', '해'], ['했습니다', '했어'], ['공책입니다', '공책이야']]);

// 지킬 낱말이 든 문장 끝은 그대로
assert.deepStrictEqual(keepList(' 몽글비,  꿀단지 ,,몽글비，벌집 '), ['몽글비', '꿀단지', '벌집']);
const k = convert('몽글비입니다. 꿀이 많습니다.', 'casual', ['몽글비']);
assert.strictEqual(k.text, '몽글비입니다. 꿀이 많아.'); assert.strictEqual(k.n.keep, 1);

// 틀린 입력 여섯 가지
assert.match(why(''), /넣어 주세요/);
assert.match(why('   \n '), /넣어 주세요/);
assert.match(why('😀🎉✨'), /이모지/);
assert.match(why('가'), /3자 이상/);
assert.match(why('Hello there, friend.'), /한국어/);
const big = '오늘 모임을 합니다. '.repeat(2000);
assert.ok(big.length > MAX && why(big) === '', '아주 긴 글은 막지 않고 앞 2만 자만 본다');

// 부탁 문장: 전문·말투·지킬 낱말
const pr = prompt('오늘 모임을 합니다.', 'formal', ['몽글비', '꿀단지']);
assert.ok(pr.includes('오늘 모임을 합니다.') && pr.includes('-습니다') && pr.includes('몽글비, 꿀단지'));
assert.ok(!prompt('가나다', 'soft').includes('그대로 두세요') && prompt('가나다', 'soft').includes('부드럽'));

console.log(`바꿔 쓰기 시험 통과: 말투 ${CASES.length}문장×4, 그대로 둘 것 ${SAME.length}, 틀린 입력 6`);
