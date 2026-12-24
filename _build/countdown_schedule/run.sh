#!/bin/bash
# 12/31 서울 카운트다운 길잡이 자료 갱신 예약(launchd 가 10분마다 부른다: 아래 시간표에 맞을 때만 일한다).
#  - 지금 ~ 12/30: 08~23시와 밤 12시(자정) 시간대마다 한 번(그 시에 처음 불렸을 때. 맥이 자다 깨도 그 시에 한 번). 12/31 낮은 08·10·12·14·16시
#  - 12/31 17:30 ~ 1/1 01:00: 매시 00·10·30·40분(평균 15분). 실패하면 1분 뒤 한 번 더(사이가 20분인 곳도 30분 기준 안쪽)
#  - 서울시 요청은 하루 800건까지(한 번에 19건으로 센다. 넘으면 쉰다). 일반 인증키 하루 한도는 공식 안내에 없다
#  - 1/1 01:00 이후: 예약을 스스로 내리고 끝
#  - 12/31 17:20 ~ 1/1 01:10: caffeinate 로 맥 잠자기를 막는다(시간이 되면 스스로 꺼짐)
# 한 번 할 일: 별도 클론에서 fetch → origin/main 위에 data.json 만 바꿔 커밋 → 푸시(monglebee-works 토큰).
# 키는 키체인에서만 읽고 어디에도 찍지 않는다. 키가 data.json 에 섞였으면 푸시하지 않는다.
# 시험: DRY_RUN=1(푸시·알림 안 함, 커밋까지만) FORCE=1(시간표 무시) NOW=YYYYmmddHHMM(시각 흉내)
#       FETCH_CMD=<명령>(가져오기 대신) KEY_SERVICE=<키체인 이름>(확인에 쓸 키) BRANCH=<가지>(올릴 가지, 기본 main)
# 두 번 연속 실패를 알릴 곳은 $HOME_DIR/alert_to 파일에 적는다.
set -u
export TZ=Asia/Seoul PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
# 커밋 작성자·커밋한 사람 둘 다(다시 얹을 때도) 가림 주소로 남긴다.
export GIT_AUTHOR_NAME="몽글비 갱신 예약" GIT_COMMITTER_NAME="몽글비 갱신 예약"
export GIT_AUTHOR_EMAIL="362785350+monglebee-works@users.noreply.github.com" GIT_COMMITTER_EMAIL="362785350+monglebee-works@users.noreply.github.com"
LABEL=works.monglebee.countdown-refresh
HOME_DIR="$HOME/.monglebee-countdown"
CLONE="$HOME_DIR/site"
REPO=https://github.com/monglebee-works/monglebee-works.github.io.git
FILE=play/countdown/data.json
BRANCH="${BRANCH:-main}"
KEY_SERVICE="${KEY_SERVICE:-seoul-opendata-key}"
ORCA=/Applications/Orca.app/Contents/Resources/bin/orca
mkdir -p "$HOME_DIR"
log() { echo "$(date '+%m-%d %H:%M') $*"; }

# 시간표
now=${NOW:-$(date +%Y%m%d%H%M)}; hh=${now:8:2}; hour_tag=${now:0:10}
# 잠자기 막기: 12/31 17:50 ~ 1/1 01:10. 이미 돌고 있으면 그대로 둔다(-t 로 01:10 에 스스로 끝남)
if [ "$now" -ge 202612311720 ] && [ "$now" -lt 202701010110 ]; then
  if ! { [ -f "$HOME_DIR/caffeinate.pid" ] && kill -0 "$(cat "$HOME_DIR/caffeinate.pid")" 2>/dev/null; }; then
    secs=$(( $(date -j -f %Y%m%d%H%M 202701010110 +%s) - $(date -j -f %Y%m%d%H%M "$now" +%s) ))
    if [ "${DRY_RUN:-0}" = 1 ]; then log "시험: 잠자기 막기 ${secs}초 켤 자리"
    else nohup caffeinate -dims -t "$secs" >/dev/null 2>&1 & echo $! > "$HOME_DIR/caffeinate.pid"; log "잠자기 막기 켬(${secs}초)"; fi
  fi
fi
if [ "$now" -ge 202701010100 ]; then
  log "1/1 01시가 지나 예약을 내립니다"
  [ "${DRY_RUN:-0}" = 1 ] && { log "시험: 예약 내리기 자리"; exit 0; }
  rm -f "$HOME/Library/LaunchAgents/$LABEL.plist"
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null   # 이 줄에서 이 스크립트도 끝날 수 있어 맨 뒤에 둔다
  exit 0
fi
if [ "${FORCE:-0}" != 1 ]; then
  if [ "$now" -ge 202612311730 ]; then   # 12/31 17:30~1/1 01시: 매시 00·10·30·40분
    case "${now:10:1}" in 2|5) exit 0 ;; esac
  else
    case "$hh" in 01|02|03|04|05|06|07) exit 0 ;; esac   # 08~23시와 00시(전날 밤 12시) 정각대만
    [ "${now:0:8}" = 20261231 ] && case "$hh" in 09|11|13|15|17) exit 0 ;; esac   # 12/31 낮은 두 시간에 한 번(하루 800건 안쪽)
    [ "$(cat "$HOME_DIR/last_hour" 2>/dev/null)" = "$hour_tag" ] && exit 0   # 이 시에 이미 했음
  fi
fi

fail() {
  n=$(( $(cat "$HOME_DIR/fails" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$HOME_DIR/fails"
  log "실패(${n}번째 연속): ${1}"
  if [ "${RETRY:-0}" = 0 ] && [ "$now" -ge 202612311730 ] && [ "$now" -lt 202701010100 ]; then   # 12/31 저녁: 1분 뒤 같은 차례로 한 번 더
    sleep "${RETRY_WAIT:-60}"; NOW=$now RETRY=1 exec /bin/bash "$0"
  fi
  if [ "$n" -eq 2 ] && [ "${DRY_RUN:-0}" != 1 ]; then
    "$ORCA" orchestration send --to "$(cat "$HOME_DIR/alert_to")" --type question \
      --subject "카운트다운 자료 갱신 두 번 연속 실패" \
      --body "카운트다운 길잡이 자료 갱신이 두 번 연속 실패했어요(마지막 이유: $1). 기록: $HOME_DIR/run.log" >/dev/null 2>&1 \
      || log "알림 보내기도 실패"
  fi
  exit 1
}

# 저장소 준비: 늘 origin/main 그대로에서 시작
[ -d "$CLONE/.git" ] || git clone -q "$REPO" "$CLONE" || fail "클론 실패"
cd "$CLONE" || fail "클론 폴더 없음"
git fetch -q origin "$BRANCH" && git reset -q --hard "origin/$BRANCH" && git clean -qfd || fail "fetch 실패($BRANCH)"

# 가져오기(키는 스크립트가 키체인에서 읽는다)
# 서울시 요청 하루 800건까지: countdown_fetch.py 가 한 번에 19건(장소 6 + 옆 장소 13)을 부른다. 다시 시도도 센다
calls="$HOME_DIR/calls_${now:0:8}"; c=$(cat "$calls" 2>/dev/null || echo 0)
[ $((c + 19)) -gt 800 ] && { log "오늘 서울시 요청 ${c}건: 800건을 넘지 않게 쉼"; exit 0; }
echo $((c + 19)) > "$calls"
eval "${FETCH_CMD:-python3 _build/countdown_fetch.py}" >> "$HOME_DIR/fetch.log" 2>&1 || fail "가져오기 실패"

# 확인: 바뀐 파일은 data.json 하나뿐, 키 글자가 없을 것
changed=$(git status --porcelain -uall | awk '{print $2}')
[ -z "$changed" ] && { log "바뀐 것 없음"; echo 0 > "$HOME_DIR/fails"; echo "$hour_tag" > "$HOME_DIR/last_hour"; exit 0; }
[ "$changed" = "$FILE" ] || fail "data.json 말고 다른 파일이 바뀜: $(echo $changed | tr '\n' ' ')"
key_ok=$(security find-generic-password -s "$KEY_SERVICE" -w 2>/dev/null | { read -r k; [ -n "$k" ] && ! grep -qF -- "$k" "$FILE" && echo ok; })
[ "$key_ok" = ok ] || fail "키 없음 확인 실패(키가 섞였거나 키를 못 읽음), 푸시 안 함"
log "키 없음 확인 통과, 바뀐 파일: $FILE"

git add -- "$FILE" && git commit -q -m "카운트다운 길잡이 자료 갱신 $(date '+%m/%d %H:%M')" -- "$FILE" || fail "커밋 실패"
if [ "${DRY_RUN:-0}" = 1 ]; then log "시험(DRY_RUN): 커밋까지 했고 푸시는 안 함"; git reset -q --hard "origin/$BRANCH"; exit 0; fi

# 푸시: monglebee-works 토큰을 GIT_ASKPASS 로만 넘긴다(명령 줄·로그에 안 남음)
GH_PUSH_TOKEN=$(gh auth token --user monglebee-works 2>/dev/null) || fail "토큰 못 읽음"
export GH_PUSH_TOKEN GIT_ASKPASS="$HOME_DIR/askpass.sh" GIT_TERMINAL_PROMPT=0
printf '#!/bin/sh\ncase "$1" in Username*) echo x-access-token ;; *) echo "$GH_PUSH_TOKEN" ;; esac\n' > "$GIT_ASKPASS"; chmod 700 "$GIT_ASKPASS"
push() { git -c credential.helper= push -q origin "HEAD:$BRANCH" 2>/dev/null; }
if ! push; then   # 다른 커밋과 부딪힘: 다시 얹고 한 번 더
  git fetch -q origin "$BRANCH" && git rebase -q "origin/$BRANCH" && push || { git rebase --abort 2>/dev/null; fail "푸시 실패(다시 얹어도 안 됨)"; }
fi
echo 0 > "$HOME_DIR/fails"; echo "$hour_tag" > "$HOME_DIR/last_hour"
log "푸시함 $BRANCH $(git rev-parse HEAD)"
