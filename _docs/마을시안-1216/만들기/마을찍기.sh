#!/bin/bash
# 실제 마을(village/) 캡처 한 벌: 컴퓨터(1440×900, 2배)·휴대폰(390×844, 3배) × 낮·밤, 한눈에, 집 하나 들어간 화면 → 캡처/마을-*.png
BOT_BROWSER_NAME=village-shot bot-browser close >/dev/null 2>&1
cd "$(dirname "$0")"; C="$(cd ..; pwd)/캡처"; S=./마을찍기1.sh; N='&%EB%95%8C=%EB%B0%A4'; OV='&%EB%B3%B4%EA%B8%B0=%ED%95%9C%EB%88%88%EC%97%90'; R='&%EB%B0%A9=dev'
for d in "컴퓨터 1440x900 2" "휴대폰 390x844 3"; do set -- $d
  $S $2 "$C/마을-낮-$1.png" "" $3; $S $2 "$C/마을-밤-$1.png" "$N" $3; $S $2 "$C/마을-한눈에-$1.png" "$OV" $3; $S $2 "$C/마을-방-$1.png" "$R" $3; $S $2 "$C/마을-한눈에-밤-$1.png" "$OV$N" $3
done 2>&1 | grep -vE 'restore|✓'
~/village-tools-1216/v/bin/python -I 마을나란히.py
BOT_BROWSER_NAME=village-shot bot-browser close >/dev/null; ls "$C" | grep 마을
