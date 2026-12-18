// 제목 만들기: 세 길, 모두 이 기기 안. 서버로 보내는 길은 없다.
// (1) 쓴 제목 후보의 길이·잘리는 자리를 매체별로 보여 준다. (2) 넣은 글에서 핵심 낱말을 뽑아(요약 쪽 keywords) 틀에 끼운 후보.
// (3) 챗GPT·클로드·제미나이에 붙여 넣을 제목 부탁 문장. 핵심 함수는 node 에서도 돈다(_build/test_lab_title.js).
// 요약 쪽 summary.js 와 한 쪽에 같이 읽히므로 바깥 이름이 겹치지 않게 모두 이 묶음 안에 둔다.
(() => {
  const K = typeof module !== 'undefined' ? require('./summary.js') : self.labSummary;
  const MAX = 10000, MIN = 20, LINES = 10;

  // 매체별 길이 한 곳. hard: 입력 한도(공식 안내 있을 때만), show: 화면에서 보이는 대략의 길이, src: 화면에 밝힐 근거
  // 근거 출처는 _docs/도구기록/20261218-제목만들기.md 에 적어 둠. 공식 안내가 없는 값은 모두 「대략」.
  const MEDIA = {
    naver: { name: '네이버 블로그', what: '글 제목', hard: 0, show: 25, where: '검색 결과',
      src: '네이버는 제목 길이나 잘리는 자리를 공식으로 밝히지 않아요. 25자는 블로그 안내 글들이 말하는 대략의 길이예요.' },
    shorts: { name: '유튜브 쇼츠', what: '영상 제목', hard: 100, show: 60, where: '검색 결과',
      src: '제목 한도 100자는 유튜브 고객센터 안내예요(영문 기준). 검색 결과에 보이는 60자는 공식 안내가 없어 영상 안내 글들이 말하는 대략의 길이예요.' },
    insta: { name: '인스타그램', what: '본문 앞부분', hard: 0, show: 125, where: '피드',
      src: '인스타그램은 피드에서 본문 앞부분만 보이고 「더 보기」로 접혀요. 125자는 공식 안내가 없어 SNS 안내 글들이 말하는 대략의 길이예요(영문 기준이라 한글은 더 일찍 접힐 수 있어요).' },
    kakao: { name: '카톡 채널 메시지', what: '제목', hard: 20, show: 20, where: '채팅방 말풍선',
      src: '와이드 이미지형 같은 채널 메시지의 제목은 최대 20자예요(카카오비즈니스 가이드).' },
  };

  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
  const chars = s => (seg ? [...seg.segment(s)].map(x => x.segment) : [...s]);
  const len = s => chars(s).length;
  const clip = (s, n) => { const c = chars(s); return c.length > n ? c.slice(0, n).join('') + '…' : s; };

  // 과장·낚시로 읽힐 수 있는 말: 후보에 들어 있으면 알려만 준다(지우지 않음)
  const HYPE = ['충격', '경악', '대박', '역대급', '레전드', '무조건', '절대', '100%', '반드시', '미쳤', '소름', '난리', '클릭', '모르면 손해', '꼭 보세요', '!!'];
  const hype = s => HYPE.filter(w => s.includes(w));

  // 제목 하나를 매체에 맞춰 잰다
  function measure(t, m) {
    const M = MEDIA[m], n = len(t);
    const state = M.hard && n > M.hard ? 'over' : n > M.show ? 'cut' : 'ok';
    return { text: t, n, state, shown: clip(t, M.show), hype: hype(t) };
  }

  const lines = raw => (raw || '').split('\n').map(x => x.trim()).filter(Boolean);

  // 받침이 있으면 앞 것, 없으면 뒤 것(영문·숫자 끝은 받침 없는 쪽으로 봄)
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
  // 「○○ 하는 법」이 자연스러운 낱말 끝. shortcut: 흔한 한자어 동작 낱말만, 어색한 후보가 보이면 목록을 늘림
  const ACT = /(정리|준비|신청|예약|관리|공부|운동|요리|청소|여행|저장|설정|등록|사용|선택|확인|계획|연습|기록|작성|운영|보관|절약|이용|접수|발급|구매|포장|수리|교체|설치)$/;

  // 낱말을 틀에 끼운 후보. 틀에는 숫자를 넣지 않는다(지어낸 숫자 막기). 낱말은 넣은 글에서만 온다.
  // 요약 쪽 낱말 뽑기는 「주말에는」에서 「는」만 떼어 「주말에」가 남는다: 제목에 끼울 때 뚜렷한 조사 하나를 더 뗀다.
  // 「이·가·의·도·로」는 어린이·회의·지도·도로처럼 낱말 끝일 때가 많아 떼지 않는다.
  const bare = w => (w.length > 2 ? w.replace(/(에서|에|을|를|은|는)$/, '') : w);
  function candidates(text) {
    const k = [...new Set(K.keywords(text, 8).map(bare))], out = [];
    if (!k.length) return out;
    const [a, b, c] = k, one = ACT.test(a) ? `${a} 하는 법` : `${a} 알아보기`;
    // 낱말 하나짜리 틀은 어느 글에나 맞아 쓸모가 적다: 낱말이 둘 넘으면 두 낱말을 엮은 틀을 앞에, 하나짜리는 맨 뒤 하나만
    if (b) {
      out.push(`${b}${josa(b, '과', '와')} 함께하는 ${a}`);
      out.push(`${a}${josa(a, '과', '와')} ${b} 한눈에 보기`);
      if (c) out.push(`${a} 이야기: ${b}·${c}`);
      out.push(`${a}, ${b}부터 살펴봐요`);
      out.push(one);
    } else out.push(one, `${a}, 차근차근 살펴봐요`, `처음 보는 사람을 위한 ${a} 안내`);
    return [...new Set(out)];
  }

  function why(raw) {
    const t = (raw || '').trim();
    if (!t) return '제목을 뽑을 글을 넣어 주세요.';
    if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 제목을 만들 수 없어요. 문장을 넣어 주세요.';
    if (len(t.replace(/\s+/g, '')) < MIN) return `${MIN}자 넘게 넣어 주세요. 글이 짧으면 핵심 낱말을 고르기 어려워요.`;
    if (!/[가-힣]/.test(t)) return '한국어 글에서만 낱말을 뽑을 수 있어요. 아래 부탁 문장을 써 보세요.';
    return '';
  }

  function whyAsk(raw) {
    const t = (raw || '').trim();
    if (!t) return '제목을 뽑을 글을 넣어 주세요.';
    if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 제목을 부탁할 수 없어요. 문장을 넣어 주세요.';
    return '';
  }

  function whyTitles(raw) {
    if (!lines(raw).length) return '확인할 제목을 한 줄에 하나씩 넣어 주세요.';
    if (!lines(raw).some(l => /\p{L}/u.test(l))) return '글자가 없어요. 이모지·기호만으로는 제목이 되기 어려워요.';
    return '';
  }

  function prompt(text, m) {
    const M = MEDIA[m];
    const size = M.hard && M.hard === M.show ? `${M.hard}자 안쪽(공백 포함)으로` : `${M.show}자 안팎으로(${M.where}에서 대략 이만큼 보여요)`;
    return [`아래 글로 ${M.name} ${M.what} 후보 5개를 만들어 주세요.`,
      `제목은 ${size} 쓰고, 핵심 낱말을 앞쪽에 넣어 주세요.`,
      '글에 없는 숫자나 사실을 지어내지 말고, 「충격」「무조건」 같은 과장·낚시 표현은 쓰지 말아 주세요.',
      '제목만 한 줄에 하나씩 보여 주세요.', '', '글:', '"""', text, '"""'].join('\n');
  }

  const api = { MEDIA, MAX, LINES, len, clip, measure, lines, candidates, why, whyAsk, whyTitles, prompt, hype, josa };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  if (typeof document === 'undefined') return;

  const { $, copy } = window.lab;
  const fmt = n => n.toLocaleString('ko-KR');
  const media = () => (document.querySelector('input[name="media"]:checked') || {}).value || 'naver';
  const tBox = $('#titles'), tErr = $('#tErr'), box = $('#txt'), err = $('#inErr');
  const STATE = { ok: '다 보여요', cut: '뒤가 잘려 보여요', over: '한도를 넘어요' };

  // 매체 안내와 제목 재기
  function showMedia() {
    const M = MEDIA[media()];
    $('#mediaNote').textContent = (M.hard ? `${M.what} 한도 ${M.hard}자` + (M.hard !== M.show ? ` · ${M.where}에서 보이는 길이 대략 ${M.show}자` : '') : `${M.where}에서 보이는 길이 대략 ${M.show}자`) + '. ' + M.src;
  }

  function row(r, M) {
    const li = document.createElement('li'), head = document.createElement('p'), pv = document.createElement('div');
    head.className = 'lab-ti-head';
    const lim = M.hard && r.state === 'over' ? `${M.hard}자` : `${M.show}자`;
    head.innerHTML = '<strong></strong><span class="lab-ti-n"></span>';
    head.firstChild.textContent = STATE[r.state];
    head.lastChild.textContent = `${fmt(r.n)}자 / ${M.hard && r.state === 'over' ? '한도' : (M.hard === M.show ? '한도' : '대략')} ${lim}`;
    li.dataset.state = r.state;
    pv.className = `lab-pv lab-pv-${media()}`;
    const label = document.createElement('span'); label.className = 'lab-pv-where'; label.textContent = `${M.where}에서 보이는 모습`;
    const t = document.createElement('span'); t.className = 'lab-pv-title'; t.textContent = r.shown;
    pv.append(label, t);
    if (media() === 'insta' && r.state !== 'ok') { const more = document.createElement('span'); more.className = 'lab-pv-more'; more.textContent = ' 더 보기'; t.append(more); }
    // 한도를 넘으면 그 매체에 넣을 수 없으니 보이는 모습 대신 넘었다는 알림만
    li.append(head); if (r.state !== 'over') li.append(pv);
    if (r.state === 'over') { const p = document.createElement('p'); p.className = 'lab-err'; p.textContent = `${M.name}에는 ${M.hard}자까지만 넣을 수 있어요. ${fmt(r.n - M.hard)}자를 줄여 주세요.`; li.append(p); }
    if (r.hype.length) { const p = document.createElement('p'); p.className = 'lab-note'; p.textContent = `과장으로 읽힐 수 있는 말: ${r.hype.join(', ')}`; li.append(p); }
    return li;
  }

  function check(focus) {
    const raw = tBox.value, w = whyTitles(raw), list = $('#tList');
    list.textContent = '';
    if (w) { if (focus) { tErr.textContent = w; tBox.setAttribute('aria-invalid', 'true'); tBox.focus(); } $('#tSum').textContent = ''; return; }
    tErr.textContent = ''; tBox.setAttribute('aria-invalid', 'false');
    const M = MEDIA[media()], all = lines(raw), rs = all.slice(0, LINES).map(t => measure(t, media()));
    rs.forEach(r => list.append(row(r, M)));
    const ok = rs.filter(r => r.state === 'ok').length;
    $('#tSum').textContent = `${M.name} 기준 ${rs.length}개 중 다 보이는 제목 ${ok}개` + (all.length > LINES ? ` (앞 ${LINES}줄만 봤어요)` : '');
    window.lab.line = `몽글비 AI 랩 제목 만들기로 ${M.name} 제목 길이를 확인해 봤어요.`;
  }

  function make(move = true) {
    const raw = box.value, w = why(raw);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    const out = $('#out'), list = $('#cList');
    if (w) { out.hidden = true; if (move) box.focus(); return; }
    const t = raw.trim().slice(0, MAX), cs = candidates(t), M = MEDIA[media()];
    list.textContent = ''; out.hidden = false;
    $('#cSum').textContent = (cs.length ? `넣은 글에서 두 번 넘게 나온 낱말로 만든 ${M.name} 제목 후보 ${cs.length}개예요.` : '')
      + (raw.trim().length > MAX ? ` 앞 ${fmt(MAX)}자까지만 봤어요.` : '');
    if (!cs.length) {
      $('#cSum').textContent = '글에서 두 번 넘게 나온 낱말이 없어 후보를 만들지 못했어요. 글을 더 넣거나 아래 부탁 문장을 써 보세요.';
    }
    // 한 줄에 「후보 · 글자 수 · 상태 · 넣기」(넣기는 작은 글자 단추, 누름 칸은 44px)
    const SHORT = { ok: '다 보여요', cut: '잘려요', over: '한도 넘음' };
    cs.forEach(c => {
      const r = measure(c, media()), li = document.createElement('li'), t = document.createElement('span'), n = document.createElement('span'), b = document.createElement('button');
      li.className = 'lab-ti-row';
      t.className = 'lab-ti-t'; t.textContent = c;
      n.className = 'lab-ti-n'; n.textContent = `${fmt(r.n)}자 · ${SHORT[r.state]}`;
      b.type = 'button'; b.className = 'lab-mini'; b.textContent = '넣기'; b.dataset.add = c; b.setAttribute('aria-label', `「${c}」 내 후보에 넣기`);
      li.append(t, n, b); list.append(li);
    });
    if (move) { $('#out-h').focus({ preventScroll: true }); $('#out-h').scrollIntoView({ block: 'start' }); }
    window.lab.line = `몽글비 AI 랩 제목 만들기로 ${M.name} 제목 후보를 뽑아 봤어요.`;
  }

  function refreshAsk() {
    const t = box.value.trim();
    $('#askText').textContent = prompt(t ? `(넣은 글 ${fmt(Math.min(t.length, MAX))}자가 여기에 들어가요)` : '(넣은 글이 여기에 들어가요)', media());
  }

  let timer = 0;
  tBox.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => check(false), 200); });
  document.querySelectorAll('input[name="media"]').forEach(r => r.addEventListener('change', () => { showMedia(); check(false); refreshAsk(); if (!$('#out').hidden) make(false); }));
  box.addEventListener('input', refreshAsk);
  $('#checkBtn').addEventListener('click', () => check(true));
  $('#runBtn').addEventListener('click', make);
  $('#clearBtn').addEventListener('click', () => { box.value = ''; err.textContent = ''; box.setAttribute('aria-invalid', 'false'); $('#out').hidden = true; refreshAsk(); box.focus(); });
  $('#cList').addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const have = lines(tBox.value);
    if (!have.includes(b.dataset.add)) tBox.value = have.concat(b.dataset.add).join('\n');
    check(false); b.textContent = '넣음';   // 막지 않는다: 막으면 키보드 초점이 쪽 맨 앞으로 떨어진다(다시 눌러도 겹쳐 넣지 않음)
    $('#cSay').textContent = '위 「내 제목 후보」 칸에 넣고 길이를 다시 쟀어요.';
  });
  $('#ask').addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    // 부탁 문장은 영어 글·짧은 글도 된다: 비었는지·글자가 있는지만 본다
    const w = whyAsk(box.value);
    err.textContent = w; box.setAttribute('aria-invalid', w ? 'true' : 'false');
    if (w) { $('#askSay').textContent = '위 「제목을 뽑을 글」 칸을 먼저 채워 주세요.'; return box.focus(); }
    const okc = await copy(prompt(box.value.trim().slice(0, MAX), media()));
    const cut = box.value.trim().length > MAX ? ` 앞 ${fmt(MAX)}자까지만 넣었어요.` : '';
    $('#askSay').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') + cut : '복사하지 못했어요. 위 글을 길게 눌러 복사해 주세요.';
    if (okc) window.lab.line = `몽글비 AI 랩 제목 만들기로 ${MEDIA[media()].name} 제목 부탁 문장을 만들어 봤어요.`;
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
  showMedia(); refreshAsk();
})();
