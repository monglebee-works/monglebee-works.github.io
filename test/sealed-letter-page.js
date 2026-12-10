/* AI만 읽는 비밀편지(/test/ai-letter/) 화면 코드. 바꾸는 함수는 /test/sealed-letter.js(MGSeal). 글은 쪽의 data-* (언어 파일)에서 읽는다.
   편지는 이 브라우저 안에서만 바꾼다: 서버 전송·외부 AI 호출·저장 없음. 받는 사람에게는 링크 주소의 # 뒤에 담아 보낸다(# 뒤는 서버로 가지 않는다).
   카드 그림은 test-card.js 의 full 방식(내가 통째로 그림). 공유 줄은 공통 틀 /test/test-core.js(mgTest.setup). */
(function (root) {
  var doc = root.document, cfg = doc.getElementById("letter"), S = root.MGSeal;
  if (!cfg || !S) return;
  var $ = function (id) { return doc.getElementById(id); };
  var t = function (k) { return cfg.getAttribute("data-" + k); };
  var isEn = root.mgTest.en, src = $("src"), to = $("to"), cvs = $("cardCanvas"), cur = null, SNIP = 54;
  var track = function (n, p) { if (root.mgTrack) root.mgTrack(n, p || {}); };

  /* 카드 한 장(1080x1350): 편지봉투 + 밀랍 봉인. 모양을 바꾸려면 이 함수 한 곳. g 는 test-card.js 가 넘기는 도구 */
  function cardFull(c, g, o) {
    var col = g.css, night = col("night"), night2 = col("night-2"), night3 = col("night-3"), paper = col("paper"), honey = col("honey"), pink = col("pink"), sky = col("sky"), tin = col("tin");
    var px = function (x, y, w, h, f) { c.fillStyle = f; c.fillRect(x, y, w, h); };
    px(0, 0, g.W, g.H, night2); px(24, 24, g.W - 48, g.H - 48, night);
    var s = 11, rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }, zones = [[40, 40, 1000, 26], [40, 1296, 1000, 26], [40, 40, 26, 1280], [1014, 40, 26, 1280]];
    for (var i = 0; i < 36; i++) { var z = zones[i % 4], sz = i % 5 ? 6 : 12; px(z[0] + rnd() * (z[2] - sz), z[1] + rnd() * (z[3] - sz), sz, sz, [honey, paper, sky, night3][i % 4]); }
    c.textBaseline = "alphabetic"; c.textAlign = "left";
    if (g.imgs.icon) { c.imageSmoothingEnabled = false; c.drawImage(g.imgs.icon, g.X, 64, 64, 64); }
    c.fillStyle = honey; c.font = g.pix(42); c.fillText(o.en ? "Monglebee Works" : "몽글비제작소", g.X + 88, 112);
    c.textAlign = "center"; c.fillStyle = paper; g.fit(c, o.title, g.disp, 64, 44, 880, 1); c.fillText(o.title, 540, 232);
    /* 봉투: 어긋난 그림자 → 테두리 → 종이 → 접힌 날개(계단 모양) */
    var bx = 120, by = 290, bw = 840, bh = 470, cell = 12;
    px(bx + 14, by + 14, bw, bh, pink); px(bx, by, bw, bh, night3); px(bx + 6, by + 6, bw - 12, bh - 12, paper);
    for (var k = 0; k < (bw - 12) / 2 / cell; k++) {   // 날개: 위 가장자리에서 가운데 아래로 내려오는 계단
      var fx = bx + 6 + k * cell, fy = by + 6 + k * cell * 0.62 | 0, len = (bw - 12) - 2 * k * cell;
      px(fx, fy, len, cell, k % 2 ? "#EADFBF" : "#E2D5AE"); px(fx, fy + cell - 4, 4, 4, night3); px(fx + len - 4, fy + cell - 4, 4, 4, night3);
    }
    /* 밀랍 봉인: 칸으로 만든 동그라미 + 가운데 몽글비 도장 */
    var cx = 540, cy = 560, rad = 84, u = 12, wax = "#C8456F", waxDark = "#8F2D52";
    for (var yy = -rad; yy <= rad; yy += u) for (var xx = -rad; xx <= rad; xx += u) { var d = Math.hypot(xx + u / 2, yy + u / 2); if (d <= rad) px(cx + xx, cy + yy, u, u, d > rad - u ? waxDark : (xx + yy < -rad * 0.6 && d < rad - u * 2 ? pink : wax)); }
    if (g.imgs.stamp) { c.imageSmoothingEnabled = false; c.drawImage(g.imgs.stamp, cx - 40, cy - 40, 80, 80); }
    c.fillStyle = night2; g.fit(c, o.toLine, g.disp, 48, 30, 700, 1); c.fillText(o.toLine, 540, 712);
    /* 아래: 안내 · 봉인된 글 · 붙여 넣는 곳 */
    c.fillStyle = paper; var hs = g.fit(c, o.head, g.disp, 56, 36, 900, 0, 130); hs[1].forEach(function (l, i) { c.fillText(l, 540, 850 + i * hs[0] * 1.25); });
    var py = 850 + hs[1].length * hs[0] * 1.25 - 10, ph = 1150 - py - 80;
    g.panel(c, 100, py, 880, ph, night2, night3, sky);
    c.fillStyle = honey; var cs = g.fit(c, o.snip, g.body, 40, 28, 800, 0, ph - 40); var ch = cs[0] * 1.3;
    cs[1].forEach(function (l, i) { c.fillText(l, 540, py + (ph - ch * cs[1].length) / 2 + cs[0] + i * ch); });
    c.fillStyle = sky; g.fit(c, o.ask, g.disp, 44, 30, 900, 1); c.fillText(o.ask, 540, 1180);
    c.fillStyle = tin; c.font = g.body(34); c.fillText(o.date, 540, 1236); c.fillStyle = paper; c.font = g.body(30); c.fillText(o.url, 540, 1282);
  }

  var snipOf = function (letter) { var h = S.seal(letter), chars = Array.from(h); return { c: chars.slice(0, SNIP).join("").replace(/ $/, ""), more: chars.length > SNIP }; };
  function cardOpts(m) {
    var sn = snipOf(m.letter), snip = sn.c + (sn.more ? " …" : ""), toLine = t("to") + (m.to || t("anon"));
    root.__card = { c: sn.c, head: t("cardhead") };   /* 화면의 봉인된 글에 들어 있어야 한다(qa 가 비교) */
    return { en: isEn, title: t("title"), full: cardFull, toLine: toLine, head: t("cardhead"), snip: snip, ask: t("cardask"), url: root.mgTest.shortUrl(), date: root.mgTest.date() };
  }
  var draw = function () { return root.mgCard.draw(cvs, cardOpts(cur)); };
  var link = function () { return root.mgTest.home() + "?letter=1" + S.hashOf(cur.to, cur.letter); };   /* ?letter=1: 카톡이 # 뒤를 자르면 받는 사람 화면이 「잘려서 왔어요」를 보여 주는 표시 */

  function hideResult() { cur = null; $("result").hidden = true; cvs.hidden = true; $("shareBox").hidden = true; }
  function seal() {
    var letter = S.clipLetter(src.value);
    if (src.value !== letter) src.value = letter;
    $("count").textContent = Array.from(letter).length + " / " + S.LETTER_MAX;
    return letter;
  }
  src.addEventListener("input", function () { seal(); hideResult(); });
  to.addEventListener("input", hideResult);
  $("f").addEventListener("submit", function (e) {
    e.preventDefault(); $("err").textContent = "";
    var letter = seal();
    if (letter.trim() === "") { $("err").textContent = t("empty"); src.focus(); return; }
    cur = { to: S.clipName(to.value), letter: letter };
    $("sealed").textContent = S.seal(letter); cvs.setAttribute("aria-label", t("cardalt"));
    $("result").hidden = false; cvs.hidden = false; $("shareBox").hidden = false; draw();
    track("secretletter_seal", { lang: isEn ? "en" : "ko" });
    $("result").scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  $("sample").addEventListener("click", function () { to.value = t("sampleto"); src.value = t("sample"); seal(); hideResult(); });
  $("copySealed").addEventListener("click", function () { track("secretletter_copy", { who: "sender" }); root.mgTest.copy(S.seal(cur.letter)).then(function (ok) { $("shareNote").textContent = ok ? t("copied") : t("copyfail"); $("copySealed").textContent = ok ? t("copied") : t("copyfail"); }); });

  /* 받는 사람: 링크의 # 뒤에서 읽는다. 못 읽으면 쓰기 화면 그대로. */
  function route() {
    var m = S.parse(root.location.hash), cut = !m && (/[?&]letter=1\b/.test(root.location.search) || /\bh=/.test(root.location.hash)), recv = $("recv");
    recv.hidden = !m && !cut; $("writer").hidden = !recv.hidden;
    $("cutBox").hidden = !cut; $("recvCard").hidden = $("recvBox").hidden = $("recvH").hidden = cut;
    if (!m) { if (cut) track("secretletter_cut", { lang: isEn ? "en" : "ko" }); return; }
    $("recvTo").textContent = t("to") + (m.to || t("anon")); $("recvSealed").textContent = S.seal(m.letter);
    $("recvCard").setAttribute("aria-label", t("cardalt")); drawRecv(m);
  }
  function drawRecv(m) { root.mgCard.draw($("recvCard"), cardOpts(m)); }
  $("recvCopy").addEventListener("click", function () { var m = S.parse(root.location.hash); if (!m) return; track("secretletter_copy", { who: "receiver" }); root.mgTest.copy(S.seal(m.letter)).then(function (ok) { $("recvCopy").textContent = ok ? t("copied") : t("copyfail"); }); });
  $("recvWrite").addEventListener("click", function () { root.history.replaceState(null, "", root.location.pathname); route(); root.scrollTo(0, 0); to.focus(); });
  root.addEventListener("hashchange", route);

  root.mgTest.setup({
    canvas: cvs, draw: function () { return draw(); }, file: "monglebee-" + t("slug"), title: t("title"),
    text: function () { return t("sharetext"); },
    url: function () { return link(); },
    again: function () { src.value = ""; to.value = ""; $("err").textContent = ""; seal(); hideResult(); to.focus(); }
  });
  root.mgCard.ready.then(function () { if (cur) draw(); var m = S.parse(root.location.hash); if (m) drawRecv(m); });
  seal(); route(); if (S.parse(root.location.hash)) track("secretletter_open", { lang: isEn ? "en" : "ko" });
})(window);
