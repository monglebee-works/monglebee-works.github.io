// 세팅기: 고른 단추로 우리가 써 둔 글만 골라 보여 준다. 아무 글이나 적는 칸은 없다.
// 숫자·문장은 직접 잰 것만(클로드 코드, 빈 시험 자리). 재지 않은 곳(앱·챗GPT)은 글 대신 까닭을 보여 준다.
(() => {
  const { $, copy, save } = window.lab;
  const SAY = {
    once: ['클로드 코드를 켤 때 터미널에 이 줄을 붙여 넣어요.', 'claude --tools ""',
      '이 줄로 켜면 도구 묶음 없이 대화만 해요. 파일 읽기·고치기와 명령 실행은 이 대화에서 못 해요. 되돌리려면 그냥 claude 로 켜면 돼요.'],
    always: ['맥 터미널(zsh)이라면 ~/.zshrc 맨 아래에 이 줄을 붙여 넣고 새 터미널을 열어요.', "alias claude-talk='claude --tools \"\"'",
      '그다음부터 claude-talk 로 켜면 기능을 끈 채로 열려요. 파일을 다룰 때는 늘 쓰던 claude 로 켜요. 되돌리려면 ~/.zshrc 에서 이 줄을 지워요.'],
    files: ['파일을 다룰 때는 이 세팅이 맞지 않아요.', '',
      '기능을 끄면 파일 읽기·고치기도 함께 꺼져요. 파일 일이 끝나고 묻고 답하기만 할 때 다시 골라 주세요.'],
    app: ['클로드 앱·웹 화면에서는 아직 재 보지 않아서 내놓지 않아요.', '',
      '우리가 잰 곳은 클로드 코드뿐이에요. 앱에서 재 보면 그때 여기에 더할게요.'],
    gpt: ['챗GPT에서는 아직 재 보지 않아서 내놓지 않아요.', '',
      '우리가 잰 곳은 클로드 코드뿐이에요. 챗GPT에서 재 보면 그때 여기에 더할게요.']
  };
  const form = $('#setForm');
  const pick = n => form.querySelector(`input[name="${n}"]:checked`).value;
  const key = () => pick('where') !== 'code' ? pick('where') : pick('files') === 'yes' ? 'files' : pick('often');
  function show() {
    const [say, paste, note] = SAY[key()];
    $('#outSay').textContent = say; $('#outNote').textContent = note; $('#outDone').textContent = '';
    $('#paste').textContent = paste; $('#paste').hidden = !paste; $('#outBtns').hidden = !paste;
  }
  form.addEventListener('change', show); show();
  $('#copyBtn').addEventListener('click', async () => {
    $('#outDone').textContent = (await copy($('#paste').textContent)) ? '복사했어요.' : '복사하지 못했어요. 글을 길게 눌러 복사해 주세요.';
  });
  $('#saveBtn').addEventListener('click', () => {
    const [say, paste, note] = SAY[key()];
    save('세팅-안쓰는기능끄기.txt', new Blob([`${say}\n\n${paste}\n\n${note}\n`], { type: 'text/plain;charset=utf-8' }));
    $('#outDone').textContent = '글로 저장했어요.';
  });
})();
