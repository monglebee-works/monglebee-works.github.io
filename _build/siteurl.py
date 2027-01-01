"""사이트 주소는 여기 한 곳. 틀(_src)과 글(_lang)에는 {{SITE}}(https 까지)·{{HOST}}(화면에 찍는 주소)로 적는다.
직접 적은 곳(빌드를 안 거치는 파일): play/toy-share.js, test/test-core.js, mg-kakao.js, play/<장난감>/index.html 의 카드 주소, village/.
주소를 바꾸면 seo_check.py 가 남은 곳을 찾아 준다."""
SITE = "https://monglebee.com"
HOST = SITE.split("//")[1]
OLD_HOST = "monglebee-works.github.io"   # 예전 주소. 남아 있으면 seo_check.py 가 알린다(저장소·내려받기 주소는 괜찮음)


# 옛 주소로 들어온 손님을 같은 쪽의 새 주소로 보낸다(깃허브 페이지는 서버 넘기기를 못 해서 쪽마다 한 줄). 모든 쪽 <head> 맨 앞.
MOVE = f'<script>if(location.hostname==="{OLD_HOST}")location.replace("{SITE}"+location.pathname+location.search+location.hash)</script>'

# 맨 아래 「© 2027」의 해를 해가 바뀌면 올해(한국 시각)로 보인다. 적힌 해보다 작아지지 않고, 스크립트가 꺼져 있으면 적힌 해 그대로. seo.py 가 MOVE 바로 뒤에 끼운다
YEAR = '<script>addEventListener("DOMContentLoaded",function(){var y=new Date(Date.now()+324e5).getUTCFullYear();document.querySelectorAll(".foot-bottom,footer").forEach(function(f){f.childNodes.forEach(function(t){if(t.nodeType===3)t.data=t.data.replace(/© (\\d{4})(?= (몽글비|Monglebee))/,function(m,n){return"© "+Math.max(n,y)})})})})</script>'


def put(s):
    return s.replace("{{SITE}}", SITE).replace("{{HOST}}", HOST)
