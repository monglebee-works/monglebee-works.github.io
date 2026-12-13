# unslop 점검 — 2026-12-13

- 본 화면: / , /play/ , /test/ , /play/coin/ , /test/mouth-weight/r/safe/ , /diskone/ , /hankan/ (1440·390)
- 본 것: `_docs/캡처/1213-도구/고친뒤/*.png` 14장 + 뒤 브라우저(mg-uns)로 홈·동전 쪽을 다시 찍어 봄(캡처가 site.css·coin 마지막 수정보다 1~2분 앞이라서), 글꼴·굵기·크기·자간 실측
- 이번에는 **파일을 고치지 않았다.** 아래는 팀장이 모아서 고칠 목록이다.
- 정해진 방향은 그대로 둔다: 중립 회백 바탕 + 꿀색 하나, 제목 Pretendard 600~700(unslop 권장 400~500보다 사장·부사장 결정이 우선), 도트 글꼴은 로고·꼬리표만, 젤리비 캐릭터.

## 1. 찾은 표시(signs) — 30개

### 색·바탕
1. 홈 첫 화면 꿀색 칠이 네 곳: 문의, 광고 띠 「유튜브 보기」, 주 단추 「편지 봉인해 보기」, 「새로 나옴」. 광고 단추가 주 단추와 시선을 다툰다 — `assets/friend-banner.css` `.fb-btn`
2. 동전 쪽 꿀색 단추 두 개가 나란히: 「동전 던지기」 + 꺼진 「기록 카드 저장·공유」(연한 꿀색) — `play/coin/index.html` `.share`
3. 화면에는 안 보이지만 남아 있는 어긋난 색 그림자 코드 9곳: `test/test.css` 12·28·34·46·64행(4px 4px 0 분홍·하늘·꿀), `play/toy-result.css` 8행, `play/coin/index.html` `.card`(5px 5px 0 꿀)·`.toss`(0 4px 0 갈색). 지금은 site.css 527행 `box-shadow: none !important` 가 덮고 있을 뿐
4. 동전 쪽 밤색 둥근 빛 바탕 코드 — `play/coin/index.html` `body{background:radial-gradient(...)}`(덮여서 안 보이는 죽은 코드)

### 글자
5. 광고 띠 문구가 도트 글꼴 700(가짜 굵기)·20px — `friend-banner.css` `.fb-line`. 띠 단추도 도트 15px — `.fb-btn`
6. 장난감 쪽 언어 단추 「English」가 도트 글꼴 — `assets/site.css` 514행 `.toy-page .lang`(꼬리표가 아니라 단추)
7. 동전 쪽 머리글 「결정은 동전에게 맡겨요」 자간 0.15em(실측 2.1px) — `play/coin/index.html` `.eyebrow`
8. 동전 쪽 작은 글자 자간: `.coin-content small` 0.1em, `.card-kicker` 0.05em
9. 단계(14·16·20·28·40) 밖 글자 크기: 동전 `.result strong` 실측 22px, `.coin-content` 28px 800, 「?」 26px / 광고 띠 `.fb-name`·`.fb-btn` 15px, 휴대폰 `.fb-line` 12.6px·`.fb-ad` 11px·10px
10. 작은 글자에 음수 자간: 꼬리말 제목 14px −0.14px(`.site-foot h2` 가 site.css 52행 `h1, h2, h3 { letter-spacing: -0.01em }` 을 받음), 제목 안 `.tag` −0.2px, 휴대폰 광고 문구 −0.02em
11. 같은 20px 칸 제목인데 굵기가 둘: h2 는 700, h3 는 600(디스크원 「맥용 디스크원 내려받기」 700 옆에 「실제 속도」 600) — site.css 52·54행
12. site.css 1행 머리 주석이 옛 내용(「type: Galmuri11(제목·표시) + Gowun Dodum」) — 지금 결정과 어긋남

### 아이콘
13. 쇼츠 줄: 「유튜브」는 색 아이콘+글, 「WordPress」는 글만 — 같은 줄 짝이 다른 모양 — `index.html` `.pg-shorts .yt` / `.yt.wp`

### 간격
14. 광고 띠 값이 8 격자 밖: `.fb-a` gap 12, padding 6 12 6 16, radius 12 / `.fb-ad` padding 0 6, radius 6 / 휴대폰 gap 4, padding 4 8 — `friend-banner.css`
15. 동전 쪽 1440: 길 표시 아래 빈 띠(약 64px) 뒤에 「English」만 오른쪽에 떠 있고, 오른쪽 칸 맨 위 「동전을 던져 결정을 맡겨 보세요」 한 줄이 기록 카드와 떨어져 떠 있음 — `play/coin/index.html` `.top`, `.col-b .result`
16. 캐릭터 자리 값이 8 격자 밖: `.app-shot .buddy` right −20 bottom −28, `.play-hero .buddy` left −20 top −32 — site.css 293·417행
17. 놀이터 쪽: 첫 구역 아래 선 → 「오늘의 대표 장난감」 판 사이가 캡처상 약 64px(넓은 화면 구역 사이 기준 96) — 실측 확인 필요

### 문구
18. 놀이터 앞글 말투 섞임: 「모았어요. 무료로, 쓸데없이 꼼꼼하게 만들었습니다.」 — `play/index.html` 77행
19. 홈 첫 화면에 놀이터로 가는 길이 셋: 「놀이터 전체 보기」 두 번(첫 화면 보조 단추 + 목록 머리 단추) + 쇼츠 줄 링크 — `index.html`
20. 놀이터 첫 화면: 단추 「쓸모없는 단추 누르러 가기」(/play/useless/)인데 옆 그림은 「폰 안 만지고 버티기」 — 그림과 단추가 다른 장난감 — `play/index.html` 78·83행
21. 테스트 쪽 단추 「첫 테스트 해 보기」가 어느 테스트인지 안 말함(실제로는 /test/gungham/) — `test/index.html` 78행

### 배치
22. 디스크원 첫 화면: 단추 아래 안내 한 줄 + 밑줄 링크 다섯 개가 쌓임(단추 밑에 이것저것 쌓기) — `diskone/index.html` 첫 구역
23. 놀이터 쪽: 큰 실제 화면 그림이 두 번 연달아(첫 화면 + 오늘의 대표). 두 번째는 판 안 빈 곳이 커서 「순간」 둘이 겨룸 — `play/index.html`
24. 테스트 쪽 첫 화면 그림이 노란 테두리 상자 「재미로만 봐 주세요」 중간에서 잘림 — `test/index.html` 대표 그림(자르는 위치)
25. 홈 광고 띠가 머리줄 바로 아래에서 화면에서 가장 굵은 글씨라 첫 시선을 가져감 — `friend-banner.css`(시안 a 확정이라 제안만)

### 세부
26. 휴대폰 광고 띠 글자 10~12.6px — 11px 아래 금지 기준에 걸림 — `friend-banner.css` 760·380 미디어 쿼리
27. 「광고」 표시 모양이 둘: 띠 `.fb-ad` radius 6 / 꼬리말 `.foot-ad` radius 8(주석은 「같은 모양」이라고 함)
28. 동전 쪽 기록 카드 테두리 2px(`body.toy-page .card` border 2px) — 다른 칸은 모두 1px

### 움직임
29. 한칸 쪽 바비 홀로그램이 무한 깜빡임(살아 있는 상태가 아님) — `img/px/bobby.svg` `.sil.holo{animation:holo 2.4s ... infinite}`
30. 이음 곡선이 여럿: site.css `--ease`, 동전 던지기 `cubic-bezier(.17,.67,.22,1.04)`(튐), 광고 띠 `ease-out`, `toy-boing` 1.14배 늘어남 — 장난감 반응·동전 던지기는 제품 성격이라 유지 권장, 나머지만 `--ease` 로

없던 것(잘 된 것): 보라·파랑 그라데이션, 글자 그라데이션, 빛 번짐, 이모지 아이콘, 대문자 넓은 자간 이름표, 느낌표, 과장 문구(혁신·마법 등), 출처 없는 숫자 자랑, 반짝이 꼬리표, 둥둥 떠다니는 장식, transition-all 없음. 「가입도 광고도 없고」(테스트 쪽)는 테스트 쪽에 광고가 없어 사실과 맞음.

## 2. 판단: **가벼움**

틀(회백 바탕·꿀색 하나·Pretendard 제목·픽셀 아이콘 한 세트·실제 화면 그림)은 이미 정해져 있고 잘 지켜진다. 남은 것은 (가) 광고 띠 한 파일이 규칙 밖에 있는 것, (나) 동전 쪽 안쪽 옛 값, (다) 첫 화면 단추·그림 짝 몇 군데다. 그래서 **다듬기 모드**: 찾은 것만 고치고 색·글꼴·배치·그림은 그대로 둔다. 큰 생각(아래 「제안」)은 바꾸지 말고 보고만.

## 3. 방향 다섯 줄

- **제품**: 사람 하나와 꿀벌 AI 젤리비들이 만든 맥·아이패드 앱과, 쇼츠 보고 온 사람이 바로 눌러 보는 웹 장난감·테스트 가게
- **성격**: 엉뚱하고, 꼼꼼하고, 조금 장난스러운
- **세계**: 밤의 문방구 진열창 — 바깥 틀은 조용한 회백, 창 안에 픽셀 장난감
- **순간**: 쪽마다 실제 화면 그림 하나(홈 비밀편지, 디스크원 측정 화면, 한칸 연습 장면), 동전 쪽은 금빛 동전, 결과 쪽은 공유 카드 그림
- **서명**: 그 대표 그림 모서리에 앉은 픽셀 젤리비 한 마리(쪽마다 한 번만)

## 4. 아홉 단계별 남은 고칠 것

### 1) 간격
- `assets/friend-banner.css` `.fb-a`: gap 12→8, padding `6px 12px 6px 16px`→`8px 16px`, border-radius 12→8. `.fb-ad`: padding `0 6px`→`0 8px`, radius 6→8. 760 이하 `.fb-a`: gap 4→8, padding `4px 8px`→`8px`
- `play/coin/index.html` 1024 이상: `.top`(English)을 왼쪽 칸 머리글 줄 오른쪽 끝으로 올려 길 표시 아래 빈 띠 없애기, `.col-b .result` 를 기록 카드 바로 아래(카드와 8 간격)로 옮기거나 1024 이상에서 숨김. `.card` padding `24px 16px 16px`→`24px`
- `assets/site.css` 293행 `.app-shot .buddy` right −20→−24, bottom −28→−24 / 417행 `.play-hero .buddy` left −20→−24, top −32 그대로
- `play/index.html` 첫 구역 아래 선 → 「오늘의 대표 장난감」 사이를 96(휴대폰 64)으로 맞는지 재고, 다르면 그 구역 `padding-top: var(--s9)`

### 2) 색
- `friend-banner.css` `.fb-btn`: 꿀색 칠 → `background: var(--fb-surface); border: 1px solid var(--fb-ink)`(선 단추). 홈 첫 화면 꿀색 칠은 문의·주 단추·새로 나옴 셋만 남게(시안 a 확정이라 팀장 판단)
- `play/coin/index.html` `.share`: 꺼진 동안은 `background: var(--surface); border: 1px solid var(--hair); color: var(--ink-soft)`, 결과가 나와 켜지면 선 단추(`border-color: var(--ink)`) — 꿀색은 「동전 던지기」 하나
- 죽은 색 그림자 지우기: `test/test.css` 12·28·34·46·64행, `play/toy-result.css` 8행, `play/coin/index.html` `.card`·`.toss`·`.toss:active` 의 box-shadow 줄 삭제(그 뒤 site.css 527행 `!important` 는 남겨도 되고 빼도 됨)
- `play/coin/index.html` `body{background:radial-gradient(...)}` 삭제

### 3) 아이콘
- `index.html` 쇼츠 줄: 「WordPress」에도 같은 크기(28px) 아이콘을 넣거나, 「유튜브」 아이콘도 빼서 둘 다 글 단추로 맞추기(빼는 쪽이 짧음: `.pg-shorts .yt img` 지움)

### 4) 문구
- `play/index.html` 77행: 「무료로, 쓸데없이 꼼꼼하게 만들었습니다.」→「무료로, 쓸데없이 꼼꼼하게 만들었어요.」(영어판 en/play 는 그대로)
- `play/index.html` 78행 단추: 옆 그림과 짝 맞추기 — 단추를 「폰 안 만지고 버티기 해 보기」(링크 그 장난감)로 바꾸거나, 그림을 쓸모없는 단추 화면으로 바꾸기(하나만)
- `test/index.html` 78행: 「첫 테스트 해 보기」→「문방구 궁합 해 보기」
- `index.html`: 첫 화면 보조 단추 「놀이터 전체 보기」와 목록 머리 단추가 같은 곳 → 목록 머리 단추 하나만 남기고 첫 화면 보조 단추는 빼거나 다른 곳(예: 「테스트 전체 보기」)으로

### 5) 글자
- `friend-banner.css` `.fb-line`: `font: 700 20px/1.3 var(--font-pixel)` → `font: 700 20px/1.3 var(--font-head)`(Pretendard). `.fb-btn` 글꼴 → `600 14px var(--font-head)`, `.fb-name` 15→14px
- `assets/site.css` 514행 `.toy-page .lang` font-family → `var(--font-body)`(단추는 도트 아님). 707행 목록에서 `.toy-page .lang, body.toy-page .lang` 빼기
- `play/coin/index.html`: `.eyebrow` letter-spacing .15em→0, `.coin-content small` .1em→0, `.card-kicker` .05em→0, `.result strong` 20px 그대로 두되 실측 22px 나오는 원인(덮는 규칙) 찾아 20으로. `.coin-content` 800→700(동전 그림 안 글자는 크기 예외라 28 유지)
- `assets/site.css` 361행 `.site-foot h2` 에 `letter-spacing: 0` 추가, `.tag` 에 `letter-spacing: 0` 추가(115행)
- 칸 제목 굵기 하나로: 20px 크기로 쓰이는 h2(디스크원 「맥용 디스크원 내려받기」·「설치 방법」, 한칸 「솔직하게 알려 드려요」)에 `font-weight: 600` — 또는 h3 를 700으로(팀장이 한쪽 고름)
- `assets/site.css` 1행 주석의 type 부분을 「Pretendard 600~700(제목·단추) + Gowun Dodum(본문) + Galmuri11(로고·꼬리표만)」으로

### 6) 배치
- `diskone/index.html` 첫 구역: 밑줄 링크 다섯 개를 첫 화면 아래 구역(예: 「같이 보면 좋은 글」)으로 옮기고, 단추 아래엔 설치 파일 안내 한 줄만
- `play/coin/index.html` 1440: 위 「간격」의 English·안내 줄 정리로 오른쪽 칸 위 빈 곳 없애기(왼쪽 제목과 기록 카드 위 끝을 맞춤)
- `test/index.html` 대표 그림: 잘리는 위치를 노란 상자 위(설명 끝)에서 끊기게 `object-position` 또는 그림 다시 자르기

### 7) 세부
- `friend-banner.css` 휴대폰: `.fb-line` 최소 12px 이상이 되게(문구를 줄이거나 두 줄 허용), `.fb-ad` 11px·10px → 12px. 「광고」 표시 radius 8로 `.foot-ad` 와 같게
- `play/coin/index.html` `body.toy-page .card` border 2px→1px

### 8) 그림
- 고칠 것 없음. 실제 화면 그림·젤리비·동전·공유 카드가 제 몫을 한다. 젤리비는 쪽마다 한 마리만 있는지 유지

### 9) 움직임
- `img/px/bobby.svg`: 한칸 쪽에서는 멈춘 모습으로 — `hankan/index.html` 90행 그림을 멈춘 판으로 쓰거나 svg 안 `.sil.holo` 무한 깜빡임을 한 번(또는 hover 때만)으로. 적어도 `@media (prefers-reduced-motion: reduce)` 에서 멈춤
- `friend-banner.css` transition `ease-out` → `var(--ease, ease-out)`. 동전 던지기 곡선·`toy-boing`·`toy-shake` 는 장난감 반응이라 그대로

## 5. 제안(바꾸지 말고 보고만)
- 홈 첫 화면이 「회백 + 고딕 + 꿀색 단추」라서 이름만 바꾸면 다른 가게에도 맞을 위험이 있다. 이 가게만의 그림(밤의 문방구 `img/hero-night-stationery.png`)은 아래쪽에 있다. 첫 화면 대표 그림 옆 젤리비 말고도 이 세계가 첫 화면에 조금 보이게 할지 사장 판단거리
- 광고 띠는 시안 a 확정이라 크게 손대지 않았지만, 문구를 고딕으로 바꾸는 것(5번)만은 「도트는 로고·꼬리표만」 결정과 바로 부딪혀 꼭 고치기를 권함

---
unslop by Damir Sokolovsky (@heydamir), CC BY 4.0
