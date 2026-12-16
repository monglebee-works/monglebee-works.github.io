"""마을 시안 그림 도구: 2:1 쿼터뷰 면에 무늬를 점 단위로 칠한다(빛은 오른쪽 앞, 그림자는 왼쪽). 크기·색은 여기 한곳."""
import math
import numpy as np
from PIL import Image

def hx(s): s=s.lstrip('#'); return tuple(int(s[i:i+2],16) for i in (0,2,4))
def ramp(*c): return np.array([hx(x) for x in c],float)
def mix(a,b,t): return tuple(np.array(a)*(1-t)+np.array(b)*t)

# ── 색(어두움 → 밝음 다섯 단계) ──
R = dict(
 orange=ramp('8f3d2b','c2572f','e4793a','f59d55','ffc98a'),
 yellow=ramp('a8661f','d8932a','f2b934','ffd35c','ffeb9c'),
 blue  =ramp('245a94','3479bd','4a9bdc','74bdf0','b2e0fb'),
 pink  =ramp('a03463','cc4f80','ea719c','f899b6','ffc9d6'),
 slate =ramp('3d4a80','566799','7386b8','98aad4','c6d3ee'),
 purple=ramp('5b3c94','7b56b8','9a75d4','b89aea','dac8f9'),
 green =ramp('1f7460','2f9676','4ab58c','78d0a5','b5ebc9'),
 red   =ramp('8e2a35','bd3d3f','dc5a4c','f08468','ffb99a'),
 wood  =ramp('5d3a35','7d4f3f','a06a4b','c38d62','e2b582'),
 stone =ramp('5d6f85','8394a3','a7b4b8','c8d0c8','e8ebdc'),
 cream =ramp('b98f7a','d8b294','eccfaa','f8e5c2','fff6df'),
 honey =ramp('a35a1c','cf7f22','eea42f','fcc652','ffe596'),
 dark  =ramp('20283f','2f3a58','465475','6a7a9c','9fb0cb'),
 glass =ramp('3f7ba6','5c9dc6','83c2e2','b0e0f2','e2f8fd'),
 leaf  =ramp('2b6b4a','3f8d4a','62ad4b','8fce55','c3e878'),
 white =ramp('8f9fc0','b9c5da','dbe3ec','f2f5f5','ffffff'),
 straw =ramp('a8683a','cf8f47','e6b45c','f7d47d','fff0ae'),
)
INK=hx('4a3140')
DITH=((0,.5),(.75,.25))

class Art:
    """그림판. (a,b,h)=쿼터뷰 좌표: a 오른쪽 아래, b 왼쪽 아래, h 위. 한 칸 = 32."""
    def __init__(s,w,h,ox=None,oy=None):
        s.w,s.h=w,h; s.px=np.zeros((h,w,4),np.uint8); s.glow=np.zeros((h,w),bool)
        s.ox=w//2 if ox is None else ox; s.oy=h-1 if oy is None else oy
    def pt(s,a,b,h=0): return (s.ox+a-b, s.oy+(a+b)/2-h)
    def quad(s,p0,pu,pv,U,V,shade,glow=False):
        """p0에서 u쪽 pu, v쪽 pv 인 평행사변형. shade(u,v) → (색번호, 색띠) 또는 (n,3) 배열, 음수·nan 은 비움"""
        p0,pu,pv=[np.array(x,float) for x in (p0,pu,pv)]; U0,V0=pu-p0,pv-p0
        c=np.array([p0,pu,pv,pu+V0]); x0,y0=np.floor(c.min(0)).astype(int)-1; x1,y1=np.ceil(c.max(0)).astype(int)+1
        x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,s.w),min(y1,s.h)
        if x1<=x0 or y1<=y0: return
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); det=U0[0]*V0[1]-U0[1]*V0[0]
        if abs(det)<1e-6: return
        dx,dy=X-p0[0],Y-p0[1]; u=(dx*V0[1]-dy*V0[0])/det; v=(U0[0]*dy-U0[1]*dx)/det
        m=(u>=0)&(u<1)&(v>=0)&(v<1)
        if not m.any(): return
        uu,vv=u[m]*U,v[m]*V; col=shade(uu,vv); ok=~np.isnan(col[:,0])
        yy,xx=Y[m].astype(int)[ok],X[m].astype(int)[ok]
        s.px[yy,xx,:3]=np.clip(col[ok],0,255); s.px[yy,xx,3]=255; s.glow[yy,xx]=glow
    # 벽: side 'L'(왼쪽 어두운 벽, a축) / 'R'(오른쪽 밝은 벽, b축)
    def wall(s,side,a,b,h0,L,H,shade,glow=False):
        if side=='L': s.quad(s.pt(a,b,h0),s.pt(a+L,b,h0),s.pt(a,b,h0+H),L,H,shade,glow)
        else:         s.quad(s.pt(a,b,h0),s.pt(a,b-L,h0),s.pt(a,b,h0+H),L,H,shade,glow)   # (a,b)=앞 모서리, 오른쪽 위로
    def top(s,a,b,h,A,B,shade,glow=False): s.quad(s.pt(a,b,h),s.pt(a+A,b,h),s.pt(a,b+B,h),A,B,shade,glow)
    def box(s,a,b,h,A,B,H,c,l=1,r=3,t=4,edge=True):
        """(a,b)=뒤 모서리, 크기 A×B×H"""
        c=R[c] if isinstance(c,str) else c
        s.wall('L',a,b+B,h,A,H,flat(c,l,A,H,edge)); s.wall('R',a+A,b+B,h,B,H,flat(c,r,B,H,edge)); s.top(a,b,h+H,A,B,flat(c,t,A,B,False))
    def dot(s,x,y,c,g=False):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h: s.px[y,x,:3]=c; s.px[y,x,3]=255; s.glow[y,x]=g
    def rect(s,x,y,w,h,c,g=False):
        for j in range(int(h)):
            for i in range(int(w)): s.dot(x+i,y+j,c,g)
    def line(s,x0,y0,x1,y1,c,t=1,g=False):
        n=int(max(abs(x1-x0),abs(y1-y0)))+1
        for k in range(n+1):
            x,y=x0+(x1-x0)*k/n,y0+(y1-y0)*k/n
            for i in range(t):
                for j in range(t): s.dot(x+i,y+j,c,g)
    def ball(s,cx,cy,rx,ry,c,g=False,lo=0,hi=4,lx=.5,ly=-.62,fn=None):
        """둥근 덩어리: 오른쪽 위 빛, 다섯 단계"""
        c=R[c] if isinstance(c,str) else c
        for y in range(int(cy-ry),int(cy+ry)+1):
            for x in range(int(cx-rx),int(cx+rx)+1):
                nx,ny=(x+.5-cx)/rx,(y+.5-cy)/ry; d=nx*nx+ny*ny
                if d>=1: continue
                nz=(1-d)**.5; v=nx*lx+ny*ly+nz*.6; k=lo+(hi-lo)*min(1,max(0,(v+.35)/1.3)); 
                k+=(DITH[(y>>1)&1][(x>>1)&1]-.375)*.8 # 두 점짜리 점무늬로 단계 사이를 섞음(묶음 그림 결)
                if fn: k=fn(x,y,nx,ny,k)
                if k is None: continue
                s.dot(x,y,c[int(min(4,max(0,round(k))))],g)
    def outline(s,c=None,dark=.5):
        """바깥 테두리: 곁의 색을 어둡게 섞은 한 점 선(검정 테두리 아님)"""
        s.px[[0,-1]]=0; s.px[:,[0,-1]]=0; a=s.px[...,3]>0; o=s.px.copy()
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
            sh=np.roll(np.roll(s.px,dy,0),dx,1); sa=np.roll(np.roll(a,dy,0),dx,1); m=sa&~a&(o[...,3]==0)
            col=sh[...,:3]*dark+np.array(INK if c is None else c)*(1-dark); o[m,:3]=col[m]; o[m,3]=255
        s.px=o
    def paste(s,im,x,y,glow=None):
        im=np.array(im.convert('RGBA')) if not isinstance(im,np.ndarray) else im; h,w=im.shape[:2]; x,y=int(x),int(y)
        X0,Y0,X1,Y1=max(x,0),max(y,0),min(x+w,s.w),min(y+h,s.h)
        if X1<=X0 or Y1<=Y0: return
        sub=im[Y0-y:Y1-y,X0-x:X1-x]; m=sub[...,3]>127; t=s.px[Y0:Y1,X0:X1]; t[m]=sub[m]; t[m,3]=255
        s.glow[Y0:Y1,X0:X1][m]=False if glow is None else glow[Y0-y:Y1-y,X0-x:X1-x][m]
    def put(s,o,x,y): s.paste(o.px,x,y,o.glow)
    def image(s): return Image.fromarray(s.px)
    def lights(s):
        g=np.zeros_like(s.px); g[s.glow]=(255,220,130,255); return Image.fromarray(g)

# ── 무늬 ──
def pick(c,k): return c[np.clip(np.rint(k),0,len(c)-1).astype(int)]
def hashn(a,b,s=0):
    v=np.sin(np.floor(a)*127.1+np.floor(b)*311.7+s*74.7)*43758.5453; return v-np.floor(v)
def flat(c,k,U=0,V=0,edge=True):
    c=R[c] if isinstance(c,str) else c
    def f(u,v):
        q=np.full(u.shape,float(k))
        if edge and V>5: q[v>V-1.2]+=1; q[v<1.2]-=1
        return pick(c,q)
    return f
def solid(col): return lambda u,v: np.tile(np.array(col,float),(len(u),1))
def brick(c,k,bw=13,bh=6):
    c=R[c] if isinstance(c,str) else c
    def f(u,v):
        r=np.floor(v/bh); uu=u+(r%2)*bw/2; q=k+np.where(hashn(uu/bw,r)>.72,.6,0)-np.where(hashn(uu/bw,r,3)>.8,.6,0)
        q=np.where(v%bh<1,k-1.6,q); q=np.where(uu%bw<1,k-1.6,q); q=np.where((v%bh>=bh-1.2)&(uu%bw>=1),k+1,q); return pick(c,q)
    return f
def tiles(c,k,tw=7,th=6):
    """기와: v=처마에서 용마루 쪽"""
    c=R[c] if isinstance(c,str) else c
    def f(u,v):
        r=np.floor(v/th); uu=u+(r%2)*tw/2; m=uu%tw; y=v%th; q=np.full(u.shape,float(k))
        q=np.where(y<1.1,k-1.5,q); q=np.where(m<1.1,k-1,q); q=np.where((m>=2.5)&(m<5)&(y>=1.8)&(y<4),k+1,q); q+=np.where(hashn(uu/tw,r,5)>.86,-.7,0); return pick(c,q)
    return f
def planks(c,k,w=5):
    c=R[c] if isinstance(c,str) else c
    return lambda u,v: pick(c,np.where(u%w<1,k-1.4,k+np.where(hashn(u/w,v/17)>.6,.55,0)))
def boards(c,k,w=5):
    f=planks(c,k,w); return lambda u,v: f(v,u)
def plaster(c,k,L,H,timber='wood',tk=1,post=0,beam=True,seed=1):
    """회벽 + 나무 기둥·보"""
    c=R[c] if isinstance(c,str) else c; t=R[timber] if isinstance(timber,str) else timber
    def f(u,v):
        q=pick(c,k+np.where(hashn(u/2,v/2,seed)>.88,-.6,0)); e=np.zeros(u.shape,bool); e2=e.copy()
        if beam: e|=(v<3)|(v>H-4); e2|=(v<1)|((v>H-4)&(v<H-3))
        e|=(u<3)|(u>L-3)
        if post: e|=(u%post<2.6)&(u>3); e2|=((u%post<1)&(u>3))
        q[e]=pick(t,np.full(e.sum(),tk+1.)); q[e2]=pick(t,np.full(e2.sum(),float(tk))); return q
    return f
def thatch(c,k,V):
    c=R[c] if isinstance(c,str) else c
    def f(u,v):
        n=hashn(u/1.6,v/9,2); q=k+np.where(n>.75,.8,0)-np.where(n<.2,.8,0)+np.where(v>V-3,1,0); e=hashn(u/2,0*u,7)*9
        q=np.where(v<e,k-1.3,q); o=pick(c,q); o[v<hashn(u/2,0*u,9)*4]=np.nan; return o
    return f

# ── 집 부품 ──
def window(s,side,a,b,h,w,H,frame='wood',glass='glass',bars=True,arch=False):
    c=R[frame]; g=R[glass]; d=1 if side=='L' else 2
    s.wall(side,a,b,h,w,H,solid(c[d]))
    step=(1.5,0) if side=='L' else (0,-1.5)
    def gl(u,v): return pick(g,d+np.where((u+v)%9<2.5,1.2,0))
    s.wall(side,a+step[0],b+step[1],h+1.5,w-3,H-3,gl,True)
    if bars:
        s.wall(side,a+(w/2-.5 if side=='L' else 0),b-(w/2-.5 if side=='R' else 0),h+1,1.2,H-2,solid(c[d]))
        s.wall(side,a+step[0],b+step[1],h+H/2-.5,w-3,1.2,solid(c[d]))
    s.wall(side,a-(1 if side=='L' else 0),b+(1 if side=='R' else 0),h-1.5,w+2,2,solid(c[d+2]))
def door(s,side,a,b,w=13,H=24,c='wood',frame=None):
    k=1 if side=='L' else 3; f=R[frame or 'cream']
    s.wall(side,a-(2 if side=='L' else 0),b+(2 if side=='R' else 0),0,w+4,H+2,solid(f[k if side=='R' else 1]))
    s.wall(side,a,b,0,w,H,planks(c,k,4)); n=3
    s.wall(side,a+(w-n-1 if side=='L' else 0),b-(w-n-1 if side=='R' else 0),H*.42,2.2,2.6,solid(R['honey'][4]))
def gable(s,a,b,h,A,B,rise,roofc,wallL=None,wallR=None,ridge='b',ov=4,tex=tiles,k=3,back=True):
    """박공지붕. (a,b)=뒤 모서리, 몸통 A×B, 벽 높이 h. ridge 'b': 용마루가 b축(박공이 왼쪽 앞 벽), 'a': 박공이 오른쪽 벽"""
    c=R[roofc] if isinstance(roofc,str) else roofc
    sl=lambda n:(n*n+rise*rise)**.5
    if ridge=='b':
        m=a+A/2; e=rise*ov/(A/2); V=sl(A/2+ov)
        if wallL is not None: # 박공 삼각형
            s.wall('L',a,b+B,h,A,rise,lambda u,v:tri(u,v,A,rise,wallL))
        s.quad(s.pt(a-ov,b+B+ov,h-e),s.pt(a-ov,b-ov,h-e),s.pt(m,b+B+ov,h+rise),B+2*ov,V,tex(c,k-2) if tex is not thatch else thatch(c,k-2,V)) # 뒤쪽 경사(거의 안 보임)
        s.quad(s.pt(a+A+ov,b+B+ov,h-e),s.pt(a+A+ov,b-ov,h-e),s.pt(m,b+B+ov,h+rise),B+2*ov,V,tex(c,k) if tex is not thatch else thatch(c,k,V))
        if tex is tiles or tex is not thatch:
            for p,q,kk in ((s.pt(a-ov,b+B+ov,h-e),s.pt(m,b+B+ov,h+rise),1),(s.pt(a+A+ov,b+B+ov,h-e),s.pt(m,b+B+ov,h+rise),0)):
                s.line(*p,*q,c[kk],2)
            p,q=s.pt(m,b+B+ov,h+rise),s.pt(m,b-ov,h+rise); s.line(p[0],p[1]-1,q[0],q[1]-1,c[4],2)
    else:
        m=b+B/2; e=rise*ov/(B/2); V=sl(B/2+ov)
        if wallR is not None: s.wall('R',a+A,b+B,h,B,rise,lambda u,v:tri(u,v,B,rise,wallR))
        s.quad(s.pt(a-ov,b+B+ov,h-e),s.pt(a+A+ov,b+B+ov,h-e),s.pt(a-ov,m,h+rise),A+2*ov,V,tex(c,k-1.4) if tex is not thatch else thatch(c,k-1,V))
        if tex is not thatch:
            s.line(*s.pt(a+A+ov,b+B+ov,h-e),*s.pt(a+A+ov,m,h+rise),c[3],2); back and s.line(*s.pt(a+A+ov,b-ov,h-e),*s.pt(a+A+ov,m,h+rise),c[2],2)
            p,q=s.pt(a-ov,m,h+rise),s.pt(a+A+ov,m,h+rise); s.line(p[0],p[1]-1,q[0],q[1]-1,c[4],2)
def tri(u,v,L,H,sh):
    o=sh(u,v); lim=H*(1-np.abs(u-L/2)/(L/2)); o[v>lim]=np.nan; return o
def pyramid(s,a,b,h,A,B,rise,c,ov=3,k=3):
    c=R[c] if isinstance(c,str) else c; ap=(a+A/2,b+B/2,h+rise)
    def fan(p0,p1,kk,L):
        P0,P1,T=np.array(s.pt(*p0)),np.array(s.pt(*p1)),np.array(s.pt(*ap)); V=rise+6
        f=tiles(c,kk)
        def sh(u,v):
            w=1-v/V; o=f(u,v); o[np.abs(u-L/2)>w*L/2]=np.nan; return o
        mid=(P0+P1)/2; s.quad(P0,P1,P0+(T-mid),L,V,sh)
    fan((a-ov,b+B+ov,h),(a+A+ov,b+B+ov,h),k-1.5,A+2*ov); fan((a+A+ov,b+B+ov,h),(a+A+ov,b-ov,h),k,B+2*ov)
    s.line(*s.pt(a+A+ov,b+B+ov,h),*s.pt(*ap),c[4],1)
def chimney(s,a,b,h,H,c='stone',w=9):
    s.wall('L',a,b+w,h,w,H,brick(c,1.2,7,4)); s.wall('R',a+w,b+w,h,w,H,brick(c,3,7,4)); s.box(a-1.5,b-1.5,h+H,w+3,w+3,3,c,1,3,4); s.top(a+1.5,b+1.5,h+H+3,w-3,w-3,solid(R['dark'][0]))

# ── 둥근 부품(원기둥·원뿔·둥근 지붕·벌집 지붕). (cx,by)=바닥 타원의 맨 아래 ──
def _rx(r): return np.arange(-int(r),int(r)+1)
def lit(t): return 2.1+1.7*t-1.9*np.clip(-t-.35,0,1)   # t=-1(왼쪽) … 1(오른쪽)
def cyl(s,cx,by,r,H,c,fn=None):
    c=R[c] if isinstance(c,str) else c
    for x in _rx(r):
        t=x/r; e=(1-t*t)**.5*r/2 if abs(t)<1 else 0; yb=by-r/2+e
        for k in range(int(H)+1):
            q=lit(t); 
            if fn: 
                z=fn(math.asin(max(-1,min(1,t)))*r,k,q,t)
                if isinstance(z,tuple): s.dot(cx+x,yb-k,z[0],z[1]); continue
                q=z
            s.dot(cx+x,yb-k,c[int(max(0,min(4,round(q))))])
def disc(s,cx,by,r,c,k=3.4,g=False):
    c=R[c] if isinstance(c,str) else c
    for x in _rx(r):
        e=(1-(x/r)**2)**.5*r/2
        for y in range(int(by-r/2-e),int(by-r/2+e)+1): s.dot(cx+x,y,c[int(round(min(4,k+x/r*.6)))],g)
def cone(s,cx,by,r,H,c,fn=None,pw=1.):
    """by=처마 타원 맨 아래"""
    c=R[c] if isinstance(c,str) else c; cy=by-r/2
    for y in range(int(cy-H),int(by)+1):
        for x in _rx(r):
            best=None
            for k in range(0,int(H)+1,1):
                rr=r*(1-k/H)**pw
                if rr<1 or abs(x)>rr: continue
                yy=cy-k+(1-(x/rr)**2)**.5*rr/2
                if abs(yy-y)<=1.05: best=(k,x/rr,rr); 
            if best is None: continue
            k,t,rr=best; q=lit(t)
            if fn:
                z=fn(math.asin(t)*r,k,q,t)
                if isinstance(z,tuple): s.dot(cx+x,y,z[0],z[1]); continue
                q=z
            s.dot(cx+x,y,c[int(max(0,min(4,round(q))))])
def revolve(s,cx,by,prof,H,c,fn=None):
    """돌려 만든 덩어리: prof(k)=높이 k 에서 반지름"""
    c=R[c] if isinstance(c,str) else c
    for k4 in range(int(H)*4+1): # 윗부분은 반지름이 빨리 줄어 촘촘히 쌓음
        k=k4/4; rr=prof(k)
        if rr<1: continue
        cy=by-prof(0)/2-k
        for x in _rx(rr):
            t=x/rr; e=(1-t*t)**.5*rr/2; q=lit(t)+.35*(k/H)
            z=fn(math.asin(max(-1,min(1,t)))*rr,k,q,t) if fn else q
            for yy in range(int(cy+e)-1,int(cy+e)+1):
                if isinstance(z,tuple): s.dot(cx+x,yy,z[0],z[1])
                else: s.dot(cx+x,yy,c[int(max(0,min(4,round(z))))])
        if k4==int(H)*4:
            for x in _rx(rr):
                e=(1-(x/rr)**2)**.5*rr/2
                for y in range(int(cy-e),int(cy+e)+1): s.dot(cx+x,y,c[3 if x<rr*.2 else 4])
def skepfn(band=9):
    """벌집(짚 꼬아 감은) 결: 둥근 띠마다 밝고 어두움 + 비스듬한 짚 매듭"""
    def f(u,k,q,t):
        b=k%band; q=q+(.9 if b>band-4 else 0)-(1.5 if b<1.5 else 0); return q-(.7 if (u+b*.8)%7<1.2 and b>1.5 else 0)
    return f
def rwin(s,cx,cy,r,frame='wood',g='glass'):
    s.ball(cx,cy,r+2.2,r+2.2,frame,lo=1,hi=3); s.ball(cx,cy,r,r,g,g=True,lo=1); s.rect(cx-.5,cy-r,1,2*r,R[frame][1]); s.rect(cx-r,cy-.5,2*r,1,R[frame][1])
def rdoor(s,cx,by,w,h,c='wood',frame='cream'):
    for j in range(int(h)+3):
        t=j/(h+2); ww=(w/2+2.5)*(1 if t<.55 else (1-((t-.55)/.45)**2)**.5); s.rect(cx-ww,by-j,2*ww,1,R[frame][3])
    for j in range(int(h)):
        t=j/h; ww=w/2*(1 if t<.55 else (1-((t-.55)/.45)**2)**.5)
        for x in range(int(cx-ww),int(cx+ww)): s.dot(x,by-j,R[c][1 if (x-int(cx))%4==0 else 2])
    s.rect(cx+w/4,by-h*.42,2,2,R['honey'][4])
