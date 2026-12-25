// 카드 그림 글꼴 시험: node _build/qa_card_fonts.mjs [주소]  (먼저 이 폴더를 python3 -m http.server 8777 로 띄운다. PW·CHROME 환경값은 qa_village_walk.mjs 와 같다)
// 글꼴 요청을 붙잡아 두고 카드를 저장한다. ① 글꼴이 안 와도 5초 안에 저장 ② 붙잡았던 글꼴이 늦게 오면 카드가 저절로 원래 글꼴로 바뀜 ③ 1.5초 늦으면 첫 저장부터 원래 글꼴. 실패하면 끝 코드 1.
import { createRequire } from 'module'; import fs from 'fs'; import { createHash } from 'crypto';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core');
const base = process.argv[2] || 'http://127.0.0.1:8777', SAVE = '.mgshare [data-a="save"]';
const PAGES = {
  '/play/coin/': [async p => { await p.click('#toss'); }, SAVE],
  '/en/play/coin/': [async p => { await p.click('#toss'); }, SAVE],
  '/play/sigh-meter/': [async p => { await p.focus('#stage'); await p.keyboard.down('Enter'); await p.waitForTimeout(900); await p.keyboard.up('Enter'); }, SAVE],
  '/play/life-receipt/': [async p => { await p.click('#example'); await p.click('#go'); }, SAVE],
  '/play/slowest-loading/': [async p => { await p.click('#go'); await p.waitForTimeout(1200); await p.click('#quit'); }, SAVE],
  '/test/gungham/': [async p => { await p.fill('#n1', '하늘'); await p.fill('#n2', '바다'); await p.click('#go'); }, '#saveBtn'],
};
const FILES = /fonts\.gstatic\.com|\.woff2/, ALL = /fonts\.(gstatic|googleapis)\.com|cdn\.jsdelivr\.net/;
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0; const ok = (what, pass, info = '') => { console.log(pass ? '통과' : '실패', what, info); if (!pass) bad++; };
const sha = x => createHash('sha1').update(x).digest('hex').slice(0, 8);

async function one(path, held, late) {
  const [act, save] = PAGES[path], name = `${path} ${held === ALL ? '글꼴 서버 전부' : '글꼴 파일만'} ${late ? '1.5초 늦음' : '멈춤'}`;
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); p.setDefaultTimeout(8000);
  let go; const gate = new Promise(r => { go = r; });
  await p.route(/googletagmanager|google-analytics|cloudflareinsights/, r => r.abort());
  await p.route(held, async r => { await gate; await r.continue().catch(() => {}); });
  const shoot = async () => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(save)]); return sha(fs.readFileSync(await d.path())); };
  const now = async () => sha(Buffer.from(await p.evaluate(() => new Promise(ok => document.querySelector('canvas[width="1080"]').toBlob(async x => ok([...new Uint8Array(await x.arrayBuffer())]), 'image/png')))));
  try {
    await p.goto(base + path, { waitUntil: 'commit' }); if (late) setTimeout(go, 1500);
    await act(p); await p.waitForSelector(save, { state: 'visible' });
    const t = Date.now(), first = await shoot(), ms = Date.now() - t;
    ok(`${name}: 저장`, ms < 5000, `${ms}ms`);
    go(); await p.waitForFunction(own => own.every(n => [...document.fonts].some(f => f.family.includes(n) && f.status === 'loaded')) && document.fonts.status === 'loaded', path.includes('/play/') ? ['Pretendard'] : ['Hahmlet', 'Gowun Dodum', 'Galmuri11']);
    await p.waitForTimeout(500); const own = await now(), again = await shoot();
    if (late) ok(`${name}: 첫 저장이 원래 글꼴`, first === again, `${first} ${again}`);
    else ok(`${name}: 늦게 온 글꼴로 저절로 바뀜`, own === again && first !== again, `저장 ${first}, 온 뒤 ${own}, 다시 저장 ${again}`);
  } catch (e) { ok(name, false, e.message.split('\n')[0]); }
  await p.context().close();
}
const jobs = Object.keys(PAGES).flatMap(p => [[p, FILES, false], [p, ALL, false], [p, ALL, true]]);
await Promise.all([1, 2, 3, 4].map(async () => { while (jobs.length) await one(...jobs.shift()); }));
await b.close(); console.log(bad ? `실패 ${bad}개` : '모두 통과'); process.exit(bad ? 1 : 0);
