// AI 원클릭 세팅: 고른 항목의 세팅 부탁 글(에이전트에 통째로 붙여 넣는 글)을 그대로 보여 주고, 복사하거나 md 파일로 받는다.
// 모든 글은 같은 뼈대(1 묻기 → 2 설치·설정 → 3 백업과 확인 → 4 시험 → 5 되돌리기)로 make() 가 짓는다. 서버로 보내는 길은 없다.
// 명령과 주소는 각 항목 src 의 공식 안내에 있는 것만 쓴다. 항목을 더하려면 ITEMS 에 하나 더 넣으면 된다.
// 핵심 함수는 node 에서도 돈다(_build/test_lab_setting.js).
(() => {
  const GROUPS = { install: '도구 설치', job: '하려는 일별 세팅', basic: '기본기' };
  const AGENTS = '클로드 코드, 코덱스, 안티그래비티 같은 에이전트';

  const RULES = [
    '저는 처음 써 보는 사람이에요. 어려운 말은 쉬운 말로 풀고, 한 번에 한 단계씩만 알려 주세요.',
    '질문은 한 번에 하나만 하고, 제 답을 들은 뒤에 다음으로 넘어가 주세요.',
    '이 창에서 명령을 직접 돌릴 수 없으면, 제가 터미널에 붙여 넣을 명령을 한 줄씩 보여 주고 나온 글을 제가 붙여 넣으면 읽고 다음을 알려 주세요.',
    '비밀번호, API 키, 인증 코드는 묻지도 말고 이 대화에 적게 하지도 마세요. 로그인은 제가 열린 브라우저 창에서 직접 할게요.',
    '돈이 드는 일(유료 요금제 가입, 결제, 유료 기능 켜기)은 하지 말고, 얼마가 드는지와 공식 가격 안내 주소만 알려 준 뒤 제가 정하게 해 주세요.',
    '관리자 암호(sudo)가 필요한 명령은 직접 돌리지 말고, 명령을 보여 주고 제가 직접 할지 물어봐 주세요.',
    '모르는 것은 지어내지 말고, 아래 「참고한 공식 안내」 주소에서 확인한 것만 알려 주세요. 안내가 바뀌었으면 바뀐 쪽을 따르고 그렇다고 말해 주세요.'
  ];
  const ASK_HEAD = [
    '컴퓨터 종류: 맥, 윈도우, 리눅스 중 무엇인지(모르면 확인하는 방법을 알려 주세요)',
    '이 글을 붙여 넣은 곳: 클로드 코드, 코덱스, 안티그래비티, 클로드·챗GPT 대화창 중 어디인지'
  ];
  const ASK_TAIL = [
    '저장 위치: 작업 파일을 둘 폴더(모르면 「문서」 폴더 안에 새 폴더를 하나 만들자고 제안해 주세요)',
    '숙련도: 처음 / 조금 써 봄 / 자주 씀 중 어디인지(답에 맞춰 설명 길이를 바꿔 주세요)'
  ];
  const BACKUP = [
    '파일을 만들거나 바꾸거나 무엇을 설치하기 직전마다 「이렇게 바꿀게요, 괜찮아요?」라고 묻고, 무엇을 어디에 어떻게 바꾸는지와 돌릴 명령을 그대로 보여 주세요. 제가 「네」라고 하기 전에는 하지 마세요.',
    '이미 있는 파일을 바꾸기 전에는 같은 폴더에 「원래이름.backup-오늘날짜」로 복사해 두고 그 위치를 알려 주세요.',
    '컴퓨터 전체에 깔리는 설치(홈브루, npm -g 같은 것)는 무엇이 어디에 깔리는지 말하고 한 번 더 따로 물어봐 주세요.'
  ];
  const TEST_TAIL = '시험이 실패하면 왜 그런지 쉬운 말로 설명하고, 고칠 방법을 먼저 말한 뒤 제가 좋다고 하면 고쳐 주세요.';
  const UNDO_HEAD = '이번에 만들거나 바꾼 파일, 설치한 것, 백업 위치를 목록으로 정리해 주세요.';

  // 하려는 일별 세팅이 함께 쓰는 줄: 규칙 파일 고르기
  const RULE_FILE = '규칙 파일: 클로드 코드면 작업 폴더에 CLAUDE.md, 코덱스나 그 밖의 에이전트면 AGENTS.md를 만들어요. 내용은 제 답을 넣어 30줄 안팎으로 짧게 쓰고, 쓰기 전에 전체를 보여 주세요.';
  const SKILL = (name, what) => `클로드 코드를 쓰면 스킬 하나를 만들어요: 작업 폴더의 .claude/skills/${name}/SKILL.md. 맨 위에 ---로 감싼 name: ${name} 와 description: 한 줄(${what} 때 쓴다)을 두고, 아래에 순서를 적어요. 다른 에이전트면 같은 순서를 규칙 파일 맨 아래 「${what} 순서」 칸에 적어요.`;

  const ITEMS = [
    {
      id: 'claude-code', group: 'install', name: '클로드 코드 설치하기',
      where: '클로드 앱·웹(claude.ai)이나 챗GPT 같은 대화창. 이미 다른 에이전트를 쓰고 있으면 거기에 붙여 넣어도 돼요',
      goal: '제 컴퓨터에 클로드 코드를 깔고, 로그인하고, 작업 폴더에서 처음 켜 보는 데까지 함께 가 주세요.',
      ask: ['하려는 일: 클로드 코드로 무엇을 하고 싶은지(글쓰기, 앱 만들기, 문서 정리 등)', '요금제: 클로드 유료 구독(Pro, Max 등)이나 Claude Console 계정이 있는지(있다/없다/모름만 물어 주세요)'],
      plan: [
        '터미널 여는 법부터 알려 주세요. 맥은 ⌘+스페이스를 누르고 「터미널」, 윈도우는 시작 단추를 누르고 「PowerShell」을 찾아 열어요.',
        '이미 깔려 있는지 확인: claude --version (번호가 나오면 설치는 건너뛰어요)',
        '클로드 코드는 클로드 유료 구독(Pro, Max, Team, Enterprise)이나 Claude Console 계정이 있어야 써요. 없다고 하면 https://claude.com/pricing 만 알려 주고, 가입과 결제는 제가 정하게 해 주세요.',
        '제 컴퓨터에 맞는 설치 명령 하나만 골라 보여 주세요(공식 안내 그대로):',
        '  맥·리눅스: curl -fsSL https://claude.ai/install.sh | bash',
        '  윈도우 PowerShell: irm https://claude.ai/install.ps1 | iex',
        '  윈도우 명령 프롬프트(CMD): curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd',
        '  홈브루를 이미 쓰는 맥: brew install --cask claude-code (이 방법은 저절로 업데이트되지 않아요)',
        '설치 명령 앞에 sudo를 붙이지 않게 해 주세요. 윈도우는 관리자로 열지 않아도 돼요.',
        '윈도우라면 Git for Windows(https://git-scm.com/downloads/win)는 있으면 좋지만 꼭 깔지 않아도 된다고 알려 주세요.',
        '설치가 끝나면 터미널 창을 새로 열게 하고, 작업 폴더로 옮겨 가는 법(cd 폴더경로)을 알려 주세요.',
        '작업 폴더에서 claude 를 켜면 브라우저가 열려 로그인해요. 로그인은 제가 직접 해요.'
      ],
      check: [
        '새 터미널에서 claude --version 을 쳐서 번호가 나오는지 봐요.',
        'claude doctor 를 쳐서 설치 상태에 경고가 없는지 함께 읽어 주세요.',
        '작업 폴더에서 claude 를 켜고 「이 폴더에 어떤 파일이 있는지 알려 줘」라고 보내 답이 오는지 봐요.',
        '「claude: command not found」가 나오면 https://code.claude.com/docs/en/troubleshoot-install 의 경로(PATH) 고치기를 따라가 주세요.'
      ],
      undo: [
        '맥·리눅스(설치 명령으로 깐 경우): rm -f ~/.local/bin/claude 와 rm -rf ~/.local/share/claude',
        '윈도우 PowerShell: Remove-Item -Path "$env:USERPROFILE\\.local\\bin\\claude.exe" -Force 와 Remove-Item -Path "$env:USERPROFILE\\.local\\share\\claude" -Recurse -Force',
        '홈브루로 깐 경우: brew uninstall --cask claude-code',
        '설정과 대화 기록까지 지우려면 rm -rf ~/.claude 와 rm ~/.claude.json 이지만, 모든 설정이 사라지니 지우기 전에 한 번 더 물어봐 주세요.'
      ],
      src: [['클로드 코드 설치 안내', 'https://code.claude.com/docs/en/setup'], ['클로드 코드 처음 쓰기', 'https://code.claude.com/docs/en/quickstart']]
    },
    {
      id: 'codex', group: 'install', name: '코덱스(Codex) 설치하기',
      where: `클로드 코드 같은 에이전트, 또는 클로드·챗GPT 대화창`,
      goal: '제 컴퓨터에 오픈AI의 코덱스(터미널에서 쓰는 코딩 에이전트)를 깔고, 로그인하고, 작업 폴더에서 처음 켜 보는 데까지 함께 가 주세요.',
      ask: ['하려는 일: 코덱스로 무엇을 하고 싶은지', '요금제: 챗GPT 유료 요금제(Plus, Pro, Business, Edu, Enterprise)가 있는지(있다/없다/모름만 물어 주세요)'],
      plan: [
        '이미 깔려 있는지 확인: codex --version (번호가 나오면 설치는 건너뛰어요)',
        '제 컴퓨터에 맞는 설치 방법 하나만 골라 보여 주세요(공식 안내 그대로). 모르면 첫 두 줄 중 제 컴퓨터에 맞는 것을 권해 주세요:',
        '  맥·리눅스: curl -fsSL https://chatgpt.com/codex/install.sh | sh',
        '  윈도우: powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"',
        '  노드(npm)를 이미 쓰면: npm install -g @openai/codex',
        '  홈브루를 이미 쓰면: brew install --cask codex',
        '로그인: 제가 터미널에서 codex 를 켜고 「Sign in with ChatGPT」를 고르게 안내해 주세요. 브라우저 로그인은 제가 직접 해요.',
        'API 키로 쓰는 방법을 고르더라도 키를 이 대화에 붙여 넣게 하지 말고, 공식 안내를 보며 제가 직접 넣게 해 주세요.'
      ],
      check: [
        '새 터미널에서 codex --version 을 쳐서 번호가 나오는지 봐요.',
        '작업 폴더에서 codex 를 켜고 「이 폴더에 어떤 파일이 있는지 알려 줘」라고 보내 답이 오는지 봐요.'
      ],
      undo: [
        'npm으로 깐 경우: npm uninstall -g @openai/codex',
        '홈브루로 깐 경우: brew uninstall --cask codex',
        '맥·리눅스 설치 명령으로 깐 경우: ~/.local/bin 안의 codex로 시작하는 파일을 지워요. 지우기 전에 목록(ls ~/.local/bin)을 보여 주고 물어봐 주세요.',
        '설정과 로그인 정보는 ~/.codex 폴더에 있어요. 지우면 다시 로그인해야 하니 한 번 더 물어봐 주세요.'
      ],
      src: [['코덱스 공식 저장소(설치 방법)', 'https://github.com/openai/codex'], ['챗GPT 요금제와 코덱스', 'https://help.openai.com/en/articles/11369540-codex-in-chatgpt']]
    },
    {
      id: 'orca', group: 'install', name: '오르카(Orca) 설치하기',
      where: '클로드 코드 같은 에이전트',
      goal: '여러 AI 에이전트(클로드 코드, 코덱스 등)를 한 화면에서 나란히 돌리는 데스크톱 앱 오르카(Orca)를 깔고, 제 작업 폴더를 넣어 에이전트 하나를 켜 보는 데까지 함께 가 주세요.',
      ask: ['하려는 일: 오르카로 무엇을 하고 싶은지(에이전트 여럿을 나란히 돌리기, 한 에이전트를 편하게 쓰기 등)', '이미 깔린 에이전트: 클로드 코드나 코덱스가 있는지(확인해도 되는지 묻고 claude --version, codex --version 으로 확인)', '깃(git): 깔려 있는지(확인해도 되는지 묻고 git --version 으로 확인)'],
      plan: [
        '오르카는 에이전트를 대신하지 않아요. 클로드 코드나 코덱스 같은 에이전트가 따로 있어야 하고, 각 에이전트의 요금제를 그대로 써요. 에이전트가 하나도 없으면 먼저 그 설치부터 하자고 말해 주세요.',
        '오르카가 도는 컴퓨터인지 확인: 맥은 13.4 이상(sw_vers -productVersion), 윈도우 10/11(x64 또는 ARM64), 리눅스.',
        '맥이고 홈브루가 있으면(brew --version): brew install --cask stablyai/orca/orca (짧은 이름 orca 는 다른 앱이라 꼭 이 긴 이름으로)',
        '홈브루가 없거나 윈도우·리눅스면 https://orca.dev/download 에서 내려받게 안내해 주세요. 맥은 uname -m 결과가 arm64 면 Apple Silicon, x86_64 면 Intel 판이에요.',
        '깃이 없으면: 맥은 xcode-select --install(창이 뜨면 「설치」) 또는 brew install git, 윈도우는 https://git-scm.com/downloads/win',
        '오르카는 깃 저장소 단위로 일해요. 작업 폴더가 깃 저장소가 아니면(git status 로 확인) git init 을 하고 첫 기록을 남길지 물어봐 주세요.',
        '처음 켜면 오르카가 홈 폴더 접근 허락을 묻고, ~/.claude 나 ~/.codex 설정을 가져올지 물어요. 각각 무슨 뜻인지 풀어 주고 제가 고르게 해 주세요.'
      ],
      check: [
        '오르카를 켜고 왼쪽의 Add Repo 로 작업 폴더를 넣어요.',
        '저장소 이름 옆 + 를 눌러 작업 공간을 만들고, 에이전트(클로드 코드나 코덱스)를 골라 켜요.',
        '켜진 에이전트에게 「이 폴더에 어떤 파일이 있는지 알려 줘」라고 보내 답이 오는지 봐요.'
      ],
      undo: [
        '홈브루로 깐 경우: brew uninstall --cask stablyai/orca/orca',
        '내려받아 깐 경우: 맥은 「응용 프로그램」 폴더의 Orca를 휴지통으로, 윈도우는 설정 → 앱에서 Orca를 제거해요.',
        '오르카가 만든 작업 공간(깃 worktree)은 작업 폴더에서 git worktree list 로 볼 수 있어요. 지우기 전에 목록을 보여 주고 하나씩 물어봐 주세요.',
        'git init 을 새로 했다면 작업 폴더 안의 .git 폴더를 지우면 깃 기록만 사라지고 파일은 남아요. 지우기 전에 물어봐 주세요.'
      ],
      src: [['오르카 내려받기', 'https://orca.dev/download'], ['오르카 설치 안내', 'https://orca.dev/docs/install'], ['오르카 첫 세션', 'https://orca.dev/docs/first-session'], ['깃 설치(맥)', 'https://git-scm.com/install/mac']]
    },
    {
      id: 'youtube', group: 'job', name: '유튜브 영상 만들기 세팅',
      where: AGENTS,
      goal: '유튜브 영상 아이디어부터 대본, 자막, 썸네일 문구, 올린 기록까지 한 폴더에서 이어지게 세팅해 주세요.',
      ask: ['하려는 일: 어떤 영상인지(쇼츠/긴 영상, 주제, 보는 사람, 얼굴이 나오는지)', '편집: 쓰는 편집 프로그램(캡컷, 프리미어 등, 없어도 돼요)과 영상 파일을 직접 자르거나 자막을 입힐 일이 있는지', '말투: 영상에서 쓰는 말투(존댓말/반말, 차분/신남)와 한 편 길이'],
      plan: [
        '작업 폴더 안에 「유튜브」 폴더를 만들고 그 안에 01-아이디어, 02-대본, 03-자막, 04-썸네일-문구, 05-올린-기록 폴더를 만들어요.',
        RULE_FILE,
        '규칙 파일에 넣을 것: 채널 주제와 보는 사람, 말투와 한 편 길이, 대본 모양(장면 번호 / 말할 글 / 화면에 띄울 글), 파일 이름은 「날짜-제목」, 사실과 숫자는 출처를 적고 모르면 [확인 필요]로 표시, 남의 음악·영상·사진은 쓸 수 있는지 먼저 묻기.',
        SKILL('youtube-script', '유튜브 대본을 쓸'),
        '대본 순서: 주제 확인 → 첫 5초에 할 말 → 본문 장면 → 마무리와 구독 부탁 → 같은 내용을 03-자막에 .srt 자막 파일로.',
        '영상 파일을 직접 다룬다고 했을 때만: 영상 자르기·자막 입히기에 쓰는 ffmpeg 가 있는지 ffmpeg -version 으로 봐요. 맥에 홈브루가 있으면 brew install ffmpeg, 홈브루가 없으면 홈브루 설치 명령 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" 을 보여 주고(관리자 암호가 필요해요) 제가 직접 할지 물어봐 주세요. 윈도우는 https://ffmpeg.org/download.html 을 안내해 주세요. 영상 파일을 다루지 않으면 건너뛰어요.'
      ],
      check: [
        '클로드 코드면 /youtube-script 1분짜리 쇼츠 대본, 주제: (제가 말한 주제) 라고 보내고, 다른 에이전트면 「이 폴더 규칙대로 1분짜리 쇼츠 대본 하나」라고 보내요.',
        '02-대본에 대본 파일이, 03-자막에 같은 내용의 .srt 파일이 생겼는지, 말투와 길이가 규칙대로인지 함께 봐요.',
        'ffmpeg 를 깔았다면 ffmpeg -version 으로 번호가 나오는지 봐요.'
      ],
      undo: [
        '「유튜브」 폴더를 지우면 이번 세팅이 사라져요. 그 안에 제 작업이 있으면 지우기 전에 다른 곳으로 옮기자고 말해 주세요.',
        '규칙 파일은 백업이 있으면 백업으로 되돌리고, 새로 만든 것이면 지워요.',
        '스킬은 .claude/skills/youtube-script 폴더를 지우면 돼요.',
        'ffmpeg 를 홈브루로 깔았다면 brew uninstall ffmpeg'
      ],
      src: [['클로드 코드 규칙 파일(CLAUDE.md)', 'https://code.claude.com/docs/en/memory'], ['클로드 코드 스킬', 'https://code.claude.com/docs/en/skills'], ['AGENTS.md 형식', 'https://agents.md'], ['홈브루 설치', 'https://github.com/Homebrew/install'], ['ffmpeg 내려받기', 'https://ffmpeg.org/download.html']]
    },
    {
      id: 'blog', group: 'job', name: '블로그 글쓰기 세팅',
      where: AGENTS,
      goal: '블로그 글감 모으기부터 초안, 다듬기, 올린 기록까지 한 폴더에서 이어지게 세팅해 주세요.',
      ask: ['하려는 일: 어느 블로그에 쓰는지(네이버 블로그, 티스토리, 워드프레스, 브런치 등)와 주제, 읽는 사람', '말투와 길이: 존댓말/반말, 한 편에 대략 몇 자', '사진: 글에 사진을 넣는지, 협찬이나 광고 글을 쓰는지'],
      plan: [
        '작업 폴더 안에 「블로그」 폴더를 만들고 그 안에 01-글감, 02-초안, 03-다듬은-글, 04-올린-기록 폴더를 만들어요.',
        RULE_FILE,
        '규칙 파일에 넣을 것: 블로그 주제와 읽는 사람, 말투와 길이, 제목은 30자 안팎, 소제목으로 나누기, 사실과 숫자는 출처를 적고 모르면 [확인 필요]로 표시, 남의 글·사진을 베끼지 않기, 개인정보(이름·전화번호·주소)는 넣지 않기, 협찬·광고 글이면 그 사실을 글 첫머리에 밝히기.',
        SKILL('blog-draft', '블로그 글을 쓸'),
        '글 순서: 글감 확인 → 제목 후보 셋 → 소제목 개요 → 초안 → 맞춤법·띄어쓰기 한 번 더 → 올리기 전 확인 목록(출처, 사진 출처, 협찬 표시).'
      ],
      check: [
        '클로드 코드면 /blog-draft 주제: (제가 말한 주제) 라고 보내고, 다른 에이전트면 「이 폴더 규칙대로 블로그 초안 하나」라고 보내요.',
        '02-초안에 글이 생겼는지, 제목 후보 셋과 소제목이 있는지, 말투와 길이가 규칙대로인지 함께 봐요.'
      ],
      undo: [
        '「블로그」 폴더를 지우면 이번 세팅이 사라져요. 그 안에 제 글이 있으면 지우기 전에 다른 곳으로 옮기자고 말해 주세요.',
        '규칙 파일은 백업이 있으면 백업으로 되돌리고, 새로 만든 것이면 지워요.',
        '스킬은 .claude/skills/blog-draft 폴더를 지우면 돼요.'
      ],
      src: [['클로드 코드 규칙 파일(CLAUDE.md)', 'https://code.claude.com/docs/en/memory'], ['클로드 코드 스킬', 'https://code.claude.com/docs/en/skills'], ['AGENTS.md 형식', 'https://agents.md']]
    },
    {
      id: 'app', group: 'job', name: '앱 만들기 세팅(웹 화면부터)',
      where: AGENTS,
      goal: '처음 만드는 앱을 작게 만들고 매번 확인하며 키워 갈 수 있게 작업 폴더와 규칙, 기록(깃)을 세팅해 주세요.',
      ask: ['하려는 일: 만들고 싶은 앱(웹 화면, 휴대폰 앱, 반복 일을 줄이는 작은 프로그램 등). 처음이면 브라우저에서 여는 웹 화면부터 권해 주세요', '코딩 경험: 코드를 직접 써 본 적이 있는지'],
      plan: [
        '도구 확인(읽기만): git --version 과 node --version',
        '깃이 없으면: 맥은 xcode-select --install(창이 뜨면 「설치」) 또는 brew install git, 윈도우는 https://git-scm.com/downloads/win',
        '노드는 지금 꼭 필요하지 않아요. 처음 웹 화면은 HTML 파일 하나로 시작하고, 노드가 필요해지면 그때 https://nodejs.org 에서 LTS(오래 지원하는 판)를 내려받거나 홈브루면 brew install node 로 깔자고 말해 주세요.',
        '작업 폴더 안에 앱 이름의 폴더를 만들고 git init 으로 기록을 시작해요. 깃이 이 앱의 백업이 돼요.',
        '첫 기록을 남기려면 이름과 이메일이 필요해요. 이 폴더에서만 쓰게 git config user.name 과 git config user.email 을 쓰고, 실제 이메일 대신 공개돼도 괜찮은 주소를 써도 된다고 알려 주세요.',
        '.gitignore 파일을 만들어 .env 와 node_modules 를 넣어요(비밀 값과 큰 폴더가 기록에 들어가지 않게).',
        RULE_FILE,
        '규칙 파일에 넣을 것: 한 번에 기능 하나만, 바꾸기 전에 계획을 세 줄로 보여 주기, 바꾼 뒤 브라우저로 확인하고 깃 기록 남기기(쉬운 말로 무엇을 바꿨는지), 비밀 키는 코드에 쓰지 말고 .env 에 두기, 새 라이브러리를 깔기 전에 묻기, 큰 일은 먼저 계획만 세우기.'
      ],
      check: [
        '앱 폴더에 「안녕하세요」가 보이는 index.html 한 쪽을 만들고 브라우저로 열어요(맥 open index.html, 윈도우 start index.html).',
        'git log --oneline 으로 첫 기록이 남았는지 봐요.'
      ],
      undo: [
        '바꾼 파일 하나를 마지막 기록으로 되돌리기: git restore 파일이름',
        '기록 목록 보기: git log --oneline. 예전 기록으로 돌아갈 때는 무엇이 사라지는지 먼저 말하고 물어봐 주세요.',
        '앱 폴더를 지우면 이번 세팅이 모두 사라져요. 지우기 전에 한 번 더 물어봐 주세요.',
        '홈브루로 깃이나 노드를 깔았다면 brew uninstall git, brew uninstall node'
      ],
      src: [['깃 설치(맥)', 'https://git-scm.com/install/mac'], ['깃 설치(윈도우)', 'https://git-scm.com/downloads/win'], ['노드 내려받기', 'https://nodejs.org/en/download'], ['클로드 코드 규칙 파일(CLAUDE.md)', 'https://code.claude.com/docs/en/memory'], ['AGENTS.md 형식', 'https://agents.md']]
    },
    {
      id: 'docs', group: 'job', name: '문서 일 세팅(워드·엑셀·PPT·PDF)',
      where: '클로드 코드가 가장 잘 맞아요. 코덱스나 다른 에이전트에서는 스킬 설치를 빼고 폴더와 규칙만 해요',
      goal: '워드·엑셀·파워포인트·PDF 문서를 만들고 고치는 일을, 원본을 지키면서 할 수 있게 세팅해 주세요.',
      ask: ['하려는 일: 주로 다루는 문서(워드, 엑셀, 파워포인트, PDF, 한글)와 하는 일(새로 만들기, 고치기, 요약, 표 정리)', '민감한 내용: 개인정보나 회사 기밀이 들어간 문서인지(그렇다면 AI에 넣어도 되는지 회사 규칙을 먼저 확인하라고 말해 주세요)'],
      plan: [
        '작업 폴더 안에 「문서작업」 폴더를 만들고 그 안에 원본, 결과 폴더를 만들어요.',
        RULE_FILE,
        '규칙 파일에 넣을 것: 원본 폴더의 파일은 절대 덮어쓰지 않고 결과 폴더에 「날짜-이름」으로 새로 저장, 표와 숫자는 원본과 맞는지 다시 세어 보기, 개인정보가 보이면 가릴지 묻기, 고친 곳은 마지막에 목록으로 알려 주기.',
        '클로드 코드를 쓰면 앤트로픽 공식 문서 스킬 묶음(document-skills: 워드·엑셀·파워포인트·PDF)을 깔아요. 터미널에서 claude plugin marketplace add anthropics/skills 다음에 claude plugin install document-skills@anthropic-agent-skills 를 돌리거나, 클로드 코드 입력칸에 제가 /plugin marketplace add anthropics/skills 와 /plugin install document-skills@anthropic-agent-skills 를 직접 넣어요. 다 깔면 클로드 코드를 끄고(/exit) 같은 폴더에서 claude -c 로 다시 켜서 이 대화를 이어 가요.',
        '이 묶음은 한글(hwp·hwpx) 파일을 다루지 않아요. 한글 문서는 한글 프로그램에서 PDF나 워드로 저장해 넣자고 알려 주세요.',
        '파일을 만들 때 파이썬 같은 도구가 더 필요하다고 나오면 무엇을 어디에 까는지 말하고 따로 물어봐 주세요.'
      ],
      check: [
        '결과 폴더에 표 하나(이름, 날짜, 금액 세 칸, 세 줄)짜리 엑셀 파일을 시험으로 만들어요.',
        '그 파일을 열어(맥 open, 윈도우 start, 또는 두 번 눌러) 표가 제대로 보이는지 봐요.',
        '원본 폴더의 파일이 바뀌지 않았는지 함께 봐요.'
      ],
      undo: [
        '스킬 묶음 빼기: claude plugin uninstall document-skills@anthropic-agent-skills',
        '「문서작업」 폴더를 지우면 이번 세팅이 사라져요. 그 안에 제 문서가 있으면 지우기 전에 다른 곳으로 옮기자고 말해 주세요.',
        '규칙 파일은 백업이 있으면 백업으로 되돌리고, 새로 만든 것이면 지워요.'
      ],
      src: [['앤트로픽 공식 스킬 저장소', 'https://github.com/anthropics/skills'], ['클로드 코드 플러그인 깔기', 'https://code.claude.com/docs/en/discover-plugins'], ['클로드 코드 켜는 옵션(-c 이어 하기)', 'https://code.claude.com/docs/en/cli-reference'], ['클로드 코드 규칙 파일(CLAUDE.md)', 'https://code.claude.com/docs/en/memory']]
    },
    {
      id: 'tokens', group: 'basic', name: '토큰(사용량) 아끼기',
      where: '클로드 코드. 코덱스나 다른 에이전트에서는 습관 메모 부분만 해요',
      goal: '같은 일을 하면서 사용량(토큰)을 덜 쓰도록 지금 설정을 살펴보고, 줄일 수 있는 곳을 하나씩 함께 고쳐 주세요.',
      ask: ['하려는 일: 클로드 코드로 주로 하는 일과, 사용량 한도가 언제 빨리 차는지', '요금제: 어떤 요금제를 쓰는지(Pro, Max, API 등 이름만. 결제 정보는 묻지 마세요)'],
      plan: [
        '지금 상태 보기(읽기만): claude mcp list 로 연결된 MCP 서버, 그리고 규칙 파일(~/.claude/CLAUDE.md, 작업 폴더의 CLAUDE.md)이 있으면 몇 줄인지(wc -l).',
        '본 것을 쉬운 말로 정리하고, 아래 중 맞는 것만 하나씩 제안해 주세요.',
        '안 쓰는 MCP 서버: 제가 클로드 코드 안에서 /mcp 를 열어 끄게 안내해 주세요(지우는 것이 아니라 끄는 거예요).',
        '규칙 파일이 길면(공식 권장은 파일 하나에 200줄 아래): 늘 필요한 규칙만 남기고, 특정 일에만 쓰는 긴 순서는 스킬(.claude/skills/이름/SKILL.md)로 옮기자고 제안해 주세요. 스킬은 쓸 때만 읽혀요.',
        '규칙 파일에 「# Compact instructions」 칸을 만들고, 대화를 줄여 요약할 때 꼭 남길 것을 두 줄로 적어요.',
        '작업 폴더에 「토큰-아끼기-메모.md」를 만들어 습관을 적어요: 다른 일로 넘어갈 때 /clear, 길어지면 /compact 뒤에 남길 내용을 적어 요약하기, 사용량은 /usage, 무엇이 자리를 차지하는지는 /context, 가벼운 일은 /model 에서 더 가벼운 모델, 부탁은 파일과 할 일을 콕 집어서, 큰 일은 Shift+Tab 으로 계획 모드를 켜고 계획부터, 엉뚱하게 가면 Esc 로 바로 멈추기.',
        '파일 없이 대화만 할 때: claude --tools "" 로 켜면 도구 없이 대화만 해요(파일 읽기·고치기와 명령 실행은 못 해요). 자주 쓰면 맥 zsh 기준 ~/.zshrc 맨 아래에 alias claude-talk=\'claude --tools ""\' 한 줄을 넣을지 물어봐 주세요(백업 먼저).'
      ],
      check: [
        '새 터미널에서 claude 를 켜고 /context 로 규칙 파일과 MCP가 차지하는 자리가 줄었는지 봐요.',
        '/usage 로 사용량 화면이 열리는지 봐요.',
        'claude-talk 줄을 넣었다면 새 터미널에서 alias claude-talk 로 줄이 보이는지 봐요.'
      ],
      undo: [
        '규칙 파일은 백업으로 되돌려요.',
        '끈 MCP 서버는 /mcp 에서 다시 켜면 돼요.',
        '~/.zshrc 에 넣은 claude-talk 줄을 지우고 새 터미널을 열면 돼요.',
        '「토큰-아끼기-메모.md」와 새로 만든 스킬 폴더는 지워도 돼요.'
      ],
      src: [['클로드 코드 사용량 줄이기', 'https://code.claude.com/docs/en/costs'], ['클로드 코드 규칙 파일 크기', 'https://code.claude.com/docs/en/memory'], ['클로드 코드 켜는 옵션(--tools)', 'https://code.claude.com/docs/en/cli-reference'], ['권한 모드(계획 모드)', 'https://code.claude.com/docs/en/permission-modes']]
    },
    {
      id: 'claude-md', group: 'basic', name: '규칙 파일 CLAUDE.md 만들기',
      where: '클로드 코드',
      goal: '클로드 코드가 켤 때마다 읽는 규칙 파일(CLAUDE.md)을 제 답에 맞춰 짧게 만들어 주세요.',
      ask: ['범위: 모든 폴더에 쓰는 규칙(~/.claude/CLAUDE.md)인지, 이 작업 폴더에만 쓰는 규칙(./CLAUDE.md)인지', '하려는 일: 클로드 코드로 주로 하는 일', '말투: 답을 받고 싶은 말(한국어, 존댓말, 짧게 등)', '꼭 지킬 것과 하지 말 것: 예) 바꾸기 전에 묻기, 지우기 전에 묻기, 영어 쓰지 않기'],
      plan: [
        '고른 자리에 CLAUDE.md가 이미 있는지 보고, 있으면 내용을 보여 주세요.',
        '초안을 30줄 안팎으로 써서 보여 주세요. 칸은 「나에 대해」, 「답하는 방식」, 「일하는 방식」, 「하지 말 것」 넷이면 충분해요. 짧을수록 매번 읽는 양이 줄어요.',
        '작업 폴더가 코드 프로젝트라면, 제가 클로드 코드 입력칸에 /init 을 넣으면 폴더를 읽고 초안을 만들어 준다는 것도 알려 주세요(이미 파일이 있으면 덮어쓰지 않고 고칠 점을 제안해요).',
        '제가 좋다고 하면 백업하고 저장해요.'
      ],
      check: [
        '클로드 코드를 껐다 새로 켜고 「지금 읽은 규칙 파일에 있는 규칙 세 가지만 말해 줘」라고 보내 맞게 답하는지 봐요.',
        '제가 클로드 코드 안에서 /memory 를 넣으면 어떤 규칙 파일을 읽었는지 볼 수 있다고 알려 주세요.'
      ],
      undo: [
        '백업 파일이 있으면 그 파일로 되돌려요.',
        '새로 만든 파일이면 지우면 돼요. 지우기 전에 한 번 더 물어봐 주세요.'
      ],
      src: [['클로드 코드 규칙 파일(CLAUDE.md)', 'https://code.claude.com/docs/en/memory']]
    },
    {
      id: 'agents-md', group: 'basic', name: '규칙 파일 AGENTS.md 만들기(코덱스·여러 에이전트)',
      where: '코덱스, 또는 클로드 코드 같은 에이전트',
      goal: '코덱스 등 여러 에이전트가 함께 읽는 규칙 파일(AGENTS.md)을 제 답에 맞춰 짧게 만들어 주세요.',
      ask: ['함께 쓰는 에이전트: 코덱스, 클로드 코드, 그 밖의 것', '범위: 코덱스 전체에 쓰는 규칙(~/.codex/AGENTS.md)인지, 이 작업 폴더에만 쓰는 규칙(./AGENTS.md)인지', '하려는 일과 말투, 꼭 지킬 것과 하지 말 것'],
      plan: [
        '고른 자리에 AGENTS.md(코덱스 전체 자리라면 AGENTS.override.md 도)가 이미 있는지 보고, 있으면 내용을 보여 주세요.',
        '코덱스는 켤 때 ~/.codex/AGENTS.md 를 읽고, 작업 폴더의 뿌리(깃 저장소 맨 위)부터 지금 폴더까지 AGENTS.md 를 이어 읽어요. 합친 크기는 기본 32KiB까지라 짧게 써요.',
        '클로드 코드는 같은 폴더나 위 폴더에 CLAUDE.md가 없으면 AGENTS.md를 읽어요. CLAUDE.md도 있으면 CLAUDE.md 맨 위에 @AGENTS.md 한 줄을 넣어 함께 읽게 할지 물어봐 주세요.',
        '다른 에이전트가 AGENTS.md를 읽는지는 그 에이전트의 공식 안내를 보고 알려 주고, 모르면 모른다고 말해 주세요.',
        '초안을 30줄 안팎으로 써서 보여 주세요. 칸은 「이 폴더는」, 「답하는 방식」, 「일하는 방식」, 「하지 말 것」 넷이면 충분해요.',
        '제가 좋다고 하면 백업하고 저장해요.'
      ],
      check: [
        '코덱스(또는 쓰는 에이전트)를 껐다 새로 켜고 「지금 읽은 AGENTS.md에 있는 규칙 세 가지만 말해 줘」라고 보내 맞게 답하는지 봐요.'
      ],
      undo: [
        '백업 파일이 있으면 그 파일로 되돌려요.',
        '새로 만든 파일이면 지우면 돼요. CLAUDE.md 에 @AGENTS.md 줄을 넣었다면 그 줄도 지워요.'
      ],
      src: [['코덱스 AGENTS.md 안내', 'https://developers.openai.com/codex/guides/agents-md'], ['AGENTS.md 형식', 'https://agents.md'], ['클로드 코드가 AGENTS.md 읽는 법', 'https://code.claude.com/docs/en/memory']]
    }
  ];

  const list = xs => xs.map(x => (x.startsWith('  ') ? x : '- ' + x)).join('\n');
  function make(it) {
    const asks = [...ASK_HEAD, ...it.ask, ...ASK_TAIL].map((q, i) => `${i + 1}. ${q}`).join('\n');
    return `# 세팅 부탁: ${it.name}

붙여 넣는 곳: ${it.where}.
${it.goal}

## 지켜 주세요
${list(RULES)}

## 1단계. 먼저 물어보기
아래를 한 번에 하나씩 물어봐 주세요. 하나를 묻고 제 답을 기다린 다음 넘어가요. 명령으로 알 수 있는 것은 확인해도 되는지 묻고 확인해요.
${asks}
다 물었으면 들은 내용을 세 줄로 정리해 맞는지 물어봐 주세요.

## 2단계. 답에 맞춰 설치·설정
먼저 할 일 목록을 짧게 보여 주고, 하나씩 해 주세요. 하나를 할 때마다 3단계를 먼저 지켜요.
${list(it.plan)}

## 3단계. 바꾸기 전 백업과 확인
${list(BACKUP)}

## 4단계. 잘 됐는지 시험
${list([...it.check, TEST_TAIL])}

## 5단계. 되돌리는 법
마지막에 아래를 제 상황에 맞게 정리해 알려 주세요.
${list([UNDO_HEAD, ...it.undo])}

## 참고한 공식 안내
${it.src.map(([n, u]) => `- ${n}: ${u}`).join('\n')}
`;
  }
  const lines = s => s.trimEnd().split('\n').length;
  const fileName = it => `세팅-${it.id}.md`;

  if (typeof module !== 'undefined') { module.exports = { ITEMS, GROUPS, make, lines, fileName }; return; }

  // 화면
  const { $, copy, save } = window.lab;
  const byId = Object.fromEntries(ITEMS.map(it => [it.id, it]));
  const picks = $('#picks');
  picks.innerHTML = Object.entries(GROUPS).map(([g, title]) => `<fieldset class="lab-q"><legend>${title}</legend><div class="lab-pick lab-pick-wide">${
    ITEMS.filter(it => it.group === g).map(it => `<label><input type="radio" name="item" value="${it.id}"><span>${it.name}</span></label>`).join('')}</div></fieldset>`).join('');
  const now = () => byId[(picks.querySelector('input[name="item"]:checked') || {}).value] || ITEMS[0];
  function show() {
    const it = now(), text = make(it);
    $('#outName').textContent = it.name;
    $('#outWhere').textContent = `붙여 넣는 곳: ${it.where}. 글 ${lines(text)}줄.`;
    $('#paste').textContent = text;
    $('#outDone').textContent = '';
    window.lab.line = `몽글비 AI 랩 AI 원클릭 세팅에서 「${it.name}」 세팅 글을 받았어요.`;
  }
  // 주소 끝(#youtube 같은)으로 항목을 고른다: 처음 열 때와, 같은 쪽에서 주소 끝만 바뀔 때. 그때는 결과 제목까지 내려 준다
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const toOut = () => $('#out-h').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
  const fromHash = () => { const id = location.hash.slice(1); picks.querySelector(`input[value="${byId[id] ? id : ITEMS[0].id}"]`).checked = true; return !!byId[id]; };
  const linked = fromHash();
  addEventListener('hashchange', () => { if (fromHash()) { show(); toOut(); } });
  // 좁은 화면에서는 결과가 고르기 칸 아래 멀리 있어서, 손가락·마우스로 고르면 결과 제목이 화면에 없을 때만 그리로 옮긴다(화살표 키로 고를 때는 그대로)
  let tapped = false;
  picks.addEventListener('pointerdown', () => { tapped = true; });
  picks.addEventListener('change', () => {
    show(); history.replaceState(null, '', '#' + now().id);
    const r = $('#out-h').getBoundingClientRect();
    if (tapped && (r.top < 0 || r.top > innerHeight - 80)) toOut();
    tapped = false;
  });
  // 「다른 항목 고르기」: 주소 끝(고른 항목)은 그대로 두고 고르기 칸으로 올라가 고른 칸에 초점
  $('#backPick').addEventListener('click', e => {
    e.preventDefault();
    $('#pick-h').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    picks.querySelector(':checked').focus({ preventScroll: true });
  });
  show();
  if (linked) toOut();
  $('#copyBtn').addEventListener('click', async () => {
    $('#outDone').textContent = (await copy(make(now()))) ? '복사했어요. 에이전트 입력칸에 붙여 넣어 주세요.' : '복사하지 못했어요. 글 상자의 글을 끌어서 고른 뒤 직접 복사해 주세요.';
  });
  $('#saveBtn').addEventListener('click', () => {
    const it = now();
    save(fileName(it), new Blob([make(it)], { type: 'text/markdown;charset=utf-8' }));
    $('#outDone').textContent = `${fileName(it)} 파일로 받았어요.`;
  });
})();
