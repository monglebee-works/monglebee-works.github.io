// PDF로 만들기: 사진을 기기 안에서 JPG 로 다시 그려 PDF(1.4)에 한 쪽씩 넣는다. 바깥 부품 없이 직접 쓴다.
// makePdf 는 node 에서도 돈다(_build/test_lab_pdf.js 가 검사).
function makePdf(pages) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
  const n = pages.length, kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  pages.forEach((p, i) => {
    const pg = 3 + i * 3, ct = pg + 1, im = pg + 2, f = v => (+v).toFixed(2);
    const draw = `q ${f(p.dw)} 0 0 ${f(p.dh)} ${f(p.x)} ${f(p.y)} cm /Im0 Do Q`;
    obj(pg, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(p.pw)} ${f(p.ph)}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
    obj(ct, () => { put(`<< /Length ${draw.length} >>\nstream\n`); put(draw); put('\nendstream'); });
    obj(im, () => { put(`<< /Type /XObject /Subtype /Image /Width ${p.iw} /Height ${p.ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`); put(p.jpeg); put('\nendstream'); });
  });
  const xref = len, total = 3 + n * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len); let at = 0;
  parts.forEach(b => { out.set(b, at); at += b.length; });
  return out;
}
// 쪽 자리: A4(595×842pt) 세로 안에 여백 24pt 두고 맞춤, 또는 폭 595pt 에 사진 비율대로
function placeOn(size, iw, ih) {
  if (size === 'fit') { const pw = 595.28, ph = pw * ih / iw; return { pw, ph, x: 0, y: 0, dw: pw, dh: ph }; }
  const pw = 595.28, ph = 841.89, m = 24, k = Math.min((pw - 2 * m) / iw, (ph - 2 * m) / ih), dw = iw * k, dh = ih * k;
  return { pw, ph, x: (pw - dw) / 2, y: (ph - dh) / 2, dw, dh };
}
if (typeof module !== 'undefined') module.exports = { makePdf, placeOn };

if (typeof window !== 'undefined' && window.lab) (() => {
  const { $, save } = window.lab;
  const LONG = 2480;   // A4 300dpi 긴 쪽
  let items = [];   // { file, url }
  const list = $('#list');
  function render() {
    list.innerHTML = '';
    items.forEach((it, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<img alt="" src="${it.url}"><span class="name"></span><span class="moves"><button type="button" data-a="up" aria-label="${i + 1}번 사진 위로">위</button><button type="button" data-a="down" aria-label="${i + 1}번 사진 아래로">아래</button><button type="button" data-a="del" aria-label="${i + 1}번 사진 빼기">빼기</button></span>`;
      li.querySelector('.name').textContent = `${i + 1}. ${it.file.name}`;
      li.querySelector('[data-a="up"]').disabled = i === 0;
      li.querySelector('[data-a="down"]').disabled = i === items.length - 1;
      li.querySelectorAll('button').forEach(b => b.addEventListener('click', () => move(i, b.dataset.a)));
      list.append(li);
    });
    $('#makeBtn').disabled = !items.length;
    $('#outSay').textContent = items.length ? `사진 ${items.length}장, ${items.length}쪽 PDF가 돼요.${skipped.length ? ` 넣지 못한 파일 ${skipped.length}개는 빼요.` : ''}` : '사진을 고르면 PDF를 만들 수 있어요.';
  }
  function move(i, a) {
    if (a === 'del') { URL.revokeObjectURL(items[i].url); items.splice(i, 1); }
    else { const j = a === 'up' ? i - 1 : i + 1; [items[i], items[j]] = [items[j], items[i]]; }
    render(); $('#outDone').textContent = '';
  }
  // 고를 때 바로 열어 본다: 사진이 아니거나 열리지 않으면 목록에 넣지 않고 이름과 이유를 보여 준다(그래서 「N장, N쪽」이 실제 쪽 수와 같다)
  const skipped = [];
  function renderSkip() {
    $('#skipBox').hidden = !skipped.length;
    $('#skip').innerHTML = '';
    skipped.forEach(x => { const li = document.createElement('li'); li.textContent = `${x.name}: ${x.why}`; $('#skip').append(li); });
  }
  $('#files').addEventListener('change', async e => {
    const files = [...e.target.files]; e.target.value = '';
    $('#outSay').textContent = '고른 파일을 열어 보는 중이에요.';
    for (const file of files) {
      if (!file.type.startsWith('image/')) { skipped.push({ name: file.name, why: '사진 파일이 아니에요.' }); continue; }
      try { (await createImageBitmap(file)).close(); items.push({ file, url: URL.createObjectURL(file) }); }
      catch { skipped.push({ name: file.name, why: '사진을 열 수 없어요. 파일이 깨졌거나 이 브라우저가 못 여는 형식이에요.' }); }
    }
    render(); renderSkip(); $('#outDone').textContent = '';
  });
  async function jpeg(file) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, LONG / Math.max(bmp.width, bmp.height)), W = Math.round(bmp.width * k), H = Math.round(bmp.height * k);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, W, H);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88));
    return { jpeg: new Uint8Array(await b.arrayBuffer()), iw: W, ih: H };
  }
  $('#makeBtn').addEventListener('click', async () => {
    const btn = $('#makeBtn'); btn.disabled = true; $('#outDone').textContent = '만드는 중이에요.';
    try {
      const size = $('#size').value, pages = [];
      for (const it of items) { const j = await jpeg(it.file); pages.push({ ...j, ...placeOn(size, j.iw, j.ih) }); }
      const pdf = new Blob([makePdf(pages)], { type: 'application/pdf' });
      save('사진모음.pdf', pdf);
      $('#outDone').textContent = `사진모음.pdf(${pages.length}쪽, ${pdf.size < 1024 * 1024 ? Math.ceil(pdf.size / 1024) + 'KB' : (pdf.size / 1024 / 1024).toFixed(1) + 'MB'})를 내려받았어요.`;
    } catch { $('#outDone').textContent = '만들지 못한 사진이 있어요. 그 사진을 빼고 다시 해 보세요.'; }
    btn.disabled = false;
  });
})();
