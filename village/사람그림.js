// 마을과 방 안의 사람 그림을 부르고 그리는 한곳. 캐릭터를 바꿀 때는 「시트」의 파일 이름과 「보폭」·「앉은자리」·「키」만 고친다.
// 두 모습이 함께 산다: 이름 있는 임원은 블록 인형, 작업자와 동네 주민은 둥근 한 덩이, 손님은 올 때마다 번갈아(주소 값 모습=1·2 로 고정), 서류 꿀벌은 한 모습.
// 시트 모양: 한 칸 72×76, 발 자리 (36,66). 줄은 오른앞·왼앞·오른뒤·왼뒤·앉음(오른앞)·앉음(왼앞), 칸은 서기 1 + 걷기 6, 앉은 줄은 일하기 2·쉬기 1·일어서기 2. 꿀벌은 네 줄에 날갯짓 4.
'use strict';
window.사람그림 = (() => {
  const 시트 = { 손님: ['사람-손님1', '사람-손님2'], 작업자: ['사람-작업자1', '사람-작업자2', '사람-작업자3'], 꿀벌: '사람-꿀벌', vp: '사람-vp', plan: '사람-plan', dev: '사람-dev', promo: '사람-promo', admin: '사람-admin', tools: '사람-tools' };
  const 보폭 = 16, 앉은자리 = [0, 0], 키 = 54; // 걷기 한 바퀴에 나아가는 화면 점, 의자에 앉힐 때 옮기는 값, 발끝에서 머리끝까지(가장 큰 사람)
  const W = 72, H = 76, X = 36, Y = 66, 장 = {}, 그늘 = {};
  const 파일 = (이름, i = 0) => (Array.isArray(시트[이름]) ? 시트[이름][i % 시트[이름].length] : 시트[이름]);
  const 부르기 = (그림) => Promise.all([...new Set(Object.values(시트).flat())].map(async (f) => {
    if (장[f]) return; const m = await 그림(`img/${f}.png`), c = cnv(m.width, m.height), g = c.getContext('2d');
    g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(58,118,128)'; g.fillRect(0, 0, c.width, c.height); 그늘[f] = c; 장[f] = m;
  }));
  function 그리기(g, 이름, i, 줄, 칸, x, y) { g.drawImage(장[파일(이름, i)], 칸 * W, 줄 * H, W, H, x - X, y - Y, W, H); }
  function 그림자(g, 이름, i, 줄, 칸) { g.save(); g.globalAlpha = 0.32; g.transform(1, 0, 0.5, 0.2, 0, -2); g.drawImage(그늘[파일(이름, i)], 칸 * W, 줄 * H, W, H, -X, -Y, W, H); g.restore(); } // 집·나무 그림자와 같은 기울기·색
  const 줄번 = (w) => (w.뒤 ? 2 : 0) + (w.왼 ? 1 : 0);
  const 걷칸 = (온, 빠르기) => 1 + Math.floor(온 / (Math.max(보폭, 빠르기 / 3.4) / 6)) % 6; // 빨리 걸으면 보폭을 늘림: 1초에 세 바퀴 남짓을 넘으면 발이 떨려 보임
  const 일칸 = (t) => (t % 3400 < 2300 ? Math.floor(t / 190) % 2 : 2); // 앉아서 일하다 잠깐 쉼
  const 손님모습 = (() => {
    const q = Number(new URLSearchParams(location.search).get('모습')); if (q === 1 || q === 2) return q - 1;
    try { const n = localStorage.getItem('마을손님') === '0' ? 1 : 0; localStorage.setItem('마을손님', n); return n; } catch { return Math.random() < 0.5 ? 0 : 1; }
  })();
  return { 부르기, 그리기, 그림자, 줄번, 걷칸, 일칸, 손님모습, 키, 앉은자리 };
})();
