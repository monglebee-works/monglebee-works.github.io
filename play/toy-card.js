// 놀이터 장난감과 테스트가 같이 쓰는 「기록 카드」 그리기. 카톡이 가운데 정사각형만 보여 주므로 1080x1080 이다.
// 색·글꼴은 assets/site.css 의 :root 변수를 그대로 읽는다. 바탕·글자·꿀색 하나, 글꼴은 프리텐다드.
// 장난감 쪽은 mgCard.draw(canvas, {...}) 만 부른다. 주소 글자는 쪽이 넘긴다(영어판 주소는 build.py 가 바꾼다).
(() => {
  const S = 1080, X = 80, R = 1000, TOP = 224, BOTTOM = 920;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
  const font = (s, w = 800) => `${w} ${s}px ${css('font-head')}`, body = s => font(s, 500);
  const pageText = () => [...document.scripts].map(s => s.src ? '' : s.textContent).join('') + '몽글비 놀이터 제작소 Monglebee Playground Works 0123456789년월일';   // 쪽 안 스크립트의 칭찬·단어 목록과 카드 글 전부
  document.addEventListener('DOMContentLoaded', () => mgImage.fonts({}, pageText(), () => {}));   // 글꼴 조각을 미리 받아 둔다
  const imgs = {}, toy = (location.pathname.match(/play\/([^/]+)/) || [])[1];
  const ready = new Promise(ok => { if (!toy) return ok(); const i = new Image(); i.onload = () => { imgs.icon = i; ok(); }; i.onerror = ok; i.src = `/img/px/play-${toy}.svg`; });

  // 글을 너비에 맞춰 줄로 나눈다. 띄어쓰기로 먼저 끊고, 한 낱말이 너무 길면 글자로 끊는다.
  function lines(c, t, max) {
    const out = []; let row = '';
    const add = (s, sep) => { const next = row ? row + sep + s : s; if (c.measureText(next).width > max && row) { out.push(row); row = s; } else row = next; };
    for (const w of String(t).split(' ')) { if (c.measureText(w).width > max) [...w].forEach((ch, k) => add(ch, k ? '' : ' ')); else add(w, ' '); }
    if (row) out.push(row);
    return out;
  }
  // 가장 큰 글씨부터 줄여 가며 max 줄 안에 들어가는 크기를 찾는다 (최소 min).
  // room 을 주면 줄 수 대신 높이(줄 간격 1.25배)로 잰다. 낱말이 중간에서 끊기는 크기는 건너뛴다(암호처럼 아주 긴 덩어리는 빼고).
  function fit(c, t, font, big, min, max, maxLines, room) {
    for (let s = big; s >= min; s -= 4) { c.font = font(s); if (s > min && String(t).split(' ').some(w => w.length < 20 && c.measureText(w).width > max)) continue; const l = lines(c, t, max); if (room ? l.length * s * 1.25 <= room : l.length <= maxLines) return [s, l]; }
    c.font = font(min); return [min, lines(c, t, max)];
  }

  // o: { en, title, kicker, value, text?(큰 글 아래 풀이), pair?(아래 두 칸), sub?, url, date, corner?(날짜 아래 작은 글) }
  // o.inner(c, g, o): 꿀색 이름 띠와 바닥 줄 사이를 장난감이 자기 모양으로 그릴 때 넘기는 함수. false 를 돌려주면 기본 칸으로 그린다.
  //   g = { X, R, top, bottom, fit, lines, disp 굵은 글꼴, body 보통 글꼴, col(색 이름), box(색 이름) 먹선 두른 칸, mid(글, 크기, 최소, 너비, 가운데 y, 높이, 가운데 x, 글꼴) 칸 가운데 큰 글,
  //         left(글, 크기, 최소, 너비, 왼쪽 x, 위 y, 높이, 글꼴) 왼쪽부터 쓰는 글(넘치면 …, 끝난 y 를 돌려준다), pair([이름, 글, 이름, 글, 가운데 글?], y, 높이, 꿀색 칸 번호?) 나란한 두 칸, imgs }
  // o.full(c, g, o): 카드를 통째로 그릴 때(글씨자랑, 영수증).
  function paint(canvas, o) {
    canvas.width = canvas.height = S;
    const c = canvas.getContext('2d'), rect = (n, ...r) => { c.fillStyle = css(n); c.fillRect(...r); }, foot = toy ? (o.en ? 'Monglebee Playground' : '몽글비 놀이터') : o.en ? 'Monglebee Works' : '몽글비제작소';
    rect('bg', 0, 0, S, S); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (o.full) return o.full(c, { S, fit, lines, font, col: css, foot }, o);
    const box = (n = 'surface') => { rect('ink', X, TOP, R - X, BOTTOM - TOP); rect(n, X + 6, TOP + 6, R - X - 12, BOTTOM - TOP - 12); };
    const mid = (t, big, min, max, y, room, x = 540, f = font) => { let [s, l] = fit(c, t, f, big, min, max, 0, room); if (f !== font) for (let m = max - 20, k; m > max / 2 && (k = lines(c, t, m)).length === l.length; m -= 20) l = k;   // 풀이 글은 마지막 줄에 한 낱말만 남지 않게 줄 길이를 고르게
      l.forEach((r, i) => c.fillText(r, x, y + (i - (l.length - 1) / 2) * s * 1.22 + s * .36)); };
    const left = (t, big, min, max, x, y, room, f = font) => {
      let [s, l] = fit(c, t, f, big, min, max, 0, room); const n = Math.floor(room / (s * 1.25));
      if (l.length > n) { l = l.slice(0, n); l[n - 1] = [...l[n - 1]].slice(0, -1).join('') + '…'; }
      l.forEach((r, i) => c.fillText(r, x, y + s + i * s * 1.25)); return y + l.length * s * 1.25;
    };
    const pair = (p, y, h, win) => {
      const gap = p[4] ? 72 : 20, w = (R - X - 60 - gap) / 2;
      [0, 1].forEach(i => {
        const x = X + 30 + i * (w + gap); rect(win === i ? 'accent' : 'surface-2', x, y, w, h); c.textAlign = 'center';
        c.fillStyle = css(win === i ? 'ink' : 'ink-soft'); mid(p[i * 2], 38, 28, w - 40, y + 40, 50, x + w / 2, body);
        c.fillStyle = css('ink'); mid(p[i * 2 + 1], 56, 32, w - 40, y + 66 + (h - 80) / 2, h - 76, x + w / 2);
      });
      if (p[4]) mid(p[4], 48, 48, gap, y + h / 2, 60);
    };

    rect('accent', 0, 0, S, 170); rect('ink', 0, 170, S, 6); c.fillStyle = css('ink');
    const [ts, tl] = fit(c, o.title, font, 80, 40, R - X, 0, 150); tl.forEach((t, i) => c.fillText(t, X, 85 + (i - (tl.length - 1) / 2) * ts * 1.15 + ts * .36));

    if (!o.inner || o.inner(c, { X, R, top: TOP, bottom: BOTTOM, fit, lines, disp: font, body, col: css, box, mid, left, pair, imgs }, o) === false) {
      const w = R - X - 80; let end = BOTTOM - (o.sub ? 128 : 40);
      box(); c.textAlign = 'center'; c.fillStyle = css('ink-soft'); mid(o.kicker, 42, 28, w, TOP + 75, 56, 540, body);
      if (o.sub) mid(o.sub, 42, 28, w, BOTTOM - 65, 56, 540, body);
      if (o.pair) { pair(o.pair, end - 170, 170); end -= 200; }
      c.fillStyle = css('ink'); if (o.text) mid(o.text, 44, 32, w, (end -= 180) + 90, 170, 540, body);
      mid(o.value, 140, 48, w - 20, (TOP + 128 + end) / 2, end - TOP - 128);
    }

    c.textAlign = 'left'; c.fillStyle = css('ink'); c.font = font(40); c.fillText(foot, X, 990);
    c.fillStyle = css('ink-soft'); fit(c, o.url, body, 34, 24, o.corner ? 520 : R - X, 1); c.fillText(o.url, X, 1038);
    c.textAlign = 'right'; c.font = body(34); c.fillText(o.date, R, 990); if (o.corner) { fit(c, o.corner, body, 34, 24, 480, 1); c.fillText(o.corner, R, 1038); }
  }

  // 바로 그리고, 이 카드 글자의 조각(사용자가 적은 글 포함)이 오면 다시 그린다(/mg-image.js). 저장 전에는 이 약속을 기다린다.
  function draw(canvas, o) {
    if (window.mgShare) mgShare.note(canvas, o, o.redraw || (() => draw(canvas, o)));   // 공유 줄(toy-share.js)이 지금 카드를 알도록. o.redraw: 저장 직전에 값을 새로 받아 그릴 쪽(시계·도장)만
    return mgImage.fonts(canvas, pageText() + JSON.stringify(o), () => paint(canvas, o));
  }
  window.mgCard = { draw, ready };
})();
