// 테스트별·결과별 링크 미리보기 그림(og, 1200x630 png) 만들기.  사용: node _build/test_og.mjs [slug ...] [--port 8777]
// 먼저 python3 -m http.server 8777 로 이 폴더를 띄운다(글꼴·도트 그림을 거기서 읽는다). 슬러그를 주면 그 테스트만 다시 만든다.
// 만드는 곳: test/<slug>/og.png, en/test/<slug>/og.png (시작 쪽), test/<slug>/r/<결과>/og.png, en/test/<slug>/r/<결과>/og.png (결과별, _src/test/results.json).
// 글꼴·색은 사이트와 같고 png 는 색을 줄여(PIL) 크기를 작게 한다.
import { createRequire } from 'module';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawnSync } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/private/tmp/pw/node_modules/playwright-core');
const CHROME = process.env.CHROME || path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2); const pi = args.indexOf('--port'); const port = pi >= 0 ? args.splice(pi, 2)[1] : '8777';
const only = args;
const tests = JSON.parse(fs.readFileSync(`${ROOT}/_src/test/tests.json`, 'utf8')).filter(t => t.live && (!only.length || only.includes(t.slug)));
const results = JSON.parse(fs.readFileSync(`${ROOT}/_src/test/results.json`, 'utf8'));
const SITE = fs.readFileSync(`${ROOT}/_build/siteurl.py`, 'utf8').match(/^SITE = "https:\/\/(.+)"/m)[1];
const LABEL = { ko: { brand: '몽글비제작소', free: '무료 테스트 · 가입 없음' }, en: { brand: 'Monglebee Works', free: 'Free test · no sign-up' } };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const COLORS = { pink: '#E290A6', honey: '#E6BD55', sky: '#A9D0DE', mint: '#63B0AA' };

// 결과 그림에 한 줄 설명(SHORT)과 재미용 줄(FUN)을 따로 넣는 테스트. 설명이 길면 「…」로 잘려서 한 줄로 줄였다. 사이트 글(결과 쪽 fun)과 같은 문구.
const FUN = { 'dog-type': { ko: '재미로 보는 테스트예요. 행동 진단이 아니에요.', en: 'Just for fun — not a behavioral diagnosis.' } };
const SHORT = { 'dog-type': {
  'excited-attached': { ko: '신나고 보호자 곁에 바짝 붙어 있는 편이에요.', en: 'Easily excited and happiest right beside you.' },
  'anxious-fearful': { ko: '낯선 자리와 큰 소리에 먼저 긴장하는 편이에요.', en: 'Tense around new places and loud noises.' },
  'aloof-predatory': { ko: '자기만의 거리를 지키는 독립적인 편이에요.', en: 'Keeps a bit of independence and personal space.' },
  'reactive-assertive': { ko: '자기 기준이 뚜렷한 순간에 강하게 반응해요.', en: 'Reacts strongly when boundaries matter.' },
  'calm-gentle': { ko: '주변 소란에도 차분하고 금방 익히는 편이에요.', en: 'Stays composed and picks up new cues quickly.' } } };

function html({ lang, slug, color, small, big, line, url, icon, fun }) {
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const stars = Array.from({ length: 34 }, (_, i) => `<i style="left:${Math.floor(rnd() * 1150) + 20}px;top:${Math.floor(rnd() * 580) + 20}px;width:${i % 5 ? 6 : 12}px;height:${i % 5 ? 6 : 12}px;background:${['#E6BD55', '#F8F0DA', '#A9D0DE', '#354779'][i % 4]}"></i>`).join('');
  const bigSize = big.length > 18 ? 66 : big.length > 10 ? 82 : 100;
  return `<!doctype html><html><head><meta charset="utf-8"><base href="http://127.0.0.1:${port}/">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@800&family=Gowun+Dodum&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css">
<style>*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#131A35;position:relative;overflow:hidden;font-family:"Gowun Dodum",sans-serif}
.in{position:absolute;inset:14px;background:#22305C}i{position:absolute;display:block}
.brand{position:absolute;left:64px;top:46px;display:flex;align-items:center;gap:16px;font:44px "Galmuri11";color:#E6BD55}.brand img{width:64px;height:64px;image-rendering:pixelated}
.panel{position:absolute;right:70px;top:90px;width:300px;height:300px;background:#354779;border:6px solid #131A35;box-shadow:14px 14px 0 ${COLORS[color]};display:flex;align-items:center;justify-content:center}.panel img{width:224px;height:224px;image-rendering:pixelated}
.small{position:absolute;left:64px;top:150px;font:40px "Galmuri11";color:${COLORS[color]};width:700px}
.big{position:absolute;left:64px;top:210px;width:740px;font:800 ${bigSize}px/1.15 "Hahmlet",serif;color:#F8F0DA;word-break:keep-all;overflow-wrap:break-word;text-wrap:balance}
.line{position:absolute;left:64px;bottom:${fun ? 206 : 118}px;width:1060px;font-size:36px;line-height:1.4;color:#CDD5DC;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:${fun ? 1 : 2};-webkit-box-orient:vertical;overflow:hidden}
.fun{position:absolute;left:64px;bottom:152px;font-size:32px;color:#F8F0DA}
.url{position:absolute;left:64px;bottom:50px;font:32px "Galmuri11";color:#A9D0DE}</style></head>
<body><div class="in"></div>${stars}
<div class="brand"><img src="/img/px/jellybee-honey.svg" alt="">${esc(LABEL[lang].brand)}</div>
<div class="panel"><img src="${icon || `/img/px/test-${slug}.svg`}" alt=""></div>
<div class="small">${esc(small)}</div><div class="big">${esc(big)}</div><div class="line">${esc(line)}</div>${fun ? `<div class="fun">${esc(fun)}</div>` : ''}<div class="url">${esc(url)}</div></body></html>`;
}

const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let n = 0;
async function shoot(dest, spec) {
  await page.setContent(html(spec), { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
  // 제목은 낱말 단위로 끊고 두 줄 안에 들게 글씨를 줄인다(아래 설명 줄과 겹치지 않게)
  await page.evaluate(() => { const b = document.querySelector('.big'); let z = parseFloat(getComputedStyle(b).fontSize); while (b.scrollHeight > z * 1.15 * 2 + 4 && z > 40) { z -= 2; b.style.fontSize = z + 'px'; } const l = document.querySelector('.line'); if (l) { let y = 36; while (l.scrollHeight > l.clientHeight + 1 && y > 26) { y -= 1; l.style.fontSize = y + 'px'; } } });
  const tmp = `${os.tmpdir()}/og-${process.pid}.png`; await page.screenshot({ path: tmp, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const r = spawnSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").quantize(colors=48,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(sys.argv[2],optimize=True)', tmp, dest]);
  if (r.status) throw new Error(String(r.stderr)); n++;
}
for (const lang of ['ko', 'en']) {
  const pre = lang === 'ko' ? '' : '/en';
  for (const t of tests) {
    const base = `${SITE}${pre}/test/${t.slug}/`;
    await shoot(`${ROOT}${pre}/test/${t.slug}/og.png`, { lang, slug: t.slug, color: t.color, small: LABEL[lang].free, big: t.name[lang], line: t.desc[lang], url: base });
    for (const r of results[t.slug] || []) {
      await shoot(`${ROOT}${pre}/test/${t.slug}/r/${r.key}/og.png`, { lang, slug: t.slug, color: t.color, small: t.name[lang], big: r.name[lang], icon: fs.existsSync(`${ROOT}/img/px/test-${t.slug}-${r.key}.svg`) ? `/img/px/test-${t.slug}-${r.key}.svg` : undefined, line: SHORT[t.slug]?.[r.key]?.[lang] ?? r.line[lang].replace(/^[^:]*:\s*/, '').replace(/§/g, ''), fun: FUN[t.slug]?.[lang], url: `${SITE}${pre}/test/${t.slug}/r/${r.key}/` });
    }
  }
}
await browser.close(); console.log(`og 그림 ${n}장 만듦`);
