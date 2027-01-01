// 나눠 드리는 글씨체 목록. 고칠 곳은 여기 한 곳: 한 줄에 글씨체 하나, name(화면에 보일 이름)과 file(ttf 파일 주소).
// zip 은 내려받기 단추가 줄 묶음 파일(글꼴과 읽어주세요.txt 둘만), web 은 화면에 보이는 용도의 가벼운 woff2, chars 는 있는 글자 표.
// 글꼴 파일을 넣거나 바꿀 때 넷을 한 번에 만든다: python3 _build/handwriting_web.py <받은 ttf>
// sample 은 글꼴 파일이 오기 전까지 보일 보기 글(_build/handwriting_sample.py 가 만듦). 파일이 오면 저절로 안 쓴다.
// 파일을 그 자리에 넣으면 맨 위 큰 글씨, 쳐 보는 칸, 배경 화면, 내려받기가 켜진다. 두 줄부터 고르는 칸이 나온다. 공개한 것만 적는다.
window.HK_FONTS = [
  { name: '한칸손글씨체', file: '/hankan/font/hankan-handwriting.ttf', zip: '/hankan/font/hankan-handwriting.zip', web: '/hankan/font/hankan-handwriting.woff2', chars: '/hankan/font/hankan-handwriting-chars.ttf', sample: '/hankan/font/sample/' },
];
// 「둘 중 뭐가 더 예뻐?」에서 고른 글씨체를 세는 서버 주소. 비어 있으면 아무 데도 보내지 않는다.
window.HK_COUNT = '';
