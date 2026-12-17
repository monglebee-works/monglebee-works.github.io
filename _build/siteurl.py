"""사이트 주소는 여기 한 곳. 틀(_src)과 글(_lang)에는 {{SITE}}(https 까지)·{{HOST}}(화면에 찍는 주소)로 적는다.
직접 적은 곳(빌드를 안 거치는 파일): play/toy-share.js, test/test-core.js, mg-kakao.js, play/<장난감>/index.html 의 카드 주소, village/.
주소를 바꾸면 seo_check.py 가 남은 곳을 찾아 준다."""
SITE = "https://monglebee.com"
HOST = SITE.split("//")[1]
OLD_HOST = "monglebee-works.github.io"   # 예전 주소. 남아 있으면 seo_check.py 가 알린다(저장소·내려받기 주소는 괜찮음)


def put(s):
    return s.replace("{{SITE}}", SITE).replace("{{HOST}}", HOST)
