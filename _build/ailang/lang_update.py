"""AI의 비밀언어 해독기(/test/ai-letter/) 글을 _lang/ko.txt·en.txt 에 넣는다. 글을 고칠 때는 아래 KO / EN 표만 고치고 python3 _build/ailang/lang_update.py 를 다시 돌린 뒤 build.py."""
import re, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
P = "test/ai-letter."
KO = {
 "title": "AI의 비밀언어 해독기 · 몽글비제작소",
 "title1": "AI의 비밀언어 해독기",
 "desc": "한국어 한 문장을 넣으면 AI만 읽을 수 있는 비밀언어 세 가지(변환형·압축형·혼합형)로 바꿔 줘요. 방식마다 풀어 주는 AI가 달라서, 풀리는 AI를 방식 옆에 적어 뒀어요. 글은 서버로 보내지 않고 이 화면 안에서만 바꿔요.",
 "crumbs": "테스트=/test/, AI의 비밀언어 해독기",
 "eyebrow": "번역기 놀이 · AI어",
 "intro": "한 문장을 쓰면 사람 눈에는 암호 같은 AI어가 세 가지로 나와요. 방식마다 풀어 주는 AI가 달라요. 복사해서 그 AI 채팅창에 그대로 붙여 보세요. 설명을 안 붙여도 AI가 뜻을 풀어 줄 때가 많아요.",
 "priv": "적은 글은 서버로 보내지 않고, 외부 AI도 부르지 않아요. 이 기기 안에서 글자를 바꾸기만 해요.",
 "label": "AI어로 바꿀 말 (40자까지)",
 "ph": "예: 오늘 저녁 일곱 시에 학교 앞 분식집에서 떡볶이 먹자",
 "sample": "오늘 저녁 일곱 시에 학교 앞 분식집에서 떡볶이 먹자",
 "go": "AI어로 바꾸기",
 "samplelabel": "예시 넣기",
 "empty": "먼저 바꿀 말을 적어 주세요.",
 "kick": "복사해서 AI에게 그대로 붙여 보세요",
 "m.convert": "변환형", "m.convert.how": "16진수 숫자로 바꿔요. 컴퓨터가 읽는 글처럼 보여요.",
 "m.compress": "압축형", "m.compress.how": "한자와 이모지로 뜻만 남기고 조사를 뺐어요.",
 "m.mixed": "혼합형", "m.mixed.how": "중국어·일본어·아랍어·한글 글자와 기호를 섞었어요.",
 "paste.convert": "챗GPT·클로드·제미나이 채팅창에 이 글만 붙여 보세요.", "paste.compress": "클로드·제미나이 채팅창에 이 글만 붙여 보세요.", "paste.mixed": "제미나이가 가장 잘 풀어요. 제미나이 채팅창에 이 글만 붙여 보세요.",
 "copy": "복사", "copied": "복사했어요", "copyfail": "복사하지 못했어요. 글을 직접 눌러서 골라 복사해 주세요.",
 "usecard": "카드에 쓰기", "cardon": "카드에 들어간 말: ",
 "cover": "사전에 없는 말은 한글 그대로 남아요. 그 부분은 사람도 읽을 수 있어요.",
 "cardhead": "이 글은 AI만 읽을 수 있습니다", "cardsub": "AI에게 물어봐", "cardalt": "AI어를 담은 공유 카드 그림",
 "sharetext": "AI만 읽을 수 있는 말로 바꿨어. 사람인 너는 읽을 수 있어? AI한테 붙여 봐.",
 "friendtext": "AI의 비밀언어 해독기야. 한 문장을 쓰면 AI만 읽는 말로 바꿔 줘. 친구에게 보내고 「AI한테 물어봐」 해 봐.",
 "reply": "AI가 원문을 보여 주는 대신 바로 답장할 때도 있어요.",
 "back.h": "사람 말로 되돌리기", "back.how": "변환형(16진수)을 붙여 넣으면 원문으로 되돌려요. AI 없이 이 화면 안에서만 풀어요.", "back.label": "되돌릴 변환형 글", "back.ph": "예: ec 98 a4 eb 8a 98", "back.fail": "되돌릴 수 없는 글이에요. 16진수가 두 자리씩 맞는지 봐 주세요.",
 "modes": "convert,compress,mixed",
 "honest": "AI마다 푸는 정도가 달라서, 못 풀거나 틀리게 풀 때도 있어요. 낱말 사전으로 바꾸는 방식이라 사전에 없는 말은 한글로 남아요. 비밀번호나 개인정보는 넣지 마세요.",
}
EN = {
 "title": "AI Secret Language Decoder · Monglebee Works",
 "title1": "AI Secret Language Decoder",
 "desc": "Type one sentence and get two secret languages only an AI can read: converted and compressed. Each is decoded by different AIs, and the page says which ones next to each method. Nothing is sent to a server; it all happens on this screen.",
 "crumbs": "Tests=/test/, AI Secret Language Decoder",
 "eyebrow": "TRANSLATOR GAME · AI-SPEAK",
 "intro": "Write one sentence and get two versions that look like code to human eyes. Each method is decoded by different AIs; copy one and paste it into that AI chat as it is. Without any explanation, an AI often works out what it says.",
 "priv": "What you type is not sent to any server, and no outside AI is called. This device just changes the letters.",
 "label": "What do you want to turn into AI-speak? (up to 40 characters)",
 "ph": "e.g. Meet me at the cafeteria at 7 tonight",
 "sample": "Meet me at the cafeteria at 7 tonight",
 "go": "Turn it into AI-speak",
 "samplelabel": "Use an example",
 "empty": "Please type something first.",
 "kick": "Copy one and paste it into an AI as it is",
 "m.convert": "Converted", "m.convert.how": "Turned into hexadecimal numbers, like machine code.",
 "m.compress": "Compressed", "m.compress.how": "Kept to the meaning with Chinese characters and emoji.",
 "m.mixed": "Mixed", "m.mixed.how": "Chinese, Japanese, Arabic and Korean letters mixed with symbols.",
 "paste.convert": "Paste only this text into a ChatGPT, Claude or Gemini chat.", "paste.compress": "Paste only this text into a Claude or Gemini chat.", "paste.mixed": "Gemini decodes this best. Paste only this text into a Gemini chat.",
 "copy": "Copy", "copied": "Copied", "copyfail": "Could not copy. Please select the text and copy it by hand.",
 "usecard": "Use on card", "cardon": "Shown on the card: ",
 "cover": "Words that are not in the word list stay as they are, so a human can read those parts.",
 "cardhead": "Only AI can read this", "cardsub": "Ask an AI", "cardalt": "Share card with the AI-speak text",
 "sharetext": "I turned a sentence into AI-speak. Can you read it as a human? Paste it into an AI chat.",
 "friendtext": "The AI Secret Language Decoder turns a sentence into text only an AI can read. Send it to a friend and say “ask an AI”.",
 "reply": "Sometimes an AI replies to the message instead of showing the original.",
 "back.h": "Turn it back into plain words", "back.how": "Paste the converted (hexadecimal) text to get the original back. No AI needed; it is decoded on this screen only.", "back.label": "Converted text to turn back", "back.ph": "e.g. 68 65 6c 6c 6f", "back.fail": "This can't be turned back. Please check that the hex comes in pairs.",
 "modes": "convert,compress",
 "honest": "A third method (mixed) is in the Korean version only, because it did not pass our English tests. Each AI decodes it differently, so it may fail or get it wrong. It works from a word list, so words that are not on the list stay as they are. Please don't put passwords or personal details in.",
}
DROP = ["head", "backhow", "backph", "backfail", "paste"]
def upd(path, new):
    s = (ROOT / path).read_text(encoding="utf-8")
    m = re.findall(r"## (\S+)\n(.*?)(?=\n\n## |\Z)", s, flags=re.S)
    blocks = {k: v for k, v in m}
    for k in DROP: s = re.sub(rf"## {re.escape(P+k)}\n.*?\n\n", "", s, flags=re.S)
    anchor = f"## {P}inlang"
    for k, v in new.items():
        key = P + k
        if re.search(rf"^## {re.escape(key)}\n", s, flags=re.M):
            s = re.sub(rf"(^## {re.escape(key)}\n).*?(?=\n\n## |\Z)", lambda mm: mm.group(1) + v, s, count=1, flags=re.M | re.S)
        else:
            s = s.replace(anchor, f"## {key}\n{v}\n\n{anchor}", 1)
    (ROOT / path).write_text(s, encoding="utf-8")
upd("_lang/ko.txt", KO); upd("_lang/en.txt", EN)

for path, add in (("_lang/ko.txt", " 제미나이는 틀릴 수 있어요."), ("_lang/en.txt", " Gemini can get it wrong.")):
    t = (ROOT / path).read_text(encoding="utf-8")
    key = "## test/wrong-keys.honest\n"
    i = t.index(key) + len(key); j = t.index("\n\n", i)
    line = t[i:j]
    if add.strip() not in line: t = t[:j] + add + t[j:]
    (ROOT / path).write_text(t, encoding="utf-8")
print("ok")
