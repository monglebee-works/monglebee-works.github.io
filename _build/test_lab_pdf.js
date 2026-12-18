// AI 랩 「PDF로 만들기」의 PDF 쓰기 검사. 사용: node _build/test_lab_pdf.js [사진.jpg 너비 높이] [출력.pdf]
// 사진을 주지 않으면 1×1 JPG 로 본다. xref 의 자리마다 「n 0 obj」가 있는지, 쪽 수·크기가 맞는지 본다.
const assert = require('assert'), fs = require('fs');
const { makePdf, placeOn } = require('../_templates/lab/pdf.js');
const TINY = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
const [, , jpg, w, h, outPath] = process.argv;
const one = jpg ? { jpeg: new Uint8Array(fs.readFileSync(jpg)), iw: +w, ih: +h } : { jpeg: new Uint8Array(TINY), iw: 1, ih: 1 };
const pages = [{ ...one, ...placeOn('a4', one.iw, one.ih) }, { ...one, ...placeOn('fit', one.iw, one.ih) }];
const pdf = Buffer.from(makePdf(pages)), s = pdf.toString('latin1');
assert(s.startsWith('%PDF-1.4') && s.trimEnd().endsWith('%%EOF'));
const xref = +s.match(/startxref\n(\d+)/)[1];
assert.strictEqual(s.slice(xref, xref + 4), 'xref');
const offs = [...s.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].map(m => +m[1]);
assert.strictEqual(offs.length, 2 + pages.length * 3);
offs.forEach((o, i) => assert.strictEqual(s.slice(o, o + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`, `자리 ${i + 1}`));
assert(s.includes('/Count 2') && s.includes('/MediaBox [0 0 595.28 841.89]'));
const a4 = placeOn('a4', 1000, 2000); assert(a4.dh <= 841.89 - 48 + 1e-9 && Math.abs(a4.dw / a4.dh - 0.5) < 1e-9);
if (outPath) fs.writeFileSync(outPath, pdf);
console.log(`PDF 쓰기 검사 통과 (${pdf.length}바이트, ${pages.length}쪽)`);
