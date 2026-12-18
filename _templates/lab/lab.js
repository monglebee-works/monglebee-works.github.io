// 몽글비 AI 랩 공통: 도구 찾기(첫 화면), 알려 주기(카톡·다른 앱·주소 복사), 결과 저장·복사 도우미(window.lab).
// 우리 코드가 바깥으로 보내는 요청은 없다(공개 주소의 클라우드플레어 방문 통계 꼬리표는 별도). 카카오톡 단추를 누를 때만 /mg-kakao.js 가 카카오 SDK 를 받는다.
// 공유 주소는 이 쪽의 대표 주소(canonical) 그대로: 쓴 글·파일·고른 값은 넣지 않는다.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const pageUrl = () => ($('link[rel="canonical"]') || {}).href || location.origin + location.pathname;
  const meta = n => ($(`meta[property="${n}"]`) || {}).content || '';

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => fallback(text));
    return Promise.resolve(fallback(text));
  }
  function fallback(text) {
    const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  }
  function save(name, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  window.lab = { copy, save, $ };

  // 도구 찾기: 낱말이 이름·설명·data-words 에 있으면 보인다
  const find = $('#find');
  if (find) {
    const items = [...document.querySelectorAll('[data-tool]')], none = $('#find-none');
    find.addEventListener('input', () => {
      const q = find.value.trim().toLowerCase().replace(/\s+/g, ' ');
      let shown = 0;
      items.forEach(el => {
        const hay = (el.textContent + ' ' + el.dataset.words).toLowerCase();
        const hit = !q || q.split(' ').every(w => hay.includes(w));
        el.hidden = !hit; shown += hit;
      });
      none.textContent = q && !shown ? '맞는 도구가 아직 없어요. 다른 낱말로 찾아보세요.' : '';
    });
  }

  // 알려 주기
  const say = $('[data-share-say]');
  const tell = m => { if (say) say.textContent = m; };
  document.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', async () => {
    // 결과 한 줄(window.lab.line)은 도구 js 가 결과를 낼 때 넣는다. 넣은 글·파일은 담지 않는다.
    const url = pageUrl(), title = meta('og:title') || document.title, line = window.lab.line || '', description = line || meta('og:description');
    const kind = b.dataset.share, both = line ? line + '\n' + url : url;
    if (kind === 'kakao') {
      tell('카카오톡을 여는 중이에요.');
      const ok = window.mgKakao && await mgKakao.share({ title, description, url, tryUrl: url, cta: '도구 열기' });
      if (ok) return tell('');
      return tell((await copy(both)) ? '카카오톡을 열지 못해서 복사했어요. 대화방에 붙여 넣어 주세요.' : '카카오톡을 열지 못했어요. 복사 단추를 눌러 주세요.');
    }
    if (kind === 'sns' && navigator.share) {
      try { await navigator.share(line ? { title, text: line, url } : { title, url }); return tell(''); } catch (e) { if (e && e.name === 'AbortError') return tell(''); }
    }
    tell((await copy(both)) ? (line ? '결과 한 줄과 주소를 복사했어요. 원하는 곳에 붙여 넣어 주세요.' : '주소를 복사했어요. 원하는 곳에 붙여 넣어 주세요.') : '복사하지 못했어요. 주소창의 주소를 길게 눌러 복사해 주세요.');
  }));
})();
