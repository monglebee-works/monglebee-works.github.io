// 배경 지우기 받기 멈춤 시험: node _build/qa_lab_bg_stall.mjs [주소]  (먼저 이 폴더를 python3 -m http.server 8777 로 띄운다. PW·CHROME 환경값은 qa_village_walk.mjs 와 같다)
// 받는 파일 넷을 하나씩 멈춰 두고 ① 25초 안에 다시 하라는 안내가 나오는지 ② 멈춤이 풀린 뒤 같은 사진을 다시 고르면 되는지 본다. 멈춤이 없는 보통 때도 본다. 실패하면 끝 코드 1.
import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core');
const url = (process.argv[2] || 'http://127.0.0.1:8777') + '/lab/bg/', photo = fileURLToPath(new URL('../img/og-security-2.png', import.meta.url));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0; const ok = (what, pass, info) => { console.log(pass ? '통과' : '실패', what, info); if (!pass) bad++; };
await Promise.all([null, 'ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm', 'u2netp.onnx'].map(async file => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); let stuck = !!file;
  if (file) await p.route('**/' + file, r => { if (!stuck) return r.continue(); });
  const says = (re, ms) => p.waitForFunction(s => new RegExp(s).test(document.querySelector('#outSay').textContent), re, { timeout: ms }).then(() => true, () => false);
  const said = () => p.textContent('#outSay');
  await p.goto(url); await p.setInputFiles('#file', photo); const t = Date.now();
  if (file) {
    const told = await says('다시 골라 주세요', 25000); ok(`${file} 멈춤: 안내`, told, `${Date.now() - t}ms 「${await said()}」`);
    stuck = false; ok(`${file} 멈춤: 같은 사진을 다시 고를 수 있음`, (await p.inputValue('#file')) === '', ''); await p.setInputFiles('#file', photo);
  }
  ok(`${file || '보통 때'}${file ? ' 풀린 뒤' : ''}: 배경 지움`, await says('배경을 지웠어요', 20000), `「${await said()}」`);
}));
await b.close(); console.log(bad ? `실패 ${bad}개` : '모두 통과'); process.exit(bad ? 1 : 0);
