// AI 에이전트 원클릭 세팅기 시험: node _build/test_lab_setting.js
// 항목마다 YAML 이 열리는지, 지킴 일곱 가지가 다 있는지, 20줄 넘는지, 금지 낱말이 없는지, 주소가 공식 안내 주소인지 본다.
const assert = require('assert');
const S = require('../_templates/lab/setting.js');

// 글은 YAML 이다. 파이썬 yaml.safe_load 로 열 가지를 한 번에 검사한다(없으면 SETTING_PY 로 파이썬 경로를 준다)
const KEYS = ['reply_lang', 'request', 'agent', 'task', 'interview', 'rules', 'steps', 'plan', 'verify', 'on_fail', 'undo', 'sources'];
// 말투(재 본 척·무료 생색)와 내부 말은 한 줄도 넣지 않는다. 내부 낱말 목록은 저장소에 두지 않고, 있으면 SETTING_BAN 파일(한 줄에 하나)에서 더 읽는다
const BAN = ['직접 써 보고', '재 본', '재봤', '무료로 내놓', '온톨로지', '훅 구조', '/Users/', '몽글비'];
if (process.env.SETTING_BAN) BAN.push(...require('fs').readFileSync(process.env.SETTING_BAN, 'utf8').split('\n').map(x => x.trim()).filter(Boolean));
const HOSTS = ['code.claude.com', 'claude.ai', 'claude.com', 'github.com', 'raw.githubusercontent.com', 'chatgpt.com', 'help.openai.com', 'developers.openai.com',
  'orca.dev', 'git-scm.com', 'nodejs.org', 'ffmpeg.org', 'agents.md'];

assert(S.ITEMS.length >= 8 && S.ITEMS.length <= 12, '항목 수 ' + S.ITEMS.length);
assert.deepStrictEqual([...new Set(S.ITEMS.map(i => i.group))].sort(), Object.keys(S.GROUPS).sort());
assert.strictEqual(new Set(S.ITEMS.map(i => i.id)).size, S.ITEMS.length, 'id 겹침');
const yaml = require('child_process').spawnSync(process.env.SETTING_PY || 'python3', ['-I', '-c', `import sys,json,yaml
for t in json.load(sys.stdin):
    d = yaml.safe_load(t)
    assert t.startswith('reply_lang: ko\\n') and d['reply_lang'] == 'ko'
    print(json.dumps(d, ensure_ascii=False))`], { input: JSON.stringify(S.ITEMS.map(i => S.make(i))), encoding: 'utf8' });
assert.strictEqual(yaml.status, 0, 'YAML 검사 실패: ' + yaml.stderr);
const docs = yaml.stdout.trim().split('\n').map(l => JSON.parse(l));
S.ITEMS.forEach((it, n) => {
  const d = docs[n], r = d.rules;
  assert.deepStrictEqual(Object.keys(d), KEYS.concat('also_ask').filter(k => k in d && k !== 'also_ask'), `${it.id}: 최상위 칸 순서`);
  // 지킴 항목 일곱 개
  assert.strictEqual(d.interview.mode, 'one_question_at_a_time', `${it.id}: 한 번에 하나씩`);
  assert.strictEqual(r.commands, 'official_docs_only', `${it.id}: 공식 명령만`);
  assert.deepStrictEqual(r.before_change, ['show_plan', 'ask_confirm', 'backup'], `${it.id}: 바꾸기 전 계획·확인·백업`);
  assert.deepStrictEqual(r.never_ask, ['password', 'api_key', 'auth_code'], `${it.id}: 비밀번호·키`);
  assert.strictEqual(r.paid_features.action, 'ask_first', `${it.id}: 유료는 먼저`);
  assert(d.verify.length >= 1, `${it.id}: 시험`);
  assert(d.undo.length >= 1 && d.steps.at(-1).report.includes('undo_command'), `${it.id}: 되돌리는 법`);
});
for (const it of S.ITEMS) {
  const t = S.make(it);
  assert(S.lines(t) > 20, `${it.id}: ${S.lines(t)}줄`);
  for (const b of BAN) assert(!t.includes(b), `${it.id}: 금지 낱말 「${b}」`);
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
console.log(`AI 에이전트 원클릭 세팅기 시험 통과: 항목 ${S.ITEMS.length}개, 줄 수 ${S.ITEMS.map(i => S.lines(S.make(i))).join('·')}, 금지 낱말 ${BAN.length}개 중 0`);
