// 테스트·번역기 쪽 검수 캡처: node _build/qa_test_pages.mjs <slug> [포트]  (먼저 python3 -m http.server <포트> 로 이 폴더를 띄운다)
// 하는 일: 한·영 쪽마다 1024 화면 캡처 + 카드 저장 단추로 내려받은 카드 실물, 390 휴대폰에서 공유 단추가 보이는 캡처,
//   화면 값과 카드 값(window.__card)이 같은지, 공유 단추가 (1)navigator.share 있을 때 파일째 (2)없을 때 컴퓨터는 영문 .png 내려받기 (3)카톡 안 브라우저 흉내는 그림 새 화면, 로 넘어가는지 확인.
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
  const ok1 = sh && sh.files.length === 1 && /^monglebee-[a-z-]+\.png:image\/png:\d{4,}/.test(sh.files[0]) && !sh.text && !sh.url && !sh.title;   // 파일만 보낸다(글·주소가 같이 가면 카카오톡이 그림으로 안 받는 일을 막음)
  log(`[${lang}] 기기 공유창(파일만): ${ok1 ? 'O' : 'X'} ${JSON.stringify(sh)}`); if (!ok1) bad++;
  // (2) navigator.share 없음(컴퓨터) → 영문 .png 파일 내려받기
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.click('#shareBtn')]);
  const fn = dl2 ? dl2.suggestedFilename() : '';
  const ok2 = /^monglebee-[a-z-]+\.png$/.test(fn);
  log(`[${lang}] 공유창 없을 때 컴퓨터 내려받기: ${ok2 ? 'O' : 'X'} (파일 이름 「${fn}」)`); if (!ok2) bad++;
  // (3) 카카오톡 안 브라우저·안드로이드 흉내(실기 아님): 내려받기 없이 그림이 새 화면에 뜨고 data 주소여야 한다
  const kc = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'ko-KR', userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S931N Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 KAKAOTALK 2511340' });
  const kp = await kc.newPage(); let kdl = false; kp.on('download', () => { kdl = true; }); await kp.goto(url, { waitUntil: 'networkidle' });
  for (const st of sc[lang]) {
    if (st.fill) await kp.fill(st.fill[0], st.fill[1]);
    if (st.click) await kp.click(st.click);
    if (st.clickText) await kp.getByRole('button', { name: st.clickText, exact: false }).first().click();
    if (st.select) await kp.selectOption(st.select[0], st.select[1]);
    if (st.wait) await kp.waitForTimeout(st.wait);
  }
  await kp.waitForSelector('#shareBox:not([hidden])');
  if (slug === 'gungham' && lang === 'ko') { await kp.waitForTimeout(500); await kp.locator('.mg-kakao-btn').scrollIntoViewIfNeeded(); await kp.evaluate(() => window.scrollBy(0, 200)); await kp.waitForTimeout(300); const d2 = path.join(os.homedir(), 'Claude연습/몽글비-브랜드/홍보/카톡이미지오류'); fs.mkdirSync(d2, { recursive: true }); await kp.screenshot({ path: `${d2}/2판-390-결과.png` }); }
  await kp.click('#shareBtn');
  const ov = await kp.waitForSelector('#mgImgView img[src^="data:image/png"]', { timeout: 8000 }).catch(() => null);
  const ok3 = !!ov && !kdl;
  log(`[${lang}] 카톡 안 브라우저 흉내: 그림 새 화면 ${ov ? 'O' : 'X'}, 내려받기 없음 ${kdl ? 'X' : 'O'}`); if (!ok3) bad++;
  await kp.screenshot({ path: `${OUT}/${slug}-kakao-${lang}-overlay.png` }); await kc.close();
  // (4) 카카오톡 공유 단추: 진짜 SDK(버전·integrity 고정)를 불러온 뒤 sendDefault 만 가로채 카드 내용을 본다(실제 카톡 열림은 실기에서만 확인 가능)
  const fill = async (pg) => { for (const st of sc[lang]) { if (st.fill) await pg.fill(st.fill[0], st.fill[1]); if (st.click) await pg.click(st.click); if (st.clickText) await pg.getByRole('button', { name: st.clickText, exact: false }).first().click(); if (st.select) await pg.selectOption(st.select[0], st.select[1]); if (st.wait) await pg.waitForTimeout(st.wait); } await pg.waitForSelector('#shareBox:not([hidden])'); };
  const k1 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'ko-KR' });
  const kq = await k1.newPage(); await kq.goto(url, { waitUntil: 'networkidle' }); await fill(kq);
  const sdkOk = await kq.waitForFunction(() => window.Kakao && Kakao.isInitialized && Kakao.isInitialized(), null, { timeout: 15000 }).then(() => true).catch(() => false);
  await kq.evaluate(() => { window.__kk = null; Kakao.Share.sendDefault = o => { window.__kk = o; }; });
  await kq.locator('.mg-kakao-btn').scrollIntoViewIfNeeded(); await kq.evaluate(() => window.scrollBy(0, 160)); await kq.waitForTimeout(300);
  await kq.screenshot({ path: `${OUT}/${slug}-390-${lang}-kakao-button.png` });
  // 줄 정리 기준: 노란 단추 하나 + 그 아래 작은 줄(다른 곳에 공유·링크 복사·이미지 저장) 세 칸, 친구에게 공유/보내기 단추 없음, 글씨 14px·높이 44px 이상
  const first = await kq.evaluate(() => { const b = document.querySelector('.mg-kakao-btn'), c = b && b.nextElementSibling, a = c && c.querySelector('a'), m = c && c.nextElementSibling; if (!c || !c.classList.contains('mg-ch') || !m || !m.classList.contains('mg-mini')) return false; if (!a || a.href !== 'https://pf.kakao.com/_fnmxmX' || a.target !== '_blank' || !/noopener/.test(a.rel) || parseFloat(getComputedStyle(c).fontSize) < 14 || /할인|혜택|무료|discount|free|coupon/i.test(c.textContent)) return false; const k = [...m.children]; return k.map(x => x.id).join() === 'shareBtn,copyBtn,saveBtn' && !document.querySelector('#inviteBtn') && k.every(x => { const r = x.getBoundingClientRect(); return r.height >= 44 && parseFloat(getComputedStyle(x).fontSize) >= 14; }); });
  if (slug === 'gungham' && lang === 'ko') { const d3 = path.join(os.homedir(), 'Claude연습/몽글비-브랜드/홍보/카톡채널줄'); fs.mkdirSync(d3, { recursive: true }); for (const w of [430, 1440]) { await kq.setViewportSize({ width: w, height: 900 }); await kq.waitForTimeout(300); await kq.locator('.mg-kakao-btn').scrollIntoViewIfNeeded(); await kq.evaluate(() => window.scrollBy(0, 120)); await kq.waitForTimeout(300); await kq.screenshot({ path: `${d3}/궁합-${w}-결과.png` }); } await kq.setViewportSize({ width: 390, height: 844 }); }
  await kq.click('.mg-kakao-btn'); await kq.waitForFunction(() => window.__kk, null, { timeout: 15000 }).catch(() => {});
  const kk = await kq.evaluate(() => window.__kk);
  const okK = sdkOk && first && kk && kk.objectType === 'feed' && kk.content.title && /^https:\/\//.test(kk.content.imageUrl) && kk.buttons.length === 2 && kk.buttons[1].title === (lang === 'en' ? 'Get channel news' : '채널 소식 받기') && kk.buttons[1].link.webUrl === `https://monglebee-works.github.io${lang === 'en' ? '/en' : ''}/kakao-channel/` && (lang === 'en' ? kk.buttons[0].title === 'Try it too' : kk.buttons[0].title === '나도 해보기') && /\/test\/[a-z-]+\/\?(?:[^#]*&)?rec=/.test(kk.buttons[0].link.webUrl) && /^https:\/\/monglebee-works\.github\.io\//.test(kk.content.link.webUrl);
  log(`[${lang}] 카톡 공유 단추(진짜 SDK, 가로챔): ${okK ? 'O' : 'X'} 단추 맨 앞 ${first ? 'O' : 'X'} ${JSON.stringify(kk ? { t: kk.content.title.slice(0, 40), img: kk.content.imageUrl.slice(0, 70), btn: kk.buttons.map(x => x.title).join('|'), tryUrl: kk.buttons[0].link.webUrl, link: kk.content.link.webUrl } : null)}`); if (!okK) bad++;
  await k1.close();
  // SDK 를 못 불러올 때 → 안내 없이 기기 공유(파일만)로 넘어간다
  const k2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'ko-KR' });
  await k2.route('https://t1.kakaocdn.net/**', r => r.abort());
  const k2p = await k2.newPage(); await k2p.addInitScript(() => { window.__shared = null; navigator.canShare = () => true; navigator.share = async d => { window.__shared = Object.keys(d).join(','); }; });
  await k2p.goto(url, { waitUntil: 'networkidle' }); await fill(k2p); await k2p.click('.mg-kakao-btn');
  await k2p.waitForFunction(() => window.__shared, null, { timeout: 15000 }).catch(() => {});
  const fb = await k2p.evaluate(() => window.__shared); const okF = fb === 'files';
  log(`[${lang}] 카톡 SDK 못 불러옴 → 기기 공유(파일만): ${okF ? 'O' : 'X'} (${fb})`); if (!okF) bad++;
  await k2.close();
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
