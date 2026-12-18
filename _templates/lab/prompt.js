// 프롬프트 만들기: 하고 싶은 일과 몇 칸을 고르면 챗GPT·클로드·제미나이에 붙여 넣을 부탁 문장을 이 기기 안에서 만든다.
// 만든 문장은 글칸에 보여 주고 쓰는 사람이 고칠 수 있다. [ ] 로 감싼 곳은 채울 빈칸이다. 서버로 보내는 길은 없다.
// 핵심 함수는 node 에서도 돈다(_build/test_lab_prompt.js).
(() => {
  const MAX = 20000, TOPIC_MAX = 200;
  const NONE = '';   // 고르지 않음
  // 말투·길이는 글을 쓰는 일에서 같이 쓴다. 값은 부탁 문장에 그대로 들어갈 말.
  const TONE = [[NONE, '고르지 않음'], ['부드러운 존댓말(-요)로', '부드러운 존댓말'], ['공손한 존댓말(-습니다)로', '공손한 존댓말'], ['편한 반말로', '편한 반말']];
  const LENGTH = [[NONE, '고르지 않음'], ['짧게, 세 문장에서 다섯 문장 안팎으로', '짧게'], ['보통으로, 두세 문단 안팎으로', '보통'], ['길게, 1,000자 안팎으로', '길게']];

  // 받침에 맞춘 조사(한글이 아닌 끝은 받침 없는 쪽)
  const bat = w => { const c = (w || '').charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0; };
  const eul = w => w + (bat(w) ? '을' : '를'), ie = w => w + (bat(w) ? '이에요' : '예요');

  // 하고 싶은 일마다 칸 이름과 고를 거리, 문장 짜기. 새 일을 더하려면 여기 한 덩이만 더한다.
  const TASKS = {
    blog: {
      name: '블로그 글', topic: '글 주제', topicPh: '예: 동네 도서관 주말 이용 안내', who: '읽을 사람', whoPh: '예: 아이와 함께 다니는 부모', avoidPh: '예: 어려운 한자말, 과장된 표현',
      tone: TONE, length: LENGTH,
      format: [['소제목 두세 개로 나눈 글로', '소제목 나눈 글'], ['핵심을 목록으로 정리한 글로', '목록 위주'], ['묻고 답하는 꼴로', '묻고 답하기']],
      build: o => [`${o.topic}에 대한 블로그 글을 써 주세요.`, o.who && `읽을 사람은 ${ie(o.who)}.`, o.tone && `말투는 ${o.tone} 해 주세요.`,
        o.length && `길이는 ${o.length} 써 주세요.`, `글은 ${o.format} 짜고, 맨 위에 제목을 하나 붙여 주세요.`,
        '확실하지 않은 사실이나 숫자는 지어내지 말고 「확인 필요」라고 표시해 주세요.'],
    },
    summary: {
      name: '요약', topic: '요약할 글의 종류', topicPh: '예: 회의록, 뉴스 기사', who: '요약을 읽을 사람', whoPh: '예: 처음 보는 사람', topicDefault: '글', avoidPh: '예: 어려운 낱말',
      tone: TONE, length: null,
      format: [['세 줄로, 한 줄에 요점 하나씩', '세 줄'], ['한 문단으로', '한 문단'], ['표로(항목·내용 두 칸)', '표']],
      build: o => [`아래 ${eul(o.topic)} 요약해 주세요.`, o.who && `요약을 읽을 사람은 ${ie(o.who)}.`, `요약은 ${o.format} 정리해 주세요.`,
        o.tone && `말투는 ${o.tone} 해 주세요.`, '원문에 없는 내용은 넣지 말고, 숫자·이름·날짜는 원문 그대로 옮겨 주세요.',
        '\n글:', '"""', '[요약할 글을 여기에 붙여 넣어 주세요]', '"""'],
    },
    email: {
      name: '이메일', topic: '메일로 전할 일', topicPh: '예: 다음 주 모임 날짜를 바꾸고 싶다는 부탁', who: '받는 사람', whoPh: '예: 거래처 담당자', avoidPh: '예: 지나치게 딱딱한 말',
      whoNeeded: true, tone: TONE, length: LENGTH,
      format: [['제목 한 줄과 본문으로', '제목과 본문'], ['본문만', '본문만']],
      build: o => [`${o.who}에게 보낼 이메일을 써 주세요.`, `전할 일: ${o.topic}`, o.tone && `말투는 ${o.tone} 해 주세요.`,
        o.length && `길이는 ${o.length} 써 주세요.`, `메일은 ${o.format} 써 주세요.`,
        '날짜·시간·장소처럼 정해지지 않은 것은 지어내지 말고 [ ] 빈칸으로 남겨 주세요.'],
    },
    image: {
      name: '그림', topic: '그릴 것', topicPh: '예: 비 오는 날 창가에 앉은 고양이', who: '그림을 쓸 곳', whoPh: '예: 블로그 첫 그림', avoidPh: '예: 사람 얼굴, 어두운 색', noClaude: true,
      tone: [[NONE, '고르지 않음'], ['따뜻한 그림책 느낌', '그림책 느낌'], ['사진처럼 사실적인 느낌', '사진처럼'], ['단순한 선 그림', '선 그림'], ['맑은 수채화 느낌', '수채화']],
      toneLabel: '그림 느낌', length: null,
      format: [['정사각형(1:1)', '정사각형'], ['가로로 긴 꼴(16:9)', '가로 16:9'], ['세로로 긴 꼴(9:16)', '세로 9:16']],
      formatLabel: '그림 모양',
      build: o => [`${eul(o.topic)} 그린 그림을 만들어 주세요.`, o.who && `이 그림은 ${o.who}에 쓸 거예요.`, o.tone && `느낌은 ${o.tone}으로 해 주세요.`,
        `그림 모양: ${o.format}`, '그림 안에 글자는 넣지 말아 주세요.'],
    },
  };

  // 쓴 사람이 넣은 [ ] 는 빈칸 표시와 헷갈리지 않게 ( ) 로 바꾼다
  const clean = s => (s || '').replace(/\s+/g, ' ').trim().replace(/\[/g, '(').replace(/\]/g, ')');
  const blank = label => `[${label}을 적어 주세요]`.replace(/([가-힣])을 적어/, (m, c) => (c.charCodeAt(0) - 0xac00) % 28 ? m : c + '를 적어');

  // 칸 값으로 부탁 문장을 짠다. 꼭 있어야 하는 칸이 비면 [ ] 빈칸으로 남긴다.
  function build(task, f) {
    const T = TASKS[task];
    const o = {
      topic: clean(f.topic).slice(0, TOPIC_MAX) || T.topicDefault || blank(T.topic),
      who: clean(f.who) || (T.whoNeeded ? blank(T.who) : ''),
      tone: f.tone || '', length: T.length ? f.length || '' : '', format: f.format || T.format[0][0],
    };
    const avoid = clean(f.avoid);
    // 비운 칸의 줄은 빼고, 피할 것은 맨 끝 설명 줄 앞에 둔다
    const lines = T.build(o).filter(Boolean), at = lines.findIndex(x => x.startsWith('\n글:'));
    if (avoid) lines.splice(at < 0 ? lines.length : at, 0, `피해 주세요: ${avoid}`);
    return lines.join('\n');
  }

  // 남은 빈칸: [ ] 안의 말. 「[ ] 빈칸으로 남겨」처럼 안이 빈 것은 설명이라 뺀다.
  const gaps = text => (text.match(/\[[^\]\n]+\]/g) || []).map(x => x.slice(1, -1).trim()).filter(Boolean);

  // 붙여 넣기 전에 한 번 더 볼 것(막지는 않음)
  const PRIVATE = [[/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/, '휴대폰 번호'], [/\b\d{6}[-\s]?[1-4]\d{6}\b/, '주민등록번호'], [/[\w.+-]+@[\w-]+\.[\w.]+/, '이메일 주소']];
  const privacy = text => PRIVATE.filter(([re]) => re.test(text)).map(([, n]) => n);

  // 복사·열기 전에 막을 것. 빈칸이 남으면 무엇을 채울지 알려 준다.
  function why(text) {
    const t = (text || '').trim();
    if (!t) return '부탁 문장이 비어 있어요. 위에서 하고 싶은 일을 고르고 「고른 대로 다시 만들기」를 눌러 주세요.';
    if (!/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 부탁할 수 없어요.';
    if (t.length > MAX) return `부탁 문장이 너무 길어요. ${MAX.toLocaleString('ko-KR')}자까지 붙여 넣을 수 있게 줄여 주세요.`;
    const g = gaps(t);
    if (g.length) return `빈칸 ${g.length}곳을 먼저 채워 주세요: ${g.join(', ')}. 채우지 않을 거면 [ ]를 지워 주세요.`;
    return '';
  }

  function whyTopic(raw) {
    const t = (raw || '').trim();
    if (t && !/\p{L}/u.test(t)) return '글자가 없어요. 이모지·기호만으로는 주제가 되기 어려워요.';
    if (t.length > TOPIC_MAX) return `주제는 ${TOPIC_MAX}자까지 써 주세요. 긴 내용은 아래 부탁 문장 칸에 바로 붙여 넣어도 돼요.`;
    return '';
  }

  // 단추 위 한 줄: 막혀 있으면 왜 막혔는지 짧게, 풀려 있으면 ''
  function gate(text) {
    const t = (text || '').trim();
    if (!t) return '부탁 문장을 만들면 복사할 수 있어요.';
    const g = gaps(t);
    if (g.length) return `빈칸 ${g.length}곳을 채우면 복사할 수 있어요.`;
    return why(t) ? '부탁 문장을 고치면 복사할 수 있어요.' : '';
  }

  const api = { TASKS, MAX, TOPIC_MAX, build, gaps, why, gate, whyTopic, privacy, clean };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  if (typeof document === 'undefined') return;

  const { $, copy } = window.lab;
  const task = () => (document.querySelector('input[name="task"]:checked') || {}).value || 'blog';
  const tpl = $('#tpl'), err = $('#tplErr'), tErr = $('#topicErr');
  let edited = false, armed = false;   // armed: 직접 고친 글을 지우기 전 한 번 더 누르기를 기다림

  const fill = (sel, opts) => { const v = sel.value; sel.textContent = ''; opts.forEach(([val, label]) => sel.append(new Option(label, val))); if (opts.some(o => o[0] === v)) sel.value = v; };

  // 일에 맞춰 칸 이름과 고를 거리를 바꾼다
  function setTask() {
    const T = TASKS[task()];
    $('#topicLabel').textContent = T.topic; $('#topic').placeholder = T.topicPh;
    $('#whoLabel').textContent = T.who + (T.whoNeeded ? '' : '(안 적어도 돼요)'); $('#who').placeholder = T.whoPh; $('#avoid').placeholder = T.avoidPh;
    // 클로드는 그림을 만들지 않는다: 그림일 때는 클로드 단추를 숨기고 알린다
    document.querySelector('#ask [data-ask*="claude"]').hidden = !!T.noClaude; $('#imgNote').hidden = !T.noClaude;
    $('#ask-h').textContent = T.noClaude ? '챗GPT·제미나이에 붙여 넣기' : '챗GPT·클로드·제미나이에 붙여 넣기';
    $('#toneLabel').textContent = T.toneLabel || '말투'; fill($('#tone'), T.tone);
    $('#lengthBox').hidden = !T.length; if (T.length) fill($('#length'), T.length);
    $('#formatLabel').textContent = T.formatLabel || '형식'; fill($('#format'), T.format);
  }

  const fields = () => ({ topic: $('#topic').value, who: $('#who').value, tone: $('#tone').value, length: $('#length').value, format: $('#format').value, avoid: $('#avoid').value });

  // 남은 빈칸·개인정보 안내(글칸이 바뀔 때마다)
  function look() {
    const t = tpl.value, g = gaps(t), p = privacy(t);
    $('#gap').textContent = g.length ? `채울 빈칸 ${g.length}곳: ${g.join(', ')}` : t.trim() ? '빈칸이 없어요. 복사해서 붙여 넣으면 돼요.' : '';
    $('#priv').textContent = p.length ? `${p.join('·')}처럼 보이는 글이 있어요. AI 사이트로 보내도 되는지 한 번 더 봐 주세요.` : '';
    $('#count').textContent = `${t.length.toLocaleString('ko-KR')}자`;
    // 막힌 동안은 네 단추를 흐린 모양 + aria-disabled(누르면 지금처럼 무엇을 채울지 띄움), 풀리면 바로 평소 모양
    const gt = gate(t);
    $('#gate').textContent = gt;
    document.querySelectorAll('#ask [data-ask]').forEach(b => b.setAttribute('aria-disabled', gt ? 'true' : 'false'));
  }

  function make(force) {
    const w = whyTopic($('#topic').value);
    tErr.textContent = w; $('#topic').setAttribute('aria-invalid', w ? 'true' : 'false');
    if (edited && !force) { $('#keep').textContent = '부탁 문장을 직접 고쳐서 자동으로 바꾸지 않았어요. 「고른 대로 다시 만들기」를 누르면 새로 만들어요.'; return; }
    $('#keep').textContent = '';
    tpl.value = build(task(), fields()); edited = false;
    err.textContent = ''; tpl.setAttribute('aria-invalid', 'false');
    window.lab.line = `몽글비 AI 랩 프롬프트 만들기로 ${TASKS[task()].name} 부탁 문장을 만들어 봤어요.`;
    look();
  }

  document.querySelectorAll('input[name="task"]').forEach(r => r.addEventListener('change', () => { setTask(); make(false); }));
  ['topic', 'who', 'avoid'].forEach(id => $('#' + id).addEventListener('input', () => make(false)));
  ['tone', 'length', 'format'].forEach(id => $('#' + id).addEventListener('change', () => make(false)));
  tpl.addEventListener('input', () => { edited = true; armed = false; err.textContent = ''; tpl.setAttribute('aria-invalid', 'false'); look(); });
  $('#remake').addEventListener('click', () => {
    if (edited && !armed) { armed = true; $('#keep').textContent = '직접 고친 내용이 지워져요. 그래도 새로 만들려면 「고른 대로 다시 만들기」를 한 번 더 눌러 주세요.'; return; }
    armed = false; make(true); $('#keep').textContent = '고른 대로 새로 만들었어요.';
  });
  $('#ask').addEventListener('click', async e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    const w = why(tpl.value);
    err.textContent = w; tpl.setAttribute('aria-invalid', w ? 'true' : 'false');
    if (w) { $('#say').textContent = ''; return tpl.focus(); }
    const okc = await copy(tpl.value.trim());
    $('#say').textContent = okc ? (b.dataset.ask === 'copy' ? '복사했어요. 원하는 AI 입력칸에 붙여 넣어 주세요.' : '복사했어요. 새로 열린 창의 입력칸에 붙여 넣어 주세요.') : '복사하지 못했어요. 위 글칸을 길게 눌러 복사해 주세요.';
    if (okc) window.lab.line = `몽글비 AI 랩 프롬프트 만들기로 ${TASKS[task()].name} 부탁 문장을 만들어 봤어요.`;
    if (b.dataset.ask !== 'copy') window.open(b.dataset.ask, '_blank', 'noopener');
  });
  setTask(); make(true);
})();
