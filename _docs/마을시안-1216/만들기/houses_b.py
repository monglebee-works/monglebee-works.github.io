"""B안 호수 마을: 흰 회벽과 밝은 지붕. 집 덩어리 자체가 부서를 닮음(모두 우리 그림, 벽·기와 무늬는 묶음 결에 맞춤)"""
from build import *
def N(f,w,h,ox,oy,dark=.5,anchor=None):
    s=Art(w,h,ox,oy); f(s); grain(s); s.outline(dark=dark); s.anchor=anchor or (ox,oy+1); return s
PL=lambda L,H,k,**q: plaster('white' if q.pop('w',0) else 'cream',k,L,H,**q)
def base(s,a,b,A,B,H,kL=2,kR=3.2,h0=0,found=8,timber='wood',post=0,c='cream'):
    s.wall('L',a,b+B,h0,A,H,plaster(c,kL,A,H,timber,1,post)); s.wall('R',a+A,b+B,h0,B,H,plaster(c,kR,B,H,timber,2,post))
    if found: s.wall('L',a-1,b+B+1,h0,A+2,found,brick('stone',1.5,11,5)); s.wall('R',a+A+1,b+B+1,h0,B+2,found,brick('stone',3,11,5))
def tools(s): # 톱니 지붕 공방 + 큰 굴뚝 + 톱니바퀴 벽
    a,b,A,B=-44,-34,88,68; chimney(s,a+4,b+6,40,64,'red',13); base(s,a,b,A,B,42,post=0)
    for i in range(3): # 톱니 지붕: 세 번 꺾임
        w=A/3; x=a+i*w
        def shp(u,v,w=w):
            o=plaster('cream',2.2,w,26)(u,v); o[v>26*(1-u/w)]=np.nan; return o
        s.wall('L',x,b+B,42,w,26,shp)
        s.quad(s.pt(x+w+2,b+B+3,41),s.pt(x+w+2,b-3,41),s.pt(x,b+B+3,68),B+6,32,tiles('orange',3)); s.line(*s.pt(x,b+B+3,68),*s.pt(x,b-3,68),R['orange'][4],2); s.line(*s.pt(x,b+B+3,68),*s.pt(x+w+2,b+B+3,41),R['orange'][1],2)
    s.wall('R',a+A,b+B-12,0,36,32,solid(R['orange'][1])); s.wall('R',a+A,b+B-14,0,32,30,boards('dark',3,5)); window(s,'R',a+A,b+14,14,12,14)
    window(s,'L',a+6,b+B,15,16,16); g=A_(gear,46,46); p=s.pt(a+62,b+B,26); s.put(g,p[0]-23,p[1]-23)
A_=lambda f,w,h: A(f,w,h,0,0)
def plan(s): # 전구 등대
    cx,by=s.ox,s.oy; cyl(s,cx,by,38,16,'stone',lambda u,k,q,t:q-(1 if k%6<1 or (u+(k//6%2)*7)%14<1 else 0)); disc(s,cx,by-16,38,'stone',3)
    def f(u,k,q,t): return (tuple(R['yellow'][int(max(0,min(4,round(q))))]),False) if 22<(k%46)<40 else q+.6
    revolve(s,cx,by-14,lambda k:30-k*.07,96,'white',f); cyl(s,cx,by-100,31,5,'wood'); disc(s,cx,by-105,31,'wood',3)
    for x in range(-28,29,7): e=(1-(x/30)**2)**.5*15; s.rect(cx+x,by-105-15+e-10,2,11,R['white'][3])
    for x in range(-29,30): e=(1-(x/30)**2)**.5*15; s.rect(cx+x,by-105-15+e-11,1,2,R['white'][4])
    cyl(s,cx,by-111,13,12,'white',lambda u,k,q,t:q-(1.4 if k%4<2 else 0))
    s.ball(cx,by-153,31,31,ramp('eb9d2c','fbc140','ffde62','fff2a4','fffdea'),g=True,lo=1)
    for k in (-9,0,9): s.line(cx+k,by-152,cx+k//2,by-131,hx('e8842a'),2)
    s.line(cx-9,by-152,cx+9,by-152,hx('e8842a'),2)
    rdoor(s,cx+6,by-10,16,28); rwin(s,cx-12,by-58,6); rwin(s,cx+12,by-82,5)
def dev(s): # 네모 두 덩이 + 벽 한 면이 화면
    def blk(a,b,A,B,h0,H,c='white'):
        s.wall('L',a,b+B,h0,A,H,brick(c,1.6,23,12)); s.wall('R',a+A,b+B,h0,B,H,brick(c,3.1,23,12)); s.top(a,b,h0+H,A,B,flat('slate',3.2)); s.top(a+4,b+4,h0+H,A-8,B-8,flat('blue',3))
    blk(-46,-46,92,92,0,48); s.wall('R',46,46,0,92,6,solid(R['blue'][2])); s.wall('L',-46,46,0,92,6,solid(R['blue'][1]))
    blk(-40,-40,60,84,48,48); s.wall('R',20,42,51,80,43,solid(R['dark'][1]))
    s.wall('R',20,39,54,74,37,solid(hx('26365e')),True)
    for i,(x,w,c) in enumerate([(4,24,'8ef0d8'),(12,36,'ffd35c'),(12,20,'f899b6'),(20,30,'9fd8ff'),(12,42,'8ef0d8'),(4,16,'ffd35c')]): s.wall('R',20,38-x,86-i*6,w,3,solid(hx(c)),True)
    for i in range(3):
        for j in range(5): s.wall('L',-34+i*18,44,54+j*8,14,5,solid(R['dark'][2])); s.wall('L',-32+i*18,44,55.5+j*8,3,2,solid(hx('8ef0d8' if (i+j)%3 else 'f899b6')),True)
    window(s,'R',46,38,14,24,22,'blue'); window(s,'R',46,-12,14,24,22,'blue'); door(s,'R',46,9,16,30,'blue','white'); window(s,'L',-38,46,16,30,18,'blue'); window(s,'L',2,46,16,30,18,'blue')
    p=s.pt(-18,-16,96); s.put(A(dish,40,42,None,36),p[0]-20,p[1]-38); p=s.pt(-30,24,96); s.rect(p[0],p[1]-40,3,40,R['dark'][3]); s.ball(p[0]+1,p[1]-42,3.5,3.5,'red',g=True)
    for k in (12,20,28): s.rect(p[0]-8,p[1]-40+k-8,19,2,R['dark'][3])
def promo(s): # 줄무늬 천막 극장 + 확성기
    cx,by=s.ox,s.oy
    st=lambda n,a,b:(lambda u,k,q,t:(tuple(R[a if int((math.asin(t)/math.pi+.5)*n)%2 else b][int(max(0,min(4,round(q))))]),False))
    cyl(s,cx,by,52,40,'pink',st(11,'pink','white')); cyl(s,cx,by,53,5,'wood')
    for x in range(-56,57): # 물결 처마
        pass
    cone(s,cx,by-34,60,58,'pink',st(13,'pink','white'),.9)
    for k in range(13):
        th=-math.pi/2+(k+.5)*math.pi/13; X=math.sin(th)*59; Y=by-34-30+math.cos(th)*30; s.ball(cx+X,Y+3,6,5,'pink' if k%2 else 'white',lo=1)
    s.rect(cx-14,by-32,30,33,R['yellow'][2]); s.rect(cx-11,by-29,24,30,hx('7b3a62'))
    for k in range(30): w=int(9*(1-k/34)); s.rect(cx-11,by-29+k,max(2,w),1,R['red'][2]); s.rect(cx+13-max(2,w),by-29+k,max(2,w),1,R['red'][3])
    for k in range(6): s.rect(cx-12+k*5,by-33,2,2,hx('fff3b0'),True)
    s.put(A_(horn,68,46),cx-27,by-158); 
    for d in (-1,1): s.line(cx,by-118,cx+d*52,by-62,R['wood'][1])
    for d in (-1,1):
        for k in range(1,6): x=cx+d*k*9; y=by-118+k*9.7; c=('yellow','blue','green','purple','orange')[k-1]; [s.rect(x-2+j*.5,y+j,5-j,1,R[c][3]) for j in range(5)]
def admin(s): # 기둥 회관 + 박공 시계
    a,b,A,B=-40,-48,80,96
    for k in range(3): s.box(a-12+k*4,b-12+k*4,k*4,A+24-k*8,B+24-k*8,4,'stone',1,3,4)
    h=12; s.wall('L',a,b+B,h,A,50,brick('white',1.5,16,8)); s.wall('R',a+A-8,b+B,h,B,50,brick('white',2.6,16,8)); door(s,'R',a+A-8,12,24,0) if 0 else None
    s.wall('R',a+A-8,14,h,28,34,solid(R['honey'][2])); s.wall('R',a+A-8,12,h,24,32,planks('slate',2,6)); 
    for x in (a+6,a+30,a+54): window(s,'L',x,b+B,h+14,14,22,'slate')
    for i in range(6):
        p=s.pt(a+A+6,b+B-5-i*17.2,h); cyl(s,p[0],p[1]+3,5.5,50,'white',lambda u,k,q,t:q+.5-(.8 if int(u+9)%4==0 else 0)); s.rect(p[0]-7,p[1]-50,14,3,R['white'][4])
    s.wall('L',a-2,b+B+2,h+50,A+12,7,flat('white',1.6,A,7)); s.wall('R',a+A+10,b+B+2,h+50,B+4,7,flat('white',3.4,B,7))
    gable(s,a-2,b-2,h+57,A+12,B+4,32,'slate',None,plaster('white',3,B+4,32,'white',3,beam=False),'a',4); p=s.pt(a+A+11,0,h+70); s.put(A_(clock,30,30),p[0]-14,p[1]-15)
def vp(s): # 세 채가 이어진 본관 + 꿀색 둥근 지붕
    for a,b in ((-84,-26),(34,-26)) if 0 else (): pass
    base(s,-30,-92,56,60,44,post=19); gable(s,-30,-92,44,56,60,30,'green',None,PL(60,30,3.2),'a',5); window(s,'R',26,-46,16,16,18); window(s,'R',26,-66,16,16,18)
    base(s,-38,-40,80,80,74,post=0); pyramid(s,-38,-40,74,80,80,34,'green',5)
    p=s.pt(2,0,92); cyl(s,p[0],p[1]+13,23,14,'white'); s.ball(p[0],p[1]-14,26,24,'honey',lo=1,fn=lambda x,y,nx,ny,q:None if y>p[1]-4+6*(1-nx*nx)**.5 else q-(1 if abs(abs(nx)/max(.05,(1-ny*ny)**.5)-.45)<.06 else 0)); s.ball(p[0],p[1]-40,4,5,'honey',lo=2); s.rect(p[0]-1,p[1]-56,2,14,R['wood'][1]); s.rect(p[0]+1,p[1]-56,12,8,R['red'][2])
    for k in (0,1): 
        h=14+k*31
        for u in (30,-24): window(s,'R',42,u,h,16,18)
        for u in (-30,12): window(s,'L',u,40,h,18,18)
    door(s,'R',42,10,18,30,'green','honey'); s.box(42,-12,36,10,28,3,'white'); 
    for i in range(5): s.wall('R',52,15-i*6,39,2,9,solid(R['white'][4]))
    s.wall('R',52,16,47,28,2,solid(R['white'][4]))
    base(s,-30,40,56,56,44,post=19); gable(s,-30,40,44,56,56,30,'green',None,PL(56,30,3.2),'a',5,back=False); window(s,'R',26,88,16,16,18); window(s,'R',26,68,16,16,18); window(s,'L',-20,96,16,16,18); window(s,'L',4,96,16,16,18)
def shop(s): # 유리 가게 + 지붕 위 앱 블록
    a,b,A,B=-40,-52,80,104; s.wall('L',a,b+B,0,A,50,flat('purple',2,A,50)); s.wall('R',a+A,b+B,0,B,50,flat('purple',3,B,50))
    g=lambda u,v: pick(R['glass'],2.3+np.where((u+v)%22<6,1.2,0)); s.wall('L',a+5,b+B,8,A-10,30,g,True)
    for k in range(3): s.wall('R',a+A,b+B-5-k*33+(0),8,28,30,g,True)
    s.wall('R',a+A,b+B-38,0,28,38,solid(R['purple'][1])); s.wall('R',a+A,b+B-41,2,22,34,g,True); s.wall('R',a+A,b+B-61,16,2,7,solid(R['honey'][4]))
    for k,c in enumerate(('pink','yellow','blue')): s.wall('R',a+A,b+B-9-k*7,9,6,9,solid(R[c][2]),True); s.wall('R',a+A,b+B-76-k*7,9,6,9,solid(R[('green','orange','red')[k]][2]),True)
    for k in range(13): s.quad(s.pt(a+A,b+B+2-k*8.3,46),s.pt(a+A,b+B+2-(k+1)*8.3,46),s.pt(a+A+14,b+B+2-k*8.3,36),8,14,solid(R['white' if k%2 else 'pink'][4 if k%2 else 2])); s.wall('R',a+A+14,b+B+2-k*8.3,32,8.3,5,solid(R['white' if k%2 else 'pink'][3 if k%2 else 1]))
    s.box(a-3,b-3,50,A+6,B+6,6,'white',1,3,4); s.top(a+3,b+3,56,A-6,B-6,flat('purple',3.6))
    for (x,y,h,c) in ((-28,-36,56,'blue'),(-28,4,56,'green'),(-2,-30,56,'yellow'),(-2,10,56,'pink'),(-16,-12,86,'orange')):
        s.box(x,y,h,30,30,30,c,1,2.4,3.6); s.wall('R',x+30,y+25,h+5,20,20,solid(R[c][4])); s.wall('R',x+30,y+20,h+11,10,4,solid(R[c][1])); s.wall('R',x+30,y+20,h+17,10,3,solid(R[c][1]))
def post(s): # 봉투처럼 생긴 앞벽 + 빨간 지붕 + 비둘기 탑
    a,b,A,B=-34,-50,68,100; base(s,a,b,A,B,48,c='white',timber='red'); gable(s,a,b,48,A,B,40,'red',None,plaster('white',3.4,B,40,'red',2),'a',5)
    q=lambda u,h: s.pt(a+A,b+B-u,h); s.line(*q(3,48),*q(B/2,22),R['red'][2],2); s.line(*q(B/2,22),*q(B-3,48),R['red'][2],2); p=q(B/2,24); s.ball(p[0],p[1],9,9,'red'); s.ball(p[0],p[1],4.5,4.5,'honey',lo=2)
    door(s,'R',a+A,b+B-72,15,27,'red','white'); s.wall('R',a+A,b+B-14,14,26,3,solid(R['dark'][1])); s.wall('R',a+A,b+B-14,18,26,2,solid(R['honey'][3])); window(s,'L',a+9,b+B,16,18,18,'red'); window(s,'L',a+40,b+B,16,18,18,'red')
    s.box(-14,-16,82,24,24,20,'white',1.4,3.4); pyramid(s,-14,-16,102,24,24,20,'red',4); 
    for x in (2,12): s.wall('R',10,8-x,87,6,9,solid(R['dark'][1]))
def build():
    o={}
    for n,f,w,h,ox,oy in (('tools',tools,190,200,95,158),('plan',plan,96,196,48,188),('dev',dev,200,230,100,180),('promo',promo,134,170,64,164),('admin',admin,220,200,110,140),('vp',vp,240,230,130,160),('shop',shop,200,240,100,180),('post',post,190,200,95,142)):
        s=N(f,w,h,ox,oy); s.anchor=(ox,np.nonzero(s.px[...,3].any(1))[0].max()+1); o['h_'+n]=s
    return o
