# Рисует змеиное оружие третьей земли и складывает его в src/game/serpents_art.js (тот же формат, что relics_art.js)
import numpy as np, math, sys
from PIL import Image
rng=np.random.default_rng(3)
def hx(s): return tuple(int(s[i:i+2],16) for i in(0,2,4))
class Art:
    def __init__(s,w,h,gx,gy,k=.0135,d=3): s.w,s.h=w,h; s.a=np.zeros((h,w,3),int); s.m=np.zeros((h,w),bool); s.g=np.zeros((h,w),bool); s.grip=(gx,gy); s.k=k; s.d=d
    def px(s,x,y,c,g=0):
        x,y=int(round(x)),int(round(y))
        if 0<=x<s.w and 0<=y<s.h: s.a[y,x]=hx(c); s.m[y,x]=1; s.g[y,x]=bool(g)
    def stroke(s,pts,wd,ramp,glow=(),pat=None,cap=0):
        # вдоль линии: ramp от левого края к правому, glow — номера светящихся тонов
        P=np.array(pts,float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; n=int(L[-1]*3)
        for i in range(n+1):
            t=i/n; q=t*L[-1]; x=np.interp(q,L,P[:,0]); y=np.interp(q,L,P[:,1]); q2=min(L[-1],q+1); q1=max(0,q-1); dx=np.interp(q2,L,P[:,0])-np.interp(q1,L,P[:,0]); dy=np.interp(q2,L,P[:,1])-np.interp(q1,L,P[:,1]); l=math.hypot(dx,dy) or 1; nx,ny=-dy/l,dx/l
            if nx<0 or (abs(nx)<.01 and ny<0): nx,ny=-nx,-ny
            w=wd(t)
            for v in np.arange(-w,w+.01,.34):
                u=v/w if w>.4 else 0; j=int(min(len(ramp)-1,max(0,(u+1)/2*len(ramp)))); c=ramp[j]; gl=j in glow
                if pat:
                    r=pat(t,u,q)
                    if r: c,gl=r
                s.px(x+nx*v,y+ny*v,c,gl)
    def ball(s,cx,cy,r,ramp,glow=0,ry=None):
        ry=ry or r
        for y in range(int(cy-ry),int(cy+ry)+1):
            for x in range(int(cx-r),int(cx+r)+1):
                u,v=(x-cx)/r,(y-cy)/ry
                if u*u+v*v<=1.02: l=.5-.38*u-.5*v; s.px(x,y,ramp[int(min(len(ramp)-1,max(0,l*len(ramp))))],glow)
    def rows(s,x,y,txt,pal,mir=0):
        for j,r in enumerate(txt):
            for i,c in enumerate(r):
                if c in pal: s.px(x-i if mir else x+i,y+j,pal[c][0],pal[c][1])
    def outline(s,c='0a0f14'):
        m=s.m.copy(); o=np.zeros_like(m); o[1:]|=m[:-1]; o[:-1]|=m[1:]; o[:,1:]|=m[:,:-1]; o[:,:-1]|=m[:,1:]; o&=~m
        s.a[o]=hx(c); s.m|=o
def curve(f,n=60): return [f(i/n) for i in range(n+1)]
def handle(A,x,y0,y1,c='3a2418',l='7a5232',gem=('ff5a3a','ffd0a0','8a1a14'),metal=('7a5a1c','d8a83a','fff0a8')):
    A.stroke([(x,y0),(x,y1)],lambda t:2.1,[c,l,l,c],pat=lambda t,u,q:(c,0) if int(q+u*2)%4==0 else None); A.ball(x,y1+3,3.4,metal); A.ball(x,y1+3,1.7,(gem[2],gem[0],gem[1]),1)
# змеиная голова в профиль: гарда или навершие
HEAD=['...bbbb.....','..bcccccb...','.bcdccccccb.','bccccecccccb','bcccceccccoo','bccccccccff.','.bcccccb.f..','..bbccb.....','....bb......']
def head(A,x,y,c,mir=0): A.rows(x,y,HEAD,{'b':(c[0],0),'c':(c[1],0),'d':(c[2],0),'e':(c[3],1),'f':('fffaf0',0),'o':(c[0],0)},mir)
def coil(A,x,y0,y1,amp,turns,w,c,ph=0,front=None):
    for back in(1,0):
        for i in range(int((y1-y0)*4)+1):
            t=i/((y1-y0)*4); a=ph+t*turns*2*math.pi; z=math.cos(a)
            if (z<0)!=bool(back): continue
            X=x+math.sin(a)*amp; Y=y0+(y1-y0)*t
            for v in np.arange(-w,w+.01,.4):
                u=v/w; k=c[1] if back else c[2] if u<-.2 else c[1]; k=c[3] if (not back and int(t*turns*9)%2==0 and abs(u)<.4) else k; A.px(X+v*.35,Y+v,k,0 if k!=c[3] else 1)
        if back and front: front()
out={}
def fin(k,A): A.outline(); out[k]=A
teal=['0c2a30','1f7a74','5affe0','ffd04a']
# 1 Клык Ссаэры
A=Art(48,122,20,108); bl=curve(lambda t:(20+13*math.sin(t*1.9)*t+6*t*t,86-82*t)); A.stroke(bl,lambda t:6.2*(1-t**2.4)+.35,['e8fffa','8affec','2fa89c','1a6a6c','124a52','0e3a44'],(0,1),lambda t,u,q:(('c8fff4',1) if abs(u-.12)<.16 and int(q)%7<3 and .06<t<.8 else ('0a2a34',0) if abs(u-.12)<.24 and t<.85 else None))
handle(A,20,90,108,'14343a','2a6a6a'); head(A,21,82,teal); head(A,19,82,teal,1); A.ball(20,87,3,('8a1a14','ff5a3a','ffe0a0'),1); fin('s_fang',A)
# 2 Жало Близнецов
A=Art(34,86,17,74,.0165)
for sgn,r in((-1,['ffe0b0','ff9a4a','d85a1c','7a2a0c']),(1,['0c3a6a','1f7ac8','4ad8ff','d8f8ff'])):
    A.stroke(curve(lambda t:(17+sgn*(4.6*math.sin(t*math.pi*2.1+.5)*(1-t)**.6),56-54*t)),lambda t:3*(1-t**3)+.35,r,(0,) if sgn<0 else (3,))
handle(A,17,60,74,'2a1a2a','6a4a5a',('b06af0','f0d8ff','3a1a6a')); head(A,18,51,['4a1808','c85a24','ffb070','ffe04a'],1); head(A,17,51,['0c2a4a','2a7ab8','8ad8ff','8affff']); fin('s_twin',A)
# 3 Последняя Кожа
A=Art(42,124,21,110); gold=['fffbe0','ffe58a','f0b83a','c8861c','8a5a10','5a380a']
A.stroke([(21,86),(21,2)],lambda t:(4.4+2.6*math.sin(min(1,t*1.5)*math.pi))*(1-t**5)+.3 if t<1 else .3,gold,(0,),lambda t,u,q:(('fff8c8',1) if abs(u)<.14 and t<.88 else ('7a4c0c',0) if abs(u)<.26 and t<.88 else ('ffd870',0) if u>.25 and (int(q)+int(u*5))%4==0 else None))
handle(A,21,92,110,'4a2a10','a8722a',('3ff0d8','d8fff8','0c5a54')); coil(A,21,82,93,8,1,2.6,['5a380a','b8801c','ffe08a','fff8c8']); head(A,27,78,['5a380a','d8a030','ffe898','ff4a3a']); fin('s_gold',A)
# 4 Стеклянный Полоз
A=Art(38,122,17,108); 
A.stroke(curve(lambda t:(17+3.2*math.sin(t*9)*(1-t*.4),86-83*t)),lambda t:4.6*(1-t**3)+.35,['ffffff','d8f8ff','a0e4f4','78c8e0','d0f4ff','ffffff'],(0,5),lambda t,u,q:(('ffffff',1) if (int(q+u*6))%11==0 else ('5aa0bc',0) if abs(u-.1)<.13 else None))
handle(A,17,91,108,'2a4a5a','7ab8cc',('d8f8ff','ffffff','5aa0c0'),('5a7a8a','c0e8f4','ffffff')); head(A,18,83,['3a7088','a8e4f4','ffffff','ff8ae0']); head(A,16,83,['3a7088','a8e4f4','ffffff','ff8ae0'],1); fin('s_glass',A)
# 5 Копьё Храма
A=Art(34,150,17,104,.0145); 
A.stroke([(17,146),(17,34)],lambda t:1.6,['3a5a54','6a9a8c','2a4640']); 
def tip(): A.stroke([(17,36),(17,2)],lambda t:6.4*math.sin((.16+t*.84)*math.pi)**.8+.3,['e8fffa','9ff0e4','3fb8ac','1f7a78','145458'],(0,),lambda t,u,q:(('ffe08a',1) if abs(u)<.16 and t<.8 else None))
tip(); coil(A,17,40,86,5.4,2.4,2.4,['0c2a30','2a8a80','6ae8d8','ffd04a'],.6); head(A,18,30,['0c2a30','2a8a80','8affec','ffd04a']); A.ball(17,144,2.6,('7a5a1c','d8a83a','fff0a8')); fin('s_spear',A)
# 6 Секира Луны
A=Art(62,132,34,98,.0145); A.stroke([(34,126),(34,14)],lambda t:1.8,['2a2440','5a4e80','1c1830'])
for y in range(4,56):
    for x in range(2,41):
        r=math.hypot(x-32,(y-30)); r2=math.hypot(x-41,(y-30))
        if r<27 and r2>19.5:
            e=27-r; c='ffffff' if e<1.6 else 'd8d0ff' if e<3.4 else 'a090e8' if (r2-19.5)>4 else '6a5ab0'; A.px(x,y,c,e<1.6)
            if e>4 and (x*3+y*5)%17==0: A.px(x,y,'ffffff',1)
A.ball(34,30,6,('2a2440','6a5ab0','c8b8ff','ffffff')); A.ball(34,30,3,('5a3ae0','b0a0ff','ffffff'),1); head(A,38,24,['2a2440','7a6ac0','d0c8ff','ffd04a']); coil(A,34,48,84,4.6,2,2.2,['1c1830','4a3e80','8a7ad0','e8e0ff']); A.ball(34,127,3,('7a5a1c','d8a83a','fff0a8')); fin('s_moon',A)
# лотос: лепестки веером
def lotus(A,cx,cy,R,cols,n=7):
    for ring,(k,q) in enumerate(((1,0),(.72,1),(.44,2))):
        for i in range(n-ring):
            a=math.pi*(1-(i+.5)/(n-ring)) ; L=R*k; X=cx+math.cos(a)*L*.95; Y=cy-math.sin(a)*L
            A.stroke([(cx,cy),(cx+math.cos(a)*L*.62,cy-math.sin(a)*L*.42),(X,Y)],lambda t:R*.2*math.sin((.1+t*.9)*math.pi)**.7+.4,[cols[q+1],cols[q+2],cols[q+2],cols[q]],(3,) if ring<2 else (1,2))
    A.ball(cx,cy-R*.2,R*.24,('e8a030','ffe08a','ffffff'),1)
pink=['ffffff','ffc0e4','ff8ac8','e0509c','8a2464']
pk=['ffe8f6','c83a8c','ff6ab8','ff9ad4','ffc4e6']
# 7 Кадило Лотоса
A=Art(46,124,23,96,.0145); A.stroke([(23,118),(23,38)],lambda t:1.7,['3a2a14','9a7430','2a1c0c']); coil(A,23,52,82,4.2,2,2,['3a2a14','9a7430','ffd870','ff8ac8']); lotus(A,23,34,20,pk); 
A.stroke(curve(lambda t:(5+36*t,36+6*math.sin(t*math.pi))),lambda t:2.4,['ffe8a0','d8a83a','7a5a1c'],(0,)); A.ball(23,44,4.4,('5a3a10','c8923a','fff0a8')); A.ball(23,44,2,('c83a8c','ff8ac8','ffffff'),1); A.ball(23,119,3,('7a5a1c','d8a83a','fff0a8')); fin('s_censer',A)
# 8 Лук Королевской Кобры
def bow(A,cx,h,b,ramp,glow,wf): A.stroke(curve(lambda t:(cx+b*math.sin(t*math.pi)-5*math.sin(t*math.pi*3)*.6,4+(h-8)*t),90),wf,ramp,glow)
A=Art(40,124,25,62,.0125,3); bow(A,8,124,17,['c8ff9a','6ab83a','2a6a1c','143a10'],(0,),lambda t:1.2+2.5*math.sin(t*math.pi)); A.stroke([(9,6),(9,118)],lambda t:.4,['e8ffd8'],(0,))
A.stroke(curve(lambda t:(25+2.5*math.sin(t*math.pi),44+36*t)),lambda t:1.6+4.4*math.sin(t*math.pi)**1.4,['ffe898','e8b83a','a87a1c','6a4a10'],(),lambda t,u,q:(('3a2408',0) if abs(abs(u)-.45)<.16 and abs(t-.35)<.07 else ('ff5a2a',1) if abs(abs(u)-.45)<.12 and abs(t-.62)<.05 else None)); head(A,6,1,['143a10','5aa830','d8ff9a','ffd04a']); head(A,6,114,['143a10','5aa830','d8ff9a','ffd04a']); fin('s_bow',A)
# 9 Тростник Наги
A=Art(34,124,21,62,.0125,3); bow(A,7,124,15,['f0fff8','a8f0d0','4aa888','1f5a4a'],(0,),lambda t:1.1+1.5*math.sin(t*math.pi)); A.stroke([(8,6),(8,118)],lambda t:.4,['d8fff0'],(0,))
for t in(.16,.32,.5,.68,.84): x=7+15*math.sin(t*math.pi)-3*math.sin(t*math.pi*3); y=4+116*t; A.ball(x,y,2.6,('8a6a1c','e8c060','fff4c0')); A.ball(x,y,1.1,('8affd0','ffffff'),1)
for y,s in((22,1),(100,-1)): A.stroke([(17,y),(24,y-6*s),(30,y-14*s)],lambda t:1.8*(1-t)+.3,['8affd0','3a9a78'],(0,))
fin('s_reed',A)
# 10 Флейта без Языка
A=Art(40,130,20,92,.0145,4); A.stroke([(20,126),(20,30)],lambda t:2.4,['f8f0ff','d8c8f0','a890c8','6a5490'],(),lambda t,u,q:(('1a1028',0) if abs(u)<.42 and .3<t<.86 and int(q)%11<2 else ('d0a8ff',1) if abs(u)<.42 and .3<t<.86 and int(q)%11==2 else None))
A.stroke(curve(lambda t:(20+9*math.sin(t*4.7),32-24*t)),lambda t:2.8*(1-t*.45),['f8f0ff','d8c8f0','a890c8','6a5490'],()); A.ball(12,8,4,('5a2ab0','b088ff','ffffff'),1)
for y in(38,74,112): A.ball(20,y,4.2,('5a3a10','c8923a','fff0a8'),0,2.2)
coil(A,20,40,72,4.8,1.6,1.8,['2a1440','6a3ab0','b088ff','f0e0ff'],1); fin('s_flute',A)
# 11 Око Эвриалы
A=Art(44,128,22,92,.0145,4); A.stroke([(22,124),(22,42)],lambda t:2,['c8d4cc','8a9a94','4a5a54']); A.stroke(curve(lambda t:(22+15*math.cos(t*5.9+1.9),23-16*math.sin(t*5.9+1.9)),90),lambda t:3.4*(1-t*.45),['e8f8f0','a8b8b0','6a7a74','3a4a46'],(),lambda t,u,q:(('5a6a64',0) if int(q)%5==0 and abs(u)<.5 else None))
A.ball(22,23,8.4,('0c3a34','2a8a74','8ac8b0','e8fff4'),1); A.stroke([(22,17),(22,29)],lambda t:1.7*math.sin(t*math.pi)+.3,['0a1614']); A.ball(19,20,1.4,('ffffff','ffffff'),1); head(A,25,35,['3a4a46','98a8a0','e8f8f0','ff5a4a']); coil(A,22,52,84,4.4,2,2,['3a4a46','7a8a84','c8d4cc','8affd0']); fin('s_gaze',A)
# 12 Лотос Матери
A=Art(48,130,24,92,.0145,4); A.stroke([(24,126),(24,34)],lambda t:1.9,['8affe8','2a8a80','124a4a'],(0,)); coil(A,24,46,88,5,2.6,2.3,['0c2a30','1f6a68','3fd8c8','ffd04a']); lotus(A,24,33,22,pk,8)
for s in(-1,1): A.stroke([(24,44),(24+s*10,40),(24+s*16,46)],lambda t:2.6*math.sin((.2+t*.8)*math.pi)+.4,['8affe8','1f7a68'],(0,))
head(A,28,35,teal); A.ball(24,126,3,('0c5a54','3ff0d8','ffffff'),1); fin('s_lotus',A)
# ═══ Вторая дюжина: с прилавков Рынка и от новых хозяев ═══
# 13 Сабля Ашшура: широкий изгиб, капюшон кобры в гарде
A=Art(54,120,19,104); bl=curve(lambda t:(19+25*t**1.7-5*math.sin(t*math.pi),82-79*t)); A.stroke(bl,lambda t:(3.4+3.2*math.sin(min(1,t*1.15)*math.pi*.8))*(1-t**6)+.3,['fff4c0','ffd86a','e0a42c','9a6a14','5a8a3a','2f6a2c'],(0,),lambda t,u,q:(('b8ff5a',1) if abs(u-.05)<.12 and t<.85 and int(q)%5<3 else None))
A.stroke([(5,84),(12,78),(19,86),(26,78),(33,84)],lambda t:4.2*math.sin((.12+t*.76)*math.pi)+.6,['ffe08a','c8902a','6a4a10'],(0,)); A.ball(11,81,1.7,('1a1010','ff5a2a','ffe08a'),1); A.ball(27,81,1.7,('1a1010','ff5a2a','ffe08a'),1); handle(A,19,88,104,'1c3a1c','4a8a3a',('2ff08a','d8ffe8','0a5a34')); fin('s_king',A)
# 14 Пила Старой Кожи: позвоночник с зубьями
A=Art(44,122,22,108); 
for i in range(15):
    y=84-i*5.4; w=5.4*(1-(i/16)**2.4)+1; A.stroke([(22+w+3,y-4),(22+w-1,y)],lambda t:1.9*t+.3,['fffaf0','d8ccaa','8a7a58']); A.stroke([(22-w-3,y-4),(22-w+1,y)],lambda t:1.9*t+.3,['fffaf0','d8ccaa','8a7a58']); A.ball(22,y,w*.8,('6a5c40','b8a880','f0e6c8'),0,3); A.ball(22,y,1.4,('0c5a54','3ff0d8','e8fffa'),1)
A.stroke([(22,8),(22,1)],lambda t:2.2*(1-t)+.3,['fffaf0','d8ccaa']); handle(A,22,90,108,'4a4030','9a8a68',('3ff0d8','ffffff','0c5a54'),('6a5c40','c8b890','fff6e0')); head(A,23,83,['5a4c34','c8bc94','fffaf0','3ff0d8']); head(A,21,83,['5a4c34','c8bc94','fffaf0','3ff0d8'],1); fin('s_molt',A)
# 15 Жало Жреца: игла с каплей яда внутри
A=Art(30,86,15,74,.0165); A.stroke([(15,56),(15,2)],lambda t:3.6*(1-t**1.4)+.3,['d8ff9a','6ab83a','2a5a1c','3f7a2a','a8e06a'],(0,)); A.stroke([(15,52),(15,16)],lambda t:1.5*math.sin(t*math.pi)**.6+.2,['f0ffb0','c8ff3a'],(0,1)); A.ball(15,4,1.2,('c8ff3a','ffffff'),1)
A.stroke([(4,52),(9,60),(15,57),(21,60),(26,52)],lambda t:2.1,['8be05a','3a6a24','1c3a14']); A.ball(4,51,2,('6a9a2c','c8ff3a','ffffff'),1); A.ball(26,51,2,('6a9a2c','c8ff3a','ffffff'),1); handle(A,15,62,74,'1c2414','4a5a2c',('c8ff3a','ffffff','4a7a14')); fin('s_venom',A)
# 16 Лепесток Заводей: кинжал-цветок
A=Art(36,86,18,74,.0165); A.stroke([(18,56),(18,2)],lambda t:7*math.sin((.1+t*.9)*math.pi)**1.1+.4,['fff0fa','ffc0e4','ff8ac8','d84a9a','ff9ad4','ffd8ee'],(0,1),lambda t,u,q:(('ffffff',1) if abs(u)<.1 else ('b8327c',0) if abs(abs(u)-(.9*t))<.08 else None))
for s_ in(-1,1): A.stroke([(18,58),(18+s_*8,54),(18+s_*13,46)],lambda t:2.8*math.sin((.15+t*.85)*math.pi)+.3,['ffc0e4','e0509c','8a2464'],(0,)); 
A.ball(18,57,3.6,('a87a1c','ffe08a','ffffff'),1); handle(A,18,62,74,'1a4a40','3a9a7a',('ff8ac8','ffffff','8a2464')); fin('s_petal',A)
# 17 Гарпун Донного Хозяина
A=Art(46,148,23,104,.0145); A.stroke([(23,144),(23,30)],lambda t:1.7,['5a8a84','2a5a5c','14343a']); A.stroke([(23,34),(23,1)],lambda t:4.4*math.sin((.2+t*.8)*math.pi)+.3,['e8fffa','6ae8d8','1f8a90','0e4a56'],(0,))
for s_,y in((-1,30),(1,30),(-1,22),(1,22)): A.stroke([(23,y),(23+s_*9,y-4),(23+s_*12,y+7)],lambda t:2.3*(1-t)+.4,['c8fff4','3fb8b8','124a52'],(0,))
coil(A,23,42,72,5,1.8,2.3,['0a2a34','1f6a78','5ad8d0','ff9ad0']); A.ball(23,38,4,('0c5a64','3ff0e0','ffffff'),1); 
for y in(82,88,120,126): A.stroke([(18,y),(28,y-2)],lambda t:1.2,['e8dcb0','8a7a4a'])
A.ball(23,143,3,('2a5a5c','6ae8d8','ffffff'),1); fin('s_tide',A)
# 18 Секира Двух Пастей
A=Art(66,132,33,98,.0145); A.stroke([(33,126),(33,16)],lambda t:2,['3a2418','8a5a34','241410']); 
for s_,c in((-1,['ffe8c0','ff9a4a','c8501c','6a200c']),(1,['e0f8ff','5ac8f0','1f78b8','0c3a6a'])):
    A.stroke([(33+s_*3,34),(33+s_*14,18),(33+s_*28,14)],lambda t:3.4+3*math.sin(t*math.pi),c,(0,)); A.stroke([(33+s_*3,36),(33+s_*14,48),(33+s_*26,50)],lambda t:3+2*math.sin(t*math.pi)*(1-t*.4),c[::-1],(3,)); 
    for k in range(4): A.stroke([(33+s_*(12+k*4),21-k*.6),(33+s_*(12+k*4),29-k)],lambda t:1.4*(1-t)+.2,['fffaf0','d8ccaa']); A.stroke([(33+s_*(12+k*3.6),45+k*.4),(33+s_*(12+k*3.6),38+k*.5)],lambda t:1.3*(1-t)+.2,['fffaf0','d8ccaa'])
    A.ball(33+s_*13,15,2.2,('3a2a08','ffe04a','ffffff'),1)
A.ball(33,34,6,('3a2418','a8743a','ffd89a')); A.ball(33,34,2.8,('8a14a0','e08aff','ffffff'),1); coil(A,33,48,80,4.6,1.8,2,['3a2418','8a5a34','e8a860','5ac8f0']); A.ball(33,127,3,('7a5a1c','d8a83a','fff0a8')); fin('s_maws',A)
# 19 Булава Неродившегося: яйцо в гнезде из когтей, внутри спит змейка
A=Art(44,124,22,96,.0145); A.stroke([(22,118),(22,40)],lambda t:2,['5a4a34','a08a60','2a2016']); A.ball(22,22,13,('2a5a1c','5fae3a','a8e86a','f0ffc0'),1,17); 
for a in range(44): t=a/43; A.px(22+7*(1-t*.5)*math.sin(t*9),32-20*t,'1a3a14'); A.px(23+7*(1-t*.5)*math.sin(t*9),32-20*t,'1a3a14')
A.ball(24,12,2,('1a3a14','2a5a1c')); 
for s_ in(-1,1): A.stroke([(22,44),(22+s_*15,34),(22+s_*14,20),(22+s_*9,10)],lambda t:2.8*(1-t)+.5,['f0e6c8','b8a880','5a4c34']); 
A.stroke([(22,44),(22,37),(22,31)],lambda t:2.4*(1-t)+.4,['f0e6c8','b8a880','5a4c34']); coil(A,22,50,78,4,1.8,2,['2a2016','7a6a44','d8c898','a8e86a']); A.ball(22,119,3,('5fae3a','c8ff9a','ffffff'),1); fin('s_egg',A)
# 20 Молот Окаменевших: каменный кулак сжимает рукоять
A=Art(50,124,25,96,.0145); A.stroke([(25,118),(25,36)],lambda t:2,['5a5a54','a0a89a','2a2c28']); st=('4a5650','8a9a90','c0ccc0','e8f0e6')
A.ball(25,24,17,st,0,15)
for k in range(4): A.ball(12+k*8.4,14,4.6,st,0,8); A.stroke([(16+k*8.4,8),(16+k*8.4,20)],lambda t:.6,['2a3430'])
A.ball(42,28,5,st,0,8); 
for P in([(10,30),(17,26),(20,33),(28,29)],[(33,8),(30,16),(35,22)],[(22,36),(30,34),(38,37)]): A.stroke(P,lambda t:.8,['8affe0','3ff0c0'],(0,1))
A.stroke([(16,41),(34,41)],lambda t:2.6,['ffe8a0','c8902a','6a4a10']); coil(A,25,48,76,4.2,1.7,2,['2a3430','6a7a70','c0ccc0','3ff0c0']); A.ball(25,119,3,('4a5650','8affe0','ffffff'),1); fin('s_stone',A)
# 21 Лук Лунной Чешуи
A=Art(40,124,24,62,.0125,3); bow(A,8,124,16,['ffffff','d8d8ff','9a90e0','4a4090'],(0,),lambda t:1.3+2.2*math.sin(t*math.pi)); A.stroke([(9,6),(9,118)],lambda t:.4,['f0f0ff'],(0,))
for t in(.12,.22,.32,.68,.78,.88): x=8+16*math.sin(t*math.pi)-5*math.sin(t*math.pi*3)*.6; y=4+116*t; A.stroke([(x,y),(x+7*math.sin(t*math.pi)+2,y-(5 if t<.5 else -5))],lambda t:2.2*(1-t)+.3,['ffffff','b8b0ff'],(0,))
A.ball(23,62,6.4,('3a3080','8a80d8','e0e0ff')); A.ball(24,62,4,('b8b0ff','ffffff','ffffff'),1); A.ball(26,61,3,('3a3080','5a50a8')); fin('s_scalebow',A)
# 22 Посох Шёпота: лиловая ветка с листьями-глазами
A=Art(48,130,22,92,.0145,4); A.stroke(curve(lambda t:(22+2*math.sin(t*7),126-92*t)),lambda t:2.4-.5*t,['8a6ab8','4a3468','241838']); 
for P in([(22,46),(12,34),(9,18),(16,8)],[(22,42),(33,32),(37,18),(31,6)],[(22,38),(23,24),(20,14)]): A.stroke(P,lambda t:2*(1-t)+.5,['8a6ab8','4a3468','241838'])
for x,y,r in((9,20,4.6),(17,7,4),(37,20,4.8),(30,6,3.8),(21,14,5.2),(13,33,3.4),(32,32,3.4)): A.ball(x,y,r,('4a1a9a','8a4af0','c8a0ff'),1,r*.72); A.ball(x,y,r*.34,('ffffff','ffe08a'),1)
coil(A,22,52,82,4.4,1.8,1.9,['241838','5a4088','b088ff','ffe08a'],.5); A.ball(22,126,2.8,('4a1a9a','b088ff','ffffff'),1); fin('s_whisper',A)
# 23 Жезл Раскрытого Капюшона
A=Art(48,128,24,92,.0145,4); A.stroke([(24,124),(24,34)],lambda t:2,['ffe08a','b8761f','4a2c0c']); A.stroke([(24,44),(24,4)],lambda t:14.5*math.sin((.05+t*.9)*math.pi)**.8+1,['ffd870','e0982c','a8641a','e0982c','ffd870'],(),lambda t,u,q:(('6a3c10',0) if int(q)%5==0 and abs(u)<.9 else ('fff0c0',0) if abs(u)<.24 else None))
for s_ in(-1,1): A.ball(24+s_*8,22,3.6,('1a1010','2a1a14')); A.ball(24+s_*8,22,2,('ff5a2a','ffe08a','ffffff'),1)
head(A,25,3,['5a3410','c8862a','ffe08a','ff4a2a']); head(A,23,3,['5a3410','c8862a','ffe08a','ff4a2a'],1); coil(A,24,48,80,4.4,1.8,2.1,['4a2c0c','a8641a','ffd870','2ff08a']); A.ball(24,124,3,('0a5a34','2ff08a','ffffff'),1); fin('s_hood',A)
# 24 Пасть Сада: живой клинок из лоз с зубами
A=Art(50,124,25,108); 
for s_,ph in((-1,0),(1,math.pi)): A.stroke(curve(lambda t:(25+s_*6*math.sin(t*9+.4)*(1-t*.8),84-81*t),90),lambda t:3*(1-t**2.4)+.5,['9affa0','3fae5a','1c6a3a','0c3a24'],(0,))
for i in range(9): y=78-i*8; s_=1 if i%2 else -1; A.stroke([(25+s_*6*(1-i*.08),y),(25+s_*(14-i),y-5)],lambda t:1.8*(1-t)+.3,['fffaf0','d8ccaa'])
for x,y,c in((20,70,('c8327c','ff8ac8','ffffff')),(31,52,('0c7a70','3ff0d8','ffffff')),(21,34,('b87a10','ffd04a','ffffff')),(27,18,('c8327c','ff8ac8','ffffff'))): A.ball(x,y,2.6,c,1)
handle(A,25,88,108,'1c3a24','4a8a4a',('ff8ac8','ffffff','8a2464')); lotus(A,25,88,13,pk,5); fin('s_garden',A)
js=['// Змеиное оружие третьей земли. Рисует tools/snake_arms.py, формат как у relics_art.js','export const SNAKE_ART = {']
sheet=Image.new('RGB',(12*70*3,160*3*2),(20,26,32))
for n,(k,A) in enumerate(out.items()):
    im=Image.fromarray(A.a.astype(np.uint8)); q=im.quantize(24,method=0,dither=0); idx=np.array(q); pal=q.getpalette(); ys,xs=np.where(A.m); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); used=sorted(set(idx[A.m]),key=lambda i:-sum(pal[i*3:i*3+3])); ch={i:chr(97+j) for j,i in enumerate(used)}
    gl=''.join(ch[i] for i in used if (A.g&(idx==i)).sum()>(A.m&(idx==i)).sum()*.55); rows='|'.join(''.join(ch[idx[y,x]] if A.m[y,x] else '.' for x in range(x0,x1+1)) for y in range(y0,y1+1))
    p=''.join('%02x%02x%02x'%tuple(pal[i*3:i*3+3]) for i in used); js.append(f"  {k}: {{ w: {x1-x0+1}, h: {y1-y0+1}, grip: [{A.grip[0]-x0}, {A.grip[1]-y0}], d: {A.d}, gl: '{gl}', up: 0, k: {A.k}, pal: '{p}', rows: '{rows}' }},")
    b=np.full((A.h,A.w,3),(20,26,32)); 
    for i in used: b[A.m&(idx==i)]=pal[i*3:i*3+3]
    sheet.paste(Image.fromarray(b.astype(np.uint8)).resize((A.w*3,A.h*3),0),(n%12*210+10,4+n//12*480))
open('src/game/serpents_art.js','w').write('\n'.join(js)+'\n}\n'); sheet.save(sys.argv[1] if len(sys.argv)>1 else '/tmp/snake_arms.png')
