# impeccable polish — 고칠 것 목록 (고치지 않음, 목록만) — 2026-12-13

- 도구: impeccable 4.13.1 `polish` (reference/polish.md 점검 순서: 동작·상태 → 흐름·체계 어긋남 → 모양 → 코드 정리)
- 질문 생략: 맡겨진 일(Questions skipped: delegated run). PRODUCT.md·DESIGN.md가 없어, 지금 코드(assets/site.css)와 간격 기준(간격-체계.md)을 기준으로 삼음.
- 본 화면: / · /play/ · /test/ · /play/coin/ · /test/mouth-weight/r/safe/ · /diskone/ · /hankan/ (1440·390) 캡처 14장 + bot-browser로 더 본 것
  - 동전 던진 뒤: `_docs/캡처/1213-도구/polish/coin-1440-던진뒤.png`, `coin-390-던진뒤.png`
  - 홈 전체 길이: `polish/home-1440-전체.png`, 목록 줄 포커스: `polish/home-1440-목록포커스.png`
- 참고: `고친뒤/home-1440.png`의 쇼츠 줄(유튜브·WordPress가 양 끝으로 흩어짐)은 지금은 이미 고쳐져 있음(왼쪽부터 붙음). 목록에 넣지 않음.
- 우선순위: **P1** 쓰는 길이 깨지거나 잘못 알려 줌 / **P2** 간격 체계·공통 틀에서 어긋남 / **P3** 작은 마감·코드 정리
- 간격 값은 간격-체계.md 값만 씀(4·8·16·24·32·48·64·96, 글자 14·16·20·28·40, 둥근 값 8·16).

---

## P1 — 먼저 고칠 것 (5개)

| # | 어디서 보이나 | 무엇이 문제인가 | 파일 · 선택자 | 지금 값 → 바꿀 값 |
|---|---|---|---|---|
| 1 | 동전 1440(넓은 화면 장난감 4쪽 공통) | 동전을 던지면 오른쪽 결과 칸이 길어지면서, 왼쪽 제목·입력 칸·동전·단추 묶음이 **약 260px 아래로 뚝 내려감**. 누른 단추가 손 밑에서 도망감. (`polish/coin-1440-던진뒤.png`) | `play/coin/index.html` 안 `<style>` · `body.toy-wide .col-a,body.toy-wide .col-b{…justify-content:center}` / `body.toy-wide .col-b{…justify-content:space-between}` (같은 줄이 장난감 쪽 4곳에 있음: `grep -l "justify-content:center}" play/*/index.html`) | `.col-a`·`.col-b` 의 `justify-content: center` / `space-between` → `flex-start` (두 기둥 다 위에 붙임) |
| 2 | /test/ 길 표시 | 지금 있는 쪽 「테스트」가 **링크로 밑줄**이 그어지고 `aria-current`가 없음. 놀이터(/play/)는 글자만, 테스트만 다름 | `_lang/ko.txt` 2592줄 `test/index.crumbs`, `_lang/en.txt` 같은 키 | `테스트=/test/` → `테스트` · `Tests=/test/` → `Tests` (그 뒤 빌드) |
| 3 | /play/ 첫 화면 | 그림은 「폰 안 만지고 버티기」인데 바로 옆 주 단추는 「쓸모없는 단추 누르러 가기」(→ /play/useless/). 그림을 보고 누르면 다른 장난감이 열림 | `_src/play/index.html` 37줄(그림 `screen-play-hold.jpg`) · 첫 화면 `.actions` 단추 | **팀장 결정**: (가) 단추를 `/play/hold/` 「폰 안 만지고 버텨 보기」로, 또는 (나) 그림을 쓸모없는 앱 화면으로. 말을 바꾸는 일이라 사장 확인 필요 |
| 4 | 홈 1440·390 | 구역 사이가 기준(96, 휴대폰 64)의 **두 배(192 / 128)인 빈칸이 2곳**: ① 세 칸 바로가기 → 작업실 그림, ② 작업실 사람들 → 소식. 앞 구역 아래 96 + 뒤 구역 위 96이 줄 없이 이어져서 | `assets/site.css` · `.band.on-night, .band.cream-2 { background: none; border-top: var(--line); }` (121줄) | 이 줄에 `.band.steps-top` 을 더함 → 모든 구역이 「96 · 얇은 줄 · 96」 한 모양 |
| 5 | /play/ 1440 대표 칸 | 「세상에서 가장 쓸모없는 앱」 그림이 **흐림**(390×293 그림을 약 580px로 키움, 레티나는 3배). 첫 화면 바로 아래 가장 큰 그림이라 눈에 띔 | `_src/play/index.html` 46줄 `.toy-big` 안 `img/play-useless.jpg` · `site.css .toy-big .toy-shot` | 그림 `play-useless.jpg`(390) → 큰 화면 캡처 `img/screen-play-useless.jpg`(1560 폭, 새로 찍어야 함. 홈·테스트의 `screen-*.jpg`와 같은 방식) |

## P2 — 체계에서 어긋난 것 (11개)

| # | 어디서 | 문제 | 파일 · 선택자 | 지금 → 바꿀 값 |
|---|---|---|---|---|
| 6 | 동전 등 장난감 29쪽, 1440 | 본문 왼쪽 끝이 x=240, 로고·길 표시는 x=200. 40px 안으로 들어가 있음 | `play/toy-wide.css` 4줄 `body.toy-wide .shell` | `padding-inline: 40px` → `0` (폭 1040은 틀 안쪽 폭과 같아 그대로) |
| 7 | 테스트 결과(금고형) 390 | 본문 가장자리 24px, 머리줄·길 표시는 16px | `test/test.css` `.test-page .shell` | `padding-inline: 24px` → `var(--gutter)` (휴대폰 16) |
| 8 | /test/ · /play/ 목록 위 | 구역 줄(회색) → 빈칸 64 → 목록 줄(검정). 목록 제목은 숨김이라 **줄 두 개가 빈칸을 끼고 겹쳐 보임** (`고친뒤/test-1440.png` 531·596줄) | `site.css` `.toy-shelf` (419줄) | `border-top: var(--line)` → `0` (목록 위 검은 선 하나만) |
| 9 | 홈 | 「놀이터 전체 보기」가 **세 번**: 첫 화면 보조 단추, 「지금 해 볼 만한 것」 머리, 색인 줄 「오늘의 놀이터」 | `_src/index.html` 첫 화면 `.hero .actions` 둘째 단추 | **팀장 결정**: 첫 화면 보조 단추를 빼서 주 단추 하나만(첫 화면 단추 2 → 1). 나머지 둘은 둠 |
| 10 | 홈 「작업실 사람들」 | 「친구들 모두 만나기」가 **꿀색 주 단추**. 꿀색은 첫 화면과 문의에만 쓰기로 한 규칙(site.css 734줄 주석)에 어긋남 | `_src/index.html`(빌드 뒤 `index.html` 203줄) `<a class="btn" href="/friends/">` | `class="btn"` → `class="btn line"` |
| 11 | 홈 세 칸 바로가기 | 「앱」 줄 설명이 x=515, 다른 두 줄은 x=507. 오른쪽 단추 폭(글 길이)에 따라 가운데 칸이 8px씩 밀림 | `site.css` `.door` (399줄) | `grid-template-columns: minmax(0,3fr) minmax(0,6fr) auto` → `minmax(0,3fr) minmax(0,6fr) 10rem` + `.door .btn { justify-self: end; }` |
| 12 | 동전 결과 뒤 공유 묶음 | 카카오 단추: 둥근 값 0, 글자 17px·굵기 800. 작은 단추 3개·「다시 하기」: 테두리 2px, 둥근 값 0, 글자 15px·700. 사이트 단추(둥근 8, 16/14px, 600, 테두리 1px)와 다름 | `mg-kakao.js` 45줄 `.mg-kakao-btn`, 64줄 `.mg-mini>button.mg-m` (그리고 `.mgs-btn`) | 카카오: `border-radius:0` → `var(--radius,8px)`, `font:800 17px/1.3` → `600 16px/1.3`, `margin:0 0 10px` → `0 0 8px`, `padding:12px 10px` → `0 16px` / 작은 단추: `border:2px solid` → `1px solid var(--ink)`, `border-radius:0` → `8px`, `font:700 15px` → `600 14px`, `padding:8px 6px` → `8px`, `margin:0 0 6px` → `0 0 8px`. 카카오 노랑 #FEE500은 카카오 규정이라 그대로 |
| 13 | 동전 결과 카드 | 카드 테두리 2px(사이트 줄은 모두 1px) | `site.css` 522줄 `.toy-page .card, .toy-page .response` | `border: 2px solid var(--night-3)` → `border: var(--line)` |
| 14 | 동전 「동전 던지기」 | 꿀색 주 단추에 **검은 1px 테두리**. 사이트 주 단추(.btn)는 테두리 없음 | `site.css` 541줄 `.toy-page .wrap button, .toy-page :is(.share,.press,.toss)` | 아래에 한 줄 더: `.toy-page .toss { border-color: transparent; }` |
| 15 | 휴대폰 머리줄(모든 쪽 390) | 나란한 두 단추 모양이 다름: 「한국어」 회색 테두리·고운돋움 400, 「메뉴」 검은 테두리·프리텐다드 600 | `site.css` 575줄 `.menu-toggle` | `border: 1px solid var(--ink)` → `border: var(--line)` (+ `.menu-toggle:hover { border-color: var(--ink); }`) |
| 16 | 테스트 쪽 입력 칸 | 둥근 값 4px(체계 밖), 테두리 2px | `test/test.css` `.test-page .in, … textarea.in` | `border-radius: 4px` → `var(--radius)`, `border: 2px solid var(--night-2)` → `border: var(--line)` |

## P3 — 작은 마감·정리 (9개)

| # | 어디서 | 문제 | 파일 · 선택자 | 지금 → 바꿀 값 |
|---|---|---|---|---|
| 17 | 홈 1440 | 젤리비(대표 그림 위)가 위쪽 광고 띠에 8px 겹침 | `site.css` 694줄 `.hero-bee` | `top: -40px` → `-24px` |
| 18 | /play/ · /test/ 1440·390 | 젤리비 머리가 길 표시 밑줄에 딱 붙음(잘려 보임) | `site.css` 417줄 `.play-hero .buddy` | `top: -32px` → `-24px` |
| 19 | 디스크원·한칸 1440 | 곁 캐릭터가 틀 오른쪽 끝(1240)보다 20px 밖(1260)으로 나감 | `site.css` 293줄 `.app-shot .buddy` | `right: -20px` → `0` |
| 20 | 한칸 1440 | 크림색 앱 그림이 회백 바탕에 테두리 없이 놓여 가장자리가 흐림(디스크원은 어두워서 괜찮음) | `site.css` 292줄 `.app-shot > img:first-child` | `border: var(--line);` 추가 (둥근 값은 8 그대로) |
| 21 | 테스트 결과 390 | 앞글이 14px(동전 쪽 앞글은 16px) | `test/test.css` `.test-page .intro` | `font-size: 14px` → `var(--text-md)` |
| 22 | 홈 색인 줄 작은 링크 | 「오늘의 놀이터」 아래 장난감 링크 높이 36px(손가락 기준 44 미만) | `site.css` 409줄 `.pg-mini a` | `min-height: 36px` → `44px` |
| 23 | 테스트·결과 쪽 코드 | 옛 색 그림자(`box-shadow: 4px 4px 0 …`)가 test.css 7곳, toy-result.css 1곳에 남아 있음. site.css의 `box-shadow: none !important`로 덮여 안 보일 뿐 죽은 코드 | `test/test.css` `.fun` `.btn-main` `.result` `.cardprev` `.btn-share` `.opt[aria-pressed]` `.resultpic` · `play/toy-result.css` `.resultpic` | 해당 `box-shadow` 선언 지우기 |
| 24 | 테스트·결과 쪽 코드 | 글자·간격이 토큰 없이 숫자로 박혀 있음(14px·16px·20px·28px·24px 등). 값은 대부분 체계 안이라 보이는 문제는 없음 | `test/test.css`, `play/toy-result.css` 전체 | 14px → `var(--text-sm)`, 16px → `var(--text-md)`, 20px → `var(--text-lg)`, 28px → `var(--text-h2)`, 간격 8/16/24/32 → `var(--s2)/(--s4)/(--s5)/(--s6)` (한 번에 바꿔 치기) |
| 25 | 동전(장난감 쪽 공통) | 본문 오른쪽 위 「English」 단추 + 머리줄 「한국어」 고르기, **언어 바꾸는 곳이 두 개**. 하나는 쪽 안 글만, 하나는 /en/ 쪽으로 이동 | `play/coin/index.html` 161줄 `button.lang` (장난감 쪽 공통) | **팀장 결정**: /en/ 쪽이 있는 장난감은 `.toy-page .top .lang { display: none; }`. 기능을 빼는 일이라 확인 필요 |

---

## 손대지 않은 것(이유)
- 동전 그림 안 22·26px 글자: 그림 안 글자라 체계 예외(간격-체계.md 2장).
- 카카오 노랑(#FEE500): 카카오 단추 규정 색.
- 문의 줄 「WordPress」 혼자 둘째 줄: 한글/영어 줄을 일부러 나눈 설계(site.css 349줄 주석).

## 확인하지 못한 것
- 영어판(/en/) 쪽, 태블릿 폭(768·1024), 화면 읽기 프로그램 낭독.
- 홈 전체 캡처에서 앱 진열장 그림 3개가 빈 회색 칸으로 찍힘: 그림이 `loading="lazy"`라 한 번에 찍는 캡처에서 안 불린 것으로 보임(스크롤하면 뜨는지 따로 확인 안 함).
- 항목 1의 나머지 장난감 3쪽은 같은 줄이 있다는 것만 확인, 던진 뒤 화면은 동전만 봄.
