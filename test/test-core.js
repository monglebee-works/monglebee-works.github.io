// 몽글비 테스트·번역기 공통 동작(/test/test-core.js): 언어(주소로 정함), 결과 아래 공유 줄, 다시 하기, 다른 테스트 카드.
// 서버·외부 서비스 없음. 쪽 스크립트는 mgTest.setup({...}) 한 번만 부른다. 문구를 고치려면 아래 TXT 한 곳.
// 결과 아래 차례(기준): ① 노란 카카오톡 공유(/mg-kakao.js, 안 되면 기기 공유) ② 작은 한 줄: 다른 곳에 공유 · 링크 복사 · 이미지 저장(인스타 스토리에) ③ 다시 하기 ④ 다른 테스트 3개(?rec=<이 테스트>)
// 참여자 수·분포 퍼센트 같은 숫자는 넣지 않는다(가짜 숫자 금지). 카카오톡 공유 단추는 2026-12 부터 있다(/mg-kakao.js). 그림 내보내기는 /mg-image.js.
(() => {
  const en = location.pathname.startsWith('/en/'), lang = en ? 'en' : 'ko', pre = en ? '/en' : '';
  const slug = (location.pathname.match(/\/test\/([^/]+)/) || [])[1];
  const TXT = {
    ko: { ask: '다른 곳에 공유', copy: '링크 복사', save: '이미지 저장', saveHint: '저장한 그림을 인스타 스토리에 올려 봐요.', again: '다시 하기', others: '다른 테스트',
      copied: '복사했어요. 붙여 넣어서 보내 보세요.', copyFail: '복사가 안 돼요. 주소를 직접 골라 복사해 주세요: ', saved: '카드를 저장했어요(내려받기 폴더 확인).', shared: '공유창을 열었어요.', closed: '공유를 닫았어요.' },
    en: { ask: 'Share elsewhere', copy: 'Copy link', save: 'Save image', saveHint: 'Save the picture and post it to your Instagram story.', again: 'Try again', others: 'Other tests',
      copied: 'Copied. Paste it to send.', copyFail: 'Could not copy. Please copy this link by hand: ', saved: 'Card saved (check your downloads).', shared: 'Share sheet opened.', closed: 'Share closed.' }
  }[lang];
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  }
  const toBlob = c => new Promise(ok => c.toBlob(ok, 'image/png'));

  // 「다른 테스트」 카드: 목록(tests-data.js)에서 이 테스트 다음 순서부터 3개. build.py 의 others() 와 같은 규칙.
  function others() {
    const list = window.MG_TESTS || [], i = list.findIndex(t => t.slug === slug);
    const pick = [...list.slice(i + 1), ...list.slice(0, Math.max(i, 0))].filter(t => t.slug !== slug).slice(0, 3);
    $('#others').innerHTML = pick.map(t => `<a class="toy" href="${pre}/test/${t.slug}/?rec=${slug}" style="--c: var(--${t.color})"><span class="toy-icon"><img class="px" src="/img/px/test-${t.slug}.svg" width="16" height="16" alt=""></span><span class="toy-body"><strong>${esc(t.name[lang])}</strong><span class="toy-say">${esc(t.desc[lang])}</span></span></a>`).join('');
    $('#othersBox').hidden = !pick.length;
  }

  // 두 번 누른 둘째 누름이 바뀐 문항이나 로고 링크에 닿지 않게, 문항을 넘긴 뒤 0.5초 안의 누름은 버린다(키보드는 detail 0 이라 그대로)
  let turned = -1e9;
  document.addEventListener('click', e => {
    if (!e.detail) return;
    if (e.timeStamp - turned < 500) { e.preventDefault(); e.stopPropagation(); }
    else if (e.target.closest('#quiz .opt, #next')) turned = e.timeStamp;
  }, true);

  // o: { canvas, draw(): 카드를 지금 결과로 다시 그리고 끝나면 이행, file: 파일 이름(.png 뺀), title, text(): 같이 보낼 글(결과 이름+질문),
  //      url(): 결과 주소(/test/<이름>/r/<결과>/), invite(): 친구에게 보낼 시작 주소(없으면 시작 쪽 주소), again(): 처음 화면으로 }
  function setup(o) {
    const sb = $('#shareBtn'), cb = $('#copyBtn'), vb = $('#saveBtn'), ab = $('#againBtn'), note = $('#shareNote');
    sb.textContent = TXT.ask; cb.textContent = TXT.copy; vb.textContent = TXT.save; $('#saveHint').textContent = TXT.saveHint;
    $('#inviteBtn').remove(); ab.textContent = TXT.again; $('#othersH').textContent = TXT.others;
    const blobOf = async () => { await mgCard.ready; await o.draw(); return toBlob(o.canvas); };
    const start = () => (o.invite ? o.invite() : home() + '?rec=invite');
    const out = async share => {   // 그림 파일만 보낸다(공통: /mg-image.js). 글·주소는 카드 그림 안 띠에 있고 「링크 복사」·「친구에게 보내기」가 따로 있다.
      const blob = await blobOf(); if (!blob) return;
      const r = await mgImage.send(blob, `${o.file}.png`, { share });
      note.textContent = { shared: TXT.shared, closed: TXT.closed, saved: TXT.saved, opened: '' }[r];
    };
    sb.addEventListener('click', () => { window.mgTrack&&mgTrack('result_share',{method:'device',test:slug}); out(true); });
    const kb = mgKakao.button(); sb.before(kb);   // 카카오톡 공유(맨 앞 큰 단추). 안 되면 아무 안내 없이 기기 공유로 넘어간다.
    const ch = mgKakao.channel({ test: slug }); kb.after(ch); ch.after(mgKakao.mini([sb, cb, vb]));   // 그 아래 작은 줄: 다른 곳에 공유 · 링크 복사 · 이미지 저장
    kb.addEventListener('click', async () => {
      window.mgTrack&&mgTrack('kakao_share',{test:slug});
      const blob = await blobOf(); if (!blob) return;
      if (!(await mgKakao.share({ blob, name: `${o.file}.png`, title: o.text(), description: o.title, url: o.url(), tryUrl: start(), size: [o.canvas.width, o.canvas.height] }))) out(true);
    });
    cb.addEventListener('click', async () => { window.mgTrack&&mgTrack('result_share',{method:'copy',test:slug}); const url = o.url(); note.textContent = (await copy(url)) ? TXT.copied : TXT.copyFail + url; });
    vb.addEventListener('click', () => { window.mgTrack&&mgTrack('result_share',{method:'save',test:slug}); out(false); });
    ab.addEventListener('click', () => { note.textContent = ''; o.again(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    others();
  }
  const origin = () => 'https://monglebee.com';
  const home = () => `${origin()}${pre}/test/${slug}/`;   // 시작 쪽 주소(언어 포함)
  window.mgTest = { en, lang, slug, setup, copy, TXT, home, pick: o => o[lang],
    resultUrl: key => `${origin()}${pre}/test/${slug}/r/${key}/`,
    date: () => new Intl.DateTimeFormat(en ? 'en-US' : 'ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date()),
    shortUrl: () => `monglebee.com${pre}/test/${slug}/` };
})();
