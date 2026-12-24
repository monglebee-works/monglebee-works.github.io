// 이미지 크기 조정: 기기 안에서 canvas 로 다시 그린다. 결과에는 위치 같은 메타데이터가 남지 않는다.
// 잘못된 값(비움·0·음수·글자·8,000 넘음)이면 만들지 않고 칸 아래에 알린다. 사진을 못 열면 앞 결과도 지운다.
(() => {
  const { $, save } = window.lab;
  const MAX = 8000;   // 휴대폰 브라우저가 그릴 수 있는 넉넉한 한도(가로·세로 각각)
  let img = null, name = 'image', out = null, timer = 0, seq = 0;   // seq: 늦게 끝난 앞 그리기가 지운 결과를 되살리지 않게
  const w = $('#w'), h = $('#h'), keep = $('#keep');
  const ext = t => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' })[t];
  const controls = () => document.querySelectorAll('#w, #h, [data-scale], [data-long]');

  function clearOut(msg) {
    out = null; clearTimeout(timer); seq++;
    const p = $('#prev'); if (p.src) URL.revokeObjectURL(p.src); p.removeAttribute('src'); p.alt = ''; p.hidden = true;
    $('#saveBtn').disabled = true; $('#outDone').textContent = ''; $('#outSay').textContent = msg;
  }
  // 칸 값 확인: 정수 1~MAX 이면 숫자, 아니면 null 과 안내
  function check(el, err) {
    const v = el.value.trim(), n = Number(v);
    const msg = v === '' || !Number.isFinite(n) ? '1 이상 숫자를 넣어 주세요.' : n < 1 ? '1 이상 숫자를 넣어 주세요.'
      : !Number.isInteger(n) ? '소수점 없는 숫자로 넣어 주세요.' : n > MAX ? `${MAX.toLocaleString('ko-KR')}px 이하로 넣어 주세요.` : '';
    $(err).textContent = msg; el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return msg ? null : n;
  }

  $('#file').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    img = null; controls().forEach(x => { x.disabled = true; });
    clearOut('사진을 고르면 여기에 결과가 보여요.');
    try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
    catch { $('#fileSay').textContent = `${f.name}: 사진으로 열 수 없어요. JPG, PNG, WEBP 사진을 골라 주세요.`; clearOut('결과가 없어요. 사진을 다시 골라 주세요.'); return; }
    name = f.name.replace(/\.[^.]+$/, '') || 'image';
    $('#fileSay').textContent = `${f.name}: ${img.width} × ${img.height}`;
    if (f.type === 'image/png') $('#fmt').value = 'image/png';
    controls().forEach(x => { x.disabled = false; });
    set(img.width, img.height);
  });
  function set(nw, nh) { w.value = Math.max(1, Math.round(nw)); h.value = Math.max(1, Math.round(nh)); draw(); }
  // 비율 지키기: 바른 값일 때만 다른 칸을 따라 바꾼다
  w.addEventListener('input', () => { const n = check(w, '#wErr'); if (n && keep.checked && img) h.value = Math.max(1, Math.round(n * img.height / img.width)); later(); });
  h.addEventListener('input', () => { const n = check(h, '#hErr'); if (n && keep.checked && img) w.value = Math.max(1, Math.round(n * img.width / img.height)); later(); });
  $('#fmt').addEventListener('change', draw);
  document.querySelectorAll('[data-scale]').forEach(b => b.addEventListener('click', () => set(img.width * b.dataset.scale, img.height * b.dataset.scale)));
  document.querySelectorAll('[data-long]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.long / Math.max(img.width, img.height); set(img.width * k, img.height * k); }));
  const wait = () => { clearTimeout(timer); $('#saveBtn').disabled = true; return ++seq; };   // 새 그림이 될 때까지 옛 크기로 저장하지 못하게
  function later() { wait(); timer = setTimeout(draw, 250); }

  function draw() {
    if (!img) return;
    const W = check(w, '#wErr'), H = check(h, '#hErr');
    if (!W || !H) return clearOut('가로·세로 칸의 안내를 보고 고쳐 주세요. 고치면 바로 다시 만들어요.');
    const type = $('#fmt').value, mine = wait();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }   // JPG 는 투명이 없어서 흰 바탕
    g.drawImage(img, 0, 0, W, H);
    c.toBlob(b => {
      if (mine !== seq) return;
      if (!b) return clearOut('만들지 못했어요. 크기를 줄여 다시 해 보세요.');
      out = { blob: b, file: `${name}-${W}x${H}.${ext(b.type) || 'png'}` };
      const p = $('#prev'); if (p.src) URL.revokeObjectURL(p.src);
      p.src = URL.createObjectURL(b); p.alt = `바꾼 사진 미리보기, ${W} × ${H}`; p.hidden = false;
      $('#outSay').textContent = `${W} × ${H}, ${(b.size / 1024).toFixed(0)}KB${b.type !== type ? ' (이 브라우저는 고른 형식을 못 만들어 PNG로)' : ''}`;
      $('#saveBtn').disabled = false; $('#outDone').textContent = '';
    }, type, 0.9);
  }
  $('#saveBtn').addEventListener('click', () => { if (out) { save(out.file, out.blob); $('#outDone').textContent = `${out.file} 로 내려받았어요.`; } });
})();
