// 놀이터 장난감이 같이 쓰는 「기록 카드」(1080x1350) 그리기. 밤의 문방구 한 가족으로 맞춘다.
// 색·글꼴은 assets/site.css 의 :root 변수를 그대로 읽고, 캐릭터는 대표 그림(/img/hero-night-stationery.png)에서 오려 쓴다.
// 장난감 쪽은 mgCard.draw(canvas, {...}) 만 부른다. 주소 글자는 쪽이 넘긴다(영어판 주소는 build.py 가 바꾼다).
(() => {
  const W = 1080, H = 1350, X = 80, R = 1000;
  const HERO = '/img/hero-night-stationery.png';
  const BEE = [235, 300, 290, 300];      // 대표 그림 속 젤리비 자리 (x, y, 너비, 높이)
  const CAPTAIN = [950, 80, 270, 590];   // 대표 그림 속 꿀단지 소장 자리
  const ACCENT = { useless: 'honey', coin: 'honey', hold: 'sky', thumb: 'sky', praise: 'pink', once: 'pink', words: 'mint', 'backward-clock': 'sky', 'handwriting-fortune': 'sky', 'resolution-expiry': 'honey' }; // /play/ 목록 그림자 색과 같게
  ACCENT['agree-button'] = 'mint';
  ACCENT['silly-award'] = 'honey';
  ACCENT['sigh-meter'] = 'sky';
  ACCENT['coffee-left'] = 'honey';
  ACCENT['look-busy'] = 'honey';
  ACCENT['earth-scroll'] = 'honey';
  ACCENT['late-snack'] = 'honey';
  ACCENT['room-check'] = 'honey';
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const imgs = {};
  const toy = (location.pathname.match(/play\/([^/]+)/) || [])[1];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
  // 구글 글꼴은 글자 묶음별 조각 파일이라, 그릴 글자가 든 조각을 미리 받아야 캔버스가 다른 글꼴로 대신 그리지 않는다.
  const FONTS = () => [`800 64px ${css('font-display')}`, `39px ${css('font-body')}`, `39px ${css('font-pixel')}`];
  const fontsFor = text => document.fonts ? Promise.all(FONTS().map(f => document.fonts.load(f, [...new Set(text)].join('')).catch(() => {}))) : Promise.resolve();
  const pageText = () => new Promise(ok => {   // 쪽 안 스크립트의 칭찬·단어 목록과 카드 글 전부
    const go = () => ok([...document.scripts].map(s => s.src ? '' : s.textContent).join('') + 'Monglebee Playground 몽글비 놀이터 Monglebee Works Playground 몽글비제작소 놀이터 0123456789년월일');
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
  });
  const ready = Promise.all([
    load(HERO).then(i => { imgs.hero = i; }),
    toy ? load(`/img/px/play-${toy}.svg`).then(i => { imgs.icon = i; }) : null,
    load('/img/px/stamp-works.svg').then(i => { imgs.stamp = i; }),   // 장난감별 안쪽 그림(o.inner)이 도장으로 쓴다
    pageText().then(fontsFor),
  ]);

  // 글을 너비에 맞춰 줄로 나눈다. 띄어쓰기로 먼저 끊고, 한 낱말이 너무 길면 글자로 끊는다.
  function lines(c, t, max) {
    const out = []; let row = '';
    const add = (s, sep) => { const next = row ? row + sep + s : s; if (c.measureText(next).width > max && row) { out.push(row); row = s; } else row = next; };
    for (const w of String(t).split(' ')) { if (c.measureText(w).width > max) for (const ch of w) add(ch, ''); else add(w, ' '); }
    if (row) out.push(row);
    return out;
  }
  // 가장 큰 글씨부터 줄여 가며 max 줄 안에 들어가는 크기를 찾는다 (최소 min).
  // room 을 주면 줄 수 대신 높이(줄 간격 1.25배)로 잰다.
  function fit(c, t, font, big, min, max, maxLines, room) {
    for (let s = big; s >= min; s -= 4) { c.font = font(s); const l = lines(c, t, max); if (room ? l.length * s * 1.25 <= room : l.length <= maxLines) return [s, l]; }
    c.font = font(min); return [min, lines(c, t, max)];
  }
  function panel(c, x, y, w, h, fill, edge, shadow) {
    c.fillStyle = shadow; c.fillRect(x + 12, y + 12, w, h);       // 어긋나게 찍힌 그림자 (사이트 상자와 같은 방식)
    c.fillStyle = edge; c.fillRect(x, y, w, h);
    c.fillStyle = fill; c.fillRect(x + 6, y + 6, w - 12, h - 12);
  }
  function crop(c, box, x, y, w, h, edge, shadow) {
    panel(c, x - 6, y - 6, w + 12, h + 12, edge, edge, shadow);
    if (imgs.hero) { c.imageSmoothingEnabled = false; c.drawImage(imgs.hero, box[0], box[1], box[2], box[3], x, y, w, h); }
  }
  // 별은 글자와 겹치지 않게 가장자리 띠(위·아래·양옆)와 이름 오른쪽 빈칸에만 늘 같은 자리로 찍는다.
  function stars(c, col) {
    let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const zones = [[30, 30, 1020, 26], [30, 1300, 1020, 26], [30, 60, 36, 1230], [1014, 60, 36, 1230], [700, 300, 70, 30], [700, 870, 90, 20]];
    for (let i = 0; i < 48; i++) { const [x, y, w, h] = zones[i % zones.length], z = i % 5 ? 6 : 12; c.fillStyle = col[i % col.length]; c.fillRect(x + Math.floor(rnd() * Math.max(1, w - z)), y + Math.floor(rnd() * Math.max(1, h - z)), z, z); }
  }

  // o.inner(c, g): 장난감이 기록 칸 안쪽을 자기 모양으로 그리고 싶을 때 넘기는 함수. false 를 돌려주면 기본 기록 칸으로 그린다.
  //   o.inner(c, g, o) 의 g = { X, R, top, bottom, fit, lines, disp, body, pix, col(이름), imgs } — 장난감별 모양은 각 장난감 쪽에 둔다.
  // o: { en, title, kicker, value, sub?, pair?: [왼쪽 이름, 왼쪽 글, 오른쪽 이름, 오른쪽 글, 가운데 글], ink?: {strokes, w, h}, subGap?: 숫자, url, date }
  // ink(내 글씨 운세만): 사용자가 쓴 획(0~1 비율 좌표 [x, y, 굵기px])과 쓴 칸 크기. 있으면 기록 칸 왼쪽에 작은 글씨 칸을 그리고 글은 오른쪽에 둔다. 기기 안에서만 그린다.
  function paint(canvas, o) {
    const c = canvas.getContext('2d'), col = n => css(n);
    const night = col('night'), night2 = col('night-2'), night3 = col('night-3'), paper = col('paper'),
      honey = col('honey'), pink = col('pink'), sky = col('sky'), tin = col('tin'), accent = col(ACCENT[toy] || 'pink');
    const disp = s => `800 ${s}px ${css('font-display')}`, body = s => `${s}px ${css('font-body')}`, pix = s => `${s}px ${css('font-pixel')}`;
    c.save(); c.textBaseline = 'alphabetic';
    c.fillStyle = night2; c.fillRect(0, 0, W, H);
    c.fillStyle = night; c.fillRect(24, 24, W - 48, H - 48);
    stars(c, [honey, paper, sky, night3]);

    // 머리: 장난감 도트 아이콘 + 「몽글비 놀이터」, 오른쪽 위에 젤리비 창
    if (imgs.icon) { c.imageSmoothingEnabled = false; c.drawImage(imgs.icon, X, 64, 64, 64); }
    c.textAlign = 'left'; c.fillStyle = honey; c.font = pix(42);
    const head = o.en ? 'Monglebee Works Playground' : '몽글비제작소 놀이터';
    let hs = 42; c.font = pix(hs); while (c.measureText(head).width > 600 && hs > 28) c.font = pix(--hs);   // 오른쪽 젤리비 창(x 790)과 안 겹치게
    c.fillText(head, X + 88, 112);
    crop(c, BEE, 790, 70, 210, 218, night3, pink);

    // 장난감 이름
    c.fillStyle = paper; const [ts, tl] = fit(c, o.title, disp, 68, 48, 680, 3);
    const lh = Math.round(ts * 1.2); tl.forEach((l, i) => c.fillText(l, X, 220 + i * lh));
    const top = Math.max(340, 220 + (tl.length - 1) * lh + 60);

    // 기록 칸
    const bottom = 860;
    const custom = typeof o.inner === 'function' && o.inner(c, { X, R, top, bottom, fit, lines, disp, body, pix, col, imgs, accent }, o) !== false;
    if (!custom) {
    panel(c, X, top, R - X, bottom - top, night2, night3, accent);
    c.textAlign = 'center'; c.fillStyle = pink; c.font = body(40); c.fillText(o.kicker, 540, top + 80);
    let y0 = top + 120, y1 = bottom - (o.sub ? (o.subGap || 90) : 40);   // subGap: 마지막 줄과 아래 소개 줄 사이 간격(기본 90)
    const ink = o.ink && o.ink.strokes.length ? o.ink : null, IX = X + 40, IW = 340;
    if (ink) {   // 글씨 칸
      const bh = y1 - y0; c.fillStyle = night3; c.fillRect(IX, y0, IW, bh); c.fillStyle = night; c.fillRect(IX + 4, y0 + 4, IW - 8, bh - 8);
      const a = ink.w / ink.h, dw = Math.min(IW - 40, (bh - 40) * a), dh = dw / a, ox = IX + (IW - dw) / 2, oy = y0 + (bh - dh) / 2, k = dw / ink.w;
      c.strokeStyle = c.fillStyle = paper; c.lineCap = c.lineJoin = 'round';
      for (const st of ink.strokes) {
        if (st.length === 1) { c.beginPath(); c.arc(ox + st[0][0] * dw, oy + st[0][1] * dh, Math.max(4, st[0][2] * k) / 2, 0, 7); c.fill(); continue; }
        for (let i = 1; i < st.length; i++) { c.lineWidth = Math.max(4, st[i][2] * k); c.beginPath(); c.moveTo(ox + st[i - 1][0] * dw, oy + st[i - 1][1] * dh); c.lineTo(ox + st[i][0] * dw, oy + st[i][1] * dh); c.stroke(); }
      }
    }
    if (o.pair) {
      const bw = 380, by = y0, bh = 190;
      [[X + 40, o.pair[0], o.pair[1]], [R - 40 - bw, o.pair[2], o.pair[3]]].forEach(([bx, label, text]) => {
        c.fillStyle = night3; c.fillRect(bx, by, bw, bh);
        c.fillStyle = tin; c.font = body(39); c.fillText(label, bx + bw / 2, by + 56);
        c.fillStyle = paper; const [s, l] = fit(c, text, disp, 52, 40, bw - 40, 2); l.forEach((t, i) => c.fillText(t, bx + bw / 2, by + 118 + i * s * 1.1));
      });
      c.fillStyle = pink; c.font = pix(39); c.fillText(o.pair[4] || 'VS', 540, by + bh / 2 + 14);
      y0 = by + bh + 20;
    }
    c.fillStyle = honey; const room = y1 - y0;
    const vx = ink ? (IX + IW + 24 + R - 40) / 2 : 540, [vs, vl] = fit(c, o.value, disp, o.pair ? 64 : 120, 44, ink ? R - 40 - (IX + IW + 24) - 10 : R - X - 100, 0, room);
    const vh = Math.round(vs * 1.25), vy = y0 + (room - vh * vl.length) / 2 + vs * 0.95;
    vl.forEach((t, i) => c.fillText(t, vx, vy + i * vh));
    if (o.sub) { c.fillStyle = tin; c.font = body(39); lines(c, o.sub, R - X - 80).slice(0, 1).forEach(t => c.fillText(t, 540, bottom - 50)); }
    }

    // 바닥: 날짜·놀이터 이름·주소·한 줄 소개, 오른쪽 아래에 꿀단지 소장
    crop(c, CAPTAIN, 812, 900, 182, 398, night3, honey);
    c.textAlign = 'left'; const fw = 812 - X - 40;
    c.fillStyle = tin; c.font = body(39); c.fillText(o.date, X, 960);
    c.fillStyle = paper; c.font = disp(48); c.fillText(o.en ? 'Monglebee Playground' : '몽글비 놀이터', X, 1036);
    c.fillStyle = sky; let us = 33; c.font = pix(us); while (us > 24 && c.measureText(o.url).width > fw) c.font = pix(--us); c.fillText(o.url, X, 1104);   // 주소는 도트 글꼴로: 본문 글꼴(고운돋움)의 붙임표(-)는 가늘고 낮아서 그림에서 빈칸처럼 보인다
    c.fillStyle = honey; c.font = body(39);
    lines(c, o.en ? 'Even the useless things, made properly.' : '쓸모없는 것까지 제대로 만듭니다.', fw).slice(0, 2).forEach((t, i) => c.fillText(t, X, 1180 + i * 52));
    c.restore();
  }

  // 바로 그리고, 이 카드 글자의 조각(사용자가 적은 글 포함)을 받은 뒤 한 번 더 그린다. 저장 전에는 이 약속을 기다린다.
  function draw(canvas, o) {
    if (window.mgShare) mgShare.note(canvas, o, o.redraw || (() => draw(canvas, o)));   // 공유 줄(toy-share.js)이 지금 카드를 알도록. o.redraw: 저장 직전에 값을 새로 받아 그릴 쪽(시계·도장)만
    paint(canvas, o);
    return fontsFor(Object.values(o).filter(v => typeof v !== 'function').flat().join('')).then(() => paint(canvas, o));
  }
  window.mgCard = { draw, ready };
})();
