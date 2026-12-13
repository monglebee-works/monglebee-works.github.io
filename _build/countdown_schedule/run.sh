#!/bin/bash
# 12/31 서울 카운트다운 길잡이 자료 갱신 예약(launchd 가 10분마다 부른다: 아래 시간표에 맞을 때만 일한다).
#  - 지금 ~ 12/30: 08~23시와 밤 12시(자정) 시간대마다 한 번(그 시에 처음 불렸을 때. 맥이 자다 깨도 그 시에 한 번)
#  - 12/31 18:00 ~ 1/1 01:00: 10분마다
#  - 1/1 01:00 이후: 예약을 스스로 내리고 끝
# 한 번 할 일: 별도 클론에서 fetch → origin/main 위에 data.json 만 바꿔 커밋 → 푸시(monglebee-works 토큰).
# 키는 키체인에서만 읽고 어디에도 찍지 않는다. 키가 data.json 에 섞였으면 푸시하지 않는다.
# 시험: DRY_RUN=1(푸시·알림 안 함, 커밋까지만) FORCE=1(시간표 무시) NOW=YYYYmmddHHMM(시각 흉내)
#       FETCH_CMD=<명령>(가져오기 대신) KEY_SERVICE=<키체인 이름>(확인에 쓸 키)
set -u
export TZ=Asia/Seoul PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
LABEL=works.monglebee.countdown-refresh
HOME_DIR="$HOME/.monglebee-countdown"
CLONE="$HOME_DIR/site"
REPO=https://github.com/monglebee-works/monglebee-works.github.io.git
FILE=play/countdown/data.json
KEY_SERVICE="${KEY_SERVICE:-seoul-opendata-key}"
ORCA=/Applications/Orca.app/Contents/Resources/bin/orca
mkdir -p "$HOME_DIR"
log() { echo "$(date '+%m-%d %H:%M') $*"; }

# 시간표
now=${NOW:-$(date +%Y%m%d%H%M)}; hh=${now:8:2}; hour_tag=${now:0:10}
if [ "$now" -ge 202701010100 ]; then
  log "1/1 01시가 지나 예약을 내립니다"
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null
  rm -f "$HOME/Library/LaunchAgents/$LABEL.plist"
  exit 0
fi
if [ "${FORCE:-0}" != 1 ]; then
  if [ "$now" -ge 202612311800 ]; then :   # 12/31 저녁~1/1 01시: 10분마다
  elif [ "$now" -ge 202612310100 ]; then exit 0   # 12/31 01~18시는 쉰다(12/30 자정 정각대까지가 매시 구간)
  else
    case "$hh" in 01|02|03|04|05|06|07) exit 0 ;; esac   # 08~23시와 00시(전날 밤 12시) 정각대만
    [ "$(cat "$HOME_DIR/last_hour" 2>/dev/null)" = "$hour_tag" ] && exit 0   # 이 시에 이미 했음
  fi
fi

fail() {
  n=$(( $(cat "$HOME_DIR/fails" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$HOME_DIR/fails"
  log "실패(${n}번째 연속): ${1}"
  if [ "$n" -eq 2 ] && [ "${DRY_RUN:-0}" != 1 ]; then
    "$ORCA" orchestration send --to "bot:콕콕이(앱개발본부장)" --type question \
      --subject "카운트다운 자료 갱신 두 번 연속 실패" \
      --body "카운트다운 길잡이 자료 갱신이 두 번 연속 실패했어요(마지막 이유: $1). 기록: $HOME_DIR/run.log" >/dev/null 2>&1 \
      || log "알림 보내기도 실패"
  fi
  exit 1
}

# 저장소 준비: 늘 origin/main 그대로에서 시작
[ -d "$CLONE/.git" ] || git clone -q "$REPO" "$CLONE" || fail "클론 실패"
cd "$CLONE" || fail "클론 폴더 없음"
git fetch -q origin main && git reset -q --hard origin/main && git clean -qfd || fail "fetch 실패"

# 가져오기(키는 스크립트가 키체인에서 읽는다)
eval "${FETCH_CMD:-python3 _build/countdown_fetch.py}" >> "$HOME_DIR/fetch.log" 2>&1 || fail "가져오기 실패"

# 확인: 바뀐 파일은 data.json 하나뿐, 키 글자가 없을 것
changed=$(git status --porcelain -uall | awk '{print $2}')
[ -z "$changed" ] && { log "바뀐 것 없음"; echo 0 > "$HOME_DIR/fails"; echo "$hour_tag" > "$HOME_DIR/last_hour"; exit 0; }
[ "$changed" = "$FILE" ] || fail "data.json 말고 다른 파일이 바뀜: $(echo $changed | tr '\n' ' ')"
key_ok=$(security find-generic-password -s "$KEY_SERVICE" -w 2>/dev/null | { read -r k; [ -n "$k" ] && ! grep -qF -- "$k" "$FILE" && echo ok; })
[ "$key_ok" = ok ] || fail "키 없음 확인 실패(키가 섞였거나 키를 못 읽음), 푸시 안 함"

git add -- "$FILE" && git -c user.name="몽글비 갱신 예약" -c user.email="monglebee-works@users.noreply.github.com" \
  commit -q -m "카운트다운 길잡이 자료 갱신 $(date '+%m/%d %H:%M')" -- "$FILE" || fail "커밋 실패"
if [ "${DRY_RUN:-0}" = 1 ]; then log "시험(DRY_RUN): 커밋까지 했고 푸시는 안 함"; git reset -q --hard origin/main; exit 0; fi

# 푸시: monglebee-works 토큰을 GIT_ASKPASS 로만 넘긴다(명령 줄·로그에 안 남음)
GH_PUSH_TOKEN=$(gh auth token --user monglebee-works 2>/dev/null) || fail "토큰 못 읽음"
export GH_PUSH_TOKEN GIT_ASKPASS="$HOME_DIR/askpass.sh" GIT_TERMINAL_PROMPT=0
printf '#!/bin/sh\ncase "$1" in Username*) echo x-access-token ;; *) echo "$GH_PUSH_TOKEN" ;; esac\n' > "$GIT_ASKPASS"; chmod 700 "$GIT_ASKPASS"
push() { git -c credential.helper= push -q origin HEAD:main 2>/dev/null; }
if ! push; then   # 다른 커밋과 부딪힘: 다시 얹고 한 번 더
  git fetch -q origin main && git rebase -q origin/main && push || { git rebase --abort 2>/dev/null; fail "푸시 실패(다시 얹어도 안 됨)"; }
fi
echo 0 > "$HOME_DIR/fails"; echo "$hour_tag" > "$HOME_DIR/last_hour"
log "푸시함 $(git rev-parse --short HEAD)"
