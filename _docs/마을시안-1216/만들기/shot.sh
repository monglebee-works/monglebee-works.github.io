#!/bin/bash
# 캡처: shot.sh <안> <때> <가로x세로> <파일> [덧붙일 주소 값]
cd "$(dirname "$0")/../../.."; export BOT_BROWSER_NAME=village-shot
curl -s -o /dev/null localhost:8791/ || (nohup python3 -m http.server 8791 --bind 127.0.0.1 >/dev/null 2>&1 &) ; sleep .3
W=${3%x*}; H=${3#*x}; bot-browser set viewport $W $H ${6:-1} >/dev/null
bot-browser errors --clear >/dev/null 2>&1; bot-browser open "http://localhost:8791/_docs/%EB%A7%88%EC%9D%84%EC%8B%9C%EC%95%88-1216/%EC%8B%9C%EC%95%88.html?%EC%95%88=$1&%EB%95%8C=$2&%EB%A9%88%EC%B6%A4=1$5" >/dev/null
bot-browser wait --fn 'window.__ready===true' >/dev/null 2>&1; sleep .5; mkdir -p "$(dirname "$4")"; bot-browser screenshot "$4" | tail -1; bot-browser errors 2>/dev/null | head -5
