"""조각 한 장(png)과 자리표(js)를 만든다: python3 build.py a|b|c"""
import sys,json,io
from props import *
import people
def grow(s,l=0,t=0,r=0,b=0):
    n=Art(s.w+l+r,s.h+t+b); n.px[t:t+s.h,l:l+s.w]=s.px; n.glow[t:t+s.h,l:l+s.w]=s.glow; return n
def H(f,roof,polys,win=True):
    im,g=house(f,roof,polys,win=win); s=Art(im.shape[1],im.shape[0]); s.px=im; s.glow=g; return s
def badge(s,f,w,h,x,y,ox=None,oy=None): s.put(A(f,w,h,ox,oy),x,y)
def houses_a():
    o={}
    s=H('house','orange',[[(38,32),(97,0),(128,52),(69,82)]]); s=grow(s,6,14,0,0); badge(s,gear,46,46,20,18,0,0); o['h_tools']=s
    s=H('treehouse',None,[],False); s.px=green(load('x/citysim/treehouse.png')); s=grow(s,0,38,0,0); badge(s,bulb,42,46,62,0,0,0)
    for k in range(0,62,1):  # 사다리
        for x in (30,39): s.rect(x+k*.25,100+k,2,1,R['wood'][3 if x>30 else 2])
        if k%7==3: s.rect(30+k*.25,100+k,11,2,R['wood'][4])
    o['h_plan']=s
    s=H('tavern','blue',[[(28,34),(97,0),(128,52),(68,84)]]); s=grow(s,0,34,0,0); badge(s,dish,40,42,62,6,None,36); s.line(30,74,30,40,R['dark'][3],2); s.ball(31,39,3,3,'red',g=True)
    for k,w in ((46,16),(53,10)): s.line(31-w//2,k,31+w//2,k,R['dark'][3])
    o['h_dev']=s
    s=H('inn','pink',[[(62,28),(96,10),(128,62),(93,78)],[(31,76),(66,58),(94,98),(94,110),(60,126)]])
    for c in ('fff6e4','fdeacb','e9cba0'): s.px[(s.px[...,:3]==hx(c)).all(-1)&(s.px[...,3]>0),:3]=hx('ffe6a8')
    s=grow(s,10,34,10,0); s.put(A(horn,68,46,0,0),58,0); o['h_promo']=s
    s=H('chapel','slate',[[(50,0),(84,50),(50,66)]],False)
    m=(load('x/citysim/chapel.png')); 
    for c in ('f0f8fd','d1e9f9'): s.px[(m[...,:3]==hx(c)).all(-1)&(m[...,3]>127),:3]=hx('d0d6c8')
    s=grow(s,0,0,0,0); badge(s,clock,30,30,37,62,0,0); o['h_admin']=s
    im,g=house('tailor',None,[],win=False); s=Art(im.shape[1],im.shape[0]); s.px=bright(load('x/citysim/tailor.png'),{},1.1); s.px[DIRT2(s.px)]=0; o['stall1']=arr(s.px)
    s=Art(128,88); s.px=bright(load('x/citysim/fruit.png'),{},1.1); s.px[DIRT2(s.px)]=0; o['stall2']=arr(s.px)
    o['phone']=A(phone,64,110,oy=88)
    s=H('villa','green',[[(98,150),(190,104),(228,78),(215,64),(98,128)]]); s=grow(s,0,40,4,0)
    s.oy=40+184; s.ox=100; door(s,'R',0,-50,18,28,'wood','honey'); s.put(A(flag,40,54,0,0),62,0); o['h_vp']=s
    s=H('thatched',None,[]); s=grow(s,0,34,0,0); s.put(A(envelope,60,66,None,50),44,6); o['h_post']=s
    o['monitor']=A(monitor,84,96,oy=74)
    return o
def DIRT2(im):
    """가판대 밑 흙빛(밝은 베이지)만 바깥에서부터 지움"""
    h,w=im.shape[:2]; p=im[...,:3].astype(int); c=(p[...,0]>195)&(p[...,1]>180)&(p[...,2]>120)&(p[...,2]<205)&(p[...,0]-p[...,2]>35)&(np.arange(h)[:,None]>h*.5); out=im[...,3]==0
    for _ in range(90):
        n=out.copy()
        for d,a in ((1,0),(-1,0),(1,1),(-1,1)): n|=np.roll(out,d,a)&c
        if (n==out).all(): break
        out=n
    return out&c
def calm(k):
    """외톨이 점을 이웃 색으로 합쳐 두 점 이상 뭉치게(점이 자글거리지 않게)"""
    for _ in range(4):
        n=[np.roll(k,d,a) for d,a in ((1,0),(-1,0),(1,1),(-1,1))]; lone=~np.any([x==k for x in n],0); k=np.where(lone,np.sort(np.array(n),0)[1],k)
        v=np.array([(sum((x==i).astype(int) for x in n)) for i in range(4)]); m=v.argmax(0); k=np.where(v.max(0)>=3,m,k)
    return k
def grass():
    """묶음 풀밭 무늬를 밝은 연두 네 단계로"""
    im=load('x/citysim/newgrass.png')[...,:3].astype(float); l=im@(.3,.59,.11); r=np.argsort(np.argsort(l.ravel())).reshape(l.shape)/l.size; o={}
    for n,c in (('g1',('a3d468','b0dd72','bbe47c','cdee90')),('g2',('95cb62','a2d46a','aedb74','bfe586'))):
        s=Art(128,128); C=np.array([hx(x) for x in c]); k=calm(np.digitize(r,[.10,.52,.95])); s.px[...,:3]=C[k]; s.px[...,3]=255; o[n]=s
    return o
def index255(im):
    """255색 + 투명. 적게 쓰이고 가까운 색부터 하나씩 합침(번지지 않게 디더 없음)"""
    a=im[...,3]>0; cs,inv,n=np.unique(im[a][:,:3],axis=0,return_inverse=True,return_counts=True); inv=inv.ravel(); C=cs.astype(float); n=n.astype(float); to=np.arange(len(C)); alive=np.ones(len(C),bool)
    D=((C[:,None]-C[None])**2*np.array([.3,.59,.11])).sum(-1); np.fill_diagonal(D,np.inf); total=len(C)
    while alive.sum()>255:
        near=D.min(1); cost=np.where(alive,np.sqrt(n)*near,np.inf); k=int(cost.argmin()); t=int(D[k].argmin()); to[to==k]=t; n[t]+=n[k]; alive[k]=False; D[k]=np.inf; D[:,k]=np.inf
    keep=np.nonzero(alive)[0]; new=np.zeros(len(C),int); new[keep]=np.arange(1,len(keep)+1); ix=np.zeros(im.shape[:2],np.uint8); ix[a]=new[to[inv]]; im[a,:3]=cs[to[inv]]; return ix,[(0,0,0)]+[tuple(c) for c in cs[keep]],total
def pack_sheet(o,path,var):
    names=sorted(o,key=lambda n:-o[n].h); W=1024; x=y=h=0; pos={}; im=np.zeros((4096,W,4),np.uint8); gl=np.zeros((4096,W),bool)
    for n in names:
        s=o[n]
        if n not in('g1','g2'):
            ys,xs=np.nonzero(s.px[...,3]); 
            # 앞 모서리 기준점: 가운데 아래(여백은 잘라도 기준점은 그대로)
            x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1; ax,ay=s.w/2-x0,y1-y0
            if hasattr(s,'anchor'): ax,ay=s.anchor[0]-x0,s.anchor[1]-y0
            px,g=s.px[y0:y1,x0:x1],s.glow[y0:y1,x0:x1]
        else: px,g,ax,ay=s.px,s.glow,0,0
        hh,w=px.shape[:2]
        if x+w>W: x=0;y+=h+1;h=0
        im[y:y+hh,x:x+w]=px; gl[y:y+hh,x:x+w]=g; pos[n]=[x,y,w,hh,round(float(ax)),round(float(ay)),int(g.any())]; x+=w+1; h=max(h,hh)
    H=y+h; im=im[:H]; gl=gl[:H]; im[im[...,3]==0]=0
    ix,pal,cols=index255(im); I=Image.fromarray(ix); I.putpalette([int(v) for c in pal for v in c]); I.save(path,optimize=True,transparency=0)
    gc=im.copy(); glass={tuple(int(v) for v in c) for k in ('glass',) for c in R[k]}; isg=np.array([[tuple(c) in glass for c in row] for row in im[...,:3]])
    gc[isg&gl,:3]=(255,224,132); gc[~gl]=0; Image.fromarray(gc).save(path.replace('.png','-빛.png'),optimize=True)
    open(path.replace('.png','.js'),'w').write(f'window.{var}='+json.dumps(pos,separators=(',',':'))+';\n'); print(path,cols,'색',H)
if __name__=='__main__':
    k=sys.argv[1]; o=common(); o.update(people.build()); o.update(grass())
    if k=='a': o.update(houses_a())
    else:
        import importlib; o.update(importlib.import_module('houses_'+k).build())
    import os; os.makedirs('../조각',exist_ok=True); pack_sheet(o,f'../조각/{k}.png','조각')
    sheet({n:s for n,s in o.items() if n[:2] in('h_','st','ph','mo') or n in('well','cart','barrel','crates','pot')},os.path.expanduser(f'~/village-tools-1216/out/{k}.png'),1500,2 if k!='a' else 1)
