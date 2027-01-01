// 글씨자랑을 한 대로 차례로 쓰기: 「다음 사람」, 지금까지의 점수와 글씨, 물주 정하기. 이름과 점수와 글씨는 이 쪽의 변수에만 두고 어디에도 보내거나 적어 두지 않는다.
// 쓰는 법: const party = mgParty({ $, open(글자, 말), paint(획), letter(지금 글자) → 새 글자 }); 결과에서 party.seat({ ch, ink, score })
//   party.on 이 참이면 다 쓴 글씨를 서버로 보내지 말고 party.add(획, 점수) 로 넘긴다
(root => {
  'use strict';
  /** 지금 물주 후보들의 번째. scores 는 사람마다 [첫 점수, 다시 쓴 점수, …]. 같은 점수끼리는 모두 다시 쓴 뒤에만 그 점수로 가른다 */
  function last(scores) {
    let left = scores.map((_, i) => i);
    for (let k = 0; left.length > 1 && left.every(i => k in scores[i]); k++) { const low = Math.min(...left.map(i => scores[i][k])); left = left.filter(i => scores[i][k] === low); }
    return left;
  }
  /** 다시 겨루는 동안 아직 안 쓴 사람들. 모두 썼으면 빈 목록 */
  const waiting = scores => { const left = last(scores), most = Math.max(...left.map(i => scores[i].length)); return left.filter(i => scores[i].length < most); };

  if (typeof module !== 'undefined') { module.exports = { last, waiting }; return; }

  root.mgParty = ({ $, open, paint, letter }) => {
    const { MAX, box, nim, svg } = mgPick, names = [];   // 이름은 다시 한 판에도 이어 쓴다
    let all = [], ch, now = 0, step = '', again = false;   // all: [{ s: 점수들, ink: 글씨들 }], now: 지금 쓰는 사람, step: write · done · tie · over
    const name = i => names[i]?.trim() || `${i + 1}번`, called = i => nim(name(i)), list = a => a.map(called).join(', ');
    const scores = () => all.map(p => p.s), tell = (big, small) => { $('#partyBig').textContent = big; $('#partySmall').textContent = small; };
    const turn = () => `${called(now)} 차례요. ${again ? '이번에 가려 봅시다!' : '같은 글자를 써 보시오!'}`;

    /** 이름을 고칠 때마다 이름이 든 글만 다시 쓴다 */
    function talk() {
      if (step === 'write') return $('#callSay').textContent = all.length || again ? turn() : `새 글자 대령이오. ${called(0)}부터 써 보시오!`;
      const low = last(scores()), rest = waiting(scores()), best = Math.max(...all.map(p => p.s[0])), top = all.map((_, i) => i).filter(i => all[i].s[0] === best && !(step === 'over' && i === low[0]));
      $('#was').textContent = step === 'over' ? name(top[0]) : `「${ch}」 ${name(now)}`;
      if (step === 'over') return tell(`축하하오!\n오늘의 물주는 ${called(low[0])}`, `천하제일 명필은 ${list(top)}. 나머지 분들은 크게 외쳐 주시오. 잘 먹겠소!`);
      if (step === 'tie') return tell('막상막하요!', `${list(low)}, 점수가 똑같소. 이 ${low.length}명만 한 번 더 쓰시오.`);
      if (again) return tell(rest.length ? `다음은 ${called(rest[0])}` : '모두 다시 썼소!', rest.length ? '숨을 고르고 붓을 드시오.' : '결과를 열어 보시오.');
      if (all.length < 2) return tell('첫 붓을 뗐소!', '다음 사람도 같은 글자를 써 보시오.');
      tell(low.length > 1 ? `물주 후보가 ${low.length}명이오` : `물주 후보는 ${called(low[0])}`, '아직 모르오. 다음 사람이 뒤집을 수도 있소!');
    }
    function card(i) {
      const p = all[i], li = document.createElement('li'), info = document.createElement('p'), pic = svg('svg', { viewBox: '0 0 1000 1000', 'aria-hidden': 'true' });
      for (const s of p?.ink.at(-1) || []) pic.append(svg('polyline', { points: [s[0] - 1, s[1], ...s.filter((_, k) => k % 3 < 2)].join(' ') }));
      const b = box(li, `${i + 1}번`, `${i + 1}번 이름, 안 적어도 됨`); b.value = names[i] || ''; b.enterKeyHint = 'done';
      b.addEventListener('input', () => { names[i] = b.value; talk(); });
      b.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) b.blur(); });
      info.textContent = step === 'write' && i === now ? '쓰는 중' : p.s.map(n => `${n}점`).join(', 다시\u00a0');
      if (all.length > 1 && last(scores()).includes(i)) { const t = document.createElement('b'); t.textContent = step === 'over' ? '물주' : '물주 후보'; info.append(' ', t); li.className = 'low'; }
      li.prepend(pic); li.append(info); return li;
    }
    function draw(to) {
      step = to; const over = to === 'over', rest = again ? waiting(scores()) : [], count = all.length + (to === 'write' && !again);
      $('#main').dataset.party = to; $('#party').hidden = false; $('#result').hidden = true; $('#partyNews').hidden = $('#partyGo').hidden = to === 'write';
      $('#partyNext').hidden = over || (to === 'done' && (again ? !rest.length : all.length >= MAX)); $('#partyNext').textContent = to === 'tie' ? '한 번 더 쓰기' : '다음 사람';
      $('#partyEnd').hidden = to !== 'done' || rest.length > 0 || all.length < 2; $('#partyEnd').textContent = again ? '결과 보기' : '모두 썼소! 결과\u00a0보기'; $('#partyAgain').hidden = !over;
      $('#partyList').replaceChildren(...Array.from({ length: count }, (_, i) => card(i))); talk();
    }
    function write(i) { now = i; open(ch, ''); draw('write'); }
    function done(to) {
      $('#main').dataset.step = 'done'; $('#mark').hidden = false; $('#call').hidden = $('#intro').hidden = $('#tools').hidden = true;
      $('#score').textContent = all[now].s.at(-1);
      draw(to); $('#party').focus({ preventScroll: true }); scrollTo({ top: 0 });
    }
    function end() {
      const low = last(scores()); if (low.length > 1) { again = true; return done('tie'); }
      done('over');
      const best = Math.max(...all.map(p => p.s[0])), p = all.find((p, i) => p.s[0] === best && i !== low[0]);   // 판에는 명필의 글씨를 건다
      paint(p.ink[0]); $('#score').textContent = best; $('.stage').insertAdjacentHTML('beforeend', '<span class="seal" aria-hidden="true">명필<br>장원</span>');
    }
    const party = {
      on: false, first: null,
      add(ink, score) { const p = all[now] ||= { s: [], ink: [] }; p.s.push(score); p.ink.push(ink); done('done'); }
    };
    $('#nextOne').addEventListener('click', () => { const f = party.first; party.on = true; again = false; ch = f.ch; all = [{ s: [f.score], ink: [f.ink] }]; write(1); });
    $('#partyNext').addEventListener('click', () => write(!again ? all.length : (step === 'tie' ? last(scores()) : waiting(scores()))[0]));
    $('#partyEnd').addEventListener('click', end);
    $('#partyAgain').addEventListener('click', () => { all = []; again = false; ch = letter(ch); write(0); });
    $('#partyQuit').addEventListener('click', () => { party.on = false; $('#party').hidden = true; delete $('#main').dataset.party; open(ch, '혼자 수련하는 판이오. 마음껏 써 보시오!'); });
    return party;
  };
})(this);
