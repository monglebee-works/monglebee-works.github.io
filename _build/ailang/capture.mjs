// 홈 첫 화면·변환 쪽 캡처(1280·1024·390, 한·영): node _build/ailang/capture.mjs [포트]  (먼저 이 폴더를 http 로 띄운다)
// 저장: ~/Claude연습/몽글비-브랜드/홍보/AI어번역기/
import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/private/tmp/pw/node_modules/playwright-core');
const CHROME = path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const port = process.argv[2] || '8799', OUT = path.join(os.homedir(), 'Claude연습/몽글비-브랜드/홍보/AI어번역기'); fs.mkdirSync(OUT, { recursive: true });
const SENT = { ko: '오늘 저녁 일곱 시에 학교 앞 분식집에서 떡볶이 먹자', en: 'Meet me at the cafeteria at 7 tonight' };
const browser = await chromium.launch({ executablePath: CHROME }); const log = [];
for (const lang of ['ko', 'en']) for (const w of [1280, 1024, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 800 }, deviceScaleFactor: w === 390 ? 2 : 1, isMobile: w === 390, locale: lang === 'en' ? 'en-US' : 'ko-KR' });
  const pre = lang === 'en' ? '/en' : '', p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:${port}${pre}/`, { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
  const vis = await p.evaluate(() => { const b = document.querySelector('.pg-feature .btn'), h = document.querySelector('.pg-feature h2'), q = document.querySelector('.pg-feature p'); const ok = e => e && e.getBoundingClientRect().bottom <= innerHeight && e.getBoundingClientRect().top >= 0; return [ok(h), ok(q), ok(b)]; });
  log.push(`[홈 ${lang} ${w}] 이름·한 줄·단추가 첫 화면 안: ${vis.join('/')}`);
  await p.screenshot({ path: `${OUT}/홈-${w}-${lang}.png` });
  await p.goto(`http://127.0.0.1:${port}${pre}/test/ai-letter/`, { waitUntil: 'networkidle' });
  await p.screenshot({ path: `${OUT}/바꾸기-빈화면-${w}-${lang}.png` });
  await p.fill('#src', SENT[lang]); await p.click('#go'); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${OUT}/바꾸기-결과-${w}-${lang}.png`, fullPage: true });
  await ctx.close();
}
await browser.close(); fs.writeFileSync(`${OUT}/캡처점검.txt`, log.join('\n') + '\n'); console.log(log.join('\n'));
