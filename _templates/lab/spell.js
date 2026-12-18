// 맞춤법 검사: 자주 틀리는 맞춤법·띄어쓰기를 기기 안 규칙 표로 찾아 하나씩 받아들이거나 되돌린다. 남의 검사기 서버는 부르지 않는다.
// 규칙은 아래 RULES 한 곳. 규칙마다 근거(국립국어원 규범)는 _docs/랩-맞춤법-규칙-출처.md 에 같은 번호로 적는다.
// 맞는 문장을 틀렸다고 하지 않는 쪽으로 좁게 잡는다(놓치는 것은 「참고용」 안내와 챗GPT·클로드 문장으로 채운다).
// check(text) 는 node 에서도 돈다(_build/test_lab_spell.js).
const MAX = 20000, MIN = 10;
const jong = c => (c >= '가' && c <= '힣' ? (c.charCodeAt(0) - 0xAC00) % 28 : -1);   // 받침 번호, ㄴ=4, ㄹ=8
const END = '(?=[\\s.,!?~"\')]|$)';
const re = s => new RegExp(s, 'g');
const word = (from, to, why) => ['맞춤법', re(from), () => to, why];

// [갈래, 찾을 꼴, 고칠 말을 내는 함수(null 이면 넘어감), 까닭 한 줄]
const RULES = [
  /* 1 */ ['맞춤법', re('([가-힣])께(?=(요)|[\\s.,!?~]|$)'), (m, a, yo) => (jong(a) === 8 && !(a === '말' && !yo) ? a + '게' : null), '약속을 나타내는 「-ㄹ게」는 [께]로 소리 나도 「게」로 적어요.'],
  /* 2 */ ['맞춤법', re('몇\\s?일(?!본|반|요일)'), () => '며칠', '날수를 묻는 말은 「몇 일」이 아니라 「며칠」로 적어요.'],
  /* 3 */ ['맞춤법', re('왠(?!지)'), () => '웬', '「왜인지」가 줄어든 「왠지」 말고는 「웬」이에요(웬일, 웬만하면).'],
  /* 4 */ word('웬지', '왠지', '「왜인지」가 줄어든 말이라 「왠지」로 적어요.'),
  /* 5 */ ['맞춤법', re('되(요|서)' + END), (m, a) => '돼' + a, '「되어」가 줄면 「돼」예요. 되어요→돼요, 되어서→돼서.'],
  /* 6 */ word('됬', '됐', '「되었」이 줄면 「됐」이에요.'),
  /* 7 */ ['맞춤법', re('돼(는|고|면|며|니까|었)'), (m, a) => '되' + a, '「되어」로 풀리지 않는 자리는 「되」예요. 되는, 되고, 되면.'],
  /* 8 */ word('뵈요', '봬요', '「뵈어요」가 줄면 「봬요」예요.'),
  /* 9 */ ['맞춤법', re('(^|\\s)않(?=\\s+[가-힣])'), (m, a) => a + '안', '「아니」가 줄어든 꾸밈말은 「안」, 「-지 않다」처럼 뒤에 붙는 말은 「않」이에요.'],
  /* 10 */ ['맞춤법', re('지 안(?=았|는다|아요|고\\s|다[\\s.,!?]|다$)'), () => '지 않', '「-지 아니하다」가 줄면 「-지 않다」예요.'],
  /* 11 */ ['맞춤법', re('어떻해(?=요|\\s*[.?!~]|\\s*$)'), () => '어떡해', '「어떻게 해」가 줄면 「어떡해」예요.'],
  /* 12 */ word('금새', '금세', '「금시에」가 줄어든 말이라 「금세」예요.'),
  /* 13 */ word('오랫만', '오랜만', '「오래간만」이 줄어든 말이라 「오랜만」이에요.'),
  /* 14 */ word('설겆이', '설거지', '표준어는 「설거지」예요.'),
  /* 15 */ word('희안', '희한', '드물고 신기하다는 말은 「희한하다」예요.'),
  /* 16 */ word('역활', '역할', '「역할」이 맞는 말이에요.'),
  /* 17 */ word('어의없', '어이없', '기가 막히다는 말은 「어이없다」예요.'),
  /* 18 */ ['맞춤법', re('(깨끗|일일|곰곰|틈틈|번번)히'), (m, a) => a + '이', '「깨끗이·일일이·곰곰이·틈틈이·번번이」는 「-이」로 적어요.'],
  /* 19 */ ['맞춤법', re('할려(고|면)'), (m, a) => '하려' + a, '「하다」에는 「-려고·-려면」이 붙어 「하려고」예요.'],
  /* 20 */ word('됀', '된', '「되다」의 꾸밈꼴은 「된」이에요.'),
  /* 21 */ ['맞춤법', re('바램(?=[이을은도]|' + END + ')'), () => '바람', '「바라다」의 명사형은 「바람」이에요(「바램」은 색이 바래는 것).'],
  /* 22 */ ['맞춤법', re('(내|네|니|제|너)꺼(?=[야예에를는도라지]|' + END + ')'), (m, a) => (a === '너' ? '네' : a) + ' 거', '「것」을 편하게 말한 「거」는 「꺼」가 아니고 앞말과 띄어 써요.'],
  /* 23 */ ['띄어쓰기', re('([가-힣])(\\s?)수(\\s?)(있|없)'), (m, a, s1, s2, b) => (jong(a) === 8 && !(s1 && s2) ? a + ' 수 ' + b : null), '「할 수 있다」의 「수」는 앞뒤를 띄어 써요.'],
  /* 24 */ ['띄어쓰기', re('([가-힣])것'), (m, a) => ((jong(a) === 4 || jong(a) === 8) && !'날탈들별깔헌'.includes(a) && !/^[그이저]$/.test(a) ? a + ' 것' : null), '「것」은 앞말과 띄어 써요(하는 것, 먹을 것).'],
  /* 25 */ ['띄어쓰기', re('([가-힣])때(?!기|문|로|때)'), (m, a) => (jong(a) === 8 && a !== '물' ? a + ' 때' : null), '「할 때」의 「때」는 앞말과 띄어 써요.'],
  /* 26 */ ['띄어쓰기', re('(?<![가마노고])(는|은|을|던)만큼'), (m, a) => a + ' 만큼', '「먹을 만큼」처럼 꾸밈말 뒤의 「만큼」은 띄어 써요.'],
  /* 27 */ ['띄어쓰기', re('([가-힣])때문'), (m, a) => a + ' 때문', '「때문」은 앞말과 띄어 써요(너 때문에, 그렇기 때문에).'],
  /* 28 */ ['띄어쓰기', re('(?<!마)지않(?=[아았고는은을다게])'), () => '지 않', '「-지 않다」는 띄어 써요(하지 않다).'],
  /* 29 */ ['띄어쓰기', re('게되(?=[었어고는면다지요])'), () => '게 되', '「-게 되다」는 띄어 써요(하게 되었다).'],
  /* 30 */ ['띄어쓰기', re('(해|어|아|져|워|와|봐|돼|써|러|려)야(하|한|할|했|해)(?=[가-힣\\s.,!?]|$)'), (m, a, b) => a + '야 ' + b, '「-어야 하다」는 띄어 써요(해야 한다).'],
  /* 31 */ ['띄어쓰기', re('뿐만아니라'), () => '뿐만 아니라', '「뿐만 아니라」는 띄어 써요.'],
  /* 32 */ ['띄어쓰기', re('(?<![가-힣])(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)(개|명|마리|권|시간)(?=[이가을를은는도만에의씩]?(?![가-힣]))'), (m, a, b) => a + ' ' + b, '「한 개, 두 명」처럼 수와 단위는 띄어 써요(아라비아 숫자 뒤는 붙여도 돼요).'],
];

function why(raw) {
  const t = (raw || '').trim();
  if (!t) return '검사할 글을 넣어 주세요.';
  if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 볼 수 없어요. 문장을 넣어 주세요.';
  if ([...t.replace(/\s+/g, '')].length < MIN) return `${MIN}자 넘게 넣어 주세요.`;
  if (!/[가-힣]/.test(t)) return '한국어 글만 검사해요. 영어 글은 아래 「챗GPT·클로드에 물어보기」로 확인해 보세요.';
  return '';
}

// 고칠 곳 목록: { at, from, to, kind, why, rule }. 겹치면 앞의 것만.
function check(raw) {
  const text = raw.length > MAX ? raw.slice(0, MAX) : raw, found = [];
  RULES.forEach(([kind, rx, fix, why], k) => {
    rx.lastIndex = 0;
    for (let m; (m = rx.exec(text));) {
      const to = fix(...m);
      if (to != null && to !== m[0]) found.push({ at: m.index, from: m[0], to, kind, why, rule: k + 1 });
      if (!m[0]) rx.lastIndex++;
    }
  });
  found.sort((a, b) => a.at - b.at);
  const out = []; let end = -1;
  for (const f of found) if (f.at >= end) { out.push(f); end = f.at + f.from.length; }
  return { long: raw.length > MAX, text, fixes: out };
}

// 받아들인 것(ok[i] === true)만 고친 글
function apply(text, fixes, ok) {
  let s = '', i = 0;
  fixes.forEach((f, n) => { s += text.slice(i, f.at) + (ok[n] ? f.to : f.from); i = f.at + f.from.length; });
  return s + text.slice(i);
}

function prompt(text) {
  return ['아래 글의 맞춤법과 띄어쓰기를 국립국어원 규범에 맞게 고쳐 주세요.',
    '1. 고친 글 전체를 먼저 보여 주세요.',
    '2. 고친 곳마다 「원래 → 고친 것」과 까닭을 한 줄씩 적고, 맞춤법과 띄어쓰기를 나눠 주세요.',
    '3. 뜻과 말투는 바꾸지 말고, 틀린 곳만 고쳐 주세요.',
    '', '글:', '"""', text, '"""'].join('\n');
}

if (typeof module !== 'undefined') module.exports = { check, apply, why, prompt, RULES, MAX };

if (typeof document !== 'undefined') (() => {
  const { $, copy } = window.lab;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = n => n.toLocaleString('ko-KR');
  const box = $('#txt'), err = $('#inErr'), out = $('#out'), ask = $('#ask');
  let r = null, ok = [];

  function draw() {
    $('#fixed').value = apply(r.text, r.fixes, ok);
    $('#fixes').querySelectorAll('li[data-n]').forEach(li => {
      const on = ok[li.dataset.n]; li.classList.toggle('on', on);
      const b = li.querySelector('button'), f = r.fixes[li.dataset.n];   // 읽기 이름에 어느 고칠 곳인지 담는다
      b.textContent = on ? '되돌리기' : '받아들이기'; b.setAttribute('aria-label', `${f.from.trim()} → ${f.to.trim()} ${b.textContent}`);
    });
    $('#allBtn').disabled = !r.fixes.length || ok.every(Boolean);
  }

  function run() {
    const raw = box.value, w = why(raw);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    const t = raw.trim().slice(0, MAX);
    $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(t.length)}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)');
    ask.hidden = !t || !/\p{L}/u.test(t);
    window.lab.line = '';
    if (w) { out.hidden = true; return box.focus(); }
    r = check(raw); ok = r.fixes.map(() => false);
    const n = k => r.fixes.filter(f => f.kind === k).length;
    $('#sum').textContent = (r.fixes.length ? `고칠 곳 ${fmt(r.fixes.length)}곳: 맞춤법 ${fmt(n('맞춤법'))}, 띄어쓰기 ${fmt(n('띄어쓰기'))}` : '규칙 표에서 찾은 고칠 곳이 없어요.') + (r.long ? ` (앞 ${fmt(MAX)}자까지만 봤어요)` : '');
    $('#fixes').innerHTML = r.fixes.map((f, i) => `<li data-n="${i}" data-kind="${f.kind}"><span class="lab-tag">${f.kind}</span><p><del>${esc(f.from.trim())}</del> → <ins>${esc(f.to.trim())}</ins></p><p class="lab-note">${f.why}</p><button type="button" class="lab-btn lab-quiet">받아들이기</button></li>`).join('');
    out.hidden = false; draw();
    window.lab.line = `몽글비 AI 랩 맞춤법 검사로 내 글을 봤어요. 고칠 곳 ${fmt(r.fixes.length)}곳(맞춤법 ${fmt(n('맞춤법'))}, 띄어쓰기 ${fmt(n('띄어쓰기'))}).`;
    $('#out-h').focus();
  }

  $('#runBtn').addEventListener('click', run);
  $('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; out.hidden = true; ask.hidden = true; window.lab.line = ''; box.focus(); });
  $('#fixes').addEventListener('click', e => { const li = e.target.closest('button') && e.target.closest('li[data-n]'); if (li) { ok[li.dataset.n] = !ok[li.dataset.n]; draw(); } });
  $('#allBtn').addEventListener('click', () => { ok = ok.map(() => true); draw(); });
  $('#copyFixed').addEventListener('click', async () => { $('#fixSay').textContent = (await copy($('#fixed').value)) ? '고친 글을 복사했어요.' : '복사하지 못했어요. 위 칸의 글을 길게 눌러 복사해 주세요.'; });
  ask.addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    const okc = await copy(prompt(box.value.trim().slice(0, MAX)));
    $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
})();
