// 번역: 두 길. (가) 크롬 정식 번역 기능(Translator·LanguageDetector, 크롬 138부터)이 있으면 이 기기 안에서 번역한다.
// (나) 없으면(대부분의 브라우저) 챗GPT·클로드·제미나이에 붙여 넣을 번역 부탁 문장을 만든다. 서버 번역은 쓰지 않는다.
// guess·why·prompt 는 node 에서도 돈다(_build/test_lab_translate.js).
const MAX = 10000, MIN = 2;
// 언어 한 곳: 이름, 크롬 언어 코드, 말투 고르기를 부탁 문장에 옮기는 말
const LANG = {
  ko: { name: '한국어', polite: '존댓말(-요 말투)로', casual: '반말로' },
  en: { name: '영어', polite: '정중한 말투로', casual: '편한 말투로' },
  ja: { name: '일본어', polite: '정중한 말투(です・ます)로', casual: '편한 말투(반말)로' },
  vi: { name: '베트남어', polite: '정중한 말투로', casual: '편한 말투로' },
  zh: { name: '중국어(간체)', polite: '정중한 말투로', casual: '편한 말투로' },
};
const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi;

// 글자 모양으로 언어 알아내기(크롬 언어 알아내기가 없을 때). 다섯 언어만 보고, 모르면 ''.
function guess(t) {
  const n = re => (t.match(re) || []).length;
  const ko = n(/[가-힣ㄱ-ㅎㅏ-ㅣ]/g), kana = n(/[぀-ヿ]/g), han = n(/[一-鿿]/g), vi = n(VI), lat = n(/[a-z]/gi);
  if (kana) return 'ja';   // 가나가 있으면 일본어(한자가 섞여도)
  // 한글 한 글자·한자 한 글자는 라틴 글자 두세 개 몫이라 무게를 준다(「오늘 meeting 은 3시예요」는 한국어)
  if (ko && ko >= han && ko * 3 >= lat) return 'ko';
  if (han && han * 3 >= lat) return 'zh';
  if (vi && vi * 20 >= lat) return 'vi';   // 베트남어 성조 글자가 라틴 글자 스무 개에 하나 넘게
  if (lat) return 'en';
  return '';
}

function why(raw, from, to) {
  const t = (raw || '').trim();
  if (!t) return '번역할 글을 넣어 주세요.';
  if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 번역할 수 없어요. 문장을 넣어 주세요.';
  if ([...t.replace(/\s+/g, '')].length < MIN) return `${MIN}자 이상 넣어 주세요.`;
  if (!from) return '한국어·영어·일본어·베트남어·중국어 글만 알아볼 수 있어요. 원문 언어를 직접 골라 주세요.';
  if (from === to) return `원문과 옮길 언어가 둘 다 ${LANG[to].name}예요. 옮길 언어를 바꾸거나, 원문 언어가 다르면 직접 골라 주세요.`;
  return '';
}

// 챗GPT·클로드·제미나이에 붙여 넣을 부탁 문장. from 이 '' 이면 원문 언어는 AI가 알아서 본다.
function prompt(text, from, to, tone) {
  return [`아래 ${from ? LANG[from].name + ' ' : ''}글을 ${LANG[to].name}로 번역해 주세요.`,
    `${LANG[to].name} 문장은 ${LANG[to][tone]} 써 주세요.`,
    '사람 이름·가게 이름·상품 이름 같은 고유 이름은 바꾸지 말고 그대로 두세요.',
    '숫자·날짜·단위는 원문대로 옮기고, 원문에 없는 내용은 넣지 마세요.',
    '번역한 글만 보여 주세요.', '', '글:', '"""', text, '"""'].join('\n');
}

if (typeof module !== 'undefined') module.exports = { guess, why, prompt, LANG, MAX };

if (typeof document !== 'undefined') (() => {
  const { $, copy } = window.lab;
  const fmt = x => x.toLocaleString('ko-KR');
  const box = $('#txt'), err = $('#inErr'), fromSel = $('#from'), toSel = $('#to'), out = $('#out'), run = $('#runBtn');
  const tone = () => (document.querySelector('input[name="tone"]:checked') || {}).value || 'polite';
  const hasT = 'Translator' in self, hasD = 'LanguageDetector' in self;
  let found = '';   // 자동일 때 알아낸 원문 언어

  // 크롬 번역 기능: 이 짝을 받으면 'available'·'downloadable'·'downloading', 아니면 ''. 어떤 오류도 ''.
  async function tState(from, to) {
    // 크롬이 답을 안 주고 멈출 때가 있어(시험 중 확인) 2초 넘으면 '없음'으로 본다
    try { return hasT && from && to ? String(await Promise.race([Translator.availability({ sourceLanguage: from, targetLanguage: to }), new Promise(r => setTimeout(() => r(''), 2000))])) : ''; } catch { return ''; }
  }
  async function detect(t) {
    if (hasD) {
      try {
        // 모델이 이미 있을 때만 쓴다: 없으면 create()가 모르게 내려받기를 시작한다
        if (await Promise.race([LanguageDetector.availability(), new Promise(r => setTimeout(() => r(''), 2000))]) !== 'available') return guess(t);
        const d = await LanguageDetector.create(), r = await d.detect(t); d.destroy && d.destroy();
        const top = r && r[0];
        if (top && LANG[top.detectedLanguage] && top.confidence >= 0.5) return top.detectedLanguage;
      } catch {}
    }
    return guess(t);
  }
  const from = () => fromSel.value === 'auto' ? found : fromSel.value;

  // 원문 언어가 정해지면 옮길 언어 기본값: 한국어가 아니면 한국어로, 한국어면 지금 고른 것(같으면 영어)
  function fitTo() {
    const f = from(); if (!f) return;
    if (f !== 'ko' && toSel.dataset.touched !== '1') toSel.value = 'ko';
    if (f === 'ko' && toSel.value === 'ko') toSel.value = 'en';
  }

  // 늦게 끝난 앞 호출이 새 표시를 덮지 않게 순번을 본다
  let seq = 0, ready = Promise.resolve(), timer = 0, lastSt = '';
  const WAIT = window.__labWait || 15000;   // 모델 받기 소식이 이만큼 없으면 멈춘 것으로 본다(시험은 짧게 바꿔 씀)
  const upd = () => (ready = refresh());
  async function refresh() {
    const n = ++seq, t = box.value.trim().slice(0, MAX);
    if (fromSel.value === 'auto') {
      const f = t ? await detect(t) : '';
      if (n !== seq) return;
      found = f;
      $('#found').textContent = t ? (found ? `알아낸 원문 언어: ${LANG[found].name}` : '원문 언어를 알아보지 못했어요. 직접 골라 주세요.') : '';
    } else $('#found').textContent = '';
    fitTo();
    $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(t.length)}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)', from(), toSel.value, tone());
    // 기기 안 번역 안내: 이 짝을 크롬이 받을 때만 보인다
    const st = await tState(from(), toSel.value), sec = $('#chrome');
    if (n !== seq) return;
    lastSt = st; sec.hidden = !st || st === 'unavailable';
    $('#chromeNote').textContent = st === 'available' ? '이 크롬에 이 언어 짝의 번역 모델이 있어요. 글이 기기 밖으로 나가지 않아요.'
      : `처음 한 번 크롬이 ${from() ? LANG[from()].name : ''}→${LANG[toSel.value].name} 번역 모델을 받아요. 크기가 커서 와이파이에서 쓰는 걸 권해요.`;
    run.textContent = sec.hidden ? '번역 부탁 문장 복사' : '이 기기에서 번역';
  }

  // 크롬은 누른 직후에만 모델 받기를 허락하므로 새로 묻지 않고, 쳐 둔 글이 있을 때만 다시 본다
  async function settle() { if (timer) { clearTimeout(timer); timer = 0; upd(); } await ready; }
  const cutNote = raw => raw.trim().length > MAX ? ` 앞 ${fmt(MAX)}자까지만 넣었어요.` : '';

  async function go() {
    await settle();
    const raw = box.value, w = why(raw, from(), toSel.value);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    window.lab.line = '';
    if (w) { out.hidden = true; return box.focus(); }
    const t = raw.trim().slice(0, MAX), long = raw.trim().length > MAX, say = $('#say'), res = $('#result');
    $('#sum').textContent = `${LANG[from()].name} → ${LANG[toSel.value].name} · 넣은 글 ${fmt(t.length)}자` + (long ? ` (앞 ${fmt(MAX)}자까지만 옮겨요)` : '');
    res.textContent = ''; $('#outDone').textContent = '';
    window.lab.line = `몽글비 AI 랩 번역으로 ${LANG[from()].name} 글을 ${LANG[toSel.value].name}로 옮겨 봤어요.`;
    if ($('#chrome').hidden) {
      // 번역이 없으니 결과 칸은 열지 않고 부탁 칸에서 알린다
      out.hidden = true;
      const okc = await copy(prompt(t, from(), toSel.value, tone()));
      $('#askSay').textContent = (okc ? '번역 부탁 문장을 복사했어요. 아래 챗GPT·클로드·제미나이 단추로 열고 입력칸에 붙여 넣어 주세요.'
        : '복사하지 못했어요. 아래 부탁 문장을 길게 눌러 복사해 주세요.') + cutNote(raw);
      // 제목에 초점, 화면은 복사 안내가 보이는 곳까지
      // 키 작은 화면에서 둘 다 안 들어가면 안내 쪽을 보인다(초점은 제목, 화면 읽기는 안내를 읽음)
      const h = $('#ask-h'), sy = $('#askSay'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' });
      if (sy.getBoundingClientRect().bottom > innerHeight) sy.scrollIntoView({ block: 'end' });
      return;
    }
    out.hidden = false;
    run.disabled = true; say.textContent = lastSt === 'available' ? '크롬이 번역하는 중이에요.' : '번역 모델을 받을 준비를 하는 중이에요.';
    let tr;
    try {
      // 받기가 시작되지 않으면 create()가 끝나지 않으므로, 진행 소식마다 다시 재는 시간 제한을 둔다
      tr = await new Promise((ok, no) => {
        let dog, late = false;
        const arm = () => { clearTimeout(dog); dog = setTimeout(() => { late = true; no(Object.assign(new Error('late'), { name: 'TimeoutError' })); }, WAIT); };
        arm();
        Translator.create({ sourceLanguage: from(), targetLanguage: toSel.value, monitor(m) { m.addEventListener('downloadprogress', e => { arm(); say.textContent = `번역 모델을 받는 중이에요 ${Math.round((e.loaded || 0) * 100)}%`; }); } })
          .then(v => { clearTimeout(dog); if (late) { try { v.destroy(); } catch {} } else ok(v); }, e => { clearTimeout(dog); no(e); });
      });
      say.textContent = '크롬이 번역하는 중이에요.';
      res.textContent = await tr.translate(t);
      say.textContent = '크롬이 이 기기 안에서 번역했어요.'; $('#copyBtn').hidden = false;
    } catch (e) {
      say.textContent = e && e.name === 'TimeoutError' ? '크롬이 번역 모델을 받지 못하고 있어요. 아래 부탁 문장을 챗GPT·클로드·제미나이에 붙여 넣어 주세요.'
        : e && e.name === 'NotAllowedError' ? '크롬이 이 기기에서 번역을 허락하지 않았어요. 아래 부탁 문장을 챗GPT·클로드·제미나이에 붙여 넣어 주세요.'
        : e && e.name === 'QuotaExceededError' ? '글이 길어서 크롬 번역이 받지 못했어요. 글을 나눠서 넣거나 아래 부탁 문장을 써 주세요.'
        : '크롬 번역이 되지 않았어요. 아래 부탁 문장을 챗GPT·클로드·제미나이에 붙여 넣어 주세요.';
      $('#copyBtn').hidden = true;
    } finally { run.disabled = false; try { tr && tr.destroy(); } catch {} }
    $('#out-h').focus();
  }

  box.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { timer = 0; upd(); }, 300); });
  fromSel.addEventListener('change', () => { toSel.dataset.touched = ''; upd(); });
  toSel.addEventListener('change', () => { toSel.dataset.touched = '1'; upd(); });
  document.querySelectorAll('input[name="tone"]').forEach(r => r.addEventListener('change', upd));
  run.addEventListener('click', go);
  $('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; out.hidden = true; $('#askSay').textContent = ''; window.lab.line = ''; upd(); box.focus(); });
  $('#copyBtn').addEventListener('click', async () => {
    $('#outDone').textContent = (await copy($('#result').textContent)) ? '번역을 복사했어요.' : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
  });
  $('#ask').addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    await settle();
    const w = why(box.value, from(), toSel.value);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    if (w) { $('#askSay').textContent = '위 글 칸을 먼저 채워 주세요.'; return box.focus(); }
    window.lab.line = `몽글비 AI 랩 번역으로 ${LANG[from()].name} 글을 ${LANG[toSel.value].name}로 옮길 부탁 문장을 만들어 봤어요.`;
    const okc = await copy(prompt(box.value.trim().slice(0, MAX), from(), toSel.value, tone()));
    $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') + cutNote(box.value) : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
  upd();
})();
