// 번역 시험: node _build/test_lab_translate.js
// 글자로 원문 언어 알아내기, 틀린 입력, 부탁 문장(언어·말투·고유 이름·전문)을 본다.
// 크롬 번역 기능 화면 길은 브라우저에서 가짜 기능으로 따로 시험한다(_docs/도구기록/20261218-번역.md).
const assert = require('assert');
const { guess, why, prompt, LANG, MAX } = require('../_templates/lab/translate.js');

const G = [
  ['다음 주 토요일에 도서관에서 만나요.', 'ko'],
  ['Please send me the file by Friday.', 'en'],
  ['来週の土曜日に図書館で会いましょう。', 'ja'],
  ['すみません、トイレはどこですか？', 'ja'],
  ['东京', 'zh'],
  ['我们下周六在图书馆见面吧。', 'zh'],
  ['Hẹn gặp bạn ở thư viện vào thứ Bảy tuần sau.', 'vi'],
  ['Cảm ơn bạn rất nhiều!', 'vi'],
  ['오늘 meeting 은 3시예요.', 'ko'],   // 한국어에 영어 낱말이 섞여도 한국어
  ['Café au lait, please.', 'en'],   // 성조 글자 하나로 베트남어가 되지 않게
  ['Привет, как дела?', ''],   // 다섯 언어 밖
  ['مرحبا', ''],
];
for (const [t, want] of G) assert.strictEqual(guess(t), want, `알아내기: ${t}`);

// 틀린 입력: 빈칸, 공백, 이모지만, 너무 짧음, 알 수 없는 언어, 같은 언어 둘, 너무 긴 글은 막지 않음
assert.match(why('', 'ko', 'en'), /넣어 주세요/);
assert.match(why('  \n ', 'ko', 'en'), /넣어 주세요/);
assert.match(why('😀🎉✨', '', 'en'), /이모지/);
assert.match(why('a', 'en', 'ko'), /2자 이상/);
assert.match(why('Привет, как дела?', guess('Привет, как дела?'), 'ko'), /직접 골라/);
assert.match(why('안녕하세요', 'ko', 'ko'), /둘 다 한국어예요/);
const big = 'Hello world. '.repeat(1000);
assert.ok(big.length > MAX && why(big, 'en', 'ko') === '', '아주 긴 글은 막지 않고 앞 1만 자만 옮긴다');
assert.strictEqual(why('Hello', 'en', 'ko'), '');

// 부탁 문장
const p = prompt('今日はいい天気ですね。山田さんの店で会いましょう。', 'ja', 'ko', 'polite');
assert.ok(p.startsWith('아래 일본어 글을 한국어로 번역해 주세요.'));
assert.ok(p.includes('존댓말(-요 말투)로') && p.includes('고유 이름은 바꾸지 말고') && p.includes('숫자·날짜·단위'));
assert.ok(p.includes('今日はいい天気ですね。山田さんの店で会いましょう。'), '전문이 들어간다');
assert.ok(prompt('안녕', 'ko', 'ja', 'casual').includes('편한 말투(반말)로'));
assert.ok(prompt('안녕', 'ko', 'vi', 'polite').includes('베트남어로 번역') && prompt('안녕', 'ko', 'vi', 'polite').includes('정중한 말투로'));
assert.ok(prompt('hi there', '', 'ko', 'casual').startsWith('아래 글을 한국어로'), '원문 언어를 모르면 AI에게 맡긴다');
for (const k of Object.keys(LANG)) assert.ok(LANG[k].name && LANG[k].polite && LANG[k].casual);

console.log(`번역 시험 통과: 알아내기 ${G.length}, 틀린 입력 6(+같은 언어), 부탁 문장 5언어`);
