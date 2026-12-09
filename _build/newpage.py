"""새 페이지 뼈대 만들기 (본문은 따로 채운다).
사용: python3 _build/newpage.py <파일경로> "<제목>" "<설명>" <메뉴칸> "<길 표시>" <본문파일>
예:   python3 _build/newpage.py _src/shop/new.html "새 상품" "설명" shop "상점=/shop/, 새 상품" body.html
그다음 python3 _build/extract.py _src/shop/new.html 로 글을 _lang/ko.txt 로 빼고, en.txt 에 영어를 적는다.
"""
import sys, pathlib
HEAD = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://monglebee-works.github.io/{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="몽글비제작소">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="https://monglebee-works.github.io/{url}">
<meta property="og:image" content="https://monglebee-works.github.io/img/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="mg-section" content="{sec}">
<meta name="mg-crumbs" content="{crumbs}">
<link rel="icon" href="/img/jellybee.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hahmlet:wght@800&amp;family=Gowun+Dodum&amp;display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<!--#header--><!--/header-->
<main id="main">
{body}
</main>
<!--#footer--><!--/footer-->
{tail}</body>
</html>
"""
def make(path, title, desc, sec, crumbs, body, tail=""):
    url = path.replace("_src/", "", 1).replace("index.html", "")
    p = pathlib.Path(path); p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(HEAD.format(title=title, desc=desc, url=url, sec=sec, crumbs=crumbs, body=body.strip("\n"), tail=tail), encoding="utf-8")

if __name__ == "__main__":
    a = sys.argv[1:]
    make(a[0], a[1], a[2], a[3], a[4], pathlib.Path(a[5]).read_text(encoding="utf-8"))
