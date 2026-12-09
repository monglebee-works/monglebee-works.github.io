// 긴 문서(개인정보·약관·지원·도움말) 위에 「바로가기」를 만든다. 글은 건드리지 않는다.
// 주소 끝 #(언어 고르기)를 바꾸지 않도록 링크를 누르면 스크롤만 한다.
(function () {
  var docs = document.querySelectorAll('.doc section[lang], .doc section[data-l]');
  if (!docs.length) docs = document.querySelectorAll('.doc');
  docs.forEach(function (box, n) {
    var heads = box.querySelectorAll('h2');
    if (heads.length < 3) return;
    var lang = box.getAttribute('lang') || document.documentElement.lang;
    var nav = document.createElement('nav');
    nav.className = 'toc';
    nav.setAttribute('aria-label', lang === 'ko' ? '이 문서 바로가기' : 'Contents');
    var title = document.createElement('p');
    title.className = 'toc-title';
    title.textContent = lang === 'ko' ? '이 문서 바로가기' : 'Contents';
    var list = document.createElement('ol');
    heads.forEach(function (h, i) {
      h.id = h.id || 'toc-' + n + '-' + i;
      h.tabIndex = -1;
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      a.addEventListener('click', function (e) {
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
    heads[0].parentNode.insertBefore(nav, heads[0]);
  });
})();
