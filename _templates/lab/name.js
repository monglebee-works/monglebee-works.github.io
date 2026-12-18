// 이름 짓기(회사·가게·앱): 세 길, 서버로 보내는 길은 없다.
// (1) 기기 안 규칙으로 이름 후보: 우리말 낱말 엮기, 줄임(넣은 말의 첫 글자들), 소리 맞추기. 낱말 꾸러미는 우리가 고른 우리말 낱말이다.
// (2) 크롬 글쓰기 기능(Writer)이 있으면 기기 안에서 후보를 더 받는다. (3) 없으면 챗GPT·클로드·제미나이 부탁 문장.
// 널리 알려진 상표·회사 이름은 넣은 낱말로도, 후보로도 내지 않는다. 상표 검색 결과는 가져오지 않고 키프리스로 보내기만 한다.
// make·why·prompt 는 node 에서도 돈다(_build/test_lab_name.js).
(() => {
const WHAT_MAX = 20, WORD_MAX = 8, WORDS = 3, SHOW = 8;
// 느낌 한 곳: 이름, 부탁 문장에 넣는 말, 엮을 우리말 낱말
const FEEL = {
  // 뜻이 바로 보이는 말만(지어낸 말·형용사 뿌리만 남은 말은 넣지 않는다)
  warm: { label: '따뜻한', ask: '따뜻하고 다정한', words: ['햇살', '다솜', '포근', '도담', '노을', '온기', '마루', '봄빛', '별빛', '꽃길'] },
  clean: { label: '깔끔한', ask: '깔끔하고 단정한', words: ['한결', '맑은', '가온', '결', '새벽', '고요', '하얀', '숲길', '물빛', '새길'] },
  fun: { label: '재미있는', ask: '재미있고 톡톡 튀는', words: ['콩', '퐁당', '톡톡', '몽실', '뚝딱', '방울', '꿀단지', '반짝', '깡충', '와글'] },
  trust: { label: '믿음직한', ask: '믿음직하고 든든한', words: ['든든', '한길', '참', '으뜸', '디딤돌', '기둥', '바른길', '믿음', '한빛', '우리'] },
};
// 하는 일 끝 낱말별로 이름 뒤에 붙일 말. 없으면 넣은 말 그대로. 앱은 뒤에 붙이지 않는다.
const TAIL = {
  빵집: ['빵집', '빵공방'], 베이커리: ['빵집', '빵공방'], 카페: ['카페', '찻집'], 찻집: ['찻집', '카페'], 학원: ['학원', '배움터'], 공부방: ['공부방', '배움터'],
  꽃집: ['꽃집', '꽃방'], 식당: ['식당', '밥집'], 밥집: ['밥집', '식당'], 미용실: ['미용실', '머리방'], 앱: [''], 어플: [''], 서비스: [''],
};
// 널리 알려진 상표·회사·인물 이름(일부). 넣은 낱말에 있으면 막고, 후보에 들면 뺀다. 대소문자·띄어쓰기·부호는 보지 않는다.
// shortcut: 손으로 고른 목록이라 다 막지는 못한다. 그래서 모든 후보에 상표 확인 안내를 붙인다.
// 상표로만 쓰이는 이름: 덩어리 앞부분이 같아도 막는다(롯데월드, 교촌치킨, 스타벅스카페)
const FAMOUS = ['롯데', '이마트', '홈플러스', '카카오', '네이버', '쿠팡', '배민', '배달의민족', '요기요', '당근마켓', '야놀자', '무신사', '마켓컬리', '다이소', '올리브영',
  '스타벅스', '이디야', '투썸', '메가커피', '빽다방', '컴포즈커피', '할리스', '파리바게뜨', '파리바게트', '뚜레쥬르', '성심당', '배스킨라빈스', '던킨', '맥도날드', '버거킹',
  '롯데리아', '맘스터치', '교촌', '굽네', 'bbq', 'bhc', '구글', 'google', '나이키', 'nike', '아디다스', '디즈니', '포켓몬', '뽀로로', '핑크퐁', '펭수', '카카오프렌즈', '춘식이',
  '신라면', '농심', '오뚜기', '빙그레', '참이슬', '처음처럼', '바나나맛우유', '메가스터디', '대성마이맥', '구몬',
  '삼성전자', '현대차', '현대자동차', '현대백화점', 'lg전자', '엘지전자', 'sk텔레콤', '에스케이텔레콤', '토스뱅크', '애플스토어', '신세계백화점', '교보문고'];
// 보통 낱말이기도 한 이름: 칸에 그 말 하나만 넣었을 때만 막는다(현대무용·현대 미술·토스트·애플파이·라인댄스·삼성동·blog 는 통과)
const COMMON = ['삼성', '현대', '엘지', 'lg', '에스케이', 'sk', '신세계', '라인', '토스', '애플', 'apple', '컬리', '설빙', '하이브', '와이지', '대교', '눈높이', '라이언', '컴포즈'];
// 받침이 있으면 a, 없으면 b(영문·숫자 끝은 받침 없는 쪽으로)
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? a : b; };
const flat = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
// 글 전체와 낱말 덩어리(띄어쓰기·부호로 나눔)를 본다. 「온라인」의 라인, 「blog」의 lg 처럼 낱말 속·뒤에 든 것은 막지 않는다.
const famous = s => {
  const parts = [flat(s)].concat(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  return FAMOUS.filter(f => parts.some(p => p.startsWith(f))).concat(COMMON.filter(f => parts[0] === f));   // parts[0] 은 글 전체
};
const SHORTABLE = /^[봄햇새참별꽃숲물한해달]/;   // 첫 글자만 떼어도 뜻이 서는 낱말(햇살→햇, 별빛→별)

const SYL = /^[가-힣]/;
const first = w => [...w][0] || '';
const cho = ch => SYL.test(ch) ? Math.floor((ch.charCodeAt(0) - 0xAC00) / 588) : -1;
const len = s => [...s.replace(/\s+/g, '')].length;   // 글자 수는 띄어쓰기를 빼고 센다
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const rot = (a, n) => a.slice(n % a.length).concat(a.slice(0, n % a.length));
const clean = s => (s || '').replace(/\s+/g, ' ').trim();
const wordList = s => [...new Set((s || '').split(/[,，、]/).map(x => x.replace(/\s+/g, '')).filter(Boolean))];

// 넣은 것을 살펴 막을 까닭을 돌려준다. 없으면 ''
function why(whatRaw, wordsRaw) {
  const what = clean(whatRaw), words = wordList(wordsRaw);
  if (!what) return { at: 'what', msg: '하는 일을 넣어 주세요. 예: 빵집, 카페, 앱, 학원' };
  if (!/\p{L}/u.test(what)) return { at: 'what', msg: '글자가 없어요. 이모지·기호만으로는 이름을 지을 수 없어요. 하는 일을 낱말로 넣어 주세요.' };
  if (len(what) > WHAT_MAX) return { at: 'what', msg: `하는 일은 ${WHAT_MAX}자 안으로 짧게 넣어 주세요. 예: 동네 빵집` };
  const fw = famous(what);
  if (fw.length) return { at: 'what', msg: `「${fw[0]}」처럼 널리 알려진 이름은 넣을 수 없어요. 하는 일만 넣어 주세요.` };
  if (words.length > WORDS) return { at: 'words', msg: `들어갔으면 하는 낱말은 세 개까지예요. 쉼표로 나눠 주세요.` };
  for (const w of words) {
    if (!/\p{L}/u.test(w)) return { at: 'words', msg: `「${w}」에는 글자가 없어요. 낱말로 넣어 주세요.` };
    if (len(w) > WORD_MAX) return { at: 'words', msg: `「${w}」${jo(w, '은', '는')} 너무 길어요. 낱말 하나는 ${WORD_MAX}자까지예요.` };
    const f = famous(w);
    if (f.length) return { at: 'words', msg: `「${f[0]}」처럼 널리 알려진 상표·회사 이름은 넣을 수 없어요. 다른 낱말을 써 주세요.` };
  }
  return null;
}

// 이름 후보: [{name, n 글자 수, way 만든 방법}]. 같은 것을 넣으면 늘 같은 후보가 나온다.
function make(whatRaw, feel = 'warm', wordsRaw = '') {
  const what = clean(whatRaw), words = wordList(wordsRaw).filter(w => !famous(w).length);
  const last = what.split(' ').at(-1), tails = TAIL[last] || [last], t0 = tails[0], t1 = tails[1] || t0;
  const fw = rot(FEEL[feel].words, hash(what + '|' + words.join(',') + '|' + feel));
  const u = words[0], out = [];
  const used = new Set();   // 한 목록에서 느낌 낱말은 한 번만(「햇살 빵집」과 「햇살 빵공방」이 같이 나오지 않게)
  const add = (name, way, ...fws) => {
    name = clean(name);
    if (!name || fws.some(w => used.has(w)) || out.some(x => flat(x.name) === flat(name))) return;
    fws.forEach(w => used.add(w)); out.push({ name, n: len(name), way });
  };
  const tail = (w, t) => t ? `${w} ${t}` : w;
  // 낱말 엮기(넣은 낱말만 덩그러니 남는 것은 이름이 아니라 빼고, 뒤에 붙일 말이 있을 때만 「낱말 하는 일」)
  add(tail(fw[0], t0), '낱말 엮기', fw[0]);
  if (u) { add(`${fw[1]}${u}`, '낱말 엮기', fw[1]); if (t1) add(`${u} ${t1}`, '낱말 엮기'); else add(`${u}${fw[2]}`, '낱말 엮기', fw[2]); }
  // 낱말 엮기: 첫 글자만 떼어도 뜻이 서는 느낌 낱말의 앞 글자 + 넣은 낱말(햇살+보리 → 햇보리)
  const long = fw.find(w => [...w].length >= 2 && SHORTABLE.test(w) && !used.has(w));
  if (long && u && [...u].length >= 2 && SYL.test(u)) add(`${first(long)}${u}`, '낱말 엮기', long);
  // 줄임: 넣은 낱말이 둘 넘으면 그 첫 글자들, 아니면 하는 일이 두 낱말 넘을 때 그 첫 글자들만 모은다(반찬 가게 → 반가, 하늘·바다 → 하바)
  const src = (words.length >= 2 ? words : what.split(' ')).slice(0, 3);
  if (src.length >= 2 && src.every(w => [...w].length >= 2 && SYL.test(w))) add(tail(src.map(first).join(''), words.length >= 2 ? t0 : ''), '줄임');
  add(tail(fw[2], t1), '낱말 엮기', fw[2]);
  if (words[1]) add(`${u}${words[1]}`, '낱말 엮기');
  // 소리 맞추기: 넣은 낱말(없으면 하는 일)과 첫소리가 같은 느낌 낱말을 앞에. 재미있는 느낌이면 한 글자 소리를 겹쳐 쓴다(콩콩·퐁퐁)
  const key = u || (t0 && SYL.test(t0) ? t0 : '');
  const same = key && fw.find(w => cho(first(w)) === cho(first(key)) && w !== key && !used.has(w));
  if (same) add(u ? `${same} ${u}` : tail(same, t0), '소리 맞추기', same);
  if (feel === 'fun') { const d = first(fw.find(w => w.length === 1) || '퐁'); add(tail(`${d}${d}${u || ''}`, u ? '' : t0), '소리 맞추기'); }
  // 느낌 낱말 둘 엮기는 한 번만
  add(/[은얀]$/.test(fw[6]) ? `${fw[6]} ${fw[7]}` : `${fw[6]}${fw[7]}`, '낱말 엮기', fw[6], fw[7]);   // 「맑은 가온」처럼 꾸미는 말 뒤는 띄운다
  add(tail(fw[8], t0), '낱말 엮기', fw[8]);
  if (!t0) add(/[은얀]$/.test(fw[3]) ? `${fw[3]} ${fw[4]}` : `${fw[3]}${fw[4]}`, '낱말 엮기', fw[3], fw[4]);
  for (let i = 1; out.length < 6 && i < fw.length; i++) add(tail(fw[i], i % 2 ? t1 : t0), '낱말 엮기', fw[i]);   // 넣은 낱말이 없어 적으면 느낌 낱말로 채운다
  return out.filter(x => !famous(x.name).length && x.n >= 2 && x.n <= 12).slice(0, SHOW);
}

function prompt(what, feel, wordsRaw = '') {
  const words = wordList(wordsRaw);
  return [`「${what}」의 이름 후보를 열 개 지어 주세요.`, `느낌은 ${FEEL[feel].ask} 쪽이면 좋겠어요.`]
    .concat(words.length ? [`이 낱말이 들어가거나 떠오르게 해 주세요: ${words.join(', ')}`] : [])
    .concat(['한글로 부르기 쉽게 2~6자 안팎으로 지어 주세요.', '이미 널리 알려진 상표·회사·가게 이름과 같거나 비슷한 이름은 빼 주세요.',
      '이름마다 뜻이나 떠오르는 느낌을 한 줄로 붙여 주세요.', '상표 등록 여부는 확인할 수 없으니 특허청 키프리스에서 따로 찾아봐야 한다고 끝에 한 줄 적어 주세요.']).join('\n');
}

const api = { make, why, prompt, famous, FEEL, FAMOUS, COMMON, SHORTABLE };
if (typeof module !== 'undefined') { module.exports = api; return; }

const { $, copy } = window.lab;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KIPRIS = 'https://www.kipris.or.kr/khome/search/searchResult.do?tab=trademark';
const WAIT = window.__labWait || 15000;   // 모델 받기 소식이 이만큼 없으면 멈춘 것으로 본다
const whatBox = $('#what'), wordsBox = $('#words'), out = $('#out');
const feel = () => (document.querySelector('input[name="feel"]:checked') || {}).value || 'warm';
const fill = () => { $('#askText').textContent = prompt(clean(whatBox.value) || '(하는 일)', feel(), wordsBox.value); };
const mark = w => {
  $('#whatErr').textContent = w && w.at === 'what' ? w.msg : ''; $('#wordsErr').textContent = w && w.at === 'words' ? w.msg : '';
  whatBox.setAttribute('aria-invalid', w && w.at === 'what' ? 'true' : 'false'); wordsBox.setAttribute('aria-invalid', w && w.at === 'words' ? 'true' : 'false');
};

// 크롬 글쓰기 기능: 받으면 'available'·'downloadable'·'downloading', 아니면 ''. 2초 넘게 답이 없으면 ''.
const OPT = { tone: 'neutral', format: 'plain-text', length: 'short', expectedInputLanguages: ['ko'], outputLanguage: 'ko' };
let st = '';
async function showAi() {
  try { st = 'Writer' in self ? String(await Promise.race([Writer.availability(OPT), new Promise(ok => setTimeout(() => ok(''), 2000))])) : ''; } catch { st = ''; }
  $('#ai').hidden = !st || st === 'unavailable';
  $('#aiNote').textContent = st === 'available' ? '이 크롬에 글쓰기 모델이 있어요. 넣은 말이 기기 밖으로 나가지 않아요.' : '처음 한 번 크롬이 글쓰기 모델을 받아요. 크기가 커서 와이파이에서 쓰는 걸 권해요.';
}

function go(e) {
  const w = why(whatBox.value, wordsBox.value); mark(w); fill();
  window.lab.line = '';
  if (w) { out.hidden = true; return (w.at === 'what' ? whatBox : wordsBox).focus(); }
  const list = make(whatBox.value, feel(), wordsBox.value);
  $('#sum').textContent = `이름 후보 ${list.length}개 · ${FEEL[feel()].label} 느낌 · 글자 수는 띄어쓰기를 빼고 셌어요.`;
  $('#list').innerHTML = list.map(x => `<li class="lab-ti-row lab-nm"><span class="lab-ti-t">${esc(x.name)}</span><span class="lab-ti-n">${x.n}자</span>`
    + `<button type="button" class="lab-mini" data-copy="${esc(x.name)}" aria-label="「${esc(x.name)}」 복사">복사</button>`
    + `<button type="button" class="lab-mini" data-tm="${esc(x.name)}" aria-label="「${esc(x.name)}」 복사하고 키프리스 상표 검색 열기">상표 찾기</button>`
    + `<span class="lab-nm-way">${x.way}</span></li>`).join('');   // 상표 확인 안내는 목록 위 알림에 한 번만
  $('#say').textContent = ''; $('#aiSay').textContent = ''; $('#aiResult').textContent = ''; $('#askSay').textContent = '';
  out.hidden = false;
  window.lab.line = `몽글비 AI 랩 이름 짓기로 ${FEEL[feel()].label} 느낌의 이름 후보를 만들어 봤어요.`;   // 넣은 말은 담지 않는다
  if (e) { $('#out-h').focus({ preventScroll: true }); $('#out-h').scrollIntoView({ block: 'start' }); }
}

async function more() {
  const b = $('#aiBtn'), say = $('#aiSay'), res = $('#aiResult');
  b.disabled = true; res.textContent = '';
  say.textContent = st === 'available' ? '크롬이 이름을 짓는 중이에요.' : '글쓰기 모델을 받을 준비를 하는 중이에요.';
  let wr;
  try {
    // 받기가 시작되지 않으면 create()가 끝나지 않으므로, 진행 소식마다 다시 재는 시간 제한을 둔다
    wr = await new Promise((yes, no) => {
      let dog, late = false;
      const arm = () => { clearTimeout(dog); dog = setTimeout(() => { late = true; no(Object.assign(new Error('late'), { name: 'TimeoutError' })); }, WAIT); };
      arm();
      Writer.create({ ...OPT, monitor(m) { m.addEventListener('downloadprogress', e => { arm(); say.textContent = `글쓰기 모델을 받는 중이에요 ${Math.round((e.loaded || 0) * 100)}%`; }); } })
        .then(v => { clearTimeout(dog); if (late) { try { v.destroy(); } catch {} } else yes(v); }, e => { clearTimeout(dog); no(e); });
    });
    say.textContent = '크롬이 이름을 짓는 중이에요.';
    // 알려진 이름이 섞이면 그 줄은 빼고 보여 준다
    const lines = (await wr.write(prompt(clean(whatBox.value), feel(), wordsBox.value))).split('\n').map(x => x.trim()).filter(Boolean);
    const keep = lines.filter(x => !famous(x).length);
    res.textContent = keep.join('\n');
    say.textContent = '크롬이 이 기기 안에서 지었어요.' + (keep.length < lines.length ? ` 널리 알려진 이름이 든 ${lines.length - keep.length}줄은 뺐어요.` : '');
  } catch (e) {
    say.textContent = e && e.name === 'TimeoutError' ? '크롬이 글쓰기 모델을 받지 못하고 있어요. 아래 부탁 문장을 챗GPT·클로드·제미나이에 붙여 넣어 주세요.'
      : e && e.name === 'NotAllowedError' ? '크롬이 이 기기에서 글쓰기를 허락하지 않았어요. 아래 부탁 문장을 써 주세요.'
      : '크롬으로 이름을 짓지 못했어요. 아래 부탁 문장을 챗GPT·클로드·제미나이에 붙여 넣어 주세요.';
  } finally { b.disabled = false; try { wr && wr.destroy(); } catch {} }
}

$('#runBtn').addEventListener('click', go);
document.querySelectorAll('input[name="feel"]').forEach(x => x.addEventListener('change', () => { if (!out.hidden) go(); else fill(); }));
[whatBox, wordsBox].forEach(x => x.addEventListener('input', fill));
$('#clearBtn').addEventListener('click', () => { whatBox.value = ''; wordsBox.value = ''; mark(null); out.hidden = true; $('#askSay').textContent = ''; window.lab.line = ''; fill(); whatBox.focus(); });
$('#list').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const name = b.dataset.copy || b.dataset.tm, okc = await copy(name);
  if (b.dataset.tm) window.open(KIPRIS, '_blank', 'noopener');
  $('#say').textContent = !okc ? '복사하지 못했어요. 이름을 길게 눌러 복사해 주세요.'
    : b.dataset.tm ? `「${name}」${jo(name, '을', '를')} 복사했어요. 새로 열린 키프리스 상표 검색칸에 붙여 넣어 주세요.` : `「${name}」${jo(name, '을', '를')} 복사했어요.`;
});
$('#aiBtn').addEventListener('click', more);
$('#ask').addEventListener('click', async e => {
  const b = e.target.closest('[data-ask]'); if (!b) return;
  const w = why(whatBox.value, wordsBox.value); mark(w);
  if (w) { $('#askSay').textContent = '위 칸을 먼저 고쳐 주세요.'; return (w.at === 'what' ? whatBox : wordsBox).focus(); }
  const okc = await copy(prompt(clean(whatBox.value), feel(), wordsBox.value));
  $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
  if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
});
fill(); showAi();
})();
