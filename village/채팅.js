// 몽글비 마을 채팅 칸. 서버 주소가 비어 있으면 아무것도 나오지 않는다. 켜고 끄기는 이 값 하나로 한다.
// 서버가 쉬거나 끊겨도 마을은 그대로 움직이고 이 칸만 「쉬는 중」으로 바뀐다. 글은 늘 글자로만 넣는다(textContent).
(() => {
  'use strict';
  const 주소 = '';
  if (!주소) return;

  const en = (new URLSearchParams(location.search).get('lang') || navigator.language || 'ko').slice(0, 2) !== 'ko';
  const T = en ? {
    title: 'Visitor chat', fold: 'Close', count: (n, m) => `${n} of ${m} talking`, me: (s) => `You are ${s}`, mine: 'You',
    safe: 'Don’t share your name, phone number or school', say: 'Say something', send: 'Send', report: 'Report', reported: 'You reported this message, so it’s hidden',
    reportOf: (s) => `Report the message from ${s}`, quiet: (m) => `No messages yet. Messages show for ${m} minutes`,
    full: (m) => `${m} people are talking now. You can join when a spot opens`, open: 'A spot is open', idle: 'Your spot went to someone else because you were quiet for a while', enter: 'Join', ip: 'Several people on your network are already talking', wait: 'No spot yet. Try again in a little while',
    link: 'Connecting', rest: 'The chat is taking a break', restSub: 'You can keep looking around the village', again: 'Reconnect', out: 'A moderator removed you, so you can’t join for a while',
    no: { word: 'That can’t be sent. Try other words', contact: 'That looks like contact details, so it wasn’t sent', meet: 'Asking someone’s age or where they live, asking to meet, asking for photos and sexual talk can’t be sent', long: 'That’s too long', fast: 'Please slow down a little', same: 'You just sent that' },
  } : {
    title: '방문자 채팅', fold: '접기', count: (n, m) => `말하는 사람 ${n}/${m}`, me: (s) => `내 이름은 ${s}`, mine: '나',
    safe: '이름·전화번호·학교는 쓰지 마세요', say: '한마디 남기기', send: '보내기', report: '신고', reported: '신고한 글이라 가렸어요',
    reportOf: (s) => `${s} 글 신고`, quiet: (m) => `아직 올라온 글이 없어요. 글은 ${m}분 동안 보여요`,
    full: (m) => `지금 ${m}명이 이야기하고 있어요. 자리가 나면 들어올 수 있어요`, open: '자리가 났어요', idle: '한동안 말이 없어서 자리를 넘겼어요', enter: '들어가기', ip: '같은 인터넷을 쓰는 여러 명이 벌써 이야기하고 있어요', wait: '아직 자리가 없어요. 조금 뒤에 다시 눌러 주세요',
    link: '잇는 중이에요', rest: '지금은 쉬는 중이에요', restSub: '마을은 그대로 둘러볼 수 있어요', again: '다시 잇기', out: '운영자가 내보내서 한동안 들어올 수 없어요',
    no: { word: '이 말은 보낼 수 없어요. 다르게 써 주세요', contact: '연락처나 주소처럼 보여서 보내지 않았어요', meet: '나이나 사는 곳을 묻거나 만나자는 말, 사진이나 성적인 말은 보낼 수 없어요', long: '글이 너무 길어요', fast: '조금 천천히 보내 주세요', same: '방금 보낸 글과 같아요' },
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', f); return b; };

  // ───────── 칸 ─────────
  const root = el('aside'), panel = el('section'), log = el('div', 'log'), note = el('p', 'note'), form = el('form'), input = el('input'), wait = el('div', 'wait'), waitText = el('p'), rest = el('div', 'rest'), foot = el('footer');
  const title = el('h2', '', T.title), count = el('p', 'count'), me = el('p', 'me'), quiet = el('p', 'quiet'), restText = el('p'), restSub = el('p', 'sub', T.restSub);
  root.id = 'chat'; root.lang = en ? 'en' : 'ko'; panel.id = 'chat-panel'; title.id = 'chat-h'; title.tabIndex = -1; panel.hidden = true; panel.setAttribute('aria-labelledby', 'chat-h');
  const openBtn = btn('open', T.title, () => show(true)), again = btn('', T.again, () => { tries = 0; link(); });
  openBtn.setAttribute('aria-expanded', 'false'); openBtn.setAttribute('aria-controls', 'chat-panel');
  log.setAttribute('role', 'log'); log.setAttribute('aria-label', T.title); log.tabIndex = 0; note.setAttribute('role', 'status'); restText.setAttribute('role', 'status');
  const safe = el('p', 'safe', T.safe); safe.id = 'chat-safe';
  input.type = 'text'; input.placeholder = T.say; input.autocomplete = 'off'; input.enterKeyHint = 'send'; input.setAttribute('aria-label', T.say); input.setAttribute('aria-describedby', 'chat-safe');
  const send = el('button', 'main', T.send); send.type = 'submit';
  const head = el('header'); head.append(title, count, btn('', T.fold, () => show(false)));
  const row = el('div', 'row'); row.append(input, send); form.append(me, row);
  const enter = btn('', T.enter, () => { note.textContent = ''; tell({ t: 'join' }); }); waitText.setAttribute('role', 'status'); wait.append(waitText, enter); rest.append(restText, restSub, again);
  foot.append(note, form, wait, safe); panel.append(head, log, foot, rest); root.append(openBtn, panel);

  // ───────── 상태 ─────────
  const mine = new Set(), hid = new Set(); // 이번에 받은 내 표식들, 내가 신고한 글: 다시 이어져도 그대로 보이게
  let ws = null, sentAt = 0, keep = 50, seat = false, seats = { n: 0, max: 10 }, why = '', stop = '', tries = 0, sent = '', heard = true, timer, fold, beat, late;
  const tell = (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const atEnd = () => log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  function view(on, text) { // on: 이어짐. 아니면 text 만 보임
    const end = atEnd(); // 안내 줄이 생기거나 칸이 다시 나와도 맨 아래 글이 보이게
    for (const e of [log, foot, count]) e.hidden = !on;
    form.hidden = !seat; wait.hidden = seat; rest.hidden = on;
    if (!on) { log.replaceChildren(); note.textContent = ''; restText.textContent = text; restSub.hidden = text === T.link; return; }
    count.textContent = T.count(seats.n, seats.max);
    const free = why !== 'ip' && seats.n < seats.max, say = why === 'ip' ? T.ip : free ? T.open : `${why === 'idle' ? T.idle + '. ' : ''}${T.full(seats.max)}`;
    if (waitText.textContent !== say) waitText.textContent = say; // 바뀔 때만 넣어야 화면 읽기가 되풀이하지 않음
    enter.classList.toggle('main', free);
    quiet.hidden = log.childElementCount > 1; if (end) log.scrollTop = log.scrollHeight;
  }
  function add(m) {
    const name = en ? m.name.en : m.name.ko, own = mine.has(m.uid), d = el('div', own ? 'msg mine' : 'msg'), end = atEnd();
    d.dataset.id = m.id; const who = el('p', 'who', own ? T.mine : name);
    if (!own) { const r = btn('report', T.report, () => tell({ t: 'report', id: m.id })); r.setAttribute('aria-label', T.reportOf(name)); who.append(r); }
    d.append(...(hid.has(m.id) ? [el('p', 'who', T.reported)] : [who, el('p', 'body', m.body)])); log.append(d);
    while (log.childElementCount > keep + 1) log.children[1].remove();
    if (end || own) log.scrollTop = log.scrollHeight;
  }
  const unsend = () => { if (sent && !input.value) input.value = sent; sent = ''; }; // 못 간 글은 고쳐 쓰게 돌려줌
  const find = (id) => log.querySelector(`[data-id="${Number(id)}"]`);
  const ON = {
    hello(m) {
      clearTimeout(late); mine.add(m.uid); ({ seat, keep, why } = m); input.maxLength = m.maxLen; me.textContent = T.me(en ? m.name.en : m.name.ko);
      quiet.textContent = T.quiet(m.keepMin); log.replaceChildren(quiet); m.log.forEach(add);
    },
    seats(m) { seats = m; if (!seat && m.n < m.max) note.textContent = ''; },
    role(m) { const held = panel.contains(document.activeElement); seat = m.seat; why = m.why || ''; note.textContent = ''; view(true); if (held) (seat ? input : title).focus(); },
    msg({ m }) { add(m); if (mine.has(m.uid)) { sent = ''; note.textContent = ''; } },
    del(m) { for (const id of m.ids) find(id)?.remove(); },
    reported(m) { hid.add(m.id); const d = find(m.id), held = d?.contains(document.activeElement); d?.replaceChildren(el('p', 'who', T.reported)); if (held) log.focus(); },
    no(m) { if (!seat) { why = m.why; note.textContent = m.why === 'full' ? T.wait : ''; return; } unsend(); note.textContent = T.no[m.why] || ''; input.focus(); },
  };

  // ───────── 잇기: 펼칠 때만 잇고, 끊기면 2·4·8·16·32·64초로 늦춰 여섯 번만 다시 해 본다.
// 운영자가 닫았거나(closed) 내보냈으면(out) 다시 두드리지 않고, 누르거나 다시 펼칠 때만 한 번 해 본다 ─────────
  function link() {
    clearTimeout(timer); clearTimeout(late); again.hidden = true; stop = '';
    if (!tries) view(false, T.link);
    let w; try { w = ws = new WebSocket(주소); } catch { return down(); }
    const off = () => { if (w === ws) down(); };
    late = setTimeout(off, 10_000);
    w.onclose = off;
    w.onmessage = (e) => { if (w !== ws) return; heard = true; if (e.data === 'pong') { tries = 0; return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'closed' || m.t === 'out') { stop = m.t; return off(); } if (Object.hasOwn(ON, m.t)) { ON[m.t](m); view(true); } };
    heard = true; clearInterval(beat);
    beat = setInterval(() => { if (w !== ws || !heard) return off(); heard = false; if (w.readyState === 1) w.send('ping'); }, 45_000);
  }
  function drop() { const w = ws; ws = null; clearInterval(beat); clearTimeout(timer); clearTimeout(late); w?.close(); }
  function down() {
    const held = panel.contains(document.activeElement) && document.activeElement !== title;
    drop(); unsend(); view(false, stop === 'out' ? T.out : T.rest); if (panel.hidden) return;
    if (stop) again.hidden = stop === 'out'; else if (tries < 6) timer = setTimeout(link, 2000 * 2 ** tries++ * (0.8 + Math.random() * 0.4)); else again.hidden = false;
    if (held) title.focus();
  }
  function show(on) {
    panel.hidden = !on; openBtn.hidden = on; document.body.classList.toggle('chat-open', on); dispatchEvent(new Event('resize')); // 낮은 화면에서 아래 판이 칸 옆으로 비키고, 마을이 판 자리를 다시 잼
    openBtn.setAttribute('aria-expanded', String(on)); clearTimeout(fold);
    if (on) { title.focus(); log.scrollTop = log.scrollHeight; if (!ws) { tries = 0; link(); } } else { openBtn.focus(); clearTimeout(timer); fold = setTimeout(drop, 60_000); } // 접고 1분이 지나면 자리를 비움
  }
  input.addEventListener('input', () => { note.textContent = ''; }); // 새로 쓰기 시작하면 지난 안내를 지움
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!input.value.trim()) return; if (Date.now() - sentAt < 1000) { note.textContent = T.no.fast; return; } sentAt = Date.now(); sent = input.value; input.value = ''; tell({ t: 'say', text: sent }); }); // 엔터를 누르고 있어도 1초에 하나만 보냄
  root.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' && !panel.hidden && !e.isComposing) show(false); }); // 글 쓰는 화살표가 지도를 움직이지 않게

  const css = el('link'); css.rel = 'stylesheet'; css.href = './채팅.css'; css.onload = () => document.body.append(root); document.head.append(css);
})();
