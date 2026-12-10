/* AI의 비밀언어 해독기(/test/ai-letter/) 화면 코드. 바꾸는 함수는 /test/ai-lang.js(MGAiLang). 글은 쪽의 data-* (언어 파일)에서 읽는다.
   글은 이 브라우저 안에서만 바꾼다: 서버 전송·외부 AI 호출·저장 없음. 공유 줄은 공통 틀 /test/test-core.js(mgTest.setup). */
(function (root) {
  var doc = root.document, cfg = doc.getElementById("letter"), A = root.MGAiLang;
  if (!cfg || !A) return;
  var $ = function (id) { return doc.getElementById(id); };
  var t = function (k) { return cfg.getAttribute("data-" + k); };
  var isEn = root.mgTest.en, src = $("src"), cvs = $("cardCanvas"), letter = "";
  var MODES = (t("modes") || "convert,compress,mixed").split(","), CARDMAX = 64, cardMode = MODES[MODES.length - 1];
  doc.querySelectorAll("#big [data-mode]").forEach(function (a) { if (MODES.indexOf(a.getAttribute("data-mode")) < 0) a.hidden = true; });
  var out = function (m) { return A[m](letter); };
  var modeName = function (m) { return doc.querySelector('.mode[data-mode="' + m + '"] h2').textContent; };

  /* 카드에는 고른 말의 앞부분만(화면의 글과 같은 글자: window.__card.c 가 화면 글에 들어 있어야 한다) */
  function cardOpts() {
    var full = out(cardMode), chars = Array.from(full), snip = chars.slice(0, CARDMAX).join("");
    root.__card = { c: snip, head: t("cardhead") };
    return { en: isEn, title: t("title"), kicker: t("cardhead"), value: snip + (chars.length > CARDMAX ? "…" : ""), sub: t("cardsub"), url: root.mgTest.shortUrl(), date: root.mgTest.date() };
  }
  var draw = function () { return root.mgCard.draw(cvs, cardOpts()); };

  function show() {
    letter = A.clip(src.value);
    if (src.value !== letter) src.value = letter;
    $("count").textContent = Array.from(letter).length + " / " + A.MAX;
    var has = letter.trim() !== "";
    $("result").hidden = !has; cvs.hidden = !has; $("shareBox").hidden = !has;
    if (!has) return;
    MODES.forEach(function (m) { $("out-" + m).textContent = out(m); });
    $("cover").hidden = !(A.coverage(letter) < 0.75); $("cover").textContent = t("cover");
    $("cardon").textContent = t("cardon") + modeName(cardMode);
    doc.querySelectorAll("[data-card]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-card") === cardMode)); });
    cvs.setAttribute("aria-label", t("cardalt")); draw();
  }

  function restore() {
    var raw = $("back").value.trim(), o = $("backOut"), e = $("backErr");
    e.textContent = ""; o.textContent = "";
    if (!raw) return;
    var v = A.hexDec(raw);
    if (v === null || v === "") e.textContent = t("backfail"); else o.textContent = v;
  }
  $("back").addEventListener("input", restore);
  src.addEventListener("input", show);
  $("f").addEventListener("submit", function (e) {
    e.preventDefault(); $("err").textContent = "";
    if (letter.trim() === "") { $("err").textContent = t("empty"); src.focus(); return; }
    $("result").scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  $("sample").addEventListener("click", function () { src.value = t("sample"); show(); });
  doc.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () { if (root.mgTrack) root.mgTrack("ailang_copy", { kind: { convert: "변환형", compress: "압축형", mixed: "혼합형" }[b.getAttribute("data-copy")] || b.getAttribute("data-copy") }); root.mgTest.copy(out(b.getAttribute("data-copy"))).then(function (ok) { $("shareNote").textContent = ok ? t("copied") : t("copyfail"); }); });
  });
  doc.querySelectorAll("[data-card]").forEach(function (b) { b.addEventListener("click", function () { cardMode = b.getAttribute("data-card"); show(); }); });

  root.mgTest.setup({
    canvas: cvs, draw: function () { return draw(); }, file: "monglebee-" + t("slug"), title: t("title"),
    text: function () { return t("sharetext"); },
    url: function () { return root.mgTest.home(); },               /* 글은 주소에 싣지 않는다: 시작 쪽 주소 */
    inviteText: function () { return t("friendtext"); },
    again: function () { src.value = ""; $("back").value = ""; $("err").textContent = ""; show(); restore(); src.focus(); }
  });
  root.mgCard.ready.then(function () { if (letter.trim()) draw(); });
  show();
})(window);
