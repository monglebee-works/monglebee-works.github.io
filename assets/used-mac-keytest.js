/* 중고 맥 점검표의 키보드·트랙패드 칸 (/diskone/used-mac-checklist/). 눌린 키 정보는 이 쪽 안에서만 쓰고 어디에도 저장·전송하지 않는다. */
(function () {
  var root = document.getElementById("ck-test");
  if (!root) return;
  // 키보드가 달린 넓은 화면에서만 연다. 휴대폰·태블릿은 「맥에서 열어 주세요」 한 줄만 둔다.
  var mq = window.matchMedia("(min-width: 600px) and (pointer: fine)");
  function apply() { /* 창 크기·키보드가 바뀌면 칸을 다시 열고 닫는다 */
    root.querySelector(".ck-test-body").hidden = !mq.matches;
    root.querySelector(".ck-phone").hidden = mq.matches;
    if (!mq.matches && active) finish();
  }

  var D = root.dataset, side = { L: D.l, R: D.r };
  var $ = function (id) { return document.getElementById(id); };
  var board = $("kb"), startB = $("kb-start"), doneB = $("kb-done"), againB = $("kb-again"), countEl = $("kb-count"), resultEl = $("kb-result");

  // 맥 키보드 한 줄은 60칸. [code, 글자, 칸 수, 이름(목록에 보일 말), 선택 키 여부]
  var F = []; for (var i = 1; i <= 12; i++) F.push(["F" + i, "F" + i, 4, "F" + i, 1]);
  var N = "1234567890".split("").map(function (c) { return ["Digit" + c, c, 4, c]; });
  var A = function (s, ex) { return s.split("").map(function (c) { return ["Key" + c, c, 4, c]; }); };
  var rows = [
    [["Escape", "esc", 6, "esc"]].concat(F, [[null, "", 6]]),
    [["Backquote", "`", 4, "`"]].concat(N, [["Minus", "-", 4, "-"], ["Equal", "=", 4, "="], ["Backspace", "delete", 8, "delete"]]),
    [["Tab", "tab", 6, "tab"]].concat(A("QWERTYUIOP"), [["BracketLeft", "[", 4, "["], ["BracketRight", "]", 4, "]"], ["Backslash", "\\", 6, "\\"]]),
    [["CapsLock", "⇪", 7, "caps lock (한/영)"]].concat(A("ASDFGHJKL"), [["Semicolon", ";", 4, ";"], ["Quote", "'", 4, "'"], ["Enter", "return", 9, "return"]]),
    [["ShiftLeft", "shift", 9, "shift L"]].concat(A("ZXCVBNM"), [["Comma", ",", 4, ","], ["Period", ".", 4, "."], ["Slash", "/", 4, "/"], ["ShiftRight", "shift", 11, "shift R"]]),
    [[null, "fn", 4, "fn", 1], ["ControlLeft", "⌃", 4, "control L"], ["AltLeft", "⌥", 4, "option L"], ["MetaLeft", "⌘", 5, "command L"],
     ["Space", "", 22, "space"], ["MetaRight", "⌘", 5, "command R"], ["AltRight", "⌥", 4, "option R"], ["ArrowLeft", "◀", 4, "←"], ["ArrowUD", "", 4, ""], ["ArrowRight", "▶", 4, "→"]]
  ];

  var keys = {}, need = 0, hit = 0, active = false;
  function nameOf(def) {
    var n = def[3].replace(/ ([LR])$/, function (_, s) { return " (" + side[s] + ")"; });
    return n === "space" ? D.space : n;
  }
  function make(def) {
    var el = document.createElement("span");
    el.className = "k" + (def[4] ? " opt" : "");
    el.style.gridColumn = "span " + def[2];
    el.textContent = def[1];
    if (def[0] === "ArrowUD") {
      el.className = "k-ud"; el.textContent = "";
      [["ArrowUp", "▲", "↑"], ["ArrowDown", "▼", "↓"]].forEach(function (a) {
        var h = document.createElement("span"); h.className = "k"; h.textContent = a[1];
        keys[a[0]] = { el: h, name: a[2], on: false, opt: false }; need++; el.appendChild(h);
      });
      return el;
    }
    if (def[0]) { keys[def[0]] = { el: el, name: nameOf(def), on: false, opt: !!def[4] }; if (!def[4]) need++; }
    else if (!def[1]) el.className = "k gap";
    return el;
  }
  rows.forEach(function (r) {
    var row = document.createElement("div"); row.className = "k-row";
    r.forEach(function (d) { row.appendChild(make(d)); });
    board.appendChild(row);
  });

  function count() { countEl.textContent = D.count.replace("{n}", hit).replace("{m}", need); }
  function mark(code) {
    var k = keys[code];
    if (!k || k.on) return;
    k.on = true; k.el.classList.add("on");
    if (!k.opt) hit++;
    count();
  }
  var lastEsc = -1e9;
  function onKey(e) {
    if (!active) return;
    if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return; // 다른 입력 칸에 치는 글자는 검사로 가져오지 않는다
    mark(e.code); // 맥 CapsLock 은 누를 때만·뗄 때만 신호가 오는 일이 있어 keydown·keyup 모두에서 본다
    // esc 를 0.6초 안에 두 번 누르면 끝낸다(마우스 없이 끝낼 길). 
    if (e.type === "keydown" && e.code === "Escape" && !e.repeat) {
      if (e.timeStamp - lastEsc < 600) { lastEsc = -1e9; finish(); } else lastEsc = e.timeStamp;
    }
    if ((e.code === "Space" || e.code === "Enter") && e.target.closest && e.target.closest("button, a")) return; // Tab 으로 끝내기 단추에 간 뒤 Enter·Space 는 단추가 받게 둔다(키 칸 표시는 위에서 이미 함)
    if (e.code === "Tab") return; // Tab 은 눌린 키로만 세고 막지 않는다(키보드로 끝내기 단추에 갈 수 있게)
    e.preventDefault(); // 스페이스·방향키·Tab 으로 화면이 움직이거나 ⌘R·⌘S·⌘P 같은 조합이 먹는 것을 막는다. shortcut: ⌘W·⌘Q·⌘T·⌘N 은 브라우저가 먼저 가져가 못 막는다
  }
  var guard = function (e) { e.preventDefault(); e.returnValue = ""; return ""; }; // ⌘W 같은 닫기 때 한 번 묻는다
  function setActive(on) {
    active = on;
    if (on) window.addEventListener("beforeunload", guard); else window.removeEventListener("beforeunload", guard);
  }
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("keyup", onKey, true);

  startB.addEventListener("click", function () {
    setActive(true); startB.hidden = true; doneB.hidden = false; againB.hidden = true; resultEl.textContent = "";
    board.classList.add("live"); board.focus(); // 단추에 초점이 남으면 Enter·Space 가 단추를 눌러 버린다
    if (window.mgTrack) window.mgTrack("keytest_start");
  });
  doneB.addEventListener("click", finish);
  function finish() {
    if (!active) return;
    setActive(false); doneB.hidden = true; againB.hidden = false; board.classList.remove("live");
    var left = Object.keys(keys).filter(function (c) { return !keys[c].on && !keys[c].opt; }).map(function (c) { return keys[c].name; });
    resultEl.textContent = "";
    var p = document.createElement("p"); p.textContent = left.length ? D.left : D.ok; resultEl.appendChild(p);
    if (left.length) {
      var ul = document.createElement("ul"); ul.className = "ck-left";
      left.forEach(function (n) { var li = document.createElement("li"); li.textContent = n; ul.appendChild(li); });
      resultEl.appendChild(ul);
    }
    resultEl.classList.toggle("warn", left.length > 0);
    if (window.mgTrack) window.mgTrack("keytest_done");
    againB.focus();
  }
  againB.addEventListener("click", function () {
    Object.keys(keys).forEach(function (c) { keys[c].on = false; keys[c].el.classList.remove("on"); });
    hit = 0; count(); resultEl.textContent = ""; resultEl.classList.remove("warn"); lastEsc = -1e9;
    Object.keys(cells).forEach(function (n) { cells[n].classList.remove("on"); }); againB.hidden = true; startB.hidden = false; startB.focus();
  });
  count();
  apply();
  if (mq.addEventListener) mq.addEventListener("change", apply); else if (mq.addListener) mq.addListener(apply);

  // 트랙패드: 칸 위에서 클릭·두 손가락 스크롤·확대를 하면 해당 칸이 채워진다. 판정은 사람이 한다.
  var pad = $("tp-pad"), cells = {};
  [].forEach.call(document.querySelectorAll("#tp-list li"), function (li) { cells[li.dataset.tp] = li; });
  var tp = function (n) { if (cells[n]) cells[n].classList.add("on"); };
  pad.addEventListener("click", function () { tp("click"); });
  pad.addEventListener("wheel", function (e) {
    e.preventDefault(); // 칸 위에서는 화면이 같이 움직이거나 브라우저 전체가 확대되지 않게 한다
    tp(e.ctrlKey ? "zoom" : "scroll"); // 크롬·파이어폭스는 확대 동작을 ctrl 이 붙은 휠로 보낸다
  }, { passive: false });
  ["gesturestart", "gesturechange"].forEach(function (t) { // 사파리
    pad.addEventListener(t, function (e) { e.preventDefault(); tp("zoom"); });
  });
})();
