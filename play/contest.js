// 천하제일 글씨자랑과 펜글씨자랑이 함께 쓰는 것: 채점, 서버 부르기, 동의와 「내 글씨와 동의」 칸, 등수와 결과, 자랑 카드.
// 등수는 서버가 준 「점수마다 몇 명」으로 여기서 센다. 서버가 멈춰도 점수만으로 놀 수 있고, 못 보낸 글씨는 이 기기에 두었다가 다음에 보낸다.
// 쓰는 법: const c = mgContest({ title, slug, ok, with, focus, open, ready, agreed, look })
//   ok: 동의를 적어 두는 이름(장난감마다 따로) · with: { 종류: '손가락으로' … } · focus: 동의 없이 해 보기를 켰을 때 초점이 갈 곳
//   open(말): 지금 글자로 다시 연다 · ready(): 동의 덮개가 올라간 뒤 · agreed(): 동의를 누른 바로 그때(사진 고르기 열기) · look: 저장 없이 해 보기를 켰을 때의 말
window.mgContest = o => {
  'use strict';
  const API = 'https://handwriting-contest.monglebeekorea.workers.dev', TERMS = 1, KEY = 'mg-contest';   // TERMS: 동의 글을 고치면 하나 올린다(서버 wrangler.jsonc 도 같이)
  const QUIPS = [   // [이 점수 미만, 한마디들]
    [25, ['이건 암호문이 틀림없소', '붓이 울고 있소', '본인은 읽을 수 있소?', '강호의 해독가들이 모두 달아났소', '글자가 술을 마신 듯하오', '종이가 사과를 요구하고 있소', '세종대왕께서 돋보기를 찾으시오', '이 글씨로 비밀 편지를 쓰면 영영 안전하오', '글자가 집을 나갔소']],
    [45, ['글자가 길을 묻고 있소', '손이 먼저 달려가고 마음이 뒤따랐구려', '획들이 서로 모르는 사이 같소', '글자가 낮잠 자다 깬 모양이오', '글자가 요가를 하고 있소', '반쯤은 글씨, 반쯤은 춤이오', '자음과 모음이 다툰 모양이오', '달리는 말 위에서 쓰셨구려', '적이 보면 겁먹을 글씨요']],
    [65, ['읽히긴 읽히오. 그것이 어디요', '사흘만 더 수련하면 하산하겠소', '붓이 이제야 몸을 풀었소', '급한 쪽지로는 훌륭하오', '글자가 살짝 졸고 있소', '정감이 넘치오. 넘쳐서 흘렀소', '개성이 문을 박차고 들어왔소', '냉장고에 붙이기 딱 좋은 글씨요', '아슬아슬하게 글씨가 되었소']],
    [82, ['오, 제법이시오', '붓이 고개를 끄덕였소', '어디 가서 글씨 좀 쓴다 하시오', '스승님이 헛기침을 하셨소. 칭찬이오', '방명록에서 눈에 띌 글씨요', '획에 뼈대가 있소', '장터에 간판을 거시오', '글자가 허리를 곧게 폈소', '참 고와용. 아니, 곱소']],
    [101, ['이 글씨, 가문의 보물로 남기시오', '붓이 절을 올리오', '구경꾼들이 숨을 멈췄소', '혹시 인쇄소에서 나오셨소?', '종이가 영광이라 하오', '하산하시오. 더 가르칠 것이 없소', '훈민정음이 미소를 지었소', '글자에서 빛이 나오. 눈부시오', '예쁘게도 썼어용. 강호가 술렁이오']]
  ];
  const FUN = [...'똥뿡뽕꽝뻥꽥헉헐꿩뷁쀍웩켁쩝쉿뀨뾱쿵짱띵'];   // 나오면 웃긴 글자. 모두 letters.json 에 있는 글자라야 서버가 받는다
  const HEAD = {   // 결과의 큰 한 줄. 되풀이해 적은 것이 더 자주 나온다
    low: [...Array(4).fill('내 악필로 AI 참교육시킴'), 'AI가 내 글씨 보고 사표 씀', '내 글씨 읽다 AI가 조퇴함', 'AI가 내 글씨에 항복함', '내 악필로 AI 밤샘 공부시킴'],
    top: ['강호에 명필이 나타났소', '붓 한 자루로 이름을 떨쳤소', '온 장터가 이 글씨를 구경하러 왔소', '이 글씨 앞에 먹물이 줄을 섰소', '글씨 하나로 강호가 조용해졌소'],
    mid: ['강호에 이름을 올렸소', '오늘도 강호에 한 획을 그었소', '수련한 티가 나는 글씨요', '명필 자리가 저만치 보이오', '강호가 이 글씨를 눈여겨보오']
  };

  /** 크기와 자리를 맞춘다: 긴 쪽을 1로, 가운데를 0으로 */
  function fit(p) {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), s = Math.max(b - a, d - c) || 1;
    return p.map(q => [(q[0] - (a + b) / 2) / s, (q[1] - (c + d) / 2) / s]);
  }
  /** 획을 촘촘한 점으로 */
  const dots = ink => ink.flatMap(s => { const out = [[s[0], s[1]]]; for (let i = 3; i < s.length; i += 3) { const [x, y] = out[out.length - 1], n = Math.ceil(Math.hypot(s[i] - x, s[i + 1] - y) / 12); for (let k = 1; k <= n; k++) out.push([x + (s[i] - x) * k / n, y + (s[i + 1] - y) * k / n]); } return out; });
  /** 점수 0~100. 글씨가 아니면(점 하나, 마구 칠함) null. glyph 는 글꼴로 그린 글자의 점들 */
  function judge(ink, glyph) {
    const p = dots(ink), xs = p.map(q => q[0]), ys = p.map(q => q[1]), size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const a = fit(p), b = fit(glyph), len = p.length * 12 / size, want = glyph.length / 78 / 5, near0 = 0.13 / want;   // want 글자의 획 길이. 획이 많은 글자일수록 가까이 써야 맞은 것으로 친다
    if (size < 120 || len > 6 + want * 3) return null;
    const near = (from, to, slack) => from.reduce((n, [x, y]) => { let m = 9; for (const [u, v] of to) m = Math.min(m, (x - u) ** 2 + (y - v) ** 2); return n + Math.exp(-((Math.max(0, Math.sqrt(m) - slack) / near0) ** 2)); }, 0) / from.length;
    return Math.round(100 * (near(a, b, 0.01) * near(b, a, 0.04)) ** 0.9);   // 0.9: 점수가 가운데로 고루 퍼지게
  }
  /** 등수판 [[점수, 사람 수], …] 에서 몇 등인지. best 1 은 높을수록, -1 은 낮을수록 앞 */
  function place(list, score, best, out) {   // out: 내 글씨가 등수판에 없으면 나를 한 명 더한다
    list = list.map(x => x.map(Number));   // 화면에 HTML로 넣는 값이라 숫자만 남긴다
    const sum = l => l.reduce((n, x) => n + x[1], 0), ahead = list.filter(x => (x[0] - score) * best > 0).sort((a, b) => (a[0] - b[0]) * best);
    const rank = 1 + sum(ahead);
    return { n: sum(list) + !!out, rank, tie: sum(list.filter(x => x[0] === score)) + !!out > 1, gap: ahead[0] && Math.abs(ahead[0][0] - score), up: ahead[0] && rank - ahead[0][1] };
  }


  const $ = s => document.querySelector(s), main = $('#main'), any = a => a[Math.floor(Math.random() * a.length)];
  const me = {}, wipe = () => { for (const k in me) delete me[k]; };   // 두 장난감이 번호(who)와 못 보낸 글씨를 함께 쓴다. 동의만 장난감마다 따로(o.ok)
  const said = new Map(), fresh = list => { const v = any(list.filter(x => x !== said.get(list))); said.set(list, v); return v; };   // 바로 앞에 나온 말은 빼고 고른다
  let drawn = 0, owed = false;
  /** 다음에 쓸 글자. 세 번에 한 번쯤 웃긴 글자고, 처음 두 번 안에 꼭 한 번 나온다. 아니면 서버가 고른 next, 없으면 rest 에서. 바로 앞 글자 now 는 피한다 */
  const pick = (now, next, rest) => { const funny = owed || Math.random() < 1 / 3; owed = !drawn++ && !funny; return any((funny ? FUN : next && next !== now ? [next] : rest).filter(x => x !== now)); };
  const c = { on: '', me, pick, $, any, fresh, judge, shape, mode, show, card };
  /** 다른 탭이 동의를 끄거나 지웠을 수 있어, 쓰거나 고치기 직전에 늘 기기에 적힌 값을 다시 읽는다 */
  const load = () => { try { const m = JSON.parse(localStorage.getItem(KEY)) || {}; wipe(); Object.assign(me, m); } catch {} if (c.on === 'save' && me[o.ok] !== TERMS) c.on = 'look'; };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch {} };
  /** 보내기와 지우기는 탭이 여럿이어도 한 번에 하나씩 한다. 그래서 지우기는 이미 떠난 글씨가 닿은 뒤에 간다 */
  let lastQuip, tail = Promise.resolve();
  const queue = f => navigator.locks ? navigator.locks.request(KEY, f) : (tail = tail.then(f, f));
  const OKS = ['ok', 'pen'], stop = () => { for (const k of OKS) if (k in me) me[k] = 0; me.wait = []; keep(); };   // 밀린 글씨를 함께 쓰므로 두 장난감의 동의를 같이 끈다
  load(); if (me[o.ok] === TERMS) c.on = 'save';

  /** 글자를 화면 글꼴로 그려 까만 점들을 얻는다 */
  async function shape(c) {
    await Promise.race([document.fonts.load('80px "Gowun Dodum"', c).catch(() => {}), new Promise(ok => setTimeout(ok, 3000))]);
    const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); g.canvas.width = g.canvas.height = 120;
    g.font = '80px "Gowun Dodum", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 60, 60);
    const d = g.getImageData(0, 0, 120, 120).data, out = []; for (let i = 3, k = 0; i < d.length; i += 4, k++) if (d[i] > 127) out.push([k % 120, Math.floor(k / 120)]);
    return out;
  }
  function mode() {
    load(); const on = c.on; $('.about').classList.toggle('fold', !on);   // 「자세히」가 보이는 동안에는 접힌 제목 줄을 숨긴다
    $('#cover').hidden = !!on; $('#cover').classList.remove('on'); $('#tools').hidden = !on; $('#notes').hidden = !!on;
    $('#look').hidden = on === 'save'; $('#lookFor').hidden = !!on; $('#look').textContent = on ? '정식으로 참가하기' : '저장하지 않고 해 보기';
    $('#state').textContent = on === 'save' ? '지금은 동의한 상태요. 쓴 글씨가 대회에 올라가오.' : '지금은 글씨와 점수를 보내지 않소.';
    $('#off').hidden = me[o.ok] !== TERMS; $('#erase').hidden = !me.who;
  }
  $('#cover').addEventListener('click', () => {
    if (c.on) return; load(); c.on = 'save'; me[o.ok] = TERMS;
    me.who ||= [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
    keep(); $('#cover').classList.add('on'); o.agreed?.(); setTimeout(() => { mode(); o.ready?.(); }, 520);   // 체크가 켜지고 덮개가 올라간 뒤 치운다
  });
  $('#look').addEventListener('click', () => { c.on = c.on ? '' : 'look'; $('.about').open = false; o.open(c.on ? o.look || '저장하지 않으니 마음껏 써 보시오.' : '이 글자로 정식으로 겨루시오.'); (c.on ? o.focus : $('#cover')).focus({ preventScroll: true }); });
  $('#more').addEventListener('click', () => { $('.about').open = true; $('.about').scrollIntoView({ block: 'nearest' }); $('.about summary').focus({ preventScroll: true }); });
  $('.about').addEventListener('toggle', () => { if (!c.on && !$('.about').open && document.activeElement !== $('#cover')) $('#more').focus({ preventScroll: true }); });   // 접으면 제목 줄이 사라지므로 초점을 돌려준다
  $('#young').addEventListener('click', e => { e.currentTarget.href = `/play/${any(['coin', 'earth-scroll', 'backward-clock', 'thumb', 'silly-award', 'handwriting-fortune', 'praise', 'useless', 'words'])}/`; });   // 글자를 서버로 보내지 않고 어른용이 아닌 장난감만
  $('#off').addEventListener('click', () => { load(); me[o.ok] = 0; me.wait = []; keep(); c.on = ''; o.open('동의를 껐소. 이제 글씨를 보내지 않소.'); });
  $('#erase').addEventListener('click', async () => {
    const b = $('#erase'); b.disabled = true; $('#state').textContent = '글씨를 지우고 있소.';
    load(); stop();   // 바로 창을 닫아도 다시 올라가지 않게 동의와 밀린 글씨부터 비운다
    const r = await queue(async () => {   // 지운 것이 확인된 뒤에만 번호를 버린다. 실패하면 그대로 두어 다시 누를 수 있다
      load(); const r = me.who ? await call('/erase', { method: 'POST', body: me.who }) : { done: 0 };
      if (r?.done !== undefined) { wipe(); keep(); }
      return r;
    });
    b.disabled = false;
    if (r?.done === undefined) { $('#state').textContent = '아직 지우지 못했소. 동의는 껐으니, 잠시 뒤 다시 눌러 보시오.'; return; }
    c.on = ''; o.open(`글씨 ${r.done}개를 지우고 동의도 껐소.`);
  });

  /** 서버를 부른다. 이어지지 않으면 null */
  async function call(path, q) {
    const a = new AbortController(), t = setTimeout(() => a.abort(), 6000);
    try { return await (await fetch(API + path, { ...q, signal: a.signal })).json(); } catch { return null; } finally { clearTimeout(t); }
  }
  const post = m => queue(async () => {   // 동의를 끄거나 지우면 밀린 글씨도 비우므로, 거기 없으면 보내지 않는다
    const it = w => w.who === m.who && w.no === m.no;
    load(); if (me[o.ok] !== TERMS || !me.wait?.some(it)) return null;
    const r = await call('/ink', { method: 'POST', body: JSON.stringify(m) });
    if (r?.no === 'gone') { load(); if (me.who === m.who) { wipe(); keep(); c.on = ''; o.open('지운 번호라 올리지 않았소. 다시 동의해 주시오.'); } }
    if (r && (!r.no || r.no === 'bad')) { load(); me.wait = (me.wait || []).filter(w => !it(w)); keep(); }
    return r;
  });
  async function send(m) {   // 못 보낸 글씨는 스무 개까지 두었다가, 다음에 이어지면 보낸다
    me.wait = [...(me.wait || []), m].slice(-20); keep();
    const r = await post(m); if (r && !r.no) (async () => { for (const w of me.wait || []) if (!(await post(w))) break; })();
    return r;
  }

  /** 글씨를 올리거나(동의했을 때) 등수판만 읽는다. 답은 등수판, 이어지지 않으면 null */
  c.enter = (ch, kind, score, size, ink) => c.on === 'save' ? send({ who: me.who, no: me.no = (me.no || 0) + 1, ch, kind, score, size, terms: TERMS, ink })
    : call(`/rank?ch=${encodeURIComponent(ch)}&kind=${kind}`);

  const ro = c.ro = c => ([0, 8, 15].includes((c.charCodeAt(c.length - 1) - 0xac00) % 28) ? '로' : '으로');
  /** 결과. g 는 { ch 글자, kind 무엇으로, ink 획, bold 카드에 그릴 선 굵기 }, r 은 등수판(없으면 점수만), saved 는 대회에 올라간 글씨인지. 악필 쪽인지(low)를 돌려준다 */
  function show(g, score, r, wait, saved) {
    const { ch, kind } = g, on = c.on;
    main.dataset.step = 'done'; $('#result').hidden = $('#mark').hidden = false; $('#call').hidden = $('#intro').hidden = $('#tools').hidden = $('#notes').hidden = true;
    $('#score').textContent = score; $('#was').textContent = `「${ch}」`;
    if (wait) { lastQuip = fresh(QUIPS.find(q => score < q[0])[1]); $('#quip').textContent = `「${lastQuip}」`; }
    const mine = saved && r?.mine ? { hi: +r.mine.hi, lo: +r.mine.lo } : { hi: score, lo: score }, bad = r && place(r.lo, mine.lo, -1, !saved), good = r && place(r.hi, mine.hi, 1, !saved);
    const by = r && place(r.lo, score, -1).rank - place(r.hi, score, 1).rank, low = r && (by < 0 || (!by && score < 50)), top = low ? bad : good, name = low ? '악필' : '명필';
    const nth = p => `${p.tie ? '공동 ' : ''}${p.rank.toLocaleString('ko-KR')}등`, many = r && r.hi.length > 0, who = r && `${o.with[kind]} 쓴 ${saved ? '' : '나까지 '}${top.n.toLocaleString('ko-KR')}명`;
    const head = wait ? '등수를 헤아리고 있소' : !(r && saved) && on === 'save' && me.wait?.length ? '글씨는 두었다가 다음에 올리겠소' : !r ? '이번에는 점수만 알려 드리오' : !many ? '정식으로 참가하면 첫 등수를 드리오' : !saved ? '대회에 올리지 않고 견주어만 보았소' : fresh(low ? HEAD.low : top.rank <= Math.max(1, top.n / 10) ? HEAD.top : HEAD.mid);
    $('#head').textContent = head;
    $('#rank').textContent = wait ? '두구두구' : many ? `${name} ${nth(top)}` : r ? '겨룰 이가 없소' : '등수판 쉬는 중';
    const line = (p, side, m) => `<div><dt>${side}</dt><dd>${p.n > 100 ? `상위 ${Math.ceil(p.rank / p.n * 100)}% (${side} 중 ${nth(p)})` : nth(p)}${m === score ? '' : `<small>내가 쓴 ${m}점짜리로</small>`}</dd></div>`;
    $('#ranks').innerHTML = many ? `<div><dt>겨룬 사람</dt><dd>${who}</dd></div>${line(bad, '악필', mine.lo)}${line(good, '명필', mine.hi)}` : '';
    $('#gap').textContent = many && top.gap ? `${top.gap}점만 ${low ? '더 깎이면' : '더 받으면'} ${name} ${top.up}등이오.` : '';
    $('.seal')?.remove(); if (saved && many && top.rank === 1) $('.stage').insertAdjacentHTML('beforeend', `<span class="seal" aria-hidden="true">${name}<br>장원</span>`);
    const brag = many ? `${name} ${nth(top)}` : `${score}점`;
    card(g, { line: `나 '${ch}'${ro(ch)} ${brag}. 덤벼라`, kicker: `「${ch}」${many ? ` ${score}점` : ''}`, value: brag, joke: saved && many ? head : lastQuip, sub: many ? `${who} 중 ${brag}` : '', seal: saved && many && top.rank === 1 && name });
    return r ? low : score < 50;
  }
  /** 자랑 카드. 이 기기에서만 그린다. 같은 글자로 도전하는 주소가 붙는다. words 는 { line 카톡 제목, kicker, value 등수, joke 웃긴 한 줄, sub, seal } */
  function card({ ch, ink, bold = 26 }, words) {
    mgCard.draw($('#cardCanvas'), { title: o.title, query: `?ch=${encodeURIComponent(ch)}`, url: `monglebee.com/play/${o.slug}/`, ...words, full: sheet, ink, bold });
    const k = $('.mg-kakao-btn span'); if (k) k.textContent = '친구에게 자랑';
  }
  /** 카드 그림: 왼쪽 위에 화면의 글씨판, 오른쪽에 등수, 그 아래 꿀색 띠에 웃긴 한 줄. 색은 contest.css 의 변수 */
  function sheet(c, { S, fit, font }, { title, kicker, value, joke, sub, seal, url, ink, bold }) {
    const col = n => getComputedStyle(main).getPropertyValue('--' + n).trim(), B = 660, X = B + 36, W = S - X - 40;
    const box = (n, ...r) => { c.fillStyle = col(n); c.fillRect(...r); }, text = (t, x, y, n = 'ink') => { c.fillStyle = col(n); c.fillText(t, x, y); };
    const one = (t, big, w, weight) => fit(c, t, s => font(s, weight), big, 24, w, 1)[0];   // 한 줄에 드는 가장 큰 크기로 맞춘다
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineCap = c.lineJoin = 'round';
    box('bg', 0, 0, S, S); box('hanji', 0, 0, B, B); box('accent', 0, B, S, 240); box('ink', B - 6, 0, 6, B); box('ink', 0, B - 6, S, 6);
    const mid = (B - 6) / 2; c.strokeStyle = col('rule'); c.lineWidth = 4; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(mid, 0); c.lineTo(mid, B - 6); c.moveTo(0, mid); c.lineTo(B - 6, mid); c.stroke(); c.setLineDash([]);

    if (seal) {   // 판 모서리에 걸쳐 찍고, 글씨가 그 위로 지나가게 한다
      c.save(); c.translate(B - 86, B - 62); c.rotate(-.12); box('seal', -76, -76, 152, 152);
      c.textAlign = 'center'; c.font = font(62); text(seal, 0, -10, 'hanji'); text('장원', 0, 56, 'hanji'); c.restore();
    }
    if (ink.length) {   // 글씨만 오려 판에 꽉 차게
      const xs = ink.flatMap(s => s.filter((_, i) => i % 3 === 0)), ys = ink.flatMap(s => s.filter((_, i) => i % 3 === 1)), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const k = Math.min(570 / Math.max(x1 - x0, 200), 520 / Math.max(y1 - y0, 200)), put = (x, y) => c.lineTo(mid + (x - (x0 + x1) / 2) * k, mid + (y - (y0 + y1) / 2) * k);
      c.strokeStyle = col('ink'); c.lineWidth = Math.min(40, bold * k);
      for (const s of ink) { c.beginPath(); put(s[0] - .1, s[1]); for (let i = 0; i < s.length; i += 3) put(s[i], s[i + 1]); c.stroke(); }
    }

    title.split(' ').forEach((t, i) => { one(t, 48, W); text(t, X, 84 + i * 58); });
    one(kicker, 38, W, 500); text(kicker, X, 204, 'ink-soft');
    const rank = value.split(' '); let y = B - 44; for (const t of rank.reverse()) { const s = one(t, t === '공동' ? 80 : rank[2] ? 144 : 172, W); text(t, X, y); y -= s * .9 + 24; }
    const [s, rows] = fit(c, joke, font, 104, 48, S - 96, 0, 208); rows.forEach((t, i) => text(t, 48, B + 120 + (i - (rows.length - 1) / 2) * s * 1.2 + s * .36));
    if (sub) { one(sub, 44, S - 96, 700); text(sub, 48, 976); }
    const foot = `몽글비 놀이터  ${url}`; one(foot, 32, S - 96, 500); text(foot, 48, sub ? 1032 : 1002, 'ink-soft');
  }
  return c;
};
