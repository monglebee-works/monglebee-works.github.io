"""옛 주소(깃허브 페이지)가 읽는 가지 old-address 를 main 에서 만들어 올린다. ~/.monglebee-deploy/deploy.sh 가 끝날 때마다 부른다.
- 화면 쪽(html)만 새 주소의 같은 쪽으로 0초에 넘기는 짧은 쪽으로 바꾼다. 나머지 파일(appcast.xml, json, 그림)은 main 과 같은 것 그대로.
- main 그대로 두는 html: 소유 확인 쪽(canonical 없음), 404 둘(새 주소에서 200 이 아님. main 에 있는 MOVE 한 줄이 같은 길로 넘긴다), 밑줄 폴더.
- 바뀐 것이 없으면 올리지 않는다. 제 클론·제 자물쇠를 쓰고 뒤로 빠져 돌아서 새 주소 올리기에 영향을 주지 않는다.
사용: old_address.py(뒤에서 만들어 올림) | --here(앞에서) | --dry(앞에서, 푸시 안 함) | --test(스스로 확인)     시험용 환경값: H REPO
"""
import fcntl, html, os, pathlib, re, signal, subprocess, sys, time
from siteurl import SITE

H = pathlib.Path(os.environ.get("H") or pathlib.Path.home() / ".monglebee-deploy")
REPO = os.environ.get("REPO") or "https://github.com/monglebee-works/monglebee-works.github.io.git"
BRANCH, KEEP = "old-address", {"404.html", "en/404.html"}
WHO = "Monglebee Works <362785350+monglebee-works@users.noreply.github.com>"
ORCA = "/Applications/Orca.app/Contents/Resources/bin/orca"


def short(rel, s):
    """넘기는 짧은 쪽. 넘기지 않을 쪽이면 None."""
    can = re.search(r'<link rel="canonical" href="([^"]+)"', s)
    if rel in KEEP or not can or not can[1].startswith(SITE + "/"):
        return None
    url = can[1]   # 사이트 안에서 또 옮긴 쪽(lab/class)은 마지막 자리로 바로 간다
    lang = re.search(r'<html[^>]*\blang="([^"]+)"', s)
    title = re.search(r"<title>(.*?)</title>", s, re.S)[1].strip()
    card = "\n".join(re.findall(r'<meta (?:name="(?:description|twitter:card)"|property="og:[^"]+") content="[^"]*">', s))   # 이미 퍼진 옛 링크의 미리보기 카드
    # ?·# 값이 있으면 스크립트가 넘기고 뒤를 주석으로 덮어 meta 가 값을 지운 주소로 다시 넘기지 못하게 한다. 없으면 meta 만 쓴다(구글·네이버가 읽는 길)
    return f"""<!DOCTYPE html>
<html lang="{lang[1] if lang else 'ko'}">
<head>
<meta charset="utf-8">
<script>if(location.search||location.hash){{location.replace("{url}"+location.search+location.hash);document.write("<\\!--")}}</script>
<meta http-equiv="refresh" content="0; url={url}">
<link rel="canonical" href="{url}">
<title>{title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
{card}
</head>
<body><p>{title}</p><p><a href="{url}">{url}</a></p></body>
</html>
"""


def git(*a, **k):
    return subprocess.run(["git", "-C", str(H / "old-address.git"), *a], check=True, stdout=subprocess.PIPE, timeout=200, **k).stdout


def build():
    """main 으로 가지를 만들어 (커밋, 바뀌었나, main, 넘기는 쪽 수)를 돌려준다."""
    if not (H / "old-address.git").exists():
        subprocess.run(["git", "init", "-q", "--bare", str(H / "old-address.git")], check=True)
    git("fetch", "-q", "--depth", "1", "--prune", REPO, "+refs/heads/main:refs/remotes/origin/main", f"+refs/heads/{BRANCH}*:refs/remotes/origin/{BRANCH}*")
    main = git("rev-parse", "refs/remotes/origin/main").decode().strip()
    old = git("for-each-ref", "--format=%(objectname)", f"refs/remotes/origin/{BRANCH}").decode().strip()
    files = [r for r in git("ls-tree", "-r", "-z", "--name-only", main).decode().split("\0") if r.endswith(".html") and r[0] not in "_."]
    out, n = [], 0
    for rel in files:
        page = short(rel, git("cat-file", "blob", f"{main}:{rel}").decode())
        if page:
            b = page.encode(); n += 1
            out.append(f"M 100644 inline {rel}\ndata {len(b)}\n".encode() + b + b"\n")
    assert n > 300, f"넘기는 쪽이 {n}개뿐"   # 틀이 바뀌어 canonical 을 못 읽으면 올리지 않는다
    msg = f"옛 주소 넘김: main {main[:7]}".encode()
    tree = git("rev-parse", main + "^{tree}").decode().strip()
    head = f"commit refs/heads/{BRANCH}\ncommitter {WHO} {int(time.time())} +0900\ndata {len(msg)}\n".encode() + msg + f"\nfrom {old or main}\nM 040000 {tree} \n".encode()
    git("fast-import", "--quiet", "--force", input=head + b"".join(out))
    new = git("rev-parse", f"refs/heads/{BRANCH}").decode().strip()
    return new, not old or git("rev-parse", old + "^{tree}") != git("rev-parse", new + "^{tree}"), main, n


def main(push):
    signal.alarm(300)
    lock = open(H / "old-address.lock", "w"); fcntl.flock(lock, fcntl.LOCK_EX)
    log = lambda s: print(time.strftime("%m/%d %H:%M:%S"), "[옛 주소]", s, flush=True)
    fails = H / "old-address.fails"
    try:
        new, changed, src, n = build()
        if changed and push:
            env = dict(os.environ, GIT_TERMINAL_PROMPT="0", PATH=f"{pathlib.Path.home()}/.local/bin:{os.environ['PATH']}")
            env["GH_PUSH_TOKEN"] = subprocess.run(["gh", "auth", "token", "--user", "monglebee-works"], env=env, check=True, stdout=subprocess.PIPE, text=True, timeout=30).stdout.strip()
            git("-c", "credential.helper=", "-c", 'credential.helper=!f(){ echo username=x-access-token; echo "password=$GH_PUSH_TOKEN"; };f', "push", "-q", REPO, f"{new}:refs/heads/{BRANCH}", env=env)
        log(f"{'올림' if changed and push else '만들기만' if changed else '바뀐 것 없음'} {new[:7]} (main {src[:7]}, 넘기는 쪽 {n})")
        fails.write_text("0")
    except Exception as e:
        k = int(fails.read_text() or 0) + 1 if fails.exists() else 1
        fails.write_text(str(k)); log(f"실패({k}번째 연속): {type(e).__name__} {str(e)[:200]}")
        if k == 2 and push and (H / "alert_to").exists():
            subprocess.run([ORCA, "orchestration", "send", "--to", (H / "alert_to").read_text().strip(), "--type", "question", "--subject", "옛 주소 올리기 두 번 연속 실패",
                            "--body", f"monglebee-works.github.io 가지(old-address) 올리기가 두 번 연속 실패했어요. 디스크원 업데이트 목록도 이 가지로 나갑니다. 기록: {H}/old-address.log"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=30)
        sys.exit(1)


def away():
    """부른 쪽이 끝나도(launchd 는 같은 묶음을 정리한다) 살아 있게 완전히 떨어져 나간다. 부른 쪽의 자물쇠도 물고 있지 않게 닫는다."""
    if pid := os.fork():
        os.waitpid(pid, 0); os._exit(0)
    os.setsid()
    if os.fork(): os._exit(0)
    os.closerange(3, 256)
    f = os.open(H / "old-address.log", os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o644)
    os.dup2(os.open(os.devnull, os.O_RDONLY), 0); os.dup2(f, 1); os.dup2(f, 2)


if __name__ == "__main__":
    if "--test" in sys.argv:
        page = '<html lang="en"><head><link rel="canonical" href="%s"><title>A &amp; B</title><meta name="robots" content="noindex"><meta property="og:title" content="t"></head>'
        s = short("en/x/index.html", page % (SITE + "/en/x/"))
        assert f'content="0; url={SITE}/en/x/"' in s and 'lang="en"' in s and "A &amp; B" in s and "og:title" in s and "noindex" not in s
        assert short("404.html", page % (SITE + "/404.html")) is None and short("g.html", "google-site-verification: g") is None
        print("old_address.py 스스로 확인 통과"); sys.exit()
    here = {"--here", "--dry"} & set(sys.argv)
    if not here: away()
    main("--dry" not in sys.argv)
