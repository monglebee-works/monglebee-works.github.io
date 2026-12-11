// 「연말 손글씨 카드」(/play/handwriting-card/) 검수: node _build/qa_play_card.mjs [포트]  (먼저 python3 -m http.server <포트> 로 이 폴더를 띄운다. 기본 8777)
// qa_test_pages.mjs 는 /test/ 쪽 전용(#shareBox·#shareBtn)이라, 놀이터 장난감 공유 줄(.mgshare)에 맞춘 같은 방식의 점검이다.
// 하는 일(한·영): 마우스·펜(PointerEvent pressure)·터치(CDP touch)로 실제 획이 그려지는지(픽셀 수), 되돌리기·지우기 되돌리기, 카드·펜 바꾸기, 펜 쓰는 중 손바닥(터치) 무시,
//   저장 단추 → 1080x1350 그림 내려받기, 카톡 공유(진짜 SDK 불러오되 uploadImage·sendDefault 만 가로챔 → 카카오로 아무것도 안 올라감), 글씨 14px·단추 44px·가로 넘침 없음, 콘솔 오류,
//   390·820·1180·1440 화면 캡처(한 화면씩). 캡처는 ~/Claude연습/몽글비-브랜드/홍보/연말손글씨카드/ 에 둔다.
import { createRequire } from 'module';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/private/tmp/pw/node_modules/playwright-core');
const CHROME = process.env.CHROME || path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const port = process.argv[2] || '8777', base = `http://127.0.0.1:${port}`;
const OUT = path.join(os.homedir(), 'Claude연습/몽글비-브랜드/홍보/연말손글씨카드'); fs.mkdirSync(OUT, { recursive: true });
const out = []; let bad = 0;
const log = (...a) => { console.log(...a); out.push(a.join(' ')); };
const check = (name, ok, extra = '') => { log(`${ok ? 'O' : 'X'} ${name}${extra ? ' ' + extra : ''}`); if (!ok) bad++; };
const browser = await chromium.launch({ executablePath: CHROME });

// 카드 위 [x,y](0~1) 길을 따라 마우스로 쓴다
async function mouseWrite(page, pts) {
  const r = await page.locator('#pad').boundingBox();
  const P = ([x, y]) => [r.x + x * r.width, r.y + y * r.height];
  await page.mouse.move(...P(pts[0])); await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(...P(p), { steps: 4 });
  await page.mouse.up();
}
// 글자 모양 획: _build/qa_strokes.py 가 만든 점(글꼴 윤곽)을 마우스 포인터로 따라 긋는다
const STROKES = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'qa_strokes.json')));
async function letters(page, lang) {
  await page.locator('#widths button').first().click();   // 얇은 펜: 글자 윤곽이 뭉개지지 않게
  await page.evaluate(() => { const r = document.querySelector('#pad').getBoundingClientRect(); scrollBy(0, r.top - 70); }); await page.waitForTimeout(200);   // 글씨 쓸 자리가 화면 안에 오게
  const r = await page.locator('#pad').boundingBox();
  for (const s of STROKES[lang]) {
    const P = ([x, y]) => [r.x + x * r.width, r.y + y * r.height], pts = s.length > 80 ? s.filter((_, i) => i % 2 === 0 || i === s.length - 1) : s;
    await page.mouse.move(...P(pts[0])); await page.mouse.down();
    for (const p of pts.slice(1)) await page.mouse.move(...P(p));
    await page.mouse.up();
  }
}
const wave = (y, x0 = 0.15, x1 = 0.85, a = 0.03, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + (x1 - x0) * t, y + a * Math.sin(t * 14)]; });
// 펜(애플 펜슬 흉내): 진짜 PointerEvent(pointerType 'pen', pressure) 를 쏜다
const penWrite = (page, pts) => page.evaluate(pts => {
  const pad = document.querySelector('#pad'), r = pad.getBoundingClientRect();
  const ev = (t, [x, y], p) => pad.dispatchEvent(new PointerEvent(t, { pointerId: 77, pointerType: 'pen', pressure: p, clientX: r.left + x * r.width, clientY: r.top + y * r.height, bubbles: true, cancelable: true, button: 0, buttons: t === 'pointerup' ? 0 : 1, isPrimary: true }));
  ev('pointerdown', pts[0], 0.3); pts.slice(1).forEach((p, i) => ev('pointermove', p, 0.2 + 0.7 * Math.abs(Math.sin(i / 3)))); ev('pointerup', pts[pts.length - 1], 0);
}, pts);
async function touchWrite(page, cdp, pts) {
  const r = await page.locator('#pad').boundingBox(), P = ([x, y]) => ({ x: r.x + x * r.width, y: r.y + y * r.height, id: 1 });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [P(pts[0])] });
  for (const p of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [P(p)] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
// 지금 카드 캔버스(#pad)에서 색 c(#rrggbb) 가까운 점 수
const count = (page, hex) => page.evaluate(hex => {
  const c = document.querySelector('#pad'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, t = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) < 40 && d[i + 3] > 200) n++; return n;
}, hex);
const pngSize = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const CREAM = '#F8F0DA', RED = '#C8324B';

for (const lang of ['ko', 'en']) {
  const en = lang === 'en', url = `${base}${en ? '/en' : ''}/play/handwriting-card/`, L = s => (en ? '[en] ' : '[ko] ') + s;
  const errs = [];
  const mk = async (vp, opt = {}) => { const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, acceptDownloads: true, locale: en ? 'en-US' : 'ko-KR', ...opt }); const page = await ctx.newPage(); page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/fonts|favicon|net::|kakao/i.test(m.text())) errs.push(m.text()); }); await page.goto(url, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); return [ctx, page]; };

  // ---------- 1440 컴퓨터: 마우스·펜·되돌리기·지우기·카드·저장 ----------
  {
    const [ctx, page] = await mk({ width: 1440, height: 900 });
    check(L('쪽 언어·제목'), (await page.locator('h1').textContent()) === (en ? 'Handwritten Year-End Card' : '연말 손글씨 카드') && (await page.evaluate(() => document.documentElement.lang)) === (en ? 'en' : 'ko'));
    check(L('처음엔 저장 단추 꺼짐·되돌리기·지우기 꺼짐'), await page.locator('#share').isDisabled() && await page.locator('#undo').isDisabled() && await page.locator('#clear').isDisabled());
    const cols = await page.evaluate(() => { const a = document.querySelector('.col-a').getBoundingClientRect(), b = document.querySelector('.col-b').getBoundingClientRect(); return [a.left, a.right, b.left, b.right]; });
    check(L('1440 두 줄 틀(왼쪽 소개·오른쪽 카드)'), cols[1] <= cols[2] + 1, JSON.stringify(cols.map(Math.round)));
    const base0 = await count(page, CREAM);
    await mouseWrite(page, wave(0.3)); await mouseWrite(page, wave(0.42, 0.2, 0.7));
    const n1 = await count(page, CREAM);
    check(L('마우스 획이 실제로 그려짐(크림색 점 늘어남)'), n1 > base0 + 400, `(${base0} → ${n1})`);
    await page.locator('.mgshare').waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});   // 저장 줄은 획 직후 한 틱 뒤에 보인다
    check(L('쓰자 저장 줄·되돌리기·지우기 켜짐, 안내 글 사라짐'), !(await page.locator('#undo').isDisabled()) && !(await page.locator('#clear').isDisabled()) && (await page.locator('.mgshare').isVisible()) && (await page.evaluate(() => document.querySelector('#padWrap').classList.contains('inked'))));
    await page.locator('.pen').nth(2).click();   // 빨강
    await penWrite(page, wave(0.56, 0.2, 0.8, 0.04, 40));
    const red = await count(page, RED);
    check(L('펜(pen, 필압) 획이 빨강으로 그려짐'), red > 300, `(빨강 점 ${red})`);
    // 펜 쓴 직후 손바닥(터치) 무시
    const cdpD = null;
    await page.locator('.tool[aria-label]').nth(2).click();   // 굵게
    await page.locator('#undo').click(); const n2 = await count(page, RED);
    check(L('되돌리기: 마지막 획(빨강)이 사라짐'), n2 < red / 3, `(빨강 ${red} → ${n2})`);
    await page.locator('#clear').click(); const n3 = await count(page, CREAM);
    check(L('지우기: 카드가 비워짐'), n3 <= base0 + 5 && await page.locator('#clear').isDisabled());
    check(L('지운 뒤에는 저장 줄 숨김'), !(await page.locator('.mgshare').isVisible()));
    await page.locator('#undo').click(); const n4 = await count(page, CREAM);
    check(L('지운 직후 되돌리기: 글씨가 다시 옴'), n4 > base0 + 400, `(${n4})`);
    // 카드 바꾸기: 크림 종이(2번째)
    await page.locator('.chip').nth(1).click();
    const bg = await page.evaluate(() => { const c = document.querySelector('#pad'), d = c.getContext('2d').getImageData(20, 20, 1, 1).data; return [d[0], d[1], d[2]]; });
    check(L('카드 바꾸기: 크림 종이로 바탕이 바뀜'), Math.abs(bg[0] - 0xF8) < 12 && Math.abs(bg[1] - 0xF0) < 12 || bg[0] > 200, JSON.stringify(bg));
    await page.locator('.chip').nth(0).click();
    // 마지막 모양: 글씨 몇 줄 + 캡처
    await mouseWrite(page, wave(0.66, 0.2, 0.75, 0.025));
    await page.waitForTimeout(500);
    // 저장
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.locator('.mgshare [data-a="save"]').click()]);
    const f = path.join(os.tmpdir(), `qa-card-${lang}.png`); await dl.saveAs(f); const [w, h] = pngSize(f);
    check(L('이미지 저장: 영문 .png 1080x1350'), /^monglebee-handwriting-card\.png$/.test(dl.suggestedFilename()) && w === 1080 && h === 1350, `(${dl.suggestedFilename()} ${w}x${h})`);
    // 카톡 공유(진짜 SDK, 카카오로는 아무것도 안 올림)
    const sdk = await page.waitForFunction(() => window.Kakao && Kakao.isInitialized && Kakao.isInitialized(), null, { timeout: 15000 }).then(() => true).catch(() => false);
    await page.evaluate(() => { window.__kk = null; Kakao.Share.uploadImage = async () => ({ infos: { original: { url: 'https://example.test/card.png' } } }); Kakao.Share.sendDefault = o => { window.__kk = o; }; });
    await page.locator('.mg-kakao-btn').click(); await page.waitForFunction(() => window.__kk, null, { timeout: 10000 }).catch(() => {});
    const kk = await page.evaluate(() => window.__kk);
    const okK = sdk && kk && kk.objectType === 'feed' && kk.content.title === (en ? 'A handwritten year-end card has arrived' : '손으로 쓴 연말 카드가 도착했어요') && kk.buttons.length === 2
      && kk.buttons[0].link.webUrl.includes('/play/handwriting-card/?rec=invite') && kk.content.link.webUrl === `https://monglebee-works.github.io${en ? '/en' : ''}/play/handwriting-card/`;
    check(L('카톡 공유 단추(진짜 SDK, 가로챔)'), !!okK, JSON.stringify(kk ? { t: kk.content.title, b: kk.buttons.map(x => x.title).join('|'), link: kk.content.link.webUrl } : null));
    const ch = await page.evaluate(() => { const b = document.querySelector('.mg-kakao-btn'), c = b.nextElementSibling, a = c && c.querySelector('a'); return !!(c && c.classList.contains('mg-ch') && a && a.href === 'https://pf.kakao.com/_fnmxmX' && a.target === '_blank'); });
    check(L('노란 단추 아래 카톡 채널 안내 줄'), ch);
    // 다른 장난감 3개·다시 하기
    const rec = await page.evaluate(() => document.querySelectorAll('.mgshare .mgs-others a').length);
    check(L('공유 줄 아래 다른 장난감 3개'), rec === 3, `(${rec})`);
    await ctx.close();
  }

  // ---------- 390 휴대폰: 터치, 손바닥 무시, 14px·44px, 가로 넘침 ----------
  {
    const [ctx, page] = await mk({ width: 390, height: 844 }, { deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const cdp = await ctx.newCDPSession(page);
    const b0 = await count(page, CREAM);
    await page.locator('#padWrap').scrollIntoViewIfNeeded();
    await touchWrite(page, cdp, wave(0.32)); await touchWrite(page, cdp, wave(0.45, 0.2, 0.75));
    const t1 = await count(page, CREAM);
    check(L('손가락(터치) 획이 실제로 그려짐'), t1 > b0 + 300, `(${b0} → ${t1})`);
    // 펜을 쓴 직후(2.5초 안) 손바닥 터치는 그려지지 않는다
    await penWrite(page, wave(0.58, 0.2, 0.6, 0.02, 20)); const afterPen = await count(page, CREAM);
    await touchWrite(page, cdp, wave(0.7)); const afterPalm = await count(page, CREAM);
    check(L('펜 쓰는 중 손바닥(터치) 무시'), afterPalm === afterPen, `(${afterPen} → ${afterPalm})`);
    await page.waitForTimeout(2800); await touchWrite(page, cdp, wave(0.7, 0.2, 0.6)); const later = await count(page, CREAM);
    check(L('펜을 멈추고 2.5초 뒤엔 손가락으로 다시 씀'), later > afterPalm + 150, `(${afterPalm} → ${later})`);
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo(0, 0)); await page.evaluate(() => document.querySelector('.col-a').scrollIntoView()); await page.waitForTimeout(200);
    await page.locator('#undo').scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, 220)); await page.waitForTimeout(200);
    await page.locator('.mg-kakao-btn').scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, 260)); await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const small = [...document.querySelectorAll('main *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14 && e.getClientRects().length).map(e => e.tagName + ':' + getComputedStyle(e).fontSize + ':' + e.textContent.trim().slice(0, 16));
      const tiny = [...document.querySelectorAll('main button, main a:not(.mg-ch a)')].filter(e => e.getClientRects().length && getComputedStyle(e).display !== 'none').filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
      return { small, tiny, over: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    check(L('390 14px 미만 글씨 없음'), m.small.length === 0, m.small.slice(0, 4).join(', '));
    check(L('390 누르는 칸 44px 이상'), m.tiny.length === 0, m.tiny.slice(0, 6).join(', '));
    check(L('390 가로로 넘치지 않음'), !m.over);
    await ctx.close();
  }

  // ---------- 캡처: 실제 글자 모양 획(글꼴 윤곽 점)을 포인터 입력으로 긋고 한 화면씩 ----------
  for (const [w, h, dpr] of [[1440, 900, 1], [820, 1180, 2], [1180, 820, 2], [390, 844, 2]]) {
    const [ctx, page] = await mk({ width: w, height: h }, { deviceScaleFactor: dpr, isMobile: w < 500, hasTouch: w < 1200 });
    await page.screenshot({ path: `${OUT}/${lang}-${w}-0-empty.png` });
    await letters(page, lang);
    await page.locator('.mgshare').waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(500);
    await page.evaluate(() => { const r = document.querySelector('#padWrap').getBoundingClientRect(); scrollBy(0, Math.max(0, r.top - (innerWidth < 500 ? 70 : 90))); }); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${lang}-${w}-1-write.png` });
    await page.locator('.mgshare').scrollIntoViewIfNeeded(); await page.evaluate(() => scrollBy(0, 160)); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${lang}-${w}-2-share.png` });
    if (w === 1440) {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.locator('.mgshare [data-a="save"]').click()]);
      await dl.saveAs(`${OUT}/${lang}-card-saved.png`);
      const two = await page.evaluate(() => { const a = document.querySelector('.col-a').getBoundingClientRect(), b = document.querySelector('.col-b').getBoundingClientRect(); return a.right <= b.left + 1; }); check(L('1440 두 줄 틀'), two);
    }
    if (w === 1180) { const two = await page.evaluate(() => { const a = document.querySelector('.col-a').getBoundingClientRect(), b = document.querySelector('.col-b').getBoundingClientRect(); return a.right <= b.left + 1; }); check(L('1180(아이패드 가로) 두 줄 틀'), two); }
    if (w === 820) { const one = await page.evaluate(() => { const a = document.querySelector('.col-a').getBoundingClientRect(), b = document.querySelector('.col-b').getBoundingClientRect(); return a.bottom <= b.top + 1; }); check(L('820(아이패드 세로) 한 줄 틀'), one); }
    const hdr = await page.evaluate(() => !!document.querySelector('.site-head .lang-pick') && !document.querySelector('#lang'));
    if (w === 1440) check(L('머리줄 언어 고르기 있음·본문 English 단추 없음'), hdr);
    await ctx.close();
  }
  if (errs.length) log(L('오류 목록 ' + errs.join(' | ').slice(0, 400)));
  check(L('콘솔 오류 없음'), errs.length === 0, errs.join(' | ').slice(0, 300));
}
await browser.close();
fs.writeFileSync(`${OUT}/검수결과.txt`, out.join('\n') + `\n문제 ${bad}건\n`);
console.log(bad ? `문제 ${bad}건` : '모두 통과'); process.exit(bad ? 1 : 0);
