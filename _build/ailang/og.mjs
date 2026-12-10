// 변환 쪽 og(1200x630): node _build/ailang/og.mjs [포트] → test/ai-letter/og.png, en/test/ai-letter/og.png ( _build/letter_og.html 틀, 글은 그 파일 T 한 곳 )
import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PW || '/private/tmp/pw/node_modules/playwright-core');
const CHROME = path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const port = process.argv[2] || '8799', ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const b = await chromium.launch({ executablePath: CHROME }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [lang, dest] of [['ko', 'test/ai-letter/og.png'], ['en', 'en/test/ai-letter/og.png']]) {
  await p.goto(`http://127.0.0.1:${port}/_build/letter_og.html?slug=ai-letter&lang=${lang}`, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const tmp = `${os.tmpdir()}/aiog-${lang}.png`; await p.screenshot({ path: tmp });
  const r = spawnSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").quantize(colors=64,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(sys.argv[2],optimize=True)', tmp, `${ROOT}/${dest}`]); if (r.status) throw new Error(String(r.stderr));
}
await b.close(); console.log('og 2장');
