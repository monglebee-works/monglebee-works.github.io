// 배경 바꾸기의 가르기: 공개된 배경 지우기(bg.js)를 건드리지 않으려고 같은 코드를 옮겨 적었다. 모델·실행기 파일(/assets/lab-bg/)은 함께 쓴다.
// bg.js 를 고치면 여기도 고친다. 줄이 어긋나면 _build/test_lab_bgswap.js 가 알려 준다.
(() => {
const SIZE = 320;                      // 모델이 받는 한 변(픽셀)
const LONG = 4000, SHORT = 64;         // 긴 변이 이보다 크면 줄여서, 짧은 변이 이보다 작으면 받지 않는다
const BYTES = 30 * 1024 * 1024;        // 파일 한도
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
const DIR = '/assets/lab-bg/', MODEL_MB = 4.4, RUNTIME_MB = 11;
const STALL = 20000;                   // 받다가 이 시간(밀리초) 동안 한 조각도 안 오면 그만둔다. 느려도 오고 있으면 기다린다
// 바탕색 한 곳: 투명, 흰색, 랩 바탕색(#F6F6F3)
const BACK = { none: { label: '투명', rgb: null }, white: { label: '흰색', rgb: [255, 255, 255] }, lab: { label: '몽글비 바탕색', rgb: [246, 246, 243] } };
const fmt = n => n.toLocaleString('ko-KR');

// 고른 파일이 사진인지(형식·크기만, 열어 보기 전)
function checkFile(f) {
  if (!f) return '사진을 골라 주세요.';
  if (f.type && !/^image\//.test(f.type)) return `${f.name}: 사진 파일이 아니에요. JPG, PNG, WEBP 사진을 골라 주세요.`;
  if (f.size > BYTES) return `${f.name}: 파일이 ${fmt(Math.round(f.size / 1048576))}MB로 너무 커요. 30MB 아래 사진을 골라 주세요.`;
  if (f.size === 0) return `${f.name}: 빈 파일이에요. 다른 사진을 골라 주세요.`;
  return '';
}
// 연 사진의 크기로 처리할 크기를 정한다: {ok, w, h, note | msg}
function plan(w, h) {
  if (!(w > 0 && h > 0)) return { ok: false, msg: '사진 크기를 읽지 못했어요. 다른 사진을 골라 주세요.' };
  if (Math.min(w, h) < SHORT) return { ok: false, msg: `사진이 너무 작아요(${w} × ${h}). 짧은 변이 ${SHORT}px 넘는 사진을 골라 주세요.` };
  const k = Math.max(w, h) > LONG ? LONG / Math.max(w, h) : 1;
  const W = Math.round(w * k), H = Math.round(h * k);
  return { ok: true, w: W, h: H, note: k < 1 ? `긴 변이 ${fmt(LONG)}px보다 커서 ${fmt(W)} × ${fmt(H)} 크기로 줄여서 처리했어요(원래 ${fmt(w)} × ${fmt(h)}).` : '' };
}
// SIZE×SIZE RGBA 를 모델 입력(1×3×SIZE×SIZE, 채널별 정규화)으로. rembg 와 같은 방식: 가장 밝은 값으로 나눈 뒤 평균·표준편차
function toInput(rgba) {
  const n = SIZE * SIZE, out = new Float32Array(3 * n);
  let max = 0; for (let i = 0; i < rgba.length; i++) if ((i & 3) !== 3 && rgba[i] > max) max = rgba[i];
  max = max || 1;
  for (let p = 0; p < n; p++) for (let c = 0; c < 3; c++) out[c * n + p] = (rgba[p * 4 + c] / max - MEAN[c]) / STD[c];
  return out;
}
// 모델 출력(0~1 근처 실수)을 가장 작은 값 0, 가장 큰 값 255 로 펴서 알파로
function toAlpha(pred) {
  let lo = Infinity, hi = -Infinity; for (const v of pred) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const span = hi - lo || 1, a = new Uint8ClampedArray(pred.length);
  for (let i = 0; i < pred.length; i++) a[i] = Math.round((pred[i] - lo) / span * 255);
  return a;
}
// 원본 RGBA 에 알파를 씌우고, 바탕색이 있으면 그 위에 얹는다(같은 크기 배열)
function paint(rgba, alpha, back = 'none') {
  const out = new Uint8ClampedArray(rgba.length), bg = BACK[back].rgb;
  for (let p = 0, i = 0; i < rgba.length; p++, i += 4) {
    const a = alpha[p] / 255;
    if (!bg) { out[i] = rgba[i]; out[i + 1] = rgba[i + 1]; out[i + 2] = rgba[i + 2]; out[i + 3] = alpha[p]; }
    else { for (let c = 0; c < 3; c++) out[i + c] = Math.round(rgba[i + c] * a + bg[c] * (1 - a)); out[i + 3] = 255; }
  }
  return out;
}
// 결과에서 남은 부분(알파 128 넘는 칸)의 몫: 거의 없거나 거의 다면 알려 준다
const kept = alpha => { let n = 0; for (const v of alpha) if (v > 127) n++; return n / alpha.length; };

let session = null, loading = null;

// 파일 하나를 받는다. onPart: 조각이 올 때마다 그 크기
async function get(file, onPart) {
  const stop = new AbortController(); let t;
  const alive = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), STALL); };
  try {
    alive(); const r = await fetch(DIR + file, { signal: stop.signal }); if (!r.ok) throw r.status;
    const rd = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); parts.push(value); onPart(value.length); }
    return new Blob(parts, { type: file.endsWith('js') ? 'text/javascript' : 'application/wasm' });
  } catch { throw new Error('network'); } finally { clearTimeout(t); }
}

// 실행기와 모델은 처음 한 번만 받는다. 받는 동안 몇 %인지 알린다. 네 파일을 다 받은 뒤에 실행기를 켠다(켜다가 멈추면 쪽을 새로 열기 전에는 다시 못 켠다).
function load(say) {
  if (session) return Promise.resolve(session);
  if (loading) return loading;
  loading = (async () => {
    let got = 0;
    const part = n => { got += n; say(`배경 지우기 모델을 받는 중이에요 ${Math.min(99, Math.round(got / (MODEL_MB + RUNTIME_MB) / 10485.76))}%`); };
    const [js, mjs, wasm, model] = await Promise.all(['ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm', 'u2netp.onnx'].map(f => get(f, part)));
    say('모델을 준비하는 중이에요.');
    if (!self.ort) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = URL.createObjectURL(js); s.onload = ok; s.onerror = () => no(new Error('runtime')); document.head.append(s); });
    ort.env.wasm.wasmPaths = { mjs: URL.createObjectURL(mjs), wasm: URL.createObjectURL(wasm) }; ort.env.wasm.numThreads = 1;   // 여러 줄 실행은 따로 설정이 필요해 한 줄로
    session = await ort.InferenceSession.create(new Uint8Array(await model.arrayBuffer()), { executionProviders: ['wasm'] });
    return session;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

// 연 사진(ImageBitmap)을 가른다: 원본(줄인 크기) RGBA, 같은 크기 알파, 남은 몫. 늦어진 작업이면(alive() 가 거짓) null.
// 캔버스가 메모리 한도에 걸리면 던지고, 부르는 쪽이 결과를 비운다.
async function cut(img, pl, say, alive) {
  const c = document.createElement('canvas'); c.width = pl.w; c.height = pl.h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, pl.w, pl.h);
  const rgba = g.getImageData(0, 0, pl.w, pl.h).data;
  const s = document.createElement('canvas'); s.width = s.height = SIZE;
  const sg = s.getContext('2d', { willReadFrequently: true }); sg.drawImage(img, 0, 0, SIZE, SIZE);
  const small = sg.getImageData(0, 0, SIZE, SIZE).data;
  img.close && img.close();
  const ses = await load(say);
  if (!alive()) return null;
  say('배경을 가르는 중이에요.');
  const res = await ses.run({ [ses.inputNames[0]]: new ort.Tensor('float32', toInput(small), [1, 3, SIZE, SIZE]) });
  if (!alive()) return null;
  const m = toAlpha(res[ses.outputNames[0]].data);
  // SIZE×SIZE 알파를 원본 크기로 늘린다(브라우저가 부드럽게 늘림)
  const mc = document.createElement('canvas'); mc.width = mc.height = SIZE;
  const md = new ImageData(SIZE, SIZE); for (let i = 0; i < m.length; i++) { md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = m[i]; md.data[i * 4 + 3] = 255; }
  mc.getContext('2d').putImageData(md, 0, 0);
  const bc = document.createElement('canvas'); bc.width = pl.w; bc.height = pl.h;
  const bg2 = bc.getContext('2d', { willReadFrequently: true }); bg2.imageSmoothingQuality = 'high'; bg2.drawImage(mc, 0, 0, pl.w, pl.h);
  const big = bg2.getImageData(0, 0, pl.w, pl.h).data, alpha = new Uint8ClampedArray(pl.w * pl.h);
  for (let i = 0; i < alpha.length; i++) alpha[i] = big[i * 4];
  return { w: pl.w, h: pl.h, rgba, alpha, k: kept(m) };
}
// 남은 몫이 너무 적거나 많을 때 알려 줄 말
const keptNote = k => k < 0.02 ? '남은 부분이 거의 없어요. 사람·동물·물건이 사진 안에 다 들어 있고 배경과 색이 다른 사진에서 잘 돼요.' : k > 0.95 ? '배경을 거의 찾지 못했어요. 사람이나 물건과 배경이 뚜렷이 나뉜 사진에서 잘 돼요.' : '';

const api = { checkFile, plan, paint, cut, keptNote };
if (typeof module !== 'undefined') module.exports = api; else self.labBg = api;
})();
