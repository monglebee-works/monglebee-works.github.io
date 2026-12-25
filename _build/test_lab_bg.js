// 배경 지우기 시험: node _build/test_lab_bg.js
// 틀린 파일·너무 작은·너무 큰 사진을 막거나 줄이는지, 모델 입력·알파·바탕 칠하기 계산이 맞는지 본다.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const { checkFile, plan, toInput, toAlpha, paint, kept, BACK, SIZE } = require('../_templates/lab/bg.js');

// 파일 고르기: 사진이 아니거나 비었거나 너무 크면 막는다
assert(checkFile(null));
assert(/사진 파일이 아니에요/.test(checkFile({ name: 'a.pdf', type: 'application/pdf', size: 10 })));
assert(/사진 파일이 아니에요/.test(checkFile({ name: 'a.txt', type: 'text/plain', size: 10 })));
assert(/너무 커요/.test(checkFile({ name: 'a.jpg', type: 'image/jpeg', size: 31 * 1048576 })));
assert(/빈 파일/.test(checkFile({ name: 'a.jpg', type: 'image/jpeg', size: 0 })));
assert.strictEqual(checkFile({ name: 'a.jpg', type: 'image/jpeg', size: 2e6 }), '');
assert.strictEqual(checkFile({ name: 'a.heic', type: '', size: 2e6 }), '');   // 형식을 모르면 열어 보고 판단

// 크기: 작으면 막고, 긴 변 4000 넘으면 줄이고 알린다
assert(!plan(0, 100).ok && !plan(NaN, 5).ok);
assert(!plan(63, 500).ok && /너무 작아요/.test(plan(63, 500).msg));
assert.deepStrictEqual(plan(64, 64), { ok: true, w: 64, h: 64, note: '' });
assert.deepStrictEqual(plan(4000, 3000), { ok: true, w: 4000, h: 3000, note: '' });
const big = plan(8000, 6000);
assert(big.ok && big.w === 4000 && big.h === 3000 && /줄여서/.test(big.note), JSON.stringify(big));
const tall = plan(3000, 9000);
assert(tall.w === 1333 && tall.h === 4000);

// 모델 입력: 1×3×SIZE×SIZE, 채널 순서와 정규화
const rgba = new Uint8ClampedArray(SIZE * SIZE * 4);
for (let p = 0; p < SIZE * SIZE; p++) { rgba[p * 4] = 255; rgba[p * 4 + 1] = 0; rgba[p * 4 + 2] = 128; rgba[p * 4 + 3] = 255; }
const inp = toInput(rgba), n = SIZE * SIZE;
assert.strictEqual(inp.length, 3 * n);
const near = (a, b) => Math.abs(a - b) < 1e-4;
assert(near(inp[0], (1 - 0.485) / 0.229) && near(inp[n], (0 - 0.456) / 0.224) && near(inp[2 * n], (128 / 255 - 0.406) / 0.225));
assert(toInput(new Uint8ClampedArray(n * 4)).every(Number.isFinite), '검은 사진도 숫자가 깨지지 않음');

// 알파: 가장 작은 값 0, 가장 큰 값 255, 다 같으면 0
assert.deepStrictEqual([...toAlpha(Float32Array.from([0.2, 0.6, 1.0]))], [0, 128, 255]);
assert.deepStrictEqual([...toAlpha(Float32Array.from([0.5, 0.5]))], [0, 0]);
assert.strictEqual(kept(Uint8ClampedArray.from([0, 255, 255, 0])), 0.5);

// 바탕 칠하기: 투명은 알파 그대로, 흰색·몽글비 바탕은 섞고 불투명
const px = Uint8ClampedArray.from([200, 100, 50, 255, 200, 100, 50, 255]), al = Uint8ClampedArray.from([255, 0]);
assert.deepStrictEqual([...paint(px, al, 'none')], [200, 100, 50, 255, 200, 100, 50, 0]);
assert.deepStrictEqual([...paint(px, al, 'white')], [200, 100, 50, 255, 255, 255, 255, 255]);
assert.deepStrictEqual([...paint(px, al, 'lab')].slice(4), [...BACK.lab.rgb, 255]);
assert.deepStrictEqual(BACK.lab.rgb, [246, 246, 243], '랩 바탕색 #F6F6F3');

// 올릴 파일: 모델·실행기가 Cloudflare 한 파일 25MiB 아래, 라이선스 전문이 같이 있음
const dir = path.join(__dirname, '..', 'assets', 'lab-bg');
for (const f of ['u2netp.onnx', 'ort.wasm.min.js', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs']) {
  const s = fs.statSync(path.join(dir, f)).size;
  assert(s > 1000 && s < 25 * 1048576, `${f} ${s}`);
}
for (const f of ['LICENSE-U-2-Net.txt', 'LICENSE-rembg.txt', 'LICENSE-onnxruntime.txt']) assert(fs.statSync(path.join(dir, f)).size > 500, f);
// 사진을 밖으로 보내는 길이 없어야 한다
const src = fs.readFileSync(path.join(__dirname, '..', '_templates', 'lab', 'bg.js'), 'utf8');
assert(!/XMLHttpRequest|sendBeacon|method:\s*['"]POST|FormData|navigator\.share/.test(src), '밖으로 보내는 코드');
assert.strictEqual((src.match(/fetch\(/g) || []).length, 1, 'fetch 는 모델·실행기 받기 하나뿐');
console.log('배경 지우기 시험 통과');
