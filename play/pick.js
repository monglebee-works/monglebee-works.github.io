// 사다리타기(/play/ladder/)와 룰렛(/play/roulette/)이 함께 쓰는 것: 치우치지 않는 무작위, 사다리 길, 판 멈출 자리, 이름 칸, 소리, 카페쉼으로 돌아가기.
// 이름은 이 창(sessionStorage)에만 둔다. 서버, 주소, 방문 집계, 공유 카드에는 넣지 않고, 화면에는 textContent 로만 적는다.
// 시험: node _build/test_pick.js
(root => {
  'use strict';
  const MIN = 2, MAX = 12, LONG = 6, KEY = 'mg-pick';
  const CAFE = { from: 'cafeshim', url: 'https://cafeshim.com/order' };   // 돌아갈 곳은 여기 한 곳. 주소로 받은 값으로는 이동하지 않는다

  /** 0 이상 n 미만. 2^32 를 n 으로 나눈 나머지 자락은 버리고 다시 뽑아 치우치지 않는다 */
  function rand(n) {
    const top = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1);
    do crypto.getRandomValues(a); while (a[0] >= top);
    return a[0] % n;
  }
  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /** 사다리: rows[줄][칸] 이 true 면 칸 번째 세로줄과 그 오른쪽 줄을 잇는다. 한 줄에서 가로대 둘이 맞닿지 않고, 칸마다 2~6개 */
  function ladder(n) {
    const size = n === 2 ? 8 : 11, odds = n === 2 ? 55 : 42;
    for (;;) {
      const rows = Array.from({ length: size }, () => { const r = []; for (let g = 0; g < n - 1; g++) r.push(!r[g - 1] && rand(100) < odds); return r; });
      if (rows[0].every((_, g) => { const c = rows.filter(r => r[g]).length; return c > 1 && c < 7; })) return rows;
    }
  }
  /** 위 from 에서 내려간 길 [[세로줄, 줄], …]. 마지막 점의 세로줄이 도착한 칸. 그림도 결과도 이 길 하나만 쓴다 */
  function walk(rows, from) {
    const way = [[from, -1]]; let c = from;
    rows.forEach((r, y) => { const to = r[c] ? c + 1 : r[c - 1] ? c - 1 : c; if (to !== c) { way.push([c, y], [to, y]); c = to; } });
    way.push([c, rows.length]); return way;
  }

  /** 판: 사람이 적으면 이름을 되풀이해 6~8칸으로 나눈다(사람마다 칸 수가 같다) */
  const parts = n => n * (n === 2 ? 3 : n < 5 ? 2 : 1);
  /** 뽑힌 사람과, 그 사람 칸이 바늘(맨 위) 아래 오는 각도 end. push 는 손으로 민 빠르기(도/밀리초, 시계 방향이 +): 도는 바퀴 수와 방향에만 쓰고 누가 뽑힐지에는 쓰지 않는다 */
  function aim(n, push = 1) {
    const all = parts(n), who = rand(n), part = who + n * rand(all / n), way = push < 0 ? -1 : 1, laps = Math.max(3, Math.min(9, Math.round(6 * Math.abs(push))));
    return { who, way, laps, end: way * 360 * laps + 360 - (part + 0.06 + 0.88 * rand(1001) / 1000) * 360 / all };
  }
  /** 판이 turn 도 돌았을 때 바늘 아래 칸 */
  const under = (turn, all) => Math.floor((((-turn % 360) + 360) % 360) / (360 / all)) % all;

  if (typeof module !== 'undefined') { module.exports = { rand, shuffle, ladder, walk, parts, aim, under, MIN, MAX }; return; }

  const $ = s => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** 이름 뒤 님. 「2번」, 「지은이네」, 「누나」처럼 님이 어색한 말과 글자로 끝나지 않는 이름에는 붙이지 않는다 */
  const nim = s => /(\d번|네|님|팀|들|씨|쌤|누나|언니|오빠|엄마|아빠|이모|삼촌|[^가-힣a-z])$/i.test(s) ? s : s + '님';
  const svg = (tag, at, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; return e; };

  /** 짧은 글 한 칸 */
  function box(into, hint, label) {
    const b = document.createElement('input'); Object.assign(b, { type: 'text', maxLength: LONG, placeholder: hint, autocomplete: 'off' });
    b.setAttribute('aria-label', label); into.append(b); return b;
  }
  /** 몇 명(많아야 max), 이름 칸. change(이름들) 은 고칠 때마다 부른다 */
  function people(change, max = MAX) {
    let n = 4, names = Array(MAX).fill('');
    try { const m = JSON.parse(sessionStorage.getItem(KEY)); if (m.n >= MIN && m.n <= MAX) n = Math.min(max, Math.floor(m.n)); names = names.map((_, i) => String(m.names[i] || '').slice(0, LONG)); } catch {}
    const list = () => names.slice(0, n).map((v, i) => v.trim() || `${i + 1}번`);
    const boxes = names.slice(0, max).map((v, i) => {
      const b = box($('#names'), `${i + 1}번`, `${i + 1}번 이름`); b.value = v; b.enterKeyHint = 'next';
      b.addEventListener('input', () => { names[i] = b.value.slice(0, LONG); show(); });
      b.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); i + 1 < n ? boxes[i + 1].focus() : b.blur(); });
      return b;
    });
    function show() {
      boxes.forEach((b, i) => { b.hidden = i >= n; });
      $('#count').textContent = `${n}명`; $('#less').disabled = n <= MIN; $('#more').disabled = n >= max;
      try { sessionStorage.setItem(KEY, JSON.stringify({ n, names })); } catch {}
      change(list());
    }
    $('#less').addEventListener('click', () => { n--; show(); });
    $('#more').addEventListener('click', () => { n++; show(); });
    $('#clear').addEventListener('click', () => { names.fill(''); boxes.forEach(b => { b.value = ''; }); show(); });
    show(); return list;
  }

  /** 짧은 딸깍 소리. 처음에는 꺼져 있다 */
  const sound = (() => {
    let on = false, ac;
    const play = (hz = 900, len = 0.03) => {
      if (!on || !ac) return;
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    };
    play.button = b => b.addEventListener('click', () => {
      on = !on; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      b.setAttribute('aria-pressed', on); b.textContent = on ? '소리 끄기' : '소리 켜기'; play();
    });
    return play;
  })();

  /** ms 동안 draw(0~1) 을 부른다 */
  const run = (ms, draw) => new Promise(ok => { let t0; const f = t => { t0 ??= t; const p = Math.min(1, (t - t0) / ms); draw(p); p < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
  const wait = ms => new Promise(ok => setTimeout(ok, ms));

  /** 큰 글의 \n 은 줄바꿈. 가장 긴 줄의 글자 수를 넘겨 그 줄이 한 줄에 들어가는 크기로 쓴다 */
  function say(small, big) { $('#small').textContent = small; $('#big').textContent = big; $('#big').style.setProperty('--len', Math.max(...big.split('\n').map(l => l.length))); }
  function step(s) { $('#main').dataset.step = s; scrollTo({ top: 0 }); if (s === 'play') $('#say').focus({ preventScroll: true }); }
  /** 공유 카드. 이름은 넣지 않는다 */
  function card(title, value, n, kicker = '오늘은 누가 살까?') {
    const d = new Date();
    $('#share').disabled = false;
    mgCard.draw($('#cardCanvas'), { title, kicker, value, sub: `${n}명이 함께`, url: `monglebee.com${location.pathname.replace(/index\.html$/, '')}`, date: `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일` });
  }

  function cafe() {
    if (document.body.dataset.from !== CAFE.from && new URLSearchParams(location.search).get('from') !== CAFE.from) return;
    document.body.classList.add('from-cafe');
    const a = document.createElement('a'); a.className = 'to-order'; a.href = CAFE.url; a.textContent = '주문으로 돌아가기';
    // 주문 화면이 새 창으로 열어 준 창이면 닫아서 그 테이블 주문 화면으로 돌아간다. 닫히지 않으면 적어 둔 주소로 간다
    a.addEventListener('click', e => { if (history.length > 1) return; e.preventDefault(); close(); setTimeout(() => { location.href = CAFE.url; }, 300); });
    document.body.prepend(a);
    const o = $('#other'); o.search = `?from=${CAFE.from}`;
    o.addEventListener('click', e => { e.preventDefault(); location.replace(o.href); });   // 창 기록을 늘리지 않아야 위의 닫기가 된다
  }

  root.mgPick = { MAX, box, shuffle, ladder, walk, parts, aim, under, $, calm, nim, svg, people, sound, run, wait, say, step, card };
  cafe();
})(this);
