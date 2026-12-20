import cv2,numpy as np,pickle
P=['8803145a','f0ec90df','0cbb29e6','009c1d09']; S='wmrf'
# имена: порядок на листе
N={'w':'gambeson mail barrel studded scale linen | kettle greathelm skullcap coif visor horned | pauldrons gauntlets mittens | splints greaves tabard | dogtag fang copper horseshoe clawfur runew nails roundel shieldlet keyw locket bolt',
'm':'bluerobe ropebrobe shirt ragvest patchrobe greymantle | witchhat brownhood greyhood scarf browncape tealcape | knit sewn beadcuffs | torncloak greenshirt darkcollar | orb cross shell runem talon spiral bell vial pearl herbbag twigs star',
'r':'furvest hidevest leathervest laceshirt apron coat | darkhood bandana leathercap robinhat greyscarf camocloak | fingerless studcuffs archcuff | furcollar greywrap patchvest | fangr skull coin batwing keyr woodcoin bones blackfeather arrowhead wirering foxtail hook',
'f':'leaftunic hidetunic barkarmor featherjack greencloak reedshirt | shroomhat twigcrown antlerhelm leafhood furmantle strawhat | twigcuffs wraps furmitts | leafcape barkshins patchcloak | oakleaf root feather antler bonebeads spiralstone snakecoin shroom horn acorn clover amber'}
out={}; ids={}
for f,s in zip(P,S):
    a=cv2.imread(f'/mnt/user-data/uploads/{f}-image.jpg')[:,:,::-1].astype(np.float32)
    n=[x for x in N[s].split() if x!='|']; assert len(n)==30,(s,len(n)); ids[s]=n
    m=a.max(2)>34
    r=m.sum(1)>0; e=np.flatnonzero(np.diff(np.r_[0,r.astype(int),0])); R=[(x,y) for x,y in zip(e[::2],e[1::2]) if y-x>20]; assert len(R)==10
    for gx in (0,): pass
    for ri,(y0,y1) in enumerate(R):
        for c in range(3):
            x0,x1=[(100,330),(330,545),(545,760)][c]; y0b,y1b=max(0,y0-4),min(a.shape[0],y1+4); s0=a[y0b:y1b,x0:x1]
            # фаза сетки в два пикселя
            dx=np.abs(np.diff(s0,axis=1)).sum((0,2)); dy=np.abs(np.diff(s0,axis=0)).sum((1,2))
            fx=0 if dx[1::2].sum()>dx[0::2].sum() else 1; fy=0 if dy[1::2].sum()>dy[0::2].sum() else 1
            s1=s0[fy:,fx:]; h,w=s1.shape[0]//2,s1.shape[1]//2; q=s1[:h*2,:w*2].reshape(h,2,w,2,3).mean((1,3))
            M=q.max(2)>(26 if ri<6 else 21)
            n8=cv2.filter2D(M.astype(np.float32),-1,np.ones((3,3)),borderType=cv2.BORDER_CONSTANT)-M
            M&=~((q.max(2)<44)&(n8<=(4 if ri<6 else 2)))
            nl,lab,st,_=cv2.connectedComponentsWithStats(M.astype(np.uint8),connectivity=8); big=st[1:,4].max()
            for k in range(1,nl):
                if st[k,4]<6: M[lab==k]=0
            if ri<6 and n[ri*3+c] not in ('skullcap','apron','twigcrown','shroomhat','leathercap'): # одежда: тёмное нутро капюшонов и воротов не дыра
                nl,lab,st,_=cv2.connectedComponentsWithStats((~M).astype(np.uint8),connectivity=4); edge=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1])
                for k in range(1,nl):
                    if k not in edge: M[lab==k]=1; q[lab==k]=np.maximum(q[lab==k],[16,11,14])
            yy,xx=np.where(M); q=q[yy.min():yy.max()+1,xx.min():xx.max()+1]; M=M[yy.min():yy.max()+1,xx.min():xx.max()+1]
            px=q[M].astype(np.float32); K=20 if ri<6 else 14; cv2.setRNGSeed(3); _,l,cen=cv2.kmeans(px,K,None,(3,40,.3),3,cv2.KMEANS_PP_CENTERS)
            I=np.full(M.shape,-1); I[M]=l[:,0]; out[s+'_'+n[ri*3+c]]=(I,cen.clip(0,255).round().astype(int),float((dx[1::2].sum()/dx[0::2].sum())))
pickle.dump((ids,out),open('wear.pkl','wb')); print(sum(v[0].size for v in out.values()),max(v[0].shape for v in out.values()),max(v[0].shape[1] for v in out.values()))
for s in S:
    o=np.zeros((5*70*3,6*70*3,3),np.uint8);o[:]=(70,50,80)
    for i,k in enumerate(ids[s]):
        I,c,_=out[s+'_'+k]; q=np.full((*I.shape,3),(70,50,80),np.uint8); q[I>=0]=c[I[I>=0]]; q=cv2.resize(q,None,fx=3,fy=3,interpolation=0); y,x=i//6*210+4,i%6*210+4; o[y:y+q.shape[0],x:x+q.shape[1]]=q[:o.shape[0]-y,:o.shape[1]-x]
    cv2.imwrite(f's_{s}.png',o[:,:,::-1])

import json
L='abcdefghijklmnopqrstuvwxyz'; js="// Одежда и амулеты по рисункам автора, 120 вещей. Буква — цвет, точка — пусто, черта — новая строка\nexport const WEAR_ART = {\n"
for s in S:
    for k in ids[s]:
        I,c,_=out[s+'_'+k]; rows='|'.join(''.join('.' if v<0 else L[v] for v in r).rstrip('.') for r in I)
        js+=f"  g{s}_{k}: {{ w: {I.shape[1]}, h: {I.shape[0]}, pal: '{''.join('%02x%02x%02x'%tuple(x) for x in c)}', rows: '{rows}' }},\n"
open('/home/claude/game/src/game/wear_art.js','w').write(js+'}\n'); print(len(js))
