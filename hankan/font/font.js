// 한칸손글씨체(/hankan/font/). 친 글은 이 화면 안에서만 쓴다: 보내거나 저장하거나 통계로 세지 않는다.
// 글씨체 파일은 고를 때 하나씩 받는다.
(() => {
  // 글꼴 파일의 cmap(있는 글자 표)을 읽어 「이 글자가 있나」를 답하는 함수를 돌려준다. 없는 글자가 다른 글꼴로 슬쩍 나오지 않게 하려고 쓴다.
  function glyphs(buf) {
    const v = new DataView(buf), tag = p => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3));
    let cmap = 0;
    for (let i = 0; i < v.getUint16(4); i++) if (tag(12 + i * 16) === 'cmap') cmap = v.getUint32(12 + i * 16 + 8);
    if (!cmap) throw new Error('cmap 없음');
    const has = [];
    for (let i = 0; i < v.getUint16(cmap + 2); i++) {
      const t = cmap + v.getUint32(cmap + 4 + i * 8 + 4), format = v.getUint16(t);
      if (format === 12) {
        const n = v.getUint32(t + 12);
        has.push(c => { for (let g = 0; g < n; g++) { const p = t + 16 + g * 12, a = v.getUint32(p); if (c >= a && c <= v.getUint32(p + 4)) return v.getUint32(p + 8) + c - a > 0; } return false; });
      } else if (format === 4) {
        const n = v.getUint16(t + 6) / 2, end = t + 14, start = end + n * 2 + 2, delta = start + n * 2, off = delta + n * 2;
        has.push(c => {
          for (let s = 0; s < n; s++) if (c <= v.getUint16(end + s * 2)) {
            const a = v.getUint16(start + s * 2), o = v.getUint16(off + s * 2);
            if (c < a) return false;
            const g = o ? v.getUint16(off + s * 2 + o + (c - a) * 2) : c;
            return g !== 0 && ((g + v.getUint16(delta + s * 2)) & 0xFFFF) !== 0;
          }
          return false;
        });
      }
    }
    return c => has.some(f => f(c));
  }
  // 글씨체 n개의 모든 짝을 한 번씩. 차례와 왼쪽·오른쪽은 섞는다
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const deck = n => { const d = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) d.push(mix([i, j])); return mix(d); };
  if (typeof module !== 'undefined') { module.exports = { glyphs, deck }; return; }

  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const main = $('.nf'), list = window.HK_FONTS, css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const LOOKS = { paper: [css('--bg'), css('--ink'), css('--hair')], honey: [css('--accent'), css('--ink')], letter: [css('--pic-paper-2'), css('--ink'), css('--accent'), true] };
  const W = 1290, H = 2796, BOX = { top: 1180, height: 1180, width: 1050 };   // 위 42%는 시계, 맨 아래는 손전등·카메라 단추 자리라 비운다
  const loaded = [];   // [{ family, has }]. 파일이 없거나 깨졌으면 null, 인터넷이 끊겨 못 받았으면 undefined(다음에 다시 받는다)
  const EMPTY = '글씨체가 들어올 자리', WAIT = '글씨체를 불러오는 중이에요', FAIL = '글씨체를 못 불러왔어요. 새로 고쳐 주세요.';
  let now = 0, settled = true, timer;

  const load = i => loaded[i] ||= (async () => {
    let buf, map;
    const get = async url => {
      const r = await fetch(url);
      if (r.status === 404) return null;
      if (!r.ok) throw r.status;
      return r.arrayBuffer();
    };
    try {
      const { file, web, chars } = list[i];   // 화면에는 가벼운 web(woff2)을 쓰고, 있는 글자 표는 chars 에서 읽는다
      [buf, map] = await Promise.all([get(web || file), web && get(chars)]);
      if (!buf) return null;
    } catch { loaded[i] = null; return; }
    try {
      const has = glyphs(map || buf), family = 'hand-' + i;
      document.fonts.add(await new FontFace(family, buf).load());
      return { family, has };
    } catch { return null; }
  })();
  const SAMPLE = $('#say').placeholder;
  let font = null, busy = false;
  const GOAL = $('#goal').value, pic = new Image(), grain = new Image();   // pic: 글꼴이 오기 전 배경 화면에 넣을 보기 글
  const slots = all('.nf-slot').filter(s => !s.closest('.nf-card')), cardSlots = all('.nf-card .nf-slot');   // 놀이는 제 글꼴을 따로 받는다

  const parts = text => 'Segmenter' in Intl ? [...new Intl.Segmenter('ko').segment(text)].map(s => s.segment) : [...text];
  const SKIP = /[\s\u200d\ufe0e\ufe0f]/;
  const isIn = (g, f = font) => [...g].every(c => SKIP.test(c) || f.has(c.codePointAt(0)));
  const missing = text => [...new Set(parts(text.normalize('NFC')).filter(g => !isIn(g)))];
  const keep = text => parts(text.normalize('NFC')).filter(g => isIn(g)).join('');

  function write(el, text) {   // 없는 글자는 점선 칸으로. 한글을 치는 도중의 낱자는 잠깐 숨긴다
    el.replaceChildren(...parts(text.normalize('NFC')).map(g => {
      if (isIn(g)) return g;
      if (!settled) return '';
      const b = document.createElement('span'); b.className = 'nf-miss'; return b;
    }));
  }
  const tell = (el, text, tail = '') => {
    const m = settled ? missing(text) : [];
    el.textContent = m.length ? `${m.join(' ')} 글자는 아직 없어요.${tail}` : '';
  };

  function fit(el, max) {   // 글씨체마다 폭이 달라서 줄 폭에 맞춰 키운다
    el.style.fontSize = '100px';
    const w = Math.max(...[...el.children].map(x => x.getBoundingClientRect().width));
    el.style.fontSize = Math.min(max, Math.floor(98 * (el.clientWidth - 2 * parseFloat(getComputedStyle(el).paddingLeft)) / w)) + 'px';
  }

  const TOP = ['괜찮아,', '삐뚤어도 나니까'], narrow = matchMedia('(max-width: 599px)');   // 줄 나눔은 보기 글 그림(top.svg, top-s.svg)과 같게
  function drawTop() {
    const el = $('.nf-h1'), rows = narrow.matches ? TOP.join(' ').split(' ') : TOP;
    el.classList.toggle('nf-three', narrow.matches);
    el.replaceChildren(...rows.map(t => { const s = document.createElement('span'); write(s, t); return s; }));
    fit(el, 210);
  }

  function fitSheet(max) {   // 칸 높이는 그대로 두고, 들어가는 가장 큰 글씨로
    const el = $('#sheet'), box = el.parentElement;
    for (const [cut, min] of [['normal', 36], ['anywhere', 12]]) {   // 낱말을 지켜서 안 들어가면 낱말 가운데서도 줄을 바꾼다
      el.style.overflowWrap = cut;
      for (let size = Math.min(max, innerWidth / 4); size >= min; size -= 4) { el.style.fontSize = size + 'px'; if (el.scrollWidth <= box.clientWidth && el.offsetHeight <= box.clientHeight) return; }
    }
  }

  function wrap(x, text, width = BOX.width) {
    const out = [];
    for (const row of text.split('\n').filter(r => r.trim())) {
      let line = '';
      for (const word of row.trim().split(/\s+/)) {
        const next = line ? line + ' ' + word : word;
        if (x.measureText(next).width <= width) { line = next; continue; }
        if (line) out.push(line);
        line = '';
        for (const g of parts(word)) { if (line && x.measureText(line + g).width > width) { out.push(line); line = ''; } line += g; }
      }
      if (line) out.push(line);
    }
    return out;
  }
  function paint(canvas, look, text) {
    const x = canvas.getContext('2d'), [back, ink, rule, frame] = LOOKS[look], k = canvas.width / W;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.fillStyle = back; x.fillRect(0, 0, W, H);
    if (grain.naturalWidth) { x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, W, H); }   // 종이 결
    let size = 320, lines = [], gap;
    if (font) for (; size >= 24; size -= 6) {
      x.font = `${size}px "${font.family}"`; gap = size * 1.35; lines = wrap(x, text);
      const broken = lines.length > text.split(/\s+/).filter(Boolean).length;   // 낱말 가운데가 잘리면 더 줄인다
      if (lines.length * gap <= BOX.height && (!broken || size < 110)) break;
    }
    for (let w = BOX.width - 40; lines.length > 1 && w > 300; w -= 40) {   // 마지막 줄에 낱말 하나만 남지 않게 줄 길이를 고른다
      const even = wrap(x, text, w); if (even.length > lines.length) break; lines = even;
    }
    const shown = main.dataset.state === 'sample' && pic.naturalWidth, high = shown ? BOX.width * .88 * pic.naturalHeight / pic.naturalWidth : 0;
    if (shown) gap = high / 3;
    const top = BOX.top + (BOX.height - (high || lines.length * (gap || 0))) / 2;
    if (rule) { const g = gap || 300; x.fillStyle = rule; const [l, from, to] = frame ? [(W - BOX.width) / 2, BOX.top, BOX.top + BOX.height + 60] : [0, 0, H];   // 편지지는 글 자리에만 줄
      for (let y = (top + g) % g; y < to; y += g) if (y > from) x.fillRect(l, y, W - l * 2, frame ? 6 : 4); }
    if (frame) { x.strokeStyle = rule; x.lineWidth = 20; x.beginPath(); x.roundRect(52, 52, W - 104, H - 104, 150); x.stroke(); }
    x.fillStyle = ink; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    if (shown) x.drawImage(pic, (W - BOX.width) / 2, top, BOX.width * .88, high);
    lines.forEach((l, i) => x.fillText(l, (W - BOX.width) / 2, top + gap * (i + 1) - gap * 0.24));
  }

  const look = () => $('input[name="look"]:checked').value, goal = () => { const t = font ? keep($('#goal').value).trim() : ''; return t === GOAL ? '오늘도\n내 글씨로\n한 줄' : t; };   // 처음 글은 goal.svg 와 같은 데서 줄을 나눈다
  function draw() {
    if (font) {
      const t = $('#say').value || $('#say').placeholder;
      drawTop();
      write($('#sheet'), t === SAMPLE ? '떡볶이 먹고\n싶다 ㅋㅋ' : t);   // 보기 글은 say-s.svg 와 같은 데서 줄을 나누고, 공책 글씨보다 크지 않게
      fitSheet(t === SAMPLE ? parseFloat($('.nf-h1').style.fontSize) : 320); tell($('#say-note'), t);
      tell($('#goal-note'), $('#goal').value, ' 그 글자는 빼고 그렸어요.');
    }
    paint($('#wall'), look(), goal());
    all('.nf-look canvas').forEach(c => paint(c, c.dataset.look, goal()));
    $('#save').setAttribute('aria-disabled', String(!goal()));
  }
  function typed() { settled = false; clearTimeout(timer); timer = setTimeout(() => { settled = true; draw(); }, 600); draw(); }

  const NO_FILE = '아직 받을 파일이 없어요. 준비되면 여기서 받을 수 있어요.', NO_SAVE = '글씨체가 나오면 저장할 수 있어요.';
  async function pick(i) {
    now = i; if (!font) main.dataset.state = 'wait';   // 받는 동안은 앞 글씨를 그대로 둔다
    $('#get-file').setAttribute('aria-disabled', 'true'); $('#get-note').textContent = '';
    all('.nf-pick input').forEach(r => { r.checked = +r.value === i; });
    busy = true;
    setTimeout(() => {   // 오래 걸리면 빈 칸 대신 알린다
      if (now === i && busy && !font) { slots.forEach(s => { s.textContent = WAIT; }); main.dataset.state = 'off'; }
    }, 800);
    const f = await load(i);
    if (now !== i) return;   // 받는 사이 다른 글씨체를 골랐다
    busy = false;
    font = f; main.dataset.state = f ? 'on' : f === null && list[i].sample ? 'sample' : 'off';
    const soon = main.dataset.state === 'sample', dir = list[i].sample;   // 글꼴이 오기 전: 보기 글만 보이고 치는 칸은 꺼 둔다
    all('.nf-sample').forEach(s => { s.hidden = !soon; if (soon) s.src = dir + s.dataset.src; });
    if (soon) { pic.onload = draw; pic.src = dir + 'goal.svg'; }
    for (const t of [$('#say'), $('#goal')]) t.disabled = soon;
    $('#goal').value = soon ? '' : $('#goal').value || GOAL; $('#goal').placeholder = soon ? '글씨체가 나오면 여기에 적을 수 있어요' : '';
    $('#say').placeholder = soon ? '글씨체가 나오면 여기에 칠 수 있어요' : SAMPLE;
    slots.forEach(s => { s.textContent = f === undefined ? FAIL : EMPTY; });
    main.style.setProperty('--hand', f ? `"${f.family}"` : 'inherit');
    const a = $('#get-file'), name = list[i].name;
    a.toggleAttribute('download', !!f); f ? a.href = list[i].zip || list[i].file : a.removeAttribute('href');
    a.setAttribute('aria-disabled', String(!f));
    $('#get-name').textContent = name ? name + ' ' : '';
    $('#get-note').textContent = soon ? NO_FILE : ''; $('#save-note').textContent = soon ? NO_SAVE : '';
    draw();
  }

  // 둘 중 뭐가 더 예뻐? 보내는 것은 고른 글씨체의 파일 이름 하나뿐이고, 모든 짝을 한 바퀴 돈 뒤에는 보내지 않는다
  const SAY = ['오늘도\n수고했어', '밥은\n먹었어?', '생일\n축하해', '보고\n싶었어', '내일\n또 보자', '조심히\n들어가', '우리\n산책할까', '새해 복\n많이 받아'];
  const count = i => { if (window.HK_COUNT && !window.mbInternal) fetch(window.HK_COUNT, { method: 'POST', body: list[i].file.split('/').pop(), credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(() => {}); };
  const cards = all('.nf-card'), fitCards = () => { if ($('#duel').dataset.state === 'on') all('.nf-say').forEach(s => fit(s, 150)); };
  let left = [], pair = null, said, round = 0, turn = 0;
  const fill = () => { if (!left.length) { left = deck(list.length); round++; } };
  async function deal() {
    let failed = false;
    const all2 = list.length * (list.length - 1);   // 짝 수의 두 배: 쓰던 차례가 남아 있어도 모든 짝을 본다
    for (let n = 0; n < all2; n++) {
      fill(); turn = round;
      const two = left.pop(), f = await Promise.all(two.map(load));
      const say = f.includes(undefined) ? null : f.every(Boolean) ? mix(SAY.filter(t => t !== said && f.every(x => isIn(t, x))))[0] : '';
      if (say === null) { failed = true; break; }
      if (!say) continue;
      said = say; $('#duel').dataset.state = 'on';
      cards.forEach((c, k) => {
        const s = c.firstElementChild;
        s.style.fontFamily = `"${f[k].family}"`;
        s.replaceChildren(...say.split('\n').map(l => { const b = document.createElement('span'); b.textContent = l; return b; }));
        c.setAttribute('aria-label', `${k ? '오른쪽' : '왼쪽'} 글씨, ${say.replace('\n', ' ')}`);
        c.disabled = false; c.classList.remove('nf-picked');
      });
      fitCards(); pair = two;
      fill(); left.at(-1).forEach(load);   // 다음 둘만 미리 받는다
      return;
    }
    cardSlots.forEach(s => { s.textContent = failed ? FAIL : EMPTY; });
    $('#duel').dataset.state = 'off'; cards.forEach(c => { c.disabled = true; });
  }
  cards.forEach((c, k) => { c.onclick = () => {
    if (!pair) return;   // 다음 둘이 나오기 전에 또 누른 것은 세지 않는다
    const i = pair[k]; pair = null; if (turn === 1) count(i); c.classList.add('nf-picked');
    $('#duel-note').textContent = list[i].name ? `방금 고른 글씨는 「${list[i].name}」` : '';
    setTimeout(deal, 450);
  }; });
  if (list.length > 1) {
    $('#duel').hidden = false; $('#duel').dataset.state = 'off';
    cardSlots.forEach(s => { s.textContent = WAIT; });
    new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); deal(); } }).observe($('#duel'));
  }

  if (list.length > 1) all('.nf-pick').forEach((box, n) => {
    box.hidden = false;
    list.forEach((f, i) => {
      const l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span');
      r.type = 'radio'; r.name = 'font-' + n; r.value = i; r.onchange = () => pick(i);
      s.textContent = f.name || '이름 자리'; l.append(r, s); box.append(l);
    });
  });
  main.classList.toggle('nf-many', list.length > 1);

  $('#say').oninput = $('#goal').oninput = typed;
  all('input[name="look"]').forEach(r => { r.onchange = draw; });
  addEventListener('resize', () => { if (font) draw(); fitCards(); });
  $('#get-file').onclick = e => { if (e.currentTarget.ariaDisabled === 'true') { e.preventDefault(); $('#get-note').textContent = busy ? '글씨체를 받는 중이에요. 조금 뒤에 눌러 주세요.' : font === null ? NO_FILE : FAIL; } };
  $('#get-file').onkeydown = e => { if (!font && e.key === 'Enter') e.currentTarget.click(); };
  $('#save').onclick = () => {
    const note = $('#save-note');
    if (!font) { note.textContent = busy ? '글씨체를 받는 중이에요. 조금 뒤에 눌러 주세요.' : font === undefined ? FAIL : NO_SAVE; return; }
    if (!goal()) { note.textContent = '목표를 먼저 적어 주세요.'; $('#goal').focus(); return; }
    note.textContent = '';
    settled = true; draw();
    $('#wall').toBlob(async b => {
      const r = b ? await mgImage.send(b, 'hankan-goal.png', { share: matchMedia('(pointer: coarse)').matches }) : '';
      note.textContent = { saved: '저장했어요. 내려받은 파일에 있어요.', shared: '잘 넘겼어요.' }[r] || (b ? '' : '그림을 못 만들었어요. 한 번 더 눌러 주세요.');
    }, 'image/png');
  };
  $('#copy').onclick = async () => {
    const note = $('#copy-note'), line = $('#credit'); note.textContent = '';
    let ok = true;
    try { await navigator.clipboard.writeText(line.textContent); } catch { ok = false; getSelection().selectAllChildren(line); }
    setTimeout(() => { note.textContent = ok ? '복사했어요. 쓸 곳에 붙여 넣으세요.' : '복사를 못 했어요. 위의 한 줄을 골라 두었으니 직접 복사해 주세요.'; }, 50);   // 또 눌러도 다시 읽어 주게 비웠다가 넣는다
  };
  grain.onload = draw; grain.src = '/hankan/font/paper/grain.webp';
  pick(0);
})();
