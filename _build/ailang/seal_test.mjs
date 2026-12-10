// 비밀편지 봉인 시험: node _build/ailang/seal_test.mjs → 문장30(한)·10(영)을 봉인해 한글 남은 결과가 0건인지 세고, seal30.json 에 적는다.
import fs from 'fs'; import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), S = createRequire(import.meta.url)(path.join(here, '../../test/sealed-letter.js'));
const D = JSON.parse(fs.readFileSync(path.join(here, '비밀편지-문장30.json'), 'utf8')), HAN = /[ᄀ-ᇿ㄰-㆏가-힯]/;
const out = {}; let left = 0;
for (const lang of ['ko', 'en']) out[lang] = D[lang].map(([text, tag]) => {
  const sealed = S.seal(S.clipLetter(text)), back = S.open(sealed), bad = HAN.test(sealed) || back !== text; if (bad) left++;
  return { text, tag, sealed, hangul: HAN.test(sealed), roundtrip: back === text };
});
fs.writeFileSync(path.join(here, 'seal30.json'), JSON.stringify(out, null, 1));
console.log(`한 ${out.ko.length}개·영 ${out.en.length}개 봉인, 한글 남은 결과 ${out.ko.concat(out.en).filter(r => r.hangul).length}건, 되돌리기 어긋남 ${out.ko.concat(out.en).filter(r => !r.roundtrip).length}건`);
process.exit(left ? 1 : 0);
