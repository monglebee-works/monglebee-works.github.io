// 테스트·번역기 쪽 검수 캡처: node _build/qa_test_pages.mjs <slug> [포트]  (먼저 python3 -m http.server <포트> 로 이 폴더를 띄운다)
// 하는 일: 한·영 쪽마다 1024 화면 캡처 + 카드 저장 단추로 내려받은 카드 실물, 390 휴대폰에서 공유 단추가 보이는 캡처,
//   화면 값과 카드 값(window.__card)이 같은지, 공유 단추가 (1)navigator.share 있을 때 파일째 (2)없을 때 링크 복사로 넘어가는지 확인.
// 캡처는 ~/Claude연습/몽글비-브랜드/홍보/테스트/<slug>/ 에 둔다. 쪽마다 다른 입력은 아래 SCEN 한 곳.
import { createRequire } from 'module';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/private/tmp/pw/node_modules/playwright-core');
const CHROME = process.env.CHROME || path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const slug = process.argv[2], port = process.argv[3] || '8777';
const OUT = path.join(os.homedir(), 'Claude연습/몽글비-브랜드/홍보/테스트', slug); fs.mkdirSync(OUT, { recursive: true });
const SCEN = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'qa_scenarios.json')));
const sc = SCEN[slug];
const base = `http://127.0.0.1:${port}`;
const out = [];
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const browser = await chromium.launch({ executablePath: CHROME });
let bad = 0;
for (const lang of ['ko', 'en']) {
  const url = `${base}${lang === 'en' ? '/en' : ''}/test/${slug}/`;
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 900 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], locale: lang === 'en' ? 'en-US' : 'ko-KR' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/fonts|favicon|net::/.test(m.text())) errs.push(m.text()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  for (const st of sc[lang]) {
    if (st.fill) await page.fill(st.fill[0], st.fill[1]);
    if (st.click) await page.click(st.click);
    if (st.clickText) await page.getByRole('button', { name: st.clickText, exact: false }).first().click();
    if (st.select) await page.selectOption(st.select[0], st.select[1]);
    if (st.wait) await page.waitForTimeout(st.wait);
  }
  await page.waitForSelector('#shareBox:not([hidden])'); await page.waitForTimeout(900);
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
  await page.screenshot({ path: `${OUT}/${slug}-1024-${lang}-screen.png`, fullPage: true });
  // 카드 저장 → 내려받은 카드 실물
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#saveBtn')]);
  await dl.saveAs(`${OUT}/${slug}-1024-${lang}-card.png`);
  // 화면 값과 카드 값
  const cmp = await page.evaluate(spec => {
    const card = window.__card || {}, rows = [];
    for (const [k, sel, mode] of spec) { const dom = (document.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim(); const cv = String(card[k] ?? ''); rows.push([k, dom, cv, mode === 'has' ? dom.includes(cv) : dom === cv]); }
    return rows;
  }, sc.compare);
  for (const [k, d, c, ok] of cmp) { log(`[${lang}] 화면=카드 ${k}: ${ok ? 'O' : 'X'} (화면 「${d.slice(0, 60)}」 / 카드 「${c.slice(0, 60)}」)`); if (!ok) bad++; }
  // 공유 단추 (1) navigator.share 가 있고 파일 공유 가능
  await page.evaluate(() => { window.__shared = null; navigator.canShare = () => true; navigator.share = async d => { window.__shared = { files: (d.files || []).map(f => f.name + ':' + f.type + ':' + f.size), title: d.title, text: d.text, url: d.url }; }; });
  await page.click('#shareBtn'); await page.waitForFunction(() => window.__shared, null, { timeout: 8000 }).catch(() => {});
  const sh = await page.evaluate(() => window.__shared);
  const ok1 = sh && sh.files.length === 1 && /image\/png:\d{4,}/.test(sh.files[0]) && /^https:\/\/monglebee-works\.github\.io\//.test(sh.url);
  log(`[${lang}] 기기 공유창(파일 포함): ${ok1 ? 'O' : 'X'} ${JSON.stringify(sh)}`); if (!ok1) bad++;
  // (2) navigator.share 없음 → 링크 복사
  await page.evaluate(() => { delete navigator.share; Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  await page.click('#shareBtn'); await page.waitForFunction(() => /복사했어요|Copied|복사가 안|Could not/.test(document.querySelector('#shareNote').textContent), null, { timeout: 8000 }).catch(() => {});
  const note = await page.textContent('#shareNote'), clip = await page.evaluate(() => navigator.clipboard.readText());
  const ok2 = /복사했어요|Copied/.test(note) && /^https:\/\/monglebee-works\.github\.io\//.test(clip);
  log(`[${lang}] 공유창 없을 때 링크 복사: ${ok2 ? 'O' : 'X'} (「${note}」, 복사된 주소 ${clip.slice(0, 90)})`); if (!ok2) bad++;
  if (errs.length) { log(`[${lang}] 콘솔 오류: ${errs.join(' | ').slice(0, 300)}`); bad++; }
  await ctx.close();
  // 390 휴대폰: 공유 단추가 한 화면 안에 보이는 캡처 + 본문 글씨 14px 이상
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'ko-KR' });
  const mp = await m.newPage(); await mp.goto(url, { waitUntil: 'networkidle' });
  for (const st of sc[lang]) {
    if (st.fill) await mp.fill(st.fill[0], st.fill[1]);
    if (st.click) await mp.click(st.click);
    if (st.clickText) await mp.getByRole('button', { name: st.clickText, exact: false }).first().click();
    if (st.select) await mp.selectOption(st.select[0], st.select[1]);
    if (st.wait) await mp.waitForTimeout(st.wait);
  }
  await mp.waitForSelector('#shareBox:not([hidden])'); await mp.waitForTimeout(700);
  await mp.locator('#shareBtn').scrollIntoViewIfNeeded(); await mp.evaluate(() => window.scrollBy(0, 120)); await mp.waitForTimeout(300);
  const vis = await mp.evaluate(() => { const r = document.querySelector('#shareBtn').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.width > 100; });
  const small = await mp.evaluate(() => [...document.querySelectorAll('main *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14 && e.getClientRects().length).map(e => e.tagName + ':' + getComputedStyle(e).fontSize + ':' + e.textContent.trim().slice(0, 20)));
  await mp.screenshot({ path: `${OUT}/${slug}-390-${lang}-share.png` });
  log(`[${lang}] 390 공유 단추 보임: ${vis ? 'O' : 'X'}, 14px 미만 글씨: ${small.length ? small.slice(0, 5).join(', ') : '없음'}`); if (!vis || small.length) bad++;
  await m.close();
}
await browser.close();
fs.writeFileSync(`${OUT}/검수결과.txt`, out.join('\n') + `\n문제 ${bad}건\n`);
console.log(bad ? `문제 ${bad}건` : '모두 통과'); process.exit(bad ? 1 : 0);
