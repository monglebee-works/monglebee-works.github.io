// 놀이터 장난감 공통 「공유 줄」(/play/toy-share.js): 결과 카드 아래에 링크 복사·이미지 저장·친구에게 보내기·다시 하기·다른 장난감 3개를 한 번에 붙인다.
// 기준은 /test/ 공통 틀(test-core.js)과 같은 차례·모양. 서버·외부 서비스·카카오 전용 단추·참여자 수 같은 숫자는 넣지 않는다(가짜 숫자 금지).
// 차례: ① 기존 「카드 저장·공유」 단추 = 기기 공유창(그림+결과 글+주소, 안 되면 링크 복사) ② 링크 복사 ③ 카드 이미지 저장 ④ 친구에게 보내기 ⑤ 다시 하기 ⑥ 다른 장난감 3개(?rec=<이 장난감>)
// 장난감 쪽이 할 일: 카드를 그릴 때 mgCard.draw(canvas, o) 를 쓰면 자동. 따로 그리는 쪽은 mgShare.note(canvas, {title, value, key}, 다시그리기함수) 를 카드 그릴 때마다 부른다.
// o.key: 결과 유형이 정해진 장난감(한숨 측정기·지구 끝까지 스크롤·바쁜 척 화면)만. 있으면 결과별 주소(/play/<이름>/r/<key>/)와 결과별 미리보기 그림이 나간다.
// o.line: 카톡 카드 제목을 장난감이 직접 정할 때, o.query: 링크 뒤에 붙일 「?…」(글씨자랑의 같은 글자로 도전하기).
// 문구를 고치려면 아래 TXT 한 곳, 「다시 하기」가 누를 단추는 AGAIN 한 곳.
(() => {
  const slug = (location.pathname.match(/play\/([^/]+)/) || [])[1];
  if (!slug) return;
  const ORIGIN = 'https://monglebee.com';
  const TXT = {
    ko: { copy: '링크 복사', save: '이미지 저장', dev: '다른 곳에 공유', more: '다른 곳에', devS: '다른 앱으로', saveHint: '저장한 그림을 인스타 스토리에 올려 봐요.', invite: '친구에게 보내기', again: '다시 하기', others: '다른 장난감',
      copied: '복사했어요. 붙여 넣어서 보내 보세요.', copyFail: '복사가 안 돼요. 주소를 직접 골라 복사해 주세요: ', saved: '카드를 저장했어요(내려받기 폴더 확인).', shared: '공유창을 열었어요.', closed: '공유를 닫았어요.',
      ask: '너는 어때?', inv: n => `${n} 해 볼래? 설치 없이 바로 눌러 볼 수 있어.` },
    en: { copy: 'Copy link', save: 'Save image', dev: 'Share elsewhere', more: 'Somewhere else', devS: 'Other apps', saveHint: 'Save the picture and post it to your Instagram story.', invite: 'Send to a friend', again: 'Try again', others: 'Other toys',
      copied: 'Copied. Paste it to send.', copyFail: 'Could not copy. Please copy this link by hand: ', saved: 'Card saved (check your downloads).', shared: 'Share sheet opened.', closed: 'Share closed.',
      ask: 'What about you?', inv: n => `Want to try “${n}”? No install, just press.` }
  };
  // 「다시 하기」가 누를 단추(없거나 눌러도 새 결과가 안 나오는 장난감은 null: 맨 위로만 올라간다)
  const AGAIN = { 'agree-button': '#again', 'backward-clock': '#press', 'coffee-left': '#again', coin: '#toss', 'earth-scroll': '#again', 'handwriting-fortune': '#clear', 'handwriting-card': '#clear', 'handwriting-contest': null, 'pen-contest': null, ladder: null, roulette: null, hold: '#go', 'late-snack': '#go',
    'life-receipt': '#again', 'look-busy': '#go', once: null, 'room-check': null, praise: '#go', 'resolution-expiry': '#again', 'sigh-meter': '#again', 'silly-award': '#again', 'slowest-loading': '#go', thumb: null, useless: '#press', words: '#go' };
  // 큰 단추 둘(카카오톡 공유·이미지 저장)만 두고 나머지(기기 공유·링크 복사)는 「다른 곳에」 한 칸 안에 접는 장난감(12/13 결심 유통기한부터)
  const SIMPLE = ['resolution-expiry'];
  const $ = s => document.querySelector(s);
  const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'ko');
  const pre = () => (lang() === 'en' ? '/en' : '');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let info = null;   // { canvas, o, redraw }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  }
  const toBlob = c => new Promise(ok => c.toBlob(ok, 'image/png'));
  const toyName = () => { const t = (window.MG_TOYS || []).find(x => x.slug === slug); return t ? t.name[lang()] : document.title.split(' · ')[0]; };
  const resultKey = () => { const k = info && info.o && info.o.key, ok = (window.MG_TOY_RESULTS || {})[slug]; return k && ok && ok.includes(k) ? k : null; };
  const resultUrl = () => { const k = resultKey(); return `${ORIGIN}${pre()}/play/${slug}/${k ? `r/${k}/` : ''}${(info && info.o.query) || ''}`; };
  const startUrl = () => `${ORIGIN}${pre()}/play/${slug}/${info && info.o.query ? info.o.query + '&' : '?'}rec=invite`;
  // 카톡 카드 제목 = 결과 한 줄 (예: 「한숨 측정기: 한숨 1.8초, 점심 메뉴 고민급!」)
  function resultLine() {
    const o = (info && info.o) || {}; if (o.line) return o.line;
    const res = [o.value, o.sub].filter(v => typeof v === 'string' && v).join(' · ').slice(0, 90);
    return `${o.title || toyName()}${res ? ': ' + res : ''}`;
  }
  const blobOf = async () => {
    if (window.mgCard) await window.mgCard.ready;
    if (info && info.redraw) await info.redraw();
    return info ? toBlob(info.canvas) : null;
  };

  const css = `.mgshare{margin:16px 0 0;padding:14px;background:var(--night-2);border:2px solid var(--night-3);box-shadow:4px 4px 0 var(--honey);color:var(--paper);text-align:left}
.mgshare[hidden]{display:none}
.mgshare .mgs-btn{display:block;width:100%;margin:10px 0 0;min-height:48px;padding:11px 10px;background:var(--night-3);color:var(--paper);border:2px solid var(--tin);border-radius:0;box-shadow:none;font:800 16px/1.3 var(--font-body);cursor:pointer;touch-action:manipulation}
.mgshare [hidden]{display:none}
.mgshare .mgs-btn:focus-visible{outline:3px solid var(--sky);outline-offset:3px}
.mgshare .mgs-hint{font-size:14px;line-height:1.5;color:var(--tin);margin:6px 0 0}
.mgshare .mgs-kn{font-size:14px;line-height:1.5;color:var(--tin);margin:6px 0 0;text-align:left}
.mgshare .mgs-note{font-size:14px;line-height:1.5;color:var(--honey);margin:8px 0 0;min-height:21px}
.mgshare .mgs-h{font:800 20px/1.35 var(--font-display);color:var(--paper);margin:22px 0 10px}
.mgshare .mgs-others{display:grid;grid-template-columns:1fr;gap:12px}
.mgshare .toy{padding:14px;text-align:left}
.mgshare .mgs-big{min-height:52px;margin:0 0 10px;background:var(--paper);color:var(--night-2);border-color:var(--paper);font-size:17px;box-shadow:0 4px 0 var(--night)}
.mgshare .mgs-more{margin:0 0 10px}
.mgshare .mgs-more summary{display:flex;align-items:center;justify-content:center;min-height:44px;border:2px solid var(--tin);font:700 15px/1.3 var(--font-body);cursor:pointer;list-style:none;touch-action:manipulation}
.mgshare .mgs-more summary::-webkit-details-marker{display:none}
.mgshare .mgs-more summary::after{content:"▾";margin-left:6px}
.mgshare .mgs-more[open] summary::after{content:"▴"}
.mgshare .mgs-more summary:focus-visible{outline:3px solid var(--sky);outline-offset:3px}
.mgshare .mgs-more .mg-mini{margin:8px 0 0}`;

  function mount() {
    const share = $('#share'); if (!share) return;
    document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
    const box = document.createElement('section'); box.className = 'mgshare'; box.setAttribute('aria-label', 'share'); box.hidden = true;
    box.innerHTML = `<button class="mgs-btn" type="button" data-a="dev"></button><button class="mgs-btn" type="button" data-a="copy"></button><button class="mgs-btn" type="button" data-a="save"></button><p class="mgs-hint"></p>
<button class="mgs-btn" type="button" data-a="again"></button><p class="mgs-note" role="status" aria-live="polite"></p>
<h2 class="mgs-h"></h2><div class="mgs-others"></div>`;
    (share.closest('.row, .actions') || share).after(box);
    const oth = $('#mgOthers');   // 쪽에 #mgOthers 가 있으면 「다른 장난감」 제목·목록은 공유 상자 밖(그 자리)에 둔다(넓은 화면에서 두 열 아래 한 줄로 쓰려고)
    if (oth) oth.append(box.querySelector('.mgs-h'), box.querySelector('.mgs-others'));
    const rt = oth || box;
    const note = box.querySelector('.mgs-note'), q = a => box.querySelector(`[data-a="${a}"]`);
    function labels() {
      const T = TXT[lang()], hint = box.querySelector('.mgs-hint'), more = box.querySelector('.mgs-more summary'); q('copy').textContent = T.copy; q('save').textContent = T.save;
      if (hint) hint.textContent = T.saveHint; if (more) more.textContent = T.more; if (q('again')) q('again').textContent = T.again;
      q('dev').textContent = more ? T.devS : T.dev; rt.querySelector('.mgs-h').textContent = T.others;
      const list = window.MG_TOYS || [], i = list.findIndex(t => t.slug === slug), L = lang();
      const pick = [...list.slice(i + 1), ...list.slice(0, Math.max(i, 0))].filter(t => t.slug !== slug).slice(0, 3);
      rt.querySelector('.mgs-others').innerHTML = pick.map(t => `<a class="toy" href="${pre()}/play/${t.slug}/?rec=${slug}" style="--c: var(--${t.color})"><span class="toy-icon"><img class="px" src="/img/px/play-${t.slug}.svg" width="16" height="16" alt=""></span><span class="toy-body"><strong>${esc(t.name[L])}</strong><span class="toy-say">${esc(t.desc[L])}</span></span></a>`).join('');
      if (q('again')) q('again').hidden = AGAIN[slug] === null;
    }
    function sync() {   // 기존 공유 단추가 보이고 쓸 수 있을 때만 줄을 보인다
      const on = !share.disabled && !share.hidden && !share.classList.contains('hide') && !!info;
      if (box.hidden === on) { box.hidden = !on; }
      labels();
    }
    new MutationObserver(sync).observe(share, { attributes: true, attributeFilter: ['class', 'disabled', 'hidden'] });
    new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.mgShare._sync = sync; sync();

    // ① 기기 공유창: 그림 파일만(글·주소는 카드 그림 안 띠에 있고 「링크 복사」·「친구에게 보내기」가 따로 있다). 공통: /mg-image.js
    const out = async share => {
      const blob = await blobOf(); if (!blob) return;
      const T = TXT[lang()], r = await mgImage.send(blob, `monglebee-${slug}.png`, { share });
      note.textContent = { shared: T.shared, closed: T.closed, saved: T.saved, opened: '' }[r];
    };
    const kb = mgKakao.button(); box.insertBefore(kb, box.firstChild);   // 카카오톡 공유(맨 앞 큰 단추)
    const ch = mgKakao.channel({ toy: slug });
    if (SIMPLE.includes(slug)) {   // 카카오톡 · 이미지 저장(큰 단추) · 「다른 곳에」(펼치면 기기 공유·링크 복사) · 채널 한 줄
      const more = document.createElement('details'); more.className = 'mgs-more'; more.innerHTML = '<summary></summary>';
      more.append(mgKakao.mini([q('dev'), q('copy')]));
      q('save').classList.add('mgs-big'); kb.after(q('save')); q('save').after(more); more.after(ch);
      box.querySelector('.mgs-hint').remove(); q('again').remove(); labels();
    } else { kb.after(ch); ch.after(mgKakao.mini([q('dev'), q('copy'), q('save')])); }
    if (window.mgKakaoNote) { const kn = document.createElement('p'); kn.className = 'mgs-kn'; kn.textContent = window.mgKakaoNote[lang()]; kb.after(kn); }   // 쪽이 알림 글을 정하면 카카오 단추 바로 아래 한 줄   // 그 아래 작은 줄: 다른 곳에 공유 · 링크 복사 · 이미지 저장
    kb.addEventListener('click', async () => {
      window.mgTrack&&mgTrack('kakao_share',{toy:slug});
      const blob = await blobOf(); if (!blob) return;
      if (!(await mgKakao.share({ blob, name: `monglebee-${slug}.png`, title: resultLine(), description: toyName(), url: resultUrl(), tryUrl: startUrl(), size: [info.canvas.width, info.canvas.height] }))) out(true);
    });
    const dev = () => { window.mgTrack&&mgTrack('result_share',{method:'device',toy:slug}); out(true); };
    q('dev').addEventListener('click', dev);
    share.addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); dev(); }, true);   // 장난감 쪽 기존 단추는 줄 안 단추로 대신하고 가린다
    share.style.display = 'none';
    q('copy').addEventListener('click', async () => { window.mgTrack&&mgTrack('result_share',{method:'copy',toy:slug}); const T = TXT[lang()], url = resultUrl(); note.textContent = (await copy(url)) ? T.copied : T.copyFail + url; });
    q('save').addEventListener('click', () => { window.mgTrack&&mgTrack('result_share',{method:'save',toy:slug}); out(false); });
    if (q('again')) q('again').addEventListener('click', () => {
      note.textContent = ''; const b = AGAIN[slug] && $(AGAIN[slug]); if (b && !b.disabled) b.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  window.mgShare = { note(canvas, o, redraw) { info = { canvas, o: o || {}, redraw }; if (window.mgShare._sync) window.mgShare._sync(); } };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mount) : mount();
})();
