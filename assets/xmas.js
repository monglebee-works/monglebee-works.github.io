// 크리스마스 인사(첫 화면 / 와 /en/ 만): 한국 시각 2026-12-24 00:00 ~ 12-26 00:00 전에만 카드·전구 줄·눈을 붙인다.
// 기간 밖이면 아무것도 하지 않는다. 기기 시간대와 상관없이 UTC+9로 날짜를 가른다. 지난 뒤에는 이 파일과 index 의 script 한 줄을 지우면 된다.
(function () {
  var day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  if (day !== "2026-12-24" && day !== "2026-12-25") return;
  var en = document.documentElement.lang === "en", eve = day === "2026-12-24";
  var t = en
    ? [eve ? "Merry Christmas Eve!" : "Merry Christmas!", eve ? "Have a warm and cozy night." : "Have a warm and happy day.", "Close"]
    : [eve ? "메리 크리스마스 이브!" : "메리 크리스마스!", eve ? "따뜻하고 포근한 밤 보내세요." : "따뜻하고 즐거운 하루 보내세요.", "닫기"];
  var bulbs = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="18"><path d="M0 3Q24 11 48 3T96 3" fill="none" stroke="#55555D" stroke-width="1.2"/><g stroke="#55555D" stroke-width="1"><rect x="14" y="7" width="7" height="9" rx="3.5" fill="#FFC93C"/><rect x="44.5" y="4" width="7" height="9" rx="3.5" fill="#C8473F"/><rect x="75" y="7" width="7" height="9" rx="3.5" fill="#3E8F66"/></g></svg>');
  var css = document.createElement("style");
  css.textContent =
    ".xm-lights{position:absolute;left:0;right:0;top:100%;height:18px;background:url('" + bulbs + "') repeat-x;pointer-events:none}" +
    ".xm-snow{position:fixed;inset:0;z-index:19;overflow:hidden;pointer-events:none}" +
    ".xm-snow i{position:absolute;top:-8px;border-radius:50%;background:#A9D0DE;opacity:.75;animation:xm-fall linear infinite}" +
    "@keyframes xm-fall{to{transform:translateY(105vh)}}" +
    "@media (prefers-reduced-motion:reduce){.xm-snow{display:none}}" +
    ".xm-card{border:var(--line);border-radius:var(--radius-lg);background:var(--surface);color:var(--ink);padding:0;max-width:min(320px,calc(100vw - 32px))}" +
    ".xm-card::backdrop{background:rgb(30 30 34/.35)}" +
    ".xm-in{padding:var(--s6) var(--s5) var(--s5);text-align:center}" +
    ".xm-bee{position:relative;width:72px;margin:0 auto var(--s4)}.xm-bee svg{position:absolute;left:20px;top:-12px}" +
    ".xm-t{font-family:var(--font-head);font-weight:700;font-size:var(--text-lg);margin:0}" +
    ".xm-p{font-family:var(--font-body);color:var(--ink-soft);margin:var(--s2) 0 var(--s5)}";
  document.head.appendChild(css);

  var head = document.querySelector(".site-head");
  if (head) { var l = document.createElement("div"); l.className = "xm-lights"; l.setAttribute("aria-hidden", "true"); head.appendChild(l); }
  var snow = document.createElement("div"), n = innerWidth < 600 ? 10 : 24;
  snow.className = "xm-snow"; snow.setAttribute("aria-hidden", "true");
  for (var i = 0; i < n; i++) {
    var s = 3 + (i % 3) * 1.5;
    snow.insertAdjacentHTML("beforeend", '<i style="left:' + ((i * 37) % 100) + "%;width:" + s + "px;height:" + s + "px;animation-duration:" + (9 + (i % 5) * 2) + "s;animation-delay:-" + ((i * 1.7) % 12).toFixed(1) + 's"></i>');
  }
  document.body.appendChild(snow);

  var seen = false;
  try { seen = localStorage.getItem("mb_xmas") === day; } catch (e) {}
  if (seen || !window.HTMLDialogElement) return;
  var d = document.createElement("dialog"), back = document.activeElement;
  d.className = "xm-card"; d.setAttribute("aria-labelledby", "xm-t");
  d.innerHTML = '<div class="xm-in"><div class="xm-bee"><img class="px" src="/img/px/jellybee-honey.svg" alt="" width="72" height="72">' +
    '<svg aria-hidden="true" width="44" height="34" viewBox="0 0 44 34"><path d="M4 26C8 10 20 2 34 6L40 18 32 14C26 12 22 18 22 26Z" fill="#C8473F"/><rect x="2" y="24" width="24" height="7" rx="3.5" fill="#FDFDFB" stroke="#DCDBD5"/><circle cx="39" cy="20" r="4" fill="#FDFDFB" stroke="#DCDBD5"/></svg></div>' +
    '<p class="xm-t" id="xm-t">' + t[0] + '</p><p class="xm-p">' + t[1] + '</p><button type="button" class="btn">' + t[2] + "</button></div>";
  document.body.appendChild(d);
  d.querySelector("button").onclick = function () { d.close(); };
  d.onclick = function (e) { if (e.target === d) d.close(); }; // 카드 바깥(배경) 누르기
  d.onclose = function () { try { localStorage.setItem("mb_xmas", day); } catch (e) {} d.remove(); if (back && back.focus) back.focus(); };
  d.showModal();
  d.querySelector("button").focus();
})();
