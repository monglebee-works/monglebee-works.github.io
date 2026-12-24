/* 디스크원 이용 후기 칸: 읽기, 쓰기, 메일로 온 숫자 확인. 서버는 ~/몽글비-후기.
   화면 글은 쪽의 data-* 속성(언어 파일)에서 읽는다. 후기는 textContent 로만 넣는다(스크립트 주입 막기).
   서버가 멈춰도 쪽과 쓰던 글은 그대로 남는다. 한칸 쪽은 예전 reviews.js 를 그대로 쓴다. */
(function () {
  const sec = document.getElementById("reviews"), box = sec.querySelector(".rv-box"), list = sec.querySelector(".rv-list"), empty = sec.querySelector(".rv-empty");
  const write = document.getElementById("rv-write"), code = document.getElementById("rv-code"), status = sec.querySelector(".rv-say");
  const send = write.querySelector("button"), check = code.querySelector("button");
  // 시험판과 맥 안 시험은 쪽과 서버가 한 주소에 있다
  const api = /^(127\.0\.0\.1$|diskone-reviews-test\.)/.test(location.hostname) ? "" : "https://diskone-reviews.monglebeekorea.workers.dev";
  let ticket = "", busy = false;

  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
  const say = (key) => { status.textContent = status.dataset[key] || status.dataset.off; status.scrollIntoView({ block: "nearest" }); }; // 휴대폰에서 단추 아래 글이 화면 밖에 남지 않게
  const step = (t) => { ticket = t; code.hidden = !t; code.reset(); send.textContent = t ? status.dataset.again : status.dataset.send; send.classList.toggle("line", !!t); };

  async function call(path, body) {
    const r = await fetch(api + path, { method: body ? "POST" : "GET", body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    return r.json();
  }

  async function load() {
    let rows;
    try { rows = await call("/reviews"); if (!Array.isArray(rows)) throw 0; } catch { empty.textContent = empty.dataset.off; return; }
    list.replaceChildren(...rows.map((r) => {
      const li = el("li", "rv-item", ""), head = el("p", "rv-head", ""), stars = el("span", "rv-stars", "★".repeat(r.stars) + "☆".repeat(5 - r.stars));
      stars.setAttribute("role", "img"); stars.setAttribute("aria-label", sec.dataset.stars.replace("%n", r.stars));
      head.append(stars, el("span", "rv-who", r.name), el("time", "rv-date", r.at));
      li.append(head, el("p", "rv-text", r.text));
      return li;
    }));
    empty.hidden = rows.length > 0;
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
    if (out.state) { write.remove(); code.remove(); say(out.state); status.focus(); load(); }
    else if (out.no) {
      say(out.no);
      if (["old", "end", "dup"].includes(out.no)) { step(""); send.focus(); }
      else if (out.no === "wrong") code.elements.code.select();
    }
  });

  write.elements.email.addEventListener("input", () => { if (ticket) { step(""); status.textContent = ""; } }); // 메일을 고치면 숫자도 새로 받는다

  box.hidden = false; // 글이 주소 줄로 새지 않게, 받을 준비가 된 뒤에만 쓰는 칸을 연다
  load();
})();
