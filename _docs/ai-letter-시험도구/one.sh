#!/bin/bash
# one.sh <ai> <후보_편지>  → out/<ai>/<후보_편지>.txt
W=$(cd "$(dirname "$0")" && pwd); ai=$1; id=$2; mkdir -p $W/out/$ai
[ -s $W/out/$ai/$id.txt ] && exit 0
grep -q "content safety" $W/out/$ai/$id.err 2>/dev/null && exit 0
case $ai in
 claude) claude -p --model sonnet --tools "" < $W/q/$id.txt > $W/out/$ai/$id.txt 2>&1 ;;
 codex) mkdir -p $W/cx; CODEX_HOME=$W/cxhome codex exec --skip-git-repo-check -s read-only -C $W/cx - < $W/q/$id.txt 2>/dev/null > $W/out/$ai/$id.txt ;;
 agy) AGY_TIMEOUT=4m ~/.claude/skills/antigravity/agy-run.sh flash-low $W "$(cat $W/q/$id.txt)" < /dev/null > $W/out/$ai/$id.txt 2>$W/out/$ai/$id.err ;;
esac
