// 장난감 쪽 언어는 주소로만 정한다: /play/… 는 한국어, /en/play/… 는 영어. 쪽 안 언어 단추는 반대 언어 주소로 이동한다.
// 저장된 언어 설정(localStorage 안 lang)은 쪽 언어로 되돌려서 무시한다. <head> 에서 먼저 실행(기록 숫자 등 다른 값은 건드리지 않음).
(() => {
  const en = location.pathname.startsWith('/en/'), here = en ? 'en' : 'ko';
  const other = en ? location.pathname.replace(/^\/en\//, '/') : '/en' + location.pathname;
  let init = false;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      try { const v = JSON.parse(localStorage.getItem(k)); if (v && typeof v === 'object' && typeof v.lang === 'string' && v.lang !== here) { v.lang = here; localStorage.setItem(k, JSON.stringify(v)); } } catch {}
    }
  } catch {}
  document.addEventListener('click', e => {
    if (init || !e.target.closest('#lang')) return;
    e.stopImmediatePropagation(); e.preventDefault(); location.href = other + location.search;
  }, true);
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('lang'); if (!b) return;
    const label = en ? '한글' : 'English';
    // 쪽 자체 글이 처음엔 한국어라, 영어 주소에서는 한 번 눌러 영어 글로 시작한다(이동하지 않음).
    if (en && b.textContent.trim() === 'EN') { init = true; b.click(); init = false; }
    const fix = () => { if (b.textContent !== label) b.textContent = label; b.setAttribute('aria-label', en ? '한국어 쪽으로 가기' : 'Go to the English page'); b.lang = en ? 'ko' : 'en'; };
    fix(); new MutationObserver(fix).observe(b, { childList: true, characterData: true, subtree: true });
  });
})();
