# Настоящие бои: каждый приём каждого класса нажимается в бою, бой доходит до конца
from playwright.sync_api import sync_playwright
JS='''async()=>{const {G,S,dbg,act,travel}=__game,K=(await import('/src/game/skills.js')).SKILLS,R=await import('/src/game/rules.js'),sl=()=>new Promise(r=>setTimeout(r)),h=G.hero,out=[];dbg.stop();G.fast=true;await travel('town');let n=0;h.lvl=12;
 for(const c in K)if(R.CLASSES[c])for(const a of K[c]){for(const m of G.mobs)dbg.scene().remove(m.g);G.mobs.length=0;h.cls=c;h.tree=K[c].filter(x=>!x.base).map(x=>'a:'+c+':'+x.id);h.eq.weapon=R.makeItem(8,1,a.need==='!bow'?'dagger':R.CLASSES[c].weapon);h.hp=400;h.mp=200;dbg.commit();G.pos.set(-.8,0,7);const m=dbg.spawn('orc',10,.8,7);dbg.battle(m);let t=0,u=0;
  while(t++<2500&&!S.loot&&!S.dead){h.hp=Math.max(h.hp,200);h.mp=Math.max(h.mp,60);dbg.tick(.04);if(S.battle?.phase==='player'&&!S.roll){const A=R.actions(h,m.st,G.bs).find(x=>x.id===a.id);G.force=[[14,20,3][u%3],2];if(A&&!A.off){u++;act(a.id)}else act(a.need==='!bow'?'knife':'hit')}await sl()}
  n++;if(!S.loot)out.push(c+' '+a.id+' завис '+S.battle?.phase);if(!u)out.push(c+' '+a.id+' не нажался');__game.set({loot:null});for(let q=0;q<10;q++)dbg.tick(.04)}
 return [n+' приёмов',out]}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':500,'height':400}); pg.on('pageerror',lambda e:print('ERR',e.stack[:600]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); print(pg.evaluate(JS))
