// 글자 수 세기: 눈에 보이는 글자(grapheme) 단위로 센다. 엑스는 twitter-text 규칙(기본 글자 1, 그 밖·이모지 2, 한도 280)을 따라 대략 센다.
(() => {
  const { $, copy, save } = window.lab;
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
  const chars = s => seg ? [...seg.segment(s)].map(x => x.segment) : [...s];
  const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;   // 그림 이모지, 국기, 1️⃣ 같은 숫자 이모지
  // twitter-text v3: 아래 범위의 글자는 1, 나머지 2
  const light = c => c <= 0x10FF || (c >= 0x2000 && c <= 0x200D) || (c >= 0x2010 && c <= 0x201F) || (c >= 0x2032 && c <= 0x2037);
  const xWeight = gs => gs.reduce((n, g) => n + (EMOJI.test(g) ? 2 : [...g].reduce((m, ch) => m + (light(ch.codePointAt(0)) ? 1 : 2), 0)), 0);
  const SNS = [['엑스', 280, 'x'], ['스레드', 500], ['인스타그램 본문', 2200], ['유튜브 제목', 100]];
  const fmt = n => n.toLocaleString('ko-KR');
  let last = {};
  function count() {
    const s = $('#txt').value.replace(/\r\n?/g, '\n');
    const gs = chars(s);
    last = { all: gs.length, noSpace: gs.filter(g => !/^\s+$/u.test(g)).length, lines: s ? s.replace(/\n$/, '').split('\n').length : 0,   // 글 끝 줄바꿈 하나는 줄로 세지 않는다
      bytes: new TextEncoder().encode(s).length };
    $('#nAll').textContent = fmt(last.all); $('#nNoSpace').textContent = fmt(last.noSpace);
    $('#nLines').textContent = fmt(last.lines); $('#nBytes').textContent = fmt(last.bytes);
    last.sns = SNS.map(([name, max, k]) => [name, max, max - (k === 'x' ? xWeight(chars(s.normalize('NFC'))) : gs.length)]);
    $('#sns').innerHTML = last.sns.map(([name, max, left]) =>
      `<tr><td>${name}</td><td>${fmt(max)}</td><td${left < 0 ? ' class="over"' : ''}>${left < 0 ? fmt(-left) + ' 넘음' : fmt(left)}</td></tr>`).join('');
  }
  const report = () => [`공백 포함 ${fmt(last.all)}자`, `공백 제외 ${fmt(last.noSpace)}자`, `줄 ${fmt(last.lines)}개`, `${fmt(last.bytes)}바이트`,
    ...last.sns.map(([n, , l]) => `${n}: ${l < 0 ? fmt(-l) + '자 넘음' : fmt(l) + '자 남음'}`)].join('\n');
  $('#txt').addEventListener('input', count);
  $('#clearBtn').addEventListener('click', () => { $('#txt').value = ''; count(); $('#txt').focus(); });
  $('#copyBtn').addEventListener('click', async () => { $('#outDone').textContent = (await copy(report())) ? '결과를 복사했어요.' : '복사하지 못했어요.'; });
  $('#saveBtn').addEventListener('click', () => { save('글자수-결과.txt', new Blob([report() + '\n'], { type: 'text/plain;charset=utf-8' })); $('#outDone').textContent = '결과를 저장했어요.'; });
  count();
})();
