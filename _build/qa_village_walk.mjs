// 마을 걷기 시험: node _build/qa_village_walk.mjs [주소]  (먼저 python3 -m http.server 8777 로 이 폴더를 띄운다. 주소 기본값 http://127.0.0.1:8777/village/)
// 컴퓨터(화살표 키·바닥 누르기)와 휴대폰 390x844(바닥 누르기)에서 바깥 마을 손님이 걷는지, 집에 들어가 방 안을 걷고 나온 뒤 다시 바깥을 걷는지 본다.
// 멀리서 집을 누르면 바로 안 들어가고 문 앞까지 걸어간 뒤 들어가는지, 문 앞에서 누르면 바로 들어가는지, 길 아닌 풀밭까지 가는지, 호수 물에 안 들어가는지, 다리로 물을 건너는지도 본다.
// 바깥 길·손님 자리는 주민.살핌, 방 안은 방안.살핌() 을 읽는다. 하나라도 실패하면 끝 코드 1.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright-core');
const url = process.argv[2] || 'http://127.0.0.1:8777/village/';
const 늦춤 = Number(process.env.SLOW || 0); // 방 그림을 이만큼(밀리초) 늦게 보냄: 느린 통신 흉내
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0;
const ok = (dev, what, pass, info = '') => { console.log(`${pass ? '통과' : '실패'} ${dev} ${what} ${info}`); if (!pass) bad++; };

for (const [dev, vp, mobile] of [['컴퓨터', { width: 1280, height: 800 }, false], ['휴대폰', { width: 390, height: 844 }, true]]) {
  const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1 });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  if (늦춤) await page.route((u) => decodeURI(u.pathname).normalize('NFC').includes('/방안-'), async (r) => { await new Promise((f) => setTimeout(f, 늦춤)); await r.continue(); });
  await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await page.waitForTimeout(400);
  await page.evaluate(() => { for (const w of 주민.살핌.임원) w.쉼 = 1e9; window.__바닥 = (X, Y) => [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]].every(([a, b]) => document.elementFromPoint(X + a, Y + b) === cv); }); // 임원을 세워 둠: 누르려는 자리로 걸어와 대신 눌리면 시험이 들쭉날쭉해짐. 휴대폰은 손가락 굵기만큼 가까운 단추로 눌림을 끌어가므로 단추에서 20점 떨어진 자리만 누름
  const me = () => page.evaluate(() => { const n = 주민.살핌.나; return [Math.round(n.x), Math.round(n.y)]; });
  const moved = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // 손님에게서 떨어져 있고 화면 안 바닥(다른 단추에 안 가린 곳)에 있는 길 점 하나
  const target = () => page.evaluate(() => {
    const n = 주민.살핌.나, o = origin();
    for (const [x, y] of 주민.살핌.점) {
      const X = o[0] + x * S.Z, Y = o[1] + y * S.Z, d = Math.hypot(x - n.x, y - n.y);
      if (!(d > 90 && d < 400) || X < 40 || Y < 120 || X > innerWidth - 40 || Y > innerHeight - 120) continue;
      if (__바닥(X, Y) && !hit({ clientX: X, clientY: Y })) return [X, Y, x, y];
    }
    return null;
  });
  const tapWalk = async (label) => {
    await page.evaluate(() => { pan(주민.살핌.나.x, 주민.살핌.나.y); draw(performance.now()); }); // 방에서 나오면 화면이 그 집으로 가므로 손님 쪽으로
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
  // 길 400개를 0.25점 간격으로 훑어 막힌 칸을 스치지 않는지(걷는 동안 보는 것은 0.1초마다라 스침을 놓칠 수 있음)
  const 스침 = await page.evaluate(() => { const n = 주민.살핌.나, 갈 = 주민.살핌.갈수, 처음 = [n.x, n.y]; let 길 = 0, 친 = 0; for (let i = 0; 길 < 400; i++) { const x = h2(i, 1) * MW, y = h2(i, 2) * MH; if (!갈(x, y)) continue; 길++; n.x = x; n.y = y; 주민.가기(h2(i, 3) * MW, h2(i, 4) * MH); let a = [x, y], 닿 = false; for (const q of n.길) { const m = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) * 4); for (let k = 1; k <= m; k++) if (!갈(a[0] + (q[0] - a[0]) * k / m, a[1] + (q[1] - a[1]) * k / m)) 닿 = true; a = q; } if (닿) 친++; } [n.x, n.y] = 처음; n.길 = []; return 친; });
  ok(dev, '길 400개가 막힌 칸을 안 스침', 스침 === 0, `스친 길 ${스침}개`);
  const tap = (X, Y) => (mobile ? page.touchscreen.tap(X, Y) : page.mouse.click(X, Y));
  // 지도 점 (x, y) 를 화면 가운데로 옮기고 그 화면 자리를 돌려줌
  const look = (x, y) => page.evaluate(([x, y]) => { pan(x, y); draw(performance.now()); const o = origin(); return [o[0] + x * S.Z, o[1] + y * S.Z]; }, [x, y]);
  // 지도 점 후보 중 화면 가운데로 옮겼을 때 단추·임원에 안 가리는 첫 점과 그 화면 자리
  const pick = (list) => page.evaluate((list) => { for (const [x, y] of list) { pan(x, y); draw(performance.now()); const o = origin(), X = o[0] + x * S.Z, Y = o[1] + y * S.Z; if (__바닥(X, Y) && !hit({ clientX: X, clientY: Y })) return [x, y, X, Y]; } return null; }, list);
  // 걷는 동안 0.1초마다 손님 자리를 모아, 물 위였던 순간(다리 위)과 막힌 칸에 선 순간을 셈
  const follow = async (until, ms = 30000) => {
    const 자취 = []; const t0 = Date.now(); await page.waitForTimeout(150);
    while (Date.now() - t0 < ms) { const s = await page.evaluate(() => { const n = 주민.살핌.나; return { x: n.x, y: n.y, 걷: n.걷, 물: S.wet(n.x, n.y), 막: !주민.살핌.갈수(n.x, n.y), zone: S.zone }; }); 자취.push(s); if (until(s)) break; await page.waitForTimeout(100); }
    return 자취;
  };
  // 1) 멀리서 집 누르기: 손님에게서 가장 먼 집 하나를 화면에 띄우고, 이름표·임원에 안 가린 집 자리를 누름
  const far = await page.evaluate(() => { const n = 주민.살핌.나, 앞 = 주민.살핌.집앞, 점 = 주민.살핌.점; return Object.keys(앞).filter((r) => ['dev', 'tools', 'plan', 'vp', 'admin'].includes(r)).sort((a, b) => Math.hypot(점[앞[b]][0] - n.x, 점[앞[b]][1] - n.y) - Math.hypot(점[앞[a]][0] - n.x, 점[앞[a]][1] - n.y))[0]; });
  const houseSpot = (rid) => page.evaluate((rid) => { const [a, b, c, d] = 배치.방[rid].누름, o = origin(); for (let y = d - 10; y > b; y -= 12) for (let x = a + 10; x < c; x += 12) { const X = o[0] + x * S.Z, Y = o[1] + y * S.Z; if (X > 10 && Y > 70 && X < innerWidth - 10 && Y < innerHeight - 60 && __바닥(X, Y) && hit({ clientX: X, clientY: Y }) === rid) return [X, Y]; } return null; }, rid);
  { const [a, b, c, d] = await page.evaluate((r) => 배치.방[r].누름, far); await look((a + c) / 2, (b + d) / 2); }
  const hs = await houseSpot(far), d0 = await page.evaluate((r) => { const n = 주민.살핌.나, p = 주민.살핌.점[주민.살핌.집앞[r]]; return Math.round(Math.hypot(p[0] - n.x, p[1] - n.y)); }, far);
  if (!hs) ok(dev, '멀리서 집 누르기', false, `${far} 누를 자리를 못 찾음`);
  else {
    await tap(...hs); await page.waitForTimeout(400);
    const 바로 = await page.evaluate(() => [S.zone, 주민.살핌.나.걷, 주민.살핌.나.집]);
    ok(dev, '멀리서 집 누르면 바로 안 들어가고 걸어감', !바로[0] && 바로[1] && 바로[2] === far, `${far} 문까지 ${d0}점, 누른 뒤 0.4초: 방=${바로[0]} 걷는중=${바로[1]}`);
    const 자취 = await follow((s) => s.zone, 40000), 끝 = 자취.at(-1), 앞 = 자취.at(-2) || 끝;
    const 문거리 = await page.evaluate(([r, x, y]) => { const p = 주민.살핌.점[주민.살핌.집앞[r]]; return Math.round(Math.hypot(p[0] - x, p[1] - y)); }, [far, 앞.x, 앞.y]);
    ok(dev, '문 앞 도착 뒤 들어감', 끝.zone === far && 문거리 < 30 && 자취.length > 5, `${(자취.length / 10).toFixed(1)}초 걸음, 들어가기 직전 문까지 ${문거리}점, 방=${끝.zone}`);
    ok(dev, '집까지 걷는 동안 막힌 곳에 안 섬', !자취.some((s) => s.막), '');
    await page.click('#b-exit'); await page.waitForTimeout(500);
    const hs2 = await houseSpot(far);
    if (hs2) await tap(...hs2); await page.waitForTimeout(250);
    ok(dev, '문 앞에서 누르면 바로 들어감', await page.evaluate((r) => S.zone === r, far), `${far}${hs2 ? '' : ' (누를 자리를 못 찾음)'}`);
    if (await page.evaluate(() => S.zone)) { await page.click('#b-exit'); await page.waitForTimeout(500); }
  }
  // 2) 풀밭(길 아닌 곳) 누르기: 길 점·물에서 떨어진 열린 칸
  const 풀 = await page.evaluate(() => { const n = 주민.살핌.나, r0 = []; for (let r = 120; r < 500; r += 20) for (let a = 0; a < 6.28; a += 0.3) { const x = Math.round(n.x + Math.cos(a) * r), y = Math.round(n.y + Math.sin(a) * r * 0.6); if (주민.살핌.갈수(x, y) && !S.wet(x, y) && 주민.살핌.점.every((p) => !(Math.hypot(p[0] - x, p[1] - y) < 45))) r0.push([x, y]); } return r0; });
  const grass = await pick(풀);
  if (!grass) ok(dev, '풀밭 누르기 걷기', false, '풀밭 자리를 못 찾음');
  else {
    const a = await me(); await tap(grass[2], grass[3]); await follow((s) => !s.걷); const b = await me();
    ok(dev, '풀밭(길 아닌 곳) 누르면 거기까지 감', Math.hypot(b[0] - grass[0], b[1] - grass[1]) < 12, `${a} → ${b}, 누른 곳 ${grass.slice(0, 2)}`);
  }
  // 3) 호수 한가운데 누르기: 다리에서 먼 물 자리. 걷는 동안 물에 들어가면 안 됨
  const 물점 = await page.evaluate(() => { const r0 = []; for (let y = 520; y < 800; y += 6) for (let x = 640; x < 1200; x += 6) if (S.wet(x, y) && !주민.살핌.갈수(x, y) && 배치.놓기.every(([n, X, Y]) => !/^bridge/.test(n) || Math.hypot(X - x, Y - y) > 120)) r0.push([x, y]); return r0; });
  const lake = await pick(물점);
  if (!lake) ok(dev, '호수 누르기', false, '물 자리를 못 찾음');
  else {
    const a = await me(); await tap(lake[2], lake[3]); const 자취 = await follow((s) => !s.걷), b = await me();
    ok(dev, '호수 한가운데 눌러도 물에 안 들어감', 자취.length > 3 && !자취.some((s) => s.막) && Math.hypot(b[0] - a[0], b[1] - a[1]) > 40, `누른 곳 ${lake.slice(0, 2)}, ${a} → ${b}(물가), 막힌 칸에 선 순간 ${자취.filter((s) => s.막).length}번`);
  }
  // 4) 다리 건너기: 손님을 호수 섬(광장 아래쪽)에 세우고 호수 밖 남쪽 풀밭을 누름 → 다리(물 위 열린 칸)를 지나 건너야 함
  {
    await page.evaluate(() => { const n = 주민.살핌.나; n.길 = []; n.x = 920; n.y = 700; });
    const 남 = await page.evaluate(() => { const r0 = []; for (let y = 880; y < 1000; y += 8) for (let x = 700; x < 1150; x += 8) if (주민.살핌.갈수(x, y) && !S.wet(x, y)) r0.push([x, y]); return r0; });
    const g = await pick(남), goal = g ? g.slice(0, 2) : [NaN, NaN]; if (g) await tap(g[2], g[3]); const 자취 = await follow((s) => !s.걷, 40000), b = await me();
    ok(dev, '다리로 물을 건넘', 자취.some((s) => s.물) && !자취.some((s) => s.막) && Math.hypot(b[0] - goal[0], b[1] - goal[1]) < 12, `섬 920,700 → ${b}, 누른 곳 ${goal}, 다리 위(물 위) 순간 ${자취.filter((s) => s.물).length}번`);
  }
  // 집 들어가기 → 방 안 걷기 → 나오기
  await page.evaluate(() => enter('dev'));
  await page.waitForFunction(() => !document.getElementById('room-tags').hidden, null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(300); // 방 그림이 다 와서 그려진 뒤에 누름(공개 주소에서는 늦게 올 수 있음)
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
