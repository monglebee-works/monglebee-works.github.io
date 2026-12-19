#!/bin/bash
# 기술 동향 글 올리기 한 줄: bash _build/tech_publish.sh "글 이름" (저장소 main 작업 폴더에서). 빌드→시험→커밋→푸시→배포, 하나라도 실패하면 멈춘다.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 _build/build.py >/dev/null && python3 _build/test_tech.py
git add -A && git commit -q -m "기술 동향 글 올림: ${1:?글 이름을 적어 주세요}"
git fetch -q origin && git rebase -q origin/main
post-guard push
T=$(gh auth token --user monglebee-works)
git -c credential.helper= -c "http.extraheader=Authorization: Basic $(printf 'x-access-token:%s' "$T" | base64)" push -q origin HEAD:main
bash ~/.monglebee-deploy/deploy.sh
