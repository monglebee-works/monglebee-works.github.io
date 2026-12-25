/* 맥북 배터리 수명 계산기 (/diskone/battery-life/). 계산은 이 브라우저 안에서만: 서버 전송·쿠키·저장 없음.
   글은 쪽의 data-* 속성(언어 파일)에서 읽는다. 계산 함수는 node 시험(_build/test_battery_life.js)에서도 쓴다.
   근거: 애플 지원 102888 — 최대 사이클 수에 이르면 원래 충전 용량의 최대 80%를 유지하도록 설계(이상적 조건 시험). */
(function (root) {
  var FLOOR = 80; /* 애플 기준 용량 % */

  /* 사이클·용량(%)·쓴 개월(선택)·최대 사이클(기본 1000) → 남은 사이클, 교체 시기 여부, 지금 속도로 남은 개월. 잘못된 값이면 null. */
  function battery(cycles, cap, months, max) {
    max = max || 1000;
    if (!isFinite(cycles) || cycles < 0 || cycles > 1e5 || !isFinite(cap) || !isFinite(max) || cap <= 0 || cap > 100 || !(max > 0)) return null;
    var left = Math.max(0, max - cycles), reached = cycles >= max || cap <= FLOOR;
    var m = months > 0 && isFinite(months) && cycles > 0 && !reached ? left / (cycles / months) : null; /* 지금까지의 속도가 계속된다고 보는 어림 */
    if (m !== null && m > 1200) m = null; /* shortcut: 100년 넘는 어림은 믿을 수 없어 「알 수 없음」으로 둔다 */
    return { left: left, reached: reached, ratio: left / max, capLeft: Math.max(0, cap - FLOOR), months: m };
  }
  function fmt(y) { return String(Math.round(y * 10) / 10); }
  var rd = function (x) { return Math.round(x * 10) / 10; }; /* 소수 오차(12.299999999999997) 가리기 */

  if (typeof module !== "undefined" && module.exports) { module.exports = { battery: battery, fmt: fmt }; return; }

  var doc = root.document, form = doc.getElementById("calc");
  if (!form) return;
  var out = doc.getElementById("result"), f = form.elements, err = doc.getElementById("err"), timer;
  var t = function (k) { return out.getAttribute("data-" + k); };
  var num = function (el) { return el.value === "" ? NaN : parseFloat(el.value); };

  function show() {
    var c = num(f.cycles), p = num(f.cap), mo = num(f.months), max = parseFloat(f.max.value);
    var r = battery(c, p, mo, max), box = out.querySelector(".res-body");
    var first = !out.classList.contains("has") && r !== null;
    out.classList.toggle("has", r !== null);
    var bad = r === null && (f.cycles.value !== "" || f.cap.value !== ""), badM = f.months.value !== "" && !(mo > 0 && isFinite(mo));
    err.hidden = !(bad || badM);
    [[f.cycles, bad && !(c >= 0 && c <= 1e5)], [f.cap, bad && !(p > 0 && p <= 100)], [f.months, badM]].forEach(function (a) { if (a[1]) a[0].setAttribute("aria-invalid", "true"); else a[0].removeAttribute("aria-invalid"); });
    if (r === null) { box.textContent = ""; out.querySelector(".res-empty").hidden = false; return; }
    out.querySelector(".res-empty").hidden = true;
    var near = !r.reached && r.capLeft <= 4; /* 용량이 기준까지 4%p(100→80% 의 마지막 20%) 이하면 먼저 알린다. 사이클의 「가까워지고 있어요」도 마지막 20%부터 */
    var say = r.reached ? t("say-now") : near ? t("say-cap") : r.ratio > 0.5 ? t("say-long") : r.ratio > 0.2 ? t("say-mid") : t("say-short");
    var big = r.reached ? t("big-now") : t("big").replace("{n}", rd(r.left));
    var when = "";
    if (r.months !== null) when = r.months >= 12 ? t("yr").replace("{n}", fmt(r.months / 12)) : t("mo").replace("{n}", Math.max(1, Math.round(r.months)));
    var line = t(c > max ? "over" : "formula").replace("{max}", max).replace("{c}", c).replace("{left}", rd(Math.abs(max - c)));
    if (when) line += t("pace").replace("{left}", rd(r.left)).replace("{c}", c).replace("{mo}", mo).replace("{when}", when);
    var q = r.reached ? t("q-now") : r.ratio > 0.2 && !near ? t("q-ok") : t("q-short");
    box.innerHTML = '<p class="res-say"></p><p class="res-big"></p><p class="res-when"></p><div class="res-bee"><img class="bee" alt="" width="48" height="48"><p class="res-quip"></p></div><p class="res-formula"></p>';
    var k = box.children;
    var one = function (s) { return s.replace(/([ (]1 (?:cycle|month|year|point))s\b/g, "$1"); }; /* 영어 1 years → 1 year */
    k[0].textContent = say; k[1].textContent = one(big);
    k[2].textContent = r.reached ? "" : when ? one(t("when").replace("{when}", when)) : t(mo > 0 ? "nopace" : "nowhen");
    k[4].textContent = one(line + t(p > FLOOR ? "cap" : p < FLOOR ? "cap-low" : "cap-at").replace("{p}", p).replace("{x}", rd(Math.abs(p - FLOOR))));
    var bee = box.querySelector(".bee"); bee.src = t("bee"); box.querySelector(".res-quip").textContent = q;
    if (first) bee.classList.add("hop");
  }
  function later() { clearTimeout(timer); timer = setTimeout(show, 500); }
  [f.cycles, f.cap, f.months].forEach(function (i) { i.addEventListener("input", later); });
  f.max.addEventListener("change", show);
  form.addEventListener("submit", function (e) { e.preventDefault(); show(); out.scrollIntoView({ block: "nearest" }); });
  show();
  root.addEventListener("pageshow", show); /* 뒤로 가기로 돌아오면 칸에 남은 숫자로 다시 계산 */
})(typeof window !== "undefined" ? window : this);
