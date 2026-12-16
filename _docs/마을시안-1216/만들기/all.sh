#!/bin/bash
# 캡처 한 벌: 안마다 낮·밤 × 컴퓨터(1440×900)·휴대폰(390×844, 3배 화면), 한눈에, 이름표 가림
BOT_BROWSER_NAME=village-shot bot-browser close >/dev/null 2>&1 # 옛 CSS가 남지 않게 새 세션
cd "$(dirname "$0")"; C="$(cd ..; pwd)/캡처"; OV='&%EB%B3%B4%EA%B8%B0=%ED%95%9C%EB%88%88%EC%97%90'; NL='&%EC%9D%B4%EB%A6%84%ED%91%9C=0'
for k in ${1:-a b c}; do for t in 낮 밤; do ./shot.sh $k $t 1440x900 "$C/$k-$t-컴퓨터.png"; ./shot.sh $k $t 390x844 "$C/$k-$t-휴대폰.png" "" 3; done
./shot.sh $k 낮 1840x1480 "$C/$k-한눈에-이름표가림.png" "$OV$NL"; ./shot.sh $k 낮 1840x1480 "$C/$k-한눈에.png" "$OV"; done 2>&1 | grep -vE 'restore|✓'
for k in ${1:-a b c}; do export BOT_BROWSER_NAME=village-shot; bot-browser set viewport 1400 1200 >/dev/null; bot-browser open "http://localhost:8791/_docs/%EB%A7%88%EC%9D%84%EC%8B%9C%EC%95%88-1216/%EA%B7%9C%EC%B9%99.html?%EC%95%88=$k" >/dev/null; sleep 1; bot-browser screenshot --full "$C/$k-규칙.png" >/dev/null; done
python3 compare.py
BOT_BROWSER_NAME=village-shot bot-browser close >/dev/null; ls "$C"
