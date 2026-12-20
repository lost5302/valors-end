import numpy as np, pickle, json
from PIL import Image, ImageDraw
IDS,A=pickle.load(open('art.pkl','rb'))
UP={'book','scroll','ball','rune','flask','censer'}
HANG={'crook':[((5,13,10,23),(12,9))],'lantern':[((0,6,10,23),(8,6))],'bells':[((3,7,12,16),(4,3)),((12,10,21,18),(4,15)),((21,6,30,15),(4,26))],'rod':[((0,2,5,19),(5,2))]}
CUT={'bells':[(3,3,30,18)]}
BAR={'lantern':[(4,4,8,2,(15,4)),],'bells':[(4,2,5,1,(7,4)),(4,14,5,1,(7,4)),(4,25,5,1,(7,4))],'rod':[(1,1,6,1,(6,1))]}
POLE={'fork','spear','shovel','hoe','broom','oar','orb','crook','quartz','root','candles','lantern','skull','slime','web','shroom','bells','feathers','antler','rings','geode'}
D=dict(hammer=-9,slime=-13,lantern=8,ball=20,shroom=16,club=10,skull=10,pin=12,torch=9,flask=14,doll=5,pan=4,warmer=4,mirror=3,web=2,geode=10,bone=6,book=-8,rune=8,candle=9,bells=7,censer=14,hand=3,quartz=6,crook=5,bow=3,knife=2,wood=3,rust=2,short=2,sickle=2,axe=3,saw=-2,cleaver=2,kris=2,fork=3,shovel=3,quill=2,rings=2,root=5,antler=5,branch=4)
GL=dict(torch='f',candles='f',candle='f',lantern='f',poker='f',censer='f',orb='b',rune='b',quartz='w',coil='w',ball='p',flask='p',geode='p')
def glow(t,c):
    r,g,b=map(int,c)
    return {'f':r>150 and r-b>90 and g>70,'b':b>r+30,'w':b>r+6 and b>165,'p':b>g+25 and b>90}[t]
L='abcdefghijklmnopqrstuvwxyz'
out={}
for id in IDS[0]+IDS[1]:
    I,c=A[id]; I=I.copy(); src=I.copy(); c=[tuple(x) for x in c]
    if id=='quartz':
        for y in range(4):
            for x in range(I.shape[1]):
                if I[y,x]>=0 and max(c[I[y,x]])<52: I[y,x]=-1
        yy,xx=np.where(I>=0); I=I[yy.min():,xx.min():xx.max()+1]; src=I.copy()
    for b,_ in HANG.get(id,[]): I[b[1]:b[3],b[0]:b[2]]=-1
    for b in CUT.get(id,[]): 
        t=I[b[1]:b[3],b[0]:b[2]]; t[(np.arange(b[1],b[3])[:,None]>3).repeat(t.shape[1],1)|(src[b[1]:b[3],b[0]:b[2]]<0)]=-1
    V=I if id in UP else (np.rot90(I,-1) if id=='bow' else I.T)
    if id in HANG:
        N=np.full((V.shape[0],max(V.shape[1],20)),-1); N[:,:V.shape[1]]=V
        for x,y,w,h,(sx,sy) in BAR.get(id,[]): N[y:y+h,x:x+w]=src[sy,sx]
        for b,(x,y) in HANG[id]:
            t=src[b[1]:b[3],b[0]:b[2]]; d=N[y:y+t.shape[0],x:x+t.shape[1]]; d[t>=0]=t[t>=0]
        V=N[:,:np.where((N>=0).any(0))[0].max()+1]
    H,W=V.shape
    if id=='bow': gy=H//2; gx=int(np.where(V[gy]>=0)[0].max())-2
    elif id=='censer': gx,gy=52,3
    elif id in UP: gy=H-3; gx=W//2
    else:
        gy=int(H*.62) if id in POLE else H-9
        if id in('quill','doll'): gy=H-14
        xs=np.where(V[gy]>=0)[0]
        if id in('lantern','bells','rod','crook'): xs=xs[xs<14]
        gx=int(round(xs.mean()))
    gl=''.join(L[k] for k in range(len(c)) if id in GL and glow(GL[id],c[k]))
    out[id]=dict(w=W,h=H,grip=[gx,gy],d=D.get(id,4),gl=gl,pal=''.join('%02x%02x%02x'%x for x in c),up=int(id in UP),V=V)
# кадило в руке: короткая цепь, чаша висит под кольцом
o=out['censer']; V=o['V']; N=np.full((34,20),-1); N[14:34]=np.where(V[8:28,5:25]>=0,V[8:28,5:25],-1); N[0:7,7:13]=V[0:7,49:55]
ch=V[5,25]
for y in range(7,14): N[y,9-(y-7)//3]=ch; N[y,11+(y-7)//2]=ch
out['censer_held']=dict(w=20,h=34,grip=[10,3],d=12,gl=o['gl'],pal=o['pal'],up=1,V=N)
js="// Оружие по рисункам автора: 30 вещей ближнего боя и 30 для чар. Буква — цвет, точка — пусто, черта — новая строка. Лезвием вверх.\n// d — наибольшая толщина (со знаком минус — ровная плита), gl — какие цвета светятся, up — рисунок стоит прямо\nexport const ARMS_ART = {\n"
for id,o in out.items():
    rows='|'.join(''.join('.' if v<0 else L[v] for v in r).rstrip('.') for r in o['V'])
    js+=f"  w_{id}: {{ w: {o['w']}, h: {o['h']}, grip: {o['grip']}, d: {o['d']}, gl: '{o['gl']}', up: {o['up']}, pal: '{o['pal']}', rows: '{rows}' }},\n"
open('/home/claude/game/src/game/arms_art.js','w').write(js+'}\n'); print(len(js))
k=7; o=Image.new('RGB',(15*31*k//1,4*66*k),(60,40,70)); dr=ImageDraw.Draw(o)
X=Y=0
for i,(id,q) in enumerate(out.items()):
    V=q['V']; c=[tuple(int(q['pal'][j*6+t:j*6+t+2],16) for t in(0,2,4)) for j in range(len(q['pal'])//6)]
    x0=(i%15)*31*k; y0=(i//15)*66*k
    for (y,x),v in np.ndenumerate(V):
        if v>=0: dr.rectangle([x0+x*k,y0+y*k,x0+x*k+k-1,y0+y*k+k-1],fill=c[v])
    g=q['grip']; dr.rectangle([x0+g[0]*k,y0+g[1]*k,x0+g[0]*k+k,y0+g[1]*k+k],outline=(0,255,255),width=2)
o.resize((o.width//2,o.height//2)).save('v.png')
