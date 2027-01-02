"""맥 저장장치 노트 글을 원고에서 다시 가져와 만들고 글자를 견준다: python3 _build/mac_storage.py <원고 폴더>
2-읽히는제품의차이 폴더면 고르는 글(29일), 3-상태가보이는케이스 폴더면 케이스 두 글(30일), 4-커넥트로보는법 폴더면 커넥트 글(1월 2일), 그 밖에 글.md 가 있으면 수명 글(27일), 한국어.md·영어.md 가 있으면 포트 속도 두 글(28일). 그림은 그림/ 안.
가져오기(글자 그대로, 그림 이름만 영문으로) → build.py → 사이트맵 되돌리기 → 만든 쪽의 글자가 원고와 같은지 → test_tech.py. 공개 날짜는 DAY."""
import html, pathlib, re, shutil, subprocess, sys
import tech

HERE = pathlib.Path(sys.argv[1]).expanduser()
if HERE.resolve().name == "2-읽히는제품의차이": DAY, SLUG, todo = "2026-12-29", "usb-c-ssd-health-on-mac", [("글.md", "")]
elif HERE.resolve().name == "3-상태가보이는케이스": DAY, SLUG, todo = "2026-12-30", "mac-ready-ssd-enclosure", [("한국어.md", ""), ("영어.md", "en")]
elif HERE.resolve().name == "4-커넥트로보는법": DAY, SLUG, todo = "2027-01-02", "diskone-connect-external-ssd", [("글.md", "")]
elif (HERE / "글.md").exists(): DAY, SLUG, todo = "2026-12-27", "mac-external-ssd-health", [("글.md", "")]
else: DAY, SLUG, todo = "2026-12-28", "mac-port-speed", [("한국어.md", ""), ("영어.md", "en")]
IMG = {"01-커넥트-첫-화면.png": "mac-storage-connect-first-ko.png", "02-세-단계와-할-일.png": "mac-storage-connect-steps-ko.png",
       "01-다섯가지와-세단계-한국어.png": "mac-storage-five-things-ko.png", "01-five-things-three-steps-en.png": "mac-storage-five-things-en.png",
       "01-같은-모양-두-길.png": "mac-storage-two-links-ko.png",
       "01-막히는-자리-세-곳.png": "mac-storage-health-path-ko.png",
       "01-맥북네오-두포트-ko.png": "mac-storage-neo-ports-ko.png", "01-mac-mini-front-back-en.png": "mac-storage-mini-ports-en.png",
       "02-맥별-포트속도-ko.png": "mac-storage-port-speeds-ko.png", "02-mac-port-speeds-en.png": "mac-storage-port-speeds-en.png",
       "03-디스크원-속도.png": "mac-storage-diskone-speed.png", "04-디스크원-진단.png": "mac-storage-diskone-health.png", "05-디스크원-포트.png": "mac-storage-diskone-ports.png"}


def read(name):
    """원고 → (제목, 요약, 본문). 맨 위 주석, 태그, 날짜 칸은 뺀다. 모르는 그림이나 덜 채운 【 】 칸이 있으면 멈춘다(그림은 IMG 에 한 줄 더하기)."""
    src = (HERE / name).read_text(encoding="utf-8")
    note, text = re.match(r"(<!--.*?-->)?(.*)", src, re.S).groups()
    if head := re.search(r"^(?:제목|Title): (.+?)\n(?:요약|Summary):\s*(.+?)\n\n(.*)", text, re.S | re.M):
        title, lead, body = head.groups()
        if at := re.search(r"링크 줄\(「(.+?)」 (\d+)번 끝.*\n(.+)", note or ""):   # 28일 글이 들어온 뒤에만 보일 줄
            body, n = re.subn(rf"(^## {re.escape(at[1])}\n(?:(?!^## ).*\n)*?{at[2]}\. .*)", lambda g: g[1] + f" {{{{있으면 mac-port-speed: {at[3].strip()}}}}}", body, flags=re.M)
            assert n == 1, f"{name}: 「{at[1]}」 {at[2]}번을 못 찾아 링크 줄을 못 넣음"
    else:
        title, body = re.search(r"^# (?:제목|Title)\n(.+?)\n+# (?:태그|Tags)\n.*?\n# (?:본문|Body)\n(.*)", text, re.S | re.M).groups()
        lead = " ".join(re.split(r"(?<=\.)\s", body.strip().split("\n\n")[1])[:2])   # 둘째 문단의 첫 두 문장 그대로
    body = re.sub(r"\]\(그림/([^)]+)\)", lambda g: f"]({IMG[g[1]]})", body).strip()
    assert not re.search("[【】]|<!--", title + lead + body), f"{name}: 덜 채운 【 】 칸이나 주석이 본문에 남음"
    return title.strip(), " ".join(lead.split()), body


def letters(s):
    return re.sub(r"\s+", "", s)


def from_md(t):
    """마크다운 표시만 걷은 글자(그림은 설명+파일 이름, 링크는 글+주소)."""
    t = re.sub(r" \{\{있으면 ([\w-]+): (.*?)\}\}", lambda g: g[2] if (tech.DIR / "mac-storage" / f"{g[1]}.md").exists() else "", t)
    t = re.sub(r"^(?:\|[-|]+\||---)$|^(?:#+|-|\d+\.) ", "", t, flags=re.M)
    return letters(re.sub(r"!?\[(.*?)\]\((.*?)\)", r"\1\2", t).replace("<br>", "").replace("|", "").replace("*", ""))


def from_page(s):
    s = re.search(r"</time></header>(.*?)</article>", s, re.S)[1]
    s = re.sub(r'<a href="([^"]*)" rel="noopener">(.*?)</a>', lambda m: m[2] if m[1] == m[2] else m[2] + m[1], s)
    return letters(html.unescape(re.sub(r"<[^>]+>", "", re.sub(r'<img src="/tech/img/(.*?)" alt="(.*?)">', r"\2\1", s))))


for name, sub in todo:
    title, lead, body = read(name)
    pics = re.findall(r"\]\(([\w-]+\.png)\)", body)
    f = tech.DIR / "mac-storage" / sub / f"{SLUG}.md"; f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(f"---\n날짜: {DAY}\n제목: {title}\n요약: {lead}\n그림: {pics[0]}\n---\n\n{body}\n", encoding="utf-8")
    for old, new in IMG.items():
        if new in pics: shutil.copyfile(HERE / "그림" / old, tech.ROOT / "tech" / "img" / new)
run = lambda *a: subprocess.run(a, cwd=tech.ROOT, check=True)
run(sys.executable, "_build/build.py")
run("git", "checkout", "HEAD", "--", "sitemap.xml", "sitemap-core.xml")
for name, sub in todo:
    title, _, body = read(name)
    s = (tech.ROOT / sub / "tech/mac-storage" / SLUG / "index.html").read_text(encoding="utf-8")
    assert f"<h1>{html.escape(title)}</h1>" in s, f"{name}: 제목이 다름"
    a, b = from_md(body), from_page(s)
    at = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
    assert a == b, f"{name}: 원고와 다름\n원고 {a[at-20:at+40]}\n만든 쪽 {b[at-20:at+40]}"
    print(f"{name}: 만든 쪽과 글자 {len(a)}자 같음")
run(sys.executable, "_build/test_tech.py")
