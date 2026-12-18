// 문장 바꿔 쓰기: 두 길. (1) 기기 안 「끝맺음 바꾸기」: 문장 끝 낱말만 보고 -습니다 / -어요 / -어 를 바꾼다.
// 확실히 아는 꼴(받침 ㅆ 낱말, 이다, 아래 낱말 표)만 바꾸고, 모르면 손대지 않고 「그대로 둔 곳」으로 표시한다.
// (2) 챗GPT·클로드에 붙여 넣을 바꿔 쓰기 부탁 문장(고른 말투·지킬 낱말을 넣음). 서버로 보내는 길은 없다.
// convert 는 node 에서도 돈다(_build/test_lab_rewrite.js).
const MAX = 20000, MIN = 3;
// 말투 고르기 한 곳: 기기 안에서 맞출 끝맺음(f 합쇼체 -습니다, y 해요체 -어요, c 해체 -어), 부탁 문장, 알려 주기 한 줄
const TONE = {
  polite: { label: '존댓말', style: 'y', ask: '존댓말(-요로 끝나는 말)로', to: '존댓말로' },
  casual: { label: '반말', style: 'c', ask: '친구에게 하듯 반말로', to: '반말로' },
  formal: { label: '회사 말투', style: 'f', ask: '회사에서 쓰는 격식 있는 말투(-습니다로 끝나는 말)로', to: '회사 말투로' },
  soft: { label: '부드럽게', style: 'y', ask: '부드럽고 상냥한 존댓말로', to: '부드러운 말투로' },
};

// 낱말 표: 합쇼 줄기(+다/까) | 해요 | 해 | 해라체 꼴들 | 붙임표(쉼표로 여럿)
//  noYC = 「가요」처럼 이름씨+요와 헷갈려 해요·해 꼴은 읽지 않음
//  one  = 한 글자 줄기: 앞에 붙은 말이 「-아/-어」로 끝날 때만(도와줍니다·나갑니다). 「맡깁니다」가 「길다」로 읽히지 않게
//  adj  = 그림씨·이다류: 시키는 말이 될 수 없어 해요·해 꼴을 -습니다로 바꿔도 뜻이 같다
const LEX = [
  '합니|해요|해|한다,하다', '됩니|돼요|돼|된다,되다', '아닙니|아니에요|아니야|아니다|adj', '겁니|거예요|거야|거다|adj', '바랍니|바라요|바라|바란다',
  '갑니|가요|가|간다|noYC,one', '옵니|와요|와|온다|one', '봅니|봐요|봐|본다|one', '줍니|줘요|줘|준다|one', '둡니|둬요|둬|둔다|one',
  '배웁니|배워요|배워|배운다', '바꿉니|바꿔요|바꿔|바꾼다', '나눕니|나눠요|나눠|나눈다', '드립니|드려요|드려|드린다', '기다립니|기다려요|기다려|기다린다',
  '마십니|마셔요|마셔|마신다', '고칩니|고쳐요|고쳐|고친다', '가르칩니|가르쳐요|가르쳐|가르친다', '느낍니|느껴요|느껴|느낀다', '생깁니|생겨요|생겨|생긴다',
  '버립니|버려요|버려|버린다', '내립니|내려요|내려|내린다', '시킵니|시켜요|시켜|시킨다', '다닙니|다녀요|다녀|다닌다', '지킵니|지켜요|지켜|지킨다',
  '씁니|써요|써|쓴다|one', '큽니|커요|커|크다|one,adj', '바쁩니|바빠요|바빠|바쁘다|adj', '나쁩니|나빠요|나빠|나쁘다|adj', '예쁩니|예뻐요|예뻐|예쁘다|adj',
  '아픕니|아파요|아파|아프다|adj', '기쁩니|기뻐요|기뻐|기쁘다|adj', '슬픕니|슬퍼요|슬퍼|슬프다|adj', '만납니|만나요|만나|만난다|noYC', '보냅니|보내요|보내|보낸다|noYC',
  '지납니|지나요|지나|지난다|noYC', '끝납니|끝나요|끝나|끝난다', '잡니|자요|자|잔다|noYC,one',
  '모릅니|몰라요|몰라|모른다|adj', '다릅니|달라요|달라|다르다|adj', '빠릅니|빨라요|빨라|빠르다|adj', '부릅니|불러요|불러|부른다', '고릅니|골라요|골라|고른다', '오릅니|올라요|올라|오른다',
  '압니|알아요|알아||one', '만듭니|만들어요|만들어|만든다', '엽니|열어요|열어|연다|one', '놉니|놀아요|놀아|논다|one', '깁니|길어요|길어|길다|one,adj', '멉니|멀어요|멀어|멀다|one,adj', '힘듭니|힘들어요|힘들어|힘들다|adj',
];
// 받침 있는 줄기(규칙대로 바뀌는 것만): 줄기 + 아/어 + 움직씨(v)·그림씨(a)
const BAT = '없어a 좋아a 많아a 같아a 괜찮아a 맞아v 받아v 찾아v 먹어v 읽어v 싫어a 넓어a 작아a 높아a 낮아a 앉아v 닫아v 믿어v 웃어v 입어v 잡아v 씻어v 적어v 붙어v 남아v 깊어a 짧아a 밝아a 맑아a 넣어v 놓아v 찍어v 잃어v 젊어a 얇아a';
const HAE_NOUN = new Set(['해', '올해', '새해', '지난해', '피해', '손해', '오해', '이해', '방해', '재해', '수해', '폐해', '견해', '위해', '대해', '독해']);   // 「해」로 끝나는 이름씨

const ENTRIES = LEX.map(l => { const [f, y, c, p, flag = ''] = l.split('|'), fl = flag.split(','); return { f, y, c, plain: p ? p.split(',') : [], noYC: fl.includes('noYC'), one: fl.includes('one'), adj: fl.includes('adj') }; })
  .concat(BAT.split(' ').map(t => { const s = t.slice(0, -2), h = t.at(-2), adj = t.at(-1) === 'a'; return { f: s + '습니', y: s + h + '요', c: s + h, plain: [s + (adj ? '다' : '는다')], adj }; }));
const SURF = new Map();   // 끝말 → [{e, style}]
const add = (k, v) => SURF.set(k, (SURF.get(k) || []).concat(v));
for (const e of ENTRIES) {
  add(e.f + '다', { e, style: 'f' }); add(e.f + '까', { e, style: 'f' });
  if (!e.noYC) { add(e.y, { e, style: 'y' }); add(e.c, { e, style: 'c' }); }
  e.plain.forEach(p => add(p, { e, style: 'p' }));
}
const SURFS = [...SURF.keys()].sort((a, b) => b.length - a.length);

const code = ch => ch.charCodeAt(0) - 0xAC00;
const jong = ch => { const n = code(ch); return n >= 0 && n < 11172 ? n % 28 : -1; };
const jung = ch => Math.floor(code(ch) / 28) % 21;   // 홀소리 번호: ㅏ0 ㅐ1 ㅓ4 ㅕ6 ㅗ8 ㅘ9 ㅛ12 ㅜ13 ㅝ14 ㅡ18
const linkA = ch => jong(ch) === 0 && [0, 1, 4, 6, 9, 14].includes(jung(ch));   // 「-아/-어」로 끝난 앞말(도와·나·들어)
// 받침 있는 흔한 이름씨 끝(「입니다·이야·이다」 앞). 「보이다·줄이다·움직이다」 같은 움직씨와 헷갈리지 않는 것만
const SAFE_N = /(것|때문|뿐|중|예정|계획|생각|사람|마음|사실|목적|방법|모습|시간|이름|부분|상황|말|일|날|곳|점|덕분|탓|편|번|달|년|명|원|분|건|약속|준비|시작|소식|결정|선물|질문|답|집|밤|봄|여름|겨울|가을|물|밥|책|돈|힘|생|님|실|장|관|방|국|품|업|정|감|심|력|성|문|학|금|권|층|역|동|산|강|은행|공책|연필|가방|음식|운동|공부|친구들|사진|영화|음악|노래방|주말|오늘|내일|어제|이번|지금|처음|마지막|전화|병원|시장|공원|식당|휴일|선생님)$/;
const SS = 20, LL = 8, NN = 4;   // 받침 번호: ㅆ ㄹ ㄴ

// 문장 끝 낱말 하나를 읽어 {pre(앞부분), style, forms:{f,y,c}, okF} 를 돌려준다. 모르면 null.
//  okF = 해요·해 꼴을 -습니다로 바꿔도 되는지(지난 일·그림씨·이다). 아니면 물음표 문장에서만 바꾼다.
//  end = 마침표·물음표·느낌표(또는 끝의 이모지·~)가 있는 문장인지. 없으면 줄 끝 이름씨일 수 있어 짐작 규칙을 쓰지 않는다.
function read(w, end) {
  for (const s of SURFS) {
    if (!w.endsWith(s)) continue;
    const pre = w.slice(0, -s.length);
    const hits = SURF.get(s).filter(h => !(h.e.one && pre && !linkA(pre.at(-1))) && !(h.style === 'c' && !end));
    if (!hits.length) continue;
    if (hits.length > 1) return null;   // 두 낱말로 읽히면 손대지 않음(예: 삽니다 = 사다·살다)
    const { e, style } = hits[0];
    if (s === '해' && (HAE_NOUN.has(w) || pre.length < 2)) return null;   // 동해·올해
    if (s === '해요' && HAE_NOUN.has(w.slice(0, -1))) return null;
    return { pre, style, forms: { f: e.f, y: e.y, c: e.c }, okF: !!e.adj };
  }
  let m;
  // 받침 ㅆ 줄기(했·있·겠·었…): 습니다 / 어요 / 어 / 다 모두 규칙대로. 「있어(요)」는 「가만히 있어」처럼 시키는 말일 수 있어 okF 아님
  if ((m = w.match(/^(.*?[가-힣])(습니다|습니까|어요|어|다)$/)) && jong(m[1].at(-1)) === SS) {
    const x = m[1];
    return { pre: '', style: { 습니다: 'f', 습니까: 'f', 어요: 'y', 어: 'c', 다: 'p' }[m[2]], forms: { f: x + '습니', y: x + '어요', c: x + '어' }, okF: x.at(-1) !== '있' };
  }
  // 이다: 앞말이 이름씨라고 확실할 때만. 받침 있는 말은 SAFE_N, 받침 없는 말은 두 글자 이상이고 「보이다·쓰이다」 꼴(ㅗ·ㅡ)이 아닌 것
  const noun = n => jong(n.at(-1)) > 0 ? SAFE_N.test(n) : jong(n.at(-1)) === 0 && n.length >= 2 && ![8, 18].includes(jung(n.at(-1)));
  if ((m = w.match(/^(.+)(입니다|입니까|예요)$/)) && jong(m[1].at(-1)) >= 0) {
    const n = m[1], bat = jong(n.at(-1)) > 0;
    if ((m[2] === '예요' && bat) || !noun(n)) return null;
    return { pre: n, style: m[2] === '예요' ? 'y' : 'f', forms: { f: '입니', y: bat ? '이에요' : '예요', c: bat ? '이야' : '야' }, okF: true };
  }
  if ((m = w.match(/^(.+)(이에요|이야|이다)$/)) && jong(m[1].at(-1)) > 0) {
    const n = m[1], style = { 이에요: 'y', 이야: 'c', 이다: 'p' }[m[2]];
    // 바른 글에서 「고양이」 같은 이름씨는 「고양이예요」라서 「~이에요」는 이름씨+이에요다. 이야·이다는 고양이+야/다와 헷갈림
    if ((style === 'y' && noun(n)) || (style !== 'y' && SAFE_N.test(n))) return { pre: n, style, forms: { f: '입니', y: '이에요', c: '이야' }, okF: true };
    return null;
  }
  // 높임 -십니다 → -세요 (반말로는 바꾸지 않음)
  if ((m = w.match(/^(.+)십니[다까]$/))) return { pre: m[1], style: 'f', forms: { f: '십니', y: '세요', c: null } };
  // 해라체 -는다·받침+다는 마침표 있는 문장에서 합쇼체로만 (-ㄴ다는 「베란다·판다」 같은 이름씨와 헷갈려 낱말 표에 있는 것만)
  if (!end) return null;
  if ((m = w.match(/^(.*[가-힣])는다$/)) && jong(m[1].at(-1)) > 0) return { pre: m[1], style: 'p', forms: { f: '습니', y: null, c: null } };
  if ((m = w.match(/^(.*[가-힣])다$/))) {
    const j = jong(m[1].at(-1));
    if (j > 0 && j !== LL && j !== NN && j !== SS) return { pre: m[1], style: 'p', forms: { f: '습니', y: null, c: null } };   // 좋다→좋습니다 (ㄹ 받침은 길다→깁니다처럼 달라 뺌)
  }
  return null;
}

const LOOKS = /(다|요|까|죠|어|아|해|야|지|네|워|줘|봐|돼|게|래|마|오|자|니|냐|라|군|나)$/;   // 문장 끝 같아 보이는 낱말(모르면 표시만)
// 문장 끝: 낱말 뒤 닫는 따옴표·괄호, 그 뒤 ~·ㅋㅎ·이모지를 건너뛰고 마침표류나 줄 끝
const END = /([가-힣]+)(?=(["'”’」』)\]]*)((?:[ \t~ㅋㅎㅠㅜ^]|\p{Extended_Pictographic}|️|‍)*)([.!?…]|\n|$))/gu;

// 글 전체를 고른 말투로. 돌려주는 것: parts [{t, k}] (k: '' 그대로, 'chg' 바꾼 곳, 'unsure' 확실하지 않아 둔 곳, 'keep' 지킬 낱말), 셈
function convert(text, tone, keep = []) {
  const target = TONE[tone].style, parts = [], n = { chg: 0, unsure: 0, keep: 0 };
  let last = 0;
  for (const m of text.matchAll(END)) {
    const w = m[1], q = m[4] === '?', at = m.index;
    const end = /[.!?…]/.test(m[4]) || /[~ㅋㅎㅠㅜ^]|\p{Extended_Pictographic}/u.test(m[3]);
    let k = '', out = w;
    if (keep.some(x => w.includes(x))) k = 'keep';
    else {
      const r = read(w, end);
      if (r && (r.style === target || (target === 'c' && r.style === 'p'))) k = '';
      else if (r && r.forms[target] != null && !(target === 'f' && (r.style === 'y' || r.style === 'c') && !r.okF && !q)) {   // 시키는 말일 수 있으면 -습니다로 안 바꿈
        out = r.pre + r.forms[target] + (target === 'f' ? (q ? '까' : '다') : '');
        k = out === w ? '' : 'chg';
      } else if (!r && target === 'c' && /요$/.test(w) && w.length > 1 && !/(세요|셔요|에요|예요)$/.test(w)) { out = w.slice(0, -1); k = 'chg'; }   // 해요체 → 해체: 끝의 요만 뗀다
      else if (!r && target === 'c' && /죠$/.test(w)) { out = w.slice(0, -1) + '지'; k = 'chg'; }
      else if (!r && target === 'c' && /다$/.test(w) && !/니다$/.test(w)) k = '';   // 해라체는 이미 반말
      else if (!r && target === 'y' && /(요|죠)$/.test(w)) k = '';   // 이미 존댓말
      else if (!r && target === 'f' && /니[다까]$/.test(w)) k = '';   // 이미 합쇼체
      else if (r || (end && LOOKS.test(w)) || (q && target !== 'c')) k = 'unsure';   // 모르는 물음(어디 가?)도 표시
    }
    if (at > last) parts.push({ t: text.slice(last, at), k: '' });
    parts.push({ t: out, k, was: w }); if (k) n[k]++;
    last = at + w.length;
  }
  if (last < text.length) parts.push({ t: text.slice(last), k: '' });
  return { parts, text: parts.map(p => p.t).join(''), n };
}

const keepList = s => [...new Set((s || '').split(/[,，、]/).map(x => x.trim()).filter(Boolean))].slice(0, 30);

function why(raw) {
  const t = (raw || '').trim();
  if (!t) return '바꿔 쓸 글을 넣어 주세요.';
  if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 바꿔 쓸 수 없어요. 문장을 넣어 주세요.';
  if ([...t.replace(/\s+/g, '')].length < MIN) return `${MIN}자 이상 넣어 주세요.`;
  if (!/[가-힣]/.test(t)) return '한국어 글만 바꿀 수 있어요. 영어 글은 아래 「챗GPT·클로드에 물어보기」를 써 보세요.';
  return '';
}

function prompt(text, tone, keep = []) {
  return ['아래 글을 ' + TONE[tone].ask + ' 바꿔 써 주세요.', '뜻과 숫자·이름·날짜는 바꾸지 말고, 표현은 자연스럽게 다듬어 주세요.']
    .concat(keep.length ? [`이 낱말은 바꾸지 말고 그대로 두세요: ${keep.join(', ')}`] : [])
    .concat(['바꾼 글만 보여 주세요.', '', '글:', '"""', text, '"""']).join('\n');
}

if (typeof module !== 'undefined') module.exports = { convert, read, why, prompt, keepList, TONE, MAX };

if (typeof document !== 'undefined') (() => {
  const { $, copy } = window.lab;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = x => x.toLocaleString('ko-KR');
  const box = $('#txt'), err = $('#inErr'), out = $('#out'), ask = $('#ask'), run = $('#runBtn'), keepBox = $('#keep');
  const tone = () => (document.querySelector('input[name="tone"]:checked') || {}).value || 'polite';
  let lastText = '';

  function go(e) {
    const raw = box.value, w = why(raw), T = tone(), keep = keepList(keepBox.value);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    const t = raw.trim().slice(0, MAX);
    $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(t.length)}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)', T, keep);
    ask.hidden = !t || !/\p{L}/u.test(t);
    window.lab.line = '';
    if (w) { out.hidden = true; return box.focus(); }
    const r = convert(t, T, keep), long = raw.trim().length > MAX;
    lastText = r.text;
    $('#result').innerHTML = r.parts.map(p => p.k === 'chg' ? `<mark class="lab-chg"><span class="lab-sr">바꾼 곳: </span>${esc(p.t)}</mark>`
      : p.k === 'unsure' ? `<span class="lab-unsure"><span class="lab-sr">그대로 둔 곳: </span>${esc(p.t)}</span>`
      : p.k === 'keep' ? `<span class="lab-unsure"><span class="lab-sr">지킬 낱말이 있어 둔 곳: </span>${esc(p.t)}</span>` : esc(p.t)).join('');
    $('#kind').textContent = r.n.chg ? `끝맺음 ${fmt(r.n.chg)}곳을 ${TONE[T].label === '부드럽게' ? '존댓말' : TONE[T].label}로 바꿨어요.` : '바꿀 끝맺음을 찾지 못했어요.';
    $('#sum').textContent = [`넣은 글 ${fmt(t.length)}자` + (long ? ` (앞 ${fmt(MAX)}자까지만 봤어요)` : ''),
      r.n.unsure ? `확실하지 않아 그대로 둔 곳 ${fmt(r.n.unsure)}` : '', r.n.keep ? `지킬 낱말이 있어 둔 곳 ${fmt(r.n.keep)}` : ''].filter(Boolean).join(' · ');
    $('#more').textContent = T === 'soft' ? '여기서는 끝맺음만 존댓말로 바꿔요. 표현까지 부드럽게 다듬으려면 아래 챗GPT·클로드 문장을 써 보세요.'
      : '여기서는 문장 끝맺음만 바꾸고 낱말과 짜임은 그대로 둬요. 표현까지 바꾸려면 아래 챗GPT·클로드 문장을 써 보세요.';
    window.lab.line = `몽글비 AI 랩 문장 바꿔 쓰기로 글을 ${TONE[T].to} 바꿔 봤어요.`;
    out.hidden = false; $('#outDone').textContent = '';
    if (e) $('#out-h').focus();   // 단추로 돌렸을 때만 결과로 옮긴다(말투 바꿀 땐 커서를 둔다)
  }

  document.querySelectorAll('input[name="tone"]').forEach(r => r.addEventListener('change', () => { if (!out.hidden) go(); }));
  keepBox.addEventListener('change', () => { if (!out.hidden) go(); });
  run.addEventListener('click', go);
  $('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; out.hidden = true; ask.hidden = true; window.lab.line = ''; box.focus(); });
  $('#copyBtn').addEventListener('click', async () => {
    $('#outDone').textContent = (await copy(lastText)) ? '바꾼 글을 복사했어요.' : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
  });
  ask.addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    const okc = await copy(prompt(box.value.trim().slice(0, MAX), tone(), keepList(keepBox.value)));
    $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
})();
