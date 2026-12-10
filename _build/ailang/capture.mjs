// 비밀편지 390 너비 캡처: node _build/ailang/capture.mjs [포트]  (먼저 이 폴더를 http 로 띄운다) → ~/Claude연습/몽글비-브랜드/홍보/비밀편지/
import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path';
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PW || '/private/tmp/pw/node_modules/playwright-core');
const CHROME = path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const port = process.argv[2] || '8811', OUT = path.join(os.homedir(), 'Claude연습/몽글비-브랜드/홍보/비밀편지'); fs.mkdirSync(OUT, { recursive: true });
const IN = { ko: ['민지', '고생했어여 ㅋㅋ 오늘 저녁에 밥 먹을래? 사랑해'], en: ['Mina', 'Good job today lol. Want dinner tonight? Love you'] };
const b = await chromium.launch({ executablePath: CHROME });
const open = async lang => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'ko-KR' }); const p = await c.newPage(); await p.goto(`http://127.0.0.1:${port}${lang === 'en' ? '/en' : ''}/test/ai-letter/`, { waitUntil: 'networkidle' }); return p; };
const noSticky = p => p.addStyleTag({ content: '.site-head{position:static!important}' });
let p = await open('ko'); await noSticky(p);
await p.fill('#to', IN.ko[0]); await p.fill('#src', IN.ko[1]); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
await p.screenshot({ path: `${OUT}/1-쓰기화면-390.png` });
await p.click('#go'); await p.waitForTimeout(1500);
await p.locator('#result').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -20)); await p.waitForTimeout(300);
await p.screenshot({ path: `${OUT}/2-봉인결과-390.png` });
await p.locator('#cardCanvas').screenshot({ path: `${OUT}/3-카드-390.png` });
const link = await p.evaluate(() => { const m = window.__card; return null; }); // 링크는 아래에서 만든다
const hash = await p.evaluate(({ to, t }) => MGSeal.hashOf(to, t), { to: IN.ko[0], t: IN.ko[1] });
await p.close();
p = await open('ko'); await noSticky(p); await p.goto(`http://127.0.0.1:${port}/test/ai-letter/${hash}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
await p.screenshot({ path: `${OUT}/4-받는사람화면-390.png`, fullPage: true });
await p.close();
p = await open('ko'); await noSticky(p); await p.goto(`http://127.0.0.1:${port}/test/ai-letter/?letter=1`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
await p.screenshot({ path: `${OUT}/6-잘린링크화면-390.png` }); await p.close();
p = await open('en'); await noSticky(p); await p.fill('#to', IN.en[0]); await p.fill('#src', IN.en[1]); await p.click('#go'); await p.waitForTimeout(1500);
await p.locator('#result').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -20)); await p.waitForTimeout(300);
await p.screenshot({ path: `${OUT}/5-영어-봉인결과-390.png` });
await b.close(); console.log(fs.readdirSync(OUT).join('\n'));
