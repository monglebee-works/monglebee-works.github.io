// 문장 다듬기(이메일·카톡): 세 길. (1) 기기 안 규칙으로 고칠 곳 찾기: 줄임말, 느낌표·물결 여러 개, 반말 섞임,
// 「바랍니다」 겹침, 너무 긴 문장 같은 것. 반말 끝맺음은 문장 바꿔 쓰기(rewrite.js)의 끝맺음 읽기를 같이 쓴다.
// (2) 크롬 다시 쓰기 기능(Rewriter)이 있으면 기기 안에서 다듬은 글. (3) 없으면 챗GPT·클로드·제미나이에 붙여 넣을 부탁 문장.
// 서버로 보내는 길은 없다. check·why·prompt 는 node 에서도 돈다(_build/test_lab_polish.js).
(() => {
const RW = typeof module !== 'undefined' ? require('./rewrite.js') : self.labRewrite;
const MAX = 5000, MIN = 2;
// 받는 사람·목표 한 곳: 고르기 이름, 부탁 문장에 넣는 말, 크롬 다시 쓰기 말투
const WHO = {
  boss: { label: '윗사람', to: '윗사람께', ask: '윗사람(상사·선생님 같은 분)께', formal: true },
  biz: { label: '거래처', to: '거래처에', ask: '거래처 담당자께', formal: true },
  friend: { label: '친구', to: '친구에게', ask: '친구에게', formal: false },
  guest: { label: '손님', to: '손님께', ask: '손님(고객)께', formal: true },
};
const GOAL = {
  soft: { label: '부드럽게', ask: '말투를 부드럽고 상냥하게', tone: 'as-is', length: 'as-is' },
  short: { label: '짧게', ask: '뜻은 그대로 두고 더 짧고 간결하게', tone: 'as-is', length: 'shorter' },
  polite: { label: '정중하게', ask: '예의를 갖춘 정중한 존댓말로', tone: 'more-formal', length: 'as-is' },
  clear: { label: '분명하게', ask: '무엇을 언제까지 해 달라는지 분명히 드러나게', tone: 'as-is', length: 'as-is' },
};

const H = '(?<![가-힣ㄱ-ㅎ])', E = '(?![가-힣ㄱ-ㅎ])';   // 낱말 앞뒤가 한글이 아닐 때만(「첨부」의 첨, 「넘어」의 넘은 안 잡게)
const J = '(?=(?:에|은|는|도|이|가|께|을|를|으로|로|부터|까지|만)?' + E + ')';   // 뒤에 토씨 하나는 붙어도 된다(담주에, 샘께)
// 줄임말·자모: [찾을 꼴, 고칠 말('' 이면 빼기), 까닭]. 친구에게는 보지 않는다.
const SHORT = [
  ['ㅇㅋ', '알겠습니다'], ['ㅇㅇ', '네'], ['ㄱㅅ|ㄳ', '감사합니다'], ['ㅈㅅ', '죄송합니다'], ['ㅊㅋ', '축하드립니다'],
  ['ㄴㄴ', '아니요'], ['ㅎㅇ', '안녕하세요'], ['ㅂㅂ|ㅂㅇ', '안녕히 계세요'],
  ['담주', '다음 주'], ['걍', '그냥'], ['젤', '제일'], ['땜에', '때문에'], ['첨', '처음'], ['글구', '그리고'], ['근데', '그런데'], ['넘', '너무'], ['샘|쌤', '선생님'],
].map(([f, to]) => ({ re: new RegExp(H + '(?:' + f + ')' + J, 'g'), to }));
const DAYS = /(?<![가-힣])(월|화|수|목|금|토|일)욜/g;              // 금욜 → 금요일
const YEO = /(?<=[가-힣])(세|해|돼|에|네|죠|게)여(?![가-힣])/g;   // 가세여 → 가세요
const YEOM = /(?<=[가-힣])염(?![가-힣])/g;                       // 감사해염 → 감사해요
const JAMO = /[ㅋㅎ]{2,}|[ㅠㅜ]+/g;                               // 웃음·울음 자모
const MARKS = /[!?]{2,}|~{2,}/g;                                  // 느낌표·물음표·물결 여러 개
const COMMAND = new RegExp(H + '(확인|참고|제출|입금|회신|답장|작성|준비)(하세요|하십시오)', 'g');   // 시키는 말 → 해 주세요
const HEDGE = /(?:것|거) 같(?:습니다|아요|은데요?)|듯(?:합니다|해요|싶어요)|아마도?(?= )/g;   // 흐린 말(분명하게)
const OBJ = /나오셨(?:습니다|어요)|(?<=[0-9,]+ ?)원이(?:세요|십니다)/g;   // 사물 높임(손님)
const REPEAT = [['바랍니다', 2], ['부탁드립니다', 3], ['감사합니다', 3], ['죄송합니다', 3]];
const LONG = { short: 60, other: 90 };                             // 이 글자 수를 넘는 한 문장(공백 포함)
const un = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 === 0 ? '는' : '은'; };   // 받침 없으면 는
// 부탁 문장에 넣을 때 지적 종류를 풀어 쓴 말
const KIND = { 줄임말: '줄임말은 풀어 쓰기', 자모: 'ㅋㅋ·ㅠㅠ 같은 자모 빼기', 문장부호: '느낌표·물결 여러 개 줄이기', 반말: '반말 끝맺음을 존댓말로',
  '시키는 말': '시키는 말투를 부드럽게', '사물 높임': '물건·값에 쓴 높임 고치기', 겹침: '같은 맺음말 겹침 줄이기', '흐린 말': '흐린 말을 분명하게', '긴 문장': '긴 문장 나누기' };

// 글 전체에서 고칠 곳을 찾는다. 돌려주는 것: {fixes:[{at, from, to, kind, why}], n 문장 셈, long 잘림}
//  to 가 null 이면 고칠 말을 정해 주지 않는 곳(긴 문장·겹침·흐린 말): 표시만 한다.
function check(raw, who = 'boss', goal = 'soft') {
  const text = (raw || '').slice(0, MAX), out = [];
  const formal = WHO[who].formal || goal === 'polite';
  const add = (at, from, to, kind, why) => out.push({ at, from, to, kind, why });
  const each = (re, fn) => { for (const m of text.matchAll(re)) fn(m); };
  if (formal) {
    for (const s of SHORT) each(s.re, m => add(m.index, m[0], s.to, '줄임말', `「${m[0]}」${un(m[0])} 줄인 말이에요. ${WHO[who].to} 보내는 글은 풀어 쓰는 편이 읽기 좋아요.`));
    each(DAYS, m => add(m.index, m[0], m[1] + '요일', '줄임말', `「${m[0]}」 대신 「${m[1]}요일」로 써요.`));
    each(YEO, m => add(m.index + 1, '여', '요', '줄임말', '「-여」는 「-요」를 소리 나는 대로 쓴 꼴이에요.'));
    each(YEOM, m => add(m.index, '염', '요', '줄임말', '「-염」은 「-요」를 귀엽게 쓴 꼴이에요.'));
    each(JAMO, m => add(m.index, m[0], '', '자모', `「${m[0]}」 같은 웃음·울음 자모는 ${WHO[who].to} 보내는 글에서는 빼는 편이 무난해요.`));
    each(MARKS, m => m[0][0] === '~' ? add(m.index, m[0], '', '문장부호', '물결표를 여러 개 이어 쓰면 들뜬 느낌이 나요. 빼는 편이 깔끔해요.')
      : add(m.index, m[0], m[0].includes('?') ? '?' : '!', '문장부호', `「${m[0]}」처럼 부호를 이어 쓰면 들뜬 느낌이 나요. 하나면 충분해요.`));
    // 반말 끝맺음: 존댓말 사이에 섞였거나, 존댓말이 하나도 없을 때. 고칠 꼴은 글에 많이 쓴 존댓말(-니다·-요)로
    //  끝맺음 표(read)가 못 읽는 흔한 반말: -ㄹ게(보낼게 → 보낼게요), 받침 없는 말 + 야(몇 시야 → 표시만)
    const jong = ch => { const c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 : -1; };
    const seen = [...RW.ends(text)].map(e => ({ ...e, r: RW.read(e.w, e.end) || (e.w.length > 1 && /게$/.test(e.w) && jong(e.w.at(-2)) === 8 ? { style: 'c', ge: true }
      : e.end && e.w.length > 1 && /야$/.test(e.w) && jong(e.w.at(-2)) === 0 ? { style: 'c', ya: true } : null) })).filter(e => e.r);
    const f = seen.filter(e => e.r.style === 'f').length, y = seen.filter(e => e.r.style === 'y').length;
    const target = f > y || (f === y && who === 'biz') ? 'f' : 'y';
    for (const e of seen) {
      if (e.r.style !== 'c' && e.r.style !== 'p') continue;
      let to = e.r.ge ? e.w + '요' : e.r.ya ? null : RW.endTo(e.r, target, e.q) ?? RW.endTo(e.r, 'y', e.q);   // 시키는 말은 -니다로 못 바꾸니 -요로
      if (to && /줘요$/.test(to)) to = to.slice(0, -2) + '주세요';   // 높여야 할 사람에게 「줘요」보다 「주세요」
      add(e.at, e.w, to, '반말', (f + y ? '존댓말 사이에 반말 끝맺음이 섞였어요.' : `${WHO[who].to} 보내는 글인데 끝맺음이 반말이에요.`) + (to ? '' : ' 끝맺음을 직접 고쳐 주세요.'));
    }
    if (goal !== 'clear') each(COMMAND, m => { const to = m[1] + (m[2] === '하세요' ? '해 주세요' : '해 주십시오'); add(m.index, m[0], to, '시키는 말', `「${m[0]}」는 시키는 말로 들릴 수 있어요. 「${to}」로 바꾸면 부드러워요.`); });
    if (who === 'guest') each(OBJ, m => add(m.index, m[0], m[0].startsWith('나오') ? (m[0].endsWith('어요') ? '나왔어요' : '나왔습니다') : m[0].replace(/이(세요|십니다)$/, (x, e) => e === '세요' ? '이에요' : '입니다'), '사물 높임', '높임은 사람에게만 써요. 물건·값에는 「-시-」를 빼요.'));
    for (const [w, n] of REPEAT) {
      const hits = [...text.matchAll(new RegExp(w, 'g'))];
      if (hits.length >= n) hits.slice(1).forEach(m => add(m.index, w, null, '겹침', `「${w}」가 ${hits.length}번 나와요. 한 번은 다른 말로 바꾸거나 빼 보세요.`));
    }
  }
  if (goal === 'clear') each(HEDGE, m => add(m.index, m[0], null, '흐린 말', `「${m[0].trim()}」는 뜻을 흐리게 해요. 분명하게 쓰려면 「~합니다」처럼 잘라 말해 보세요.`));
  // 너무 긴 문장
  const lim = goal === 'short' ? LONG.short : LONG.other;
  let sentences = 0;
  for (const m of text.matchAll(/[^.!?…\n]+[.!?…]*/g)) {
    const s = m[0].trim(); if (!/[가-힣a-z]/i.test(s)) continue;
    sentences++;
    if ([...s].length > lim) add(m.index + m[0].indexOf(s), s, null, '긴 문장', `한 문장이 ${[...s].length}자예요. ${lim}자 안쪽으로 둘로 나누면 읽기 쉬워요.`);
  }
  // 자리순, 겹치면 앞의 것(긴 문장은 다른 지적과 겹쳐도 남긴다: 표시만 하므로)
  out.sort((a, b) => a.at - b.at || b.from.length - a.from.length);
  const fixes = [];
  let end = -1;
  for (const x of out) {
    if (x.kind === '긴 문장') { fixes.push(x); continue; }
    if (x.at < end) continue;
    fixes.push(x); end = x.at + x.from.length;
  }
  return { fixes, sentences, long: (raw || '').length > MAX };
}

// 받아들인 고칠 곳만 바꾼 글. 긴 문장처럼 to 가 null 인 것과 겹치는 자리는 건너뛴다.
function apply(text, fixes, ok) {
  let s = '', i = 0;
  fixes.forEach((f, n) => { if (f.to == null || !ok[n] || f.at < i) return; s += text.slice(i, f.at) + f.to; i = f.at + f.from.length; });
  return (s + text.slice(i)).replace(/ {2,}/g, ' ').replace(/^ +| +$/gm, '');
}

// ask: 부탁 문장으로 보낼 때는 한국어가 아니어도 된다(AI가 다듬음)
function why(raw, ask = false) {
  const t = (raw || '').trim();
  if (!t) return '다듬을 글을 넣어 주세요.';
  if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 다듬을 수 없어요. 보낼 문장을 넣어 주세요.';
  if ([...t.replace(/\s+/g, '')].length < MIN) return `${MIN}자 이상 넣어 주세요.`;
  if (!ask && !/[가-힣ㄱ-ㅎ]/.test(t)) return '한국어 글만 고칠 곳을 찾을 수 있어요. 다른 언어 글은 아래 「챗GPT·클로드·제미나이에 부탁하기」로 다듬어 보세요.';
  return '';
}

// 챗GPT·클로드·제미나이에 붙여 넣을 부탁 문장. 찾은 고칠 곳의 종류를 「특히 봐 줄 곳」으로 넣는다.
function prompt(text, who, goal, kinds = []) {
  return [`아래 글은 ${WHO[who].ask} 보낼 이메일이나 카카오톡 메시지예요.`, `${GOAL[goal].ask} 다듬어 주세요.`,
    '뜻과 숫자·이름·날짜·시간은 바꾸지 말고, 원문에 없는 내용은 넣지 마세요.']
    .concat(kinds.length ? [`특히 이런 곳을 봐 주세요: ${kinds.map(k => KIND[k]).join(', ')}`] : [])
    .concat(['다듬은 글만 보여 주세요.', '', '글:', '"""', text, '"""']).join('\n');
}

const api = { check, apply, why, prompt, WHO, GOAL, MAX };
if (typeof module !== 'undefined') { module.exports = api; return; }

const { $, copy } = window.lab;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = x => x.toLocaleString('ko-KR');
const box = $('#txt'), err = $('#inErr'), out = $('#out'), run = $('#runBtn');
const pick = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
const who = () => pick('who') || 'boss', goal = () => pick('goal') || 'soft';
const WAIT = window.__labWait || 15000;   // 모델 받기 소식이 이만큼 없으면 멈춘 것으로 본다
let r = null, ok = [], text = '';
const kinds = () => r ? [...new Set(r.fixes.map(f => f.kind))] : [];
const askNow = () => prompt(box.value.trim().slice(0, MAX), who(), goal(), kinds());
const fill = () => { const t = box.value.trim(); $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(Math.min(t.length, MAX))}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)', who(), goal(), kinds()); };

// 크롬 다시 쓰기: 이 목표를 한국어로 받으면 'available'·'downloadable'·'downloading', 아니면 ''. 2초 넘게 답이 없으면 ''.
const opt = () => ({ tone: GOAL[goal()].tone, length: GOAL[goal()].length, format: 'plain-text', expectedInputLanguages: ['ko'], outputLanguage: 'ko',
  sharedContext: `${WHO[who()].ask} 보낼 이메일이나 카카오톡 메시지예요. ${GOAL[goal()].ask} 다듬되 뜻과 숫자·이름·날짜는 바꾸지 마세요.` });
async function aiState() {
  try { return 'Rewriter' in self ? String(await Promise.race([Rewriter.availability(opt()), new Promise(ok => setTimeout(() => ok(''), 2000))])) : ''; } catch { return ''; }
}
let st = '';
async function showAi() {
  st = await aiState(); const on = !!st && st !== 'unavailable';
  $('#ai').hidden = !on;
  $('#aiNote').textContent = st === 'available' ? '이 크롬에 다시 쓰기 모델이 있어요. 글이 기기 밖으로 나가지 않아요.'
    : '처음 한 번 크롬이 다시 쓰기 모델을 받아요. 크기가 커서 와이파이에서 쓰는 걸 권해요.';
}

function draw() {
  $('#fixed').value = apply(text, r.fixes, ok);
  $('#fixes').querySelectorAll('li[data-n]').forEach(li => {
    const on = ok[li.dataset.n], b = li.querySelector('button'); li.classList.toggle('on', !!on);
    if (!b) return;
    const f = r.fixes[li.dataset.n];
    b.textContent = on ? '되돌리기' : '받아들이기'; b.setAttribute('aria-label', `${f.from} → ${f.to || '빼기'} ${b.textContent}`);
  });
  $('#allBtn').disabled = r.fixes.every((f, n) => f.to == null || ok[n]);
}

function go(e) {
  const raw = box.value, w = why(raw);
  err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
  window.lab.line = '';
  if (w) { out.hidden = true; r = null; fill(); return box.focus(); }
  text = raw.trim().slice(0, MAX); r = check(text, who(), goal()); ok = r.fixes.map(() => false);
  const can = r.fixes.filter(f => f.to != null).length;
  $('#sum').textContent = r.fixes.length ? `고칠 곳 ${fmt(r.fixes.length)}곳을 찾았어요.` : '규칙으로 찾은 고칠 곳이 없어요.';
  $('#sub').textContent = [`${WHO[who()].to} · ${GOAL[goal()].label}`, can < r.fixes.length ? `고칠 말을 정하지 않은 곳 ${fmt(r.fixes.length - can)}(직접 살펴봐요)` : '',
    (raw.trim().length > MAX ? `앞 ${fmt(MAX)}자까지만 봤어요` : '')].filter(Boolean).join(' · ');
  $('#fixes').innerHTML = r.fixes.map((f, i) => `<li data-n="${i}"><span class="lab-tag">${f.kind}</span>`
    + (f.to == null ? `<p class="lab-pl-from">${esc(f.from.length > 40 ? f.from.slice(0, 40) + '…' : f.from)}</p>` : `<p><del>${esc(f.from)}</del> → <ins>${f.to ? esc(f.to) : '빼기'}</ins></p>`)
    + `<p class="lab-note">${f.why}</p>${f.to == null ? '' : '<button type="button" class="lab-btn lab-quiet">받아들이기</button>'}</li>`).join('');
  $('#fixArea').hidden = !can; $('#allBtn').hidden = !can;
  $('#aiSay').textContent = ''; $('#aiResult').textContent = ''; $('#aiCopy').hidden = true; $('#fixSay').textContent = ''; $('#askSay').textContent = '';
  out.hidden = false; draw(); fill();
  window.lab.line = `몽글비 AI 랩 문장 다듬기로 ${WHO[who()].to} 보낼 글을 살펴봤어요. 고칠 곳 ${fmt(r.fixes.length)}곳.`;
  if (e) $('#out-h').focus();   // 단추로 돌렸을 때만 결과로 옮긴다(받는 사람·목표를 바꿀 땐 고르기 칸에 둔다)
}

async function polish() {
  const b = $('#aiBtn'), say = $('#aiSay'), res = $('#aiResult');
  b.disabled = true; res.textContent = ''; $('#aiCopy').hidden = true;
  say.textContent = st === 'available' ? '크롬이 다듬는 중이에요.' : '다시 쓰기 모델을 받을 준비를 하는 중이에요.';
  let rw;
  try {
    // 받기가 시작되지 않으면 create()가 끝나지 않으므로, 진행 소식마다 다시 재는 시간 제한을 둔다
    rw = await new Promise((yes, no) => {
      let dog, late = false;
      const arm = () => { clearTimeout(dog); dog = setTimeout(() => { late = true; no(Object.assign(new Error('late'), { name: 'TimeoutError' })); }, WAIT); };
      arm();
      Rewriter.create({ ...opt(), monitor(m) { m.addEventListener('downloadprogress', e => { arm(); say.textContent = `다시 쓰기 모델을 받는 중이에요 ${Math.round((e.loaded || 0) * 100)}%`; }); } })
        .then(v => { clearTimeout(dog); if (late) { try { v.destroy(); } catch {} } else yes(v); }, e => { clearTimeout(dog); no(e); });
    });
    say.textContent = '크롬이 다듬는 중이에요.';
    res.textContent = (await rw.rewrite(text)).trim();
    say.textContent = '크롬이 이 기기 안에서 다듬었어요. 뜻이 바뀌지 않았는지 꼭 읽어 보세요.'; $('#aiCopy').hidden = false;
  } catch (e) {
    say.textContent = e && e.name === 'TimeoutError' ? '크롬이 다시 쓰기 모델을 받지 못하고 있어요. 아래 부탁 문장을 챗GPT·클로드·제미나이에 붙여 넣어 주세요.'
      : e && e.name === 'NotAllowedError' ? '크롬이 이 기기에서 다시 쓰기를 허락하지 않았어요. 아래 부탁 문장을 써 주세요.'
      : e && e.name === 'QuotaExceededError' ? '글이 길어서 크롬이 받지 못했어요. 글을 나눠서 넣거나 아래 부탁 문장을 써 주세요.'
      : '크롬으로 다듬지 못했어요. 아래 부탁 문장을 챗GPT·클로드·제미나이에 붙여 넣어 주세요.';
  } finally { b.disabled = false; try { rw && rw.destroy(); } catch {} }
}

// 받는 사람·목표를 바꾸면 결과가 열려 있을 때 다시 찾고, 크롬 다시 쓰기도 다시 본다
document.querySelectorAll('input[name="who"], input[name="goal"]').forEach(x => x.addEventListener('change', () => { if (!out.hidden) go(); else fill(); showAi(); }));
box.addEventListener('input', () => { if (!r) fill(); });
run.addEventListener('click', go);
$('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; box.setAttribute('aria-invalid', 'false'); out.hidden = true; r = null; $('#askSay').textContent = ''; window.lab.line = ''; fill(); box.focus(); });
$('#fixes').addEventListener('click', e => { const li = e.target.closest('button') && e.target.closest('li[data-n]'); if (li) { ok[li.dataset.n] = !ok[li.dataset.n]; draw(); } });
$('#allBtn').addEventListener('click', () => { ok = r.fixes.map(f => f.to != null); draw(); });
$('#copyFixed').addEventListener('click', async () => { $('#fixSay').textContent = (await copy($('#fixed').value)) ? '고친 글을 복사했어요.' : '복사하지 못했어요. 위 칸의 글을 길게 눌러 복사해 주세요.'; });
$('#aiBtn').addEventListener('click', polish);
$('#aiCopy').addEventListener('click', async () => { $('#aiSay').textContent = (await copy($('#aiResult').textContent)) ? '다듬은 글을 복사했어요.' : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.'; });
$('#ask').addEventListener('click', async e => {
  const b = e.target.closest('[data-ask]'); if (!b) return;
  const w = why(box.value, true);
  err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
  if (w) { $('#askSay').textContent = '위 글 칸을 먼저 채워 주세요.'; return box.focus(); }
  const okc = await copy(askNow());
  $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
  if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
});
fill(); showAi();
})();
