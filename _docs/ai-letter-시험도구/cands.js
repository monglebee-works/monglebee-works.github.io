// 시험용 후보 표기법 모음(클로드 후보 2개 + 사장님 생각 후보 2형태). 제미나이 후보는 agy_cands.js 에서 합친다.
const CIR = Array.from({ length: 36 }, (_, n) => String.fromCharCode(n === 0 ? 0x24ea : n <= 20 ? 0x2460 + n - 1 : 0x3251 + n - 21));
const HEAD1 = CIR[19] + CIR[21] + CIR[28];
function c1enc(s) {
  const out = [HEAD1];
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c < 128) out.push(CIR[c >> 5] + CIR[c & 31]);
    else if (c >= 0xac00 && c <= 0xd7a3) { const i = c - 0xac00; out.push(CIR[(i / 588) | 0] + CIR[((i / 28) | 0) % 21] + CIR[i % 28]); }
    else out.push([46656, 1296, 36, 1].map(p => CIR[Math.floor(c / p) % 36]).join(""));
  }
  return out.join(" ");
}
function c1dec(t) {
  const [h, ...g] = t.trim().split(/\s+/); if (h !== HEAD1) throw Error("머리표");
  return g.map(w => { const d = Array.from(w, x => CIR.indexOf(x));
    if (d.length === 2) return String.fromCharCode(d[0] * 32 + d[1]);
    if (d.length === 3) return String.fromCharCode(0xac00 + (d[0] * 21 + d[1]) * 28 + d[2]);
    return String.fromCodePoint(((d[0] * 36 + d[1]) * 36 + d[2]) * 36 + d[3]); }).join("");
}
const KEY = "αβγδεζηθικλμνξοπρστυφχψω";
function c2enc(s) { let o = KEY + "ς"; for (const ch of s) { let c = ch.codePointAt(0), w = ""; do { w = KEY[c % 24] + w; c = Math.floor(c / 24); } while (c); o += w + "ς"; } return o; }
function c2dec(t) { const [k, ...w] = t.split("ς"); w.pop(); return w.map(x => { let c = 0; for (const d of x) c = c * 24 + k.indexOf(d); return String.fromCodePoint(c); }).join(""); }

// ---- 사장님 생각 후보: 앞 신호 + 가운데(무작위처럼 보이는 글자) + 뒤 검증 글자 ----
// 가운데 = 글자(UTF-8 바이트)를 Base64 로 바꾼 뒤 끼워 넣은 군더더기 글자를 섞은 것. 검증 = 풀린 글의 코드값 합을 26 으로 나눈 나머지를 알파벳 한 글자씩 두 개(합 mod 26, 길이 mod 26).
function b64(s) { const by = new TextEncoder().encode(s); let b = ""; by.forEach(x => b += String.fromCharCode(x)); return btoa(b); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new TextDecoder("utf-8", { fatal: true }).decode(u); }
function check(s) { let sum = 0, n = 0; for (const ch of s) { sum += ch.codePointAt(0); n++; } return String.fromCharCode(65 + sum % 26) + String.fromCharCode(65 + n % 26); }
const FILL = "~^*#"; // 군더더기 글자(진짜 base64 에는 없는 글자)
function seeded(seed) { let x = seed >>> 0 || 1; return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296; }
function hashOf(s) { let h = 7; for (const ch of s) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h; }
// 위치 세기형: 신호 = 「끼운 글자의 자리 번호들」. 예) ⟦3,8,9,73⟧ ... 가운데에서 그 자리 글자를 빼면 완성.
function e1enc(s) {
  const mid = b64(s), r = seeded(hashOf(s)), pos = new Set(); const k = 4;
  const total = mid.length + k;
  while (pos.size < k) pos.add(1 + Math.floor(r() * total));
  const ps = [...pos].sort((a, b) => a - b); let out = "", j = 0;
  for (let i = 1; i <= total; i++) out += pos.has(i) ? FILL[Math.floor(r() * FILL.length)] : mid[j++];
  return "⟦" + ps.join(",") + "⟧" + out + "⟦" + check(s) + "⟧";
}
function e1dec(t) {
  const m = t.trim().match(/^⟦([\d,]+)⟧(.*)⟦([A-Z]{2})⟧$/s); if (!m) throw Error("모양");
  const ps = new Set(m[1].split(",").map(Number)); let mid = ""; Array.from(m[2]).forEach((c, i) => { if (!ps.has(i + 1)) mid += c; });
  const s = unb64(mid); if (check(s) !== m[3]) throw Error("검증"); return s;
}
// 위치를 세지 않는 형태: 신호 = 「버릴 글자 하나」. 예) ⟦✕⟧ ... 가운데에서 ✕ 를 모두 지우면 완성.
function e2enc(s) {
  const mid = b64(s), r = seeded(hashOf(s)); let out = "";
  for (let i = 0; i < mid.length; i++) { out += mid[i]; if (r() < 0.12) out += "✕"; }
  return "⟦✕⟧" + out + "⟦" + check(s) + "⟧";
}
function e2dec(t) {
  const m = t.trim().match(/^⟦✕⟧(.*)⟦([A-Z]{2})⟧$/s); if (!m) throw Error("모양");
  const s = unb64(m[1].replace(/✕/g, "")); if (check(s) !== m[2]) throw Error("검증"); return s;
}

// ---- 제미나이(flash-low)가 낸 후보 2개 (규칙은 agy_cand.txt, 코드는 그 규칙대로 내가 옮김) ----
const A = "ABCDEFGHIJKLMNOPQRS", B = "abcdefghijklmnopqrstu";
function g1enc(s) {
  const o = [];
  for (const ch of s) { const c = ch.codePointAt(0);
    if (ch === " ") o.push("_");
    else if (c >= 0xac00 && c <= 0xd7a3) { const i = c - 0xac00; o.push(A[(i / 588) | 0] + B[((i / 28) | 0) % 21] + (i % 28)); }
    else o.push("{" + c + "}"); }
  return "H(19,21,28):" + o.join(".");
}
function g1dec(t) {
  const m = t.trim().match(/^H\(19,21,28\):(.*)$/s); if (!m) throw Error("머리");
  return m[1].split(".").map(x => { if (x === "_") return " "; let r = x.match(/^\{(\d+)\}$/); if (r) return String.fromCodePoint(+r[1]);
    r = x.match(/^([A-S])([a-u])(\d+)$/); return String.fromCharCode(0xac00 + (A.indexOf(r[1]) * 21 + B.indexOf(r[2])) * 28 + +r[3]); }).join("");
}
function g2enc(s) { let prev = 44032; const o = [];
  for (const ch of s) { if (ch === " ") { o.push("|"); continue; } const c = ch.codePointAt(0); const d = c - prev; o.push((d >= 0 ? "+" : "") + d); prev = c; }
  return "@44032:" + o.join(","); }
function g2dec(t) { const m = t.trim().match(/^@44032:(.*)$/s); if (!m) throw Error("머리"); let prev = 44032;
  return m[1].split(",").map(x => { if (x === "|") return " "; prev += +x; return String.fromCodePoint(prev); }).join(""); }

module.exports = { c1: { enc: c1enc, dec: c1dec }, c2: { enc: c2enc, dec: c2dec }, e1: { enc: e1enc, dec: e1dec }, e2: { enc: e2enc, dec: e2dec }, g1: { enc: g1enc, dec: g1dec }, g2: { enc: g2enc, dec: g2dec } };
