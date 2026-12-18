// 요약: 두 길. (1) 기기 안 「추려 보기」: 낱말 빈도와 첫 문장 가중으로 원문 문장을 그대로 골라 보여 준다(새 글을 만들지 않음).
// (2) 크롬 정식 요약 기능(Summarizer, 크롬 138부터)이 있고 한국어를 받으면 기기 안에서 새로 요약한다. 없으면 챗GPT·클로드에 붙여 넣을 문장.
// 서버로 보내는 길은 없다. pick·keywords 는 node 에서도 돈다(_build/test_lab_summary.js).
const MAX = 20000, MIN = 10;
const LENGTH = {   // 길이 고르기 한 곳: 추려 볼 문장 수, 크롬 요약 설정, 단추 이름
  three: { n: 3, chrome: { type: 'key-points', length: 'short' }, label: '세 줄 요약' },
  para: { n: 5, chrome: { type: 'tldr', length: 'medium' }, label: '한 문단 요약' },
  words: { n: 0, chrome: null, label: '핵심 낱말 뽑기' },
};
// 낱말 끝의 조사·어미를 대충 떼어 같은 낱말로 센다. shortcut: 형태소 분석 없이 흔한 끝말만 뗌, 정확도가 문제 되면 사전 기반으로
const TAIL = /(에서는|으로는|에게서|이라는|라는|에서|에게|으로|까지|부터|처럼|보다|이며|이다|입니다|습니다|했다|한다|하는|하고|했고|되는|된다|됐다|은|는|가|을|를|에|의|로|와|과|도|만)$/;
const STOP = new Set(['그리고', '하지만', '그러나', '또한', '이번', '지난', '이런', '그런', '이것', '그것', '있다', '없다', '했다', '한다', '것이다', '때문', '대한', '통해', '위해', '정도', '가장', '모든', '어떤', '같은', '다른', '경우', '새로', '함께', '다시', '많이']);
const cut = s => s.split(/(?<=[.!?。…])\s+|\n+/).map(x => x.trim()).filter(Boolean);
const words = s => (s.match(/[가-힣A-Za-z0-9]+/g) || []).map(w => (w.length > 2 ? w.replace(TAIL, '') : w))
  .filter(w => w.length >= 2 && !STOP.has(w) && !/다$/.test(w) && !(w.length === 2 && /[은는을를]$/.test(w)));   // 풀이말(~다)과 「시는」 같은 두 글자 조사 붙은 말은 뺌

function freq(text) {
  const f = new Map();
  for (const w of words(text)) f.set(w, (f.get(w) || 0) + 1);
  return f;
}

// 원문 문장 n 개를 원래 순서대로 고른다
function pick(text, n) {
  const sents = cut(text), f = freq(text);
  if (sents.length <= n) return sents;
  const score = sents.map((s, i) => {
    const ws = words(s); if (!ws.length) return 0;
    const base = ws.reduce((t, w) => t + f.get(w), 0) / Math.sqrt(ws.length);
    return base * (i === 0 ? 1.5 : i === 1 ? 1.2 : 1);   // 기사·회의록은 앞 문장에 요점이 많다
  });
  return sents.map((s, i) => [s, score[i], i]).sort((a, b) => b[1] - a[1]).slice(0, n).sort((a, b) => a[2] - b[2]).map(x => x[0]);
}

function keywords(text, n = 8) {
  return [...freq(text)].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, n).map(x => x[0]);
}

function why(raw) {
  const t = (raw || '').trim();
  if (!t) return '요약할 글을 넣어 주세요.';
  if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 요약할 수 없어요. 문장을 넣어 주세요.';
  if ([...t.replace(/\s+/g, '')].length < MIN) return `${MIN}자 넘게 넣어 주세요.`;
  if (!/[가-힣]/.test(t)) return '한국어 글만 추려 볼 수 있어요. 영어 글은 아래 「챗GPT·클로드에 물어보기」로 요약해 보세요.';
  return '';
}

function prompt(text, len) {
  const ask = { three: '세 줄로 요약해 주세요. 한 줄에 한 가지 요점만 적어 주세요.', para: '한 문단(서너 문장)으로 요약해 주세요.', words: '핵심 낱말 5~8개를 뽑고, 낱말마다 왜 중요한지 짧게 적어 주세요.' }[len];
  return ['아래 글을 ' + ask, '원문에 없는 내용은 넣지 말고, 숫자·이름·날짜는 원문 그대로 옮겨 주세요.', '', '글:', '"""', text, '"""'].join('\n');
}

if (typeof module !== 'undefined') module.exports = { pick, keywords, why, prompt, LENGTH, MAX };
if (typeof self !== 'undefined') self.labSummary = { keywords };   // 제목 만들기 쪽이 낱말 뽑기를 같이 쓴다

// 화면 부분은 요약 쪽(길이 고르기가 있는 쪽)에서만 돈다
if (typeof document !== 'undefined' && document.querySelector('input[name="len"]')) (() => {
  const { $, copy } = window.lab;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = n => n.toLocaleString('ko-KR');
  const box = $('#txt'), err = $('#inErr'), out = $('#out'), ask = $('#ask'), run = $('#runBtn');
  const len = () => (document.querySelector('input[name="len"]:checked') || {}).value || 'three';
  const OPT = { expectedInputLanguages: ['ko'], outputLanguage: 'ko', format: 'plain-text' };
  let lastText = '';

  // 크롬 요약 기능: 있고 한국어를 받으면 'available'·'downloadable'·'downloading', 아니면 ''. 어떤 오류도 ''.
  async function chromeState(o) {
    try { return 'Summarizer' in self && o ? String(await Summarizer.availability({ ...OPT, ...o })) : ''; } catch { return ''; }
  }

  async function showChrome() {
    const o = LENGTH[len()].chrome, st = await chromeState(o), sec = $('#chrome');
    sec.hidden = !st || st === 'unavailable';
    $('#chromeNote').textContent = st === 'available' ? '이 크롬에 요약 모델이 있어요. 새 문장으로 요약해요.' : '처음 한 번 크롬이 요약 모델을 받아요. 크기가 커서 와이파이에서 쓰는 걸 권해요.';
    $('#chromeOut').textContent = ''; $('#chromeSay').textContent = '';
  }

  $('#chromeBtn').addEventListener('click', async () => {
    const o = LENGTH[len()].chrome, b = $('#chromeBtn'), say = $('#chromeSay');
    b.disabled = true; say.textContent = '크롬이 요약하는 중이에요.';
    let s;
    try {
      s = await Summarizer.create({ ...OPT, ...o, monitor(m) { m.addEventListener('downloadprogress', e => { say.textContent = `요약 모델을 받는 중이에요 ${Math.round((e.loaded || 0) * 100)}%`; }); } });
      const r = await s.summarize(lastText, { context: '한국어 글이에요. 한국어로 요약해 주세요.' });
      $('#chromeOut').textContent = r; say.textContent = '크롬이 새로 쓴 요약이에요. 틀린 내용이 섞일 수 있으니 원문과 맞춰 보세요.';
    } catch (e) {
      say.textContent = e && e.name === 'NotAllowedError' ? '크롬이 이 기기에서 요약을 허락하지 않았어요. 위의 원문에서 고른 문장이나 아래 챗GPT·클로드 문장을 써 주세요.'
        : e && e.name === 'QuotaExceededError' ? '글이 길어서 크롬 요약이 받지 못했어요. 글을 나눠서 넣어 주세요.'
        : '크롬 요약이 되지 않았어요. 위의 원문에서 고른 문장이나 아래 챗GPT·클로드 문장을 써 주세요.';
    } finally { b.disabled = false; try { s && s.destroy(); } catch {} }
  });

  function go(e) {
    const raw = box.value, w = why(raw), L = len();
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    const t = raw.trim().slice(0, MAX);
    $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(t.length)}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)', L);
    ask.hidden = !t || !/\p{L}/u.test(t);
    window.lab.line = '';
    if (w) { out.hidden = true; return box.focus(); }
    lastText = t;
    const long = raw.trim().length > MAX;
    if (L === 'words') {
      const k = keywords(t);
      $('#kind').textContent = '글에서 여러 번 나온 낱말이에요.';
      $('#result').innerHTML = k.length ? `<ul class="lab-words">${k.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="lab-note">두 번 넘게 나온 낱말이 없어요. 글이 짧으면 세 줄 요약을 써 보세요.</p>';
      window.lab.line = `몽글비 AI 랩 요약으로 긴 글의 핵심 낱말 ${fmt(k.length)}개를 뽑아 봤어요.`;
    } else {
      const p = pick(t, LENGTH[L].n);
      $('#kind').textContent = '원문에서 고른 문장이에요. 새로 쓴 글이 아니에요.';
      $('#result').innerHTML = L === 'three' ? `<ol class="lab-picked">${p.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : `<p class="lab-picked">${esc(p.join(' '))}</p>`;
      window.lab.line = `몽글비 AI 랩 요약으로 긴 글을 ${LENGTH[L].label === '세 줄 요약' ? '세 줄로' : '한 문단으로'} 추려 봤어요.`;
    }
    $('#sum').textContent = `넣은 글 ${fmt(t.length)}자` + (long ? ` (앞 ${fmt(MAX)}자까지만 봤어요)` : '');
    out.hidden = false; $('#outDone').textContent = '';
    showChrome();
    if (e) $('#out-h').focus();   // 단추로 돌렸을 때만 결과로 옮긴다(길이 바꿀 땐 커서를 둔다)
  }

  document.querySelectorAll('input[name="len"]').forEach(r => r.addEventListener('change', () => { run.textContent = LENGTH[len()].label; if (!out.hidden) go(); }));
  run.addEventListener('click', go);
  $('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; out.hidden = true; ask.hidden = true; window.lab.line = ''; box.focus(); });
  $('#copyBtn').addEventListener('click', async () => {
    const t = [$('#result').innerText.trim(), $('#chromeOut').textContent.trim()].filter(Boolean).join('\n\n');
    $('#outDone').textContent = (await copy(t)) ? '요약을 복사했어요.' : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
  });
  ask.addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    const okc = await copy(prompt(box.value.trim().slice(0, MAX), len()));
    $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
})();
