/* AI만 읽는 비밀편지(/test/ai-letter/)의 바꾸는 함수. 편지는 UTF-8 16진수 한 가지로만 봉인한다(시험표: _build/ailang/비밀편지-시험표.md).
   결과는 0-9·a-f·띄어쓰기뿐이라 한글이 한 글자도 남지 않는다. 암호화가 아니라 장난이다. 서버·저장 없음. node 시험: _build/test_ailang.js */
(function (root) {
  var LETTER_MAX = 60, NAME_MAX = 10, LINES = 5;
  var clipLetter = function (s) { return Array.from(String(s).replace(/\r/g, "").split("\n").slice(0, LINES).join("\n")).slice(0, LETTER_MAX).join(""); };
  var clipName = function (s) { return Array.from(String(s).replace(/\s+/g, " ").trim()).slice(0, NAME_MAX).join(""); };
  function bytesOf(text) { return Array.from(new TextEncoder().encode(text), function (b) { return (b < 16 ? "0" : "") + b.toString(16); }); }
  var seal = function (text) { return bytesOf(text).join(" "); };      /* 화면·복사용: ec 98 a4 … */
  var sealRaw = function (text) { return bytesOf(text).join(""); };    /* 링크용: ec98a4… */
  /* 16진수 → 글. 띄어쓰기는 무시한다. 짝이 안 맞거나 UTF-8 이 아니면 null. */
  function open(hex) {
    var s = String(hex).replace(/\s+/g, "");
    if (!s || s.length % 2 || !/^[0-9a-fA-F]+$/.test(s)) return null;
    try { return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(s.match(/../g), function (h) { return parseInt(h, 16); })); } catch (e) { return null; }
  }
  /* 받는 사람 링크의 # 뒤: t=이름&h=16진수. 못 읽으면 null(→ 쓰기 화면). */
  var hashOf = function (to, letter) { return "#t=" + encodeURIComponent(to) + "&h=" + sealRaw(letter); };
  function parse(hash) {
    var p = new URLSearchParams(String(hash).replace(/^#/, "")), h = p.get("h"), to = p.get("t") || "", text = h ? open(h) : null;
    if (!text || !text.trim() || Array.from(text).length > LETTER_MAX + 20) return null;
    return { to: clipName(to), letter: text };
  }
  var api = { LETTER_MAX: LETTER_MAX, NAME_MAX: NAME_MAX, clipLetter: clipLetter, clipName: clipName, seal: seal, sealRaw: sealRaw, open: open, hashOf: hashOf, parse: parse };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MGSeal = api;
})(typeof window !== "undefined" ? window : globalThis);
