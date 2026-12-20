import pickle,numpy as np,cv2,colorsys
ids,out=pickle.load(open('wear.pkl','rb')); L='abcdefghijklmnopqrstuvwxyz'
h=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],float)
def ramp(t,r):
    r=[h(x) for x in r.split()]; p=np.clip(t,0,1)*(len(r)-1); i=min(len(r)-2,int(p)); return r[i]+(r[i+1]-r[i])*(p-i)
def load(k):
    I,c,_=out[k]; q=np.zeros((*I.shape,4),float); q[I>=0,:3]=c[I[I>=0]]; q[I>=0,3]=255; return q
def tint(q,cloth,metal=None,acc=None,gain=1):
    m=q[...,3]>0; px=q[m][:,:3]; lum=px@[.3,.59,.11]; lo,hi=np.percentile(lum,3),np.percentile(lum,98); o=px.copy()
    for i,(p,l) in enumerate(zip(px,lum)):
        H,S,V=colorsys.rgb_to_hsv(*(p/255)); t=((l-lo)/(hi-lo+1e-6))**(1/gain); r=cloth
        if metal and S<.2 and l>44: r=metal
        elif acc and (H<.045 or H>.93) and S>.38: r=acc
        o[i]=ramp(t,r)
    q=q.copy(); q[m,:3]=o; return q
def over(a,b,x,y):
    H,W=b.shape[:2]; Y0=max(0,-y); X0=max(0,-x)
    for j in range(Y0,H):
        for i in range(X0,W):
            if b[j,i,3]>0 and 0<=y+j<a.shape[0] and 0<=x+i<a.shape[1]: a[y+j,x+i]=b[j,i]
def pad(q,t=0,s=0,b=0): return np.pad(q,((t,b),(s,s),(0,0)))
def paul(q,metal,dy=-4,dx=2,z=.82):
    P=tint(load('w_pauldrons'),metal,metal); H,W=P.shape[:2]; S=lambda p:cv2.resize(p.astype(np.float32),None,fx=z,fy=z,interpolation=0).astype(float)
    l=P[:,:int(W*.40)].copy(); r=P[:,int(W*.55):].copy()
    q=pad(q,6,5); w=q.shape[1]; l=S(l); r=S(r); over(q,l,dx,6+dy); over(q,r,w-r.shape[1]-dx,6+dy); return q
EMB={'cross':['..#..','..#..','#####','..#..','..#..','..#..','..#..'],'moon':['..###.','.##...','##....','##....','.##...','..###.'],'crown':['#..#..#','##.#.##','#######','#######'],'skull':['.#####.','#######','#.###.#','#######','.##.##.','..###..'],'eye':['...#...','.#####.','##.#.##','.#####.','...#...'],'star':['..#..','#####','.###.','.#.#.'],'note':['...##','...#.#','...#..','.###..','.##...']}
def emb(q,e,x,y,c):
    e=EMB[e]; cy,cx=int(q.shape[0]*y),int(q.shape[1]*x)-len(e[0])//2
    for j,r in enumerate(e):
        for i,ch in enumerate(r):
            if ch=='#' and q[cy+j,cx+i,3]>0: s=1.15 if j<len(e)//2 else .85; q[cy+j,cx+i,:3]=np.clip(h(c)*s,0,255); q[min(q.shape[0]-1,cy+j+1),cx+i,:3]*=1
    return q
def strip(q,x0,x1,y0,y1,cols,edge=None):
    H,W=q.shape[:2]
    for j in range(int(H*y0),int(H*y1)):
        for i in range(int(W*x0),int(W*x1)):
            if q[j,i,3]>0:
                l=(q[j,i,:3]@[.3,.59,.11])/150; n=.9+.2*((i*7+j*13)%5)/5; q[j,i,:3]=ramp(min(1,l*1.1+.12),cols)*n
                if edge and (i==int(W*x0) or i==int(W*x1)-1): q[j,i,:3]=h(edge)
    return q
def hem(q,c,n=2):
    H,W=q.shape[:2]
    for i in range(W):
        ys=np.where(q[:,i,3]>0)[0]
        if len(ys)>14:
            for j in ys[-n-1:-1]: q[j,i,:3]=h(c)*(.8+.3*((i%3)/2))
    return q
def spots(q,c,n,seed,r=1,y0=.2):
    g=np.random.RandomState(seed); m=np.argwhere(q[...,3]>0); m=m[m[:,0]>q.shape[0]*y0]
    for a in g.permutation(len(m))[:n]:
        y,x=m[a]; 
        for dy in range(-r,r+1):
            for dx in range(-r,r+1):
                if abs(dy)+abs(dx)<=r+g.randint(0,2)-0 and 0<=y+dy<q.shape[0] and 0<=x+dx<q.shape[1] and q[y+dy,x+dx,3]>0: q[y+dy,x+dx,:3]=q[y+dy,x+dx,:3]*.35+h(c)*.65
    return q
def cracks(q,c,seed,n=7):
    g=np.random.RandomState(seed); m=np.argwhere(q[...,3]>0)
    for _ in range(n):
        y,x=m[g.randint(len(m))]
        for k in range(g.randint(5,11)):
            if 0<=y<q.shape[0] and 0<=x<q.shape[1] and q[y,x,3]>0: q[y,x,:3]=h(c)*(1.15-.05*k)
            y+=1; x+=g.randint(-1,2)
    return q
ST='0e1014 2a2f38 565e6c 8d97a6 cfd6de'; BK='0b090b 1c171a 352c2e 5a4a48 8a7468'; GO='241608 5e3f16 a2762c dcb458 ffe9a6'; RD='120406 360a10 651620 98262c c95244'
V={}
V['ironguard']=emb(paul(tint(load('w_scale'),'0c0a0c 221a1c 40302e 644a40 907060',ST),ST),'cross',.5,.36,'b03a34')
q=tint(load('w_mail'),'120c0a 33231c 5c4232 8a6a50 b89874','0c0d10 23262c 444953 6f7682 a4acb6'); V['fallmail']=spots(strip(q,.4,.6,.24,.97,RD,'b88a3a'),'4a0c10',9,3)
V['orderbrig']=hem(tint(load('w_studded'),'080a12 141a2c 24304c 3a4a6e 6478a0',GO),'b08a3c')
V['bloodrobe']=emb(hem(tint(load('m_bluerobe'),RD,None),'c99a44'),'moon',.36,.42,'e8c060')
V['warlock']=emb(hem(tint(load('m_ropebrobe'),'09060e 1a1226 30213f 4c3660 7a5c92'),'6a4a9a'),'eye',.5,.3,'a080e0')
V['gravevest']=spots(tint(load('m_patchrobe'),'0e0f0e 2a2c29 4c4f49 777a70 aaac9e'),'3a4a34',14,5,2)
V['cutthroat']=strip(tint(load('r_leathervest'),BK,'3a3a3e 6a6c72 9a9ca4 d0d4da'),.47,.54,.12,.95,RD)
V['hangcoat']=hem(tint(load('r_coat'),'070a08 141b15 253026 3c4a38 606e54'),'6a5a2c',1)
V['nightvest']=tint(load('r_furvest'),'070709 15151a 2a2a33 464854 747886')
V['huntjack']=tint(load('f_featherjack'),'0e0706 2a1412 4a2420 6e382c 9a5a44','0a0a0e 1c1d26 343845 586072 8a94a6')
V['blackbark']=cracks(tint(load('f_barkarmor'),'080707 1a1715 302a26 4c433c 7a6c60'),'ff7a2e',4,9)
V['duskwrap']=hem(tint(load('f_hidetunic'),'080a10 181d2a 2c3446 465066 74809a'),'8a94a8',1)
# вещи мастерской
V['jacket']=tint(load('r_leathervest'),'140a06 3a2012 663c20 925c32 c48a54','3a3430 7a7068 b0a498 e0d8c8')
V['silkr']=hem(tint(load('m_bluerobe'),'1c1826 403a56 70688c a49cbc dcd6ea'),'e8e0f8')
V['orcpl']=paul(tint(load('w_scale'),'0e0c06 2a2410 4a3f1e 6e6032 988850','14120e 3a3222 665838 94845a c8bc8e'),'14120e 3c3626 6a6044 9a8e68 d0c8a0')
V['grubr']=tint(load('m_ropebrobe'),'1a160e 443c28 7a6e4c aea078 dcd2ac')
V['ashr']=spots(hem(tint(load('m_ropebrobe'),'0c0708 2a1616 4c2826 74423a a06a5a'),'e07030',1),'d05a20',7,8)
V['crabpl']=tint(load('f_barkarmor'),'1a0604 4c140e 8a2c1c c0563a f0a080')
V['icepl']=paul(tint(load('w_scale'),'0a1420 1e3450 3c5e84 6a92b8 a8cce6','14283c 38608a 6a9cc4 a8d4ec eefcff'),'14283c 38608a 6a9cc4 a8d4ec eefcff')
V['moldr']=spots(tint(load('m_patchrobe'),'100a16 2a1e3a 4a3864 725a90 a690c0'),'8ab85a',12,9)
V['knightpl']=emb(paul(strip(tint(load('w_mail'),'10131a 2a303c 4c5666 7c889a b4c0cc',ST),.33,.67,.22,.97,'101a30 203460 3a5894 6a8cc4 a8c4ea','d8dce4'),ST),'crown',.5,.42,'e8d48a')
V['scalepl']=paul(tint(load('w_scale'),'180604 3c1208 6c2610 a04a20 d08850','1c0604 541408 982c14 d8602c ffb070'),'1a0806 4a160c 86301a c0603a f0a878')
V['hymnr']=emb(hem(tint(load('m_bluerobe'),'201c14 54492f 94865c c8bc90 f4ecd0'),'c8922c',3),'note',.36,.42,'b07a20')
def write():
    js="// Доспехи и мантии второй земли и мастерской: сделаны из рисунков автора перекраской и доработкой\nexport const MORE_ART = {\n"
    for k,q in V.items():
        q=q.clip(0,255); m=q[...,3]>0; yy,xx=np.where(m); q=q[yy.min():yy.max()+1,xx.min():xx.max()+1]; V[k]=q; m=q[...,3]>0; px=q[m][:,:3].astype(np.float32); cv2.setRNGSeed(3); _,l,c=cv2.kmeans(px,26,None,(3,40,.3),3,cv2.KMEANS_PP_CENTERS); I=np.full(m.shape,-1); I[m]=l[:,0]; c=c.clip(0,255).round().astype(int)
        js+=f"  gx_{k}: {{ w: {I.shape[1]}, h: {I.shape[0]}, pal: '{''.join('%02x%02x%02x'%tuple(x) for x in c)}', rows: '{'|'.join(''.join('.' if v<0 else L[v] for v in r).rstrip('.') for r in I)}' }},\n"
    open('/home/claude/game/src/game/more_art.js','w').write(js+'}\n'); print(len(js))
write()
o=np.full((3*250,8*260,3),(46,38,52),np.uint8)
for i,(k,q) in enumerate(V.items()):
    r=cv2.resize(q.astype(np.float32),None,fx=3.6,fy=3.6,interpolation=0); y,x=i//8*250+18,i%8*260+8; hh,w=min(r.shape[0],230),min(r.shape[1],250); o[y:y+hh,x:x+w]=np.where(r[:hh,:w,3:]>0,r[:hh,:w,:3],o[y:y+hh,x:x+w]); cv2.putText(o,k,(x,y-4),0,.5,(255,255,255),1)
cv2.imwrite('var.png',o[:,:,::-1])
