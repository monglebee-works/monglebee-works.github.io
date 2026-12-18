/* 화면 불량화소 검사 (/diskone/dead-pixel/). 전체 화면에 단색을 차례로 띄우고 사람이 눈으로 본다. 자동 판정은 하지 않는다. */
(function (root) {
  var COLORS = ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#808080"];
  /* 다음(+1)·이전(-1) 칸 번호. 마지막에서 다음이면 -1(= 끝), 처음에서 이전이면 그대로 0 */
  function step(i, dir, n) { var j = i + dir; return j >= n ? -1 : Math.max(0, j); }
  if (typeof module !== "undefined") module.exports = { COLORS: COLORS, step: step };
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var screen = $("dp-screen"), hint = $("dp-hint"), live = $("dp-live"), go = $("dp-go");
  if (!screen || !hint || !live || !go) return; /* 필요한 요소가 없으면 조용히 물러난다 */
  var names = screen.dataset.names.split("|"), ofTpl = screen.dataset.of;
  var i = 0, open = false, timer;
  var track = function (n, p) { if (window.mgTrack) window.mgTrack(n, p); };

  function showHint() { hint.classList.add("show"); clearTimeout(timer); timer = setTimeout(function () { hint.classList.remove("show"); }, 3000); }
  function paint() {
    screen.style.background = COLORS[i];
    live.textContent = names[i] + " " + ofTpl.replace("{n}", i + 1).replace("{t}", COLORS.length);
  }
  function start() {
    open = true; i = 0; screen.hidden = false; paint(); showHint(); screen.focus();
    if (screen.requestFullscreen) screen.requestFullscreen().catch(function () {}); /* 안 되는 기기(아이폰 등)는 화면을 덮는 방식으로 대신한다 */
    track("deadpixel_start");
  }
  function close(done) {
    if (!open) return; open = false; screen.hidden = true; clearTimeout(timer);
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    if (done) { $("dp-empty").hidden = true; $("dp-done").hidden = false; $("dp-result").classList.add("has"); track("deadpixel_done"); $("dp-result").scrollIntoView({ block: "center" }); }
    go.focus({ preventScroll: true });
  }
  function move(dir) { var j = step(i, dir, COLORS.length); if (j < 0) return close(true); i = j; paint(); showHint(); }

  go.addEventListener("click", start);
  $("dp-again").addEventListener("click", start);
  $("dp-exit").addEventListener("click", function (e) { e.stopPropagation(); close(false); });
  screen.addEventListener("click", function () { move(1); });
  screen.addEventListener("pointermove", showHint);
  document.addEventListener("fullscreenchange", function () { if (open && !document.fullscreenElement && screen.dataset.fs) close(false); screen.dataset.fs = document.fullscreenElement ? "1" : ""; });
  document.addEventListener("keydown", function (e) {
    if (!open) return;
    var k = e.key;
    if ((k === " " || k === "Enter") && e.target.closest && e.target.closest("button, a")) return; // 단추·링크에서는 Enter·Space 가 그 단추를 누르게 둔다(Esc 는 그대로 끝냄)
    if (k === "Escape") close(false);
    else if (k === " " || k === "Enter" || k === "ArrowRight" || k === "ArrowDown" || k === "PageDown") move(1);
    else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace") move(-1);
    else return;
    e.preventDefault();
  });
})(this);
