// 몽글비 마을 채팅 칸. 서버 주소가 비어 있으면 아무것도 나오지 않는다. 켜고 끄기는 이 값 하나로 한다.
// 서버가 쉬거나 끊겨도 마을은 그대로 움직이고 이 칸만 「쉬는 중」으로 바뀐다. 글은 늘 글자로만 넣는다(textContent).
(() => {
  'use strict';
  const 주소 = 'wss://village-chat.monglebeekorea.workers.dev/chat';
  if (!주소) return;

  const en = (new URLSearchParams(location.search).get('lang') || navigator.language || 'ko').slice(0, 2) !== 'ko';
  const T = en ? {
    title: 'Visitor chat', fold: 'Close', count: (n, m) => `${n} of ${m} here`, me: (s) => `You are ${s}`, mine: 'You',
    safe: 'Don’t share your name, phone number or school', priv: 'Privacy notice', say: 'Say something', send: 'Send', report: 'Report', reported: 'Reported. The message is now hidden for everyone',
    reportOf: (s) => `Report the message from ${s}`, quiet: (m) => `No messages yet. Messages show for ${m} minutes`,
    full: 'The chat is full. You’ll get in when a spot opens', idle: 'Your spot went to someone else because you were quiet for a while', ip: 'Too many windows on your network are already in the chat',
    night: (h) => `The chat rests at night. It opens at ${h} in the morning`,
    link: 'Connecting', rest: 'The chat is taking a break', restSub: 'You can keep looking around the village', again: 'Reconnect', out: 'A moderator removed you, so you can’t join for a while',
    help: ['If you are having a hard time, you can call ', ' in Korea at any hour. Other people cannot see this message.'], shut: 'Close',
    no: { word: 'That can’t be sent. Try other words', link: 'Links and numbers can’t be used here', contact: 'That looks like an address or another app, so it wasn’t sent', meet: 'Asking someone’s age or where they live, asking to meet, asking for photos and sexual talk can’t be sent', long: 'That’s too long', fast: 'Please slow down a little', same: 'You just sent that' },
  } : {
    title: '방문자 채팅', fold: '접기', count: (n, m) => `지금 ${n}/${m}명`, me: (s) => `내 이름은 ${s}`, mine: '나',
    safe: '이름·전화번호·학교는 쓰지 마세요', priv: '개인정보 안내', say: '한마디 남기기', send: '보내기', report: '신고', reported: '신고한 글을 모두에게서 가렸어요',
    reportOf: (s) => `${s} 글 신고`, quiet: (m) => `아직 올라온 글이 없어요. 글은 ${m}분 동안 보여요`,
    full: '가득 찼어요. 자리가 나면 들어가요', idle: '한동안 말이 없어서 자리를 넘겼어요', ip: '같은 인터넷에서 열린 창이 많아 더 들어올 수 없어요',
    night: (h) => `밤에는 쉬어요. 아침 ${h}시에 열려요`,
    link: '잇는 중이에요', rest: '지금은 쉬는 중이에요', restSub: '마을은 그대로 둘러볼 수 있어요', again: '다시 잇기', out: '운영자가 내보내서 한동안 들어올 수 없어요',
    help: ['많이 힘들면 자살예방상담전화 ', '에 전화해 주세요. 24시간 받아요. 이 글은 다른 사람에게 보이지 않아요.'], shut: '닫기',
    no: { word: '이 말은 보낼 수 없어요. 다르게 써 주세요', link: '링크나 번호는 쓸 수 없어요', contact: '주소나 다른 앱 이야기처럼 보여서 보내지 않았어요', meet: '나이나 사는 곳을 묻거나 만나자는 말, 사진이나 성적인 말은 보낼 수 없어요', long: '글이 너무 길어요', fast: '조금 천천히 보내 주세요', same: '방금 보낸 글과 같아요' },
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', f); return b; };

  // ───────── 칸 ─────────
  const root = el('aside'), panel = el('section'), log = el('div', 'log'), note = el('p', 'note'), help = el('div', 'help'), form = el('form'), input = el('input'), rest = el('div', 'rest'), foot = el('footer');
  const title = el('h2', '', T.title), count = el('p', 'count'), me = el('p', 'me'), quiet = el('p', 'quiet'), restText = el('p'), restSub = el('p', 'sub', T.restSub);
  root.id = 'chat'; root.lang = en ? 'en' : 'ko'; panel.id = 'chat-panel'; title.id = 'chat-h'; title.tabIndex = -1; panel.hidden = true; panel.setAttribute('aria-labelledby', 'chat-h');
  const openBtn = btn('open', T.title, () => show(true)), again = btn('', T.again, () => { tries = 0; link(); }); again.hidden = true;
  openBtn.setAttribute('aria-expanded', 'false'); openBtn.setAttribute('aria-controls', 'chat-panel');
  log.setAttribute('role', 'log'); log.setAttribute('aria-label', T.title); log.tabIndex = 0; note.setAttribute('role', 'status'); help.setAttribute('role', 'alert'); restText.setAttribute('role', 'status');
  const safe = el('p', 'safe', T.safe); safe.id = 'chat-safe';
  const priv = el('a', '', T.priv); priv.href = en ? '/en/village/privacy.html' : '/village/privacy.html'; priv.target = '_blank'; priv.rel = 'noopener'; safe.append(' ', priv);
  input.type = 'text'; input.placeholder = T.say; input.autocomplete = 'off'; input.enterKeyHint = 'send'; input.maxLength = 40; /* 서버가 양수 정수 maxLen을 주기 전 기본값(서버 MAX_LEN과 같음) */ input.setAttribute('aria-label', T.say); input.setAttribute('aria-describedby', 'chat-safe');
  const send = el('button', 'main', T.send); send.type = 'submit';
  const head = el('header'); head.append(title, count, btn('', T.fold, () => show(false)));
  const row = el('div', 'row'); row.append(input, send); form.append(me, row);
  rest.append(restText, restSub, again);
  foot.append(note, form, safe); panel.append(head, log, help, foot, rest); root.append(openBtn, panel);

  // ───────── 상태 ─────────
  const mine = new Set(); // 이번에 받은 내 표식들: 다시 이어져도 내 글로 보이게
  // stop: 서버가 알려 준 못 들어가는 까닭(closed 닫힘·night 밤·out 내보냄·full 가득 참·ip 같은 인터넷·idle 자리 넘김)
  let ws = null, sentAt = 0, keep = 50, seats = { n: 0, max: 10 }, stop = '', nightTo = 7, tries = 0, sent = '', heard = true, timer, fold, beat, late;
  const tell = (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const atEnd = () => log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  function view(on, text) { // on: 이어짐. 아니면 text 만 보임
    const end = atEnd(); // 안내 줄이 생기거나 칸이 다시 나와도 맨 아래 글이 보이게
    for (const e of [log, foot, count]) e.hidden = !on;
    rest.hidden = on;
    if (!on) { log.replaceChildren(); note.textContent = ''; if (restText.textContent !== text) restText.textContent = text; restSub.hidden = text === T.link; return; } // 바뀔 때만 넣어야 화면 읽기가 되풀이하지 않음
    count.textContent = T.count(seats.n, seats.max);
    quiet.hidden = log.childElementCount > 1; if (end) log.scrollTop = log.scrollHeight;
  }
  function add(m) {
    const name = en ? m.name.en : m.name.ko, own = mine.has(m.uid), d = el('div', own ? 'msg mine' : 'msg'), end = atEnd();
    d.dataset.id = m.id; const who = el('p', 'who', own ? T.mine : name);
    if (!own) { const r = btn('report', T.report, () => tell({ t: 'report', id: m.id })); r.setAttribute('aria-label', T.reportOf(name)); who.append(r); }
    d.append(who, el('p', 'body', m.body)); log.append(d);
    while (log.childElementCount > keep + 1) log.children[1].remove();
    if (end || own) log.scrollTop = log.scrollHeight;
  }
  const unsend = () => { if (sent && !input.value) input.value = sent; sent = ''; }; // 못 간 글은 고쳐 쓰게 돌려줌
  // 힘들다는 글을 쓴 사람에게만 보이는 안내. 저절로 사라지지 않고 「닫기」를 눌러야 닫힌다
  function care() { const p = el('p', '', T.help[0]), a = el('a', '', '109'), shut = btn('', T.shut, () => { help.replaceChildren(); input.focus(); }); a.href = 'tel:109'; p.append(a, T.help[1]); help.replaceChildren(p, shut); (input.offsetParent ? input : shut).focus(); } // 낮은 화면에서는 안내가 글 칸 자리를 씀
  const find = (id) => log.querySelector(`[data-id="${Number(id)}"]`);
  const ON = {
    hello(m) {
      clearTimeout(late); tries = 0; mine.add(m.uid); if (Number.isInteger(m.keep) && m.keep > 0) keep = m.keep; if (Number.isInteger(m.maxLen) && m.maxLen > 0) input.maxLength = m.maxLen; me.textContent = T.me(en ? m.name.en : m.name.ko);
      quiet.textContent = T.quiet(m.keepMin); log.replaceChildren(quiet); m.log.forEach(add);
    },
    seats(m) { seats = m; },
    msg({ m }) { add(m); if (mine.has(m.uid)) { sent = ''; note.textContent = ''; } },
    del(m) { for (const id of m.ids) { const d = find(id); if (d?.contains(document.activeElement)) log.focus(); d?.remove(); } }, // 신고된 글은 모두에게서 바로 사라짐
    reported() { note.textContent = T.reported; },
    no(m) { if (m.why === 'help') { sent = note.textContent = ''; return care(); } unsend(); note.textContent = T.no[m.why] || ''; input.focus(); },
  };

  // ───────── 잇기: 펼칠 때만 잇고, 끊기면 2·4·8·16·32·64초로 늦춰 여섯 번만 다시 해 본다.
// 서버가 까닭을 알려 주면(stop) 다시 두드리지 않고, 누르거나 다시 펼칠 때만 한 번 해 본다.
// 가득 찼을 때(full)만 5초마다 조용히 다시 물어보고, 밤(night)·내보냄(out)에는 「다시 잇기」도 숨긴다 ─────────
  const STOP = ['closed', 'out', 'night', 'full', 'ip', 'idle'];
  function link(quietly) { // quietly: 가득 차서 다시 물어보는 중이라 안내 글을 그대로 둠
    clearTimeout(timer); clearTimeout(late); again.hidden = true; stop = '';
    if (!tries && quietly !== true) view(false, T.link);
    let w; try { w = ws = new WebSocket(주소); } catch { return down(); }
    const off = () => { if (w === ws) down(); };
    late = setTimeout(off, 10_000);
    w.onclose = off;
    w.onmessage = (e) => { if (w !== ws) return; heard = true; if (e.data === 'pong') { tries = 0; return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (STOP.includes(m.t)) { stop = m.t; if (Number.isInteger(m.to) && m.to >= 0 && m.to < 24) nightTo = m.to; return off(); } if (Object.hasOwn(ON, m.t)) { ON[m.t](m); view(true); } };
    heard = true; clearInterval(beat);
    beat = setInterval(() => { if (w !== ws || !heard) return off(); heard = false; if (w.readyState === 1) w.send('ping'); }, 45_000);
  }
  function drop() { const w = ws; ws = null; clearInterval(beat); clearTimeout(timer); clearTimeout(late); w?.close(); }
  function down() {
    const held = panel.contains(document.activeElement) && document.activeElement !== title;
    drop(); unsend(); view(false, { out: T.out, night: T.night(nightTo), full: T.full, ip: T.ip, idle: T.idle }[stop] || T.rest); if (panel.hidden) return;
    if (stop === 'night') timer = setTimeout(() => link(true), (nightTo * 3_600_000 - (Date.now() + 32_400_000) % 86_400_000 + 86_400_000) % 86_400_000 + 5000 + Math.random() * 60_000); // 여는 시각(한국 시각)이 지나면 한 번 저절로 물어봄
    if (stop === 'full') timer = setTimeout(() => link(true), 5000); else if (stop) again.hidden = stop === 'out' || stop === 'night'; else if (tries < 6) timer = setTimeout(link, 2000 * 2 ** tries++ * (0.8 + Math.random() * 0.4)); else again.hidden = false;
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
