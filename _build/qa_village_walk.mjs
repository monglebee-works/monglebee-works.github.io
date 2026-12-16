// 마을 걷기 시험: node _build/qa_village_walk.mjs [주소]  (먼저 python3 -m http.server 8777 로 이 폴더를 띄운다. 주소 기본값 http://127.0.0.1:8777/village/)
// 컴퓨터(화살표 키·바닥 누르기)와 휴대폰 390x844(바닥 누르기)에서 바깥 마을 손님이 걷는지, 집에 들어가 방 안을 걷고 나온 뒤 다시 바깥을 걷는지 본다.
// 바깥 길·손님 자리는 주민.살핌, 방 안은 방안.살핌() 을 읽는다. 하나라도 실패하면 끝 코드 1.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright-core');
const url = process.argv[2] || 'http://127.0.0.1:8777/village/';
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0;
const ok = (dev, what, pass, info = '') => { console.log(`${pass ? '통과' : '실패'} ${dev} ${what} ${info}`); if (!pass) bad++; };

for (const [dev, vp, mobile] of [['컴퓨터', { width: 1280, height: 800 }, false], ['휴대폰', { width: 390, height: 844 }, true]]) {
  const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1 });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await page.waitForTimeout(400);
  const me = () => page.evaluate(() => { const n = 주민.살핌.나; return [Math.round(n.x), Math.round(n.y)]; });
  const moved = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // 손님에게서 떨어져 있고 화면 안 바닥(다른 단추에 안 가린 곳)에 있는 길 점 하나
  const target = () => page.evaluate(() => {
    const n = 주민.살핌.나, o = origin();
    for (const [x, y] of 주민.살핌.점) {
      const X = o[0] + x * S.Z, Y = o[1] + y * S.Z, d = Math.hypot(x - n.x, y - n.y);
      if (!(d > 90 && d < 400) || X < 40 || Y < 120 || X > innerWidth - 40 || Y > innerHeight - 120) continue;
      const 곁 = [...document.querySelectorAll('.npc')].some((e) => { const r = e.getBoundingClientRect(); return X > r.left - 60 && X < r.right + 60 && Y > r.top - 60 && Y < r.bottom + 60; }); // 걷는 임원이 누르는 사이 와서 가리지 않게
      if (!곁 && document.elementFromPoint(X, Y) === cv && !hit({ clientX: X, clientY: Y })) return [X, Y, x, y];
    }
    return null;
  });
  const tapWalk = async (label) => {
    const t = await target(), a = await me();
    if (!t) return ok(dev, label, false, '누를 바닥을 못 찾음');
    if (mobile) await page.touchscreen.tap(t[0], t[1]); else await page.mouse.click(t[0], t[1]);
    await page.waitForTimeout(500); await page.waitForFunction(() => !주민.살핌.나.걷, null, { timeout: 20000 }).catch(() => {}); const b = await me();
    ok(dev, label, moved(a, b) > 40 && Math.hypot(b[0] - t[2], b[1] - t[3]) < 40, `${a} → ${b}, 누른 곳 ${t.slice(2).map(Math.round)}`);
  };

  if (!mobile) {
    const 쪽 = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    for (const k of Object.keys(쪽)) {
      const a = await me(); await page.keyboard.down(k); await page.waitForTimeout(900); await page.keyboard.up(k); await page.waitForTimeout(200);
      const b = await me(), 감 = (b[0] - a[0]) * 쪽[k][0] + (b[1] - a[1]) * 쪽[k][1]; // 누른 쪽으로 나아간 거리
      if (감 > 20) { ok(dev, '바깥 화살표 걷기', true, `${k} ${a} → ${b}`); break; }
      if (k === 'ArrowUp') ok(dev, '바깥 화살표 걷기', false, '네 방향 모두 그대로');
    }
  }
  await tapWalk('바깥 바닥 누르기 걷기');
  // 집 들어가기 → 방 안 걷기 → 나오기
  await page.evaluate(() => enter('dev')); await page.waitForTimeout(800);
  const r = await page.evaluate(() => { const s = 방안.살핌(); return [s.나.a, s.나.b, s.원점[0] + s.점(s.나.a, s.나.b)[0] * s.화면.z, s.원점[1] + s.점(s.나.a, s.나.b)[1] * s.화면.z]; });
  ok(dev, '집 들어가기', await page.evaluate(() => S.zone === 'dev'));
  const ra = await page.evaluate(() => { const s = 방안.살핌(); for (const [a, b] of [[60, 60], [200, 60], [60, 200], [150, 150]]) if (s.빈(a, b) && Math.hypot(a - s.나.a, b - s.나.b) > 50) { const [x, y] = s.점(a, b); return [s.원점[0] + x * s.화면.z, s.원점[1] + y * s.화면.z]; } return null; });
  if (ra) { if (mobile) await page.touchscreen.tap(...ra); else await page.mouse.click(...ra); }
  await page.waitForTimeout(3000);
  const r2 = await page.evaluate(() => { const s = 방안.살핌(); return [s.나.a, s.나.b]; });
  ok(dev, '방 안 걷기', !!ra && Math.hypot(r2[0] - r[0], r2[1] - r[1]) > 20, `${r.slice(0, 2).map(Math.round)} → ${r2.map(Math.round)}`);
  await page.click('#b-exit'); await page.waitForTimeout(500);
  ok(dev, '나오기', await page.evaluate(() => !S.zone));
  await tapWalk('나온 뒤 다시 바깥 걷기');
  ok(dev, '쪽 오류 없음', !errs.length, errs.join(' | '));
  await ctx.close();
}
await browser.close();
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
