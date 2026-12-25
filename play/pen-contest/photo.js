// 천하제일 펜글씨자랑: 종이 글씨 사진 → 가운데 선 획. 글씨자랑의 손글씨와 같은 꼴([[x, y, 0, …], …], 자리 0~1000, 시각은 없어 0)이라 채점과 저장에 그대로 들어간다.
// 사진은 이 함수 안에서만 쓰고 어디로도 보내지 않는다. 쓰는 법: inkOf(img) → { ink 획, width 선 굵기(판 기준), w·h 줄여 본 사진 크기, box 그 안에서 글씨가 있던 자리 }
// 시험과 숫자: _docs/펜글씨/보고.md (저장소에는 올리지 않는 작업 기록)
// 차례: 줄여 그림 → 밝기 → 종이 밝기 어림(닫기) → 종이보다 어두운 정도 → 자르는 값(오츠) → 가는 줄·가장자리·티끌 지움 → 가늘게 → 선 따기
// shortcut: 기울어진 사진을 바로 세우지 않고 사진 가장자리에 닿은 글씨는 버린다, 「가운데에 크게」 안내로도 모자라면 고친다
const N = 480;   // 긴 쪽을 이만큼으로 줄여서 본다. 키우면 느려지고 줄이면 가는 획이 끊긴다

/** 0이 아닌 칸마다 가장 가까운 0까지의 거리(대각선 1.4) */
function far(b, w) {
  const d = Float32Array.from(b, v => v ? 1e4 : 0), at = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
  for (let i = w + 1; i < d.length - w - 1; i++) { at(i, i - 1, 1); at(i, i - w, 1); at(i, i - w - 1, 1.4); at(i, i - w + 1, 1.4); }
  for (let i = d.length - w - 2; i > w; i--) { at(i, i + 1, 1); at(i, i + w, 1); at(i, i + w + 1, 1.4); at(i, i + w - 1, 1.4); }
  return d;
}

/** 가로·세로로 r칸 안의 가장 밝은(sign 1) 또는 어두운(-1) 값 */
function spread(g, w, h, r, sign) {
  const pass = (src, len, lines, at) => {
    const out = new Uint8Array(src.length);
    for (let l = 0; l < lines; l++) for (let k = 0; k < len; k++) {
      let m = -255; for (let j = Math.max(0, k - r); j <= Math.min(len - 1, k + r); j++) m = Math.max(m, sign * src[at(l, j)]);
      out[at(l, k)] = sign * m;
    }
    return out;
  };
  return pass(pass(g, w, h, (l, k) => l * w + k), h, w, (l, k) => k * w + l);
}

/** 선을 덜어 낸다: 곧은 줄에서 eps 넘게 벗어난 점만 남긴다 */
function slim(p, eps) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let far = 0, at = 0;
  p.forEach((q, i) => { const d = Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / len; if (d > far) { far = d; at = i; } });
  return far > eps ? [...slim(p.slice(0, at + 1), eps).slice(0, -1), ...slim(p.slice(at), eps)] : [a, b];
}

function inkOf(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = N / Math.max(iw, ih), w = Math.max(2, 2 * Math.round(iw * k / 2)), h = Math.max(2, 2 * Math.round(ih * k / 2)), n = w * h;   // 아주 길쭉한 사진도 폭이 0이 되지 않게
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.canvas.width = w; c.canvas.height = h;
  c.imageSmoothingQuality = 'high'; c.drawImage(img, 0, 0, w, h);
  const px = c.getImageData(0, 0, w, h).data, g = new Uint8Array(n);
  for (let i = 0; i < n; i++) g[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.6 + px[i * 4 + 2] * 0.1;

  // 종이 밝기: 획보다 넓게 밝은 쪽으로 번지게 했다가 되돌리면 획만 사라지고 그림자는 남는다
  // 종이는 매끈하니 절반 크기로 어림해 빨리 한다(두 칸마다 밝은 값)
  const W = w / 2, H = h / 2, r = Math.round(N / 40), top = new Uint8Array(W * H), dark = new Uint8Array(n), hist = new Float64Array(256);
  for (let i = 0; i < n; i++) { const j = Math.floor(i / w / 2) * W + (i % w >> 1); if (g[i] > top[j]) top[j] = g[i]; }
  const paper = spread(spread(top, W, H, r, 1), W, H, r, -1);
  for (let i = 0; i < n; i++) { const p = paper[Math.floor(i / w / 2) * W + (i % w >> 1)]; dark[i] = Math.max(0, 255 * (p - g[i]) / Math.max(p, 64)); hist[dark[i]]++; }
  let cut = 0, best = 0, n0 = 0, s0 = 0; const sum = hist.reduce((a, v, i) => a + v * i, 0);
  for (let t = 0; t < 255; t++) {   // 오츠: 두 무리가 가장 멀어지는 값
    n0 += hist[t]; s0 += hist[t] * t; if (!n0 || n0 === n) continue;
    const v = n0 * (n - n0) * (s0 / n0 - (sum - s0) / (n - n0)) ** 2; if (v > best) { best = v; cut = t; }
  }
  cut = Math.max(cut, 30);   // 빈 종이의 얼룩을 글씨로 보지 않게
  let b = Uint8Array.from(dark, (v, i) => v > cut && i % w && i % w < w - 1 && i >= w && i < n - w);

  // 공책 줄처럼 획보다 훨씬 가는 것을 지운다: 굵기가 획의 절반이 안 되는 곳
  let d = far(b, w); const thick = Float32Array.from(d.filter(v => v)).sort(), half = thick[Math.floor(thick.length * 0.9)] || 0, thin = half * 0.5;
  if (thin >= 1) { const core = far(d.map(v => v <= thin), w); b = b.map((v, i) => v && core[i] <= thin + 1); }

  // 덩어리마다: 사진 가장자리에 닿은 것(책상, 종이 끝)과 티끌은 버린다
  const raw = b.slice(), seen = new Uint8Array(n), near = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
  for (let i = 0; i < n; i++) if (b[i] && !seen[i]) {
    const all = [i]; let edge = false; seen[i] = 1;
    for (let q = 0; q < all.length; q++) { const p = all[q], x = p % w, y = (p - x) / w; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) edge = true; for (const s of near) if (b[p + s] && !seen[p + s]) { seen[p + s] = 1; all.push(p + s); } }
    if (edge || all.length < Math.max(12, half * half * 2)) for (const p of all) b[p] = 0;
  }
  if (!b.includes(1)) b = raw;   // 다 지워졌으면(빽빽한 글, 모눈만 있는 종이) 지우기 전 것으로 선이라도 보여 준다
  d = far(b, w);

  // 가늘게(장-수엔): 바깥 칸을 번갈아 벗겨 한 칸 굵기의 뼈대만 남긴다
  for (let changed = true; changed;) {
    changed = false;
    for (const odd of [0, 1]) {
      const off = [];
      for (let i = w + 1; i < n - w - 1; i++) if (b[i]) {
        const p = [b[i - w], b[i - w + 1], b[i + 1], b[i + w + 1], b[i + w], b[i + w - 1], b[i - 1], b[i - w - 1]], on = p.reduce((a, v) => a + v, 0);
        let turns = 0; for (let j = 0; j < 8; j++) turns += !p[j] && p[(j + 1) % 8];
        if (on >= 2 && on <= 6 && turns === 1 && !(odd ? p[0] * p[2] * p[6] || p[0] * p[4] * p[6] : p[0] * p[2] * p[4] || p[2] * p[4] * p[6])) off.push(i);
      }
      for (const i of off) b[i] = 0; changed ||= off.length > 0;
    }
  }

  // 선 따기: 끝점에서 출발해 가던 쪽으로 곧게 이어 간다. 갈림길에서 남은 가지는 다음 획이 된다
  const lines = [], next = i => near.map(s => i + s).filter(j => b[j]), xy = i => [i % w, Math.floor(i / w)];
  for (const pass of [0, 1, 2]) for (let i = 0; i < n; i++) if (b[i] && (pass === 2 || next(i).length < 2)) {
    const line = [i]; b[i] = 0;
    for (let at = i, to; (to = next(at)).length;) {
      const [ax, ay] = xy(at), [fx, fy] = xy(line[Math.max(0, line.length - 5)]), along = j => (xy(j)[0] - ax) * (ax - fx) + (xy(j)[1] - ay) * (ay - fy);
      at = to.sort((p, q) => along(q) - along(p))[0];
      for (const j of to) if (Math.abs(xy(j)[0] - xy(at)[0]) + Math.abs(xy(j)[1] - xy(at)[1]) === 1) b[j] = 0;   // 계단 모양 옆 칸은 같이 지나간 것으로
      b[at] = 0; line.push(at);
    }
    if (line.length > Math.max(4, half * 2)) lines.push(line);   // 짧은 수염은 버린다
  }
  if (!lines.length) return { ink: [], width: 0, w, h, box: [0, 0, w, h] };

  // 판(0~1000)에 맞춘다: 긴 쪽 800, 가운데. 곧은 줄 위의 점은 덜어 낸다
  const xs = lines.flat().map(i => xy(i)[0]), ys = lines.flat().map(i => xy(i)[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), z = 800 / (Math.max(x1 - x0, y1 - y0) || 1);
  const ink = [];
  for (const line of lines) {
    const s = [];
    line.forEach((i, j) => {
      const x = Math.round(500 + (xy(i)[0] - (x0 + x1) / 2) * z), y = Math.round(500 + (xy(i)[1] - (y0 + y1) / 2) * z), m = s.length;
      if (!m || j === line.length - 1 || Math.hypot(x - s[m - 1][0], y - s[m - 1][1]) >= 6) s.push([x, y]);
    });
    ink.push(slim(s, 4).flatMap(q => [q[0], q[1], 0]));
  }
  const all = lines.flat();
  return { ink, width: all.reduce((a, i) => a + d[i], 0) / all.length * 2 * z, w, h, box: [x0, y0, x1, y1] };
}

/** 획들을 글자 수만큼 가로로 나눈다: 고르게 나눈 자리 가까이에서 획 사이 빈틈이 가장 넓은 곳을 자른다 */
function split(ink, n) {
  const box = ink.map(s => { const xs = s.filter((_, i) => i % 3 === 0); return [Math.min(...xs), Math.max(...xs), s]; }).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const x0 = Math.min(...box.map(b => b[0])), wide = Math.max(...box.map(b => b[1])) - x0, cuts = [0];
  for (let k = 1; k < n; k++) {
    let best = -1e9, at = 0;
    box.forEach((b, i) => { const left = Math.max(...box.slice(0, i).map(a => a[1])), good = b[0] - left - Math.abs((b[0] + left) / 2 - x0 - wide * k / n); if (i && good > best) { best = good; at = i; } });
    cuts.push(at);
  }
  return cuts.map((c, i) => box.slice(c, cuts[i + 1]).map(b => b[2]));
}

/** 글씨로 볼 만한 선인지. 잡음, 모눈, 공책 줄, 티끌은 점수를 내지 않고 딴짓 부문으로 보낸다. n 은 글자 수
 *  서버가 받는 것은 획 100개, 점 3000개까지 · 진짜 글씨는 글자마다 획 8개까지였고 잡음은 수십 개 · 티끌은 획이 아주 짧다(판 800 가운데 평균 50 미만) · 줄만 있는 사진은 한쪽으로만 눕는다(진짜 글씨는 많아야 66%) */
function written(ink, n) {
  if (!ink.length || ink.length > Math.min(100, 24 * n) || ink.flat().length > 9000) return false;
  let len = 0, flat = 0, tall = 0;
  for (const s of ink) for (let i = 3; i < s.length; i += 3) { const dx = Math.abs(s[i] - s[i - 3]), dy = Math.abs(s[i + 1] - s[i - 2]), d = Math.hypot(dx, dy); len += d; if (dy < d / 4) flat += d; if (dx < d / 4) tall += d; }
  return len / ink.length >= 50 && Math.max(flat, tall) < len * 0.9;
}

/** 띄운 낱말과 닮았는지. score: 글자마다 낸 점수의 평균, rank: 다른 글자 스물넷(POOL)과 견준 등수 가운데 나쁜 쪽(1이 가장 닮음). 글씨가 아니면 둘 다 null. judge·shape 는 /play/contest.js 의 것 */
const POOL = [...'가너도루므비새에요위강목빛숲옷읽찾흙꽃밥뚫힘별물'];   // 견줄 글자들: 쉬운 것과 복잡한 것을 섞는다
async function alike(ink, word, judge, shape, pool = POOL) {
  const chars = [...word]; if (!written(ink, chars.length)) return { score: null, rank: null };
  const parts = split(ink, chars.length); let score = 0, rank = 1;
  for (const [i, ch] of chars.entries()) {
    const part = parts[i] || [], mine = part.length ? judge(part, await shape(ch)) : null; if (mine === null) return { score: null, rank: null };
    let r = 1; for (const c of pool) if (c !== ch && judge(part, await shape(c)) > mine) r++;
    score += mine / chars.length; rank = Math.max(rank, r);
  }
  return { score: Math.round(score), rank };
}
