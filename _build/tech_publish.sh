#!/bin/bash
# 기술 동향 글 올리기 한 줄: bash _build/tech_publish.sh "글 이름" (몽몽이 전용 작업 폴더 ~/.monglebee-tech/site 에서). 빌드→시험→커밋→푸시→배포, 하나라도 실패하면 멈춘다.
# 시험용: DRY_RUN=1 이면 올릴 파일 목록만 보여 주고 add·커밋·푸시·배포는 안 한다. 글과 만든 결과(tech·사이트맵)만 커밋에 넣는다.
set -euo pipefail
cd "$(dirname "$0")/.."
# 먼저 최신 main 을 받아 오고(스크립트가 바뀌었으면 새 판으로 다시 시작), 전용 작업 폴더 ~/.monglebee-tech/site 에서 돌린다
[ -n "${TP_FRESH:-}" ] || { git fetch -q origin && git rebase -q --autostash origin/main && TP_FRESH=1 exec bash "$0" "$@"; }
python3 _build/build.py >/dev/null && python3 _build/test_tech.py
[ "${DRY_RUN:-0}" = 1 ] && { echo "시험: 올릴 파일 목록만 보여 주고 커밋·푸시·배포는 안 함"; git status --short -- _src/tech tech sitemap.xml sitemap-core.xml robots.txt; exit 0; }
git add _src/tech tech sitemap.xml sitemap-core.xml robots.txt
git diff --cached --quiet && { echo "올릴 글이 없어요(바뀐 것 없음)"; exit 1; }
git commit -q -m "기술 동향 글 올림: ${1:?글 이름을 적어 주세요}"
git fetch -q origin && git rebase -q --autostash origin/main
post-guard push
# 토큰은 GIT_ASKPASS 로만 넘긴다(명령 줄·프로세스 목록에 안 남음)
GH_PUSH_TOKEN=$(gh auth token --user monglebee-works) && export GH_PUSH_TOKEN
GIT_ASKPASS=$(mktemp) && export GIT_ASKPASS GIT_TERMINAL_PROMPT=0 && trap 'rm -f "$GIT_ASKPASS"' EXIT
printf '#!/bin/sh\ncase "$1" in Username*) echo x-access-token ;; *) echo "$GH_PUSH_TOKEN" ;; esac\n' > "$GIT_ASKPASS"; chmod 700 "$GIT_ASKPASS"
git -c credential.helper= push -q origin HEAD:main
bash ~/.monglebee-deploy/deploy.sh
