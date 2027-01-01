// 몽글비 그림 내보내기 공통(/mg-image.js): 테스트(test-core.js)·놀이터(toy-share.js·각 장난감)가 같이 쓴다. 고칠 곳은 여기 한 곳.
// 쓰는 법: const r = await mgImage.send(blob, 'monglebee-이름.png', { share: true }) → 'shared' | 'closed' | 'saved' | 'opened'
//   share:true  (친구에게 공유) 기기 공유창에 그림 파일만 보낸다(글·주소를 같이 보내면 카카오톡이 그림 대신 글/파일로 받는 일이 있다).
//   share:false (카드 이미지 저장) 공유창 없이 저장만.
// 공유창이 없거나 실패했거나 카카오톡 안 브라우저·아이폰이면 → 그림을 새 화면에 띄우고 「길게 눌러 사진에 저장」 안내('opened').
// 컴퓨터는 파일 내려받기('saved'). 파일 이름은 영문만 쓴다.
(() => {
  const ua = navigator.userAgent;
  const kakao = /KAKAOTALK/i.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const inApp = kakao || /; wv\)|FBAN|FBAV|Instagram|NAVER\(inapp|DaumApps|Zalo/i.test(ua);   // 안 브라우저(웹뷰)는 내려받기·공유창이 믿을 수 없다
  const T = {
    ko: { tip: '그림을 길게 눌러 「이미지 저장」(사진에 저장)을 고르세요. 저장한 뒤 카톡에서 사진으로 올리면 돼요.', ext: '다른 브라우저로 열기', close: '닫기' },
    en: { tip: 'Press and hold the picture, then choose “Save image” (to Photos). After that, post it as a photo.', ext: 'Open in another browser', close: 'Close' },
    vi: { tip: 'Nhấn giữ ảnh rồi chọn “Lưu vào Ảnh” hoặc “Tải hình ảnh xuống”.', ext: 'Mở bằng trình duyệt khác', close: 'Đóng' }
  };

  function show(blob, name) {
    const t = T[document.documentElement.lang] || T.ko;
    const old = document.getElementById('mgImgView'); if (old) old.remove();
    const box = document.createElement('div');
    box.id = 'mgImgView'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(10,12,24,.96);color:#fff;display:flex;flex-direction:column;align-items:center;gap:12px;padding:16px;overflow:auto;font:700 16px/1.5 system-ui,sans-serif;text-align:center';
    const p = document.createElement('p'); p.textContent = t.tip; p.style.cssText = 'margin:0;max-width:420px';
    const img = document.createElement('img'); img.alt = name; img.style.cssText = 'max-width:100%;max-height:70vh;width:auto;height:auto;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto';
    const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'min-height:48px;padding:10px 22px;font:800 16px system-ui,sans-serif;background:#2b3050;color:#fff;border:2px solid #9aa0c0;border-radius:0'; b.onclick = fn; return b; };
    const close = () => { box.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    box.append(p, img);
    // 카카오톡 안 브라우저만: 비공식 주소(kakaotalk://web/openExternal)로 기본 브라우저에서 다시 열 수 있다(안 될 수도 있음)
    if (kakao) box.append(btn(t.ext, () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); }));
    box.append(btn(t.close, close));
    document.addEventListener('keydown', esc); document.body.append(box);
    const r = new FileReader(); r.onload = () => { img.src = r.result; }; r.readAsDataURL(blob);   // data 주소: 안 브라우저에서 길게 눌러 저장할 때 blob 주소보다 안전
    box.querySelector('button').focus();
  }

  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function send(blob, name, o = {}) {
    const share = o.share !== false;
    if (share && !inApp && navigator.share) {
      const file = new File([blob], name, { type: blob.type || 'image/png' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'closed'; if (e && e.name === 'InvalidStateError') return 'opened'; }   // InvalidStateError: 공유창이 이미 떠 있는데 한 번 더 누름
      }
    }
    if (ios || inApp || (android && share)) { show(blob, name); return 'opened'; }
    download(blob, name); return 'saved';
  }
  // 카드 그리기: 바로 한 번 그리고, 그릴 글자(text)가 든 글꼴 조각이 올 때마다 다시 그린다(구글 글꼴은 글자 묶음별 조각이라 미리 받아야 캔버스가 다른 글꼴로 대신 그리지 않는다).
  // 돌려주는 약속은 길어야 3초(5초를 넘기면 공유창이 막힌다). 그 뒤에 온 글꼴로도 다시 그리되, 같은 캔버스에 새 카드를 그렸으면 앞 카드는 그리지 않는다.
  const now = new WeakMap();
  function fonts(canvas, text, paint, use = [['head', '800 64px']]) {
    const css = n => getComputedStyle(document.documentElement).getPropertyValue('--font-' + n).trim(), chars = [...new Set(text)].join(''), me = {};
    const draw = () => { if (now.get(canvas) === me) paint(); };
    now.set(canvas, me); draw();
    const late = document.readyState === 'complete' ? [] : [...document.querySelectorAll('link[media="print"]')].map(l => new Promise(ok => { for (const x of [l, window]) x.addEventListener('load', ok); }));   // 아직 안 온 글꼴 css
    const got = use.map(([n, size]) => `${size} ${css(n)}`).flatMap(f => [null, ...late].map(l => Promise.resolve(l).then(() => document.fonts.load(f, chars)).then(draw, draw)));
    return Promise.race([Promise.all(got), new Promise(ok => setTimeout(ok, 3000))]);
  }
  window.mgImage = { send, fonts, kakao, inApp };
})();
