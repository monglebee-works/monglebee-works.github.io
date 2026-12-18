// 놀이터 장난감 공통 반응: 주 단추를 누르면 단추가 튀어오르고, 결과 칸이 흔들리고, 픽셀 불꽃이 튄다. 소리는 없다.
// 움직임 줄이기 설정이면 site.css 가 깜빡임으로 바꾸고 불꽃은 만들지 않는다. 장난감 각자의 동작에는 손대지 않는다.
(() => {
  const MAIN = '#press, #go, #arena, #toss';            // 장난감마다 주 단추 id
  const SHOW = '#response, .orb, .panel, #result';       // 흔들 결과 칸 (문서 순서로 처음 것)
  const COLORS = ['var(--honey)', 'var(--pink)', 'var(--mint)', 'var(--sky)'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  document.addEventListener('click', e => {
    const b = e.target.closest(MAIN);
    if (!b) return;
    replay(b, 'boing');
    replay(document.querySelector(SHOW), 'shake');
    if (reduce.matches) return;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const n = b.id === 'arena' ? 6 : 12;                 // 엄지 마라톤은 연타라 적게
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const d = Math.min(r.width, r.height) / 2 + 40 + Math.random() * 70;
      s.className = 'toy-spark';
      s.style.cssText = `left:${x - 8}px;top:${y - 8}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;background:${COLORS[i % 4]}`;
      s.addEventListener('animationend', () => s.remove());
      setTimeout(() => s.remove(), 1500);   // 애니메이션이 꺼진 기기(동작 줄이기)에서도 치운다
      document.body.append(s);
    }
  });
})();
