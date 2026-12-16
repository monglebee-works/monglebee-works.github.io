#!/bin/bash
# 마을 캡처: vshot.sh <가로x세로> <파일> <주소 값> [배율]
cd /Users/mino/orca/workspaces/몽글비-홈페이지/ribboneel; export BOT_BROWSER_NAME=village-shot
curl -s -o /dev/null localhost:8791/ || (nohup python3 -m http.server 8791 --bind 127.0.0.1 >/dev/null 2>&1 &) ; sleep .4
W=${1%x*}; H=${1#*x}; bot-browser set viewport $W $H ${4:-1} >/dev/null
bot-browser errors --clear >/dev/null 2>&1; bot-browser open "http://localhost:8791/village/index.html?%EB%A9%88%EC%B6%A4=1$3" >/dev/null
bot-browser wait --fn 'window.__ready===true' >/dev/null 2>&1; sleep .6; bot-browser screenshot "$2" | tail -1; bot-browser errors 2>/dev/null | head -5
