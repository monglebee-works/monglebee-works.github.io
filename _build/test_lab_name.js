// 이름 짓기 시험: node _build/test_lab_name.js
// 후보가 늘 같게 나오고, 알려진 상표·회사 이름은 넣지도 내지도 않으며, 틀린 입력을 막는지 본다.
const assert = require('assert');
const { make, why, prompt, famous, FEEL, FAMOUS, COMMON, SHORTABLE } = require('../_templates/lab/name.js');

const WHATS = ['빵집', '동네 카페', '앱', '수학 학원', '꽃집', '세무사 사무소', '반찬 가게', '강아지 미용실', '독서 모임', '식당'];
const WORDS = ['', '보리', '별, 길', '메모', '하늘, 바다, 숲', '콩'];
let n = 0;
for (const w of WHATS) for (const f of Object.keys(FEEL)) for (const ws of WORDS) {
  const r = make(w, f, ws); n++;
  assert(r.length >= 4 && r.length <= 8, `후보 수 ${r.length}: ${w}/${f}/${ws}`);
  assert.deepStrictEqual(r, make(w, f, ws), '같은 입력이면 같은 후보');
  for (const x of r) {
    assert.deepStrictEqual(famous(x.name), [], `알려진 이름이 후보에 섞임: ${x.name}`);
    assert(x.n >= 2 && x.n <= 12 && x.n === [...x.name.replace(/\s/g, '')].length, `글자 수: ${x.name} ${x.n}`);
    assert(['낱말 엮기', '줄임', '소리 맞추기'].includes(x.way));
    assert(!/undefined|null|  /.test(x.name), `이상한 이름: ${x.name}`);
    assert(x.name.replace(/\s/g, '') !== ws.replace(/\s/g, ''), `넣은 낱말만 덩그러니: ${x.name}`);
  }
  assert.strictEqual(new Set(r.map(x => x.name)).size, r.length, '겹치는 후보');
}

// 하는 일 끝 낱말에 맞는 꼬리, 앱은 꼬리 없음
assert(make('빵집', 'warm').some(x => /빵집|빵공방/.test(x.name)));
assert(make('수학 학원', 'trust').some(x => /학원|배움터/.test(x.name)));
assert(make('앱', 'fun', '메모').every(x => !/앱/.test(x.name)));
// 넣은 낱말이 후보에 들어감, 만드는 방법 셋이 다 쓰임
assert(make('빵집', 'warm', '보리').filter(x => x.name.includes('보리')).length >= 3);
const ways = new Set(make('빵집', 'warm', '보리').concat(make('꽃집', 'fun')).map(x => x.way));
assert(ways.has('낱말 엮기') && ways.has('소리 맞추기'), String([...ways]));
assert.deepStrictEqual(make('반찬 가게', 'warm').filter(x => x.way === '줄임').map(x => x.name), ['반가']);
assert.deepStrictEqual(make('빵집', 'warm', '하늘, 바다').filter(x => x.way === '줄임').map(x => x.name), ['하바 빵집']);
assert(make('빵집', 'warm', '보리').some(x => x.name === '햇보리' && x.way === '낱말 엮기'));
// 느낌이 다르면 후보가 다름
assert.notDeepStrictEqual(make('카페', 'warm').map(x => x.name), make('카페', 'trust').map(x => x.name));

// 알려진 상표·회사 이름: 넣으면 막는다(띄어쓰기·대소문자 무시)
for (const bad of ['스타벅스', '스타 벅스', '파리바게뜨', 'Nike', 'APPLE', '배달의 민족', '카카오']) {
  const r = why('카페', bad); assert(r && r.at === 'words' && /널리 알려진/.test(r.msg), `낱말 ${bad} 를 못 막음`);
}
assert.strictEqual(why('스타벅스 같은 카페', '').at, 'what');
assert(FAMOUS.concat(COMMON).every(f => f === f.toLowerCase() && !/\s/.test(f)), '목록은 소문자·띄어쓰기 없이');
// 낱말에 알려진 이름이 있어도 make 는 그 낱말을 빼고 만든다(화면에서는 why 가 먼저 막음)
assert(make('카페', 'warm', '스타벅스').every(x => !famous(x.name).length));

// 관문 1차 반려: 흔한 업종 말 속에 든 상표 글자는 막지 않는다
for (const ok of ['온라인 쇼핑몰', '토스트 가게', '현대무용 학원', '애플파이 카페', '당근케이크 가게', '라인댄스 학원', 'blog', 'desk 가구']) assert.strictEqual(why(ok, ''), null, `흔한 말인데 막음: ${ok}`);
for (const ok of ['토스트', '라인', '애플파이']) assert.strictEqual(why('카페', ok === '라인' ? '온라인' : ok), null, `낱말 ${ok}`);
assert.strictEqual(why('스타벅스카페', '').at, 'what');   // 붙여 써도 세 글자 넘는 이름은 앞부분으로 막음
assert.strictEqual(why('카페', '카카오톡').at, 'words');
// 낱말 꾸러미: 바른 말, 늘봄 없음 / 한 목록에서 느낌 낱말은 한 번만 / 줄임은 뜻이 서는 첫 글자만
const ALLW = Object.values(FEEL).flatMap(f => f.words);
assert(!ALLW.includes('깡총') && ALLW.includes('깡충') && !ALLW.includes('늘봄'));
for (const w of WHATS) for (const f of Object.keys(FEEL)) for (const ws of WORDS) {
  const r = make(w, f, ws);
  for (const fw of FEEL[f].words) if (fw.length > 1) assert(r.filter(x => x.name.split(' ')[0].startsWith(fw)).length <= 1, `느낌 낱말 ${fw} 겹침: ${w}/${f}/${ws} ${r.map(x => x.name)}`);
  // 줄임으로 표시된 후보는 넣은 낱말(없으면 하는 일 낱말)의 첫 글자들로만 되어 있다. 뒤에 하는 일을 붙였으면 그것은 뗀 뒤 본다
  const srcs = (ws.split(',').map(x => x.trim()).filter(Boolean).length >= 2 ? ws.split(',').map(x => x.trim()).filter(Boolean) : w.split(' ')).slice(0, 3);
  for (const x of r.filter(x => x.way === '줄임')) assert.strictEqual(x.name.split(' ')[0], srcs.map(z => z[0]).join(''), `줄임이 아닌데 줄임: ${x.name} (${srcs})`);
  // 낱말 엮기로 표시된 후보는 넣은 낱말·하는 일·꾸러미 낱말(또는 그 첫 글자)만으로 되어 있다
  const pieces = ALLW.concat(ALLW.map(z => z[0]), ws.split(',').map(x => x.trim()).filter(Boolean), w.split(' '), ['빵공방', '배움터', '찻집', '카페', '밥집', '식당', '꽃방', '머리방', '공부방', '빵집', '학원']);
  const fits = t => !t || pieces.some(pc => pc && t.startsWith(pc) && fits(t.slice(pc.length)));
  for (const x of r.filter(x => x.way === '낱말 엮기')) assert(x.name.split(' ').every(fits), `엮기 아닌데 엮기: ${x.name}`);
}

// 관문 2차 반려: 짧은 상표 이름이 말 앞에 붙어도 막고, 후보에도 안 나옴
for (const bad of ['롯데월드', '교촌치킨', '현대차', 'LG전자', 'sk텔레콤', '삼성전자 대리점', '농심라면 가게', '신세계백화점', '교보문고 서점']) assert(why(bad, '') && why(bad, '').at === 'what', `하는 일 ${bad} 를 못 막음`);
for (const bad of ['롯데월드', '교촌치킨']) { assert.strictEqual(why('카페', bad).at, 'words'); assert(make('카페', 'warm', bad).every(x => !/롯데|교촌/.test(x.name))); }
assert(make('롯데월드 매점', 'warm').every(x => !famous(x.name).length));   // 화면에서는 why 가 먼저 막지만 make 도 내지 않음
for (const ok of ['삼성동 카페', '당근', '신세계 이야기 모임', '현대 미술 학원']) assert.strictEqual(why(ok === '당근' ? '채소 가게' : ok, ok === '당근' ? ok : ''), null, `흔한 말인데 막음: ${ok}`);
assert(!Object.keys(FEEL).some(f => ['warm', 'clean'].some(g => make('카페', g).some(x => /맑은[가-힣]/.test(x.name)))), '꾸미는 말 뒤는 띄움');

// 틀린 입력
assert.strictEqual(why('', '').msg, '하는 일을 넣어 주세요. 예: 빵집, 카페, 앱, 학원');
assert.strictEqual(why('   ', '').at, 'what');
assert.match(why('🍞☕', '').msg, /글자가 없어요/);
assert.match(why('가'.repeat(21), '').msg, /20자 안으로/);
assert.match(why('빵집', '가, 나, 다, 라').msg, /세 개까지/);
assert.match(why('빵집', '아주아주긴낱말입니다').msg, /「아주아주긴낱말입니다」는 너무 길어요/);
assert.match(why('빵집', '보리, 🌾').msg, /「🌾」에는 글자가 없어요/);
assert.strictEqual(why('빵집', '보리, , 별'), null);   // 빈 칸은 건너뜀
assert.strictEqual(why('cafe', 'moon'), null);       // 영어 이름도 받는다
assert(make('cafe', 'clean', 'moon').length >= 4);

// 부탁 문장
const p = prompt('빵집', 'warm', '보리, 별');
assert(p.startsWith('「빵집」의 이름 후보를 열 개') && p.includes(FEEL.warm.ask) && p.includes('보리, 별') && p.includes('널리 알려진') && p.includes('키프리스'));
assert(!prompt('앱', 'fun').includes('낱말이 들어가거나'));

console.log(`이름 짓기 시험 통과: 입력 조합 ${n}개(알려진 이름 0), 꼬리·방법 6, 알려진 이름 막기 ${7 + 3}, 흔한 말 통과 15, 붙여 쓴 짧은 상표 막기 12, 꾸러미·겹침·줄임 3, 틀린 입력 10, 부탁 문장 2`);
