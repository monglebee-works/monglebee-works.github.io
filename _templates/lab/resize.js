// 이미지 크기 조정: 기기 안에서 canvas 로 다시 그린다. 결과에는 위치 같은 메타데이터가 남지 않는다.
(() => {
  const { $, save } = window.lab;
  const MAX = 10000;
  let img = null, name = 'image', out = null, timer = 0;
  const w = $('#w'), h = $('#h'), keep = $('#keep');
  const clamp = n => Math.max(1, Math.min(MAX, Math.round(n) || 1));
  const ext = t => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' })[t];

  $('#file').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
    catch { img = null; $('#fileSay').textContent = '이 파일은 열 수 없어요. 사진 파일을 골라 주세요.'; return; }
    name = f.name.replace(/\.[^.]+$/, '') || 'image';
    $('#fileSay').textContent = `${f.name}: ${img.width} × ${img.height}`;
    if (f.type === 'image/png') $('#fmt').value = 'image/png';
    document.querySelectorAll('#w, #h, [data-scale], [data-long]').forEach(x => { x.disabled = false; });
    set(img.width, img.height);
  });
  function set(nw, nh) { w.value = clamp(nw); h.value = clamp(nh); draw(); }
  w.addEventListener('input', () => { if (keep.checked && img) h.value = clamp(w.value * img.height / img.width); later(); });
  h.addEventListener('input', () => { if (keep.checked && img) w.value = clamp(h.value * img.width / img.height); later(); });
  $('#fmt').addEventListener('change', draw);
  document.querySelectorAll('[data-scale]').forEach(b => b.addEventListener('click', () => set(img.width * b.dataset.scale, img.height * b.dataset.scale)));
  document.querySelectorAll('[data-long]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.long / Math.max(img.width, img.height); set(img.width * k, img.height * k); }));
  function later() { clearTimeout(timer); timer = setTimeout(draw, 250); }

  function draw() {
    if (!img) return;
    const W = clamp(w.value), H = clamp(h.value), type = $('#fmt').value;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }   // JPG 는 투명이 없어서 흰 바탕
    g.drawImage(img, 0, 0, W, H);
    c.toBlob(b => {
      if (!b) { $('#outSay').textContent = '만들지 못했어요. 크기를 줄여 다시 해 보세요.'; return; }
      out = { blob: b, file: `${name}-${W}x${H}.${ext(b.type) || 'png'}` };
      const p = $('#prev'); if (p.src) URL.revokeObjectURL(p.src);
      p.src = URL.createObjectURL(b); p.alt = `바꾼 사진 미리보기, ${W} × ${H}`; p.hidden = false;
      $('#outSay').textContent = `${W} × ${H}, ${(b.size / 1024).toFixed(0)}KB${b.type !== type ? ' (이 브라우저는 고른 형식을 못 만들어 PNG로)' : ''}`;
      $('#saveBtn').disabled = false; $('#outDone').textContent = '';
    }, type, 0.9);
  }
  $('#saveBtn').addEventListener('click', () => { if (out) { save(out.file, out.blob); $('#outDone').textContent = `${out.file} 로 내려받았어요.`; } });
})();
