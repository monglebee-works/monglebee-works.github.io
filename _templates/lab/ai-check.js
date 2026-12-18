// AI 글 검사: 한국어 글에서 AI가 자주 쓰는 티(번역투·상투 표현·맺음말·접속사로 시작·같은 끝말 반복·목록 기호)를 기기 안 규칙으로 찾아 문장마다 표시한다.
// 점수·정확도 숫자는 내지 않는다. 더 보려면 챗GPT·클로드에 붙여 넣을 문장을 만든다(글은 사용자가 직접 붙여 넣을 때만 그 사이트로 간다).
// 규칙 낱말은 아래 RULES 한 곳. check(text) 는 node 에서도 돈다(_build/test_lab_aicheck.js).
const MAX = 20000, MIN = 10;
const RULES = [
  ['번역투', /에 있어서|[을를] 통해|에 대해|에 대한|[으]?로 인해|에 의해|되어지|가지고 있|것은 사실|할 필요가 있|하는 데 있어|[을를]? ?기반으로|에 기반한|측면에서|관점에서/g],
  ['상투 표현', /중요한 역할|다양한|효과적으로|핵심적|혁신적|획기적|시너지|새로운 지평|한 걸음 더|여정|의 중요성|극대화|최적화|도모|함양|제고|필수적|원활한|귀중한|소중한 경험|(배울|깨달을|성장할|느낄) 수 있었/g],
  ['정리하는 맺음말', /결론적으로|요약하자면|종합하면|정리하자면|궁극적으로|이처럼/g],
  ['접속사로 시작', /^(또한|그리고|더불어|나아가|따라서|게다가|뿐만 아니라|특히|즉|아울러|무엇보다)[ ,]/g],
  ['목록·꾸밈 기호', /^(#{1,6} |[-•*] |\d+\. |\*\*)|\*\*/g],
];
const KINDS = [...RULES.map(r => r[0]), '같은 끝말 반복'];
const cut = s => s.split(/(?<=[.!?。…])\s+|\n+/).map(x => x.trim()).filter(Boolean);
const endOf = s => s.replace(/[\s.!?。…"'”’)\]]+$/u, '').slice(-5);

// 넣은 글이 검사할 만한지: 알맞지 않으면 { why } 를 돌려준다(화면에 그대로 쓰는 안내 문장)
function why(raw) {
  const t = (raw || '').trim();
  if (!t) return '검사할 글을 넣어 주세요.';
  if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 볼 수 없어요. 문장을 넣어 주세요.';
  if ([...t.replace(/\s+/g, '')].length < MIN) return `${MIN}자 넘게 넣어 주세요. 너무 짧은 글은 판단하기 어려워요.`;
  if (!/[가-힣]/.test(t)) return '한국어 글만 검사해요. 영어 글은 아래 「챗GPT·클로드에 물어보기」로 확인해 보세요.';
  return '';
}

function check(raw) {
  const long = raw.length > MAX, text = long ? raw.slice(0, MAX) : raw;
  const sents = cut(text).map(s => ({ s, hits: [] }));
  for (const x of sents) for (const [kind, re] of RULES) {
    const n = (x.s.match(re) || []).length;
    if (n) x.hits.push([kind, Math.min(n, 2)]);
  }
  // 같은 끝말(마지막 다섯 글자)이 세 문장 넘게 이어지면 그 문장들에 표시
  for (let i = 0; i < sents.length;) {
    let j = i; while (j + 1 < sents.length && endOf(sents[j + 1].s) === endOf(sents[i].s) && endOf(sents[i].s).length === 5) j++;
    if (j - i >= 2) for (let k = i; k <= j; k++) sents[k].hits.push(['같은 끝말 반복', 1]);
    i = j + 1;
  }
  for (const x of sents) x.ai = x.hits.reduce((n, h) => n + h[1], 0) >= 2;
  const tally = Object.fromEntries(KINDS.map(k => [k, sents.filter(x => x.hits.some(h => h[0] === k)).length]));
  const ai = sents.filter(x => x.ai).length, share = sents.length ? ai / sents.length : 0;
  // 글쓴이를 판정하지 않고 표현만 말한다(사람 글도 걸릴 수 있어서)
  const level = 'AI 글에서 자주 보이는 표현이 ' + (share < 0.15 ? '거의 없어요' : share < 0.4 ? '조금 있어요' : '많아요');
  return { long, sents, ai, total: sents.length, tally, level };
}

function prompt(text) {
  return ['아래 글이 생성형 AI(챗GPT 같은 것)가 쓴 글처럼 보이는지 봐 주세요.',
    '1. AI 글에서 자주 보이는 표현이 「거의 없음」「조금 있음」「많음」 가운데 어디에 가까운지 말해 주세요. 글쓴이를 단정하지는 말아 주세요.',
    '2. 그런 표현이 있는 문장을 그대로 옮기고, 어떤 표현인지 한 줄씩 적어 주세요.',
    '3. 판단은 틀릴 수 있으니 확신 정도를 「낮음」「중간」「높음」으로 함께 적어 주세요.',
    '4. AI 티를 줄이려면 어떻게 고치면 좋을지 짧게 알려 주세요.',
    '', '글:', '"""', text, '"""'].join('\n');
}

if (typeof module !== 'undefined') module.exports = { check, why, prompt, MAX };

if (typeof document !== 'undefined') (() => {
  const { $, copy } = window.lab;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = n => n.toLocaleString('ko-KR');
  const box = $('#txt'), err = $('#inErr'), out = $('#out'), ask = $('#ask');
  const SHOW = 40;   // 표시할 AI 같은 문장 수(그 밖은 개수만)

  function run() {
    const raw = box.value, w = why(raw);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    const t = raw.trim().slice(0, MAX);
    $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(t.length)}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)');
    ask.hidden = !t || !/\p{L}/u.test(t);
    window.lab.line = '';
    if (w) { out.hidden = true; return box.focus(); }
    const r = check(raw);
    const marked = r.sents.filter(x => x.ai);
    $('#level').textContent = r.level;
    $('#sum').textContent = `문장 ${fmt(r.total)}개 가운데 표시한 문장 ${fmt(r.ai)}개` + (r.long ? ` (앞 ${fmt(MAX)}자까지만 봤어요)` : '');
    $('#tally').innerHTML = Object.entries(r.tally).filter(([, n]) => n).map(([k, n]) => `<tr><td>${k}</td><td>${fmt(n)}문장</td></tr>`).join('') || '<tr><td>눈에 띈 표현이 없어요</td><td>0문장</td></tr>';
    $('#marks').innerHTML = marked.length
      ? marked.slice(0, SHOW).map(x => `<li><mark>${esc(x.s)}</mark><span>${x.hits.map(h => h[0]).join(' · ')}</span></li>`).join('')
        + (marked.length > SHOW ? `<li class="more">그 밖에 ${fmt(marked.length - SHOW)}문장 더 있어요.</li>` : '')
      : '<li class="more">표시할 문장이 없어요.</li>';
    out.hidden = false;
    window.lab.line = `몽글비 AI 랩 AI 글 검사로 내 글을 봤어요. ${r.level}(문장 ${fmt(r.total)}개 가운데 ${fmt(r.ai)}개 표시).`;
    $('#out-h').focus();
  }

  $('#runBtn').addEventListener('click', run);
  $('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; out.hidden = true; ask.hidden = true; window.lab.line = ''; box.focus(); });
  // 붙여 넣을 문장: 복사만 하거나, 복사하고 새 창으로 연다(글은 사용자가 그 창에 붙여 넣을 때만 그 사이트로 간다)
  ask.addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    const ok = await copy(prompt(box.value.trim().slice(0, MAX)));
    $('#askSay').textContent = ok ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
})();
