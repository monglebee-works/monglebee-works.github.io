"""소품과 부서 표지: 전구·화면·확성기·도장·편지·앱 칸·망치. 이름표가 없어도 부서를 알리는 우리 그림."""
from pack import *
def grain(s):
    """새로 그린 매끈한 면에 묶음 그림 같은 두 점짜리 결(불빛·흰 면은 뺌)"""
    y,x=np.mgrid[:s.h,:s.w]; n=hashn(x//2,y//2,11); p=s.px[...,:3].astype(float); m=(s.px[...,3]>0)&~s.glow&(p.min(-1)<215); p[m&(n>.86)]*=.88; p[m&(n<.07)]=np.minimum(255,p[m&(n<.07)]*1.07); s.px[...,:3]=p
def A(f,w,h,ox=None,oy=None,ol=True,dark=.45):
    s=Art(w,h,ox,oy); f(s); grain(s)
    if ol: s.outline(dark=dark)
    return s
# ── 부서 표지(지붕·마당에 얹음) ──
def bulb(s):      # 기획실: 큰 전구
    s.ball(20,18,15,15,ramp('e89a2a','f9bd3a','ffdc5c','fff09a','fffde8'),g=True,lo=1)
    for k in (-5,0,5): s.line(20+k,18,20+k//2,28,hx('e8842a'))
    s.line(15,18,25,18,hx('e8842a')); s.rect(14,32,13,3,R['white'][1]); s.rect(15,35,11,2,R['white'][0]); s.rect(14,37,13,3,R['white'][2]); s.rect(16,40,9,3,R['dark'][2])
def monitor(s):   # 개발실: 큰 화면(코드 줄)
    s.box(-4,-4,0,8,8,12,'dark'); s.wall('R',4,30,10,60,42,solid(R['white'][3])); s.wall('L',-2,30,10,6,42,solid(R['white'][0])); s.top(-2,-30,52,6,60,solid(R['white'][4]))
    s.wall('R',4,27,14,54,35,solid(hx('26365e')),True)
    for i,(x,w,c) in enumerate([(4,16,'8ef0d8'),(10,24,'ffd35c'),(10,14,'f899b6'),(16,20,'9fd8ff'),(10,28,'8ef0d8'),(4,12,'ffd35c')]): s.wall('R',4,27-x,43-i*5,w,2.5,solid(hx(c)),True)
def dish(s):      # 개발실: 접시 안테나
    s.box(-3,-3,0,6,6,10,'stone'); s.ball(20,14,13,11,'white',lx=-.6,ly=.5,lo=1); s.ball(22,12,8,6,'white',lo=0,hi=3); s.line(22,12,31,4,R['dark'][3],2); s.ball(32,4,2.5,2.5,'red',g=True)
def horn(s):      # 홍보실: 큰 확성기
    for k in range(34):
        h=8+k*.95; x=14+k
        for j in range(int(h)):
            t=j/h; y_=int(28-k*.38-h/2+j); c=R['red' if k<27 else 'white'][int(min(4,max(0,3.6-t*3.2+(DITH[(y_>>1)&1][(x>>1)&1]-.375)*.8)))]; s.dot(x,28-k*.38-h/2+j,c)
    s.ball(48,15,6,18,'dark',hi=2); s.ball(48,15,3,9,'yellow',lo=2); s.rect(8,24,7,9,R['dark'][3]); s.rect(8,24,7,2,R['dark'][4]); s.rect(20,32,5,10,R['dark'][2]); s.rect(20,40,10,3,R['dark'][2])
    for a,b,c,d in ((56,6,61,3),(58,15,64,15),(56,25,61,28)): s.line(a,b,c,d,R['yellow'][3],2)
def hammer(s):    # 도구실: 큰 망치와 스패너(모루 위)
    s.box(-12,-9,0,24,18,9,'wood'); s.box(-9,-6,9,18,12,5,'dark'); s.box(-14,-5,14,30,10,7,'dark')
    s.line(34,38,50,8,R['wood'][1],4); s.line(35,37,51,8,R['wood'][3],2)
    for k in range(9): s.line(39+k*.4,4+k*1.0,58+k*.4,13+k*1.0,R['white'][4-min(3,k//2)] if k<8 else R['white'][0],1)
def gear(s):
    import math
    for k in range(10):
        a=k*math.pi/5; s.rect(22+math.cos(a)*16-3,22+math.sin(a)*16-3,7,7,R['orange'][2])
    s.ball(22,22,16,16,'orange',lo=1); s.ball(22,22,7,7,ramp('fff6df','fff6df','eccfaa','d8b294','b98f7a'))
def clock(s):     # 경영관리실: 시계
    s.ball(14,14,13,13,'honey'); s.ball(14,14,10,10,'white',lo=3,g=True); s.line(14,14,14,7,R['dark'][0],2); s.line(14,14,19,16,R['dark'][0],2)
    for x,y in ((14,5),(14,22),(5,14),(22,14)): s.rect(x,y,2,2,R['red'][1])
def stamp(s):     # 경영관리실: 큰 도장 + 확인 종이
    s.top(-24,-18,0,48,36,solid(R['white'][4])); 
    for k in range(4): s.top(-18,-12+k*7,0,18 if k<3 else 12,2,solid(R['slate'][3]))
    s.top(6,-12,0,14,14,solid(R['red'][3])); s.box(-2,-2,0,16,16,6,'red'); s.box(2,2,6,8,8,10,'wood'); p=s.pt(6,6,20); s.ball(p[0],p[1],7,7,'wood')
def ledger(s):    # 경영관리실: 장부 더미
    for i,c in enumerate(('red','slate','green','yellow')): s.box(-12+(i%2)*2,-9,i*6,24,18,5,c); s.wall('R',12+(i%2)*2,8,i*6+1,16,3,solid(R['white'][3]))
def envelope(s,g=False): # 우체국: 큰 편지
    s.wall('R',2,22,0,44,29,solid(R['white'][4])); s.wall('L',-3,22,0,5,29,solid(R['white'][1])); s.top(-3,-22,29,5,44,solid(R['white'][3]))
    a,b,c=s.pt(2,21,28),s.pt(2,0,12),s.pt(2,-21,28); s.line(*a,*b,R['red'][2],2); s.line(*b,*c,R['red'][2],2); s.ball(b[0],b[1],4.5,4.5,'red')
def mailbox(s):   # 우체국: 빨간 우체통
    s.box(-7,-7,0,14,14,3,'dark'); s.box(-6,-6,3,12,12,24,'red'); s.ball(s.ox,s.oy-30,11.5,7,'red',lo=1); s.wall('R',6,4,19,8,2.5,solid(R['dark'][0])); s.wall('R',6,4,8,8,8,solid(R['white'][4])); s.wall('R',6,2,11,4,2,solid(R['red'][2])) 
def phone(s):     # 앱 진열장: 큰 휴대폰 간판
    s.wall('L',-3,18,4,6,62,solid(R['dark'][1])); s.wall('R',3,18,4,36,62,solid(R['dark'][2])); s.top(-3,-18,66,6,36,solid(R['dark'][3])); s.wall('R',3,15,10,30,50,solid(hx('eaf6ff')),True)
    for i,c in enumerate(('pink','yellow','blue','green','purple','orange')): s.wall('R',3,12-(i%2)*13,44-(i//2)*13,10,10,solid(R[c][2]),True); s.wall('R',3,12-(i%2)*13-2,44-(i//2)*13+6,6,2,solid(R[c][4]),True)
    s.box(-5,-20,0,10,40,4,'stone')
def apps(s):      # 앱 진열대: 네모 앱 칸
    s.box(-14,-30,0,28,60,14,'wood')
    for i,c in enumerate(('pink','yellow','blue','green')): s.box(-8,-27+i*14,14,11,11,11,c); s.wall('R',3,-27+i*14+8,18,5,3,solid(R[c][4]))
def kiosk(s,a='pink',b='blue'): # 앱 노점: 네모 앱 칸 위에 줄무늬 차양
    s.box(-14,-32,0,28,64,16,'wood')
    for i,c in enumerate(('yellow',a,'green',b)): s.box(-7,-28+i*15,16,12,12,12,c); s.wall('R',5,-28+i*15+9,20,6,4,solid(R[c][4]))
    for p in (-30,28): s.rect(s.pt(14,p)[0],s.pt(14,p,58)[1],2,58,R['wood'][2])
    for k in range(8): s.quad(s.pt(18,34-k*8.5,48),s.pt(18,34-(k+1)*8.5,48),s.pt(-14,34-k*8.5,66),8.5,30,solid(R['white' if k%2 else a][3])); s.wall('R',18,34-k*8.5,43,8.5,5,solid(R['white' if k%2 else a][2]))
def tuft(s): # 밀 이삭 한 포기: 줄기 다섯과 이삭(빛은 오른쪽)
    for k,(dx,h) in enumerate(((0,13),(3,16),(6,15),(9,12),(-2,10))):
        x=4+dx; c=R['straw']; [s.dot(x+(j>h-4)*(k%2),s.oy-j,c[1+(k>1)+(k>2)] if j<h-4 else c[3+(k>2)]) for j in range(h)]; s.dot(x+1,s.oy-h+2,c[4]); s.dot(x-1,s.oy-h+3,c[2])
def flag(s,c='green'): # 부사장 방: 벌집 깃발
    s.rect(6,2,2,48,R['wood'][1]); s.ball(7,2,2.6,2.6,'honey')
    for k in range(26): d=[0,0,1,1,2,2,1,1][k%8]; s.rect(8+k,5+d,1,17 if k<20 else 17-(k-20)*2,R[c][3 if k%8 in(0,1,2) else 2])
    for x,y in ((13,10),(18,10),(15,15)): s.ball(x+1,y+2,2.4,2.4,'honey',lo=2)
def desk(s):      # 기획실: 생각 칠판
    s.box(-2,-22,0,3,3,30,'wood'); s.box(-2,19,0,3,3,30,'wood'); s.wall('R',1,22,10,44,26,solid(R['wood'][3])); s.wall('R',1,20,12,40,22,solid(R['white'][4]))
    for x,y,c in ((16,25,'yellow'),(5,25,'pink'),(-7,25,'blue'),(12,15,'green'),(-3,15,'orange')): s.wall('R',1,x,y,8,7,solid(R[c][3]))
def board(s):     # 홍보실: 큰 소식판
    s.box(-2,-30,0,4,4,44,'wood'); s.box(-2,26,0,4,4,44,'wood'); s.wall('R',2,32,12,64,36,solid(R['wood'][3])); s.wall('L',-2,32,12,4,36,solid(R['wood'][1])); s.wall('R',2,29,15,58,30,solid(hx('ffe3ec')),True)
    s.wall('R',2,26,20,22,20,solid(R['pink'][2]),True); s.wall('R',2,20,26,10,9,solid(R['yellow'][3]),True)
    for k,w in ((37,26),(31,20),(25,24)): s.wall('R',2,0,k,w,3,solid(R['purple'][2]),True)
# ── 마을 소품 ──
def lamp(s): s.box(-4,-4,0,8,8,4,'stone'); s.rect(s.ox-1,s.oy-42,3,38,R['dark'][2]); s.rect(s.ox+1,s.oy-42,1,38,R['dark'][3]); s.rect(s.ox-5,s.oy-55,11,12,hx('ffe9a0'),True); s.rect(s.ox-5,s.oy-55,3,12,hx('ffd060'),True); s.rect(s.ox-7,s.oy-57,15,2,R['dark'][2]); s.rect(s.ox-4,s.oy-60,9,3,R['dark'][3]); s.rect(s.ox-6,s.oy-43,13,2,R['dark'][2])
def bench(s):
    for d in (-16,13): s.box(-5,d,0,12,3,7,'dark')
    s.box(-6,-18,7,13,36,2,'wood'); s.box(-8,-18,13,2,36,3,'wood'); s.box(-8,-18,18,2,36,3,'wood')
def sign(s):      # 빈 땅: 공사 중 팻말
    s.box(-2,-16,0,3,3,20,'wood'); s.box(-2,13,0,3,3,20,'wood'); s.wall('R',1,20,12,40,16,lambda u,v: np.where((((u+v)//6)%2==0)[:,None],np.array(R['yellow'][3]),np.array(R['dark'][1])),False); s.wall('R',1,17,15,34,10,solid(R['white'][4]))
    for x in (12,4,-4): s.wall('R',1,x,18,5,4,solid(R['dark'][1]))
def stakes(s,n=96):
    for i in range(0,n+1,16):
        for a,b in ((i,0),(0,i),(i,n),(n,i)): s.box(a-1-n/2,b-1-n/2,0,3,3,9,'wood')
    for p,q in (((0,0),(n,0)),((0,0),(0,n)),((n,0),(n,n)),((0,n),(n,n))): s.line(*s.pt(p[0]-n/2,p[1]-n/2,8),*s.pt(q[0]-n/2,q[1]-n/2,8),R['yellow'][3],1)
def hive(s):      # 벌통(마을 표지)
    for k,(w,h) in enumerate(((19,9),(21,10),(19,10),(15,9),(9,7))): y=s.oy-6-k*8; s.ball(s.ox,y,w,h,'honey',fn=lambda x,yy,nx,ny,q: q-(1 if abs(ny)>.75 else 0))
    s.ball(s.ox+5,s.oy-12,5,6,ramp('5f3b34','5f3b34','6d4638','6d4638','7a5040'))
def fountain(s):
    import math
    def ring(rx,h,c,t):
        for y in range(-int(rx/2)-1,int(rx/2)+2):
            for x in range(-int(rx),int(rx)+1):
                if (x/rx)**2+(y/(rx/2))**2<1: 
                    for k in range(h): s.dot(s.ox+x,s.oy-rx/2+y-k,R[c][int(max(0,min(4,2+x/rx*2)))])
        for y in range(-int(rx/2)-1,int(rx/2)+2):
            for x in range(-int(rx),int(rx)+1):
                d=(x/rx)**2+(y/(rx/2))**2
                if d<1: s.dot(s.ox+x,s.oy-rx/2+y-h,R['stone'][4 if d>.72 else 1] if d>.68 else hx(['7cc8f0','9bd9f7','63b6e8'][int(hashn(np.array([x/5.]),np.array([y/2.]))[0]*2.99)]))
    ring(46,10,'stone',4); s2=s.oy; s.rect(s.ox-5,s.oy-50,10,20,R['stone'][2]); s.rect(s.ox+1,s.oy-50,4,20,R['stone'][3]); o=s.oy; s.oy=o-34; ring(20,5,'stone',4); s.oy=o
    for k in range(-14,15,4):
        for j in range(0,20): s.dot(s.ox+k+(k/14)*j*.5,s.oy-52+j*1.3,hx('d8f3ff' if j%3 else 'ffffff'))
    s.ball(s.ox,s.oy-60,4,8,'glass',lo=2)
def bridge(s,L=120,W=44,up=12):
    for i in range(L):
        t=i/L; z=up*4*t*(1-t); x=s.ox+(i-L/2); 
        p=s.pt(i-L/2,W/2,z); q=s.pt(i-L/2,-W/2,z); n=int(q[0]-p[0])
        for k in range(n): s.dot(p[0]+k,p[1]+(q[1]-p[1])*k/n,R['wood'][3 if i%6>1 else 1]); s.dot(p[0]+k,p[1]+(q[1]-p[1])*k/n+1,R['wood'][3 if i%6>1 else 1])
        for k in range(5): s.dot(p[0],p[1]+k,R['wood'][1])
    for b in (-W/2,W/2):
        for i in range(L):
            t=i/(L-1); z=up*4*t*(1-t); p=s.pt(i-L/2,b,z+13); s.rect(p[0],p[1],1,3,R['wood'][4 if b>0 else 3])
            if i%20==2 or i==L-3: s.rect(p[0]-1,p[1]-3,4,17,R['wood'][2]); s.rect(p[0]+1,p[1]-3,2,17,R['wood'][3])
def flowers(s,cols,n=26,seed=1,rx=24,ry=10):
    r=np.random.RandomState(seed); pts=[]
    while len(pts)<n:
        x,y=r.uniform(-1,1,2)
        if x*x+y*y<1: pts.append((y,x))
    for y,x in sorted(pts):
        X,Y=s.ox+x*rx,s.oy-ry-2+y*ry; s.rect(X-2,Y+1,6,3,R['leaf'][1+int(r.rand()*2)]); s.rect(X-1,Y-1,5,3,R['leaf'][2]); c=R[cols[r.randint(len(cols))]]; s.rect(X,Y-5,3,4,c[2]); s.rect(X-1,Y-4,5,2,c[3]); s.dot(X+1,Y-3,hx('fff3b0')); s.dot(X+2,Y-5,c[4])
def hedge(s,L=40):
    for i in range(0,L,7): p=s.pt(i-L/2,0,5); s.ball(p[0],p[1],7,7,'leaf')
def smoke(s):
    for x,y,r in ((8,30,5),(11,21,6),(8,11,7),(14,4,4)): s.ball(x,y,r,r*.8,'white',lo=2)
def common():
    o={}
    o['lamp']=A(lamp,24,64); o['bench']=A(bench,64,56,oy=36); o['sign']=A(sign,56,50,oy=38); o['plot']=A(stakes,200,116,oy=62,ol=False); o['hive']=A(hive,54,56); o['fountain']=A(fountain,100,72)
    o['bridge']=A(bridge,200,140,oy=78); b=Art(200,140); b.px=o['bridge'].px[:,::-1].copy(); b.glow=o['bridge'].glow[:,::-1]; o['bridge2']=b
    for i,c in enumerate((['pink','white'],['yellow','orange'],['purple','blue'],['red','pink','yellow'])): o['fl%d'%i]=A(lambda s:flowers(s,c,30,i+3),60,32,ol=False); o['fs%d'%i]=A(lambda s:flowers(s,c,7,i+9,10,5),30,20,ol=False)
    o['mailbox']=A(mailbox,34,46); o['board']=A(board,84,84,oy=62); o['idea']=A(desk,66,66,oy=48); o['anvil']=A(hammer,72,56,ox=30,oy=42); o['apps']=A(apps,100,72,oy=42); o['ledger']=A(ledger,50,52,oy=38); o['stamp']=A(stamp,96,64,oy=38); o['smoke']=A(smoke,24,38,ol=False); o['tuft']=A(tuft,18,20,8,19,dark=.6)
    F=bright(load('raw/furn/furnitureandwalls.png'),{},1.12)
    for n,(x0,y0,x1,y1) in dict(well=(12,505,52,570),cart=(160,452,222,502),barrel=(193,62,223,95),crates=(63,515,97,544),pot=(255,390,290,441)).items(): o[n]=arr(F[y0:y1,x0:x1])
    o['well']=arr(bright(F[505:570,12:52],{},1.5))
    for n,f in dict(oak='x/citysim/oaktree.png',fir='x/citysim/firtree.png',pine='x/citysim/pinetree.png').items(): o[n]=arr(green(load(f)))
    o['oak2']=arr(green(load('x/citysim/oaktree.png'),(1.12,1.0,.95))); src=key_bg(load('raw/yar/iso-64x64-outside.png')); y=lambda x0,y0,x1,y1,g=True: arr((green if g else bright)(src[y0:y1,x0:x1]))
    # 벚꽃: 참나무 잎을 분홍 색띠로
    b=green(load('x/citysim/oaktree.png')); L=ramp('2f7d55','45994f','68b64c','94d457','c9ee80').astype(int); Pk=ramp('cf6f9b','ea8db2','f9aecb','ffcde0','ffeaf2')
    for k in range(5): b[(b[...,:3]==np.clip(L[k],0,255)).all(-1),:3]=Pk[k]
    o['cherry']=arr(b)
    o['bush1']=y(512,768,576,832); o['bush2']=y(576,768,640,832); o['fir1']=y(128,768,192,896); o['tall']=y(0,704,64,768); o['fern']=y(64,768,128,832)
    o['rock1']=y(0,320,64,384,False); o['rock2']=y(384,384,448,448,False); o['rock3']=y(128,320,192,384,False); o['rock4']=y(0,448,60,512,False)
    o['wheat']=arr(bright(load('x/citysim/crops.png'),{},1.1))
    return o
def arr(im,g=None):
    r,b=trim(im); s=Art(r.shape[1],r.shape[0]); s.px=r.copy(); s.glow=np.zeros(r.shape[:2],bool) if g is None else g[b[0]:b[1],b[2]:b[3]]; return s
def sheet(o,path,W=1500,z=1):
    S=Image.new('RGB',(W,3000),'#b9dd8a'); x=y=h=0
    for n,s in o.items():
        i=s.image(); i=i.resize((i.width*z,i.height*z),0)
        if x+i.width>W: x=0;y+=h+4;h=0
        S.paste(i,(x,y),i); x+=i.width+6; h=max(h,i.height)
    S.crop((0,0,W,y+h)).save(path)
if __name__=='__main__':
    o=common()
    for n,(f,w,h,ox,oy) in dict(bulb=(bulb,42,46,0,0),monitor=(monitor,84,96,None,74),dish=(dish,40,42,None,36),horn=(horn,68,46,0,0),gear=(gear,46,46,0,0),clock=(clock,30,30,0,0),envelope=(envelope,60,66,None,50),phone=(phone,64,110,None,88),flag=(flag,40,54,0,0)).items(): o[n]=A(f,w,h,ox,oy)
    sheet(o,sys.argv[1] if len(sys.argv)>1 else 'x.png')
