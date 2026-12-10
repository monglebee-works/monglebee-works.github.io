/* 편지 놀이 2개(AI만 읽는 비밀 편지 /test/ai-letter/, 한영키 깜빡 편지 /test/kbd-letter/)의 공통 코드.
   모두 이 브라우저 안에서만 바꾼다: 서버 전송·외부 AI 호출·저장 없음. 글은 쪽의 data-* 속성(언어 파일)에서 읽는다.
   바꾸는 함수는 위쪽(node 시험에서도 쓴다: _build/test_letters.js). 화면 코드는 아래쪽(공통 틀 /test/test-core.js 의 mgTest.setup 에 붙는다). */
(function (root) {
  var MAX = 50; /* 입력 글자 수 (긴 글은 AI가 틀릴 수 있어 시험한 범위 안으로) */

  /* ---------- 1. Base64 (UTF-8) ---------- */
  function b64enc(text) {
    var bytes = new TextEncoder().encode(text), s = "";
    bytes.forEach(function (b) { s += String.fromCharCode(b); });
    return btoa(s);
  }
  /* 맨 앞 안내 줄(한·영)이나 「…:」 앞부분이 붙어 있어도 덩어리만 골라 푼다. 못 풀면 null. */
  function b64dec(raw) {
    var s = String(raw).trim();
    var i = Math.max(s.lastIndexOf(":"), s.lastIndexOf("："));
    if (i >= 0) s = s.slice(i + 1);
    s = s.replace(/\s+/g, "");
    if (!s || s.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
    try {
      var bin = atob(s), bytes = new Uint8Array(bin.length);
      for (var k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (e) { return null; }
  }

  /* ---------- 2. 두벌식 자판 (한영키를 깜빡하고 영문 상태로 친 글자) ---------- */
  var CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ".split("");
  var JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ".split("");
  var JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
  /* 낱자 → 자판 글쇠. 겹받침·겹모음은 글쇠 둘 (ㄳ→rt, ㅘ→hk). 쌍자음·ㅒ·ㅖ는 Shift 라 대문자. */
  var KEY = {
    ㄱ: "r", ㄲ: "R", ㄴ: "s", ㄷ: "e", ㄸ: "E", ㄹ: "f", ㅁ: "a", ㅂ: "q", ㅃ: "Q", ㅅ: "t", ㅆ: "T", ㅇ: "d", ㅈ: "w", ㅉ: "W", ㅊ: "c", ㅋ: "z", ㅌ: "x", ㅍ: "v", ㅎ: "g",
    ㅏ: "k", ㅐ: "o", ㅑ: "i", ㅒ: "O", ㅓ: "j", ㅔ: "p", ㅕ: "u", ㅖ: "P", ㅗ: "h", ㅛ: "y", ㅜ: "n", ㅠ: "b", ㅡ: "m", ㅣ: "l",
    ㅘ: "hk", ㅙ: "ho", ㅚ: "hl", ㅝ: "nj", ㅞ: "np", ㅟ: "nl", ㅢ: "ml",
    ㄳ: "rt", ㄵ: "sw", ㄶ: "sg", ㄺ: "fr", ㄻ: "fa", ㄼ: "fq", ㄽ: "ft", ㄾ: "fx", ㄿ: "fv", ㅀ: "fg", ㅄ: "qt"
  };
  var LETTER = {}; /* 글쇠 → 낱자 (한 글쇠짜리만) */
  Object.keys(KEY).forEach(function (j) { if (KEY[j].length === 1) LETTER[KEY[j]] = j; });
  var VOWEL2 = { ㅗㅏ: "ㅘ", ㅗㅐ: "ㅙ", ㅗㅣ: "ㅚ", ㅜㅓ: "ㅝ", ㅜㅔ: "ㅞ", ㅜㅣ: "ㅟ", ㅡㅣ: "ㅢ" };
  var FINAL2 = { ㄱㅅ: "ㄳ", ㄴㅈ: "ㄵ", ㄴㅎ: "ㄶ", ㄹㄱ: "ㄺ", ㄹㅁ: "ㄻ", ㄹㅂ: "ㄼ", ㄹㅅ: "ㄽ", ㄹㅌ: "ㄾ", ㄹㅍ: "ㄿ", ㄹㅎ: "ㅀ", ㅂㅅ: "ㅄ" };
  var SPLIT = {}; /* 겹받침 → [앞, 뒤] */
  Object.keys(FINAL2).forEach(function (p) { SPLIT[FINAL2[p]] = [p[0], p[1]]; });
  var isV = function (j) { return JUNG.indexOf(j) >= 0; };

  function kbdEnc(text) {
    var out = "", latin = "";
    var flush = function () { if (latin) { out += "{" + latin + "}"; latin = ""; } };
    Array.from(String(text)).forEach(function (ch) {
      var c = ch.charCodeAt(0);
      if (/[A-Za-z]/.test(ch)) { latin += ch; return; } /* 영어 낱말은 {} 로 감싸 되돌릴 때 한글로 바뀌지 않게 지킨다 */
      flush();
      if (c >= 0xAC00 && c <= 0xD7A3) {
        var n = c - 0xAC00;
        out += KEY[CHO[Math.floor(n / 588)]] + KEY[JUNG[Math.floor((n % 588) / 28)]] + (n % 28 ? KEY[JONG[n % 28]] : "");
      } else out += KEY[ch] || ch; /* 낱자(ㅋㅋ, ㅏ)는 글쇠로, 숫자·기호·띄어쓰기는 그대로 */
    });
    flush();
    return out;
  }

  function kbdDec(text) {
    var out = "", L = "", V = "", T = ""; /* 만드는 중인 글자: 첫소리·가운뎃소리·받침 */
    function done() {
      if (L && V) { var l = CHO.indexOf(L), t = JONG.indexOf(T); out += String.fromCharCode(0xAC00 + (l * 21 + JUNG.indexOf(V)) * 28 + (t > 0 ? t : 0)); }
      else out += L + V + T;
      L = V = T = "";
    }
    function jamo(j) {
      if (isV(j)) {
        if (!L && !V) { out += j; return; }          /* 홀로 선 모음 */
        if (!V) { V = j; return; }
        if (!T) { if (VOWEL2[V + j]) { V = VOWEL2[V + j]; return; } done(); out += j; return; }
        var t = T, nl;                               /* 받침이 다음 글자의 첫소리로 넘어간다 (겹받침이면 뒤쪽만) */
        if (SPLIT[t]) { T = SPLIT[t][0]; nl = SPLIT[t][1]; } else { T = ""; nl = t; }
        done(); L = nl; V = j; return;
      }
      if (!L) { L = j; return; }
      if (!V) { done(); L = j; return; }
      if (!T) { if (JONG.indexOf(j) > 0) T = j; else { done(); L = j; } return; }
      if (FINAL2[T + j]) { T = FINAL2[T + j]; return; }
      done(); L = j;
    }
    var s = String(text), i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (ch === "{") { var e = s.indexOf("}", i); if (e > i) { done(); out += s.slice(i + 1, e); i = e + 1; continue; } }
      var low = ch.toLowerCase();
      if (/[A-Za-z]/.test(ch)) jamo(LETTER[ch] || LETTER[low]); /* Shift 가 없는 글쇠의 대문자는 같은 낱자 */
      else { done(); out += ch; }
      i++;
    }
    done();
    return out;
  }

  /* 입력은 50자까지 (이모지 같은 두 칸짜리 글자도 한 글자로 센다) */
  function clip(text) { return Array.from(String(text)).slice(0, MAX).join(""); }

  var api = { MAX: MAX, b64enc: b64enc, b64dec: b64dec, kbdEnc: kbdEnc, kbdDec: kbdDec, clip: clip };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.MGLetter = api;

  /* ---------- 3. 화면 ---------- */
  var doc = root.document, cfg = doc.getElementById("letter");
  if (!cfg) return;
  var $ = function (id) { return doc.getElementById(id); };
  var t = function (k) { return cfg.getAttribute("data-" + k); };
  var mode = cfg.getAttribute("data-mode"), isEn = root.mgTest.en;
  var enc = mode === "b64" ? b64enc : kbdEnc, dec = mode === "b64" ? b64dec : kbdDec;
  var src = $("src"), cardSnippet = "", letter = "", cvs = $("cardCanvas");

  var cipher = function () { return enc(letter); };
  var fullLetter = function () { return t("head") + "\n" + cipher(); };

  /* 카드에는 암호 덩어리 앞부분만(화면의 글과 같은 글자: window.__card.c 가 화면 글에 들어 있어야 한다) */
  function cardOpts() {
    var c = cipher(); cardSnippet = c.slice(0, 64);
    root.__card = { c: cardSnippet, head: t("cardhead") };
    return { en: isEn, title: t("title"), kicker: t("cardhead"), value: cardSnippet + (c.length > 64 ? "…" : ""), sub: t("cardsub"), url: root.mgTest.shortUrl(), date: root.mgTest.date() };
  }
  var draw = function () { return root.mgCard.draw(cvs, cardOpts()); };

  function show() {
    letter = clip(src.value);
    if (src.value !== letter) src.value = letter;
    $("count").textContent = Array.from(letter).length + " / " + MAX;
    var has = letter.trim() !== "";
    $("result").hidden = !has; cvs.hidden = !has; $("shareBox").hidden = !has;
    if (!has) return;
    $("kick").textContent = t("head"); $("big").textContent = cipher();
    cvs.setAttribute("aria-label", t("cardalt")); draw();
  }

  function restore() {
    var raw = $("back").value.trim(), out = $("backOut"), err = $("backErr");
    err.textContent = ""; out.textContent = "";
    if (!raw) return;
    var v = dec(raw);
    if (v === null || v === "") err.textContent = t("backfail"); else out.textContent = v;
  }

  src.addEventListener("input", show);
  $("back").addEventListener("input", restore);
  $("f").addEventListener("submit", function (e) {
    e.preventDefault(); $("err").textContent = "";
    if (letter.trim() === "") { $("err").textContent = t("empty"); src.focus(); return; }
    $("result").scrollIntoView({ block: "nearest", behavior: "smooth" });
  });
  $("sample").addEventListener("click", function () { src.value = t("sample"); show(); });
  $("copyLetter").addEventListener("click", function () { root.mgTest.copy(fullLetter()).then(function (ok) { $("shareNote").textContent = ok ? t("copied") : t("copyfail"); }); });

  root.mgTest.setup({
    canvas: cvs, draw: function () { return draw(); }, file: "monglebee-" + cfg.getAttribute("data-slug"), title: t("title"),
    text: function () { return t("sharetext"); },                 /* 결과 이름 + 질문 */
    url: function () { return root.mgTest.home(); },               /* 편지는 주소에 싣지 않는다: 시작 쪽 주소 */
    inviteText: function () { return t("friendtext"); },
    again: function () { src.value = ""; $("back").value = ""; $("err").textContent = ""; show(); restore(); src.focus(); }
  });
  root.mgCard.ready.then(function () { if (letter.trim()) draw(); });
  show(); restore();
})(typeof window !== "undefined" ? window : globalThis);
