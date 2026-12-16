"""묶음 조각을 우리 밝은 색으로 고친다: 지붕 색, 벽 밝기, 격자창 → 하늘빛 유리(밤엔 불빛)."""
import os,sys
from draw import *
P=os.path.expanduser('~/village-packs-1216/')
load=lambda f: np.array(Image.open(P+f).convert('RGBA'))
WALL={'c18e7c':'f3cfa8','bd8782':'f3cfa8','d7cb9a':'fdeec6','e5c666':'ffe6a8','cb9c66':'e0a873','a58070':'b98768','895d4e':'a36d4e','6e483a':'855339','4b3129':'5f3b34',
 '244648':'53677c','365855':'64798a','4a675f':'74899a','5d7668':'8799a4','718c76':'97a8ac','83997e':'a9b6b4','9bae8a':'bcc6bc','b1bf9b':'d0d6c8','ccd7b2':'eaecd9',
 'd99f69':'f0bd63','af5841':'cb7d45','fff39e':'fff3b0','b7644a':'d98b4e','f9e7d1':'fff6e4','edd7bd':'fdeacb','c5a88e':'e9cba0','a19a4c':'c8a45a'}
ROOF={'a1434e':1,'895774':2}; HI={'c18e7c':3,'bd8782':3,'cb9c66':4,'e5c666':4,'895d4e':2,'a58070':3,'d7cb9a':4,'6e425c':1}
def inpoly(h,w,poly):
    from PIL import ImageDraw
    m=Image.new('1',(w,h)); ImageDraw.Draw(m).polygon([tuple(p) for p in poly],fill=1); return np.array(m)
def house(f,roof,polys,clean=True,win=True):
    im=load('x/citysim/'+f+'.png'); h,w=im.shape[:2]; src=im.copy(); key=lambda c:(src[...,:3]==hx(c)).all(-1)&(src[...,3]>127)
    # 밑에 깔린 흙 무늬는 뺀다(땅은 우리가 그린다)
    if clean:
        dirt=key('d7cb9a')|key('cdc08c')
        for y in range(h-1,-1,-1): pass
    rp=np.zeros((h,w),bool)
    for p in polys: rp|=inpoly(h,w,p)
    c=R[roof] if roof else None
    for k,v in WALL.items(): im[key(k),:3]=hx(v)
    if roof:
        for k,i in ROOF.items(): im[key(k),:3]=c[i]
        for k,i in HI.items(): im[key(k)&rp,:3]=c[i]
    g=np.zeros((h,w),bool)
    if win: # 어두운 격자가 촘촘한 곳 = 창
        d=key('4b3129').astype(float); o=(key('6e483a')|key('895d4e')).astype(float)
        def box(a,r):
            s=np.zeros((h,w))
            for j in range(-r,r+1):
                for i in range(-r,r+1): s+=np.roll(np.roll(a,j,0),i,1)
            return s/(2*r+1)**2
        D=box(d,2); O=box(o,2); m=(D>.42)&(D+O>.8)&~rp; m=box(m.astype(float),1)>.3
        g=m&key('4b3129'); yy,xx=np.nonzero(g); gl=R['glass']; right=xx>w*.5
        im[yy,xx,:3]=np.where((((xx+yy)%9)<3)[:,None],gl[3],np.where(right[:,None],gl[2],gl[1]))
        e=m&key('6e483a'); im[e,:3]=hx('9a6548')
    if clean:
        im[...,3]=np.where(src[...,3]>127,255,0); im[...,3][DIRT(src)]=0
    return im,g
def DIRT(src):
    """집 바닥 흙 얼룩: 아래쪽에서 바깥과 이어진 흙빛만 지움"""
    h,w=src.shape[:2]; bg=(src[...,3]<128); d=np.zeros((h,w),bool)
    for c in ('d7cb9a','cfc493','c8bc8c'): d|=(src[...,:3]==hx(c)).all(-1)
    cand=d&(np.arange(h)[:,None]>h*.45); out=bg.copy()
    for _ in range(160):
        n=out.copy()
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): n|=np.roll(np.roll(out,dy,0),dx,1)&cand
        if (n==out).all(): break
        out=n
    return out&cand
LEAF={'2c542f':'3f8f52','49792a':'5aac48','72ac54':'9bd863','336b38':'3c9150','5a8f38':'63b34a','466b2e':'46954a','7fad2e':'a3d94f','81bf36':'b9e65c','1c6e5c':'2f9a78','30a178':'5cc795','2e8153':'3faa72','6a942c':'86c94a','304f33':'32754c','344c45':'357258','385150':'3f7a68','7db159':'a6dc68','a0d035':'c6ec5e','819f28':'93c845','64453a':'8a5a45','49342d':'6b4438','78564a':'a06c52','8c7063':'b98a6c','624154':'7a4f68','775066':'93627c','717641':'9c8a52'}
def bright(im,table=LEAF,gain=1.22,warm=(1.04,1.04,.98)):
    im=im.copy(); a=im[...,3]>127; px=im[a]; cs=np.unique(px[:,:3],axis=0); out=px.copy()
    for c in cs:
        k='%02x%02x%02x'%tuple(c); m=(px[:,:3]==c).all(1)
        out[m,:3]=hx(table[k]) if k in table else np.clip(255*(np.array(c)/255)**(1/gain)*np.array(warm),0,255)
    im[a]=out; im[...,3]=np.where(a,255,0); return im
def green(im,shift=(1,1,1)):
    """잎: 밝기 순서를 지켜 밝은 잎 색띠로(나무 줄기는 그대로 밝게)"""
    im=bright(im,{},1.35); a=im[...,3]>0; p=im[a][:,:3].astype(float); g=(p[:,1]>p[:,0]*1.02); l=p[g]@(.3,.59,.11); lo,hi=np.percentile(l,3),np.percentile(l,97)
    L=ramp('2f7d55','45994f','68b64c','94d457','c9ee80')*np.array(shift); t=np.clip((l-lo)/(hi-lo),0,1)*4; q=np.rint(t).astype(int); p[g,:3]=np.clip(L[q],0,255); im[a,:3]=p; return im
YAR=lambda c,r,w=1,h=1,up=0: load('raw/yar/iso-64x64-outside.png')[r*64-up:(r+h)*64,c*64:(c+w)*64]
def key_bg(im):
    im=im.copy(); bg=(im[...,0]<60)&(im[...,1]>235)&(im[...,2]<60); im[bg,3]=0; return im
def trim(im,g=None):
    ys,xs=np.nonzero(im[...,3]); b=(ys.min(),ys.max()+1,xs.min(),xs.max()+1); r=im[b[0]:b[1],b[2]:b[3]]; return (r,b) if g is None else (r,g[b[0]:b[1],b[2]:b[3]],b)
