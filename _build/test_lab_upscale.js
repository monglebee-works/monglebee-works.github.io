// 그림 크게 시험: node _build/test_lab_upscale.js
// 틀린 파일·크기 한도를 막는지, 조각 나누기가 그림을 빈틈·겹침 없이 덮고 이어 붙이기가 맞는지 본다.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const { checkFile, plan, tiles, toInput, place, X, TILE, PAD, LONG, PIXELS, MIN } = require('../_templates/lab/upscale.js');

assert(checkFile(null));
assert(/사진 파일이 아니에요/.test(checkFile({ name: 'a.pdf', type: 'application/pdf', size: 9 })));
assert(/빈 파일/.test(checkFile({ name: 'a.png', type: 'image/png', size: 0 })));
assert(/너무 커요/.test(checkFile({ name: 'a.png', type: 'image/png', size: 21 * 1048576 })));
assert.strictEqual(checkFile({ name: 'a.png', type: 'image/png', size: 5e5 }), '');

assert(!plan(0, 10).ok && !plan(NaN, 10).ok);
assert(/너무 작아요/.test(plan(MIN - 1, 100).msg));
assert(plan(MIN, MIN).ok);
assert(plan(LONG, Math.floor(PIXELS / LONG)).ok);
assert(/커요/.test(plan(LONG + 1, 20).msg), '긴 변 한도');
assert(/커요/.test(plan(700, 700).msg), '화소 수 한도');
assert(plan(640, 480).ok);

// 조각이 그림을 빈틈·겹침 없이 덮고, 읽을 영역은 안쪽을 품고 그림 밖으로 나가지 않는다
for (const [w, h] of [[16, 16], [129, 257], [330, 220], [1024, 390], [127, 1]]) {
  const seen = new Uint8Array(w * h);
  for (const t of tiles(w, h)) {
    assert(t.w <= TILE && t.h <= TILE && t.sx >= 0 && t.sy >= 0 && t.sx + t.sw <= w && t.sy + t.sh <= h);
    assert(t.sx <= t.x && t.sy <= t.y && t.sx + t.sw >= t.x + t.w && t.sy + t.sh >= t.y + t.h);
    assert(t.x - t.sx <= PAD && t.y - t.sy <= PAD);
    for (let y = t.y; y < t.y + t.h; y++) for (let x = t.x; x < t.x + t.w; x++) seen[y * w + x]++;
  }
  assert(seen.every(v => v === 1), `덮기 ${w}x${h}`);
}

// 가짜 모델(가까운 화소로 4배)로 조각마다 돌려 이어 붙이면 통째로 4배 한 것과 같아야 한다
const W = 150, H = 70, src = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < src.length; i++) src[i] = (i * 37 + (i >> 7)) % 256;
const fake = (inp, sw, sh) => {
  const n = sw * sh, ow = sw * X, on = ow * sh * X, o = new Float32Array(3 * on);
  for (let c = 0; c < 3; c++) for (let y = 0; y < sh * X; y++) for (let x = 0; x < ow; x++) o[c * on + y * ow + x] = inp[c * n + ((y / X) | 0) * sw + ((x / X) | 0)];
  return o;
};
const dst = new Uint8ClampedArray(W * X * H * X * 4);
for (const t of tiles(W, H, 32, 4)) place(dst, W, fake(toInput(src, W, t), t.sw, t.sh), t);
for (let y = 0; y < H * X; y++) for (let x = 0; x < W * X; x++) {
  const i = (y * W * X + x) * 4, j = (((y / X) | 0) * W + ((x / X) | 0)) * 4;
  for (let c = 0; c < 3; c++) assert.strictEqual(dst[i + c], src[j + c], `이음 ${x},${y}`);
  assert.strictEqual(dst[i + 3], 255);
}
// 모델 출력이 0~1 밖이어도 0~255 로 자른다
const t1 = tiles(1, 1)[0], d1 = new Uint8ClampedArray(X * X * 4);
place(d1, 1, new Float32Array(3 * X * X).fill(1.7), t1); assert.strictEqual(d1[0], 255);
place(d1, 1, new Float32Array(3 * X * X).fill(-0.3), t1); assert.strictEqual(d1[0], 0);

// 올릴 파일: 모델은 25MiB 아래, 라이선스 전문, 실행기는 배경 지우기 것을 같이 써서 따로 두지 않는다
const up = path.join(__dirname, '..', 'assets', 'lab-upscale');
const m = fs.statSync(path.join(up, 'realesr-general-x4v3.onnx')).size;
assert(m > 1e6 && m < 25 * 1048576);
assert(/BSD 3-Clause/.test(fs.readFileSync(path.join(up, 'LICENSE-Real-ESRGAN.txt'), 'utf8')));
assert(!fs.readdirSync(up).some(f => /^ort/.test(f)), '실행기를 두 번 싣지 않음');
const js = fs.readFileSync(path.join(__dirname, '..', '_templates', 'lab', 'upscale.js'), 'utf8');
assert(js.includes("RT = '/assets/lab-bg/'"));
assert(!/XMLHttpRequest|sendBeacon|method:\s*['"]POST|FormData|navigator\.share/.test(js), '밖으로 보내는 코드');
assert.strictEqual((js.match(/fetch\(/g) || []).length, 1);
// 데이터로 쓰는 사람이 누르기 전에 보게: 사진 고르기 칸 바로 아래 안내에 받는 크기가 HTML 그대로 있다
const html = fs.readFileSync(path.join(__dirname, '..', '_templates', 'lab', 'upscale.html'), 'utf8');
const after = html.slice(html.indexOf('id="file"'), html.indexOf('name="scale"'));
assert(/id="sizeNote">[^<]*약 4\.9MB[^<]*약 11MB[^<]*와이파이/.test(after), '사진 고르기 칸 아래 받는 크기 안내');
console.log('그림 크게 시험 통과');
