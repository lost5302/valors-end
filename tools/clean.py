import numpy as np, cv2, pickle
from PIL import Image
R=np.load('raw.npy',allow_pickle=True)
IDS=[['branch','wood','rust','knife','stone','short','sickle','axe','hammer','fork','club','sling','bow','spear','shovel','hoe','pick','pin','pan','torch','bone','broom','oar','orb','rod','poker','cleaver','flail','saw','warmer'],
['crook','quartz','root','candles','lantern','skull','slime','web','shroom','bells','feathers','antler','rings','geode','twig','hand','quill','coil','tuner','thorn','book','scroll','ball','candle','rune','flask','doll','mirror','censer','kris']]
out={}
for fi,ri,c,G,ys in R:
    id=IDS[fi][ri*3+c]; G=G.astype(np.float32).copy()
    if ri==0: # верх снимка затенён полупрозрачной шапкой приложения: возвращаем яркость
        for j,y in enumerate(ys): G[j]*=1/max(.45,min(1,.5+.5*(y+3)/ (115)))
    m=G.max(2)>27
    if ri==0: m=G.max(2)>34
    n8=cv2.filter2D(m.astype(np.float32),-1,np.ones((3,3)),borderType=cv2.BORDER_CONSTANT)-m
    dark=G.max(2)<48
    m&=~(dark&(n8<=4))            # грязь от сжатия вокруг контура
    nl,lab,st,_=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8)
    for k in range(1,nl):
        if st[k,4]<=2 and G[lab==k].max()<90: m[lab==k]=0
    yy,xx=np.where(m); G=G[yy.min():yy.max()+1,xx.min():xx.max()+1]; m=m[yy.min():yy.max()+1,xx.min():xx.max()+1]
    px=G[m]; K=min(16,len(np.unique(px.round(-1),axis=0)))
    cv2.setRNGSeed(3); _,l,cen=cv2.kmeans(px.astype(np.float32),K,None,(3,60,.2),4,cv2.KMEANS_PP_CENTERS)
    I=np.full(m.shape,-1,int); I[m]=l[:,0]; cen=np.array([np.median(px[l[:,0]==k],0) for k in range(K)])
    out[id]=(I,cen.clip(0,255).round().astype(int))
pickle.dump((IDS,out),open('art.pkl','wb'))
if __name__=='__main__':
    for id in out: print(id,out[id][0].shape[::-1],end=' ')
    k=14; names=['crook','lantern','bells','rod','candle','censer','candles','flail','tuner']
    cs=[]
    for id in names:
        I,c=out[id]; q=np.full((*I.shape,3),(60,40,70),np.uint8); q[I>=0]=c[I[I>=0]]; q=cv2.resize(q,None,fx=k,fy=k,interpolation=0)
        for g in range(0,I.shape[1],5): q[:,g*k]=(255,255,0) if g%10==0 else (120,120,60)
        for g in range(0,I.shape[0],5): q[g*k]=(255,255,0) if g%10==0 else (120,120,60)
        cs.append(q)
    W=66*k; H=32*k; o=np.zeros((5*H,2*W,3),np.uint8)
    for i,q in enumerate(cs): y,x=i//2*H,i%2*W; h,w=min(H-4,q.shape[0]),min(W,q.shape[1]); o[y:y+h,x:x+w]=q[:h,:w]
    Image.fromarray(o).save('g.png')
