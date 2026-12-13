# 탐지기 증거 (Assessment B) — 2026-12-13

탐지기 impeccable 4.13.1, 서버 http://localhost:8731/

## 실행 메모
- 처음 주소 검사 6개는 모두 실패: "Chrome/Chromium 없음" (파일 크기 0). 그래서 Playwright가 받아 둔 Chrome for Testing(chromium-1259)을 IMPECCABLE_BROWSER로 지정해 6개를 다시 돌렸고, 아래는 그 결과입니다.
- 소스 검사는 처음부터 정상 (종료코드 2 = 지적 있음).

## 주소 검사 (화면 x 폭)
| 화면 | 폭 | 지적 수 | 규칙 |
|---|---|---|---|
| 홈 / | 1440 | 0 | - |
| 홈 / | 390 | 0 | - |
| /play/coin/ | 1440 | 1 | nested-cards 1 |
| /play/coin/ | 390 | 0 | - |
| /test/mouth-weight/r/safe/ | 1440 | 0 | - |
| /test/mouth-weight/r/safe/ | 390 | 0 | - |

- nested-cards: 선택자 section.card ("카드 안의 카드"). 동전 놀이 화면 1440에서만 잡히고 390에서는 안 잡힘. 오탐 여부는 판단 보류: 실제 카드 중첩인지 마크업 확인 필요(탐지기는 줄 번호 0으로만 알려 줌).

## 소스 검사 (index.html, play/coin/index.html, test/.../safe/index.html) — 12건
| 파일 | 규칙 | 수 | 위치(줄) |
|---|---|---|---|
| index.html | cramped-padding | 7 | 115 ul.doors(위쪽 경계선에 붙음), 116 div.ticker, 138 ol.promises, 147 section.band, 198 section.band, 218 ul.posts, 232 section.band |
| index.html | repeating-stripes-gradient | 1 | 줄 정보 없음 |
| play/coin/index.html | low-contrast | 2 | 167 div#coin (글자 #18182a / 바탕 #79532c, 2.6:1, 기준 3:1과 4.5:1 각각) |
| play/coin/index.html | repeating-stripes-gradient | 1 | 줄 정보 없음 |
| test/mouth-weight/r/safe/index.html | repeating-stripes-gradient | 1 | 줄 정보 없음 |

규칙별 합계: cramped-padding 7, repeating-stripes-gradient 3, low-contrast 2.

## 오탐으로 보이는 것과 이유
- low-contrast (div#coin 167줄, 2건): 동전 그림 안 글자/무늬. 동전은 그림이라 본문 글자 대비 기준(4.5:1)이 그대로 맞지 않고, 같은 줄이 두 기준으로 중복 집계됨(실질 1건). 다만 동전 위에 읽어야 하는 글자가 실제로 있다면 진짜 문제이므로 확인 필요. 주소 검사(렌더 후)에서는 low-contrast가 안 나온 점이 오탐 쪽 증거.
- repeating-stripes-gradient (3건): 줄 번호 0, 소스 줄무늬는 픽셀 그림/도트 질감 장식으로 추정. 의도된 장식이면 오탐. 단 어느 CSS인지 탐지기가 위치를 안 알려 줌(확인 안 함).
- cramped-padding (7건, 홈): 대부분 목록/띠 컨테이너(doors, ticker, promises, band, posts)로, 자식이 경계선·배경에 "붙어 있음"을 소스 정적 분석으로 추정한 것. 주소 검사(렌더 후 실제 간격)에서는 홈 두 폭 모두 0건이므로 소스 쪽은 오탐 가능성이 높음(안쪽 여백을 자식이 아니라 다른 방식으로 주는 구조일 수 있음). 검증은 안 함.
- nested-cards (play 1440): 위 참고, 판단 보류.

## 못 한 것
- 오탐 판정은 탐지 출력만 보고 한 추정이며 CSS 소스·화면을 직접 열어 확인하지 않음.
