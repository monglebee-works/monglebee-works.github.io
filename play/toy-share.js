// 놀이터 장난감 공통 「공유 줄」(/play/toy-share.js): 결과 카드 아래에 링크 복사·이미지 저장·친구에게 보내기·다시 하기·다른 장난감 3개를 한 번에 붙인다.
// 기준은 /test/ 공통 틀(test-core.js)과 같은 차례·모양. 서버·외부 서비스·카카오 전용 단추·참여자 수 같은 숫자는 넣지 않는다(가짜 숫자 금지).
// 차례: ① 기존 「카드 저장·공유」 단추 = 기기 공유창(그림+결과 글+주소, 안 되면 링크 복사) ② 링크 복사 ③ 카드 이미지 저장 ④ 친구에게 보내기 ⑤ 다시 하기 ⑥ 다른 장난감 3개(?rec=<이 장난감>)
// 장난감 쪽이 할 일: 카드를 그릴 때 mgCard.draw(canvas, o) 를 쓰면 자동. 따로 그리는 쪽은 mgShare.note(canvas, {title, value, key}, 다시그리기함수) 를 카드 그릴 때마다 부른다.
// o.key: 결과 유형이 정해진 장난감(한숨 측정기·지구 끝까지 스크롤·바쁜 척 화면)만. 있으면 결과별 주소(/play/<이름>/r/<key>/)와 결과별 미리보기 그림이 나간다.
// 문구를 고치려면 아래 TXT 한 곳, 「다시 하기」가 누를 단추는 AGAIN 한 곳.
(() => {
  const slug = (location.pathname.match(/play\/([^/]+)/) || [])[1];
  if (!slug) return;
  const ORIGIN = 'https://monglebee-works.github.io';
  const TXT = {
    ko: { copy: '링크 복사', save: '카드 이미지 저장', saveHint: '저장한 그림을 인스타 스토리에 올려 봐요.', invite: '친구에게 보내기', again: '다시 하기', others: '다른 장난감',
      copied: '복사했어요. 붙여 넣어서 보내 보세요.', copyFail: '복사가 안 돼요. 주소를 직접 골라 복사해 주세요: ', saved: '카드를 저장했어요(내려받기 폴더 확인).', shared: '공유창을 열었어요.', closed: '공유를 닫았어요.',
      ask: '너는 어때?', inv: n => `${n} 해 볼래? 설치 없이 바로 눌러 볼 수 있어.` },
    en: { copy: 'Copy link', save: 'Save card image', saveHint: 'Save the picture and post it to your Instagram story.', invite: 'Send to a friend', again: 'Try again', others: 'Other toys',
      copied: 'Copied. Paste it to send.', copyFail: 'Could not copy. Please copy this link by hand: ', saved: 'Card saved (check your downloads).', shared: 'Share sheet opened.', closed: 'Share closed.',
      ask: 'What about you?', inv: n => `Want to try “${n}”? No install, just press.` }
  };
  // 「다시 하기」가 누를 단추(없거나 눌러도 새 결과가 안 나오는 장난감은 null: 맨 위로만 올라간다)
  const AGAIN = { 'agree-button': '#again', 'backward-clock': '#press', 'coffee-left': '#again', coin: '#toss', 'earth-scroll': '#again', 'handwriting-fortune': '#clear', hold: '#go', 'late-snack': '#go',
    'life-receipt': '#again', 'look-busy': '#go', once: null, praise: '#go', 'resolution-expiry': '#again', 'sigh-meter': '#again', 'silly-award': '#again', 'slowest-loading': '#go', thumb: null, useless: '#press', words: '#go' };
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
  const resultUrl = () => { const k = resultKey(); return `${ORIGIN}${pre()}/play/${slug}/${k ? `r/${k}/` : ''}`; };
  const startUrl = () => `${ORIGIN}${pre()}/play/${slug}/?rec=invite`;
  // 같이 보내는 글 = 결과 + 질문 (예: 「한숨 측정기: 한숨 1.8초, 점심 메뉴 고민급! 너는 어때?」)
  function shareText() {
    const o = (info && info.o) || {}, T = TXT[lang()], res = [o.value, o.sub].filter(v => typeof v === 'string' && v).join(' · ').slice(0, 90);
    return `${o.title || toyName()}${res ? ': ' + res + (/[.!?。]$/.test(res) ? '' : '.') : ''} ${T.ask}`;
  }
  const blobOf = async () => {
    if (window.mgCard) await window.mgCard.ready;
    if (info && info.redraw) await info.redraw();
    return info ? toBlob(info.canvas) : null;
  };

  const css = `.mgshare{margin:16px 0 0;padding:14px;background:var(--night-2);border:2px solid var(--night-3);box-shadow:4px 4px 0 var(--honey);color:var(--paper);text-align:left}
.mgshare[hidden]{display:none}
.mgshare .mgs-btn{display:block;width:100%;margin:10px 0 0;min-height:48px;padding:11px 10px;background:var(--night-3);color:var(--paper);border:2px solid var(--tin);border-radius:0;box-shadow:none;font:800 16px/1.3 var(--font-body);cursor:pointer;touch-action:manipulation}
.mgshare .mgs-btn:first-child{margin-top:0}
.mgshare .mgs-btn:focus-visible{outline:3px solid var(--sky);outline-offset:3px}
.mgshare .mgs-hint{font-size:14px;line-height:1.5;color:var(--tin);margin:6px 0 0}
.mgshare .mgs-note{font-size:14px;line-height:1.5;color:var(--honey);margin:8px 0 0;min-height:21px}
.mgshare .mgs-h{font:800 20px/1.35 var(--font-display);color:var(--paper);margin:22px 0 10px}
.mgshare .mgs-others{display:grid;grid-template-columns:1fr;gap:12px}
.mgshare .toy{padding:14px;text-align:left}`;

  function mount() {
    const share = $('#share'); if (!share) return;
    document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
    const box = document.createElement('section'); box.className = 'mgshare'; box.setAttribute('aria-label', 'share'); box.hidden = true;
    box.innerHTML = `<button class="mgs-btn" type="button" data-a="copy"></button><button class="mgs-btn" type="button" data-a="save"></button><p class="mgs-hint"></p>
<button class="mgs-btn" type="button" data-a="invite"></button><button class="mgs-btn" type="button" data-a="again"></button><p class="mgs-note" role="status" aria-live="polite"></p>
<h2 class="mgs-h"></h2><div class="mgs-others"></div>`;
    (share.closest('.row, .actions') || share).after(box);
    const note = box.querySelector('.mgs-note'), q = a => box.querySelector(`[data-a="${a}"]`);
    function labels() {
      const T = TXT[lang()]; q('copy').textContent = T.copy; q('save').textContent = T.save; box.querySelector('.mgs-hint').textContent = T.saveHint;
      q('invite').textContent = T.invite; q('again').textContent = T.again; box.querySelector('.mgs-h').textContent = T.others;
      const list = window.MG_TOYS || [], i = list.findIndex(t => t.slug === slug), L = lang();
      const pick = [...list.slice(i + 1), ...list.slice(0, Math.max(i, 0))].filter(t => t.slug !== slug).slice(0, 3);
      box.querySelector('.mgs-others').innerHTML = pick.map(t => `<a class="toy" href="${pre()}/play/${t.slug}/?rec=${slug}" style="--c: var(--${t.color})"><span class="toy-icon"><img class="px" src="/img/px/play-${t.slug}.svg" width="16" height="16" alt=""></span><span class="toy-body"><strong>${esc(t.name[L])}</strong><span class="toy-say">${esc(t.desc[L])}</span></span></a>`).join('');
      q('again').hidden = AGAIN[slug] === null;
    }
    function sync() {   // 기존 공유 단추가 보이고 쓸 수 있을 때만 줄을 보인다
      const on = !share.disabled && !share.hidden && !share.classList.contains('hide') && !!info;
      if (box.hidden === on) { box.hidden = !on; }
      labels();
    }
    new MutationObserver(sync).observe(share, { attributes: true, attributeFilter: ['class', 'disabled', 'hidden'] });
    new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.mgShare._sync = sync; sync();

    // ① 기기 공유창: 그림 + 결과 글 + 결과 주소. 안 되면 링크 복사.
    share.addEventListener('click', async e => {
      e.stopImmediatePropagation(); e.preventDefault();
      window.mgTrack&&mgTrack('result_share',{method:'device',toy:slug});
      const blob = await blobOf(); if (!blob) return;
      const T = TXT[lang()], url = resultUrl(), text = `${shareText()}\n${url}`;   // 파일과 같이 보내면 주소가 빠지는 곳이 있어 글에도 넣는다
      const file = new File([blob], `monglebee-${slug}.png`, { type: 'image/png' });
      if (navigator.share) {
        try {
          const withFile = !navigator.canShare || navigator.canShare({ files: [file] });
          await navigator.share(withFile ? { files: [file], title: toyName(), text, url } : { title: toyName(), text, url });
          note.textContent = T.shared; return;
        } catch (err) { if (err && err.name === 'AbortError') { note.textContent = T.closed; return; } }
      }
      note.textContent = (await copy(url)) ? T.copied : T.copyFail + url;
    }, true);
    q('copy').addEventListener('click', async () => { window.mgTrack&&mgTrack('result_share',{method:'copy',toy:slug}); const T = TXT[lang()], url = resultUrl(); note.textContent = (await copy(url)) ? T.copied : T.copyFail + url; });
    q('save').addEventListener('click', async () => {
      window.mgTrack&&mgTrack('result_share',{method:'save',toy:slug});
      const blob = await blobOf(); if (!blob) return;
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `monglebee-${slug}.png`; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000); note.textContent = TXT[lang()].saved;
    });
    q('invite').addEventListener('click', async () => {
      window.mgTrack&&mgTrack('result_share',{method:'invite',toy:slug});   // 결과가 아니라 시작 주소(받은 친구가 처음부터 해 봄)
      const T = TXT[lang()], url = startUrl(), text = `${T.inv(toyName())}\n${url}`;
      if (navigator.share) { try { await navigator.share({ title: toyName(), text, url }); note.textContent = T.shared; return; } catch (err) { if (err && err.name === 'AbortError') { note.textContent = T.closed; return; } } }
      note.textContent = (await copy(url)) ? T.copied : T.copyFail + url;
    });
    q('again').addEventListener('click', () => {
      note.textContent = ''; const b = AGAIN[slug] && $(AGAIN[slug]); if (b && !b.disabled) b.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  window.mgShare = { note(canvas, o, redraw) { info = { canvas, o: o || {}, redraw }; if (window.mgShare._sync) window.mgShare._sync(); } };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', mount) : mount();
})();
