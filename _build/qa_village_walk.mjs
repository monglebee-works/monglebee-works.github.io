// 마을 걷기 시험: node _build/qa_village_walk.mjs [주소]  (먼저 python3 -m http.server 8777 로 이 폴더를 띄운다. 주소 기본값 http://127.0.0.1:8777/village/)
// 컴퓨터(화살표 키·바닥 누르기)와 휴대폰 390x844(바닥 누르기)에서 바깥 마을 손님이 걷는지, 집에 들어가 방 안을 걷고 나온 뒤 다시 바깥을 걷는지 본다.
// 멀리서 집을 누르면 바로 안 들어가고 문 앞까지 걸어간 뒤 들어가는지, 문 앞에서 누르면 바로 들어가는지, 길 아닌 풀밭까지 가는지, 호수 물에 안 들어가는지, 다리로 물을 건너는지도 본다.
// 막 눌러도 브라우저 확대와 마을 크기가 그대로인지, 걷는 중 방향 바꾸기·누르고 있기·두 손가락·휠·「원래 크기」, 그림판이 한 색으로 차지 않는지도 본다. 끝에 웹킷으로 확대만 한 번 더 본다.
// 집을 누른 바로 뒤 임원, 채팅 판을 누른 바로 뒤 우체통·집, 막 누르는 중의 집, 작은 휴대폰 세 크기에서 아무 데나 60번 막 누르기(방·대화 0번), 먼 집 두 번 톡톡, 임원 곁의 집, 우체통 막 누르기·두 번 톡톡도 크롬·웹킷으로 본다.
// 바깥 길·손님 자리는 주민.살핌, 방 안은 방안.살핌() 을 읽는다. 하나라도 실패하면 끝 코드 1.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PW || 'playwright-core');
const url = process.argv[2] || 'http://127.0.0.1:8777/village/';
const 늦춤 = Number(process.env.SLOW || 0); // 방 그림을 이만큼(밀리초) 늦게 보냄: 느린 통신 흉내
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const 한가할때 = async () => { for (let i = 0; i < 120 && require('os').loadavg()[0] >= 16; i++) await new Promise((f) => setTimeout(f, 10000)); }; // 컴퓨터가 바쁘면 시간을 재는 항목이 들쭉날쭉하므로 기다림(길어야 20분)
let bad = 0;
const ok = (dev, what, pass, info = '') => { console.log(`${pass ? '통과' : '실패'} ${dev} ${what} ${info}`); if (!pass) bad++; };

for (const [dev, vp, mobile] of [['컴퓨터', { width: 1280, height: 800 }, false], ['휴대폰', { width: 390, height: 844 }, true], ['태블릿', { width: 820, height: 1180 }, true]]) {
  await 한가할때();
  const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1 });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  if (늦춤) await page.route((u) => decodeURI(u.pathname).normalize('NFC').includes('/방안-'), async (r) => { await new Promise((f) => setTimeout(f, 늦춤)); await r.continue(); });
  page.on('requestfailed', (r) => console.log(`참고 ${dev} 못 받음 ${decodeURI(r.url())} ${r.failure()?.errorText}`));
  const 연때 = Date.now(); await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }).catch(async (e) => { console.log(`실패 ${dev} 마을이 60초 안에 안 뜸: 안내 글 「${await page.textContent('#hint')}」 ${errs.join(' | ')} 1분 부하 ${require('os').loadavg()[0].toFixed(1)}`); throw e; });
  console.log(`참고 ${dev} 뜨는 데 ${((Date.now() - 연때) / 1000).toFixed(1)}초, 1분 부하 ${require('os').loadavg()[0].toFixed(1)}`); await page.waitForTimeout(400);
  await page.evaluate(() => { for (const w of 주민.살핌.임원) w.쉼 = 1e9; document.getElementById('who').style.visibility = 'hidden'; /* 임원 누르기를 볼 때만 보임 */ window.__색 = () => { const c = cnv(32, 32), g = c.getContext('2d'); g.drawImage(cv, 0, 0, 32, 32); return new Set(new Uint32Array(g.getImageData(0, 0, 32, 32).data.buffer)).size; }; /* 그림판을 줄여 본 색의 가짓수 */ window.__바닥 = (X, Y) => [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]].every(([a, b]) => document.elementFromPoint(X + a, Y + b) === cv); }); // 임원을 세워 두고 단추를 치움: 누르려는 자리로 걸어와 대신 눌리면 시험이 들쭉날쭉해짐. 휴대폰은 손가락 굵기만큼 가까운 단추로 눌림을 끌어가므로 단추에서 20점 떨어진 자리만 누름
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
  const 색들 = [];
  const follow = async (until, ms = 30000) => {
    const 자취 = []; const t0 = Date.now(); await page.waitForTimeout(150);
    while (Date.now() - t0 < ms) { const s = await page.evaluate(() => { const n = 주민.살핌.나; return { x: n.x, y: n.y, 색: __색(), 걷: n.걷, 물: S.wet(n.x, n.y), 막: !주민.살핌.갈수(n.x, n.y), zone: S.zone }; }); 자취.push(s); if (!s.zone) 색들.push(s.색); /* 방에 막 들어선 때는 그림이 올 때까지 풀밭만 보임 */ if (until(s)) break; await page.waitForTimeout(100); }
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

  // ───── 막 누르기·방향 바꾸기·누르고 있기·키우기 ─────
  const cdp = mobile ? await ctx.newCDPSession(page) : null;
  const 손 = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const 댐 = async (x, y) => { if (mobile) await 손('touchStart', [x, y]); else { await page.mouse.move(x, y); await page.mouse.down(); } };
  const 옮김 = (x, y) => (mobile ? 손('touchMove', [x, y]) : page.mouse.move(x, y));
  const 뗌 = () => (mobile ? 손('touchEnd') : page.mouse.up());
  const 배율 = () => page.evaluate(() => [visualViewport.scale, +S.Z.toFixed(4)]);
  const 세움 = async (x, y) => { await page.evaluate(([x, y]) => { 주민.끝(false); leave(); const n = 주민.살핌.나; n.길 = []; n.집 = null; n.x = x; n.y = y; pan(x, y); draw(performance.now()); }, [x, y]); await page.waitForTimeout(60); };
  const 화면자리 = (x, y) => page.evaluate(([x, y]) => { const o = origin(); return [o[0] + x * S.Z, o[1] + y * S.Z]; }, [x, y]);
  const 단추자리 = (sel) => page.evaluate((sel) => { for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(), X = r.x + r.width / 2, Y = r.y + r.height / 2; if (r.width && getComputedStyle(e).visibility !== 'hidden' && X > 0 && Y > 0 && X < innerWidth && Y < innerHeight && e.contains(document.elementFromPoint(X, Y))) return [X, Y]; } return null; }, sel);
  for (const [이름, sel] of [['땅', null], ['이름표', '.plate:not(.lot)'], ['임원', '.npc'], ['안내 글', '#hint']]) {
    await 세움(1000, 437); await page.evaluate((b) => { document.getElementById('who').style.visibility = b ? '' : 'hidden'; }, 이름 === '임원'); if (이름 === '임원') await page.evaluate(() => { const w = 주민.살핌.임원[0]; pan(w.x, w.y); draw(performance.now()); });
    const 전 = await 배율(), t = sel ? await 단추자리(sel) : (await pick([[920, 437], [880, 437], [1060, 437], [1000, 470]]))?.slice(2);
    if (!t) { ok(dev, `${이름} 열 번 누르기`, false, '누를 자리를 못 찾음'); continue; }
    for (let i = 0; i < 10; i++) { await tap(...t); await page.waitForTimeout(40); }
    await page.waitForTimeout(400); const 뒤 = await 배율(); ok(dev, `${이름} 빠르게 열 번 눌러도 크기 그대로`, 전.join() === 뒤.join() && 뒤[0] === 1, `${전} → ${뒤}`);
  }
  { // 막 누르는 중에는 임원 위를 눌러도 걷기만, 쉬었다 누르면 대화, 막 열린 창의 단추에는 안 닿음
    await page.evaluate(() => { document.getElementById('who').style.visibility = ''; window.__때 = {}; addEventListener('pointerdown', (e) => { if (e.target.closest?.('.npc')) __때.임원 = e.timeStamp - 땅때; __때.누 = e.timeStamp; }, true); addEventListener('click', (e) => { if (e.target.closest?.('.npc')) __때.열 = performance.now(); if (e.target.closest?.('#talk')) __때.창 = __때.누 - __때.열; }, true); });
    const 이어 = async (...곳들) => { if (!mobile) { for (const p of 곳들) await tap(...p); return; } await Promise.all(곳들.flatMap((p) => [손('touchStart', p), 손('touchEnd')])); }; // 앞 누르기가 처리되기를 기다리지 않고 이어 누름
    const 임원자리 = () => page.evaluate(() => { const w = 주민.살핌.임원[0]; const r = w.단추.getBoundingClientRect(), X = r.x + r.width / 2, Y = r.y + r.height * 0.6; return w.단추.contains(document.elementFromPoint(X, Y)) ? [X, Y] : null; });
    const 준비 = async () => { await 세움(1000, 437); await page.evaluate(() => { const w = 주민.살핌.임원[0]; w.길 = []; w.x = 930; w.y = 437; w.쉼 = 1e9; draw(performance.now()); }); await page.waitForTimeout(800); };
    const 봄 = () => page.evaluate(() => ({ 대화: !document.getElementById('talk').hidden, 걷: 주민.살핌.나.걷, 끝: 주민.살핌.나.길.at(-1)?.map(Math.round), 답: !document.getElementById('talk-q').hidden, 방: S.zone, 집: 주민.살핌.나.집, 때: __때 }));
    let 막, n = 0; do { // 컴퓨터가 늦어 두 번 사이가 벌어지면 막 누른 것이 아니므로 다시
      await 준비(); const 땅 = await 화면자리(1060, 437), t = await 임원자리(); /* 자리를 미리 재 둠: 사이에 재면 그림이 느린 태블릿에서 0.7초가 넘음 */ await 이어(땅, t, t); await page.waitForTimeout(80); 막 = await 봄(); await page.waitForTimeout(1000); 막.대화 = (await 봄()).대화; // 안 열림은 1초 지켜본 뒤 판정
    } while (막.때.임원 > 650 && ++n < 5);
    ok(dev, '막 누르는 중 임원을 두 번 눌러도 대화 없이 그쪽으로 걸음', 막.때.임원 <= 650 && !막.대화 && 막.걷 && 막.끝?.[0] < 980 /* 임원 자리 930 + 단추 반 폭 43: 첫 땅 1060 이 아니라 임원 쪽 */, `땅을 누른 지 ${Math.round(막.때.임원)}ms, 가는 곳 ${막.끝}, 대화=${막.대화}`);
    await 준비(); await page.waitForTimeout(1000); await tap(...await 임원자리()); await page.waitForTimeout(120); const 쉰 = await 봄();
    await 세움(1000, 437); await tap(...await 화면자리(1060, 437)); await page.evaluate(() => 주민.살핌.임원[0].단추.focus()); await page.keyboard.press('Enter'); const 자판 = await 봄();
    ok(dev, '쉬었다 임원을 누르면 대화가 열림(자판은 언제나)', 쉰.대화 && 자판.대화, `누르기=${쉰.대화} 자판=${자판.대화}`);
    let 이른; n = 0; const 단추 = () => 단추자리('#talk-ask button'); await 준비(); await tap(...await 임원자리()); await page.waitForTimeout(120); const q = await 단추(); do { // 단추 자리도 한 번 열어 미리 재 둠
      await 준비(); await page.waitForTimeout(200); const t = await 임원자리(); await 이어(t, q); await page.waitForTimeout(1000); 이른 = await 봄();
    } while (이른.때.창 > 380 && ++n < 5);
    await tap(...await 단추()); await page.waitForFunction(() => !document.getElementById('talk-q').hidden, null, { timeout: 3000 }).catch(() => {}); const 늦은 = await 봄();
    await 준비(); await page.evaluate(() => { 주민.말걸기(주민.살핌.임원[0].rid); document.querySelector('#talk-ask button').focus(); }); await page.keyboard.press('Enter'); const 글쇠 = await 봄();
    ok(dev, '막 열린 대화 창의 단추에는 이어 누른 것이 안 닿음', 이른.때.창 <= 380 && 이른.대화 && !이른.답 && 늦은.답 && 글쇠.답, `열린 지 ${Math.round(이른.때.창)}ms 답=${이른.답}, 1초 뒤 답=${늦은.답}, 열자마자 자판 답=${글쇠.답}`);
    // 집(그림·이름표)을 누른 바로 뒤의 임원, 막 누르는 중에 눌린 집
    await page.evaluate(() => { addEventListener('pointerup', (e) => { __때.뗌 = e.timeStamp; }, true); addEventListener('pointerdown', (e) => { __때.사이 = e.timeStamp - __때.뗌; }, true); });
    const 놓음 = async (x, y) => { await 세움(x, y); await page.evaluate(() => { const w = 주민.살핌.임원[0]; w.길 = []; w.x = 1130; w.y = 500; w.쉼 = 1e9; draw(performance.now()); }); await page.waitForTimeout(900); };
    const 그림 = () => page.evaluate(() => { const [a, b, c, d] = P.방.vp.누름, o = origin(), r = []; for (let x = a; x <= c; x += 8) for (let y = b; y <= d; y += 8) { const X = o[0] + x * S.Z, Y = o[1] + y * S.Z; if (__바닥(X, Y)) r.push([X, Y]); } return r[r.length >> 1] ?? null; });
    const 표 = () => page.evaluate(() => { const e = made.vp[0], r = e.getBoundingClientRect(), X = r.x + r.width / 2, Y = r.y + r.height / 2; return e.contains(document.elementFromPoint(X, Y)) ? [X, Y] : null; });
    const 풀밭 = () => page.evaluate(() => { const o = origin(); for (const [x, y] of [[880, 437], [920, 437], [1000, 470], [1060, 437]]) { const X = o[0] + x * S.Z, Y = o[1] + y * S.Z; if (__바닥(X, Y) && !hit({ clientX: X, clientY: Y })) return [X, Y]; } return null; }), 먼 = [1060, 500], 문앞 = await page.evaluate(() => 주민.살핌.점[주민.살핌.집앞.vp]);
    const 잇 = async (p, 뜸, q) => { if (!mobile) { await tap(...p); await page.waitForTimeout(뜸); return tap(...q); } const a = [손('touchStart', p), 손('touchEnd')]; await page.waitForTimeout(뜸); await Promise.all([...a, 손('touchStart', q), 손('touchEnd')]); }; // 느린 화면이 앞 누르기를 다 처리하기를 기다리지 않고 제때 누름
    const 둘 = async (곳, 첫, 다음, 누름 = 잇) => { let r; for (let n = 0; n < 5; n++) { await 놓음(...곳); const p = await 첫(), q = await 다음(); if (!p || !q) return { 탈: `누를 자리를 못 찾음 ${p} ${q}` }; await 누름(p, 200, q); await page.waitForTimeout(80); r = await 봄(); if (r.때.사이 < 650) break; } return r; }; // 컴퓨터가 늦어 사이가 벌어지면 다시
    const 누르고뗌 = async (p, _, q) => { await 댐(...p); await page.waitForTimeout(1000); q = await 임원자리(); const 뗀 = 뗌(); await page.waitForTimeout(100); await Promise.all([뗀, tap(...q)]); };
    for (const [이름, 첫, 누름] of [['집 그림을 누르고 0.2초 뒤', 그림], ['집 이름표를 누르고 0.2초 뒤', 표], ['집을 1초 누르고 있다 뗀 바로 뒤', 그림, 누르고뗌]]) {
      const r = await 둘(먼, 첫, 임원자리, 누름); await page.waitForTimeout(1000); const 늦 = await 봄();
      ok(dev, `${이름} 임원: 대화 없이 그쪽으로 걸음`, r.때?.사이 < 650 && !r.대화 && !늦.대화 && !늦.방 && r.집 === null && Math.abs(r.끝?.[0] - 1130) < 60, r.탈 || `사이 ${Math.round(r.때.사이)}ms, 가는 곳 ${r.끝}, 대화=${r.대화 || 늦.대화}, 방=${늦.방}`);
    }
    const 열림 = () => page.waitForFunction(() => !document.getElementById('talk').hidden, null, { timeout: 3000 }).catch(() => {});
    await 놓음(...먼); await tap(...await 임원자리()); await 열림(); const 홀로 = await 봄(); ok(dev, '앞에 누른 것 없이 임원만 누르면 대화', 홀로.대화);
    await 놓음(...먼); { await page.evaluate(() => made.vp[0].focus()); await page.keyboard.press('Enter'); const 감 = (await 봄()).집; await page.waitForTimeout(150); const t = await 임원자리(); /* 걷는 동안 화면이 움직이므로 누르기 직전에 잼 */ await tap(...t); await 열림(); const r = await 봄(); ok(dev, '자판으로 이름표를 고른 바로 뒤 임원을 눌러도 대화', 감 === 'vp' && r.대화, `집=${감} 대화=${r.대화}`); }
    const 들어옴 = () => page.waitForFunction(() => S.zone === 'vp', null, { timeout: 20000 }).then(() => true, () => false);
    for (const [이름, 집] of [['그림', 그림], ['이름표', 표]]) {
      const r = await 둘(문앞, 풀밭, 집); await page.waitForTimeout(1500); const 늦 = await 봄(); ok(dev, `문 앞에서 땅을 누르고 0.2초 뒤 집 ${이름}: 안 들어감`, r.때?.사이 < 650 && !r.방 && !늦.방 && r.집 === null, r.탈 || `사이 ${Math.round(r.때.사이)}ms, 방=${늦.방}`);
      const m = await 둘(먼, 집, 집); ok(dev, `먼 집 ${이름} 두 번 톡톡: 걸어가서 들어감`, m.때?.사이 < 650 && !m.방 && m.집 === 'vp' && await 들어옴(), m.탈 || `사이 ${Math.round(m.때.사이)}ms, 집=${m.집}`);
      await 놓음(...문앞); await tap(...await 집()); await page.waitForTimeout(150); const 쉼 = await 봄(); ok(dev, `쉬었다 문 앞에서 집 ${이름} 한 번: 바로 들어감`, 쉼.방 === 'vp');
    }
    await 놓음(...먼); await tap(...await 풀밭()); await page.waitForTimeout(150); /* 누르기가 초점을 옮긴 뒤 */ await page.evaluate(() => made.vp[0].focus()); await page.keyboard.press('Enter'); ok(dev, '땅을 막 누른 뒤에도 자판으로 이름표: 들어감', await 들어옴());
    { await 놓음(...문앞); const t = await 그림(), g = await 풀밭(); const 앞 = mobile ? [손('touchStart', g), 손('touchEnd')] : [await tap(...g)]; await page.waitForTimeout(100); await Promise.all([...앞, 댐(...t)]); await page.waitForTimeout(900); const r = await 봄(); await 뗌(); await page.waitForTimeout(300); const 늦 = await 봄(); ok(dev, '막 누르다 집 위에서 누르고 있으면 땅처럼 걷기만', r.때.사이 < 650 && !r.방 && !늦.방 && r.집 === null, `사이 ${Math.round(r.때.사이)}ms, 방=${늦.방}`); }
    await page.evaluate(() => { 주민.끝(false); leave(); document.getElementById('who').style.visibility = 'hidden'; });
  }
  await 세움(1000, 437);
  const 갈래 = async (x, y) => { const t = await 화면자리(x, y); await tap(...t); await page.waitForTimeout(120); return page.evaluate(() => { const n = 주민.살핌.나, q = n.길.at(-1); return { 끝: q && [Math.round(q[0]), Math.round(q[1])], 집: n.집, x: n.x }; }); };
  { // 걷는 중 방향 바꾸기: 왼쪽으로 가다가 오른쪽
    const a = await 갈래(880, 437); await page.waitForTimeout(400); const b = await 갈래(1060, 437); await page.waitForTimeout(300); const c = await me();
    ok(dev, '걷는 중 다른 데 누르면 바로 방향 바꿈', a.끝?.[0] < 900 && b.끝?.[0] > b.x + 30 && c[0] > b.x, `${a.끝} → ${b.끝}`);
  }
  { // 집으로 가던 중 땅을 누르면 들어가기 취소
    await 세움(1000, 437); await page.evaluate(() => 주민.집가기('vp')); await page.waitForTimeout(250); const 앞 = await page.evaluate(() => 주민.살핌.나.집);
    const b = await 갈래(1060, 437); await follow((s) => !s.걷); await page.waitForTimeout(300);
    ok(dev, '집으로 가던 중 땅을 누르면 들어가기 취소', 앞 === 'vp' && b.집 === null && await page.evaluate(() => !S.zone), `${앞} → ${b.집}`);
  }
  { // 누르고 있으면 계속, 손가락을 옮기면 그쪽으로
    await 세움(1000, 437); const c = await 화면자리(1000, 437); const 폭 = Math.min(150, vp.width * 0.3);
    await 댐(c[0] - 폭, c[1]); await page.waitForTimeout(1500); const a = await me(), 걷1 = await page.evaluate(() => 주민.살핌.나.걷); await page.waitForTimeout(1500); const b = await me();
    await 옮김(c[0] + 폭, c[1]); await page.waitForTimeout(1500); const d = await me(); await 뗌(); const z = await 배율();
    ok(dev, '누르고 있으면 계속 걷고 옮기면 그쪽으로', 걷1 && a[0] < 960 && moved(a, b) > 60 && d[0] > b[0] + 60 && z[0] === 1, `1000,437 → ${a} → ${b} → (오른쪽) ${d}`);
    await follow((s) => !s.걷);
  }
  { // 마을 키우기·줄이기
    await 세움(1000, 560); const 처음 = await 배율(), 곳 = [Math.round(vp.width * 0.55), Math.round(vp.height * 0.45)];
    const 땅점 = () => page.evaluate(([x, y]) => { const o = origin(); return [(x - o[0]) / S.Z, (y - o[1]) / S.Z]; }, 곳);
    const 크게 = async (배) => { if (!mobile) { await page.mouse.move(...곳); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 배 > 1 ? -100 : 100); await page.waitForTimeout(30); } return; }
      const r0 = 배 > 1 ? 40 : 120, r1 = r0 * 배; for (let i = 0; i <= 8; i++) { const r = r0 + (r1 - r0) * i / 8; await 손(i ? 'touchMove' : 'touchStart', [곳[0], 곳[1] - r], [곳[0], 곳[1] + r]); await page.waitForTimeout(20); } await 손('touchEnd'); };
    const 보임 = () => page.evaluate(() => { const o = origin(); return { 단추: !document.getElementById('b-size').hidden, 밖: -o[0] / S.Z < -E - 1 || -o[1] / S.Z < -E - 1 || (S.vw - o[0]) / S.Z > MW + E + 1 || (S.vh - o[1]) / S.Z > MH + E + 1, 표: [...document.querySelectorAll('.plate')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.getBoundingClientRect()).every((r) => r.height < 60 && r.x >= 0 && r.right <= innerWidth), 걷: 주민.살핌.나.걷, 색: __색() }; });
    const 숨 = await 보임(), p0 = await 땅점(); await 크게(1.8); await page.waitForTimeout(150); const 큼 = await 배율(), p1 = await 땅점(), 큼보 = await 보임();
    ok(dev, `${mobile ? '핀치' : '휠'}로 마을만 커짐`, 큼[1] > 처음[1] * 1.3 && 큼[0] === 1 && !숨.단추 && 큼보.단추 && !큼보.걷 && Math.abs(p1[0] - p0[0]) < 6 /* 세로는 지도가 화면보다 낮으면 가운데 맞춤이라 안 봄 */, `${처음} → ${큼}, 손가락 밑 땅 가로 ${(p1[0] - p0[0]).toFixed(1)}점 움직임`);
    for (let i = 0; i < 5; i++) await 크게(1.8); await page.waitForTimeout(100); const 끝큼 = await 배율(), 끝큼보 = await 보임();
    ok(dev, '가장 크게: 2.5배에서 멈추고 이름표 그대로', Math.abs(끝큼[1] / 처음[1] - 2.5) < 0.01 && 끝큼[0] === 1 && 끝큼보.표, `${끝큼}`);
    for (let i = 0; i < 9; i++) await 크게(0.4); await page.waitForTimeout(100); const 작 = await 배율(), 작보 = await 보임();
    ok(dev, '가장 작게: 땅 바깥이 안 보임', 작[1] < 처음[1] && 작[0] === 1 && !작보.밖 && 작보.표 && 작보.단추 && 작보.색 > 20, `${작}`);
    await page.focus('#b-size'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); const 원 = await 배율(), 원보 = await 보임();
    await 크게(1.8); await page.waitForTimeout(500); const t = await 단추자리('#b-size'); if (t) await tap(...t); await page.waitForTimeout(200); const 원2 = await 배율();
    ok(dev, '「원래 크기」 자판·누르기로 돌아오고 숨음', 원.join() === 처음.join() && !원보.단추 && 원2.join() === 처음.join() && !!t, `${작} → ${원}, 다시 ${원2}`);
  }
  if (mobile) { // 두 손가락 끌기는 둘러보기, 이미 커진 브라우저는 두 손가락으로 줄일 수 있음
    await 세움(1000, 560); const a = await me(), 카 = () => page.evaluate(() => [...S.cam]); await page.evaluate(() => pan(920, 700)); const c0 = await 카(), x = vp.width / 2, y = vp.height / 2;
    for (let i = 0; i <= 6; i++) { await 손(i ? 'touchMove' : 'touchStart', [x - 50 - i * 10, y], [x + 50 - i * 10, y]); await page.waitForTimeout(20); } await 손('touchEnd'); await page.waitForTimeout(150);
    const c1 = await 카(); ok(dev, '두 손가락으로 끌면 둘러보고 손님은 그대로', moved(c0, c1) > 20 && moved(a, await me()) < 2, `${c0.map(Math.round)} → ${c1.map(Math.round)}`);
const 판 = await 단추자리('#hint'), 벌 = async (X, Y, r0, r1) => { for (let i = 0; i <= 10; i++) { const r = r0 + (r1 - r0) * i / 10; await 손(i ? 'touchMove' : 'touchStart', [X - r, Y], [X + r, Y]); await page.waitForTimeout(25); } await 손('touchEnd'); await page.waitForTimeout(400); };
    const 푼 = await page.addStyleTag({ content: '*{touch-action:auto!important}' }); await page.waitForTimeout(200); await 벌(...판, 40, 100); await 푼.evaluate((e) => e.remove()); await page.waitForTimeout(200); const 커 = await 배율(), 큰 = await page.evaluate(() => document.elementFromPoint(visualViewport.offsetLeft + visualViewport.width / 2, visualViewport.offsetTop + visualViewport.height * 0.07)?.id); // 막기 전 화면처럼 풀어 브라우저를 키움
    for (let k = 0; k < 3 && (await 배율())[0] > 1.01; k++) await 벌(x, vp.height * 0.07, 160, 40);
    const 돌 = await 배율(); ok(dev, '이미 커진 브라우저는 땅에서 두 손가락으로 줄어듦', 커[0] > 1.5 && 돌[0] < 1.05 && 돌[1] === 커[1], `${커} → ${돌}, 짚은 곳 ${큰}`);
    await page.evaluate(() => { S.확 = 1; size(); });
  }
  { // 한눈에 보기에서도 누르면 걷기만
    await 세움(1000, 437); await page.evaluate(() => view(true)); await page.waitForTimeout(150); const 전 = await 배율(), a = await me(), t = await 화면자리(1060, 450);
    for (let i = 0; i < 3; i++) { await tap(...t); await page.waitForTimeout(50); } await page.waitForTimeout(700); const 뒤 = await 배율(), b = await me();
    ok(dev, '한눈에 보기에서 눌러도 크기 그대로 걷기만', 전.join() === 뒤.join() && moved(a, b) > 20 && await page.evaluate(() => S.over), `${전} → ${뒤}, ${a} → ${b}`);
    await page.evaluate(() => view(false));
  }
  { // 걷는 도중 화면이 3초 멈춰도 지도 안, 숫자 그대로
    await 세움(1000, 437); await 갈래(880, 437); await page.evaluate(() => { const t = performance.now(); while (performance.now() - t < 3000); }); await page.waitForTimeout(200);
    const v = await page.evaluate(() => [주민.살핌.나.x, 주민.살핌.나.y, ...S.cam, S.Z, ...origin(), 주민.살핌.갈수(주민.살핌.나.x, 주민.살핌.나.y) ? 1 : 0]); await follow((s) => !s.걷);
    ok(dev, '3초 멈춘 뒤에도 자리·배율이 멀쩡함', v.every(Number.isFinite) && v[4] > 0 && v[7] === 1 && v[0] > 800 && v[0] < 1100, v.map((n) => Math.round(n * 100) / 100).join());
  }
  // 방 안: 막 누르기와 누르고 있기
  await page.evaluate(() => enter('dev')); await page.waitForFunction(() => !document.getElementById('room-tags').hidden, null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(300);
  { const 방자리 = (a, b) => page.evaluate(([a, b]) => { const s = 방안.살핌(), [x, y] = s.점(a, b); return [s.원점[0] + x * s.화면.z, s.원점[1] + y * s.화면.z]; }, [a, b]), 나 = () => page.evaluate(() => { const s = 방안.살핌(); return [s.나.a, s.나.b]; });
    const a = await 나(), t = await 방자리(a[0] - 60, a[1] - 60), 전 = await 배율(); for (let i = 0; i < 10; i++) { await tap(...t); await page.waitForTimeout(40); } await page.waitForTimeout(500); const b = await 나(), 뒤 = await 배율();
    ok(dev, '방 안에서 열 번 눌러도 크기 그대로', 전.join() === 뒤.join() && 뒤[0] === 1 && moved(a, b) > 5, `${전} → ${뒤}`);
    const u = await 방자리(b[0] - 40, b[1] + 10); await 댐(...u); await page.waitForTimeout(700); const c = await 나(); await 뗌(); ok(dev, '방 안에서 누르고 있으면 걸음', moved(b, c) > 15, `${b.map(Math.round)} → ${c.map(Math.round)}`); }
  await page.evaluate(() => leave());
  ok(dev, '걷는 동안과 끝난 뒤 그림판이 한 색으로 차지 않음', Math.min(...색들, await page.evaluate(() => { draw(performance.now()); return __색(); })) > 20, `본 순간 ${색들.length}번, 가장 적은 색 ${Math.min(...색들)}가지`);
  ok(dev, '쪽 오류 없음', !errs.length, errs.join(' | '));
  await ctx.close();
}
const wk = await webkit.launch().catch((e) => { console.log(`확인 안 됨 웹킷이 안 뜸: ${String(e).split('\n')[0]}`); return null; });
const 엔진들 = [['크롬', browser], ['웹킷', wk]].filter(([, b]) => b);
for (const [엔진, 브] of 엔진들) { // 먼 집 톡톡, 주민 곁의 집, 집 누른 뒤 먼 땅: 손가락이 닿은 곳과 click 이 가는 곳이 달라도 처음 누른 것대로
  await 한가할때(); const dev = `${엔진} 휴대폰`, ctx = await 브.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await page.waitForTimeout(800);
  await page.evaluate(() => { const n = 주민.살핌.나; window.__처음 = [n.x, n.y]; });
  // 손님은 처음 자리, 화면은 그 집으로 옮기고 집 그림에서 누를 자리를 고름. 곁: 임원 하나를 누를 자리의 왼쪽(-1)·오른쪽(1) 바로 옆에 세움. 나머지 임원은 늘 하던 대로 걸어 다님
  const 준비 = async (rid, 곁 = 0) => { await page.waitForTimeout(800); return page.evaluate(([rid, 곁]) => { 주민.끝(false); leave(); const n = 주민.살핌.나; n.길 = []; n.집 = null; [n.x, n.y] = __처음; const [x, y, c, d] = P.방[rid].누름, 빔 = (X, Y) => X > 10 && Y > 70 && X < innerWidth - 10 && Y < innerHeight - 120 && document.elementFromPoint(X, Y) === cv && hit({ clientX: X, clientY: Y }) === rid;
    for (const w of 주민.살핌.임원) if (w.x > x - 40 && w.x < c + 40 && w.y > y && w.y < d + 120) { w.길 = []; [w.x, w.y] = __처음; } // 집 앞에 쉬는 임원이 누를 자리를 다 덮으면 시험할 집을 못 누름(임원 누르기는 따로 봄)
    pan((x + c) / 2, (y + d) / 2); draw(performance.now()); const o = origin(); let 자리 = null; for (let j = (y + d) / 2; j < d && !자리; j += 8) for (let i = (x + c) / 2; i < c && !자리; i += 8) { const X = o[0] + i * S.Z, Y = o[1] + j * S.Z; if (빔(X, Y)) 자리 = [X, Y]; }
    if (!자리 || !곁) return 자리; const w = 주민.살핌.임원[0]; w.길 = []; w.쉼 = 1e9; w.x = (자리[0] - o[0]) / S.Z; w.y = (자리[1] - o[1]) / S.Z + 20; draw(performance.now()); // 단추 크기를 재고 손끝에서 5점 비켜 세움
    const 칸 = w.단추.getBoundingClientRect(); w.x += (곁 < 0 ? 자리[0] - 5 - 칸.right : 자리[0] + 5 - 칸.left) / S.Z; draw(performance.now()); return 빔(...자리) ? 자리 : null; }, [rid, 곁]); };
  const 끝남 = () => page.waitForFunction(() => S.zone || 주민.대화중(), null, { timeout: 30000 }).catch(() => {}).then(() => page.evaluate(() => S.zone || (주민.대화중() ? '대화' : '안 들어감')));
  const 집들 = ['vp', 'admin', 'tools', 'plan', 'dev', 'promo'], 톡톡 = [], 곁들 = [];
  for (const rid of 집들) { const t = await 준비(rid); if (t) { await page.touchscreen.tap(...t); await page.waitForTimeout(200); await page.touchscreen.tap(...t); } 톡톡.push(t ? await 끝남() : '자리 없음'); }
  ok(dev, '화면을 옮겨 먼 집 여섯 채를 두 번 톡톡: 모두 들어감', 톡톡.join() === 집들.join(), 톡톡.join());
  for (const rid of 집들) for (const 곁 of [-1, 1]) { const t = await 준비(rid, 곁); if (!t) continue; await page.touchscreen.tap(...t); 곁들.push([rid, await 끝남()]); }
  ok(dev, '임원이 바로 곁에 선 집을 한 번: 들어가고 대화 없음', 곁들.length >= 6 && 곁들.every(([a, b]) => a === b) && await page.evaluate(() => 주민.살핌.임원.every((w) => !w.잡음)), 곁들.map((v) => v.join('→')).join(' '));
  { const t = await 준비('dev'); await page.touchscreen.tap(...t); await page.waitForTimeout(200);
    const g = await page.evaluate(([X0, Y0]) => { const o = origin(); for (let r = 30; r < 400; r += 10) for (let a = 0; a < 6.28; a += 0.3) { const X = X0 + r * Math.cos(a), Y = Y0 + r * Math.sin(a); if (X > 25 && Y > 70 && X < innerWidth - 25 && Y < innerHeight - 120 && [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]].every(([a, b]) => document.elementFromPoint(X + a, Y + b) === cv) && !hit({ clientX: X, clientY: Y })) return [X, Y, r, (X - o[0]) / S.Z, (Y - o[1]) / S.Z]; } return null; }, t);
    await page.touchscreen.tap(g[0], g[1]); await page.waitForTimeout(100); const v = await page.evaluate(() => [주민.살핌.나.집, 주민.살핌.나.길.at(-1)?.map(Math.round)]); await page.waitForFunction(() => !주민.살핌.나.걷, null, { timeout: 30000 }).catch(() => {}); const 끝 = await page.evaluate(() => [S.zone, 주민.대화중(), 주민.살핌.나.x, 주민.살핌.나.y]);
    ok(dev, '집을 누르고 0.2초 뒤 24점보다 먼 땅: 들어가지 않고 그쪽으로 걸음', v[0] === null && !끝[0] && !끝[1] && Math.hypot(끝[2] - g[3], 끝[3] - g[4]) < 80, `${g[2]}점 떨어진 땅 ${g.slice(3).map(Math.round)} → ${끝.slice(2).map(Math.round)}`); }
  ok(dev, '쪽 오류 없음', !errs.length, errs.join(' | ')); await ctx.close();
}
for (const [엔진, 브] of 엔진들) for (const [w, h] of [[844, 390], [390, 844], [320, 568]]) { // 문 앞에서 시작해 아무 데나 60번 막 누르기: 첫 누름만 풀밭, 세 번에 한 번은 집 위. 방에도 대화에도 안 들어감
  await 한가할때(); const dev = `${엔진} 휴대폰 ${w}x${h}`, ctx = await 브.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  let r, 씨 = w; const 막수 = () => (씨 = (씨 * 16807) % 2147483647) / 2147483647; // 늘 같은 자리 차례
  for (let n = 0; n < 5; n++) {
    await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await page.waitForTimeout(800);
    await page.evaluate(() => { window.__바닥 = (X, Y) => [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]].every(([a, b]) => document.elementFromPoint(X + a, Y + b) === cv); const 나 = 주민.살핌.나; [나.x, 나.y] = 주민.살핌.점[주민.살핌.집앞.vp]; pan(나.x, 나.y); window.__셈 = { 방: 0, 대화: 0, 집: 0, 임원: 0, 첫임원: 0, 누름: 0, 틈: 0 }; let 앞, 있 = {}; new MutationObserver(() => { for (const [k, c] of [['방', 'inroom'], ['대화', 'talking']]) { const v = document.body.classList.contains(c); if (v && !있[k]) __셈[k]++; 있[k] = v; } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      addEventListener('pointerdown', (e) => { __셈.누름++; if (앞) __셈.틈 = Math.max(__셈.틈, e.timeStamp - 앞); 앞 = e.timeStamp; if (e.target.closest('.npc')) { __셈.임원++; if (__셈.누름 === 1) __셈.첫임원 = 1; } else if (e.target.closest('.plate') || e.target === cv && !S.zone && hit(e)) __셈.집++; }, true); });
    for (let i = 0; i < 60; i++) { // 판과 단추는 빼고 마을만. 자리 200개에서 한 번에 골라 누르는 사이가 안 벌어지게
      const t = await page.evaluate(([곳들, 첫, 집]) => { const 위 = (x, y) => document.elementFromPoint(x, y), 표 = (x, y) => !!위(x, y)?.closest('.plate:not(.lot)'), 집위 = (x, y) => 표(x, y) || 위(x, y) === cv && !!hit({ clientX: x, clientY: y });
        if (첫) return 곳들.find(([x, y]) => __바닥(x, y) && !집위(x, y)); return 집 && 곳들.find((p) => 집위(...p)) || 곳들.find(([x, y]) => 위(x, y) === cv || 표(x, y) || 위(x, y)?.closest('.npc')); }, [Array.from({ length: 200 }, () => [5 + 막수() * (w - 10), 5 + 막수() * (h - 10)]), !i, i % 3 === 1]);
      await page.touchscreen.tap(...t); await page.waitForTimeout(i % 2 ? 100 : 200); }
    await page.waitForTimeout(1500); r = await page.evaluate(() => __셈); if (r.틈 < 650 && !r.첫임원) break; // 컴퓨터가 늦어 사이가 벌어졌거나, 맨 첫 누름 자리에 임원이 걸어와 있었으면(막 누르기가 아니라 말 걸기) 다시
  }
  ok(dev, '아무 데나 60번 막 눌러도 방·대화 0번', r.틈 < 650 && !r.첫임원 && r.누름 === 60 && r.집 > 0 && !r.방 && !r.대화 && !errs.length, `방 ${r.방} 대화 ${r.대화}, 집 위 ${r.집}번 임원 위 ${r.임원}번, 가장 긴 사이 ${Math.round(r.틈)}ms ${errs.join(' | ')}`);
  await ctx.close();
}
for (const [엔진, 브] of 엔진들) for (const [w, h] of [[390, 844], [320, 568]]) { // 우체통: 막 누르다 손가락이 닿아도 소식함이 안 열리고, 쉬었다 두 번 톡톡하면 열린 채 남고 새 창이 안 열림
  await 한가할때(); const dev = `${엔진} 휴대폰 ${w}x${h}`, ctx = await 브.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'ko-KR' }), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  const 열림 = () => page.evaluate(() => { const n = document.getElementById('news'); return !!n && !n.hidden; });
  const 자리 = async () => { await page.evaluate(() => { for (const x of 주민.살핌.임원) x.쉼 = 1e9; pan(430, 1050); draw(performance.now()); }); await page.waitForTimeout(300); return page.evaluate(() => { const r = document.querySelector('.plate.box').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); };
  await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await page.waitForTimeout(1500);
  let a = await 자리(), 열 = 0;
  for (let k = 0; k < 6; k++) { for (let i = 0; i < 5; i++) { await page.touchscreen.tap(a[0] + (i % 2 ? 60 : -60), a[1] - 90 - i * 10); await page.waitForTimeout(140); } await page.touchscreen.tap(...a); await page.waitForTimeout(300); if (await 열림()) { 열++; await page.evaluate(() => { document.getElementById('news').hidden = true; document.body.classList.remove('news-open'); }); } await page.waitForTimeout(800); a = await 자리(); }
  ok(dev, '막 누르다 우체통 이름표에 닿아도 소식함 안 열림', 열 === 0, `열림 ${열}/6`);
  { const t = await page.evaluate(() => { const r = document.getElementById('hint').getBoundingClientRect(); return [r.x + 40, r.y + r.height / 2]; }); for (let i = 0; i < 6; i++) { await page.touchscreen.tap(...t); await page.waitForTimeout(120); } await page.touchscreen.tap(...a); await page.waitForTimeout(300); ok(dev, '안내 글을 연달아 누르다 우체통에 닿아도 소식함 안 열림', !await 열림()); }
  for (const 틈 of [180, 700]) { await page.reload(); await page.waitForFunction(() => window.__ready); await page.waitForTimeout(1500); a = await 자리();
    await page.touchscreen.tap(...a); await page.waitForTimeout(틈); await page.touchscreen.tap(...a); await page.waitForTimeout(700);
    ok(dev, `우체통 ${틈 / 1000}초 사이 두 번: 열린 채 남고 새 창 없음`, await 열림() && ctx.pages().length === 1, `쪽 ${ctx.pages().length}`); }
  for (const 틈 of [200, 700]) { await page.reload(); await page.waitForFunction(() => window.__ready); await page.waitForTimeout(800);
    const t = await page.evaluate(() => { const w = 주민.살핌.임원[0]; w.쉼 = 1e9; w.길 = []; pan(w.x, w.y); draw(performance.now()); const r = w.단추.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * 0.6]; });
    await page.touchscreen.tap(...t); await page.waitForTimeout(틈); await page.touchscreen.tap(...t); await page.waitForTimeout(400); ok(dev, `임원 ${틈 / 1000}초 사이 두 번: 대화가 열린 채`, await page.evaluate(() => 주민.대화중() && document.getElementById('talk-q').hidden)); }
  ok(dev, '우체통 쪽 오류 없음', !errs.length, errs.join(' | ')); await ctx.close();
}
for (const [엔진, 브] of 엔진들) for (const [w, h, mobile] of [[390, 844, true], [1280, 800, false]]) { // 채팅 판(글 칸이 아닌 제목)을 누른 바로 뒤 우체통·집: 채팅 판 누름은 막 누르기로 안 셈
  await 한가할때(); const dev = `${엔진} ${mobile ? '휴대폰' : '컴퓨터'} ${w}x${h}`, ctx = await 브.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2, locale: 'ko-KR' }), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  const 톡 = (X, Y) => (mobile ? page.touchscreen.tap(X, Y) : page.mouse.click(X, Y));
  const 판열고 = async () => { await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await page.waitForTimeout(1500); await page.evaluate(() => { for (const x of 주민.살핌.임원) x.쉼 = 1e9; }); await page.click('#chat > button.open'); await page.waitForTimeout(700); const r = await page.evaluate(() => document.getElementById('chat-h').getBoundingClientRect().toJSON()); return [r.x + 20, r.y + r.height / 2]; };
  // 채팅 판에 안 가리는 아래쪽에 그것을 띄우고 그 자리를 돌려줌(가려 있으면 null)
  const 띄움 = (sel, x, y) => page.evaluate(([sel, x, y]) => { pan(x, y - S.vh * 0.22 / S.Z); draw(performance.now()); const b = sel ? document.querySelector(sel) : null, o = origin(), r = b?.getBoundingClientRect(), X = b ? r.x + r.width / 2 : o[0] + x * S.Z, Y = b ? r.y + r.height / 2 : o[1] + y * S.Z, 위 = document.elementFromPoint(X, Y); return (b ? 위 === b || b.contains(위) : 위 === cv && !!hit({ clientX: X, clientY: Y })) ? [X, Y] : null; }, [sel, x, y]);
  for (const 틈 of [200, 500]) {
    const 판 = await 판열고(); const t = await 띄움('.plate.box', 430, 1050); await 톡(...판); await page.waitForTimeout(틈);
    if (!t) { ok(dev, `채팅 판 누르고 ${틈 / 1000}초 뒤 우체통: 열림`, false, '우체통이 채팅 판에 가림'); continue; }
    await 톡(...t); await page.waitForTimeout(700); ok(dev, `채팅 판 누르고 ${틈 / 1000}초 뒤 우체통: 열림`, await page.evaluate(() => { const n = document.getElementById('news'); return !!n && !n.hidden; }));
    const 판2 = await 판열고(); const [x, y, c, d] = await page.evaluate(() => P.방.admin.누름); const h2 = await 띄움(null, (x + c) / 2, (y + d) / 2 + 10); await 톡(...판2); await page.waitForTimeout(틈);
    if (!h2) { ok(dev, `채팅 판 누르고 ${틈 / 1000}초 뒤 집: 들어감`, false, '집이 채팅 판에 가림'); continue; }
    await 톡(...h2); await page.waitForFunction(() => S.zone, null, { timeout: 30000 }).catch(() => {}); ok(dev, `채팅 판 누르고 ${틈 / 1000}초 뒤 집: 들어감`, await page.evaluate(() => S.zone === 'admin'), await page.evaluate(() => String(S.zone)));
  }
  ok(dev, '채팅 쪽 오류 없음', !errs.length, errs.join(' | ')); await ctx.close();
}
await browser.close();
for (const [dev, vp, mobile] of wk ? [['웹킷 컴퓨터', { width: 1280, height: 800 }, false], ['웹킷 휴대폰', { width: 390, height: 844 }, true], ['웹킷 태블릿', { width: 820, height: 1180 }, true]] : []) {
  await 한가할때();
  const ctx = await wk.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 }), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await page.evaluate(() => { for (const w of 주민.살핌.임원) w.쉼 = 1e9; }); await page.waitForTimeout(400);
  for (const [이름, sel] of [['땅', null], ['이름표', '.plate:not(.lot)'], ['임원', '.npc']]) {
    const t = await page.evaluate((sel) => { 주민.끝(false); leave(); const n = 주민.살핌.나; n.길 = []; n.집 = null; n.x = 1000; n.y = 437; const w = sel === '.npc' ? 주민.살핌.임원[0] : n; pan(w.x, w.y); draw(performance.now()); const o = origin(); if (!sel) return [o[0] + 940 * S.Z, o[1] + 437 * S.Z]; for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(), X = r.x + r.width / 2, Y = r.y + r.height / 2; if (getComputedStyle(e).visibility !== 'hidden' && e.contains(document.elementFromPoint(X, Y))) return [X, Y]; } }, sel);
    const 잼 = () => page.evaluate(() => [visualViewport.scale, +S.Z.toFixed(4), getComputedStyle(document.documentElement).touchAction, getComputedStyle(document.querySelector('.plate')).touchAction, getComputedStyle(cv).touchAction].join()), 전 = await 잼();
    for (let i = 0; i < 10; i++) { if (mobile) await page.touchscreen.tap(...t); else await page.mouse.click(...t); await page.waitForTimeout(40); } await page.waitForTimeout(400); const 뒤 = await 잼();
    ok(dev, `${이름} 빠르게 열 번 눌러도 크기 그대로`, 전 === 뒤 && 뒤.startsWith('1,') && 뒤.endsWith('none,none,none'), 뒤);
  }
  ok(dev, '쪽 오류 없음', !errs.length, errs.join(' | ')); await ctx.close();
}
await wk?.close();
console.log(bad ? `실패 ${bad}개` : '모두 통과');
process.exit(bad ? 1 : 0);
