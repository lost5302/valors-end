# Снимки для «Что нового». python3 tools/news_shots.py папка [имена...]   (нужен запущенный npx vite --port 5173)
# Каждый снимок — сцена из настоящей игры 1280×720 без кнопок поверх. Потом сжать и положить в public/news/<имя>.jpg
import sys, traceback
from playwright.sync_api import sync_playwright
out, only = sys.argv[1], sys.argv[2:]
P = sync_playwright().start(); B = P.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
def page(arg='shot', k=1):
    q = B.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=k); q.err = []; q.on('pageerror', lambda e: q.err.append((e.stack or str(e))[:300]))
    q.goto('http://localhost:5173/?' + arg); q.wait_for_selector('#hero-name', timeout=60000); return q
def game(boot='', arg='shot', k=1):
    q = page(arg, k); q.fill('#hero-name', 'Павло'); q.click('.go .cta'); q.wait_for_selector('.plate', timeout=60000)
    q.evaluate("""async()=>{const g=__game,h=g.G.hero;g.dbg.stop();window.R=await import('/src/game/rules.js');window.SKY=await import('/src/game/sky.js');window.sim=(t,d=.04)=>{for(let i=0;i<t/d;i++)g.dbg.tick(d)};window.nap=n=>new Promise(r=>setTimeout(r,n||0));
     h.intro=9;h.lvl=14;for(const k in h.st)h.st[k]+=6;h.gold=20000;h.pots.hp=9;h.field=1;h.garden={at:1,end:'spare'};h.sea={port:1};h.seen=['port'];h.tales||={};h.hp=400;
     window.arm=(icon,cls)=>{if(cls)h.cls=cls;h.eq.weapon={...R.makeItem(9,3,R.CLASSES[h.cls].weapon),icon};g.dbg.commit()};window.to=async l=>{g.set({panel:null});g.G.fast=true;await g.travel(l);g.G.fast=false;for(const m of g.G.mobs)m.calm=1e9;h.hp=400};
     window.at=(x,z,d)=>{g.G.pos.set(x,0,z);if(d!=null)g.dbg.hero().yaw=g.dbg.hero().yawT=d;for(const m of g.G.mobs)m.calm=1e9};document.head.insertAdjacentHTML('beforeend','<style>.toasts,.coach{display:none!important}.bare>:not(canvas){visibility:hidden!important}</style>');window.bare=v=>document.querySelector('.app').classList.toggle('bare',v)}""")
    if boot: q.evaluate('async()=>{' + boot + '}')
    return q
def snap(q, n, bare=True, draw=True):
    q.evaluate(f"()=>{{bare({str(bare).lower()});{'__game.dbg.draw();__game.dbg.draw()' if draw else ''}}}"); q.wait_for_timeout(200); q.screenshot(path=f'{out}/{n}.png')
def world(n, loc, x, z, sky, extra='', sim=3): q = game(f"arm('u_frost','warrior');await to('{loc}');SKY.pin({sky});at({x},{z},.5);{extra};sim({sim})"); snap(q, n); return q
def combat():
    q = game("arm('q_ax001','warrior');await to('town');SKY.pin(.9);at(-.8,7)")
    q.evaluate("""async()=>{const g=__game,{G,dbg}=g,ST=await import('/src/style/index.js'),SK=await import('/src/game/skills.js');for(const f of G.W.folk.all){f.g.visible=false;f.hidden=99}const m=dbg.spawn('orc',3,.6,7);m.calm=0;dbg.battle(m);for(let i=0;i<60;i++)dbg.tick(.04);window.fin=0;dbg.setZoom(1);dbg.strike({who:'me',rig:dbg.hero(),from:G.bh,frig:m.rig,to:G.bm,move:ST.style('warrior',SK.byId.warrior.power,'q_ax001',0),dodges:['duck'],outcome:'hit',onHit(){}})}""")
    for i in range(12): q.evaluate("async i=>{for(let k=0;k<(i?4:30);k++){__game.dbg.tick(1/30);await nap()}}", i); snap(q, f'combat{i}')
def shelter(): world('shelter', 'in_shelter', 0, 1, 0, "", 4)
def music(): world('music', 'in_tavern', 1, 1.5, 1, "", 5)
def forge():
    q = game("arm('u_pyre','warrior');await to('in_smith')"); q.evaluate("()=>{bare(false);__game.set({panel:{id:'forge'}})}"); q.wait_for_selector('.panel .cta'); q.click('.panel .cta')
    q.evaluate("async()=>{for(let i=0;i<60;i++){__game.dbg.tick(.04);await nap(8)}}")
    for i in range(6):
        q.evaluate("async()=>{for(let i=0;i<80;i++){__game.dbg.tick(.02);await nap(2);const m=__game.S.act?.meter;if(m&&Math.abs(m.x-m.c)<m.w*.25)break}}"); q.keyboard.press('Space'); q.evaluate("async()=>{for(let i=0;i<7;i++){__game.dbg.tick(.03);await nap(4)}}"); snap(q, f'forge{i}'); q.evaluate("async()=>{for(let i=0;i<10;i++){__game.dbg.tick(.03);await nap(4)}}")
def lock():
    q = game("await to('forest');SKY.pin(.3);const c=__game.G.W.chests.find(c=>!c.open);at(c.x,c.z);for(let i=0;i<20&&__game.S.panel?.id!=='lock';i++){__game.dbg.tick(.03);await nap(20)}", 'lock', 2); q.wait_for_timeout(700)
    q.evaluate("()=>{const L=window.__lock;L.a=L.sweet+6;L.hold=true}"); q.wait_for_timeout(260); snap(q, 'lock', False)
def loot():
    q = page(); q.evaluate("""async()=>{const {iconURL}=await import('/src/game/sprites.js'),{ARMS4}=await import('/src/game/arms4_list.js'),K=['sword','axe','dagger','staff','mace','bow'],L=K.flatMap(k=>Object.keys(ARMS4).filter(i=>ARMS4[i].kind===k).filter((_,i)=>[0,8,16,24,32,40,49,57,65].includes(i))),d=document.createElement('div');window.L=L;d.style='position:fixed;inset:0;z-index:9999;background:radial-gradient(circle at 50% 40%,#1c4a66,#0a1626 70%);display:grid;grid-template-columns:repeat(8,1fr);place-items:center;padding:14px;overflow:hidden';for(let i=0;i<40;i++){const im=new Image();im.src=iconURL(L[(i*11)%L.length],3);im.style='height:128px;max-width:140px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 0 10px #6af0ff88)';d.append(im)}document.body.append(d)}"""); q.wait_for_timeout(1500); q.screenshot(path=f'{out}/loot.png')
def rain(): world('rain', 'town', 2, 9, 1, "const F=await import('/src/game/fun.js');F.setRain(true)", 9)
def town(): world('town', 'town', 0, 9, 0, "", 4)
def weapon():
    q = game("arm('u_frost','warrior');await to('town');SKY.pin(1);at(0,12,.4)", k=2.5); q.evaluate("()=>{sim(3);bare(false);__game.set({panel:{id:'hero'}})}"); q.wait_for_timeout(1500); snap(q, 'weapon', False)
def stars():
    q = game("__game.G.hero.pts=9"); q.evaluate("()=>{bare(false);__game.set({panel:{id:'stars'}})}"); q.wait_for_timeout(2500); snap(q, 'stars', False)
def port(): q = world('port', 'port', 0, 6, 0, "", 4); [ (q.evaluate(f"()=>{{SKY.pin({s});at({x},{z},.5);sim(3)}}"), snap(q, f'port{i}')) for i, (x, z, s) in enumerate([(14, 2, .85), (-20, -4, .85), (0, -9, .85), (24, 8, .85), (-8, 14, .85)]) ]
def cmap():
    q = game("await to('town');at(0,9)"); q.evaluate("()=>{sim(1);bare(false);__game.set({panel:{id:'map'}})}"); q.wait_for_timeout(1500); snap(q, 'map', False)
def dive():
    q = game("h=__game.G.hero;h.sea={port:1,launched:1,gear:{reel:3,lamp:3,line:3}};await to('port');SKY.pin(0);at(0,-20);window.DV=await import('/src/sea/dive.js');DV.open({});window.go=async t=>{for(let i=0;i<t/.04;i++){__game.G.sea&&__game.G.sea.tick(.04);if(i%8==0)await nap()}}".replace('h=__game', 'const h=__game'))
    for i, (d, x) in enumerate([(16, 3), (58, 2), (86, -1), (97, 1)]):
        q.evaluate("async([d,x])=>{const v=DV.dive();v.y=-d;v.x=x;v.cy=-d+2;v.hp=6;v.fuel=v.fuelM;v.inv=9;await go(1.6);v.y=-d;v.x=x;for(const f of v.fish)f.m.material.color.copy(f.c);v.cy=-d+2.4;await go(.1);for(let i=0;i<3;i++)__game.dbg.seaDraw()}", [d, x]); snap(q, f'dive{i}', True, False)
def sea():
    q = game("await to('forest');const h=__game.G.hero;h.sea={port:1,launched:1,ship:{name:'Проба',hull:'wine',sail:'night',ink:3,flag:1,mark:'anchor',fig:'whale',up:{hull:2,guns:1,sails:1}}};__game.SEA.open('fight');window.go=async t=>{for(let i=0;i<t/.05;i++){__game.G.sea&&__game.G.sea.tick(.05);if(i%8==0)await nap()}}")
    for i in range(6): q.evaluate("async i=>{const s=__game.S.sea;if(s?.choice)__game.SEA.pick(s.choice[0][0]);await go(i?2.2:4);if(i%2)__game.SEA.press('fire',true);await go(.5);if(i%2)__game.SEA.press('fire',false);await go(.4);for(let k=0;k<3;k++)__game.dbg.seaDraw()}", i); snap(q, f'sea{i}', True, False)
def looks():
    q = page(); q.click('text=Внешность'); q.wait_for_timeout(600); [q.click('.looks .turn button:last-child') for _ in range(4)]; q.query_selector_all('.looks .dots button')[4].click(); q.query_selector_all('.looks .dots button')[24].click(); q.wait_for_timeout(2500); q.screenshot(path=f'{out}/looks.png')
def garden(): q = world('garden', 'garden', 0, 0, .8, "", 4); [ (q.evaluate(f"()=>{{at({x},{z},.5);sim(2)}}"), snap(q, f'garden{i}')) for i, (x, z) in enumerate([(0, 30), (0, -30), (25, 0), (-25, 10), (10, 60)]) ]
def free(name, boot, x, z, acts):
    q = game("const h=__game.G.hero;h.lvl=16;const D=await import('/src/sea/isledata.js');h.sea={port:1,launched:1,v1:1,sunk:1,sailed:1,whale:1};const s=D.sea(h);" + boot + ";await to('port');__game.SEA.open('free',{port:1});window.V=()=>__game.SEA.voyage();window.go=async(t,f)=>{for(let i=0;i<t/.05;i++){const v=V();v.p.hp=v.p.max;f&&f(v);__game.G.sea&&__game.G.sea.tick(.05);if(i%8==0)await nap()}for(let k=0;k<3;k++)__game.dbg.seaDraw()};await go(2)")
    q.evaluate("async([x,z])=>{const v=V(),F=v.fm.F;Object.assign(v.p,{x,z,yaw:0,v:6,sail:2});v.cut=1;F.wt=0;F.next=F.nextShip=F.talk=F.row=F.storm=F.whaleT=9999;await go(2)}", [x, z])
    for i, a in enumerate(acts): q.evaluate('async()=>{' + a + '}'); snap(q, f'{name}{i}', True, False)
def pirates(): free('pirates', "s.kit={ram:1,mortar:1,lamp:1};s.tro=['crabking'];s.crew={umka:{h:1},yuna:{h:1},shpunt:{h:1}};h.sea.ship={up:{hull:4,guns:4,sails:4},sail:'linen',ink:3}", -300, -980, ["await go(5)", "await go(3)", "await go(2.6)", "await go(3)"])
def crew():
    q = game("const h=__game.G.hero;h.lvl=16;const D=await import('/src/sea/isledata.js');h.sea={port:1,launched:1,v1:1,sunk:1};const s=D.sea(h);for(const k in D.ISLES)s.isles[k]=1;s.mate='umka';s.crew={umka:{h:2}};arm('u_frost','warrior');await to('isle_turtle');SKY.pin(.75);at(1.6,4.2,.5);sim(3)"); snap(q, 'crew0')
    q.evaluate("async()=>{const V3=await import('/src/game/voxel.js'),T=await import('/src/sea/seatales.js'),W=__game.G.W;let i=0;for(const k of ['yuna','shpunt','lada','soika','omut']){const r=V3.creature('mate_'+k),a=-2.3+i*.95;r.g.position.set(1.6+Math.sin(a)*2.9,0,1.6+Math.cos(a)*2.3);r.yaw=r.yawT=a+Math.PI;W.group.add(r.g);W.anim.push((t,dt)=>r.update(dt,0));i++}at(1.6,4.6,Math.PI);__game.dbg.setZoom(.9);sim(2.5);__game.dbg.setZoom(.9);sim(.3)}"); snap(q, 'crew1')
ALL = dict(pirates=pirates, crew=crew, combat=combat, shelter=shelter, music=music, forge=forge, lock=lock, loot=loot, rain=rain, town=town, weapon=weapon, stars=stars, port=port, map=cmap, dive=dive, sea=sea, looks=looks, garden=garden)
for n in only or ALL:
    try: ALL[n]()
    except Exception as e: print('!!', n, str(e)[:500])
    for c in B.contexts:
        for q in c.pages: print(n, q.err[:2]); q.close()
B.close(); P.stop()
