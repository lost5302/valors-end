# Побочное задание целиком: взять у Ульяны, дойти до входа, войти в погреб, победить Сыча, выйти, сдать. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':900,'height':640}); q.on('pageerror',lambda e:print('ERR',e.stack[:600]))
    q.goto('http://localhost:5173/'); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate'); q.wait_for_timeout(1000)
    q.evaluate("()=>{const g=__game;g.G.hero.lvl=9;g.G.hero.field=1;g.G.fast=true;return g.travel('field')}"); q.wait_for_function("()=>__game.S.loc==='field'&&!__game.S.fade",timeout=90000)
    q.evaluate("()=>{const g=__game;g.dbg.stop();window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04);g.G.hero.hp=Math.max(g.G.hero.hp,200)},40)}")
    r=q.evaluate("""async()=>{const {G,S,set}=__game,TL=await import('/src/game/tales.js'),w=ms=>new Promise(r=>setTimeout(r,ms)),o={}
      const u=G.W.folk.all.find(s=>s.p.id==='ulyana');o.житель=!!u;TL.start(G.hero,'owl');o.взято=TL.state(G.hero,'owl')
      const t=G.W.triggers.find(t=>t.cave==='cellar');G.pos.set(t.x,0,t.z+2.5);await w(300);G.pos.set(t.x,0,t.z);for(let i=0;i<60&&S.loc==='field'&&G.pos.z<100;i++)await w(50);await w(900);o.в_пещере=G.pos.z>110;o.место=S.zone?.n||G.W.zoneAt(G.pos.x,G.pos.z)
      const m=G.mobs.find(m=>m.kind==='smuggler');o.хозяин=!!m;__game.dbg.battle(m);let n=0;while(S.battle&&n<80){if(S.battle.phase==='player'&&!S.roll){G.force=[19];__game.act('hit');n++}await w(20)}o.ходов=n;o.добыча=!!S.loot;set({loot:null});await w(300)
      o.шаг=TL.state(G.hero,'owl');const ex=G.W.triggers.find(q=>q.warp&&q.warp[0]===t.x&&q.z>110);G.pos.set(ex.x,0,ex.z-2);await w(300);G.pos.set(ex.x,0,ex.z);for(let i=0;i<60&&G.pos.z>100;i++)await w(50);o.вышел=G.pos.z<100
      const f=TL.finish(G.hero,'owl');o.сдано=!!f&&TL.state(G.hero,'owl');return o}""")
    print(r); assert r['в_пещере'] and r['добыча'] and r['шаг']=='full' and r['вышел'] and r['сдано']=='done', r
