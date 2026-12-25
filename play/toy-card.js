// 놀이터 장난감이 같이 쓰는 「기록 카드」 그리기. 카톡이 가운데 정사각형만 보여 주므로 1080x1080 이다.
// 색·글꼴은 assets/site.css 의 :root 변수를 그대로 읽는다. 바탕·글자·꿀색 하나, 글꼴은 프리텐다드.
// 장난감 쪽은 mgCard.draw(canvas, {...}) 만 부른다. 주소 글자는 쪽이 넘긴다(영어판 주소는 build.py 가 바꾼다).
(() => {
  const S = 1080, X = 80, R = 1000, TOP = 224, BOTTOM = 920;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
  const font = (s, w = 800) => `${w} ${s}px ${css('font-head')}`, body = s => font(s, 500), HEAD = [['head', '800 64px']];
  const pageText = () => [...document.scripts].map(s => s.src ? '' : s.textContent).join('') + '몽글비 놀이터 Monglebee Playground 0123456789년월일';   // 쪽 안 스크립트의 칭찬·단어 목록과 카드 글 전부
  document.addEventListener('DOMContentLoaded', () => mgImage.fonts({}, pageText(), () => {}, HEAD));   // 글꼴 조각을 미리 받아 둔다
  const imgs = {}, toy = (location.pathname.match(/play\/([^/]+)/) || [])[1];
  const ready = new Promise(ok => { const i = new Image(); i.onload = () => { imgs.icon = i; ok(); }; i.onerror = ok; i.src = `/img/px/play-${toy}.svg`; });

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

  // o: { en, title, kicker, value, sub?, url, date, corner?(날짜 아래 작은 글) }
  // o.inner(c, g, o): 꿀색 이름 띠와 바닥 줄 사이를 장난감이 자기 모양으로 그릴 때 넘기는 함수. false 를 돌려주면 기본 칸으로 그린다.
  //   g = { X, R, top, bottom, fit, lines, disp 굵은 글꼴, body 보통 글꼴, col(색 이름), box(색 이름) 먹선 두른 칸, mid(글, 크기, 최소, 너비, 가운데 y, 높이) 칸 가운데 큰 글, imgs }
  // o.full(c, g, o): 카드를 통째로 그릴 때(글씨자랑, 영수증).
  function paint(canvas, o) {
    canvas.width = canvas.height = S;
    const c = canvas.getContext('2d'), rect = (n, ...r) => { c.fillStyle = css(n); c.fillRect(...r); }, foot = `${o.en ? 'Monglebee Playground' : '몽글비 놀이터'}`;
    rect('bg', 0, 0, S, S); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (o.full) return o.full(c, { S, fit, lines, font, col: css, foot }, o);
    const box = (n = 'surface') => { rect('ink', X, TOP, R - X, BOTTOM - TOP); rect(n, X + 6, TOP + 6, R - X - 12, BOTTOM - TOP - 12); };
    const mid = (t, big, min, max, y, room, x = 540) => { const [s, l] = fit(c, t, font, big, min, max, 0, room); l.forEach((r, i) => c.fillText(r, x, y + (i - (l.length - 1) / 2) * s * 1.22 + s * .36)); };

    rect('accent', 0, 0, S, 170); rect('ink', 0, 170, S, 6); c.fillStyle = css('ink');
    const [ts, tl] = fit(c, o.title, font, 80, 40, R - X, 0, 150); tl.forEach((t, i) => c.fillText(t, X, 85 + (i - (tl.length - 1) / 2) * ts * 1.15 + ts * .36));

    if (!o.inner || o.inner(c, { X, R, top: TOP, bottom: BOTTOM, fit, lines, disp: font, body, col: css, box, mid, imgs }, o) === false) {
      box(); c.textAlign = 'center'; c.fillStyle = css('ink-soft'); c.font = body(42); c.fillText(o.kicker, 540, TOP + 90);
      if (o.sub) c.fillText(o.sub, 540, BOTTOM - 50);
      c.fillStyle = css('ink'); mid(o.value, 140, 48, R - X - 100, (TOP + BOTTOM) / 2, 440);
    }

    c.textAlign = 'left'; c.fillStyle = css('ink'); c.font = font(40); c.fillText(foot, X, 990);
    c.fillStyle = css('ink-soft'); fit(c, o.url, body, 34, 24, 520, 1); c.fillText(o.url, X, 1038);
    c.textAlign = 'right'; c.font = body(34); c.fillText(o.date, R, 990); if (o.corner) { fit(c, o.corner, body, 34, 24, 480, 1); c.fillText(o.corner, R, 1038); }
  }

  // 바로 그리고, 이 카드 글자의 조각(사용자가 적은 글 포함)이 오면 다시 그린다(/mg-image.js). 저장 전에는 이 약속을 기다린다.
  function draw(canvas, o) {
    if (window.mgShare) mgShare.note(canvas, o, o.redraw || (() => draw(canvas, o)));   // 공유 줄(toy-share.js)이 지금 카드를 알도록. o.redraw: 저장 직전에 값을 새로 받아 그릴 쪽(시계·도장)만
    return mgImage.fonts(canvas, pageText() + Object.values(o).filter(v => typeof v !== 'function').flat().join(''), () => paint(canvas, o), HEAD);
  }
  window.mgCard = { draw, ready };
})();
