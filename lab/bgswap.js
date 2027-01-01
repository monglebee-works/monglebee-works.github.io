// 배경 바꾸기: 배경 지우기와 같은 가르기(bgcut.js 의 self.labBg, 같은 모델·실행기)로 사람·물건을 떼어 내고 새 바탕 위에 얹는다.
// 바탕은 우리가 정한 색·두 색 섞기, 또는 사용자가 고른 사진. 크기·위치를 옮기고 PNG·JPG로 내려받는다. 사진은 밖으로 나가지 않는다.
// cover·spot·COLORS·GRADS·fileName 은 node 에서도 돈다(_build/test_lab_bgswap.js).
(() => {
// 바탕 색과 두 색 섞기: 우리가 고른 색만 쓴다(남의 그림 없음). 위→아래로 섞는다
const COLORS = [
  { id: 'white', label: '흰색', hex: '#FFFFFF' },
  { id: 'lab', label: '몽글비 바탕색', hex: '#F6F6F3' },
  { id: 'gray', label: '연회색', hex: '#E4E4E0' },
  { id: 'sky', label: '하늘색', hex: '#D6E9F7' },
  { id: 'honey', label: '연노랑', hex: '#FFF1BF' },
  { id: 'ink', label: '먹색', hex: '#2B2B2B' },
];
const GRADS = [
  { id: 'morning', label: '아침 하늘', from: '#CFE6F5', to: '#FFFFFF' },
  { id: 'sunset', label: '노을', from: '#F9D7B5', to: '#F3B6C3' },
  { id: 'leaf', label: '풀잎', from: '#DDF0D3', to: '#F7F7EE' },
  { id: 'night', label: '저녁', from: '#3C4A6B', to: '#8A7FA8' },
];
const SCALE = { min: 30, max: 150 };   // 크기(%)
// 바탕 사진을 결과 크기에 빈틈없이 채우는 잘라 낼 영역(가운데 기준)
function cover(sw, sh, dw, dh) {
  const k = Math.max(dw / sw, dh / sh), w = dw / k, h = dh / k;
  return { sx: (sw - w) / 2, sy: (sh - h) / 2, sw: w, sh: h };
}
// 떼어 낸 사람·물건을 놓을 자리: 크기 s(%), 가운데 위치 px·py(%). 100%·50·50이면 원래 자리 그대로
function spot(W, H, s, px, py) {
  const w = W * s / 100, h = H * s / 100;
  return { x: W * px / 100 - w / 2, y: H * py / 100 - h / 2, w, h };
}
// 가장자리 또렷하게: 알파 0.4 아래는 0, 0.6 위는 1, 그 사이만 이어서(가장자리 1~2px만 부드럽게). 흐린 곳이 반투명 덩어리로 남지 않게
function crisp(alpha, lo = 102, hi = 153) {
  const out = new Uint8ClampedArray(alpha.length);
  for (let i = 0; i < alpha.length; i++) { const v = alpha[i]; out[i] = v <= lo ? 0 : v >= hi ? 255 : Math.round((v - lo) / (hi - lo) * 255); }
  return out;
}
// 또렷하게 한 알파에서 떨어진 조각을 지운다: 진한 곳(절반 넘음)을 8방향 이어짐으로 세어 가장 큰 덩어리의 share(1%) 보다 작은 덩어리는 버리고(컵 옆 커피콩 1.65%는 남고 신발 옆 떠 있는 조각 0.41%는 지워짐),
// 남긴 덩어리에서 2px 안의 옅은 가장자리만 살린다(옅은 다리로 이어져 조각이 살아남지 않게). w×h 크기 배열을 고쳐서 돌려준다
function dropBits(a, w, h, share = 0.01) {
  const n = a.length, lab = new Int32Array(n).fill(-1), sizes = [], st = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (a[i] <= 127 || lab[i] >= 0) continue;
    const id = sizes.length; let c = 0, top = 0; st[top++] = i; lab[i] = id;
    while (top) {
      const j = st[--top], x = j % w; c++;
      for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) {
        if ((dx < 0 && x === 0) || (dx > 0 && x === w - 1)) continue;
        const k = j + dy + dx; if (k >= 0 && k < n && a[k] > 127 && lab[k] < 0) { lab[k] = id; st[top++] = k; }
      }
    }
    sizes.push(c);
  }
  let big = 0; for (const c of sizes) if (c > big) big = c;
  let near = new Uint8Array(n);
  for (let i = 0; i < n; i++) near[i] = lab[i] >= 0 && sizes[lab[i]] >= big * share ? 1 : 0;
  for (let r = 0; r < 2; r++) {   // 2px 넓힌다
    const nx = near.slice();
    for (let i = 0; i < n; i++) if (!near[i]) { const x = i % w;
      for (const k of [i - w, i + w, x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, x > 0 ? i - w - 1 : -1, x < w - 1 ? i - w + 1 : -1, x > 0 ? i + w - 1 : -1, x < w - 1 ? i + w + 1 : -1])
        if (k >= 0 && k < n && near[k]) { nx[i] = 1; break; } }
    near = nx;
  }
  for (let i = 0; i < n; i++) if (!near[i]) a[i] = 0;
  return a;
}
// 떼어 낼 것을 뚜렷이 못 찾았는지: 남은 곳이 거의 없거나, 반쯤 투명한 곳이 남은 곳의 0.6배를 넘음(풍경·불빛 사진에서 재 봄)
function vague(alpha) {
  let k = 0, mid = 0;
  for (const v of alpha) { if (v > 127) k++; if (v > 25 && v < 230) mid++; }
  return k < alpha.length * 0.02 || mid > k * 0.6;
}
const fileName = (name, fmt) => `${name}-배경바꿈.${fmt === 'image/jpeg' ? 'jpg' : 'png'}`;

const api = { COLORS, GRADS, SCALE, cover, spot, crisp, dropBits, vague, fileName };
if (typeof module !== 'undefined') { module.exports = api; return; }

const { $, save } = window.lab;
const { checkFile, plan, paint, cut, keptNote } = self.labBg;
const fmt = n => n.toLocaleString('ko-KR');
const pick = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
let seq = 0, bseq = 0, cutOut = null, fig = null, size = null, name = 'photo', bgImg = null, out = null, drawn = 0;

// 패널: 고른 바탕 종류에 맞는 것만 보인다
const kinds = { color: '#colorBox', grad: '#gradBox', photo: '#photoBox' };
function showKind() { for (const [k, id] of Object.entries(kinds)) $(id).hidden = pick('kind') !== k; }

// 결과를 모두 비운다(새 사진·틀린 파일·지우기). 바탕 사진은 따로 둔다.
function clearOut(msg) {
  seq++; cutOut = null; fig = null; $('#vague').hidden = true; size = null; out = null; window.lab.line = '';
  const v = $('#view'); v.width = v.height = 0;
  $('#cmp').hidden = true; $('#saveBtn').disabled = true; $('#outDone').textContent = ''; $('#note').textContent = '';
  $('#outSay').textContent = msg;
  resetSpot();   // 새 사진은 원래 자리에서 시작
}
function resetSpot() { $('#scale').value = 100; $('#posX').value = 50; $('#posY').value = 50; $('#scaleSay').textContent = '100%'; }

// 바탕을 칠한다. 사진 바탕인데 사진이 없으면 false
function paintBack(g, W, H) {
  const k = pick('kind');
  if (k === 'photo') {
    if (!bgImg) return false;
    const c = cover(bgImg.width, bgImg.height, W, H);
    g.imageSmoothingQuality = 'high'; g.drawImage(bgImg, c.sx, c.sy, c.sw, c.sh, 0, 0, W, H);
    return true;
  }
  if (k === 'grad') {
    const d = GRADS.find(x => x.id === pick('grad')) || GRADS[0], lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, d.from); lg.addColorStop(1, d.to); g.fillStyle = lg;
  } else g.fillStyle = pick('color') === 'custom' ? $('#custom').value : (COLORS.find(x => x.id === pick('color')) || COLORS[0]).hex;
  g.fillRect(0, 0, W, H);
  return true;
}

// 미리보기 캔버스에 그리고, 내려받을 파일은 누를 때 만든다(밀 때마다 파일을 굽지 않게)
function draw() {
  if (!fig) return;
  const v = $('#view'), { w: W, h: H } = size, g = v.getContext('2d');
  if (v.width !== W || v.height !== H) { v.width = W; v.height = H; }
  g.clearRect(0, 0, W, H);
  if (!paintBack(g, W, H)) {
    out = null; $('#saveBtn').disabled = true;
    $('#outSay').textContent = '바탕으로 쓸 사진을 골라 주세요.';
    g.fillStyle = '#E4E4E0'; g.fillRect(0, 0, W, H);
  } else {
    out = true; $('#saveBtn').disabled = false;
    $('#outSay').textContent = `${fmt(W)} × ${fmt(H)} 사진의 바탕을 바꿨어요.`;
  }
  const p = spot(W, H, +$('#scale').value, +$('#posX').value, +$('#posY').value);
  g.imageSmoothingQuality = 'high'; g.drawImage(fig, p.x, p.y, p.w, p.h);
  $('#scaleSay').textContent = `${$('#scale').value}%`;
  $('#outDone').textContent = ''; drawn++;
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
  name = f.name.replace(/\.[^.]+$/, '') || 'photo';
  $('#fileSay').textContent = `${f.name}: ${fmt(img.width)} × ${fmt(img.height)}`;
  const say = t => { if (mine === seq) $('#outSay').textContent = t; };
  try {
    const r = await cut(img, pl, say, () => mine === seq);
    if (!r) return;
    cutOut = r; size = { w: r.w, h: r.h }; makeFig();
    const v = vague(r.alpha); $('#vague').hidden = !v;
    $('#note').textContent = [pl.note, v ? '' : keptNote(r.k)].filter(Boolean).join(' ');
    $('#cmp').hidden = false;
    window.lab.line = '몽글비 AI 랩 배경 바꾸기로 사진 바탕을 기기 안에서 바꿔 봤어요.';   // 사진은 담지 않는다
    draw();
    $('#out-h').focus({ preventScroll: true });
  } catch (e) {
    img.close && img.close();
    if (mine !== seq) return;
    $('#file').value = '';   // 같은 사진을 다시 골라도 다시 하게
    clearOut(e && /runtime|model|fetch|network/i.test(e.message || '') ? '배경을 가르는 모델을 받지 못했어요. 인터넷 연결을 확인하고 다시 골라 주세요.' : '이 브라우저에서 배경을 가르지 못했어요. 더 작은 사진으로 하거나 다른 브라우저로 해 보세요.');
  }
}

// 떼어 낸 사람·물건 그림: 「가장자리 또렷하게」를 켜면 반투명한 곳과 떨어진 작은 조각을 정리한 알파로
function makeFig() {
  if (!cutOut) return;
  const r = cutOut, c = document.createElement('canvas'); c.width = r.w; c.height = r.h;
  c.getContext('2d').putImageData(new ImageData(paint(r.rgba, $('#crisp').checked ? dropBits(crisp(r.alpha), r.w, r.h) : r.alpha, 'none'), r.w, r.h), 0, 0);
  fig = c;
}

// 바탕 사진: 틀리면 앞 바탕 사진도 버리고(남아 있으면 무엇이 쓰였는지 헷갈림) 바탕 사진을 다시 고르게 한다
async function setBack(f) {
  const mine = ++bseq, bad = checkFile(f);
  if (bgImg) { bgImg.close && bgImg.close(); bgImg = null; }
  $('#bgErr').textContent = bad; $('#bgSay').textContent = f ? f.name : 'JPG, PNG, WEBP 사진 한 장';
  if (!bad) {
    try {
      const im = await createImageBitmap(f, { imageOrientation: 'from-image' });
      if (mine !== bseq) { im.close && im.close(); return; }
      const pl = plan(im.width, im.height);
      if (!pl.ok) { im.close && im.close(); $('#bgErr').textContent = `${f.name}: ${pl.msg}`; }
      else { bgImg = im; $('#bgSay').textContent = `${f.name}: ${fmt(im.width)} × ${fmt(im.height)}`; }
    } catch { if (mine === bseq) $('#bgErr').textContent = `${f.name}: 사진으로 열 수 없어요. JPG, PNG, WEBP 사진을 골라 주세요.`; }
  }
  if (mine === bseq) draw();
}

// 색·두 색 섞기 단추는 위 목록 하나에서 만든다(색을 바꿀 때 한 곳만 고치게)
const radio = (n, id, label, bg, on) => `<label><input type="radio" name="${n}" value="${id}"${on ? ' checked' : ''}><span><i class="lab-sw" style="background:${bg}"></i>${label}</span></label>`;
$('#colorPick').insertAdjacentHTML('afterbegin', COLORS.map((c, i) => radio('color', c.id, c.label, c.hex, i === 0)).join(''));
$('#gradPick').innerHTML = GRADS.map((d, i) => radio('grad', d.id, d.label, `linear-gradient(${d.from}, ${d.to})`, i === 0)).join('');
$('#file').addEventListener('change', e => { run(e.target.files[0]); });
$('#bgFile').addEventListener('change', e => { setBack(e.target.files[0]); });
document.querySelectorAll('input[name="kind"]').forEach(x => x.addEventListener('change', () => { showKind(); draw(); }));
document.querySelectorAll('input[name="color"], input[name="grad"]').forEach(x => x.addEventListener('change', draw));
$('#custom').addEventListener('input', () => { $('#customPick').checked = true; $('#customSw').style.background = $('#custom').value; draw(); });
$('#crisp').addEventListener('change', () => { makeFig(); draw(); });
for (const id of ['#scale', '#posX', '#posY']) $(id).addEventListener('input', draw);
$('#resetBtn').addEventListener('click', () => { resetSpot(); draw(); });
$('#saveBtn').addEventListener('click', () => {
  if (!out || !fig) return;
  const type = $('#fmt').value, file = fileName(name, type), mine = seq, at = drawn;
  $('#view').toBlob(b => {
    if (!b || mine !== seq) return;
    save(file, b); $('#outDone').textContent = at === drawn ? `${file} 로 내려받았어요.` : `${file} 로 내려받았어요(누른 때 모습).`;
  }, type, 0.92);
});
$('#clearBtn').addEventListener('click', () => { $('#file').value = ''; $('#fileErr').textContent = ''; $('#fileSay').textContent = 'JPG, PNG, WEBP 사진 한 장'; clearOut('사진을 고르면 여기에 결과가 보여요.'); $('#file').focus(); });
// 붙는 미리보기가 사이트 머리 줄(같이 붙어 있음) 밑에 가려지지 않게 그 높이만큼 내린다
const headTop = () => document.documentElement.style.setProperty('--sw-top', `${(document.querySelector('.site-head') || {}).offsetHeight || 0}px`);
headTop(); addEventListener('resize', headTop);
showKind();
})();
