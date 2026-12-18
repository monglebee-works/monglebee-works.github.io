// 내린 랩 도구 시험: node _build/test_lab_down.js
// 번역·AI 글 검사·맞춤법 검사·요약·바꿔 쓰기 다섯 쪽이 빌드·목록·이웃 안내·사이트맵에 남지 않고,
// 같이 쓰던 summary.js(제목 만들기)·rewrite.js(문장 다듬기)는 그대로 있는지 본다. 빌드(python3 _build/build.py) 뒤에 돌린다.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), TPL = path.join(ROOT, '_templates', 'lab');
const DOWN = ['translate', 'ai-check', 'spell', 'summary', 'rewrite'];
const pages = JSON.parse(fs.readFileSync(path.join(TPL, 'pages.json'), 'utf8'));
for (const s of DOWN) {
  assert(!pages.some(p => p.slug === s), `pages.json 에 ${s}`);
  assert(!pages.some(p => (p.next || []).includes(s)), `이 도구 다음엔에 ${s}`);
  assert(!fs.existsSync(path.join(TPL, s + '.html')), `템플릿 ${s}.html`);
  assert(!fs.existsSync(path.join(ROOT, 'lab', s)), `빌드 폴더 lab/${s}/`);
  assert(!fs.existsSync(path.join(ROOT, 'img', 'og', `lab-${s}.png`)), `공유 그림 ${s}`);
}
// 공개되는 HTML·사이트맵 어디에도 다섯 주소가 없다
const re = new RegExp(`/lab/(${DOWN.join('|')})/`);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
  const f = path.join(d, e.name);
  if (e.isDirectory()) return /^(\.|_|node_modules$)/.test(e.name) ? [] : walk(f);
  return /\.(html|xml|txt|json)$/.test(e.name) ? [f] : [];
});
for (const f of walk(ROOT)) assert(!re.test(fs.readFileSync(f, 'utf8')), `내린 주소가 남음: ${path.relative(ROOT, f)}`);
// 같이 쓰는 코드는 남고, 쓰는 쪽이 그대로 싣는다
const by = Object.fromEntries(pages.map(p => [p.slug, p]));
assert.deepStrictEqual(by.title.js, ['summary.js', 'title.js']);
assert.deepStrictEqual(by.polish.js, ['rewrite.js', 'polish.js']);
for (const f of ['summary.js', 'rewrite.js']) { assert(fs.existsSync(path.join(TPL, f))); assert(fs.existsSync(path.join(ROOT, 'lab', f))); }
console.log('내린 도구 시험 통과');
