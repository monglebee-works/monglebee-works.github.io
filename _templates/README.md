# 새 페이지 만드는 틀

| 만들 것 | 복사할 파일 | 바꿀 곳 |
|---|---|---|
| 새 앱 소개 | `app.html` → `apps/<이름>.html` | `<title>`, 설명, `mg-crumbs`, 본문 글·그림·링크 |
| 새 소식 글 | `post.html` → `notice/<이름>.html` | 날짜, 제목, 본문. 그리고 `notice/index.html` 목록에 한 줄 추가 |
| 새 상품 | `product.html` → `shop/<이름>.html` | 상품 이름·그림·값. 그리고 `shop/index.html`에 `li.product` 한 칸 추가 |

복사한 뒤 `python3 _build/build.py`를 한 번 돌리면 머리글·길 표시·바닥글이 들어간다.
앱 목록(`apps/index.html`)과 홈 진열장에는 `article.shelf-item` 하나를 복사해 넣는다.
영어판: `_parts/header.en.html`, `menu.en.html`, `footer.en.html`을 만들고 `/en/` 아래 페이지에 `<html lang="en">`을 쓰면 된다.
