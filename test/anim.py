# Раскадровки всех приёмов. python3 test/anim.py crit|norm|hero|die папка  (нужен запущенный npm run dev)
import sys, base64
from playwright.sync_api import sync_playwright
mode,out=sys.argv[1],sys.argv[2]
JS='''async([mode,part])=>{const {G,S,dbg,set,travel}=__game,M=await import('/src/game/moves.js'),R=await import('/src/game/rules.js'),TH=await import('/src/game/themes.js');dbg.stop();const sl=()=>new Promise(r=>setTimeout(r,0));
 G.fast=true;await travel('in_tavern');await travel('town');G.fast=false;
 const W=200,H=170,cols=9,h=G.hero,kinds=Object.keys(M.MOVES);let jobs=[];
 if(mode==='hero'){for(const [c,w,id] of [['warrior','sword','hit'],['warrior','axe','hit'],['rogue','dagger','hit'],['priest','mace','hit'],['mage','staff','hit'],['ranger','bow','hit'],['warrior','katana','hit'],['mage','staff','skill'],['priest','mace','skill']])jobs.push({k:'orc',c,w,mv:M.heroCrit(c,w,id==='skill'),me:1,oc:'crit',n:c+' '+w+' '+id});for(const d of ['sidestep','duck','lean','roll','backflip','blink'])jobs.push({k:'goblin',c:'warrior',w:'sword',mv:M.MOVES.orc.a,oc:'miss',d:[d],n:'уклонение '+d});jobs.push({k:'orc',c:'warrior',w:'sword',mv:M.MOVES.orc.a,oc:'block',n:'блок'})}
 else if(mode==='skills'){const K=(await import('/src/game/skills.js')).SKILLS,WP={warrior:'sword',rogue:'dagger',mage:'staff',priest:'mace',ranger:'bow'};for(const c in K)for(const a of K[c])if(a.need!=='!bow')jobs.push({k:'orc',c,w:WP[c],mv:a.v,a,me:1,oc:'hit',n:c+' '+a.id})}
 else if(mode==='die')jobs=['slime','wolf','spider','skeleton','bat','orc','warlord','ember','crab','snapper','goblin'].map(k=>({k,die:1,n:k+' '+M.MOVES[k].x}));
 else if(mode==='mdodge'){const s=new Set();for(const k of kinds)for(const d of M.MOVES[k].d)if(!s.has(d)){s.add(d);jobs.push({k,c:'warrior',w:'sword',mv:['slash','arc #ffffff'],me:1,oc:'miss',d:[d],n:k+' '+d})}}
 else jobs=kinds.map(k=>({k,mv:mode==='crit'?M.MOVES[k].c:M.MOVES[k].a,oc:mode==='crit'?'crit':'hit',n:k,c:'warrior',w:'sword'}));
 const per=14;jobs=jobs.slice(part*per,part*per+per);if(!jobs.length)return null;const cv=document.createElement('canvas');cv.width=W*cols;cv.height=H*jobs.length;const g=cv.getContext('2d');g.font='14px sans-serif';const src=dbg.ren().domElement;
 for(let j=0;j<jobs.length;j++){const J=jobs[j];set({battle:null,loot:null,panel:null});for(const f of G.W.folk.all){f.g.visible=false;f.hidden=99}
  if(J.c){h.cls=J.c;h.eq.weapon=J.w==='katana'?R.makeUnique('katana',3,J.c):R.makeItem(3,1,J.w);dbg.commit()} for(const m of G.mobs)dbg.scene().remove(m.g);G.mobs.length=0;G.pos.set(-.8,0,7);const m=dbg.spawn(J.k,3,.6,7);m.calm=0;dbg.battle(m);const big=R.MOBS[J.k].size>2.6;
  for(let i=0;i<60;i++){dbg.tick(.04)} const info=R.MOBS[J.k],bow=J.mv&&(J.mv[0]==='volley'||J.mv[0]==='bow');let done=false,T=0;const me=J.me,hr=dbg.hero();
  const p=J.a?.self?(async()=>{const q=hr.play(J.a.v[0]);await q.hit;const at=J.a.onFoe?G.bm:G.bh;for(const f of J.a.v.slice(1))dbg.fx().play({...M.parseFx(f),x:at[0],z:at[1],dx:0,dz:1,ang:0});await q.done})():J.die?m.rig.play(M.MOVES[J.k].x).done:dbg.strike({who:me?'me':'foe',rig:me?hr:m.rig,from:me?G.bh:G.bm,frig:me?m.rig:hr,to:me?G.bm:G.bh,move:J.mv,dodges:J.d||['sidestep'],far:J.a?!!(J.a.far||J.a.shot):me?bow||J.mv[0]==='summon':!!info.ranged,shots:J.a?J.a.shots||1:J.mv[0]==='volley'?3:1,big:J.a?.big,ranged:J.a?J.a.shot:(me?bow:info.ranged&&(J.oc!=='crit'||bow))&&[info.ranged||'#e8dcc0','#fff'],outcome:J.oc,onHit(){}});p.then(()=>done=true);
  const frames=[];for(let i=0;i<110&&!done;i++){dbg.tick(1/30);await sl();T+=1/30;dbg.draw();const c=document.createElement('canvas');c.width=W;c.height=H;const a=Math.min(src.width/W,src.height/H)*(big?.86:.6),w=W*a,hh=H*a;c.getContext('2d').drawImage(src,src.width/2-w/2,src.height*(big?.4:.45)-hh/2,w,hh,0,0,W,H);frames.push([c,T])}
  const a0=5,n=Math.max(1,frames.length-a0-6);for(let i=0;i<cols;i++){const f=frames[Math.min(frames.length-1,a0+Math.round(i/(cols-1)*n))];g.drawImage(f[0],i*W,j*H);g.fillStyle='#fff';g.fillText(i?f[1].toFixed(2):J.n+' '+f[1].toFixed(2),i*W+4,j*H+14)} }
 return cv.toDataURL('image/jpeg',.82)}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':640,'height':560}); pg.on('pageerror',lambda e:print('ERR',e.stack[:600]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(500)
    for k in range(5):
        u=pg.evaluate(JS,[mode,k])
        if not u: break
        open(f'{out}/{mode}{k}.jpg','wb').write(base64.b64decode(u.split(',')[1])); print(mode,k)
