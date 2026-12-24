# Питомцы в настоящем бою: каждый бросается на врага сам, без двадцатки, и возвращается к герою. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':390,'height':844}); err=[]; q.on('pageerror',lambda e:err.append(e.stack[:500]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000)
    ks=q.evaluate("async()=>{const g=__game,{G,dbg}=g;dbg.stop();window.BS=await import('/src/game/beasts.js');window.PET=await import('/src/game/pet.js');G.fast=true;await g.travel('town');Object.assign(G.hero,{lvl:12,intro:9,gold:1e6});for(const k of BS.ORDER)BS.buy(G.hero,k);g.set({tip:null,news:null,toasts:[],hero:{...G.hero}});return BS.ORDER}")
    for k in ks:
        r=q.evaluate("""async k=>{const g=__game,{G,dbg}=g,B=BS.BEASTS[k],p0=B.p;BS.take(G.hero,k);G.hero.hp=9999;G.pos.set(-.8,0,7);for(let i=0;i<20;i++)dbg.tick(.05);const m=dbg.spawn('orc',10,.8,7);dbg.battle(m);m.st.hp=m.st.max=9999;B.p=1;const tick=()=>new Promise(r=>setTimeout(()=>{dbg.tick(.05);r()},4)),D=()=>Math.hypot(PET.rigOf('beast').g.position.x-m.g.position.x,PET.rigOf('beast').g.position.z-m.g.position.z)
          for(let i=0;i<200&&g.S.battle.phase!=='player';i++)await tick();for(let i=0;i<30;i++)await tick();const far=D();let near=9,say='',lo=g.S.battle.log.length;const rnd=Math.random;const go=g.act('guard');for(let i=0;i<900;i++){await tick();near=Math.min(near,D());const s=g.S.battle?.log.find(x=>x.startsWith(B.says)||x.startsWith(B.name));if(s)say=s;if(i>60&&g.S.battle?.phase==='player')break}
          await go;for(let i=0;i<40;i++)await tick();const back=D();B.p=p0;const lost=9999-m.st.hp,phase=g.S.battle?.phase;g.set({battle:null});m.g.visible=false;G.mobs=G.mobs.filter(x=>x!==m);return {k,far:+far.toFixed(1),near:+near.toFixed(1),back:+back.toFixed(1),lost,say,phase}}""",k); print(r)
        calm='поднимает щит' in r['say'] or 'мурлычет' in r['say']; assert r['say'] and (calm or r['lost']>0 and r['near']<r['far']-.4) and (calm or r['back']>r['near']+.3) and r['phase']=='player',r
    assert not err,err; print('Питомцы в бою: ок')
