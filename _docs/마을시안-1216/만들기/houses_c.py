"""C안 언덕 마을: 짚을 감아 올린 벌집 집. 모양·머리 장식이 부서마다 다름"""
from build import *
from houses_b import N,A_
sk=lambda H,r,p=2.3,top=.0: (lambda k: r*max(0,1-(k/H)**p)**(1/2.0))
def skep(s,cx,by,r,H,c='straw',band=9,found=True,p=2.3):
    if found: cyl(s,cx,by,r+4,9,'stone',lambda u,k,q,t:q-(1 if k%5<1 or (u+(k//5%2)*6)%12<1 else 0)); disc(s,cx,by-9,r+4,'stone',3); by=by-11
    revolve(s,cx,by,sk(H,r,p),H-.6,c,skepfn(band)); return by
def tools(s): # 낮고 넓은 벌집 + 벽돌 굴뚝 + 물레방아 톱니
    cx,by=s.ox,s.oy; s2=s; q=(cx-26,by-74); cyl(s,q[0],q[1]+10,10,50,'red',lambda u,k,v,t:v-(1.2 if k%5<1 or (u+(k//5%2)*4)%8<1 else 0)); cyl(s,q[0],q[1]-38,12,5,'stone'); disc(s,q[0],q[1]-44,12,'stone',3); disc(s,q[0],q[1]-46,8,'dark',0)
    b=skep(s,cx,by,62,70,'straw',10); rdoor(s,cx+8,b+2,30,34,'dark','orange'); rwin(s,cx-30,b-26,8); s.put(A_(gear,46,46),cx+28,b-58)
    s.ball(cx+51,b-35,3,3,'dark',lo=1)
def plan(s): # 길쭉한 벌집 + 머리 위 전구 + 빙 도는 창
    cx,by=s.ox,s.oy; b=skep(s,cx,by,38,112,'straw',10,p=3.2); cyl(s,cx,b-112+12,12,12,'white',lambda u,k,q,t:q-(1.4 if k%4<2 else 0)); s.ball(cx,b-112-24,27,27,ramp('eb9d2c','fbc140','ffde62','fff2a4','fffdea'),g=True,lo=1)
    for k in (-8,0,8): s.line(cx+k,b-112-23,cx+k//2,b-112-5,hx('e8842a'),2)
    s.line(cx-8,b-135,cx+8,b-135,hx('e8842a'),2); rdoor(s,cx+4,b+3,20,32); 
    for x,y in ((-20,40),(0,56),(19,72)): rwin(s,cx+x,b-y,5.5)
def hexa(s,cx,cy,r,c,g=False,k=2):
    c=R[c] if isinstance(c,str) else c
    for y in range(-int(r),int(r)+1):
        w=r*.866 if abs(y)<=r/2 else (r-abs(y))*1.732
        for x in range(-int(w),int(w)): s.dot(cx+x,cy+y,c[int(min(4,max(0,k+(1 if y<-r*.55 else 0)-(1 if y>r*.6 else 0))))],g)
def dev(s): # 육각 벌방을 쌓은 집: 칸마다 화면
    cx,by=s.ox,s.oy; n=0
    cx0=cx; cx-=4; cyl(s,cx,by,74,9,'stone',lambda u,k,q,t:q-(1 if k%5<1 or (u+(k//5%2)*6)%12<1 else 0)); disc(s,cx,by-9,74,'stone',3); cx=cx0; by-=9
    cells=[(-38,30),(0,30),(38,30),(-57,-3+66),(-19,63),(19,63),(-38,96),(0,96),(38,96),(-19,129),(19,129),(57,63)]
    cells=[c for c in cells if abs(c[0])<50]
    for x,y in sorted(cells,key=lambda c:c[1]): # 두께(왼쪽 뒤로)
        for d in range(16,0,-1): hexa(s,cx+x-d,by-y-d*.5,22,'honey',k=0)
    for i,(x,y) in enumerate(sorted(cells,key=lambda c:c[1])):
        hexa(s,cx+x,by-y,22,'honey',k=3); hexa(s,cx+x,by-y,17.5,'honey',k=1)
        if (x,y)==(0,30): hexa(s,cx,by-y,16,'wood',k=2); s.rect(cx+6,by-30,3,3,R['honey'][4]); s.rect(cx-1,by-45,1,30,R['wood'][0]); continue
        hexa(s,cx+x,by-y,16,ramp('26365e','26365e','2c3e6c','3a4f84','3a4f84'),True,k=2)
        for j in range(3): w=(12,18,9)[(i+j)%3]; s.rect(cx+x-9+((i*j)%2)*3,by-y-7+j*6,w,2,hx(('8ef0d8','ffd35c','f899b6','9fd8ff')[(i+j)%4]),True)
    s.put(A(dish,40,42,None,36),cx-2,by-190); s.rect(cx-22,by-190,3,42,R['dark'][3]); s.ball(cx-21,by-191,3.5,3.5,'red',g=True); [s.rect(cx-30,by-182+k*8,19,2,R['dark'][3]) for k in range(3)]
def promo(s): # 벌집 + 나팔꽃 확성기 세 송이
    cx,by=s.ox,s.oy; b=skep(s,cx,by,46,80,'straw',10)
    def flower(x,y,r,d,c):
        s.line(cx+x*.3,b-66,x+cx,y+by,R['leaf'][1],3)
        for k in range(26): # 나팔: 안쪽에서 바깥으로 벌어짐
            rr=3+(k/25)**1.8*(r-3); X=cx+x+d*k*.9; Y=by+y-k*.35
            for yy in range(int(-rr),int(rr)+1): s.dot(X,Y+yy,R[c][int(max(0,min(4,2.6-yy/rr*1.8)))]); s.dot(X+1,Y+yy,R[c][int(max(0,min(4,2.6-yy/rr*1.8)))])
        X=cx+x+d*24; Y=by+y-9; s.ball(X,Y,r*.55,r+2,c,lo=2); s.ball(X+d,Y,r*.38,r*.72,'white',lo=2); s.ball(X+d*2,Y,r*.16,r*.32,'yellow',lo=1)
    flower(-8,-112,15,-1,'purple'); flower(4,-122,22,1,'pink'); flower(26,-86,13,1,'red')
    rdoor(s,cx+2,b+3,20,32,'red','white'); rwin(s,cx-25,b-28,7); rwin(s,cx+27,b-28,7)
    for k in range(9): # 깃발 줄
        x=cx-42+k*10.5; y=b-50+((k-4)**2)*-.6+12; c=('yellow','blue','pink','green')[k%4]; [s.rect(x-3+j*.5,y+j,7-j,1,R[c][3]) for j in range(7)]
def admin(s): # 돌탑(묶음) 위 벌집 지붕 + 시계
    im,g=house('watchtower',None,[],win=False); s.paste(im,s.ox-64,s.oy-183); cx,by=s.ox,s.oy
    b=by-142; revolve(s,cx,b,sk(56,50,2.2),54,'slate',skepfn(9)); s.ball(cx,b-84,5,6,'honey',lo=2); c=A_(clock,30,30); big=Art(30,30); s.put(c,cx-15,by-118)
    s.wall('R',4,-12+32,0,0,0,solid((0,0,0))) if 0 else None; rdoor(s,cx+30,by-13,20,32,'wood','honey')
def vp(s): # 세 봉우리 벌집 + 꿀 지붕과 깃발
    cx,by=s.ox,s.oy; s.put(A_(flag,40,54),cx-8,by-196)
    skep(s,cx-50,by-22,38,72,'green',10); skep(s,cx+52,by-20,36,66,'green',10); b=skep(s,cx,by,54,122,'straw',11)
    for k4 in range(220): # 꿀이 흘러내린 지붕
        k=k4/4; z=121.4-k; r0=sk(122,54)(z)
        for x in _rx(r0):
            t=x/max(r0,1); drip=26+9*math.sin(x*.42)+7*math.sin(x*.19+1)
            if k<drip: e=(1-t*t)**.5*r0/2; q=lit(t)+1.1; s.dot(cx+x,b-27-z+e,R['honey'][int(max(1,min(4,round(q))))]); s.dot(cx+x,b-28-z+e,R['honey'][int(max(1,min(4,round(q))))])
    rdoor(s,cx+2,b+3,26,40,'green','honey'); rwin(s,cx-30,b-38,8); rwin(s,cx+32,b-38,8); rwin(s,cx,b-64,9); rwin(s,cx-58,by-58,7); rwin(s,cx+62,by-56,7)
from draw import _rx
def shop(s): # 꿀단지 가게: 유리 안에 앱 블록
    cx,by=s.ox,s.oy; cyl(s,cx,by,58,10,'wood'); disc(s,cx,by-10,58,'wood',3)
    prof=lambda k: 50-max(0,(6-k))*1.2-max(0,k-74)**1.35*.9
    gl=ramp('8fc9e6','aadcf0','c3ebf8','daf5fc','f3fdff'); revolve(s,cx,by-12,prof,84,gl,lambda u,k,q,t:(tuple(gl[int(max(0,min(4,round(1.6+t*1.2+(1.6 if .45<t<.62 else 0)))))]),True))
    J=s.px.copy(); T=Art(s.w,s.h,cx,by-26) 
    for x,y,h,c in ((-24,-24,0,'blue'),(0,-24,0,'purple'),(-24,0,0,'green'),(0,0,0,'pink'),(-24,-12,21,'yellow'),(0,-12,21,'orange'),(-12,-14,42,'blue')): T.box(x-2,y-2,h,22,22,20,c,1.4,2.6,3.6); T.wall('R',x+20,y+16,h+4,13,12,solid(R[c][4])); T.wall('R',x+20,y+13,h+7,7,2.5,solid(R[c][1])); T.wall('R',x+20,y+13,h+11,7,2.5,solid(R[c][1]))
    T.glow=T.px[...,3]>0; T.px[J[...,3]==0]=0; s.put(T,0,0)
    for k in range(60): # 유리 반짝임
        [s.dot(cx+36+q,by-32-k,(255,255,255),True) for q in (0,1,2)]; s.dot(cx-40,by-34-k,(232,250,255),True)
    cyl(s,cx,by-84,44,14,'purple',lambda u,k,q,t:q-(.9 if int(u+90)%7<1.5 else 0)); disc(s,cx,by-98,44,'purple',3); s.ball(cx,by-123,8,7,'honey',lo=1)
    rdoor(s,cx+4,by-4,20,32,'purple','honey')
def post(s): # 빨간 벌집 + 봉투 문패 + 비둘기 구멍
    cx,by=s.ox,s.oy; b=skep(s,cx,by,46,96,'red',11,p=2.6); s.ball(cx,b-121,6,6,'honey',lo=1)
    for k,(x,y) in enumerate(((0,80),)): s.ball(cx+x*.8,b-y-4,4,4.5,'dark',hi=1); s.rect(cx+x*.8-5,b-y+2,10,2,R['cream'][4])
    s.rect(cx-22,b-62,46,27,R['white'][4]); s.rect(cx-22,b-37,46,2,R['white'][1]); s.line(cx-22,b-62,cx+1,b-46,R['white'][0],2); s.line(cx+22,b-62,cx+1,b-46,R['white'][0],2); s.ball(cx+1,b-46,5.5,5.5,'honey')
    rdoor(s,cx+2,b+3,20,30,'wood','white'); s.rect(cx-38,b-21,14,3,R['dark'][0]); s.rect(cx-39,b-24,16,2,R['honey'][3]); rwin(s,cx+29,b-22,6)
def build():
    o={}
    for n,f,w,h,ox,oy in (('tools',tools,160,170,74,164),('plan',plan,100,190,50,186),('dev',dev,180,214,94,208),('promo',promo,130,170,62,164),('admin',admin,140,250,70,244),('vp',vp,210,210,106,204),('shop',shop,130,150,65,146),('post',post,116,156,58,150)):
        s=N(f,w,h,ox,oy); s.anchor=(ox,np.nonzero(s.px[...,3].any(1))[0].max()+1); o['h_'+n]=s
    src=key_bg(load('raw/yar/iso-64x64-outside.png')); st=load('raw/seth/iso-64x64-building_2.png')
    def cube(c,r): 
        im=src[r*64:r*64+64,c*64:c*64+64]; out=bright(im,{},1.55,(1.05,1.02,.97)); p=im[...,:3].astype(int); g=(p[...,1]>=p[...,0])&(p[...,1]-p[...,2]>45)&(im[...,3]>0)
        l=p[g]@np.array([.3,.59,.11]); q=np.clip((l-85)/22,0,3).astype(int); out[g,:3]=np.array([hx(x) for x in ('95cb62','a8d76d','b4df75','c9ec8b')])[q]
        w=(p[...,2]>p[...,0]+40)&(im[...,3]>0); out[w,:3]=np.clip(out[w,:3].astype(int)+(10,22,14),0,255)
        for _ in range(2): # 바위 결의 외톨이 점을 윗점 색으로 합침
            c3=out.astype(int)@np.array([65536,256,1,0]); lone=(out[...,3]>0)&~np.any([np.roll(c3,d,x)==c3 for d,x in ((1,0),(-1,0),(1,1),(-1,1))],0); up_=np.roll(out,1,0); m=lone&(up_[...,3]>0); out[m]=up_[m]
        a=Art(64,64); a.px=out; a.glow=np.zeros((64,64),bool); a.anchor=(32,64); return a
    for i,c in enumerate((1,2,3,4,5,7,8)): o['cl%d'%i]=cube(c,7)
    for i in range(7): # 아래층 블록: 풀 자리를 바위 결로 메워 풀빛 줄이 안 생김
        a=o['cl%d'%i]; k=Art(64,64); k.px=a.px.copy(); k.anchor=(32,64); m=(k.px[...,1]>k.px[...,0].astype(int)+12)&(k.px[...,1]>k.px[...,2].astype(int)+28)&(k.px[...,3]>0)
        for y in range(63,-1,-1):
            for x in np.nonzero(m[y])[0]: z=min(63,y+16); k.px[y,x]=k.px[z,x] if k.px[z,x,3] else (112,128,122,255)
        o['ck%d'%i]=k
    for i,c in enumerate((2,3)): o['wf%d'%i]=cube(c,6)
    for n,c in (('stR',5),('stL',4)): 
        im=bright(st[5*64:6*64,c*64:c*64+64],{},1.3); a=Art(64,64); a.px=im; a.glow=np.zeros((64,64),bool); a.anchor=(32,64); o[n]=a
    return o
