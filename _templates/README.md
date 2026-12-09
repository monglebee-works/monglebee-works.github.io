# 새 페이지 만드는 틀

| 만들 것 | 복사할 파일 | 바꿀 곳 |
|---|---|---|
| 새 앱 소개 | `app.html` → `_src/apps/<이름>.html` | `<title>`, 설명, `mg-crumbs`, 본문 글·그림·링크 |
| 새 소식 글 | `post.html` → `_src/notice/<이름>.html` | 날짜, 제목, 본문. 그리고 `_src/notice/index.html` 목록에 한 줄 추가 |
| 새 상품 | `product.html` → `_src/shop/<이름>.html` | 상품 이름·그림·값. 그리고 `_src/shop/index.html`에 `li.product` 한 칸 추가 |

복사해 한국어로 고친 뒤 `python3 _build/extract.py _src/<새 파일>` → 글이 `_lang/ko.txt`로 빠진다. 같은 열쇠로 `_lang/en.txt`에 영어를 적고 `python3 _build/build.py`를 돌리면 두 언어 페이지와 머리글·길 표시·바닥글이 들어간다.
앱 목록(`apps/index.html`)은 `_src/apps.json` 에 앱 한 줄만 더하면 카드·소개 페이지·sitemap 이 build.py 로 같이 생긴다. (홈 진열장은 `article.shelf-item` 복사)
(이 틀 파일은 한국어 견본이다. `_src/` 쪽에는 열쇠로 바뀐 판이 들어간다.)
