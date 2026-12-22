# Рисует змеиную броню третьей земли: src/game/serpents_gear_art.js (формат как у more_art.js и pend_art.js). Запуск: python3 tools/snake_gear.py [лист.png]
import numpy as np, math, sys
from PIL import Image
rng=np.random.default_rng(11); BY=np.array([[0,.5],[.75,.25]])
hx=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],float)
def ramp(c,hot=1.0):
    c=hx(c); return [c*.2+np.array([4,8,16]),c*.4+np.array([2,6,12]),c*.66+np.array([0,2,4]),c*.95,np.minimum(255,c*1.15+22*hot),np.minimum(255,c*1.2+68*hot)]
# ─── материалы ───  (ramp, рельеф(x,y), блеск)
def scales(s=4,k=.55): 
    def f(x,y):
        r=np.floor(y/(s*.75)); u=(x+(r%2)*s/2)%s-s/2; v=y-r*s*.75; return k*np.clip(1-np.hypot(u/(s*.56),(v-s*.18)/(s*.62))**2,0,1)
    return f
belly=lambda s=4,k=.7:(lambda x,y:k*(1-((y%s)/s))**.6)
folds=lambda s=5,k=.5:(lambda x,y:k*(.5+.5*np.sin(x/s*2.2+np.sin(y*.12)*.8)))
weave=lambda k=.45:(lambda x,y:k*((np.floor(x/2)+np.floor(y/2))%2))
grain=lambda k=.3:(lambda x,y:k*N0[(y.astype(int)%64),(x.astype(int)%64)])
diam=lambda s=8,k=.5:(lambda x,y:k*(np.abs(((x)%s)-s/2)+np.abs((y%s)-s/2)<s*.34))
N0=rng.random((64,64)); N0=(N0+np.roll(N0,1,0)+np.roll(N0,1,1)+np.roll(N0,(1,1),(0,1)))/4*1.6-.3
flat=lambda x,y:x*0
class Pic:
    def __init__(s,w,h): s.w,s.h=w,h; s.H=np.full((h,w),-1.); s.R=np.zeros((h,w,6,3)); s.G=np.zeros((h,w),bool); s.S=np.ones((h,w)); s.Y,s.X=np.mgrid[0:h,0:w].astype(float); s.X+=.5; s.Y+=.5; s.over=[]
    def put(s,h,col,tex=flat,glow=0,spec=1.,hot=1.,z=None):
        m=h>-.5; hh=np.where(m,h+tex(s.X,s.Y)*(h>0),-1); up=m if z else m&(hh>=s.H); s.H[up]=hh[up]; s.R[up]=np.array(ramp(col,hot)); s.G[up]=bool(glow); s.S[up]=spec; return s
    def sym(s,f,*a,**k):
        h=f; s.put(h,*a,**k); s.put(h[:,::-1],*a,**k); return s
    def ell(s,cx,cy,rx,ry,h=1.,z=0.): d=((s.X-cx)/rx)**2+((s.Y-cy)/ry)**2; return np.where(d<1,z+h*np.sqrt(np.clip(1-d,0,1)),-1)
    def cap(s,x1,y1,x2,y2,r,h=1.,z=0.,r2=None):
        vx,vy=x2-x1,y2-y1; L=vx*vx+vy*vy or 1; t=np.clip(((s.X-x1)*vx+(s.Y-y1)*vy)/L,0,1); R=r+(0 if r2 is None else (r2-r)*t); d=np.hypot(s.X-x1-vx*t,s.Y-y1-vy*t)/np.maximum(R,.2); return np.where(d<1,z+h*np.sqrt(np.clip(1-d*d,0,1)),-1)
    def poly(s,P,h=1.,z=0.,bev=3.):
        ins=np.zeros((s.h,s.w),bool); dm=np.full((s.h,s.w),1e9); n=len(P)
        for i in range(n):
            (xi,yi),(xj,yj)=P[i],P[i-1]
            if yi!=yj: c=((yi>s.Y)!=(yj>s.Y))&(s.X<(xj-xi)*(s.Y-yi)/(yj-yi)+xi); ins^=c
            vx,vy=xj-xi,yj-yi; L=vx*vx+vy*vy or 1; t=np.clip(((s.X-xi)*vx+(s.Y-yi)*vy)/L,0,1); dm=np.minimum(dm,np.hypot(s.X-xi-vx*t,s.Y-yi-vy*t))
        return np.where(ins,z+h*np.minimum(1,dm/bev)**.7,-1)
    def line(s,pts,r=1.,h=1.,z=0.,r2=None):
        o=np.full((s.h,s.w),-1.); n=len(pts)-1
        for i in range(n): a=r if r2 is None else r+(r2-r)*i/n; b=r if r2 is None else r+(r2-r)*(i+1)/n; o=np.maximum(o,s.cap(*pts[i],*pts[i+1],a,h,z,b))
        return o
    def dot(s,x,y,c,g=1): s.over.append((int(x),int(y),c,g)); return s
    def cut(s,m): s.H[m>-.5]=-1; return s
    def done(s):
        H=s.H; on=H>-.5; P=np.pad(np.where(on,H,-9),1,constant_values=-9); sh=lambda dy,dx:np.where(P[1+dy:s.h+1+dy,1+dx:s.w+1+dx]<-5,H-.5,P[1+dy:s.h+1+dy,1+dx:s.w+1+dx])
        dx=sh(0,-1)-sh(0,1); dy=sh(-1,0)-sh(1,0); l=np.sqrt((dx*1.9)**2+(dy*1.9)**2+1); v=(-dx*1.9*-.5+0); v=((-dx)*-1.9*.5*-1+(-dy)*-1.9*.62*-1+.6)/l; v=((dx*-1.9*.5)+(dy*-1.9*.62)+.6)/l
        q=np.clip(v*4.7*s.S+.55+(np.tile(BY,(s.h//2+1,s.w//2+1))[:s.h,:s.w]-.375)*.7,0,5).astype(int); A=np.zeros((s.h,s.w,3)); yy,xx=np.where(on); q=np.where(s.G,np.maximum(q,3),q); A[yy,xx]=s.R[yy,xx,q[yy,xx]]
        for x,y,c,g in s.over:
            if 0<=x<s.w and 0<=y<s.h: A[y,x]=hx(c); on[y,x]=1; s.G[y,x]=g
        o=np.zeros_like(on); o[1:]|=on[:-1]; o[:-1]|=on[1:]; o[:,1:]|=on[:,:-1]; o[:,:-1]|=on[:,1:]; o&=~on; A[o]=(9,13,19); return A,on|o,s.G&~o
OUT={}; PEN={}
W,Hh=60,58; C=30
# туловище: sl — длина рукава (0 нет, 2 короткий, 3 длинный, 4 широкий), hem — низ, fl — расклёш
def torso(p,col,tex,sl=2,hem=50,fl=1,slc=None,stx=None,neck=4,spec=1.,wide=17):
    if sl: 
        L={2:24,3:40,4:41}[sl]; w={2:6,3:5,4:5.4}[sl]; w2={2:6.4,3:4.4,4:8.4}[sl]; p.sym(p.cap(C-15,12,C-15-(9 if sl==2 else 10),L,w,.9,0,w2),slc or col,stx or tex,spec=spec)
    P=[(C-neck,4),(C-wide+1,7),(C-wide,13),(C-13,22),(C-13,33),(C-13-fl*2,hem),(C+13+fl*2,hem),(C+13,33),(C+13,22),(C+wide,13),(C+wide-1,7),(C+neck,4),(C,8+neck*.6)]
    p.put(p.poly(P,1.3,.35,7),col,tex,spec=spec); return p
def belt(p,y,c,b='d8a83a',h=2.2): p.put(p.poly([(C-13.6,y-h),(C+13.6,y-h),(C+13.6,y+h),(C-13.6,y+h)],.5,1.7,1.5),c,grain(.2)); p.put(p.ell(C,y,3.4,3.2,.7,2.1),b); return p
def snakehead(p,x,y,s,c,eye='ffd04a',z=2.):
    p.put(p.ell(x,y,5.2*s,4.2*s,1.2,z),c,scales(3,.3)); p.put(p.cap(x,y+2*s,x,y+6*s,3.4*s,1.1,z,2.4*s),c)
    for q in(-1,1): p.put(p.ell(x+q*3*s,y+.4*s,1.3*s,1.1*s,.5,z+1.2),eye,glow=1); p.put(p.cap(x+q*1.6*s,y+7*s,x+q*1.4*s,y+9.4*s,.9*s,.6,z+.4,.3),'fff6e0')
def fang(p,x1,y1,x2,y2,r=2.2,z=2.,c='efe2c0'): p.put(p.cap(x1,y1,x2,y2,r,1,z,.5),c,spec=1.15)
def lotus(p,x,y,s,c='ff7ac0',z=2.):
    for a in(-1.25,-.75,-.3,.3,.75,1.25): p.put(p.cap(x,y+2*s,x+math.sin(a)*8*s,y+2*s-math.cos(a)*7*s,2.5*s,.9,z+.3*math.cos(a),1.),c,glow=1)
    p.put(p.cap(x,y+2*s,x,y-7*s,2.4*s,1,z+.7,.9),c,glow=1); p.put(p.ell(x,y+2*s,2.6*s,2*s,.6,z+1.2),'ffe08a',glow=1)
def gem(p,x,y,r,c,z=3.): p.put(p.ell(x,y,r+1.1,r+1.1,.5,z-.6),'c8902a'); p.put(p.ell(x,y,r,r,.9,z),c,glow=1); p.dot(x-r*.4,y-r*.4,'ffffff')
def fin(k,p,pen=0): (PEN if pen else OUT)[k]=(p,p.done())
B=lambda:Pic(W,Hh)
# ═══ ТЕЛО ═══
p=torso(B(),'1f5a56',scales(4,.7),2,48,1,'26706a'); 
for i in range(4): p.sym(p.line([(C-1.5,15+i*5),(C-7,14+i*5.2),(C-12.4,18+i*5)],1.5,1,1.6,.7),'efe2c0',spec=1.1)
p.put(p.cap(C,13,C,33,1.7,.8,1.9),'c8b48a'); p.sym(p.ell(C-17,12,7.4,6,1.2,1),'2c4a50',scales(5,.4)); 
for a in(-1,1): fang(p,C+a*17,8,C+a*24,2,2.2,1.8); fang(p,C+a*14,7.5,C+a*17,1.5,1.8,1.9)
belt(p,37,'4a3020'); fang(p,C-1.6,37,C-2.6,43,1.4,3); fang(p,C+1.6,37,C+2.6,43,1.4,3); fin('gs_fangmail',p)
p=torso(B(),'8a6a2c',flat,2,47,1,'2f6a4a',scales(4,.6),spec=1.1); p.put(p.poly([(C-8,11),(C+8,11),(C+9,34),(C-9,34)],.8,1.5,3),'d8c07a',belly(4,.8)); p.sym(p.ell(C-17,12,8,6.6,1.3,1),'a8842f',belly(3,.5)); p.sym(p.line([(C-9,11),(C-10,34)],1.1,.7,2.2),'ffd86a'); gem(p,C,13,2.4,'3ff0a8')
p.put(p.poly([(C-14,35),(C+14,35),(C+16,47),(C-16,47)],.8,1.5,2),'2f6a4a',scales(5,.8)); belt(p,35,'5a3a1c'); fin('gs_nagaplate',p)
p=torso(B(),'cfc296',scales(6,.45),2,48,1,'b8a878'); 
for P in([(C-9,12),(C-5,18),(C-8,24),(C-3,30)],[(C+10,14),(C+5,20),(C+8,27),(C+3,32)],[(C-3,30),(C+1,38),(C-3,46)],[(C-5,18),(C+1,21)],[(C-16,14),(C-20,20)],[(C+16,14),(C+21,22)]): p.put(p.line(P,.95,.4,2.2,.5),'3ff0d8',glow=1)
p.sym(p.poly([(C-17,6),(C-9,9),(C-12,17),(C-22,17),(C-25,11)],1,1.2,3),'e6dcb4',grain(.4)); p.put(p.cap(C-12,37,C+12,37,1.8,.7,1.9),'6a5a3c',weave()); fin('gs_moltplate',p)
p=torso(B(),'1c5c66',folds(5,.6),4,56,3.4,'237078'); p.put(p.poly([(C-4,8),(C+4,8),(C+6,56),(C-6,56)],.5,1.5,2),'0f3640',folds(3,.4)); 
for i,(q,c) in enumerate(((13,'c84a90'),(9,'e868ac'),(5,'ff9ad0'))): p.sym(p.cap(C-2,44+i*2,C-2-q,55-i*1.4,3.4,.9,1.6+i*.3,1.2),c)
p.sym(p.cap(C-3,9,C-17,12,3.2,.9,1.6,1.4),'e868ac'); lotus(p,C,18,.95); belt(p,33,'c84a90','ffe08a',1.8); p.sym(p.ell(C-25,41,8.4,2.2,.6,1.6),'ff9ad0',glow=1); fin('gs_lotusrobe',p)
p=torso(B(),'2c3a1e',folds(6,.6),4,56,3,'344624'); p.put(p.poly([(C-13,6),(C+13,6),(C+9,19),(C,25),(C-9,19)],.8,1.6,3),'4a5a24',scales(4,.5)); 
for x,l in((-13,6),(-8,9),(-3,5),(3,8),(8,6),(13,9)): p.put(p.cap(C+x,50-l,C+x,54,1.5,.8,1.9,1.),'b8ff3a',glow=1)
for x,c in((-9,'8be05a'),(-3,'ffb04a'),(3,'b8ff3a'),(9,'d06aff')): p.put(p.cap(C+x,36,C+x,41,2,.9,2.4),c,glow=1); p.put(p.cap(C+x,33.4,C+x,34.6,1.2,.8,2.6),'8a5a34')
p.put(p.cap(C-13,33,C+13,33,1.7,.7,1.9),'6a4424'); snakehead(p,C,10,.8,'6a8a2c','ff5a3a',2.2); fin('gs_venomrobe',p)
p=torso(B(),'33285c',folds(5,.5),4,56,3.2,'3d3070'); m=p.ell(C,18,8.4,8.4,.8,2.); m2=p.ell(C+3.6,16,7.2,7.2); p.put(np.where(m2>-.5,-1,m),'e8e6ff',glow=1); p.put(p.line([(C+3,14),(C+6,18),(C+2,21),(C+5,25)],1.3,.7,2.6,.6),'b8a0ff',glow=1)
for x,y in((-9,30),(7,33),(-5,40),(11,43),(-12,47),(2,48),(-24,30),(24,33),(-26,38)): p.dot(C+x,y,'ffffff'); p.dot(C+x+1,y,'b8a0ff'); p.dot(C+x,y+1,'b8a0ff'); p.dot(C+x-1,y,'b8a0ff'); p.dot(C+x,y-1,'b8a0ff')
p.sym(p.cap(C-4,6,C-17,9,2.6,.9,1.6,2.),'c8c4e8',belly(3,.4)); belt(p,35,'5a4a9a','e8e6ff',1.6); p.put(p.cap(C-16,54,C+16,54,1.6,.5,2),'c8c4e8'); fin('gs_moonrobe',p)
p=torso(B(),'25242c',grain(.35),2,44,0,'2c2b34'); 
for i in range(4): p.put(p.poly([(C,10+i*8.4),(C+5.4,14.2+i*8.4),(C,18.4+i*8.4),(C-5.4,14.2+i*8.4)],.6,1.6,2),'5fbf3a',scales(3,.4)); p.sym(p.poly([(C-10,14+i*8.4),(C-6.6,17+i*8.4),(C-10,20+i*8.4),(C-13,17+i*8.4)],.4,1.6,2),'2f6a28')
p.sym(p.line([(C-3,7),(C-12,9),(C-17,13)],2.,.8,1.8),'3a6a2c',belly(3,.4))
for i in range(3): p.put(p.cap(C-4,16+i*8.4+2.2,C+4,16+i*8.4+2.2,.8,.5,2.6),'d8d0b0')
belt(p,42,'3a2418','8be05a',1.8); fin('gs_viperjack',p)
p=torso(B(),'c0b48c',scales(5,.4),3,57,2.6,'b0a47c'); p.put(p.poly([(C-3,9),(C+3,9),(C+7,57),(C-7,57)],.4,1.5,2),'1a4a50',folds(3,.4)); p.sym(p.poly([(C-3,8),(C-12,8),(C-8,20),(C-3,27)],.7,1.9,2),'e6dcb8'); 
for y in(28,34,40): p.sym(p.ell(C-6,y,1.6,1.6,.7,2.),'3ff0d8',glow=1)
p.sym(p.poly([(C-13,38),(C-7,38),(C-7.5,44),(C-14,44)],.5,1.8,1.4),'9a8e66'); p.sym(p.ell(C-25,39,5.4,2.6,.8,1.5),'8a7e56'); fin('gs_shedcoat',p)
p=torso(B(),'3a4a5c',weave(.3),0,43,0,wide=15); 
for r in range(6):
    for q in range(-2,3):
        x=C+q*5.4+(r%2)*2.7-1.3; y=11+r*5.4
        if abs(x-C)<13: p.put(p.poly([(x-2.8,y-2.6),(x+2.8,y-2.6),(x+1.6,y+2),(x,y+4),(x-1.6,y+2)],.9,1.4+r*.02,1.6),['9adcf0','c8f2ff','7cc4e4'][(r+q)%3],spec=1.2); (r+q)%4==0 and p.dot(x-1,y-1,'ffffff')
p.sym(p.cap(C-9,5,C-15,9,2.6,1,1.8,2.),'c8f2ff'); belt(p,42,'2a3444','c8f2ff',1.6); fin('gs_glassvest',p)
p=torso(B(),'4a3a28',grain(.4),2,46,.6,'2f6a3c',folds(3,.5)); 
for P in([(C-13,42),(C-6,35),(C-9,27),(C,21),(C-5,13),(C+2,8)],[(C+13,44),(C+5,36),(C+10,28),(C+3,22),(C+9,14),(C+4,8)]): p.put(p.line(P,1.6,.9,1.9,1.2),'3f8a3a')
for x,y,a in((-9,37,1),(-3,31,-1),(-8,24,-1),(-2,17,1),(8,39,1),(4,31,-1),(10,25,1),(5,17,-1),(-16,16,1),(17,18,-1)): p.put(p.cap(C+x,y,C+x+a*4,y-3,2.1,.8,2.2,.6),'6ac04a')
for x,y,c in((-6,28,'ff5ab0'),(7,33,'3ff0d8'),(0,20,'ffd04a'),(-10,41,'3ff0d8'),(3,12,'ff5ab0')): p.put(p.ell(C+x,y,2.2,2.2,.7,3),c,glow=1); p.dot(C+x,y,'ffffff')
fin('gs_vinejack',p)
p=torso(B(),'7a4a1c',scales(4,.6),2,45,.4,'5a3414'); p.sym(p.poly([(C-2,4),(C-13,0.6),(C-25,7),(C-24,15),(C-13,15),(C-4,12)],1.1,1.4,4),'c8862a',belly(4,.5)); 
for q in(-1,1): p.put(p.ell(C+q*15,8,3.6,3.2,.4,2.6),'1a1014'); p.put(p.ell(C+q*15,8,2,1.8,.4,3),'fff0b0',glow=1)
p.put(p.poly([(C-6,14),(C+6,14),(C+8,43),(C-8,43)],.7,1.5,3),'e8c88a',belly(4,.9)); belt(p,36,'3a2414'); fin('gs_cobravest',p)
p=torso(B(),'b09a54',lambda x,y:.6*((np.floor(x/3)+np.floor(y/4))%2)+.15*np.sin(y*3),2,50,1.4,'a08a48'); 
for y in(16,26,46): p.put(p.cap(C-14,y,C+14,y,1.4,.6,1.9),'2f7a70',weave()); [p.put(p.ell(C+x,y,1.5,1.5,.6,2.4),'5affe0',glow=1) for x in range(-12,13,6)]
for x in range(-14,15,4): p.put(p.cap(C+x,47,C+x+(1 if x%8 else -1),54,1.2,.6,.8,.4),'8a7a3c')
p.put(p.line([(C-3,6),(C,14),(C+3,6)],1.,.6,2),'2f7a70'); belt(p,36,'2f7a70','d8c07a',1.8); fin('gs_reedtunic',p)
p=torso(B(),'123a40',scales(4,.8),2,50,1.6,'174a50'); 
for i in range(5): p.sym(p.line([(C-2,30+i*4.4),(C-8,28+i*4.4),(C-13.4,31+i*4.4)],1.,.5,1.9,.5),'3ff0d8',glow=1)
p.sym(p.ell(C-17,11.6,9,7,1.4,1.1),'1c5c60',scales(5,.6)); p.sym(p.line([(C-24,8),(C-17,5.4),(C-10,8)],1.1,.6,2.6),'5affe0',glow=1); p.put(p.line([(C-10,13),(C-12,20),(C-5,26),(C+5,26),(C+12,20),(C+10,13)],2.6,1.1,1.9),'d89a2a',scales(3,.4)); snakehead(p,C,13,1.05,'e8b03a','ff4a3a',2.6); 
for a in(-1,1): fang(p,C+a*20,6,C+a*27,0,2.2,2)
belt(p,31,'0c2a30','ffd04a',1.4); fin('gs_mother',p)
p=torso(B(),'c8902a',scales(4,.8),2,49,1.4,'a87420',spec=1.1); p.sym(p.poly([(C-6,5),(C-15,-1),(C-28,6),(C-27,18),(C-18,20),(C-9,14)],1.2,1.5,4),'2f7a4a',belly(4,.6)); p.sym(p.line([(C-7,4.6),(C-15,.8),(C-27,7),(C-26,17)],1.,.6,2.8),'ffe08a'); 
for q in(-1,1): p.put(p.ell(C+q*18,10,2.8,2.6,.6,3),'ff5a2a',glow=1); p.dot(C+q*18-1,9,'fff0b0')
p.put(p.poly([(C,14),(C+7,21),(C+5,30),(C,35),(C-5,30),(C-7,21)],.9,1.8,3),'e8b84a',spec=1.2); gem(p,C,23,3.4,'2ff08a',3.2); belt(p,39,'2f5a34','ffe08a'); p.put(p.poly([(C-6,42),(C+6,42),(C+4,55),(C,58),(C-4,55)],.6,1.8,2),'2f7a4a',belly(3,.5)); fin('gs_king',p)
# ═══ ГОЛОВА ═══
D=lambda w=52,h=46:Pic(w,h)
p=D(); c=26; p.put(p.poly([(c-9,4),(c-21,10),(c-25,22),(c-20,34),(c-10,40),(c+10,40),(c+20,34),(c+25,22),(c+21,10),(c+9,4)],1.2,.2,8),'c8862a',belly(4,.5)); p.put(p.ell(c,24,12,14,1.6,1),'8a5a1c',scales(4,.5)); p.put(p.poly([(c-8,22),(c+8,22),(c+6,38),(c-6,38)],.4,2.4,2),'0c0a10')
for q in(-1,1): p.put(p.ell(c+q*17,20,3.6,4.4,.5,1.8),'1a1014'); p.put(p.ell(c+q*17,20,1.8,2.4,.4,2.4),'fff0b0',glow=1); fang(p,c+q*6,23,c+q*5,32,1.7,3.2); p.put(p.ell(c+q*5,15,2.2,1.7,.5,3),'ff5a2a',glow=1)
p.put(p.line([(c-9,21),(c,18.6),(c+9,21)],1.5,.8,3),'ffd86a'); fin('gs_cobrahelm',p)
p=D(48,50); c=24; p.put(p.poly([(c,1),(c-13,7),(c-18,22),(c-19,42),(c-10,48),(c+10,48),(c+19,42),(c+18,22),(c+13,7)],1.3,.2,8),'2a3a30',folds(6,.4)); p.put(p.ell(c,26,11,14,.2,2),'0a0c10',spec=.3)
for i,x in enumerate((-9,-5.6,-2,2,5.6,9)): fang(p,c+x,11.6+abs(x)*.35,c+x*.92,19+abs(x)*.2,1.7,2.8)
p.sym(p.ell(c-4.4,25,1.9,1.2,.4,2.8),'8be05a',glow=1); p.sym(p.line([(c-12,12),(c-14,26),(c-12,42)],1.4,.7,1.9),'5a7a3a',belly(3,.6)); p.put(p.ell(c,44,5,3,.8,2),'5fbf3a',scales(3,.4)); fin('gs_fanghood',p)
p=D(48,50); c=24
for i in range(9): a=math.pi*(1.08+i*.105); x,y=c+math.cos(a)*11,20+math.sin(a)*11; X,Y=c+math.cos(a)*(19+i%2*3),21+math.sin(a)*(18+i%2*3); p.put(p.line([(x,y),((x+X)/2+2*(-1)**i,(y+Y)/2),(X,Y)],2.2,1,.8,1.6),['5a8a5a','3f7a5a'][i%2],belly(3,.4)); p.put(p.ell(X,Y,2.6,2.3,1,1.4),'6aa86a'); p.dot(X-1,Y,'ff5a3a'); p.dot(X+1,Y,'ff5a3a')
p.put(p.poly([(c-11,17),(c+11,17),(c+11,31),(c+6,41),(c,45),(c-6,41),(c-11,31)],1.3,1.6,6),'b8c4b8',grain(.35)); p.sym(p.poly([(c-9,25),(c-2.6,27),(c-3,30),(c-8.6,28.6)],.2,3.2,1),'c8fff0',glow=1); p.put(p.cap(c,27,c,34,1.4,.8,2.8,1.8),'c8d4c8'); p.put(p.cap(c-3.6,38.4,c+3.6,38.4,.9,.3,3),'4a5a54'); p.put(p.line([(c+4,18),(c+6,23),(c+4,26)],.6,.2,3.1),'3a4a44'); fin('gs_gorgonmask',p)
p=D(54,38); c=27; p.put(p.poly([(c-20,22),(c+20,22),(c+18,32),(c-18,32)],1,1,3),'d8a83a',belly(3,.3),spec=1.1)
for x,h in((-17,9),(-9,14),(9,14),(17,9)): p.put(p.cap(c+x,24,c+x*1.12,24-h,3.6,1,1.4,.9),'ff7ac0',glow=1)
p.put(p.cap(c-4.6,24,c-6.4,7,3.8,1,1.6,1),'ff9ad0',glow=1); p.put(p.cap(c+4.6,24,c+6.4,7,3.8,1,1.6,1),'ff9ad0',glow=1); p.put(p.cap(c,25,c,3,4.2,1.1,2,1.),'ffc0e4',glow=1); gem(p,c,27,3,'3ff0d8',3.4); p.sym(p.ell(c-11,27,1.9,1.9,.6,2.6),'ffffff',glow=1); fin('gs_lotuscrown',p)
p=D(48,48); c=24; p.put(p.ell(c,22,16,18,1.6,.4),'6ab8d8',flat,spec=1.1); 
for P in([(c,3),(c-11,10),(c-6,20),(c,16)],[(c,3),(c+11,10),(c+6,20),(c,16)],[(c-11,10),(c-16,24),(c-8,30),(c-6,20)],[(c+11,10),(c+16,24),(c+8,30),(c+6,20)]): p.put(p.poly(P,.8,1.8,2.4),['a8e4f8','d8f8ff','8ad0ec','b8ecfc'][len(p.over)%4],spec=1.2); p.dot(P[1][0]*.6+P[2][0]*.4,P[1][1]*.6+P[2][1]*.4,'ffffff')
p.put(p.poly([(c-9,24),(c+9,24),(c+7,40),(c-7,40)],.2,2.7,2),'0e1a26'); p.sym(p.poly([(c-16,24),(c-9,28),(c-8,44),(c-14,38)],.9,1.8,2),'9adcf0',spec=1.2); fang(p,c-4,25,c-3.4,33,1.4,3.2,'d8f8ff'); fang(p,c+4,25,c+3.4,33,1.4,3.2,'d8f8ff'); p.put(p.poly([(c,-1),(c+3,8),(c,15),(c-3,8)],.9,3,2),'ffffff',glow=1); fin('gs_glasshelm',p)
p=D(54,50); c=27; p.put(p.ell(c,25,16,18,1.7,.4),'154048',scales(4,.7)); p.put(p.poly([(c-9,27),(c+9,27),(c+6,44),(c-6,44)],.2,2.4,2),'060a10')
for q in(-1,1):
    for i in range(3): fang(p,c+q*(11+i*1.6),17-i*4,c+q*(20+i*2.6),7-i*4.4+2,2.4-i*.2,1.6,'2c6a6a')
    p.put(p.poly([(c+q*4,20),(c+q*13,17),(c+q*12,23),(c+q*5,24)],.3,2.8,1),'ffd04a',glow=1); fang(p,c+q*6,27,c+q*5,38,1.9,3.2); p.put(p.line([(c+q*14,24),(c+q*15,33),(c+q*11,41)],1.1,.6,2,.6),'3ff0d8',glow=1)
p.put(p.line([(c,7),(c,14),(c,22)],1.8,.8,2.6,1.),'3ff0d8',glow=1); fin('gs_motherhelm',p)
# ═══ ПЛЕЧИ ═══
p=D(54,54); c=27; p.put(p.poly([(c-8,5),(c-18,12),(c-24,48),(c-14,52),(c,48),(c+14,52),(c+24,48),(c+18,12),(c+8,5)],1,.2,7),'256a62',scales(5,.8)); p.put(p.poly([(c-3,8),(c+3,8),(c+6,50),(c-6,50)],.2,1.6,2),'0e2c30',folds(3,.4)); p.sym(p.cap(c-6,7,c-17,12,3.4,1,1.4,2.6),'3f9a8a',belly(3,.6)); gem(p,c,9,2.6,'5affe0'); fin('gs_scalecape',p)
p=D(58,54); c=29; p.put(p.poly([(c-6,3),(c-20,2),(c-28,14),(c-24,30),(c-17,50),(c,53),(c+17,50),(c+24,30),(c+28,14),(c+20,2),(c+6,3)],1.2,.2,7),'b8761f',belly(5,.6)); p.put(p.poly([(c-4,8),(c+4,8),(c+8,52),(c-8,52)],.3,1.7,2),'3a1e10',folds(4,.4))
for q in(-1,1): p.put(p.ell(c+q*17,17,5.4,6,.4,1.9),'1a1014'); p.put(p.ell(c+q*17,17,3,3.4,.5,2.4),'ffe9a0',glow=1); p.put(p.ell(c+q*17,17,1.2,2.4,.3,3),'1a1014')
p.put(p.cap(c-6,6,c+6,6,2.2,.9,2.4),'ffd86a'); fin('gs_cobracape',p)
p=D(54,54); c=27; p.put(p.poly([(c-7,4),(c-19,11),(c-25,44),(c-19,40),(c-16,52),(c-9,43),(c-4,53),(c+2,44),(c+8,53),(c+13,42),(c+20,50),(c+24,40),(c+19,11),(c+7,4)],.9,.2,6),'d0c498',scales(6,.5)); 
for P in([(c-15,16),(c-11,24),(c-15,33),(c-10,42)],[(c+13,14),(c+16,25),(c+11,35)],[(c-4,14),(c-1,24),(c-5,33)]): p.put(p.line(P,.9,.4,1.8,.4),'3ff0d8',glow=1)
p.put(p.line([(c-14,9),(c,13),(c+14,9)],2.4,.9,1.6),'8a7a50',weave()); fin('gs_moltcape',p)
p=D(58,50); c=29
for r,(n,y,R,col) in enumerate(((7,20,22,'8a2f68'),(6,17,17,'c84a90'),(5,14,12,'ff8ac8'))):
    for i in range(n): a=(i-(n-1)/2)*(2.3/n); p.put(p.cap(c+math.sin(a)*5,8,c+math.sin(a)*R*1.2,8+math.cos(a)*(R+10),4.4-r*.4,.9,.3+r*.55,1.4),col,glow=r==2)
p.put(p.cap(c-10,7,c+10,7,3.,1,2.2),'1f6a68',scales(3,.4)); gem(p,c,8,2.8,'ffe08a',3.2); fin('gs_lotusmantle',p)
p=D(60,40); c=30
for q in(-1,1): 
    for i in range(3): p.put(p.ell(c+q*(17+i*2.4),13+i*6.4,11-i*1.4,6.6,1.3,1.4-i*.35),['c8862a','a86a1e','8a5216'][i],scales(4,.5)); p.put(p.line([(c+q*(8+i*3),17+i*6),(c+q*(19+i*2),19+i*6.6),(c+q*(28-i),15+i*6)],.9,.5,2.2-i*.3),'ffd86a')
    for i in range(3): fang(p,c+q*(13+i*5),9-i,c+q*(15+i*7),0+i*2,2.2,2.4)
    p.put(p.ell(c+q*17,13,2.4,2.4,.6,3),'2ff08a',glow=1)
p.put(p.cap(c-9,12,c+9,12,2.,.7,.9),'4a3020',weave()); fin('gs_kingpauldrons',p)
# ═══ РУКИ ═══ пара
def pair(f,w=54,h=46):
    p=D(w,h); f(p,15,-1); f(p,w-15,1); return p
def glove(p,x,q,col,tex,fing=1,cuff=None):
    p.put(p.cap(x,6,x+q*1,24,8,1.2,.2,7),cuff or col,tex); p.put(p.ell(x+q*1,29,7,7,1.3,.5),col,tex)
    if fing:
        for i in range(4): p.put(p.cap(x-4.6+i*3.3+q,32,x-5+i*3.6+q,40-abs(i-1.5)*1.4,1.8,.9,.9,1.4),col,grain(.2))
        p.put(p.cap(x-q*5,28,x-q*9,34,2,.9,.8,1.5),col)
def f1(p,x,q):
    glove(p,x,q,'3a2a24',grain(.3),1); 
    for i in range(3): p.put(p.line([(x-8,8+i*6.4),(x,10.6+i*6.4),(x+8,7+i*6.4)],2.4,1.1,1.6),['3f9a4a','5fbf4a','3f9a4a'][i],scales(3,.5))
    p.put(p.ell(x+q*2,27,4.4,3.4,1.1,2.2),'6acf5a',scales(3,.3)); p.dot(x+q*2-2,26,'ffd04a'); p.dot(x+q*2+2,26,'ffd04a'); p.put(p.line([(x+q*2,30),(x+q*2,34)],.6,.3,2.8),'ff4a5a',glow=1)
fin('gs_coilcuffs',pair(f1))
def f2(p,x,q):
    glove(p,x,q,'2a4a34',scales(4,.6),1); 
    for i in range(4): fang(p,x-4.8+i*3.5+q,38-abs(i-1.5)*1.2,x-5.6+i*3.9+q,45-abs(i-1.5),1.3,2)
    p.put(p.cap(x-7,9,x+7,9,2,.7,1.4),'8a6a34'); p.put(p.ell(x,17,2.6,3.4,.6,1.6),'8be05a',glow=1)
fin('gs_clawgloves',pair(f2))
def f3(p,x,q):
    p.put(p.cap(x,7,x,30,7.6,1.2,.2,5.8),'2f6a78',folds(4,.4)); 
    for i in range(5): p.put(p.line([(x-7.4,8+i*5),(x+7,11+i*5)],1.3,.7,1.4),'d8c8a0',weave()); p.put(p.ell(x-3+i%3*3,9.6+i*5,1.7,1.7,.7,2.2),['ff7ac0','3ff0d8','ffe08a'][i%3],glow=1)
    p.put(p.ell(x+q,34,6,5.4,1,.2),'c89a78')
fin('gs_beadwraps',pair(f3))
def f4(p,x,q):
    glove(p,x,q,'5aa8c8',flat,1)
    for i in range(3): p.put(p.poly([(x-8.6+i*.4,5+i*6),(x+8.6-i*.4,5+i*6),(x+6.4,11+i*6),(x,13.6+i*6),(x-6.4,11+i*6)],1,1.6-i*.1,2),['d8f8ff','a8e4f8','8ad0ec'][i],spec=1.2); p.dot(x-3,7+i*6,'ffffff')
    for i in range(4): p.put(p.poly([(x-6+i*3.4+q,33),(x-3+i*3.4+q,33),(x-4.4+i*3.6+q,42-abs(i-1.5))],.8,2,1.2),'c8f2ff',spec=1.2)
fin('gs_glassgaunt',pair(f4))
def f5(p,x,q):
    glove(p,x,q,'154048',scales(4,.7),1); p.put(p.poly([(x-9,4),(x+9,4),(x+7,14),(x,18),(x-7,14)],.9,1.6,3),'d89a2a',scales(3,.4)); p.put(p.line([(x-5,18),(x,24),(x+5,18)],1.,.5,2),'3ff0d8',glow=1); p.put(p.ell(x,8.6,2.6,2.6,.7,2.6),'3ff0d8',glow=1); p.dot(x-1,7.6,'ffffff')
    for i in range(4): p.put(p.ell(x-4.6+i*3.3+q,33,1.6,1.4,.7,2.2),'e8b03a')
fin('gs_mothergrip',pair(f5))
# ═══ НОГИ ═══
def boot(p,x,q,col,tex,top=5): p.put(p.cap(x,top,x,30,7.2,1.2,.2,5.8),col,tex); p.put(p.cap(x,34,x+q*8,36,5.6,1.2,.4,4.4),col,tex); p.put(p.cap(x-5,40.6,x+q*11,40.6,1.7,.5,.5),'2a1c16')
def g1(p,x,q): boot(p,x,q,'2f7a5a',scales(4,.7)); p.put(p.cap(x-7,7,x+7,7,2.4,.8,1.2),'c8b48a',belly(2,.5)); p.put(p.cap(x-6,29,x+6,29,1.5,.7,1.4),'6a4424')
fin('gs_scaleboots',pair(g1,58))
def g2(p,x,q):
    boot(p,x,q,'3a3038',grain(.3)); 
    for i in range(4): p.put(p.line([(x-7,6+i*6.6),(x,9.6+i*6.6),(x+7,5.4+i*6.6)],2.3,1.1,1.5),['c85a2c','e88a4a'][i%2],scales(3,.5))
    p.put(p.ell(x+q*6,34,5,3.4,1.1,1.8),'e88a4a',scales(3,.3)); p.dot(x+q*8,33,'ffe04a'); p.dot(x+q*5,33,'ffe04a')
fin('gs_coilgreaves',pair(g2,58))
def g3(p,x,q):
    boot(p,x,q,'1c5c66',folds(4,.5)); 
    for a in(-1,0,1): p.put(p.cap(x,18,x+a*6.4,5+abs(a)*3,3.4,1,1.4-abs(a)*.3,1.),'ff8ac8',glow=1)
    p.put(p.ell(x,19,2.6,2.4,.7,2.4),'ffe08a',glow=1); p.put(p.cap(x-6,28,x+6,28,1.4,.6,1.4),'d8a83a')
fin('gs_lotusshins',pair(g3,58))
def g4(p,x,q):
    boot(p,x,q,'c8902a',belly(4,.8)); p.put(p.poly([(x-7,2),(x+7,2),(x+6,12),(x,17),(x-6,12)],1,1.6,3),'ffd86a',spec=1.1); p.put(p.ell(x,8,2.6,2.6,.7,2.6),'2ff08a',glow=1); fang(p,x+q*7,12,x+q*12,4,1.8,1.5)
fin('gs_goldgreaves',pair(g4,58))
# ═══ АМУЛЕТЫ ═══ подвеска отдельно, для значка добавляется шнур
Q=lambda w=30,h=34:Pic(w,h)
def pend(k,p,cord='6a5a44'):
    fin(k,p,1); A=Pic(48,52); (P,_)=PEN[k]; y0,x0=52-P.h-1,24-P.w//2; A.H[y0:y0+P.h,x0:x0+P.w]=P.H; A.R[y0:y0+P.h,x0:x0+P.w]=P.R; A.G[y0:y0+P.h,x0:x0+P.w]=P.G; A.S[y0:y0+P.h,x0:x0+P.w]=P.S; A.over=[(x+x0,y+y0,c,g) for x,y,c,g in P.over]
    top=y0+int(np.where((P.H>-.5).any(1))[0][0]); L=[(24+s*t*1.0,0) for s in(1,) for t in(0,)]
    for s in(-1,1): h=A.line([(24+s*1,top+1),(24+s*9,top-7),(24+s*15,top-15),(24+s*17,1)],1.1,.7,.1); A.put(np.where(A.H>-.5,-1,h),cord,weave(.5))
    fin(k,A)
c=15
p=Q(); p.put(p.ell(c,18,13,9.6,1.2,.3),'c8902a',belly(3,.4)); p.put(p.ell(c,18,10,7,1,1.2),'8be05a',glow=1); p.put(p.ell(c,18,1.9,6.4,.4,2.6),'0a1010'); p.dot(c-5,14,'ffffff'); p.dot(c-4,14,'ffffff'); p.put(p.ell(c,6,3,3,.7,1),'e8b84a'); pend('gs_eyecharm',p)
p=Q(); p.put(p.ell(c,6,3.2,3.2,.7,1.6),'c8a050')
for q,col in((-1,'e87a3a'),(1,'3aa0e0')): p.put(p.line([(c+q*1,9),(c+q*7,14),(c-q*2,21),(c+q*6,28)],2.7,1.1,.6+.3*(q>0),1.8),col,scales(3,.4)); p.put(p.ell(c+q*7,29,3.6,2.8,1,1.6),col); p.dot(c+q*8,28,'ffff9a')
pend('gs_twincharm',p,'5a3a3a')
p=Q(32,32); c=16; lotus(p,c,17,1.35,'ff8ac8',1); p.put(p.ell(c,4.4,2.6,2.6,.7,1),'d8a83a'); p.put(p.line([(c-9,25),(c,28),(c+9,25)],1.6,.8,1),'2f8a70'); pend('gs_lotuscharm',p,'2f6a5a')
p=Q(34,36); c=17; R=11.4
for i in range(40): a=-1.2+i/39*5.7; p.put(p.ell(c+math.cos(a)*R,20+math.sin(a)*R,3.4-1.7*(i/39)**2,3.4-1.7*(i/39)**2,1.1,.5+i*.004),['d8a02a','f0c04a'][i//2%2],spec=1.05)
a=-1.2; p.put(p.ell(c+math.cos(a)*R+.6,20+math.sin(a)*R,5,4,1.3,1.6),'ffd86a',scales(3,.3)); p.dot(c+math.cos(a)*R+2,20+math.sin(a)*R-1,'ff4a3a'); p.dot(c+math.cos(a)*R-1,20+math.sin(a)*R-1,'ff4a3a'); p.put(p.ell(c,20,3.4,3.4,.8,.6),'3ff0d8',glow=1); p.dot(c-1,19,'ffffff'); pend('gs_ouroboros',p)
p=Q(26,36); c=13; p.put(p.ell(c,5,2.8,2.8,.7,1),'b8c0c8'); p.put(p.poly([(c,7),(c+5,17),(c+9,24),(c+6,31),(c,34),(c-6,31),(c-9,24),(c-5,17)],1.3,.4,5),'5aa0a0',spec=1.1); p.put(p.poly([(c,14),(c+4,22),(c+3,28),(c,30),(c-3,28),(c-4,22)],.7,1.8,2),'b0fff0',glow=1); p.dot(c-3,20,'ffffff'); pend('gs_tearcharm',p,'7a7a80')
p=Q(28,38); c=14; p.put(p.poly([(c-6,3),(c+6,3),(c+7,9),(c-7,9)],.8,1.6,2),'8a93a0',spec=1.1); p.put(p.poly([(c-6,9),(c+6,9),(c+5,18),(c+1,30),(c-4,37),(c-3,26),(c-6,17)],1.2,.6,2.6),'c8f2ff',spec=1.25); p.put(p.line([(c-1,11),(c,20),(c-2,31)],1,.4,2,.4),'ffffff',glow=1); pend('gs_glasstooth',p,'4a5a6a')
p=Q(34,38); c=17; p.put(p.poly([(c-6,6),(c-14,14),(c-13,25),(c-6,30),(c+6,30),(c+13,25),(c+14,14),(c+6,6)],1.1,.2,4),'c8902a',belly(3,.5)); snakehead(p,c,17,1.15,'ffd04a','ff4a3a',1.6); p.put(p.ell(c,5,3,3,.7,1),'8a5a1c'); p.sym(p.ell(c-10,18,1.8,2.4,.5,1.6),'3ff0d8',glow=1); pend('gs_goldhead',p,'8a5a1c')
p=Q(34,34); c=17; p.put(p.cap(c-10,28,c+9,10,4,1.2,.4,2.8),'e8dcf4',grain(.2)); p.put(p.ell(c+11,8,4.6,4.6,1.1,.9),'d0c0e8'); 
for i in range(4): x,y=c-6+i*4,24-i*3.8; p.put(p.ell(x,y,1.4,1.4,.1,2.4),'2a1a3a')
p.put(p.line([(c-3,30),(c+3,27),(c+8,29)],1.,.5,1),'b088ff',glow=1); p.put(p.line([(c-12,20),(c-9,16),(c-11,11)],1.,.5,1),'b088ff',glow=1); p.put(p.ell(c,6,2.4,2.4,.6,.6),'8a7aa0'); pend('gs_songcharm',p,'5a4a7a')
# ─── запись ───
def enc(A,m,G,ax=None):
    ys,xs=np.where(m); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); im=Image.fromarray(np.clip(A,0,255).astype(np.uint8)); u=np.unique(A[m].astype(np.uint8),axis=0)
    q=Image.fromarray(np.clip(A[m],0,255).astype(np.uint8)[None]).quantize(min(26,len(u)),method=0,dither=0); pal=q.getpalette(); li=np.array(q)[0]; idx=np.full(m.shape,-1); idx[m]=li; used=sorted(set(li),key=lambda i:-sum(pal[i*3:i*3+3])); ch={i:chr(97+j) for j,i in enumerate(used)}
    gl=''.join(ch[i] for i in used if (G&(idx==i)).sum()>(idx==i).sum()*.6); rows='|'.join(''.join(ch[idx[y,x]] if m[y,x] else '.' for x in range(x0,x1+1)) for y in range(y0,y1+1)); p=''.join('%02x%02x%02x'%tuple(pal[i*3:i*3+3]) for i in used)
    B=np.zeros(A.shape,np.uint8); B[:]=(26,30,38)
    for i in used: B[idx==i]=pal[i*3:i*3+3]
    return dict(w=x1-x0+1,h=y1-y0+1,gl=gl,pal=p,rows=rows,x0=x0),B
js=['// Змеиная броня третьей земли. Рисует tools/snake_gear.py, формат как у more_art.js и pend_art.js; gl — светящиеся тона','export const SNAKE_GEAR_ART = {']; sheet=Image.new('RGB',(10*186,math.ceil(len(OUT)/10)*180),(26,30,38))
for n,(k,(p,(A,m,G))) in enumerate(OUT.items()):
    e,B=enc(A,m,G); js.append(f"  {k}: {{ w: {e['w']}, h: {e['h']}, gl: '{e['gl']}', pal: '{e['pal']}', rows: '{e['rows']}' }},"); sheet.paste(Image.fromarray(B).resize((p.w*3,p.h*3),0),(n%10*186+3,n//10*180+3))
js+=['}','export const SNAKE_PEND_ART = {']
for k,(p,(A,m,G)) in PEN.items(): e,_=enc(A,m,G); js.append(f"  {k}: {{ w: {e['w']}, h: {e['h']}, ax: {p.w/2-e['x0']:.1f}, all: 0, pal: '{e['pal']}', rows: '{e['rows']}' }},")
open('src/game/serpents_gear_art.js','w').write('\n'.join(js)+'\n}\n'); sheet.save(sys.argv[1] if len(sys.argv)>1 else '/tmp/snake_gear.png'); print(len(OUT),len(PEN))
