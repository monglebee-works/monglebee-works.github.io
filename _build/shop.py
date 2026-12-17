"""_src/shop/products.json 한 파일에서 상점의 「지금 살 수 있어요」 칸과 첫 화면 작은 칸을 만든다. build.py 가 부른다.
- 새 상품: products.json 에 한 덩이만 더하고 python3 _build/build.py.
- 고정 글(단추·단추 옆 글·「파는 곳」 이름표)은 _lang/*.txt 의 shop.023~ 열쇠.
"""
import html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
E = html.escape


def load():
    return json.loads((ROOT / "_src" / "shop" / "products.json").read_text(encoding="utf-8"))["products"]


def pick(v, lang):
    return v.get(lang) or v.get("en") or v.get("ko") or ""


def _sample(p, lang, full=True):
    """PDF 견본: 실제 글자(견본 글은 한국어 그대로라 lang="ko"). full=False 는 첫 화면용으로 제목 한 줄만."""
    m = p["sample"]
    body = f'<p class="s-head">{E(m["head"])}</p><p class="s-body">{E(m["body"])}</p>' if full else ""
    return (f'<figure class="sample"><figcaption>{E(pick(m["label"], lang))}</figcaption>'
            f'<div class="paper" lang="ko"><p class="s-title">{E(m["title"])}</p>{body}</div></figure>')


def _btn(p, d, cls="btn"):
    return f'<a class="{cls}" href="{E(p["url"])}" target="_blank" rel="noopener">{d["shop.024"]}<span class="visually-hidden"> ({d["shop.028"]})</span></a>'


def grid(products, lang, d):
    out = []
    for p in products:
        out.append(
            f'<li class="buy-card accent-honey">'
            f'{_sample(p, lang)}'
            f'<div class="info"><h3>{E(pick(p["name"], lang))}</h3>'
            f'<p class="price">{E(pick(p["price"], lang))}</p>'
            f'<p>{E(pick(p["line"], lang))}</p>'
            f'<dl><dt>{d["shop.026"]}</dt><dd>{E(pick(p["seller"], lang))}</dd>'
            f'<dt>{d["shop.027"]}</dt><dd>{E(pick(p["language"], lang))}</dd></dl>'
            f'<div class="actions">{_btn(p, d)}<p class="note">{d["shop.025"]}</p></div></div></li>')
    return '<ul class="buy-now">' + "".join(out) + "</ul>"


def mini(products, lang, d):
    """첫 화면 오른쪽 칸: 맨 앞 상품의 작은 판."""
    p = products[0]
    return (f'<aside class="side-box accent-honey" aria-labelledby="shop-title">'
            f'{_sample(p, lang, False)}'
            f'<h3 id="shop-title">{E(pick(p["name"], lang))}</h3>'
            f'<p class="what">{E(pick(p["short"], lang))}</p>'
            f'<p class="price">{E(pick(p["price"], lang))}</p>'
            f'{_btn(p, d, "btn paper")}<p class="note">{d["shop.025"]}</p></aside>')
