/* 「내 이름을 한글로」(/vi/ten-tieng-han/) 시험: node _build/test_ten_tieng_han.js */
const assert = require("assert"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const page = fs.readFileSync(path.join(__dirname, "../vi/ten-tieng-han/index.html"), "utf8");
const Han = new Function(/<script id="core">([\s\S]*?)<\/script>/.exec(page)[1] + ";return Han")();
const han = n => Han.read(n).words.map(w => w.han).join(" ");

// 이름표 81개(성 21, 이름 60). 근거는 국립국어원 용례와 표기법 표 16
const NAMES = `Nguyễn 응우옌, Trần 쩐, Lê 레, Phạm 팜, Hoàng 호앙, Huỳnh 후인, Phan 판, Vũ 부, Võ 보, Đặng 당, Bùi 부이, Đỗ 도, Hồ 호, Ngô 응오, Dương 즈엉, Lý 리, Đào 다오, Đinh 딘, Đoàn 도안, Mai 마이, Anh 아인, Minh 민, Linh 린, Trang 짱, Hương 흐엉, Thảo 타오, Phương 프엉, Huy 후이, Dũng 중, Tuấn 뚜언, Nam 남, Hùng 훙, Hải 하이, Quang 꽝, Đức 득, Long 롱, Sơn 선, Bình 빈, Tâm 떰, Hà 하, Lan 란, Nga 응아, Ngọc 응옥, Yến 옌, Nhung 늉, Oanh 오아인, Vy 비, Nhi 니, My 미, Khang 캉, Khoa 코아, Kiên 끼엔, Khánh 카인, Lâm 럼, Lộc 록, Đạt 닷, Tiến 띠엔, Toàn 또안, Tùng 뚱, Trung 쭝, Trí 찌, Trọng 쫑, Tài 따이, Thắng 탕, Thành 타인, Thịnh 틴, Vinh 빈, Việt 비엣, Hiếu 히에우, Bảo 바오, Châu 쩌우, Chi 찌, Giang 장, Hạnh 하인, Hoa 호아, Hiền 히엔, Phúc 푹, Xuân 쑤언, Cường 끄엉, Quân 꾸언, Trương 쯔엉`;
// 표 16과 제3장 제18절에 실린 보기
const RULE = "Bảo 바오, bo 보, cao 까오, khác 칵, kiệt 끼엣, lắk 락, quan 꽌, cha 짜, bách 박, dục 죽, gia 자, giây 저이, đan 단, gai 가이, gò 고, ghe 개, ghi 기, hai 하이, Khai 카이, khi 키, lâu 러우, măm 맘, tôm 똠, non 논, bún 분, ngô 응오, ang 앙, đông 동, nghi 응이, nghê 응에, nhất 녓, nhơn 년, pụt 뿟, chạp 짭, phở 퍼, rang 랑, rồi 로이, sang 상, so 소, tám 땀, tết 뗏, hát 핫, thu 투, tre 째, vai 바이, xanh 싸인, xeo 쌔오, an 안, ăn 안, mắc 막, ân 언, cân 껀, em 앰, chèo 째오, êm 엠, chê 쩨, Huế 후에, in 인, dai 자이, quy 꾸이, ong 옹, ôm 옴, ơn 언, mời 머이, um 움, cung 꿍, ưn 은, tư 뜨, kia 끼어, ria 리어, chiêng 찌엥, diêm 지엠, lúa 루어, mua 무어, buôn 부온, quốc 꾸옥, cưa 끄어, mưa 므어, sưa 스어, rượu 르어우, Nha 냐, Quyên 꾸옌, Nhuận 뉴언, gì 지";
let n = 0;
for (const pair of (NAMES + ", " + RULE).normalize("NFC").split(", ")) { const [v, k] = pair.split(" "); assert.strictEqual(han("Lê " + v), "레 " + k, v); n++; }   // 앞에 「Lê」: 부호 있는 이름으로 읽게(부호 없는 이름의 미루어 읽기는 아래에서 따로 본다)
assert.strictEqual(NAMES.split(", ").length, 81);

assert.strictEqual(han("Đỗ Quỳnh Như"), "도 꾸인 느");
assert.strictEqual(han("Nguyễn Minh Anh".normalize("NFD")), "응우옌 민 아인", "쪼개진 글자");
assert.strictEqual(han("  NGUYỄN   minh\tAnh "), "응우옌 민 아인", "대소문자와 빈칸");
assert.strictEqual(han("Nguyen"), "응우옌"); assert.strictEqual(han("tran thi mai"), "쩐 티 마이"); assert.strictEqual(han("Truong Phuong Tuan"), "쯔엉 프엉 뚜언");
assert.ok(Han.read("Nguyen").guess && !Han.read("Nguyễn Lam").guess);
for (const bad of ["John", "Kevin", "Wang", "123", "민수", "Ng", "<b>", "Buon", "Nguyễnn"]) { const r = Han.read(bad); assert.ok(!r.ok && r.words[0].han === null, "읽으면 안 됨: " + bad); }
assert.ok(!Han.read("").ok);
// 부호 없이 친 말의 추측: [친 이름, 한글, 추측해 보여 주는 말]
for (const [n, k, as] of [["Nguyen Thi Huong", "응우옌 티 흐엉", "Nguyễn Thị Hương"], ["Nguyễn Thị Huong", "응우옌 티 흐엉", "Hương"], ["Hanh", "하인", "Hạnh"], ["Ngoc", "응옥", "Ngọc"], ["Nguyen", "응우옌", "Nguyễn"], ["Tran Thị Hương", "쩐 티 흐엉", "Trần"], ["Trần Văn Duc", "쩐 반 득", "Đức"], ["Ly Thi Lan", "리 티 란", "Lý Thị"], ["Ly Ly", "리 리", ""], ["Minh Anh", "민 아인", ""], ["Nguyễn Lam", "응우옌 람", ""], ["Nguyễn Minh Anh", "응우옌 민 아인", ""]]) {
  const r = Han.read(n); assert.ok(r.ok, n); assert.strictEqual(han(n), k, n); assert.strictEqual(r.words.map(w => w.as).filter(Boolean).join(" "), as.normalize("NFC"), n);
}
for (const s of NAMES.normalize("NFC").split(", ").slice(0, 21).map(p => p.split(" "))) { const w = Han.read(s[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D") + " Thi Lan").words[0]; assert.strictEqual((w.as || w.src) + w.han, s.join("")); }   // 성 21개
for (const bad of ["Nguyễn Thị Kevin", "Lê Wang", "Trần Buon"]) assert.ok(!Han.read(bad).ok, bad);

// 한자음 이름: 근거 표(_build/ten_tieng_han_hanja.tsv)와 쪽의 자료가 같은지, 두음 법칙과 성 자리의 한자
const sino = (n, p) => { const r = Han.sino(Han.read(n).words, p); return r.han + r.hanja; };
const rows = fs.readFileSync(path.join(__dirname, "ten_tieng_han_hanja.tsv"), "utf8").trim().split("\n").slice(1).map(l => l.split("\t"));
const flat = Object.entries(Han.HANJA).flatMap(([n, v]) => v.split("/").map(x => { const [h, k, ...vi] = x.split(" "); return [n, h.replace("*", ""), k, vi.join(" ")].join(); }));
assert.deepStrictEqual(flat, rows.map(r => [r[1], r[3], r[6], r[5]].join()));
for (const pair of NAMES.normalize("NFC").split(", ")) assert.ok(sino(pair.split(" ")[0]), "한자음 없음: " + pair);
for (const [n, k] of [["Nguyễn Minh Anh", "원명영阮明英"], ["Trần Thị Mai", "진씨매陳氏梅"], ["Lê Linh", "여령黎靈"], ["Lý Thị Lan", "이씨란李氏蘭"], ["Linh", "영靈"], ["Đào Đào", "도도陶桃"], ["Lý Lý", "이리李理"], ["Hồ Lộc", "호록胡祿"], ["Lý My", "이미李眉"], ["My", "미眉"], ["Kim Ngọc Yên", "김옥안金玉安"], ["Trần Kim Yên", "진금안陳金安"], ["Nguyễn Ly", "원리阮璃"], ["Kim", "금金"], ["Hoàng Thu Hà", "황추하黃秋河"], ["Ngọc Hân", "옥흔玉欣"], ["Như Quỳnh", "여경如瓊"], ["Bảo Trâm", "보잠寶簪"], ["Thu Hà", "추하秋河"], ["An", "안安"], ["Lê Loan", "여란黎鸞"], ["Kim Loan", "금란金鸞"], ["Kim Anh", "금영金英"], ["Lê Linh Anh", "여영영黎靈英"], ["Kim Linh Anh", "김영영金靈英"], ["Hà Lan Anh", "하난영何蘭英"], ["Hà Anh", "하영河英"], ["Lâm Linh Anh", "임영영林靈英"], ["Châu Lan Anh", "주난영周蘭英"], ["Châu Anh", "주영珠英"], ["Thùy Linh", "수령垂靈"], ["Thuỳ Trâm", "수잠垂簪"], ["Như Quỳnh Anh", "여경영如瓊英"], ["Lệ Thuỷ", "여수麗水"], ["Châu Minh Châu", "주명주周明珠"], ["Đỗ Quỳnh Như", "두경여杜瓊如"], ["Lê Lam", ""], ["NGUYỄN VĂN LONG", "원문룡阮文龍"]]) assert.strictEqual(sino(n), k, n);
assert.strictEqual(sino("Nguyễn Trung", [undefined, "中"]), "원중阮中"); assert.strictEqual(sino("Nguyễn Trung"), "원충阮忠");

for (const w of ["constructor", "__proto__", "toString", "", "   ", "123"]) assert.strictEqual(sino(w), "", w);   // 자바스크립트에 원래 있는 낱말을 쳐도 멈추지 않는다
// 성 자리에서는 이름 사전에 성으로 실린 한자 하나만, 이름 자리에서는 근거가 있는 한자가 근거 없는 한자보다 앞
const pickable = n => Han.sino(Han.read(n).words).items.map(x => x.all.map(o => o.h).join(""));
for (const [n, h] of [["Hoàng", "黃"], ["Vũ", "武"], ["Dương", "楊"], ["Hồ", "胡"], ["Lý", "李"], ["Đào", "陶"], ["Đoàn", "段"]]) assert.strictEqual(pickable(n + " Anh")[0], h, n);
const known = r => /^(이름 사전|인물 표기)/.test(r[8]) ? 2 : /^낱말 사전/.test(r[8]) ? 1 : 0;
rows.forEach((r, i) => { if (i && rows[i - 1][1] === r[1] && r[1] !== "Yên") assert.ok(known(rows[i - 1]) >= known(r), "근거 없는 한자가 앞: " + r[1]); });

assert.deepStrictEqual(pickable("Nguyễn Ly"), ["阮", "璃"]);   // 離(떠남)는 이름으로 권하지 않는다

// 쪽에 적힌 표 = 읽기 규칙과 한자음 자료의 첫 한자
const table = [...page.matchAll(/<tr><td>([^<]+)<\/td><td lang="ko">([^<]+)<\/td><td lang="ko">([^<]+)<\/td><td>([^<]+)<\/td>/g)];
assert.strictEqual(table.length, 130);
table.forEach(([, n, k, hj, vi], i) => {
  assert.strictEqual(han("Lê " + n), "레 " + k, n);
  { const o = i < 21 ? Han.sino(Han.read(n + " Anh").words).items[0].on : Han.sino(Han.read("Lê Anh " + n).words).items[2].on; assert.ok(hj.startsWith(o.ko) && hj.endsWith(o.h) && vi === o.vi, n); }
});

// 획: 자모 40개의 획 수, 그리고 앱(한칸 1.1)의 견본과 맞대어 확인한 뒤 굳힌 값
const COUNT = "ㄱ1ㄲ2ㄴ1ㄷ2ㄸ4ㄹ3ㅁ3ㅂ4ㅃ8ㅅ2ㅆ4ㅇ1ㅈ2ㅉ4ㅊ3ㅋ2ㅌ3ㅍ4ㅎ3ㅏ2ㅐ3ㅑ3ㅒ4ㅓ2ㅔ3ㅕ3ㅖ4ㅗ2ㅘ4ㅙ5ㅚ3ㅛ3ㅜ2ㅝ4ㅞ5ㅟ3ㅠ3ㅡ1ㅢ2ㅣ1";
for (const [, j, c] of COUNT.matchAll(/(\D)(\d)/g)) assert.strictEqual(Han.glyph(j).length, +c, j);
const h = crypto.createHash("sha1");
for (const c of Han.CHO) for (const v of Han.JUNG) for (const z of [0, 1, 4, 16, 17, 19, 21]) { const ch = String.fromCharCode(0xAC00 + (Han.CHO.indexOf(c) * 21 + Han.JUNG.indexOf(v)) * 28 + z); h.update(Han.glyph(ch).map(s => [s.pts[0], s.pts.at(-1)].flat().map(x => x.toFixed(1)).join()).join("/")); }
assert.strictEqual(h.digest("hex"), "068e44ef273478c3562e54642f72e6a066ae8dcc", "획 모양이 앱 견본과 달라짐");
console.log("이름 81개, 규칙 보기 " + (n - 81) + "개, 획 시험 통과");
