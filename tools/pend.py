import pickle,numpy as np,cv2
ids,out=pickle.load(open('wear.pkl','rb')); L='abcdefghijklmnopqrstuvwxyz'
AM={s:ids[s][18:] for s in 'wmrf'}; WHOLE={'r_bones','f_bonebeads','m_pearl'}
# ручные углы (градусы против часовой) там, где точка подвеса не даёт верного верха
FIX={'w_dogtag':30,'w_clawfur':42,'w_bolt':38,'m_cross':34,'m_bell':32,'m_vial':40,'m_shell':45,'r_fangr':30,'r_skull':36,'f_oakleaf':36,'f_root':40,'m_star':32,'r_hook':44}
TOP={'w_horseshoe':.5,'w_keyw':.4,'m_talon':.38,'m_spiral':.52,'m_twigs':.42,'r_keyr':.36,'r_wirering':.5,'f_antler':.43}
res={}
for s in 'wmrf':
    for n in AM[s]:
        k=s+'_'+n; I,c,_=out[k]; M=(I>=0).astype(np.uint8); rgb=np.zeros((*I.shape,4),np.uint8); rgb[I>=0,:3]=c[I[I>=0]]; rgb[I>=0,3]=255
        if k in WHOLE and k!='m_pearl': res[k]=(rgb,1); continue
        if k=='m_pearl':
            S=90; big=np.zeros((S,S,4),np.uint8); oy,ox=(S-rgb.shape[0])//2,(S-rgb.shape[1])//2; big[oy:oy+rgb.shape[0],ox:ox+rgb.shape[1]]=rgb; B=cv2.resize(big,None,fx=6,fy=6,interpolation=0); r=cv2.warpAffine(B,cv2.getRotationMatrix2D((270,270),38,1),(540,540),flags=0)[3::6,3::6]; yy,xx=np.where(r[...,3]>0); res[k]=(r[yy.min():yy.max()+1,xx.min():xx.max()+1],1); continue
        o=cv2.morphologyEx(M,cv2.MORPH_OPEN,np.ones((4,4) if n not in('nails','hook','wirering','spiral','talon','twigs','keyw','keyr','horseshoe','antler') else (2,2),np.uint8))
        # подвеска лежит слева снизу, шнурок справа сверху
        nl,lab,st,cen=cv2.connectedComponentsWithStats(o,connectivity=8); H,W=I.shape
        best=max(range(1,nl),key=lambda q:st[q,4]*(1.2-cen[q,0]/W)*(0.2+cen[q,1]/H)); P=(lab==best).astype(np.uint8)
        P=cv2.dilate(P,np.ones((3,3),np.uint8),iterations=2)&M
        ys,xs=np.where(P); cy,cx=ys.mean(),xs.mean()
        # верх подвески: место, где к ней подходит остальное (шнурок)
        R=(M&(1-P)).astype(np.uint8); d=cv2.distanceTransform(1-P,cv2.DIST_L2,5); ry,rx=np.where((R>0)&(d<3)); w=(rx-cx)-(ry-cy)
        if len(rx): sel=w>np.percentile(w,60); ax,ay=rx[sel].mean(),ry[sel].mean()
        else: ax,ay=cx+1,cy-1
        ang=np.degrees(np.arctan2(ax-cx,-(ay-cy))); ang=FIX.get(k,ang); 
        q=rgb.copy(); q[P==0]=0; y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; q=q[y0:y1,x0:x1]; S=80; big=np.zeros((S,S,4),np.uint8); oy,ox=(S-q.shape[0])//2,(S-q.shape[1])//2; big[oy:oy+q.shape[0],ox:ox+q.shape[1]]=q
        f=6; B=cv2.resize(big,None,fx=f,fy=f,interpolation=0); A=cv2.getRotationMatrix2D((S*f/2,S*f/2),ang,1); r=cv2.warpAffine(B,A,(S*f,S*f),flags=0)[f//2::f,f//2::f]
        yy,xx=np.where(r[...,3]>0); res[k]=(r[yy.min():yy.max()+1,xx.min():xx.max()+1],0); r=res[k][0]; r=r[int(TOP.get(k,0)*r.shape[0]):]; xx=np.where((r[...,3]>0).any(0))[0]; r=r[:,xx.min():xx.max()+1]; res[k]=(r,0,round(ang))

def write():
    js="// Подвески амулетов: вырезаны с рисунков автора и повёрнуты ровно по точке подвеса. ax — где шнурок, all — вещь висит целиком\nexport const PEND_ART = {\n"
    for k,v in res.items():
        r=v[0]; px=r[r[...,3]>0][:,:3]; u=np.unique(px,axis=0); pal=u[:26]; I=np.full(r.shape[:2],-1)
        for i,c in enumerate(pal): I[(r[...,3]>0)&(r[...,:3]==c).all(2)]=i
        top=np.where((I[:2]>=0).any(0))[0]; ax=I.shape[1]/2 if v[1] else float(top.mean())+.5
        js+=f"  g{k}: {{ w: {I.shape[1]}, h: {I.shape[0]}, ax: {ax:.1f}, all: {v[1]}, pal: '{''.join('%02x%02x%02x'%tuple(c) for c in pal)}', rows: '{'|'.join(''.join('.' if x<0 else L[x] for x in q).rstrip('.') for q in I)}' }},\n"
    open('/home/claude/game/src/game/pend_art.js','w').write(js+'}\n'); print(len(js))
if __name__=='__main__':
    write()
    ks=list(res); o=np.full((4*150,12*150,3),70,np.uint8)
    for i,k in enumerate(ks):
        q=res[k][0]; z=min(140//q.shape[0],140//q.shape[1],4); r=cv2.resize(q,None,fx=z,fy=z,interpolation=0); y,x=i//12*150+14,i%12*150+5; h,w=r.shape[:2]; h=min(h,134);w=min(w,144); m=r[:h,:w,3:]>0; o[y:y+h,x:x+w]=np.where(m,r[:h,:w,:3],o[y:y+h,x:x+w]); cv2.putText(o,k[2:]+' '+str(res[k][2] if len(res[k])>2 else ''),(x,y-2),0,.38,(255,255,255),1)
    cv2.imwrite('pend.png',o[:,:,::-1])
