// AI 원클릭 세팅 시험: node _build/test_lab_setting.js
// 항목마다 글에 다섯 단계와 지킬 것이 다 있는지, 20줄 넘는지, 금지 낱말이 없는지, 주소가 공식 안내 주소인지 본다.
const assert = require('assert');
const S = require('../_templates/lab/setting.js');

const STEPS = ['## 1단계. 먼저 물어보기', '## 2단계. 답에 맞춰 설치·설정', '## 3단계. 바꾸기 전 백업과 확인', '## 4단계. 잘 됐는지 시험', '## 5단계. 되돌리는 법'];
const MUST = ['한 번에 하나씩', '이렇게 바꿀게요, 괜찮아요?', '비밀번호, API 키', '돈이 드는 일', 'backup', '참고한 공식 안내'];
// 말투(재 본 척·무료 생색)와 내부 말은 한 줄도 넣지 않는다. 내부 낱말 목록은 저장소에 두지 않고, 있으면 SETTING_BAN 파일(한 줄에 하나)에서 더 읽는다
const BAN = ['직접 써 보고', '재 본', '재봤', '무료로 내놓', '온톨로지', '훅 구조', '/Users/', '몽글비'];
if (process.env.SETTING_BAN) BAN.push(...require('fs').readFileSync(process.env.SETTING_BAN, 'utf8').split('\n').map(x => x.trim()).filter(Boolean));
const HOSTS = ['code.claude.com', 'claude.ai', 'claude.com', 'github.com', 'raw.githubusercontent.com', 'chatgpt.com', 'help.openai.com', 'developers.openai.com',
  'orca.dev', 'git-scm.com', 'nodejs.org', 'ffmpeg.org', 'agents.md'];

assert(S.ITEMS.length >= 8 && S.ITEMS.length <= 12, '항목 수 ' + S.ITEMS.length);
assert.deepStrictEqual([...new Set(S.ITEMS.map(i => i.group))].sort(), Object.keys(S.GROUPS).sort());
assert.strictEqual(new Set(S.ITEMS.map(i => i.id)).size, S.ITEMS.length, 'id 겹침');
for (const it of S.ITEMS) {
  const t = S.make(it);
  let at = -1;
  for (const h of STEPS) { const i = t.indexOf(h); assert(i > at, `${it.id}: ${h} 없음 또는 순서 틀림`); at = i; }
  for (const m of MUST) assert(t.includes(m), `${it.id}: 「${m}」 없음`);
  assert(S.lines(t) > 20, `${it.id}: ${S.lines(t)}줄`);
  for (const b of BAN) assert(!t.includes(b), `${it.id}: 금지 낱말 「${b}」`);
  // 1단계 질문: 컴퓨터·붙여 넣은 곳·하려는 일·저장 위치·숙련도
  for (const q of ['컴퓨터 종류', '붙여 넣은 곳', '저장 위치', '숙련도']) assert(t.includes(q), `${it.id}: 질문 「${q}」 없음`);
  assert(/하려는 일|함께 쓰는 에이전트/.test(t), `${it.id}: 하려는 일 질문 없음`);
  for (const u of t.match(/https?:\/\/[^\s)'"]+/g)) {
    const h = new URL(u).hostname;
    assert(HOSTS.includes(h), `${it.id}: 공식 안내 목록에 없는 주소 ${u}`);
  }
  assert(it.src.length >= 1, `${it.id}: 출처 없음`);
  assert(/^세팅-[a-z-]+\.md$/.test(S.fileName(it)), S.fileName(it));
  // 어미가 겹친 글자 틀림(쓸할·할할 등) 없음
  assert(!/(쓸|할|볼|갈|올|줄|읽을|만들)할|을를|를을|은는|는은|요요/.test(t), `${it.id}: 겹친 어미 ${(t.match(/.{0,8}((쓸|할|볼|갈|올|줄|읽을|만들)할|을를|를을|은는|는은|요요).{0,8}/)||[])[0]}`);
  // sudo 를 돌리라는 글 없음(보여 주고 묻기만)
  assert(!/sudo [a-z]/.test(t), `${it.id}: sudo 명령`);
}
console.log(`AI 원클릭 세팅 시험 통과: 항목 ${S.ITEMS.length}개, 줄 수 ${S.ITEMS.map(i => S.lines(S.make(i))).join('·')}, 금지 낱말 ${BAN.length}개 중 0`);
