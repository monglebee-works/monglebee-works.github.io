// 글꼴 서버가 멈춘 때의 시험: node _build/qa_font_stall.mjs [주소]  (먼저 이 폴더를 python3 -m http.server 8777 로 띄운다. PW·CHROME 환경값은 qa_village_walk.mjs 와 같다)
// 바깥 글꼴 서버 이름을 「연결은 받고 답은 안 하는」 서버로 돌린 크롬에서 ① 첫 글이 2초 안에 보이는지 ② 카카오톡 채널 쪽이 채널로 넘어가는지 본다. 실패하면 끝 코드 1.
import { createRequire } from 'module'; import net from 'net';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core');
const base = process.argv[2] || 'http://127.0.0.1:8777', LIMIT = 10000;
const dead = net.createServer(s => s.on('error', () => {})).listen(0, '127.0.0.1'); await new Promise(ok => dead.on('listening', ok));
const rules = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'].map(h => `MAP ${h}:443 127.0.0.1:${dead.address().port}`).join(',');
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: [`--host-resolver-rules=${rules}`] });
let bad = 0; const ok = (what, pass, info) => { console.log(pass ? '통과' : '실패', what, info); if (!pass) bad++; };
const open = async () => { const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await p.route(/googletagmanager|google-analytics|cloudflareinsights/, r => r.abort()); return p; };
await Promise.all([
  ...['/', '/en/', '/apps/', '/tech/', '/play/'].map(async path => {
    const p = await open(); await p.goto(base + path, { waitUntil: 'commit' });
    const ms = await p.waitForFunction(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime, null, { timeout: LIMIT, polling: 50 }).then(h => h.jsonValue(), () => null);
    ok(`첫 글 ${path}`, ms !== null && ms < 2000, ms === null ? `${LIMIT / 1000}초까지 안 보임` : `${Math.round(ms)}ms`);
  }),
  ...['/kakao-channel/', '/en/kakao-channel/'].map(async path => {
    const p = await open(), t = Date.now(); await p.route('https://pf.kakao.com/**', r => r.fulfill({ body: 'ok' })); await p.goto(base + path, { waitUntil: 'commit' });
    const went = await p.waitForURL('https://pf.kakao.com/**', { timeout: LIMIT, waitUntil: 'commit' }).then(() => true, () => false);
    ok(`채널로 넘어감 ${path}`, went, went ? `${Date.now() - t}ms` : `${LIMIT / 1000}초까지 안 넘어감`);
  })]);
await b.close(); dead.close(); process.exit(bad ? 1 : 0);
