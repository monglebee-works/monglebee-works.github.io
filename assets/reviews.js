/* 이용 후기 칸: 구글 시트 「공개용」 탭(웹에 게시한 CSV)을 읽어 앱별로 보여 준다. 서버 없음.
   읽기에 실패하면 빈 목록 문장과 후기 남기기 단추만 보인다. 글은 textContent 로만 넣는다(스크립트 주입 막기).
   고칠 곳은 아래 CONFIG 한 곳. 쪽마다: <section class="reviews" data-rv-app="diskone"> */
(function () {
  var CONFIG = {
    csv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS8fUPBrShRLoJxbUF1Gls7tDWkPvNjjSleHdgCsekztCHu9eLmpxVl684mZ-4xj0JbogGgwjPrAHSb/pub?gid=1836313922&single=true&output=csv",
    form: "https://docs.google.com/forms/d/e/1FAIpQLSfbhzRr_HdcfoQrHlPo-y7FMK75ujQnuHGRVzjbsfzWbzEWGw/viewform",
    appEntry: "entry.2143790938",             // 폼의 「어떤 앱인가요?」 칸 번호
    apps: { diskone: "디스크원", hankan: "한칸 문방구" }, // 폼 보기 이름 = 시트 「앱」 칸 값
    max: 10
  };

  function parseCsv(t) { // 따옴표·쉼표·줄바꿈이 든 칸까지 읽는 작은 CSV 읽개
    var rows = [], row = [], f = "", q = false, i, c;
    for (i = 0; i < t.length; i++) {
      c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"' && f === "") q = true; /* 칸 맨 앞의 따옴표만 구간 시작 */
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
      else f += c;
    }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function render(sec, name, rows) {
    var list = sec.querySelector(".rv-list"), empty = sec.querySelector(".rv-empty"), lab = sec.getAttribute("data-stars") || "%n";
    var mine = rows.slice(1).filter(function (r) { return r[0] === name && r[3] && r[3].trim(); })
      .sort(function (a, b) { return a[4] < b[4] ? 1 : a[4] > b[4] ? -1 : 0; }).slice(0, CONFIG.max);
    mine.forEach(function (r) {
      var n = Math.max(0, Math.min(5, parseInt(r[2], 10) || 0)), li = el("li", "rv-item");
      var st = el("span", "rv-stars", "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n));
      st.setAttribute("role", "img"); st.setAttribute("aria-label", lab.replace("%n", n));
      var head = el("p", "rv-head"); head.appendChild(st); head.appendChild(el("span", "rv-who", (r[1] || "").trim().slice(0, 30)));
      head.appendChild(el("time", "rv-date", (r[4] || "").trim().slice(0, 10)));
      li.appendChild(head); li.appendChild(el("p", "rv-text", r[3].trim().slice(0, 600)));
      list.appendChild(li);
    });
    empty.hidden = mine.length > 0;
    sec.hidden = false;
  }

  function start(sec) {
    var key = sec.getAttribute("data-rv-app"), name = Object.prototype.hasOwnProperty.call(CONFIG.apps, key) ? CONFIG.apps[key] : null;
    if (!name) return;
    var btn = sec.querySelector(".rv-btn");
    if (btn) btn.href = CONFIG.form + "?usp=pp_url&" + CONFIG.appEntry + "=" + encodeURIComponent(name);
    fetch(CONFIG.csv).then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (t) { render(sec, name, parseCsv(t)); })
      .catch(function () { render(sec, name, []); }); // 읽기 실패: 빈 목록 문장과 후기 남기기 단추는 그대로 보임
  }

  document.querySelectorAll(".reviews[data-rv-app]").forEach(start);
})();
