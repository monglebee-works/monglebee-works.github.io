// 긴 문서(개인정보·약관·지원·도움말) 위에 「바로가기」를 만든다. 글은 건드리지 않는다.
// 주소 끝 #(언어 고르기)를 바꾸지 않도록 링크를 누르면 스크롤만 한다.
(function () {
  var TITLES = { ko: '이 문서 바로가기', en: 'Contents', ja: '目次', zh: '目录', de: 'Inhalt', fr: 'Sommaire', es: 'Contenido', it: 'Indice', pt: 'Índice', vi: 'Mục lục' };
  var docs = document.querySelectorAll('.doc section[lang], .doc section[data-l]');
  if (!docs.length) docs = document.querySelectorAll('.doc');
  docs.forEach(function (box, n) {
    var heads = box.querySelectorAll('h2:not(.h1like)');   // 한국어 쪽 제목 아래 h2 만. 다른 언어의 쪽 제목(h2.h1like)은 목록에서 뺀다
    if (heads.length < 3) return;
    var lang = box.getAttribute('lang') || document.documentElement.lang;
    var base = (lang || 'en').split('-')[0];
    var T = TITLES[base] || TITLES[lang] || 'Contents';
    var nav = document.createElement('nav');
    nav.className = 'toc';
    nav.setAttribute('aria-label', T);
    var title = document.createElement('p');
    title.className = 'toc-title';
    title.textContent = T;
    var list = document.createElement('ol');
    heads.forEach(function (h, i) {
      h.id = h.id || 'toc-' + n + '-' + i;
      h.tabIndex = -1;
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // 새 탭·새 창 열기는 그대로 둔다
        e.preventDefault();
        h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        h.focus({ preventScroll: true });
      });
      var li = document.createElement('li');
      li.appendChild(a);
      list.appendChild(li);
    });
    nav.appendChild(title);
    nav.appendChild(list);
    var like = box.querySelector('h2.h1like');   // 제목 바로 아래에 둔다
    if (like && like.parentNode === heads[0].parentNode) like.parentNode.insertBefore(nav, like.nextSibling);
    else heads[0].parentNode.insertBefore(nav, heads[0]);
  });
})();
