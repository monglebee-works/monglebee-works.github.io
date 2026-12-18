// 마을 소식함: 우체국 옆 우체통의 이름표를 누르면 열린다(이름표는 game.js 가 만든다).
// 「몽글비 소식」은 빌드 때 만든 소식.js 를 읽어 서버 없이 보이고, 「방명록」은 서버 주소가 있을 때만 나온다(비어 있으면 소식만).
// 방명록 글은 늘 글자로만 넣는다(textContent). 서버가 쉬거나 끊겨도 소식과 마을은 그대로다.
window.소식함 = (() => {
  'use strict';
  const 주소 = 'https://village-chat.monglebeekorea.workers.dev'; // 방명록 서버(채팅과 같은 서버의 https 주소, 끝에 / 없이). 채팅.js 의 주소와 함께 채운다
  const 모두 = '/notice/'; // 소식 모두 보기

  const en = (new URLSearchParams(location.search).get('lang') || navigator.language || 'ko').slice(0, 2) !== 'ko';
  const T = en ? {
    title: 'Village mailbox', close: 'Close', tabs: ['Monglebee news', 'Guestbook'], none: 'No news yet', all: 'See all news',
    say: 'Leave a note', send: 'Post', safe: 'Don’t share your name, phone number or school. Notes stay here for everyone to read', priv: 'Privacy notice',
    empty: 'No notes yet. Leave the first one', loading: 'Loading', fail: 'The guestbook didn’t load', again: 'Try again',
    sent: 'Your note is posted', mine: 'You', report: 'Report', reportOf: (s) => `Report the note from ${s}`, reported: 'Reported. The note is now hidden for everyone',
    night: (h) => `Notes can’t be posted at night. You can write again at ${h} in the morning`, closed: 'Notes can’t be posted right now', out: 'A moderator removed you, so you can’t join for a while', down: 'That didn’t go through. Try again in a moment',
    help: ['If you are having a hard time, you can call ', ' in Korea at any hour. Other people cannot see this message.'], shut: 'Close',
    no: { word: 'That can’t be posted. Try other words', link: 'Links and numbers can’t be used here', contact: 'That looks like an address or another app, so it wasn’t posted', meet: 'Asking someone’s age or where they live, asking to meet, asking for photos and sexual talk can’t be posted', long: 'That’s too long', fast: 'Please wait a little before the next one', same: 'You just posted that' },
  } : {
    title: '마을 소식함', close: '닫기', tabs: ['몽글비 소식', '방명록'], none: '아직 소식이 없어요', all: '소식 모두 보기',
    say: '방명록 남기기', send: '남기기', safe: '이름·전화번호·학교는 쓰지 마세요. 남긴 글은 모두에게 계속 보여요', priv: '개인정보 안내',
    empty: '아직 남긴 글이 없어요. 첫 글을 남겨 보세요', loading: '불러오는 중이에요', fail: '방명록을 못 불러왔어요', again: '다시 불러오기',
    sent: '글을 남겼어요', mine: '나', report: '신고', reportOf: (s) => `${s} 글 신고`, reported: '신고한 글을 모두에게서 가렸어요',
    night: (h) => `밤에는 글을 남길 수 없어요. 아침 ${h}시부터 쓸 수 있어요`, closed: '지금은 글을 남길 수 없어요', out: '운영자가 내보내서 한동안 들어올 수 없어요', down: '보내지 못했어요. 잠시 뒤에 다시 해 주세요',
    help: ['많이 힘들면 자살예방상담전화 ', '에 전화해 주세요. 24시간 받아요. 이 글은 다른 사람에게 보이지 않아요.'], shut: '닫기',
    no: { word: '이 말은 남길 수 없어요. 다르게 써 주세요', link: '링크나 번호는 쓸 수 없어요', contact: '주소나 다른 앱 이야기처럼 보여서 남기지 않았어요', meet: '나이나 사는 곳을 묻거나 만나자는 말, 사진이나 성적인 말은 남길 수 없어요', long: '글이 너무 길어요', fast: '조금 뒤에 다시 남겨 주세요', same: '방금 남긴 글과 같아요' },
  };
  const SHOW = 50; // 화면에 두는 방명록 글 수(서버 BOOK_SHOW 와 같게)
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', f); return b; };
  const call = async (path, body) => { const r = await fetch(주소 + path, { ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), cache: 'no-store', signal: AbortSignal.timeout?.(15_000) }); /* 연결이 멈춰도 15초 뒤 실패로 풀림 */ if (!r.ok) throw new Error(r.status); return r.json(); };

  let root = null, from = null, now = 0, busy = false;
  const tabs = [], panes = [], mine = new Set(); // mine: 이번에 내가 남긴 글(신고 단추를 달지 않음)
  const h = el('h2', '', T.title), list = el('div', 'log'), rest = el('div', 'rest'), restText = el('p'), note = el('p', 'note'), help = el('div', 'help'), form = el('form'), input = el('input'), send = el('button', 'main', T.send);
  const again = btn('', T.again, () => load());

  // ───────── 몽글비 소식 ─────────
  function news() {
    const p = el('div', 'pane'), box = el('div', 'log'), rows = window.VILLAGE_NEWS?.[en ? 'en' : 'ko'] || [];
    const link = (cls, href) => { const a = el('a', cls); a.href = /^(https:\/\/|\/(?!\/))/.test(href) ? href : '#'; a.target = '_blank'; a.rel = 'noopener'; return a; };
    for (const n of rows) { const a = link('news', n.href), t = el('time', '', n.date); t.dateTime = n.day; const meta = el('span', 'meta'); meta.append(t, ` · ${n.tag}`); a.append(meta, el('strong', '', n.title), el('span', 'text', n.text)); box.append(a); }
    if (!rows.length) box.append(el('p', 'quiet', T.none));
    const all = link('all', (en ? '/en' : '') + 모두); all.textContent = T.all; box.append(all);
    p.append(box); return p;
  }

  // ───────── 방명록 ─────────
  function book() {
    const p = el('div', 'pane'), foot = el('footer'), row = el('div', 'row'), safe = el('p', 'safe', T.safe);
    list.setAttribute('role', 'log'); list.setAttribute('aria-label', T.tabs[1]); list.tabIndex = 0; note.setAttribute('role', 'status'); help.setAttribute('role', 'alert'); restText.setAttribute('role', 'status'); safe.id = 'news-safe';
    const priv = el('a', '', T.priv); priv.href = en ? '/en/village/privacy.html' : '/village/privacy.html'; priv.target = '_blank'; priv.rel = 'noopener'; safe.append(' ', priv);
    input.type = 'text'; input.placeholder = T.say; input.autocomplete = 'off'; input.enterKeyHint = 'send'; input.maxLength = 40; input.setAttribute('aria-label', T.say); input.setAttribute('aria-describedby', 'news-safe'); send.type = 'submit';
    row.append(input, send); form.append(row); rest.append(restText, again); foot.append(note, form, safe); p.append(list, rest, help, foot);
    input.addEventListener('input', () => { note.textContent = ''; });
    form.addEventListener('submit', write);
    return p;
  }
  /** 목록 대신 보이는 안내(불러오는 중·못 불러옴·아직 없음). 빈 글자면 목록이 보인다 */
  function tell(text, retry) { rest.hidden = !text; list.hidden = !!text; again.hidden = !retry; if (restText.textContent !== text) restText.textContent = text; }
  /** 쓰기 막힘(밤·운영자 닫음·내보냄): 까닭을 적고 글 칸을 잠근다. 읽기는 그대로 */
  function lock(text) { input.disabled = send.disabled = !!text; note.textContent = text; }
  function item(m) {
    const name = en ? m.name.en : m.name.ko, own = mine.has(m.id), d = el('div', 'msg'), who = el('p', 'who', `${own ? T.mine : name} · ${new Date(m.at).toLocaleDateString(en ? 'en' : 'ko', { month: 'short', day: 'numeric' })}`);
    if (!own) { const r = btn('report', T.report, () => report(m.id, d)); r.setAttribute('aria-label', T.reportOf(name)); who.append(r); }
    d.append(who, el('p', 'body', m.body)); return d;
  }
  async function load() {
    const n = ++now; tell(T.loading);
    try { const d = await call('/book'); if (n !== now) return; if (Number.isInteger(d.maxLen) && d.maxLen > 0) input.maxLength = d.maxLen; list.replaceChildren(...d.list.map(item)); lock(d.night !== null ? T.night(d.night) : d.closed ? T.closed : ''); tell(d.list.length ? '' : T.empty); list.scrollTop = 0; }
    catch { if (n === now) tell(T.fail, true); }
  }
  // 힘들다는 글을 쓴 사람에게만 보이는 안내. 저절로 사라지지 않고 「닫기」를 눌러야 닫힌다
  function care() { const p = el('p', '', T.help[0]), a = el('a', '', '109'), shut = btn('', T.shut, () => { help.replaceChildren(); input.focus(); }); a.href = 'tel:109'; p.append(a, T.help[1]); help.replaceChildren(p, shut); (input.offsetParent ? input : shut).focus(); } // 낮은 화면에서는 안내가 글 칸 자리를 씀
  async function write(e) {
    e.preventDefault(); const text = input.value; if (!text.trim() || busy) return;
    busy = true; send.disabled = true;
    try {
      const d = await call('/book', { text });
      if (d.ok) { now++; /* 불러오던 옛 목록이 늦게 와서 새 글을 지우지 않게 */ mine.add(d.m.id); input.value = ''; list.prepend(item(d.m)); while (list.childElementCount > SHOW) list.lastChild.remove(); tell(''); list.scrollTop = 0; note.textContent = T.sent; }
      else if (['night', 'closed', 'out'].includes(d.no)) lock(d.no === 'night' ? T.night(d.to) : T[d.no]);
      else if (d.no === 'help') { input.value = note.textContent = ''; care(); }
      else { note.textContent = T.no[d.no] || T.down; input.focus(); }
    } catch { note.textContent = T.down; }
    busy = false; send.disabled = input.disabled;
  }
  async function report(id, d) {
    try { const r = await call('/book/report', { id }); if (r.no === 'out') return lock(T.out); if (!r.ok) { note.textContent = T.no.fast; return; } now++; if (list.childElementCount) tell(''); /* 불러오던 옛 목록을 버림 */ if (d.contains(document.activeElement)) list.focus(); d.remove(); note.textContent = T.reported; if (!list.childElementCount) tell(T.empty); }
    catch { note.textContent = T.down; }
  }

  // ───────── 칸 ─────────
  function pick(i, focus) {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; }); panes.forEach((p, k) => { p.hidden = k !== i; });
    if (focus) tabs[i].focus(); if (panes[i] === list.parentNode) load(); // 방명록은 볼 때마다 새로 읽는다
  }
  function make() {
    root = el('section'); root.id = 'news'; root.lang = en ? 'en' : 'ko'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-labelledby', 'news-h'); h.id = 'news-h'; h.tabIndex = -1;
    const head = el('header'), bar = el('div', 'tabs'); head.append(h, btn('', T.close, () => show(false))); root.append(head);
    panes.push(news()); if (주소) panes.push(book());
    if (panes.length > 1) { // 방명록이 없을 때는 갈래 단추 없이 소식만
      bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', T.title);
      panes.forEach((p, i) => { const t = btn('', T.tabs[i], () => pick(i)); t.id = `news-t${i}`; t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', (p.id = `news-p${i}`)); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); tabs.push(t); bar.append(t); });
      bar.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) pick((tabs.indexOf(document.activeElement) + d + tabs.length) % tabs.length, true); });
      root.append(bar);
    }
    root.append(...panes);
    root.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' && !e.isComposing) show(false); }); // 글 쓰는 화살표가 지도·손님을 움직이지 않게
    document.body.append(root);
  }
  function show(on) {
    root.hidden = !on; document.body.classList.toggle('news-open', on);
    if (on) { window.주민?.끝?.(false); pick(Math.max(0, panes.findIndex((p) => !p.hidden))); h.focus(); } else { now++; from?.focus({ preventScroll: true }); }
  }
  let 연때 = 0, 눌림 = null; // 막 열린 뒤 이어 누르던 손가락이 소식 줄에 닿아 새 창이 열리지 않게 0.5초쯤 누름을 버림(자판은 그대로)
  return { 이름: T.title, 열기(b) { if (!root) { make(); root.addEventListener('pointerdown', (e) => { 눌림 = e.timeStamp; }, true); root.addEventListener('click', (e) => { if (e.detail && (눌림 ?? e.timeStamp) - 연때 < 500) { e.preventDefault(); e.stopPropagation(); } }, true); } from = b; 연때 = performance.now(); show(true); } };
})();
