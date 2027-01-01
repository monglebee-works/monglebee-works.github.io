// 배경 바꾸기 시험: node _build/test_lab_bgswap.js
// 바탕 채우기·자리 계산, 우리가 정한 색만 쓰는지, 배경 지우기 가르기 코드와 모델을 같이 쓰는지 본다.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const { COLORS, GRADS, SCALE, cover, spot, crisp, dropBits, vague, fileName } = require('../_templates/lab/bgswap.js');
const bg = require('../_templates/lab/bgcut.js');

// 바탕 사진: 가운데를 기준으로 잘라 결과를 빈틈없이 채운다(비율 유지)
const near = (a, b) => Math.abs(a - b) < 1e-9;
for (const [sw, sh, dw, dh] of [[4000, 3000, 1200, 900], [1000, 2000, 1200, 900], [3000, 1000, 800, 800], [64, 64, 4000, 3000]]) {
  const c = cover(sw, sh, dw, dh);
  assert(near(c.sw / c.sh, dw / dh), '비율');
  assert(c.sx >= -1e-9 && c.sy >= -1e-9 && c.sx + c.sw <= sw + 1e-9 && c.sy + c.sh <= sh + 1e-9, '사진 안');
  assert(near(c.sx, (sw - c.sw) / 2) && near(c.sy, (sh - c.sh) / 2), '가운데');
  assert(near(c.sw, sw) || near(c.sh, sh), '한쪽은 다 씀');
}
// 자리: 100%·가운데면 원래 자리, 크기를 줄여도 가운데가 그대로
assert.deepStrictEqual(spot(1200, 900, 100, 50, 50), { x: 0, y: 0, w: 1200, h: 900 });
const s = spot(1200, 900, 50, 50, 50); assert(s.x === 300 && s.y === 225 && s.w === 600 && s.h === 450);
const l = spot(1000, 1000, 40, 0, 100); assert(l.x === -200 && l.y === 800);
assert(SCALE.min === 30 && SCALE.max === 150);
assert.strictEqual(fileName('컵', 'image/jpeg'), '컵-배경바꿈.jpg');
assert.strictEqual(fileName('컵', 'image/png'), '컵-배경바꿈.png');

// 색은 우리가 정한 #RRGGBB 만(남의 그림·주소 없음), 이름이 겹치지 않음
for (const c of COLORS) assert(/^#[0-9A-F]{6}$/.test(c.hex) && c.label, c.id);
for (const g of GRADS) assert(/^#[0-9A-F]{6}$/.test(g.from) && /^#[0-9A-F]{6}$/.test(g.to) && g.from !== g.to, g.id);
assert.strictEqual(new Set([...COLORS, ...GRADS].map(x => x.id)).size, COLORS.length + GRADS.length);
assert(COLORS.some(c => c.hex === '#F6F6F3'), '몽글비 바탕색');

// 같이 쓰기: 쪽은 bgcut.js 다음 bgswap.js 를 싣고, 새 모델을 넣지 않는다. 배경 지우기(bg.js)는 부르지 않는다
const lab = path.join(__dirname, '..', '_templates', 'lab');
const page = JSON.parse(fs.readFileSync(path.join(lab, 'pages.json'), 'utf8')).find(p => p.slug === 'bgswap');
assert.deepStrictEqual(page.js, ['bgcut.js', 'bgswap.js']);
const js = fs.readFileSync(path.join(lab, 'bgswap.js'), 'utf8'), bgjs = fs.readFileSync(path.join(lab, 'bg.js'), 'utf8'), cutjs = fs.readFileSync(path.join(lab, 'bgcut.js'), 'utf8');
assert(!/\.onnx|assets\//.test(js), '배경 바꾸기에 새 모델·파일 없음');
assert(/self\.labBg/.test(js) && /await cut\(/.test(js));
// 옮겨 적은 가르기가 배경 지우기와 같은지: 아래 이음매 줄만 빼고 모든 줄이 bg.js 에도 있어야 한다
const SEAM = /^(\/\/|\(\(\)|let session|async function cut|if \(!alive\(\)\)|say\('배경을 가르는|return \{ w: pl\.w|const keptNote|const api|if \(typeof module)/;
const has = new Set(bgjs.split('\n').map(x => x.trim()));
const off = cutjs.split('\n').map(x => x.trim()).filter(x => x && !SEAM.test(x) && !has.has(x));
assert.deepStrictEqual(off, [], 'bg.js 와 달라진 줄');
assert(!/XMLHttpRequest|sendBeacon|method:\s*['"]POST|FormData|navigator\.share|https?:/.test(cutjs) && cutjs.match(/fetch\(/g).length === 1, '가르기의 fetch 는 모델·실행기 받기 하나뿐');
assert(!fs.existsSync(path.join(__dirname, '..', 'assets', 'lab-bgswap')));
assert(!/XMLHttpRequest|sendBeacon|method:\s*['"]POST|FormData|fetch\(|navigator\.share|url\(|https?:/.test(js), '밖으로 보내거나 남의 그림을 불러오는 코드');
// 틀린 바탕 사진도 같은 검사를 거친다
assert(bg.checkFile({ name: 'a.txt', type: 'text/plain', size: 3 }) && !bg.plan(10, 10).ok);
// 받는 크기 안내가 사진 고르기 칸 바로 아래에 HTML 그대로 있다(배경 지우기와 같은 자리)
const html = fs.readFileSync(path.join(lab, 'bgswap.html'), 'utf8');
const after = html.slice(html.indexOf('id="file"'), html.indexOf('id="out-h"'));
assert(/id="sizeNote">[^<]*약 15MB[^<]*와이파이/.test(after), '받는 크기 안내');
assert(/머리카락·털 가장자리/.test(after), '약한 곳 안내');
assert(html.includes('참고용이에요. 가장자리가 어색할 수 있으니 확인해 주세요.'));
// 휴대폰에서도 미리보기 → 바탕 → 크기·위치 → 저장 순서(고르는 동안 결과가 보이게), 새 사진은 원래 자리부터
const at = k => { const i = html.indexOf(k); assert(i > 0, k); return i; };
assert(at('id="view"') < at('<legend>바탕</legend>') && at('<legend>바탕</legend>') < at('<legend>크기·위치</legend>') && at('<legend>크기·위치</legend>') < at('id="fmt"') && at('id="fmt"') < at('id="saveBtn"'), '순서');
assert(/class="lab-swstick"><canvas[^>]*id="view"/.test(html), '미리보기 붙임 칸');
assert(/function clearOut[\s\S]*?resetSpot\(\)/.test(js), '새 사진은 크기·위치를 처음으로');
// 가장자리 또렷하게: 0.4 아래 0, 0.6 위 255, 사이만 이어짐. 기본은 켬
assert.deepStrictEqual([...crisp(Uint8ClampedArray.from([0, 90, 102, 128, 153, 200, 255]))], [0, 0, 0, 130, 255, 255, 255]);
// 떨어진 작은 조각: 큰 덩어리(2,500칸)는 두고 1칸짜리 얼룩은 지운다. 옅은 다리(값 60)로 이어진 조각도 떨어진 것으로 센다
{ const a = new Uint8ClampedArray(3600); for (let y = 0; y < 50; y++) for (let x = 0; x < 50; x++) a[y * 60 + x] = 255; a[3599] = 200; a[59] = 255;
  for (let x = 50; x < 56; x++) a[20 * 60 + x] = 60; a[20 * 60 + 56] = 255; a[20 * 60 + 57] = 255;   // 다리 끝 조각
  a[50 * 60 + 50] = 255;   // 대각선으로만 붙은 칸은 이어진 것
  const o = dropBits(a, 60, 60);
  assert(o[0] === 255 && o[49 * 60 + 49] === 255 && o[3599] === 0 && o[59] === 0, '조각 지움');
  assert(o[20 * 60 + 57] === 0 && o[20 * 60 + 56] === 0, '옅은 다리로 이어진 조각도 지움');
  assert(o[20 * 60 + 50] === 60 && o[20 * 60 + 53] === 0, '덩어리 2px 안 옅은 가장자리만 남김');
  assert(o[50 * 60 + 50] === 255, '대각선 이어짐'); }
assert(/id="crisp" checked/.test(html), '가장자리 또렷하게 기본 켬');
// 떼어 낼 것을 못 찾은 사진: 남은 곳이 거의 없거나 반투명한 곳이 넓으면 안내를 띄운다
const A = (on, half, n = 1000) => { const a = new Uint8ClampedArray(n); a.fill(255, 0, on); a.fill(120, on, on + half); return a; };
assert(!vague(A(300, 30)), '사람 사진처럼 또렷함');
assert(vague(A(10, 0)), '남은 곳이 거의 없음');
assert(vague(A(80, 100)), '반투명 덩어리가 넓음');
assert(/id="vague"[^>]*hidden>[^<]*뚜렷이 찾지 못했어요/.test(html), '못 찾음 안내');
// 아주 큰 사진(6,000px 넘음)은 줄여서, 10×10 은 받지 않는다
assert(bg.plan(6400, 4805).ok && bg.plan(6400, 4805).w === 4000 && /줄여서/.test(bg.plan(6400, 4805).note));
assert(!bg.plan(10, 10).ok && /너무 작아요/.test(bg.plan(10, 10).msg));
console.log('배경 바꾸기 시험 통과');
