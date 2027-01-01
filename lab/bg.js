// 배경 지우기: 사진을 이 기기 안에서 U²-Net(작은 판 u2netp, Apache-2.0)으로 가려 투명 PNG로 만든다.
// 모델과 실행기(onnxruntime-web, MIT)는 우리 사이트 /assets/lab-bg/ 에 두고 처음 누를 때만 받는다. 사진은 밖으로 나가지 않는다.
// plan·checkFile·toInput·toAlpha·paint 는 node 에서도 돈다(_build/test_lab_bg.js).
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

const api = { checkFile, plan, toInput, toAlpha, paint, kept, BACK, SIZE, LONG, SHORT };
if (typeof module !== 'undefined') { module.exports = api; return; }

const { $, save } = window.lab;
const back = () => (document.querySelector('input[name="back"]:checked') || {}).value || 'none';
let seq = 0, src = null, mask = null, name = 'photo', out = null, session = null, loading = null;

// 결과를 모두 지운다(틀린 파일·새 사진·지우기). 앞 결과가 남지 않게 미리보기·내려받기·안내를 다 비운다.
function clearOut(msg) {
  seq++; src = null; mask = null; out = null; window.lab.line = '';   // 결과가 없으면 공유 문구도 비운다
  for (const id of ['#before', '#after']) { const p = $(id); if (p.src) URL.revokeObjectURL(p.src); p.removeAttribute('src'); p.alt = ''; }
  $('#cmp').hidden = true; $('#saveBtn').disabled = true; $('#outDone').textContent = ''; $('#note').textContent = '';
  $('#outSay').textContent = msg; document.querySelectorAll('input[name="back"]').forEach(x => { x.disabled = true; });
}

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

function draw() {
  if (!src || !mask) return;
  const mine = seq, { w, h, rgba } = src, c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').putImageData(new ImageData(paint(rgba, mask, back()), w, h), 0, 0);
  c.toBlob(b => {
    if (mine !== seq || !b) return;
    const p = $('#after'); if (p.src) URL.revokeObjectURL(p.src);
    p.src = URL.createObjectURL(b); p.alt = `배경을 지운 사진, 바탕 ${BACK[back()].label}`;
    $('#afterBox').dataset.back = back();
    out = { blob: b, file: `${name}-배경지움${back() === 'none' ? '' : '-' + back()}.png` };
    $('#saveBtn').disabled = false; $('#outDone').textContent = '';
  }, 'image/png');
}

async function run(f) {
  const bad = checkFile(f);
  clearOut(bad ? '결과가 없어요. 사진을 다시 골라 주세요.' : '사진을 여는 중이에요.');
  $('#fileErr').textContent = bad; $('#fileSay').textContent = f ? f.name : 'JPG, PNG, WEBP 사진 한 장';
  if (bad) return;
  const mine = seq;
  let img;
  try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch { if (mine === seq) { $('#fileErr').textContent = `${f.name}: 사진으로 열 수 없어요. JPG, PNG, WEBP 사진을 골라 주세요.`; clearOut('결과가 없어요. 사진을 다시 골라 주세요.'); } return; }
  if (mine !== seq) { img.close && img.close(); return; }
  const pl = plan(img.width, img.height);
  if (!pl.ok) { img.close && img.close(); $('#fileErr').textContent = `${f.name}: ${pl.msg}`; clearOut('결과가 없어요. 사진을 다시 골라 주세요.'); return; }
  name = f.name.replace(/\.[^.]+$/, '') || 'photo';
  $('#fileSay').textContent = `${f.name}: ${fmt(img.width)} × ${fmt(img.height)}`;
  const say = t => { if (mine === seq) $('#outSay').textContent = t; };
  try {
    // 원본(줄인 크기)과 모델용 SIZE×SIZE 두 벌. 캔버스가 메모리 한도에 걸려도 아래 catch 가 결과를 비운다
    const c = document.createElement('canvas'); c.width = pl.w; c.height = pl.h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, pl.w, pl.h);
    const rgba = g.getImageData(0, 0, pl.w, pl.h).data;
    const s = document.createElement('canvas'); s.width = s.height = SIZE;
    const sg = s.getContext('2d', { willReadFrequently: true }); sg.drawImage(img, 0, 0, SIZE, SIZE);
    const small = sg.getImageData(0, 0, SIZE, SIZE).data;
    img.close && img.close();
    const p0 = $('#before'); p0.src = URL.createObjectURL(f); p0.alt = '고른 사진(원본)';   // 원본 그대로: 투명 PNG 도 검게 바뀌지 않게
    const ses = await load(say);
    if (mine !== seq) return;
    say('배경을 지우는 중이에요.');
    const res = await ses.run({ [ses.inputNames[0]]: new ort.Tensor('float32', toInput(small), [1, 3, SIZE, SIZE]) });
    if (mine !== seq) return;
    const m = toAlpha(res[ses.outputNames[0]].data);
    // SIZE×SIZE 알파를 원본 크기로 늘린다(브라우저가 부드럽게 늘림)
    const mc = document.createElement('canvas'); mc.width = mc.height = SIZE;
    const md = new ImageData(SIZE, SIZE); for (let i = 0; i < m.length; i++) { md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = m[i]; md.data[i * 4 + 3] = 255; }
    mc.getContext('2d').putImageData(md, 0, 0);
    const bc = document.createElement('canvas'); bc.width = pl.w; bc.height = pl.h;
    const bg2 = bc.getContext('2d', { willReadFrequently: true }); bg2.imageSmoothingQuality = 'high'; bg2.drawImage(mc, 0, 0, pl.w, pl.h);
    const big = bg2.getImageData(0, 0, pl.w, pl.h).data, alpha = new Uint8ClampedArray(pl.w * pl.h);
    for (let i = 0; i < alpha.length; i++) alpha[i] = big[i * 4];
    src = { w: pl.w, h: pl.h, rgba }; mask = alpha;
    const k = kept(m);
    $('#note').textContent = [pl.note, k < 0.02 ? '남은 부분이 거의 없어요. 사람·동물·물건이 사진 안에 다 들어 있고 배경과 색이 다른 사진에서 잘 돼요.' : k > 0.95 ? '배경을 거의 찾지 못했어요. 사람이나 물건과 배경이 뚜렷이 나뉜 사진에서 잘 돼요.' : ''].filter(Boolean).join(' ');
    $('#outSay').textContent = `${fmt(pl.w)} × ${fmt(pl.h)} 사진의 배경을 지웠어요.`;
    $('#cmp').hidden = false; document.querySelectorAll('input[name="back"]').forEach(x => { x.disabled = false; });
    window.lab.line = '몽글비 AI 랩 배경 지우기로 사진 배경을 기기 안에서 지워 봤어요.';   // 사진은 담지 않는다
    draw();
    $('#out-h').focus({ preventScroll: true });
  } catch (e) {
    img.close && img.close();
    if (mine !== seq) return;
    $('#file').value = '';   // 같은 사진을 다시 골라도 다시 하게
    clearOut(e && /runtime|model|fetch|network/i.test(e.message || '') ? '배경 지우기 모델을 받지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.' : '이 브라우저에서 배경을 지우지 못했어요. 더 작은 사진으로 하거나 다른 브라우저로 해 보세요.');
  }
}

$('#file').addEventListener('change', e => { run(e.target.files[0]); });
document.querySelectorAll('input[name="back"]').forEach(x => x.addEventListener('change', draw));
$('#saveBtn').addEventListener('click', () => { if (out) { save(out.file, out.blob); $('#outDone').textContent = `${out.file} 로 내려받았어요.`; } });
$('#clearBtn').addEventListener('click', () => { $('#file').value = ''; $('#fileErr').textContent = ''; $('#fileSay').textContent = 'JPG, PNG, WEBP 사진 한 장'; clearOut('사진을 고르면 여기에 결과가 보여요.'); $('#file').focus(); });
$('#sizeNote').textContent = `처음 한 번 모델과 실행기 약 ${Math.round(MODEL_MB + RUNTIME_MB)}MB를 받아요. 휴대폰 데이터라면 와이파이에서 쓰는 걸 권해요.`;
})();
