"""임원 여섯·손님·젤리비: 몸 모양, 머리, 든 물건이 모두 다르다."""
from draw import *
EYE=hx('2c2440')
def base(w=42,h=54): return Art(w,h,w//2,h-3)
def wings(s,cx,cy):
    for dx in (-11,11): s.ball(cx+dx,cy,6,8,ramp('8fc4e8','a9d6f2','c5e6f8','def3fc','ffffff'))
def feet(s,cx,y,c): s.ball(cx-5,y,4,2.6,c,hi=3); s.ball(cx+5,y,4,2.6,c,hi=3)
def eyes(s,cx,cy,d=4,h=3,c=EYE):
    for x in (cx-d,cx+d-1): s.rect(x,cy,2,h,c); s.dot(x+1,cy,(255,255,255))
def blush(s,cx,cy,d=7,c=hx('f29aa0')):
    for x in (cx-d-1,cx+d-1): s.rect(x,cy,2,1,c)
def smile(s,cx,cy): s.dot(cx-1,cy,EYE); s.dot(cx,cy,EYE)
def vp(b=0):   # 콩콩이 부사장: 키 큰 완두콩 + 새싹 + 남색 망토 + 확인판
    s=base(); y=50; feet(s,20,y-1,'wood')
    for k in range(17): s.rect(20-8-k*.35,y-20+k,17+k*.7,1,R['slate'][1 if k%5 else 0])
    s.ball(20,y-11,8,10,'honey'); s.ball(20,y-28+b,11,13,'leaf',lo=1)
    s.line(20,y-41+b,20,y-45+b,R['leaf'][0],1); s.ball(16.5,y-46+b+1,4,2.2,'leaf',lo=2); s.ball(24,y-46+b,4,2.4,'leaf',lo=2)
    eyes(s,20,y-28+b,5); blush(s,20,y-24+b,8); smile(s,20,y-23+b)
    s.rect(12,y-19,17,3,R['red'][2]); s.rect(12,y-19,17,1,R['red'][3])
    s.rect(25,y-16,10,13,R['wood'][1]); s.rect(26,y-14,8,10,R['white'][4]); s.rect(28,y-17,4,2,R['honey'][3])
    for j in (0,3,6): s.rect(27,y-13+j,2,1,R['green'][1]); s.rect(30,y-13+j,3,1,R['white'][0])
    return s
def plan(b=0): # 번뜩이: 전구 머리 + 큰 연필
    s=base(); y=50; feet(s,18,y-1,'dark'); s.ball(18,y-9,7,8,'purple')
    s.rect(13,y-19,11,4,R['white'][1]); s.rect(13,y-18,11,1,R['white'][0]); s.rect(13,y-16,11,1,R['white'][0])
    s.ball(18,y-30+b,12,12,ramp('e0962a','f7b733','ffd650','ffec8e','fffbe0'),lo=1,g=True)
    for k in (-4,0,4): s.line(18+k,y-38+b,18+k//2,y-35+b,R["orange"][3])
    eyes(s,18,y-32+b,5); blush(s,18,y-28+b,8); smile(s,18,y-27+b)
    for dx,dy in ((-15,-41),(-17,-33),(13,-43)): s.rect(18+dx,y+dy+b,2,2,R['honey'][3],True)
    for k in range(24): s.rect(30,y-27+k,4,1,R['orange'][3] if k%24<20 else R['cream'][3]); s.dot(30,y-27+k,R['orange'][2])
    s.rect(30,y-30,4,3,R['pink'][2]); s.rect(31,y-3,2,2,R['dark'][0]); s.ball(29,y-12,2.6,2.6,'purple',lo=1)
    return s
def dev(b=0):  # 콕콕이: 네모 화면 머리 로봇 + 노트북
    s=base(); y=50; s.rect(12,y-4,6,4,R['dark'][1]); s.rect(22,y-4,6,4,R['dark'][1])
    s.rect(11,y-17,18,14,R['white'][2]); s.rect(27,y-17,2,14,R['white'][3]); s.rect(11,y-17,2,14,R['white'][1]); s.rect(11,y-5,18,2,R['white'][1])
    s.rect(7,y-37+b,26,19,R['blue'][2]); s.rect(7,y-37+b,26,2,R['blue'][4]); s.rect(31,y-35+b,2,17,R['blue'][3]); s.rect(7,y-20+b,26,2,R['blue'][1])
    s.rect(10,y-33+b,20,12,R['dark'][0]); 
    for x in (14,23): s.rect(x,y-30+b,3,4,hx('8ef0d8'),True)
    s.rect(18,y-24+b,4,1,hx('8ef0d8'),True)
    s.rect(19,y-42+b,2,5,R['white'][1]); s.ball(20,y-43+b,2.6,2.6,'red',g=True)
    s.rect(12,y-12,17,9,R['dark'][2]); s.rect(13,y-11,15,7,hx('d9f3ff')); s.rect(15,y-9,4,1,R['blue'][1]); s.rect(17,y-7,7,1,R['pink'][1]); s.rect(9,y-3,23,2,R['dark'][3])
    return s
def promo(b=0): # 몽몽이: 분홍 솜사탕 머리 + 확성기
    s=base(); y=50; feet(s,17,y-1,'purple'); s.ball(17,y-9,7,8,'white')
    for x,yy,r in ((9,-27,6),(25,-27,6),(12,-34,7),(22,-35,7),(17,-38,6),(17,-27,10)): s.ball(x,y+yy+b,r,r,'pink',lo=1)
    s.ball(17,y-26+b,8,6.5,ramp('f5c4b0','fbd6c4','ffe6d6','fff0e6','fff8f2'),lo=1)
    eyes(s,17,y-28+b,4); blush(s,17,y-24+b,6); s.rect(16,y-23+b,2,2,R['red'][1])
    s.rect(11,y-18,13,3,R['yellow'][3]); s.rect(11,y-16,13,1,R['yellow'][1])
    for k in range(11): hh=2+k*.9; s.rect(25+k,y-15-hh/2,1,hh+1,R['red'][2] if k<8 else R['white'][4]); s.dot(25+k,y-15-hh/2,R['red'][4])
    s.rect(26,y-13,2,4,R['dark'][1])
    return s
def admin(b=0): # 살뜰이: 부엉이 귀 두건 + 동그란 안경 + 장부와 돋보기
    s=base(); y=50; feet(s,20,y-1,'orange')
    for k in range(20): s.rect(20-7-k*.28,y-21+k,15+k*.56,1,R['slate'][2 if k%6 else 1])
    s.ball(20,y-28+b,12,11,'slate',lo=1)
    for d in (-1,1):
        for k in range(7): s.rect(20+d*(6+k*.6)-(2 if d<0 else 1),y-36-k+b,max(1,4-k//2),1,R['slate'][2])
    s.ball(20,y-26+b,9,7.5,ramp('e0b48e','f0cba6','fbe0c2','ffeeda','fff6ea'),lo=1)
    for x in (15,25):
        s.ball(x,y-27+b,4.2,4.2,ramp('a8701e','a8701e','c8882a','e0a43c','f0bc58')); s.ball(x,y-27+b,3,3,ramp('dff2fa','eefaff','ffffff','ffffff','ffffff')); s.rect(x-1,y-28+b,2,3,EYE)
    s.rect(19,y-27+b,2,1,R['honey'][1]); s.rect(19,y-23+b,2,2,R['orange'][2])
    s.rect(7,y-17,12,14,R['red'][1]); s.rect(9,y-17,10,14,R['red'][2]); s.rect(11,y-14,6,3,R['cream'][4]); s.rect(8,y-4,11,1,R['white'][4])
    s.line(31,y-9,34,y-4,R['wood'][1],2); s.ball(29,y-13,5,5,'honey'); s.ball(29,y-13,3.4,3.4,'glass',lo=2)
    return s
def tools(b=0): # 뚝딱이: 땅딸막 + 안전모·수염·앞치마 + 망치
    s=base(); y=50; s.ball(14,y-2,5,3.4,'dark',hi=3); s.ball(24,y-2,5,3.4,'dark',hi=3)
    s.ball(19,y-12,12,10,'blue'); s.rect(12,y-13,15,10,R['wood'][2]); s.rect(12,y-13,15,1,R['wood'][4]); s.rect(16,y-9,7,4,R['wood'][1])
    s.ball(19,y-24+b,10,9,ramp('c98a64','e3aa80','f3c8a0','fddfbe','fff0d8'),lo=1)
    s.ball(19,y-18+b,9,6,ramp('7a4a34','98603f','b87a4e','d39a68','e8ba88'),lo=1); s.rect(17,y-22+b,4,2,hx("e89878"))
    for yy in range(-36,-27):
        w=int(11*(1-((yy+27)/10)**2)**.5); s.rect(19-w,y+yy+b,w*2,1,R['orange'][2]); s.rect(19+w//3,y+yy+b,max(1,w//2),1,R['orange'][3])
    eyes(s,19,y-25+b,4); s.rect(6,y-28+b,26,2,R["orange"][1]); s.rect(17,y-37+b,4,9,R['yellow'][3])
    s.rect(33,y-24,3,21,R['wood'][3]); s.rect(33,y-24,1,21,R['wood'][1]); s.rect(29,y-29,11,7,R['dark'][3]); s.rect(29,y-29,11,2,R['dark'][4]); s.rect(29,y-23,11,1,R['dark'][1]); s.ball(33,y-13,3,3,'blue',lo=1)
    return s
def bee(s,cx,cy,r=7): # 우리 젤리비(서류 배달)
    for dx,dy in ((-4,-8),(5,-8)): s.ball(cx+dx,cy+dy,4,5,ramp('9ccbe8','b9def4','d4eefb','eaf8ff','ffffff'),lo=1)
    s.ball(cx,cy,r+1,r-1,'honey',lo=1,fn=lambda x,y,nx,ny,k: None if False else k)
    a=s.px
    for y in range(int(cy-r),int(cy+r)+1):
        for x in range(int(cx-r-1),int(cx+r+2)):
            if 0<=x<s.w and 0<=y<s.h and a[y,x,3] and (x-cx+20)%6<2 and x<cx+2 and ((x+.5-cx)/(r+1))**2+((y+.5-cy)/(r-1))**2<1: a[y,x,:3]=hx('5a3a32')
    s.rect(cx+3,cy-2,2,3,EYE); s.rect(cx+2,cy+2,2,1,hx('f29a80'))
def guest(b=0):
    s=base(34,42); s.ox=17; y=38; feet(s,17,y-1,'wood'); wings(s,17,y-13)
    s.ball(17,y-10,8,8,'honey',lo=1); s.rect(10,y-10,14,2,hx('6a4636')); s.rect(11,y-6,12,2,hx('6a4636'))
    s.ball(17,y-22+b,10,9,'honey',lo=2); eyes(s,17,y-23+b,4); blush(s,17,y-19+b,7); smile(s,17,y-18+b)
    for d in (-1,1): s.line(17+d*4,y-30+b,17+d*6,y-34+b,hx('6a4636')); s.rect(17+d*6-1,y-36+b,2,2,hx('6a4636'))
    s.rect(12,y-15,11,2,R['red'][2])
    return s
def messenger(): # 편지 든 젤리비
    s=Art(26,28); bee(s,12,11); s.rect(6,18,13,8,R['white'][4]); s.line(6,18,12,22,R['white'][0]); s.line(18,18,12,22,R['white'][0]); s.rect(11,21,3,3,R['red'][2]); return s
def jar():      # 꿀단지 든 젤리비
    s=Art(26,28); bee(s,12,11); s.rect(8,18,10,8,R['honey'][2]); s.rect(8,18,10,2,R['white'][4]); s.rect(15,20,2,6,R['honey'][4]); return s
ALL=dict(vp=vp,plan=plan,dev=dev,promo=promo,admin=admin,tools=tools,guest=guest,bee1=messenger,bee2=jar)
def build(): 
    o={}
    for n,f in ALL.items(): s=f(); s.outline(dark=.45); o['p_'+n]=s
    return o
if __name__=='__main__':
    import sys; W=sum(s.w for s in build().values()); im=Image.new('RGB',(W,50),'#b9dd8a'); x=0
    for s in build().values(): i=s.image(); im.paste(i,(x,50-s.h),i); x+=s.w
    im.resize((W*4,200),0).save(sys.argv[1])
