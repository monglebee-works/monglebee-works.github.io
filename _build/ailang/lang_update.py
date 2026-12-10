"""AI만 읽는 비밀편지(/test/ai-letter/) 글을 _lang/ko.txt·en.txt 에 넣는다. 글을 고칠 때는 아래 KO / EN 표만 고치고
python3 _build/ailang/lang_update.py 를 다시 돌린 뒤 python3 _build/build.py. (test/ai-letter.og 는 그림 주소라 그대로 둔다)"""
import re, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
P = "test/ai-letter."
KO = {
 "title": "AI만 읽는 비밀편지 · 몽글비제작소", "title1": "AI만 읽는 비밀편지",
 "desc": "받는 사람 이름과 짧은 편지를 쓰면 AI만 읽을 수 있는 글로 봉인해 줘요. 봉투 카드를 카톡으로 보내면 받은 사람이 챗GPT·제미나이에 붙여 볼 수 있어요. 편지는 서버로 보내지 않고 링크 안에만 담아요.",
 "crumbs": "테스트=/test/, AI만 읽는 비밀편지", "eyebrow": "비밀편지 · AI만 읽는 편지",
 "intro": "받는 사람 이름과 짧은 편지를 쓰고 봉인하면, 사람 눈에는 숫자 암호 같은 글로 바뀌어요. 봉투 카드를 보내고 받는 사람이 챗GPT·제미나이에 붙여 보게 해 보세요.",
 "priv": "적은 글은 서버로 보내지 않고, 외부 AI도 부르지 않아요. 이 기기 안에서 글자를 바꾸기만 하고, 받는 사람에게는 링크 안에만 담아 보내요.",
 "tolabel": "받는 사람 이름 (10자까지)", "toph": "예: 민지",
 "label": "편지 (60자까지, 몇 줄)", "ph": "예: 고생했어. 오늘 저녁에 밥 먹자!",
 "sample": "고생했어여 ㅋㅋ 오늘 저녁에 밥 먹을래? 사랑해", "sampleto": "민지",
 "go": "AI만 읽을 수 있게 봉인", "samplelabel": "예시 넣기", "empty": "먼저 편지를 적어 주세요.",
 "kick": "봉인된 글 · 복사해서 AI에게 붙여 보세요", "copy": "봉인된 글 복사", "copied": "복사했어요", "copyfail": "복사하지 못했어요. 글을 직접 눌러서 골라 복사해 주세요.",
 "paste": "챗GPT·제미나이 채팅창에 이 글만 붙여 보세요.",
 "cardhead": "이 편지는 AI만 읽을 수 있습니다", "cardask": "챗GPT·제미나이에 붙여 보세요", "cardalt": "봉인된 편지 봉투를 그린 공유 카드 그림",
 "to": "To. ", "anon": "당신",
 "sharetext": "AI만 읽을 수 있는 비밀편지가 왔어. 열어서 챗GPT·제미나이에 붙여 봐.",
 "recv.h": "봉인된 편지가 왔어요", "recv.paste": "챗GPT·제미나이 채팅창에 이 글만 붙여 보세요. AI가 원문을 보여 주는 대신 바로 답장할 때도 있어요.", "recv.write": "나도 비밀편지 쓰기", "cut.h": "편지가 잘려서 왔어요", "cut.msg": "보낸 사람에게 「링크 복사」로 다시 받아 보세요. 카톡 단추로 받은 링크가 중간에서 잘렸을 수 있어요.",
 "honest": "암호화가 아니라 장난이에요. 링크를 받은 사람은 누구나 열 수 있고, 16진수를 아는 사람은 풀 수 있어요. AI마다 풀리는 정도가 달라 못 풀 때도 있어요. 비밀번호나 개인정보는 넣지 마세요.",
 "inlang": "ko",
}
EN = {
 "title": "Secret Letter Only AI Can Read · Monglebee Works", "title1": "Secret Letter Only AI Can Read",
 "desc": "Write a name and a short letter, and it is sealed into text only an AI can read. Send the envelope card on KakaoTalk and the receiver can paste it into ChatGPT or Gemini. Nothing is sent to a server; the letter lives only inside the link.",
 "crumbs": "Tests=/test/, Secret Letter Only AI Can Read", "eyebrow": "SECRET LETTER · AI-ONLY LETTER",
 "intro": "Write the receiver's name and a short letter, then seal it: it turns into a string of numbers that looks like code to human eyes. Send the envelope card and let the receiver paste it into ChatGPT or Gemini.",
 "priv": "What you type is not sent to any server, and no outside AI is called. This device just changes the letters, and the receiver gets it only inside the link.",
 "tolabel": "Receiver's name (up to 10 characters)", "toph": "e.g. Mina",
 "label": "Letter (up to 60 characters, a few lines)", "ph": "e.g. Good job today. Dinner tonight?",
 "sample": "Good job today lol. Want dinner tonight? Love you", "sampleto": "Mina",
 "go": "Seal it so only AI can read", "samplelabel": "Use an example", "empty": "Please write a letter first.",
 "kick": "Sealed text · copy it and paste it into an AI", "copy": "Copy sealed text", "copied": "Copied", "copyfail": "Could not copy. Please select the text and copy it by hand.",
 "paste": "Paste only this text into a ChatGPT or Gemini chat.",
 "cardhead": "Only AI can read this letter", "cardask": "Paste it into ChatGPT or Gemini", "cardalt": "Share card showing a sealed letter envelope",
 "to": "To: ", "anon": "you",
 "sharetext": "A secret letter only AI can read just came for you. Open it and paste it into ChatGPT or Gemini.",
 "recv.h": "A sealed letter has arrived", "recv.paste": "Paste only this text into a ChatGPT or Gemini chat. Sometimes an AI replies to the message instead of showing the original.", "recv.write": "Write my own secret letter", "cut.h": "The letter came in cut off", "cut.msg": "Ask the sender to send the link again with “Copy link”. The link may have been cut off along the way.",
 "honest": "This is a game, not encryption. Anyone with the link can open it, and anyone who knows hexadecimal can decode it. Each AI decodes it differently, so it may fail. Please don't put passwords or personal details in.",
 "inlang": "en",
}
def upd(path, new):
    s = (ROOT / path).read_text(encoding="utf-8")
    keep = re.search(rf"## {re.escape(P)}og\n.*?\n\n", s, flags=re.S).group(0)
    s = re.sub(rf"## {re.escape(P)}(?!og\n)[\w.]+\n.*?\n\n", "", s, flags=re.S)
    block = "".join(f"## {P}{k}\n{v}\n\n" for k, v in new.items())
    s = s.replace("## test/wrong-keys.og\n", block + "## test/wrong-keys.og\n", 1)
    (ROOT / path).write_text(s, encoding="utf-8")
upd("_lang/ko.txt", KO); upd("_lang/en.txt", EN)
print("ok")
