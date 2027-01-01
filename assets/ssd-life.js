/* SSD 수명 계산기 (/diskone/ssd-life/). 계산은 이 브라우저 안에서만: 서버 전송·쿠키·저장 없음.
   글은 쪽의 data-* 속성(언어 파일)에서 읽는다. 계산 함수는 node 시험(_build/test_ssd_life.js)에서도 쓴다. */
(function (root) {
  /* 용량별 보통값(TBW). 출처: 삼성 870 EVO 보증 표기(쪽 아래 출처). 제조사마다 다르다 → 대략값. */
  var TBW_BY_SIZE = { "256": 150, "512": 300, "1000": 600, "2000": 1200, "4000": 2400 };

  /* 햇수 = TBW × 1000 ÷ 하루 GB ÷ 365. 숫자가 아니거나 0 이하면 null. */
  function years(tbw, dailyGB) {
    if (!(tbw > 0) || !(dailyGB > 0) || !isFinite(tbw) || !isFinite(dailyGB) || dailyGB > 1e6 || tbw > 1e7) return null; /* 말이 안 되는 큰 수는 오류 안내로 */
    return tbw * 1000 / dailyGB / 365;
  }
  function fmt(y) { return String(Math.round(y * 10) / 10); } /* 20.547 → "20.5", 33.0 → "33" */

  if (typeof module !== "undefined" && module.exports) { module.exports = { years: years, fmt: fmt, TBW_BY_SIZE: TBW_BY_SIZE }; return; }

  var doc = root.document, form = doc.getElementById("calc");
  if (!form) return;
  var out = doc.getElementById("result"), size = form.elements.size, tbw = form.elements.tbw, day = form.elements.day;
  var err = doc.getElementById("err"), timer;
  var touched = false; /* TBW 칸을 직접 고쳤으면 용량을 바꿔도 덮어쓰지 않는다 */
  var t = function (k) { return out.getAttribute("data-" + k); };

  function mark() { /* 고른 용량의 표 줄 강조 */
    doc.querySelectorAll(".calc-table tr[data-size]").forEach(function (r) {
      if (r.getAttribute("data-size") === size.value) r.setAttribute("aria-current", "true"); else r.removeAttribute("aria-current");
    });
  }
  function show() {
    mark();
    var v = years(parseFloat(tbw.value), parseFloat(day.value)), box = out.querySelector(".res-body");
    var first = !out.classList.contains("has") && v !== null; /* 처음 결과가 뜨는 순간만 한 번 통통 */
    out.classList.toggle("has", v !== null);
    var bad = v === null && (day.value !== "" || day.validity.badInput); /* TBW 는 미리 채워져 있으니 하루 양을 넣었을 때만 오류 */
    err.hidden = !bad; [[day, 1e6], [tbw, 1e7]].forEach(function (a) { var n = parseFloat(a[0].value); if (bad && !(n > 0 && n <= a[1])) a[0].setAttribute("aria-invalid", "true"); else a[0].removeAttribute("aria-invalid"); });
    if (v === null) { box.textContent = ""; out.querySelector(".res-empty").hidden = false; return; }
    out.querySelector(".res-empty").hidden = true;
    var big = v >= 100 ? t("over") : v < 1 / 12 ? t("under") : t("about").replace("{n}", fmt(v)).replace(/( 1 year)s$/, "$1");
    var say = v >= 10 ? t("long") : v >= 3 ? t("mid") : t("short");
    /* 식에는 계산에 쓴 숫자를 넣고, 치환은 함수 꼴로 해 $ 패턴이 풀리지 않게 한다 */
    var f = t("formula").replace("{tbw}", function () { return parseFloat(tbw.value); }).replace("{day}", function () { return parseFloat(day.value); }).replace("{res}", function () { return big; });
    var q = v >= 10 ? t("q-long") : v >= 3 ? t("q-mid") : t("q-short");
    box.innerHTML = '<p class="res-say"></p><p class="res-big"></p><div class="res-bee"><img class="bee" alt="" width="48" height="48"><p class="res-quip"></p></div><p class="res-formula"></p>';
    box.children[0].textContent = say; box.children[1].textContent = big; box.children[3].textContent = f;
    var bee = box.querySelector(".bee"); bee.src = t("bee"); box.querySelector(".res-quip").textContent = q;
    if (first) bee.classList.add("hop");
  }
  size.addEventListener("change", function () { if (!touched) tbw.value = TBW_BY_SIZE[size.value]; show(); });
  /* 글자를 칠 때마다 낭독기가 다시 읽지 않도록 잠깐 기다렸다가 갱신 */
  function later() { clearTimeout(timer); timer = setTimeout(show, 500); }
  tbw.addEventListener("input", function () { touched = true; later(); });
  day.addEventListener("input", later);
  form.addEventListener("submit", function (e) { e.preventDefault(); show(); out.scrollIntoView({ block: "nearest" }); });
  tbw.value = TBW_BY_SIZE[size.value];
  show();
  /* 뒤로 가기로 돌아오면 브라우저가 칸을 되살린 뒤라 그 숫자로 다시 계산 */
  root.addEventListener("pageshow", function () { touched = tbw.value !== String(TBW_BY_SIZE[size.value]); show(); });
})(typeof window !== "undefined" ? window : this);
