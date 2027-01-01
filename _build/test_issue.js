// 「오늘의 이슈·숫자」 확인.  node _build/test_issue.js <카드별 확인 기록 파일>
// 확인 기록은 저장소 밖에 둔다. 카드마다 「## 카드 id」 아래에 서로 다른 두 곳의 https 주소가 있어야 한다.
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(root, 'issue/index.html'), 'utf8');
const raw = fs.readFileSync(path.join(root, 'issue/data/cards.json'), 'utf8');
const { cards } = JSON.parse(raw);
const record = process.argv[2];
assert(record, '확인 기록 파일 자리를 넘겨 주세요: node _build/test_issue.js <파일>');
const sections = fs.readFileSync(record, 'utf8').split(/^## /m).slice(1);
const hosts = id => new Set((sections.find(s => s.split('\n')[0].trim() === id)?.match(/https:\/\/[^\s)]+/g) || []).map(u => new URL(u).hostname));
for (const c of cards) {
  assert(hosts(c.id).size >= 2, `${c.id}: 서로 다른 두 곳이 적혀 있지 않습니다`);
  assert(['맞음', '맥락 다름', '확인 안 됨'].includes(c.verdict) && c.series.length > 1, c.id);
  assert(c.verdict !== '맥락 다름' || c.short, `${c.id}: 접힌 줄에 쓸 짧은 말이 없습니다`);
}
// 손님에게 나가는 파일에는 주소와 본 시각을 두지 않는다
assert(!/https?:|"sources"|"checkedAt"|"seenAt"/.test(raw), 'cards.json 에 확인 기록이 남아 있습니다');
assert(!page.includes('출처'), '화면에 출처 글이 남아 있습니다');
assert(!/fetch\(\s*['"`]https?:/.test(page) && !/<(script|img|iframe)[^>]+src=["']https?:/.test(page) && !/fonts\.googleapis|assets\/site\.css"/.test(page));
console.log('자체 시험 통과');
