/* 디스크원 이용 후기 칸: 읽기, 쓰기, 메일로 온 숫자 확인. 서버는 ~/몽글비-후기.
   화면 글은 쪽의 data-* 속성(언어 파일)에서 읽는다. 후기는 textContent 로만 넣는다(스크립트 주입 막기).
   서버가 멈춰도 쪽과 쓰던 글은 그대로 남는다. 한칸 쪽은 예전 reviews.js 를 그대로 쓴다. */
(function () {
  const sec = document.getElementById("reviews"), box = sec.querySelector(".rv-box"), list = sec.querySelector(".rv-list"), empty = sec.querySelector(".rv-empty");
  const title = document.getElementById("rv"), total = sec.querySelector(".rv-total"), pages = sec.querySelector(".rv-pages"), none = empty.textContent;
  const write = document.getElementById("rv-write"), code = document.getElementById("rv-code"), status = sec.querySelector(".rv-say");
  const send = write.querySelector("button"), check = code.querySelector("button");
  // 시험판과 맥 안 시험은 쪽과 서버가 한 주소에 있다
  const api = /^(127\.0\.0\.1$|diskone-reviews-test\.)/.test(location.hostname) ? "" : "https://diskone-reviews.monglebeekorea.workers.dev";
  let ticket = "", busy = false, turn = 0;

  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
  const say = (key) => { status.textContent = status.dataset[key] || status.dataset.off; status.scrollIntoView({ block: "nearest" }); }; // 휴대폰에서 단추 아래 글이 화면 밖에 남지 않게
  const step = (t) => { ticket = t; code.hidden = !t; code.reset(); send.textContent = t ? status.dataset.again : status.dataset.send; send.classList.toggle("line", !!t); };

  async function call(path, body) {
    const r = await fetch(api + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    return r.json();
  }

  const button = (cls, text, click) => { const b = el("button", cls, text); b.type = "button"; b.addEventListener("click", click); return b; };

  /* 세 줄로 접었을 때 넘치는 글에만 더보기를 보인다. 펼친 글도 잠깐 접어서 잰다. 2px 은 줄 높이 소수점 몫 */
  const fit = () => list.querySelectorAll(".rv-text").forEach((p) => {
    const more = p.nextElementSibling, open = more.getAttribute("aria-expanded") === "true";
    p.classList.add("cut");
    more.hidden = p.scrollHeight <= p.clientHeight + 2;
    p.classList.toggle("cut", !open);
  });

  function toggle(e) {
    const more = e.currentTarget, open = more.getAttribute("aria-expanded") !== "true";
    more.setAttribute("aria-expanded", open); more.textContent = open ? list.dataset.less : list.dataset.more;
    more.previousElementSibling.classList.toggle("cut", !open);
    if (!open) more.parentElement.scrollIntoView({ block: "nearest" }); // 긴 글을 접으면 보던 자리가 화면 위로 사라지지 않게
  }

  /* 못 불러오면 보던 글과 쪽 번호는 그대로 두고 알리는 글만 보인다 */
  async function load(page, move) {
    const mine = ++turn, slow = setTimeout(() => { if (mine === turn) { empty.textContent = status.dataset.wait; empty.hidden = false; } }, 1000); // 1초 넘게 걸릴 때만 기다려 달라고 알린다
    let out;
    try { out = await call("/reviews?page=" + page); if (!Array.isArray(out.rows)) throw 0; } catch { out = null; }
    clearTimeout(slow);
    if (mine !== turn) return; // 이어서 누르면 마지막에 누른 쪽만 남긴다
    empty.textContent = out ? none : empty.dataset.off; empty.hidden = !!out && out.total > 0;
    if (!out) return;
    total.textContent = out.total ? total.dataset.n.replace("%n", out.total) : "";
    list.replaceChildren(...out.rows.map((r) => {
      const li = el("li", "rv-item", ""), head = el("p", "rv-head", ""), stars = el("span", "rv-stars", "★".repeat(r.stars) + "☆".repeat(5 - r.stars));
      stars.setAttribute("role", "img"); stars.setAttribute("aria-label", sec.dataset.stars.replace("%n", r.stars));
      head.append(stars, el("span", "rv-who", r.name), el("time", "rv-date", r.at));
      const more = button("rv-more", list.dataset.more, toggle); more.setAttribute("aria-expanded", false);
      li.append(head, el("p", "rv-text", r.text), more);
      return li;
    }));
    fit();
    // 사파리는 아래의 loadingdone 을 알리지 않아, 이 글자들의 글꼴이 다 왔는지 직접 묻고 다시 잰다
    document.fonts.ready.then(() => document.fonts.load(getComputedStyle(list).font, list.textContent)).then(fit, fit);
    pages.hidden = out.pages < 2;
    // shortcut: 번호를 모두 늘어놓는다. 쪽이 열 개를 넘으면 묶음으로 바꾼다
    pages.replaceChildren(...Array.from({ length: out.pages }, (_, i) => {
      const b = button("", i + 1, () => load(i + 1, true));
      b.setAttribute("aria-label", pages.dataset.n.replace("%n", i + 1));
      if (i + 1 === out.page) b.setAttribute("aria-current", "page");
      return b;
    }));
    if (move) { title.focus({ preventScroll: true }); title.scrollIntoView(); }
  }

  /* 누른 단추 하나가 끝날 때까지 다시 눌러도 넘긴다. 대답이 없으면 off */
  async function ask(btn, path) {
    if (busy) return {};
    busy = true; btn.setAttribute("aria-disabled", "true"); say("wait");
    const f = Object.fromEntries(new FormData(write));
    try { return await call(path, { ...f, stars: Number(f.stars), ticket, code: code.elements.code.value }); }
    catch { return { no: "off" }; }
    finally { busy = false; btn.removeAttribute("aria-disabled"); }
  }

  write.addEventListener("submit", async (e) => {
    e.preventDefault();
    const out = await ask(send, "/code");
    if (out.ticket) { step(out.ticket); say("sent"); code.elements.code.focus(); }
    else if (out.no) say(out.no);
  });

  code.addEventListener("submit", async (e) => {
    e.preventDefault();
    const out = await ask(check, "/reviews");
    if (out.state) { write.remove(); code.remove(); say(out.state); status.focus(); load(1); }
    else if (out.no) {
      say(out.no);
      if (["old", "end", "dup"].includes(out.no)) { step(""); send.focus(); }
      else if (out.no === "wrong") code.elements.code.select();
    }
  });

  write.elements.email.addEventListener("input", () => { if (ticket) { step(""); status.textContent = ""; } }); // 메일을 고치면 숫자도 새로 받는다

  box.hidden = false; // 글이 주소 줄로 새지 않게, 받을 준비가 된 뒤에만 쓰는 칸을 연다
  load(1);
  addEventListener("resize", fit);
  document.fonts.addEventListener("loadingdone", fit); // 글꼴이 늦게 오면 줄 수가 달라진다
})();
