// 불량화소 검사·중고 맥 점검표 한·영 검수: node _build/qa_dead_pixel.mjs [포트]  (먼저 python3 -m http.server <포트> 로 이 폴더를 띄운다)
// 캡처(390·1440, 한 화면씩)와 인쇄 미리보기 PDF는 ~/Claude연습/몽글비-브랜드/홍보/불량화소/ 에 둔다.
import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/private/tmp/pw/node_modules/playwright-core');
const CHROME = process.env.CHROME || path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const port = process.argv[2] || '8777', base = `http://127.0.0.1:${port}`;
const OUT = path.join(os.homedir(), 'Claude연습/몽글비-브랜드/홍보/불량화소'); fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME }); let bad = 0;
const ok = (c, m) => { console.log(c ? 'OK ' : 'FAIL', m); if (!c) bad++; };
for (const lang of ['ko', 'en']) {
  const pre = lang === 'en' ? '/en' : '';
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/fonts|favicon|net::/.test(m.text())) errs.push(m.text()); });
    // ① 불량화소 검사
    await p.goto(`${base}${pre}/diskone/dead-pixel/`, { waitUntil: 'networkidle' });
    await p.screenshot({ path: `${OUT}/${lang}-dead-pixel-${w}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} ${w} dead-pixel 가로 넘침 없음`);
    await p.click('#dp-go'); await p.waitForTimeout(300);
    const seen = [];
    for (let i = 0; i < 6; i++) {
      seen.push(await p.evaluate(() => getComputedStyle(document.getElementById('dp-screen')).backgroundColor));
      if (i === 2) await p.screenshot({ path: `${OUT}/${lang}-dead-pixel-red-${w}.png` });
      if (i === 1) { await p.keyboard.press('ArrowLeft'); ok(await p.evaluate(() => getComputedStyle(document.getElementById('dp-screen')).backgroundColor) === seen[0], `${lang} ${w} 왼쪽 화살표=이전 색`); await p.keyboard.press('ArrowRight'); }
      if (w < 500) await p.touchscreen.tap(w / 2, h / 2); else await p.keyboard.press(i % 2 ? 'ArrowRight' : 'Space');
      await p.waitForTimeout(100);
    }
    ok(seen.join() === 'rgb(0, 0, 0),rgb(255, 255, 255),rgb(255, 0, 0),rgb(0, 255, 0),rgb(0, 0, 255),rgb(128, 128, 128)', `${lang} ${w} 색 순서 ${seen.length}개`);
    ok(await p.evaluate(() => document.getElementById('dp-screen').hidden && !document.getElementById('dp-done').hidden), `${lang} ${w} 끝나면 덮개 닫히고 안내 보임`);
    await p.screenshot({ path: `${OUT}/${lang}-dead-pixel-done-${w}.png` });
    await p.click('#dp-go'); await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.getElementById('dp-screen').hidden), `${lang} ${w} Esc로 끝내기`);
    // ② 점검표
    await p.goto(`${base}${pre}/diskone/used-mac-checklist/`, { waitUntil: 'networkidle' });
    await p.screenshot({ path: `${OUT}/${lang}-checklist-${w}.png` });
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} ${w} checklist 가로 넘침 없음`);
    if (w > 500) {
      await p.emulateMedia({ media: 'print' });
      const pdf = `${OUT}/${lang}-checklist-print.pdf`;
      await p.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true });
      const pages = (fs.readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
      ok(pages === 1, `${lang} 인쇄 PDF ${pages}쪽 (A4 한 장)`);
      await p.emulateMedia({ media: 'screen' });
    }
    ok(errs.length === 0, `${lang} ${w} 콘솔 오류 없음 ${errs.join(' | ')}`);
    await ctx.close();
  }
}
// 전체 화면 API가 없는 기기(사파리·아이폰 흉내): 덮개가 화면을 가득 덮고 키·누르기·끝내기가 되는지
for (const lang of ['ko', 'en']) {
  const x = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); await x.addInitScript(() => { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; });
  const q = await x.newPage(); await q.goto(`${base}${lang === 'en' ? '/en' : ''}/diskone/dead-pixel/`, { waitUntil: 'networkidle' });
  ok(await q.evaluate(() => !document.getElementById('dp-screen').requestFullscreen), `${lang} 전체 화면 API 막힘 확인`);
  await q.click('#dp-go'); await q.waitForTimeout(200);
  const r = await q.evaluate(() => { const b = document.getElementById('dp-screen').getBoundingClientRect(); return [b.x, b.y, b.width, b.height, innerWidth, innerHeight]; });
  ok(r[0] === 0 && r[1] === 0 && r[2] === r[4] && r[3] === r[5], `${lang} 덮개가 화면을 가득 덮음 ${r}`);
  await q.screenshot({ path: `${OUT}/${lang}-dead-pixel-nofullscreen-390.png` });
  for (let i = 0; i < 5; i++) await q.touchscreen.tap(195, 400);
  ok(await q.evaluate(() => getComputedStyle(document.getElementById('dp-screen')).backgroundColor) === 'rgb(128, 128, 128)', `${lang} 누르기로 여섯째 색(회색)까지`);
  await q.touchscreen.tap(195, 400); ok(await q.evaluate(() => document.getElementById('dp-screen').hidden && !document.getElementById('dp-done').hidden), `${lang} 마지막 뒤 덮개 닫힘·안내 보임`);
  await x.close();
}
// 쪽 사이 링크
const c = await browser.newContext(); const p = await c.newPage();
for (const pre of ['', '/en']) {
  for (const [from, to] of [['/diskone/used-mac-checklist/', ['/diskone/dead-pixel/', '/diskone/battery-life/', '/diskone/ssd-life/']], ['/diskone/battery-life/', ['/diskone/used-mac-checklist/']], ['/diskone/ssd-life/', ['/diskone/used-mac-checklist/']], ['/diskone/dead-pixel/', ['/diskone/used-mac-checklist/']]]) {
    await p.goto(`${base}${pre}${from}`);
    for (const t of to) ok(await p.locator(`main a[href="${pre}${t}"]`).count() > 0, `${pre || 'ko'}${from} → ${t}`);
  }
}
await browser.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
