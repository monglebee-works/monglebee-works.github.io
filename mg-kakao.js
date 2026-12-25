// 몽글비 카카오톡 공유 단추 공통(/mg-kakao.js): 테스트(test-core.js)·놀이터(toy-share.js)가 같이 쓴다. 키·SDK 버전은 아래 CONF 한 곳.
// 쓰는 법: const kb = mgKakao.button(); 공유 줄 맨 앞에 넣고, 누르면 mgKakao.share({ blob, name, title, description, url, tryUrl, cta?, size?: [너비, 높이] })
//   → true 면 카톡 공유창(친구·대화방 고르기)이 열린 것, false 면(카톡 없음·SDK 못 불러옴·실패) 아무 안내 없이 호출한 쪽이 기존 기기 공유로 넘어간다.
// 카드 그림: Kakao.Share.uploadImage 로 올린 주소, 안 되면 결과 쪽 og 그림(주소가 /r/ 로 끝나면 그 결과 og.png, 아니면 이 쪽의 og:image).
// SDK 공식 안내: https://developers.kakao.com/docs/latest/ko/javascript/getting-started (버전·integrity 는 같은 문서의 다운로드 쪽, 2.8.5)
// JavaScript 키는 웹에 넣는 공개용 키(앱 「몽글비제작소」, 카카오 개발자 화면에 등록한 도메인에서만 열린다). 다른 키는 여기 넣지 않는다.
(() => {
  const CONF = { key: '5a8fe609109a962d8766061748c7b6d8', ver: '2.8.5', integrity: 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj' };
  const L = () => (document.documentElement.lang === 'en' ? 'en' : 'ko');
  const TXT = { ko: { btn: '카카오톡 공유', cta: '나도 해보기', ch: '채널 소식 받기', chLine: '새 장난감·테스트가 나오면 카톡으로 알려 드려요. ', chLink: '채널 친구 추가' },
    en: { btn: 'Share on KakaoTalk', cta: 'Try it too', ch: 'Get channel news', chLine: 'Get a KakaoTalk note when new toys and tests come out. ', chLink: 'Add our channel' } };
  const CHANNEL = 'https://pf.kakao.com/_fnmxmX';   // 카카오톡 채널(새 창으로 직접 연다)
  const chPage = () => `https://monglebee.com${L() === 'en' ? '/en' : ''}/kakao-channel/`;   // 카드 단추는 등록한 도메인만 열려서 우리 쪽을 거쳐 채널로 넘긴다
  let loading = null;
  const load = () => loading || (loading = new Promise(done => {
    if (window.Kakao) return done(window.Kakao);
    const s = document.createElement('script');
    s.src = `https://t1.kakaocdn.net/kakao_js_sdk/${CONF.ver}/kakao.min.js`; s.integrity = CONF.integrity; s.crossOrigin = 'anonymous';
    s.onload = () => { try { if (!Kakao.isInitialized()) Kakao.init(CONF.key); } catch {} done(window.Kakao || null); };   // init 은 불러오자마자 한 번만
    s.onerror = () => done(null); document.head.append(s);
    setTimeout(() => done(null), 8000);
  }).then(K => { if (!K) loading = null; return K; }));   // 못 불러왔으면 다음 누름에 다시 시도
  async function sdk() {
    const K = await load(); if (!K) return null;
    try { if (!K.isInitialized()) K.init(CONF.key); return K.Share ? K : null; } catch { return null; }
  }
  const ogOf = url => (/\/r\/[^/]+\/$/.test(url) ? url + 'og.png' : (document.querySelector('meta[property="og:image"]') || {}).content || '');

  async function share(o) {
    try {
      const K = await sdk(); if (!K) return false;
      let img = ogOf(o.url), size;
      if (o.blob) try {   // 그림이 없으면(AI 랩 도구 공유) 올리지 않고 쪽 og 그림을 쓴다
        const dt = new DataTransfer(); dt.items.add(new File([o.blob], o.name, { type: 'image/png' }));
        const r = await Promise.race([K.Share.uploadImage({ file: dt.files }), new Promise((_, no) => setTimeout(no, 10000))]); img = r.infos.original.url; size = o.size;
      } catch {}
      if (!img) return false;
      const t = TXT[L()], link = u => ({ mobileWebUrl: u, webUrl: u });
      K.Share.sendDefault({ objectType: 'feed', content: { title: o.title, description: o.description || undefined, imageUrl: img, ...(size && { imageWidth: size[0], imageHeight: size[1] }), link: link(o.url) }, buttons: [{ title: o.cta || t.cta, link: link(o.tryUrl) }, { title: t.ch, link: link(chPage()) }] });
      return true;
    } catch { return false; }
  }

  function button() {
    if (!document.getElementById('mgKakaoCss')) document.head.insertAdjacentHTML('beforeend', `<style id="mgKakaoCss">.mg-kakao-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0 0 10px;min-height:52px;padding:12px 10px;background:#FEE500;color:#191919;border:0;border-radius:0;box-shadow:0 4px 0 #191919;font:800 17px/1.3 var(--font-body,system-ui,sans-serif);cursor:pointer;touch-action:manipulation}.mg-kakao-btn:focus-visible{outline:3px solid var(--sky,#6cf);outline-offset:3px}.mg-kakao-btn svg{flex:none}</style>`);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mg-kakao-btn';
    b.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path fill="#191919" d="M10 2C5 2 1 5.1 1 8.9c0 2.4 1.6 4.6 4 5.8l-1 3.6c-.1.3.2.5.5.3l4.2-2.8c.4 0 .9.1 1.3.1 5 0 9-3.1 9-6.9S15 2 10 2z"/></svg><span></span>';
    const set = () => { b.lastChild.textContent = TXT[L()].btn; };
    set(); new MutationObserver(set).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    setTimeout(load, 1000);   // 누르기 전에 SDK 를 미리 받아 둔다
    return b;
  }
  // 노란 단추 바로 아래 한 줄 안내(채널 친구 추가). track 은 눌렀을 때 mgTrack('kakao_channel_click', track) 에 넘길 값({test|toy: 이름}).
  function channel(track) {
    if (!document.getElementById('mgChCss')) document.head.insertAdjacentHTML('beforeend', `<style id="mgChCss">.mg-ch{margin:0 0 10px;font:14px/1.5 var(--font-body,system-ui,sans-serif);color:var(--paper,#fff);text-align:left}.mg-ch span{display:block;text-wrap:balance}.mg-ch a{display:inline-block;padding:10px 0;color:inherit;font-weight:700;text-decoration:underline;touch-action:manipulation}</style>`);
    const p = document.createElement('p'); p.className = 'mg-ch'; p.innerHTML = '<span></span><a href="' + CHANNEL + '" target="_blank" rel="noopener"></a>';
    const set = () => { const t = TXT[L()]; p.firstChild.textContent = t.chLine; p.lastChild.textContent = t.chLink; };
    set(); new MutationObserver(set).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    p.lastChild.addEventListener('click', () => { window.mgTrack && mgTrack('kakao_channel_click', track); });
    return p;
  }
  // 노란 단추 아래 작은 글씨 줄 하나(다른 곳에 공유 · 링크 복사 · 이미지 저장). 글씨 15px, 누르는 칸 높이 44px 이상.
  function mini(btns) {
    if (!document.getElementById('mgMiniCss')) document.head.insertAdjacentHTML('beforeend', `<style id="mgMiniCss">.mg-mini{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}.mg-mini>button.mg-m{flex:1 1 0;width:auto;margin:0;min-height:44px;padding:8px 6px;background:transparent;color:var(--paper,#fff);border:2px solid var(--tin,#9aa0c0);border-radius:0;box-shadow:none;font:700 15px/1.3 var(--font-body,system-ui,sans-serif);cursor:pointer;touch-action:manipulation}.mg-mini>button.mg-m:focus-visible{outline:3px solid var(--sky,#6cf);outline-offset:3px}</style>`);
    const d = document.createElement('div'); d.className = 'mg-mini';
    btns.forEach(b => { b.classList.add('mg-m'); d.append(b); });
    return d;
  }
  window.mgKakao = { button, share, mini, channel };
})();
