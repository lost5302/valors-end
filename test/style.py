# Раскадровки почерка боя. python3 test/style.py выход.jpg "класс приём оружие [crit]" ...   (нужен запущенный npm run dev)
import sys, base64
from playwright.sync_api import sync_playwright
JS='''async jobs=>{const {G,S,dbg,set,travel}=__game,ST=await import('/src/style/index.js'),SK=await import('/src/game/skills.js'),R=await import('/src/game/rules.js');dbg.stop();const sl=()=>new Promise(r=>setTimeout(r,0));G.fast=true;await travel('town');G.fast=false;
 const W=230,H=190,cols=8,cv=document.createElement('canvas');cv.width=W*cols;cv.height=H*jobs.length;const g=cv.getContext('2d');g.font='13px sans-serif';const h=G.hero,src=dbg.ren().domElement,err=[];for(const f of G.W.folk.all){f.g.visible=false;f.hidden=99}
 for(let j=0;j<jobs.length;j++){const [c,id,icon,crit]=jobs[j].split(' '),a=SK.byId[c]?.[id]||SK.anySkill(id);set({battle:null,loot:null,panel:null});h.cls=c;h.eq.weapon={...R.makeItem(5,2,R.CLASSES[c].weapon),icon};dbg.commit();for(const m of G.mobs)dbg.scene().remove(m.g);G.mobs.length=0;G.pos.set(-.8,0,7);const m=dbg.spawn('goblin',3,.6,7);m.calm=0;dbg.battle(m);for(let i=0;i<60;i++)dbg.tick(.04);
  const sty=ST.style(c,a,icon,+crit||0),hr=dbg.hero();let done=false,T=0,at=a.onFoe?G.bm:G.bh;const p=a.self?dbg.self(hr,a,sty,at,G.bh).then(q=>q.done):dbg.strike({who:'me',rig:hr,from:G.bh,frig:m.rig,to:G.bm,move:sty,dodges:['sidestep'],outcome:crit?'crit':'hit',onHit(){}});p.then(()=>done=true,e=>{err.push(jobs[j]+' '+e.stack);done=true});
  const fr=[];for(let i=0;i<130&&!done;i++){dbg.tick(1/30);await sl();T+=1/30;dbg.draw();const k=document.createElement('canvas');k.width=W;k.height=H;const A=Math.min(src.width/W,src.height/H)*.6,w=W*A,q=H*A;k.getContext('2d').drawImage(src,src.width*.51-w/2,src.height*.42-q/2,w,q,0,0,W,H);fr.push([k,T])}
  const a0=Math.min(6,fr.length>>3),n=fr.length-a0-8;for(let i=0;i<cols;i++){const f=fr[Math.min(fr.length-1,a0+Math.round(i/(cols-1)*n))];g.drawImage(f[0],i*W,j*H);g.fillStyle='#fff';g.fillText(i?f[1].toFixed(2):jobs[j]+' '+f[1].toFixed(2),i*W+4,j*H+13)}}
 return [cv.toDataURL('image/jpeg',.85),err]}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':640,'height':560}); pg.on('pageerror',lambda e:print('ERR',(e.stack or str(e))[:700]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=60000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(500)
    u,err=pg.evaluate(JS,sys.argv[2:]); print(err); open(sys.argv[1],'wb').write(base64.b64decode(u.split(',')[1]))
