// 문장 바꿔 쓰기: 두 길. (1) 기기 안 「끝맺음 바꾸기」: 문장 끝 낱말만 보고 -니다 / -요 / 반말(-어) 를 바꾼다.
// 확실히 아는 꼴(받침 ㅆ 낱말, 이다, 아래 활용 표)만 바꾸고, 모르면 손대지 않고 「그대로 둔 곳」으로 표시한다.
// (2) 챗GPT·클로드에 붙여 넣을 바꿔 쓰기 부탁 문장(고른 말투·지킬 낱말을 넣음). 서버로 보내는 길은 없다.
// convert 는 node 에서도 돈다(_build/test_lab_rewrite.js).
const MAX = 20000, MIN = 3;
// 말투 고르기 한 곳: 기기 안에서 맞출 끝맺음(f 합쇼체 -습니다, y 해요체 -어요, c 해체 -어), 부탁 문장, 알려 주기 한 줄
const TONE = {
  yo: { label: '-요 말투', style: 'y', ask: '-요로 끝나는 부드러운 존댓말로' },
  nida: { label: '-니다 말투', style: 'f', ask: '-니다로 끝나는 격식 있는 존댓말(회사·공지에 쓰는 말투)로' },
  casual: { label: '반말', style: 'c', ask: '친구에게 하듯 반말로' },
};

// 한글 낱자 다루기
const code = ch => ch.charCodeAt(0) - 0xAC00;
const jong = ch => { const n = code(ch); return n >= 0 && n < 11172 ? n % 28 : -1; };
const jung = ch => Math.floor(code(ch) / 28) % 21;   // 홀소리 번호: ㅏ0 ㅐ1 ㅑ2 ㅓ4 ㅕ6 ㅗ8 ㅘ9 ㅙ10 ㅚ11 ㅛ12 ㅜ13 ㅝ14 ㅟ16 ㅡ18 ㅣ20
const cho = ch => Math.floor(code(ch) / 588);
const mk = (c, v, j = 0) => String.fromCharCode(0xAC00 + (c * 21 + v) * 28 + j);
const setJong = (ch, j) => mk(cho(ch), jung(ch), j);
const SS = 20, LL = 8, NN = 4, BB = 17, HH = 27, DD = 7;   // 받침 번호: ㅆ ㄹ ㄴ ㅂ ㅎ ㄷ
const bright = ch => [0, 2, 8].includes(jung(ch));   // ㅏ·ㅑ·ㅗ 뒤는 -아, 나머지는 -어

// 활용 표: 표준국어대사전 활용형을 따르는 흔한 움직씨·그림씨. 「낱말/붙임표」 붙임표:
//  a 그림씨(시키는 말이 될 수 없음)  x 움직씨지만 시키는 말로 안 쓰임(열리다·들리다)  → 해요 꼴을 -습니다로 바꿔도 뜻이 같다
//  b ㅂ불규칙(덥다→더워요)  d ㄷ불규칙(듣다→들어요)  s ㅅ불규칙(짓다→지어요)  h ㅎ불규칙(그렇다→그래요)  u 「르」인데 으규칙(따르다→따라요)  n 해라체 꼴은 읽지 않음
// 두 낱말이 같은 꼴이 되면(삽니다 = 사다·살다, 들어요 = 듣다·들다) 그 꼴은 바꾸지 않는다(아래 SURF 의 겹침 검사).
const WORDS = `가다 오다 보다 주다 두다 서다 자다 사다 타다 차다 나다 내다 켜다 펴다 만나다 보내다 지나다 건너다 끝나다/x 바라다/x
배우다 바꾸다 나누다 키우다 비우다 세우다 싸우다 피우다 추다 마시다 기다리다 열리다/x 걸리다/x 내리다 버리다 드리다 지키다 시키다 다니다 고치다
가르치다 느끼다 생기다/x 던지다 붙이다 보이다/x 줄이다 움직이다 끓이다 쓰이다/x 놓이다/x 쌓이다/x 모이다 들리다/x 알리다 올리다 늘리다 빌리다 살리다
달리다 그리다 부치다 맡기다 남기다 옮기다 숨기다 웃기다 넘기다 바뀌다/x 쉬다 뛰다 쓰다 크다/a 끄다 뜨다 모으다 따르다/u 바쁘다/a 아프다/a 기쁘다/a
슬프다/a 나쁘다/a 예쁘다/a 고프다/a 모르다/x 다르다/a 빠르다/a 부르다 고르다 오르다 자르다 흐르다/x 마르다/x 바르다 누르다 서두르다 기르다
먹다 읽다 받다 찾다 앉다 닫다 믿다 웃다 입다 잡다 씻다 적다 붙다 남다 넣다 놓다 찍다 잃다 맞다 막다 닦다 묶다 섞다 깎다 쌓다 끓다 감다 갚다 얻다 접다 늦다/a
좋다/a 많다/a 같다/a 괜찮다/a 없다/a 싫다/a 넓다/a 작다/a 높다/a 낮다/a 깊다/a 짧다/a 밝다/a 맑다/a 젊다/a 얇다/a 짜다 싸다 비싸다/a 차갑다/ab
열다 만들다 살다 알다/n 놀다 팔다/n 길다/a 멀다/a 힘들다/a 들다 울다 불다 풀다 밀다 끌다 달다 벌다 이끌다 떨다
덥다/ab 춥다/ab 어렵다/ab 쉽다/ab 무섭다/ab 가볍다/ab 무겁다/ab 반갑다/ab 고맙다/ab 즐겁다/ab 아름답다/ab 귀엽다/ab 맵다/ab 가깝다/ab 눕다/b 돕다/b
듣다/d  싣다/d 깨닫다/d 짓다/s 낫다/s 잇다/s 붓다/s 그렇다/ah 이렇다/ah 저렇다/ah 어떻다/ah 빨갛다/ah 파랗다/ah 하얗다/ah 까맣다/ah`.split(/\s+/);

// 낱말 하나 → {f 합쇼 줄기(+다/까), y 해요, c 해, plain 해라체 꼴들}
function conj(word) {
  const [dict, tag = ''] = word.split('/'), st = dict.slice(0, -1), L = st.at(-1), head = st.slice(0, -1), J = jong(L), V = jung(L);
  const prev = head.at(-1);
  let c;
  if (tag.includes('b')) c = head + setJong(L, 0) + (/^[돕곱]$/.test(L) ? '와' : '워');   // 돕다→도와, 덥다→더워
  else if (tag.includes('d')) c = head + setJong(L, LL) + (bright(L) ? '아' : '어');   // 듣다→들어
  else if (tag.includes('s')) c = head + setJong(L, 0) + (bright(L) ? '아' : '어');   // 짓다→지어
  else if (tag.includes('h')) c = head + mk(cho(L), V === 2 ? 3 : 1);   // 그렇다→그래, 하얗다→하얘
  else if (J > 0) c = st + (bright(L) ? '아' : '어');   // 먹어, 놀아, 만들어
  else if ([0, 1, 4, 5, 6, 3, 7].includes(V)) c = st;   // 가→가, 보내→보내, 서→서, 켜→켜
  else if (V === 8) c = head + mk(cho(L), 9);   // 보→봐
  else if (V === 13) c = head + mk(cho(L), 14);   // 주→줘
  else if (V === 20) c = head + mk(cho(L), 6);   // 리→려, 이→여
  else if (V === 16) c = st + '어';   // 쉬→쉬어
  else if (V === 18 && L === '르' && !tag.includes('u')) c = head.slice(0, -1) + setJong(prev, LL) + (bright(prev) ? '라' : '러');   // 모르→몰라
  else if (V === 18) c = head + mk(cho(L), prev && bright(prev) ? 0 : 4);   // 쓰→써, 아프→아파, 따르→따라
  else return null;
  const f = J === 0 || J === LL ? head + setJong(L, BB) + '니' : st + '습니';   // 갑니, 엽니(열다), 먹습니
  const verb = !tag.includes('a');
  const plain = tag.includes('n') ? [] : [verb ? (J === 0 || J === LL ? head + setJong(L, NN) + '다' : st + '는다') : dict];
  return { f, y: c + '요', c, plain, adj: tag.includes('a') || tag.includes('x'), one: st.length === 1, noYC: st.length === 1 && c === st };
}
const ENTRIES = [
  { f: '합니', y: '해요', c: '해', plain: ['한다', '하다'] }, { f: '됩니', y: '돼요', c: '돼', plain: ['된다', '되다'], adj: true },
  { f: '아닙니', y: '아니에요', c: '아니야', plain: ['아니다'], adj: true }, { f: '겁니', y: '거예요', c: '거야', plain: ['거다'], adj: true },
  // 그러다·이러다·저러다는 그렇다·이렇다·저렇다와 해요 꼴(그래요)이 같아, 넣어 두면 그 꼴은 겹침으로 바꾸지 않는다
  { f: '그럽니', y: '그래요', c: '그래', plain: ['그런다'] }, { f: '이럽니', y: '이래요', c: '이래', plain: ['이런다'] }, { f: '저럽니', y: '저래요', c: '저래', plain: ['저런다'] },
].concat(WORDS.filter(Boolean).map(conj).filter(Boolean));
const HAE_NOUN = new Set(['해', '올해', '새해', '지난해', '피해', '손해', '오해', '이해', '방해', '재해', '수해', '폐해', '견해', '위해', '대해', '독해']);   // 「해」로 끝나는 이름씨

const SURF = new Map();   // 끝말 → [{e, style}]
const add = (k, v) => SURF.set(k, (SURF.get(k) || []).concat(v));
for (const e of ENTRIES) {
  add(e.f + '다', { e, style: 'f' }); add(e.f + '까', { e, style: 'f' });
  if (!e.noYC) { add(e.y, { e, style: 'y' }); add(e.c, { e, style: 'c' }); }
  e.plain.forEach(p => add(p, { e, style: 'p' }));
}
const SURFS = [...SURF.keys()].sort((a, b) => b.length - a.length);
// 한 글자 줄기 앞에 붙어도 되는 말: 「-아/-어」 이음(도와줍니다·나갑니다·들어옵니다·알려줍니다). 「싸웁니다」가 「울다」로 읽히지 않게 좁게 둔다
const linkA = ch => '아어와워여해져려쳐녀나써봐줘셔켜겨'.includes(ch);
// 받침 있는 흔한 이름씨 끝(「입니다·이야·이다」 앞). 「보이다·줄이다·움직이다」 같은 움직씨와 헷갈리지 않는 것만
const SAFE_N = /(것|때문|뿐|중|예정|계획|생각|사람|마음|사실|목적|방법|모습|시간|이름|부분|상황|말|일|날|곳|점|덕분|탓|편|번|년|명|원|분|건|약속|준비|시작|소식|결정|선물|질문|답|집|밤|봄|여름|겨울|가을|물|밥|책|돈|힘|생|님|실|장|관|방|국|품|업|정|감|심|력|성|문|학|금|권|층|역|동|산|강|은행|공책|연필|가방|음식|운동|공부|친구들|사진|영화|음악|노래방|주말|오늘|내일|어제|이번|지금|처음|마지막|전화|병원|시장|공원|식당|휴일|선생님)$/;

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
  const noun = n => jong(n.at(-1)) > 0 ? SAFE_N.test(n) : jong(n.at(-1)) === 0 && n.length >= 2 && ![8, 18].includes(jung(n.at(-1))) && !/(설레|헤매|메|개)$/.test(n);   // 설레입니다·헤매입니다는 움직씨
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
// 문장 끝 낱말마다 {w 낱말, at 자리, q 물음, end 마침표류가 있는지}. 문장 다듬기도 같이 쓴다.
function* ends(text) {
  for (const m of text.matchAll(END)) yield { w: m[1], at: m.index, q: m[4] === '?', end: /[.!?…]/.test(m[4]) || /[~ㅋㅎㅠㅜ^]|\p{Extended_Pictographic}/u.test(m[3]) };
}
// read 로 읽은 끝맺음을 고른 꼴(f·y·c)로. 바꿀 수 없으면 null(시키는 말일 수 있는 것은 -습니다로 안 바꿈)
function endTo(r, target, q) {
  if (r.forms[target] == null || (target === 'f' && (r.style === 'y' || r.style === 'c') && !r.okF && !q)) return null;
  return r.pre + r.forms[target] + (target === 'f' ? (q ? '까' : '다') : '');
}

function convert(text, tone, keep = []) {
  const target = TONE[tone].style, parts = [], n = { chg: 0, unsure: 0, keep: 0 };
  let last = 0;
  for (const { w, at, q, end } of ends(text)) {
    let k = '', out = w, to;
    if (keep.some(x => w.includes(x))) k = 'keep';
    else {
      const r = read(w, end);
      if (r && (r.style === target || (target === 'c' && r.style === 'p'))) k = '';
      else if (r && (to = endTo(r, target, q)) != null) { out = to; k = out === w ? '' : 'chg'; } else if (!r && target === 'c' && /요$/.test(w) && w.length > 1 && !/(세요|셔요|에요|예요)$/.test(w)) { out = w.slice(0, -1); k = 'chg'; }   // 해요체 → 해체: 끝의 요만 뗀다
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

function prompt(text, tone, keep = [], soft = false) {
  return ['아래 글을 ' + TONE[tone].ask + ' 바꿔 써 주세요.', '뜻과 숫자·이름·날짜는 바꾸지 말고, 표현은 ' + (soft ? '부드럽고 상냥하게' : '자연스럽게') + ' 다듬어 주세요.']
    .concat(keep.length ? [`이 낱말은 바꾸지 말고 그대로 두세요: ${keep.join(', ')}`] : [])
    .concat(['바꾼 글만 보여 주세요.', '', '글:', '"""', text, '"""']).join('\n');
}

if (typeof module !== 'undefined') module.exports = { convert, read, ends, endTo, why, prompt, keepList, TONE, MAX };
if (typeof self !== 'undefined') self.labRewrite = { read, ends, endTo };   // 문장 다듬기 쪽이 끝맺음 읽기를 같이 쓴다

if (typeof document !== 'undefined' && document.getElementById('keep')) (() => {
  const { $, copy } = window.lab;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = x => x.toLocaleString('ko-KR');
  const box = $('#txt'), err = $('#inErr'), out = $('#out'), ask = $('#ask'), run = $('#runBtn'), keepBox = $('#keep');
  const tone = () => (document.querySelector('input[name="tone"]:checked') || {}).value || 'yo';
  const soft = () => $('#soft').checked;
  let lastText = '';

  function go(e) {
    const raw = box.value, w = why(raw), T = tone(), keep = keepList(keepBox.value);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    const t = raw.trim().slice(0, MAX);
    $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(t.length)}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)', T, keep, soft());
    ask.hidden = !t || !/\p{L}/u.test(t);
    window.lab.line = '';
    if (w) { out.hidden = true; return box.focus(); }
    const r = convert(t, T, keep), long = raw.trim().length > MAX;
    lastText = r.text;
    $('#result').innerHTML = r.parts.map(p => p.k === 'chg' ? `<mark class="lab-chg"><span class="lab-sr">바꾼 곳: </span>${esc(p.t)}</mark>`
      : p.k === 'unsure' ? `<span class="lab-unsure"><span class="lab-sr">그대로 둔 곳: </span>${esc(p.t)}</span>`
      : p.k === 'keep' ? `<span class="lab-unsure"><span class="lab-sr">지킬 낱말이 있어 둔 곳: </span>${esc(p.t)}</span>` : esc(p.t)).join('');
    $('#kind').textContent = r.n.chg ? `끝맺음 ${fmt(r.n.chg)}곳을 ${TONE[T].label.replace('-', '-\u2060')}로 바꿨어요.` : '바꿀 끝맺음을 찾지 못했어요.';   // 글잇개(u2060): 「-」 뒤에서 줄이 갈리지 않게
    $('#sum').textContent = [`넣은 글 ${fmt(t.length)}자` + (long ? ` (앞 ${fmt(MAX)}자까지만 봤어요)` : ''),
      r.n.unsure ? `확실하지 않아 그대로 둔 곳 ${fmt(r.n.unsure)}` : '', r.n.keep ? `지킬 낱말이 있어 둔 곳 ${fmt(r.n.keep)}` : ''].filter(Boolean).join(' · ');
    $('#more').textContent = '여기서는 문장 끝맺음만 바꾸고 낱말과 짜임은 그대로 둬요. 표현까지 바꾸려면 아래 챗GPT·클로드 문장을 써 보세요.';
    window.lab.line = `몽글비 AI 랩 문장 바꿔 쓰기로 글을 ${TONE[T].label}로 바꿔 봤어요.`;
    out.hidden = false; $('#outDone').textContent = '';
    if (e) $('#out-h').focus();   // 단추로 돌렸을 때만 결과로 옮긴다(말투 바꿀 땐 커서를 둔다)
  }

  document.querySelectorAll('input[name="tone"]').forEach(r => r.addEventListener('change', () => { if (!out.hidden) go(); }));
  keepBox.addEventListener('change', () => { if (!out.hidden) go(); });
  $('#soft').addEventListener('change', () => { $('#askText').textContent = prompt(box.value.trim() ? `(넣은 글 ${fmt(box.value.trim().slice(0, MAX).length)}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)', tone(), keepList(keepBox.value), soft()); });
  run.addEventListener('click', go);
  $('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; out.hidden = true; ask.hidden = true; window.lab.line = ''; box.focus(); });
  $('#copyBtn').addEventListener('click', async () => {
    $('#outDone').textContent = (await copy(lastText)) ? '바꾼 글을 복사했어요.' : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
  });
  ask.addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    const okc = await copy(prompt(box.value.trim().slice(0, MAX), tone(), keepList(keepBox.value), soft()));
    $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
})();
