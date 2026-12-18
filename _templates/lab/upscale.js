// 그림 크게: 작은 사진·그림을 이 기기 안에서 Real-ESRGAN 작은 일반 모델(realesr-general-x4v3, BSD-3-Clause)로 4배 키운다.
// 2배는 4배 결과를 반으로 줄여 만든다(다시 돌리지 않음). 실행기는 배경 지우기와 같은 /assets/lab-bg/ 파일을 함께 쓴다.
// 휴대폰 메모리를 생각해 그림을 TILE 조각으로 나눠 돌리고, 입력 크기 한도를 둔다. 사진은 밖으로 나가지 않는다.
// checkFile·plan·tiles·toInput·place 는 node 에서도 돈다(_build/test_lab_upscale.js).
(() => {
const X = 4;                            // 모델 배율
const TILE = 128, PAD = 8;              // 조각 한 변과 겹치는 테두리(조각 이음매가 보이지 않게)
const MIN = 16, LONG = 1024, PIXELS = 400000;   // 짧은 변 최소, 긴 변 최대, 화소 수 최대(결과 4배 = 640만 화소)
const BYTES = 20 * 1024 * 1024;
const RT = '/assets/lab-bg/', MODEL = '/assets/lab-upscale/realesr-general-x4v3.onnx', MODEL_MB = 4.9, RUNTIME_MB = 11;
const fmt = n => n.toLocaleString('ko-KR');

function checkFile(f) {
  if (!f) return '사진을 골라 주세요.';
  if (f.type && !/^image\//.test(f.type)) return `${f.name}: 사진 파일이 아니에요. JPG, PNG, WEBP 사진을 골라 주세요.`;
  if (f.size === 0) return `${f.name}: 빈 파일이에요. 다른 사진을 골라 주세요.`;
  if (f.size > BYTES) return `${f.name}: 파일이 ${fmt(Math.round(f.size / 1048576))}MB로 너무 커요. 작은 그림을 키우는 도구라 20MB 아래 파일만 받아요.`;
  return '';
}
// 연 그림 크기로 할 수 있는지 정한다: {ok, msg} 또는 {ok, w, h}
function plan(w, h) {
  if (!(w > 0 && h > 0)) return { ok: false, msg: '그림 크기를 읽지 못했어요. 다른 사진을 골라 주세요.' };
  if (Math.min(w, h) < MIN) return { ok: false, msg: `그림이 너무 작아요(${w} × ${h}). 짧은 변이 ${MIN}px 넘는 그림을 골라 주세요.` };
  if (Math.max(w, h) > LONG || w * h > PIXELS)
    return { ok: false, msg: `그림이 커요(${fmt(w)} × ${fmt(h)}). 휴대폰에서도 멈추지 않게 긴 변 ${fmt(LONG)}px, ${fmt(PIXELS / 10000)}만 화소까지만 키워요. 이미 큰 사진은 키울 필요가 적고, 꼭 키우려면 이미지 크기 조정으로 줄인 뒤 해 보세요.` };
  return { ok: true, w, h };
}
// 조각 목록: 각 조각은 안쪽(x,y,w,h)과 테두리를 붙인 읽을 영역(sx,sy,sw,sh)
function tiles(w, h, T = TILE, P = PAD) {
  const out = [];
  for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) {
    const tw = Math.min(T, w - x), th = Math.min(T, h - y);
    const sx = Math.max(0, x - P), sy = Math.max(0, y - P);
    out.push({ x, y, w: tw, h: th, sx, sy, sw: Math.min(w, x + tw + P) - sx, sh: Math.min(h, y + th + P) - sy });
  }
  return out;
}
// 전체 RGBA 에서 조각 읽을 영역을 모델 입력(1×3×sh×sw, 0~1)으로
function toInput(rgba, W, t) {
  const n = t.sw * t.sh, out = new Float32Array(3 * n);
  for (let yy = 0; yy < t.sh; yy++) for (let xx = 0; xx < t.sw; xx++) {
    const i = ((t.sy + yy) * W + t.sx + xx) * 4, p = yy * t.sw + xx;
    out[p] = rgba[i] / 255; out[n + p] = rgba[i + 1] / 255; out[2 * n + p] = rgba[i + 2] / 255;
  }
  return out;
}
// 모델 출력(1×3×(sh·X)×(sw·X))에서 테두리를 떼고 안쪽만 결과(RGBA, 가로 W·X)에 붙인다. 알파는 255
function place(dst, W, pred, t) {
  const ow = t.sw * X, on = ow * t.sh * X, ox = (t.x - t.sx) * X, oy = (t.y - t.sy) * X, DW = W * X;
  const c = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
  for (let yy = 0; yy < t.h * X; yy++) for (let xx = 0; xx < t.w * X; xx++) {
    const p = (oy + yy) * ow + ox + xx, i = ((t.y * X + yy) * DW + t.x * X + xx) * 4;
    dst[i] = c(pred[p]); dst[i + 1] = c(pred[on + p]); dst[i + 2] = c(pred[2 * on + p]); dst[i + 3] = 255;
  }
}

const api = { checkFile, plan, tiles, toInput, place, X, TILE, PAD, LONG, PIXELS, MIN };
if (typeof module !== 'undefined') { module.exports = api; return; }

const { $, save } = window.lab;
const scale = () => Number((document.querySelector('input[name="scale"]:checked') || {}).value || 2);
let seq = 0, big = null, plain4 = null, name = 'image', out = null, session = null, loading = null, busy = false;

function setBusy(on) {
  busy = on; $('#stopBtn').hidden = !on; $('#bar').hidden = !on;
  if (!on) $('#bar').value = 0;
}
// 결과를 모두 비운다(새 사진·틀린 파일·멈추기·지우기). 앞 결과가 남지 않게.
function clearOut(msg) {
  seq++; big = null; plain4 = null; out = null; window.lab.line = ''; setBusy(false);
  for (const id of ['#plain', '#sharp']) { const p = $(id); if (p.src) URL.revokeObjectURL(p.src); p.removeAttribute('src'); p.alt = ''; }
  $('#cmp').hidden = true; $('#saveBtn').disabled = true; $('#outDone').textContent = ''; $('#note').textContent = '';
  $('#outSay').textContent = msg;
}

function load(say) {
  if (session) return Promise.resolve(session);
  if (loading) return loading;
  loading = (async () => {
    if (!self.ort) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = RT + 'ort.wasm.min.js'; s.onload = ok; s.onerror = () => no(new Error('runtime')); document.head.append(s); });
    ort.env.wasm.wasmPaths = RT; ort.env.wasm.numThreads = 1;
    const r = await fetch(MODEL); if (!r.ok) throw new Error('model');
    const total = Number(r.headers.get('content-length')) || MODEL_MB * 1048576, parts = []; let got = 0;
    const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; say(`그림 크게 모델을 받는 중이에요 ${Math.min(99, Math.round(got / total * 100))}%`); }
    const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
    say('모델을 준비하는 중이에요.');
    session = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
    return session;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

// 고른 배율로 보여 주고 내려받을 PNG 를 만든다. 4배 결과 캔버스(big)를 줄이기만 하므로 다시 돌리지 않는다.
function draw() {
  if (!big) return;
  const mine = seq, k = scale(), w = big.width * k / X, h = big.height * k / X;
  const mk = src => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); return c; };
  const sharp = k === X ? big : mk(big), plain = k === X ? plain4 : mk(plain4);
  const show = (c, id, alt, done) => c.toBlob(b => {
    if (mine !== seq || !b) return;
    const p = $(id); if (p.src) URL.revokeObjectURL(p.src);
    p.onload = () => { const v = p.parentNode; v.scrollLeft = (v.scrollWidth - v.clientWidth) / 2; v.scrollTop = (v.scrollHeight - v.clientHeight) / 2; };   // 가운데부터
    p.src = URL.createObjectURL(b); p.alt = alt; done && done(b);
  }, 'image/png');
  show(plain, '#plain', `그냥 ${k}배로 늘린 그림`);
  show(sharp, '#sharp', `그림 크게로 ${k}배 키운 그림`, b => {
    out = { blob: b, file: `${name}-${k}배.png` };
    $('#outSay').textContent = `${k}배로 키웠어요(${fmt(w)} × ${fmt(h)}).`;
    $('#saveBtn').disabled = false; $('#outDone').textContent = '';
  });
}

async function run(f) {
  const bad = checkFile(f);
  clearOut(bad ? '결과가 없어요. 사진을 다시 골라 주세요.' : '사진을 여는 중이에요.');
  $('#fileErr').textContent = bad; $('#fileSay').textContent = f ? f.name : 'JPG, PNG, WEBP 사진 한 장';
  if (bad) return;
  const mine = seq, fail = m => { if (mine === seq) { $('#fileErr').textContent = m; clearOut('결과가 없어요. 사진을 다시 골라 주세요.'); } };
  let img;
  try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
  catch { fail(`${f.name}: 사진으로 열 수 없어요. JPG, PNG, WEBP 사진을 골라 주세요.`); return; }
  if (mine !== seq) { img.close && img.close(); return; }
  const pl = plan(img.width, img.height);
  if (!pl.ok) { img.close && img.close(); fail(`${f.name}: ${pl.msg}`); return; }
  name = f.name.replace(/\.[^.]+$/, '') || 'image';
  $('#fileSay').textContent = `${f.name}: ${fmt(pl.w)} × ${fmt(pl.h)}`;
  const say = t => { if (mine === seq) $('#outSay').textContent = t; };
  setBusy(true);
  $('#out-h').scrollIntoView({ block: 'start' });   // 휴대폰에서도 진행 막대와 멈추기가 보이게
  try {
    const W = pl.w, H = pl.h;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const rgba = g.getImageData(0, 0, W, H).data;
    // 비교용: 브라우저가 부드럽게 그냥 늘린 4배. 투명한 그림이면 알파도 여기서 가져온다
    const pc = document.createElement('canvas'); pc.width = W * X; pc.height = H * X;
    const pg = pc.getContext('2d', { willReadFrequently: true }); pg.imageSmoothingQuality = 'high'; pg.drawImage(img, 0, 0, W * X, H * X);
    img.close && img.close();
    const ses = await load(say);
    if (mine !== seq) return;
    const list = tiles(W, H), dst = new Uint8ClampedArray(W * X * H * X * 4);
    for (let i = 0; i < list.length; i++) {
      if (mine !== seq) return;                       // 멈추기·새 사진이면 여기서 끝
      $('#bar').value = i / list.length;
      say(`키우는 중이에요 · 조각 ${i + 1}/${list.length} (${Math.round(i / list.length * 100)}%)`);
      await new Promise(r => setTimeout(r));          // 화면이 진행을 그리고 멈추기를 받을 틈
      const t = list[i];
      const res = await ses.run({ [ses.inputNames[0]]: new ort.Tensor('float32', toInput(rgba, W, t), [1, 3, t.sh, t.sw]) });
      if (mine !== seq) return;
      place(dst, W, res[ses.outputNames[0]].data, t);
    }
    let alpha = false; for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) { alpha = true; break; }
    if (alpha) { const a = pg.getImageData(0, 0, W * X, H * X).data; for (let i = 3; i < dst.length; i += 4) dst[i] = a[i]; }
    const bc = document.createElement('canvas'); bc.width = W * X; bc.height = H * X;
    bc.getContext('2d').putImageData(new ImageData(dst, W * X, H * X), 0, 0);
    big = bc; plain4 = pc;
    setBusy(false);
    $('#cmp').hidden = false;
    $('#note').textContent = alpha ? '투명한 부분은 그냥 늘린 모양을 그대로 써요.' : '';
    window.lab.line = '몽글비 AI 랩 그림 크게로 작은 그림을 기기 안에서 키워 봤어요.';   // 사진은 담지 않는다
    draw();
    $('#out-h').focus({ preventScroll: true });
  } catch (e) {
    img.close && img.close();
    if (mine !== seq) return;
    clearOut(e && /runtime|model|fetch|network/i.test(e.message || '') ? '그림 크게 모델을 받지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.' : '이 브라우저에서 그림을 키우지 못했어요. 더 작은 그림으로 하거나 다른 브라우저로 해 보세요.');
  }
}

$('#file').addEventListener('change', e => { run(e.target.files[0]); });
document.querySelectorAll('input[name="scale"]').forEach(x => x.addEventListener('change', draw));
// 두 칸을 같이 밀어 같은 곳을 견주게
const views = [...document.querySelectorAll('.lab-upview')]; let syncing = false;
views.forEach(v => v.addEventListener('scroll', () => { if (syncing) return; syncing = true; views.forEach(o => { if (o !== v) { o.scrollLeft = v.scrollLeft; o.scrollTop = v.scrollTop; } }); requestAnimationFrame(() => { syncing = false; }); }));
$('#stopBtn').addEventListener('click', () => { $('#file').value = ''; clearOut('멈췄어요. 결과는 남기지 않았어요. 다시 하려면 사진을 골라 주세요.'); $('#file').focus(); });
$('#saveBtn').addEventListener('click', () => { if (out) { save(out.file, out.blob); $('#outDone').textContent = `${out.file} 로 내려받았어요.`; } });
$('#clearBtn').addEventListener('click', () => { $('#file').value = ''; $('#fileErr').textContent = ''; $('#fileSay').textContent = 'JPG, PNG, WEBP 사진 한 장'; clearOut('사진을 고르면 여기에 결과가 보여요.'); $('#file').focus(); });
$('#sizeNote').textContent = `처음 한 번 모델과 실행기 약 ${Math.round(MODEL_MB + RUNTIME_MB)}MB를 받아요(배경 지우기를 써 봤다면 실행기는 다시 받지 않을 수 있어요). 휴대폰 데이터라면 와이파이에서 쓰는 걸 권해요.`;
})();
