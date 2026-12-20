import numpy as np, cv2, json
from PIL import Image
exec(open('grid.py').read().split("for f in P")[0])
YS=[[(0,135),(215,338),(385,543),(598,740),(788,932),(975,1150),(1176,1340),(1394,1516),(1600,1728),(1781,1918)],[(0,154),(197,356),(388,552),(579,755),(786,946),(983,1142),(1179,1349),(1365,1541),(1556,1737),(1758,1925)]]
p=5.374
def phase(g,o):
    n=np.arange(len(g))+o; z=(g*np.exp(-2j*np.pi*(n+1)/p)).sum(); return (np.angle(z)*-p/2/np.pi)%p
raw=[]
for fi,f in enumerate(P):
    a=cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB).astype(np.float32)
    for ri,(y0,y1) in enumerate(YS[fi]):
        for c in range(3):
            x0,x1=c*393,(c+1)*393
            s=a[y0:y1,x0:x1]
            fx=phase(np.abs(np.diff(s,axis=1)).sum((0,2)),x0); fy=phase(np.abs(np.diff(s,axis=0)).sum((1,2)),y0)
            nx=range(int(np.ceil((x0-fx)/p)),int((x1-fx)/p)); ny=range(int(np.floor((y0-fy)/p)),int((y1-fy)/p)+1)
            G=np.zeros((len(ny),len(nx),3),np.float32)
            for j,v in enumerate(ny):
                Y=[int(round(v*p+fy+p*k)) for k in (.3,.5,.7)]
                for i,u in enumerate(nx):
                    X=[int(round(u*p+fx+p*k)) for k in (.3,.5,.7)]
                    q=[a[yy,xx] for yy in Y for xx in X if 0<=yy<a.shape[0] and 0<=xx<a.shape[1]]
                    if q: G[j,i]=np.median(q,0)
            raw.append((fi,ri,c,G,fy,ny))
np.save('raw.npy',np.array([(r[0],r[1],r[2],r[3],(r[4]+np.array(r[5])*p)) for r in raw],dtype=object),allow_pickle=True)
def sheet(gs,name,k=5):
    o=np.zeros((10*34*k,6*66*k,3),np.uint8);o[:]=(60,40,70)
    for i,(fi,ri,c,G,m) in enumerate(gs):
        q=G.copy();q[~m]=(60,40,70);q=cv2.resize(q.clip(0,255).astype(np.uint8),None,fx=k,fy=k,interpolation=0)
        Y=ri*34*k;X=(fi*3+c)*66*k; h=min(q.shape[0],34*k);w=min(q.shape[1],66*k);o[Y:Y+h,X:X+w]=q[:h,:w]
    Image.fromarray(o).save(name)
sheet([(r[0],r[1],r[2],r[3],r[3].max(2)>26) for r in raw],'s0.png')
