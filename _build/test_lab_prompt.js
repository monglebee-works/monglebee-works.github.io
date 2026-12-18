// 프롬프트 만들기 시험: node _build/test_lab_prompt.js
const assert = require('assert');
const P = require('../_templates/lab/prompt.js');

// 아무것도 안 채우면 꼭 있어야 할 칸은 [ ] 빈칸, 고르지 않은 칸의 줄은 없음
const empty = {};
for (const t of Object.keys(P.TASKS)) {
  const s = P.build(t, empty);
  assert(P.gaps(s).length >= 1, t + ' 빈칸 없음');
  assert(!/\n\n\n/.test(s) && !/^\s*$/m.test(s.replace('\n\n글:', '')), t + ' 빈 줄: ' + JSON.stringify(s));
  assert(!/말투는|길이는/.test(s), t + ' 고르지 않은 칸의 줄이 들어감');
}
assert.deepStrictEqual(P.gaps(P.build('blog', empty)), ['글 주제를 적어 주세요']);
assert.deepStrictEqual(P.gaps(P.build('email', empty)), ['받는 사람을 적어 주세요', '메일로 전할 일을 적어 주세요']);   // 「[ ] 빈칸으로 남겨」 설명은 세지 않음
assert.deepStrictEqual(P.gaps(P.build('summary', { topic: '회의록' })), ['요약할 글을 여기에 붙여 넣어 주세요']);

// 채우면 그 말이 들어가고 받침 조사가 맞음
const blog = P.build('blog', { topic: '동네 도서관 주말 이용', who: '아이와 다니는 부모', tone: P.TASKS.blog.tone[1][0], length: P.TASKS.blog.length[1][0], format: P.TASKS.blog.format[1][0], avoid: '과장된 표현' });
assert(blog.startsWith('동네 도서관 주말 이용에 대한 블로그 글을 써 주세요.'));
assert(blog.includes('읽을 사람은 아이와 다니는 부모예요.'));
assert(blog.includes('말투는 부드러운 존댓말(-요)로 해 주세요.'));
assert(blog.includes('길이는 짧게, 세 문장에서 다섯 문장 안팎으로 써 주세요.'));
assert(blog.includes('핵심을 목록으로 정리한 글로'));
assert(blog.includes('지어내지 말고'));
assert(blog.trim().endsWith('피해 주세요: 과장된 표현'));
assert.strictEqual(P.why(blog), '');
assert(P.build('summary', { topic: '뉴스 기사', who: '학생' }).includes('아래 뉴스 기사를 요약해 주세요.\n요약을 읽을 사람은 학생이에요.'));
assert(P.build('summary', { topic: '회의록' }).startsWith('아래 회의록을 요약해 주세요.'));
assert(P.build('summary', {}).startsWith('아래 글을 요약해 주세요.'));   // 종류를 비우면 「글」
assert(P.build('blog', {}).includes('소제목 두세 개로 나눈 글로'));
assert(P.TASKS.image.noClaude && !P.TASKS.blog.noClaude);
// 피할 것은 요약의 붙여 넣을 글 앞에 온다
const sum = P.build('summary', { topic: '회의록', avoid: '어려운 말' });
assert(sum.indexOf('피해 주세요') < sum.indexOf('글:'));
// 그림: 길이 칸 없음, 느낌·모양
assert.strictEqual(P.TASKS.image.length, null);
const img = P.build('image', { topic: '창가의 고양이', tone: P.TASKS.image.tone[1][0], format: P.TASKS.image.format[1][0], length: '길게, 1,000자 안팎으로' });
assert(img.startsWith('창가의 고양이를 그린 그림을 만들어 주세요.'));
assert(img.includes('느낌은 따뜻한 그림책 느낌으로') && img.includes('그림 모양: 가로로 긴 꼴(16:9)') && !img.includes('1,000자'));

// 틀린 입력
assert(P.why('').includes('비어 있어요'));                                     // 1 빈 글칸
assert(P.why('  \n ').includes('비어 있어요'));                                // 2 공백만
assert(P.why('😀✨🙏').includes('글자가 없어요'));                              // 3 이모지만
assert(P.why('가'.repeat(P.MAX + 1)).includes('너무 길어요'));                  // 4 너무 긺
assert(P.why(P.build('email', {})).startsWith('빈칸 2곳을 먼저 채워 주세요: 받는 사람을 적어 주세요, 메일로 전할 일을 적어 주세요'));   // 5 빈칸 남음
assert(P.whyTopic('😀😀').includes('글자가 없어요'));                           // 6 주제가 이모지만
assert(P.whyTopic('가'.repeat(201)).includes('200자'));                         //   주제가 너무 긺
assert.strictEqual(P.whyTopic(''), '');
// 쓴 사람이 넣은 [ ] 는 빈칸으로 세지 않게 ( ) 로
const br = P.build('blog', { topic: '[중요] 도서관 안내', avoid: '[광고 문구]' });
assert(br.startsWith('(중요) 도서관 안내에 대한') && br.includes('피해 주세요: (광고 문구)'));
assert.strictEqual(P.why(br), '');
// 주제 줄바꿈은 한 칸으로
assert(P.build('blog', { topic: '도서관\n\n안내' }).startsWith('도서관 안내에 대한'));
// 개인정보처럼 보이는 글 알림(막지 않음)
assert.deepStrictEqual(P.privacy('연락처 010-1234-5678, mail@example.com'), ['휴대폰 번호', '이메일 주소']);
assert.deepStrictEqual(P.privacy('900101-1234567'), ['주민등록번호']);
assert.deepStrictEqual(P.privacy(blog), []);
// 지어낸 숫자 없음: 고르지 않으면 틀에 숫자가 없다(길이·모양처럼 고른 값만)
for (const t of Object.keys(P.TASKS)) assert(!/\d/.test(P.build(t, { topic: '도서관' }).replace(/\(1:1\)/, '')), t + ' 숫자');

// 단추 막힘: 빈칸 있음 → 막힘 한 줄, 채움 → 풀림
assert.strictEqual(P.gate(P.build('blog', {})), '빈칸 1곳을 채우면 복사할 수 있어요.');
assert.strictEqual(P.gate(P.build('email', {})), '빈칸 2곳을 채우면 복사할 수 있어요.');
assert.strictEqual(P.gate(P.build('blog', { topic: '도서관' })), '');
assert.strictEqual(P.gate(''), '부탁 문장을 만들면 복사할 수 있어요.');
assert.strictEqual(P.gate('😀✨'), '부탁 문장을 고치면 복사할 수 있어요.');

console.log(`프롬프트 만들기 시험 통과: 일 ${Object.keys(P.TASKS).length}가지, 틀린 입력 6(+주제 길이·대괄호·줄바꿈), 개인정보 알림 3`);
