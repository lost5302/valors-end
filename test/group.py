# Группа: приглашение, полоски, помощь в бою, общий опыт, общее подземелье, вход к другу посреди похода, ссылка. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
U='http://localhost:5173/?lan'; T=40000
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=br.new_context(viewport={'width':390,'height':760})
    def page(n,cls,url=U):
        q=c.new_page(); q.on('pageerror',lambda e:print('ERR',n,e.stack[:600])); q.goto(U); q.evaluate("()=>{localStorage.removeItem('ashbones:hero');localStorage.removeItem('ashbones:alts')}"); q.reload() if url==U else q.goto(url); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name',n); q.click(f'.classes button:has-text("{cls}")'); q.click('.go .cta'); q.wait_for_selector('.plate')
        q.evaluate("()=>{const g=__game;g.dbg.stop();g.G.fast=true;g.G.hero.lvl=10;g.G.hero.field=1;g.G.hero.seen=['in:castle','in:mine','in:clock','in:dragon'];window.__calm=1;window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04);if(window.__calm)g.G.mobs.forEach(m=>m.calm=9);g.G.hero.hp=Math.max(g.G.hero.hp,90)},60)}"); return q
    a=page('Павло','Воин'); b=page('Друг','Маг')
    a.evaluate("()=>__game.G.pos.set(1,0,8)"); b.evaluate("()=>__game.G.pos.set(2,0,8)"); a.click('.partybtn',timeout=T); b.wait_for_selector('.pask',timeout=T); b.screenshot(path='/tmp/g1.png'); b.click('.pask .cta'); a.wait_for_selector('.squad li',timeout=T); b.wait_for_selector('.squad li',timeout=T); print('в группе: да')
    for q in (a,b): q.evaluate("()=>__game.travel('forest')"); q.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade",timeout=T)
    # бой: маг стоит рядом и помогает, получает долю
    for q,x in ((a,30),(b,31)): q.evaluate("x=>__game.G.pos.set(x,0,20)",x)
    a.wait_for_function("()=>[...__game.G.peers.values()].some(e=>Math.hypot(e.g.position.x-31,e.g.position.z-20)<1)",timeout=T)
    b0=b.evaluate("()=>[__game.G.hero.xp+__game.G.hero.lvl*1e5,__game.G.hero.gold,__game.G.hero.kills]")
    r=a.evaluate("""async()=>{const {G,S,act,dbg}=__game,m=dbg.spawn('wolf',6,31.6,21);m.k2=1;dbg.battle(m);const w=f=>new Promise(r=>{const t=setInterval(()=>f()&&(clearInterval(t),r()),30)}),log=[];let n=0;for(;S.battle&&n<30;n++){await w(()=>!S.battle||S.battle.phase==='player');if(!S.battle)break;G.force=[18];act('hit');await w(()=>!S.battle||S.battle.phase!=='player');for(const l of S.battle?.log||[])if(/помогает/.test(l)&&!log.includes(l))log.push(l)}return {ходов:n,помощь:log.length,пример:log[0],добыча:!!S.loot}}"""); print('бой:',r)
    b.wait_for_function("k=>__game.G.hero.kills>k",arg=b0[2],timeout=T); b1=b.evaluate("()=>[__game.G.hero.xp+__game.G.hero.lvl*1e5,__game.G.hero.gold,__game.G.hero.kills]"); print('доля друга: опыт',b1[0]-b0[0],'золото',b1[1]-b0[1]); a.evaluate("()=>__game.set({loot:null})"); a.wait_for_timeout(800); a.screenshot(path='/tmp/g2.png')
    b.wait_for_timeout(2500); print('доля не повторяется:',b.evaluate("()=>__game.G.hero.kills")==b1[2])
    # друг в городе, первый уходит в поход один, друг входит следом
    b.evaluate("()=>__game.travel('town')"); b.wait_for_function("()=>__game.S.loc==='town'&&!__game.S.fade",timeout=T)
    for d in ('forest','castle'):
        a.evaluate("async d=>{const X=await import('/src/game/expedition.js');await X.enter(d,'torch')}",d); a.wait_for_function("()=>__game.S.loc==='dungeon'&&!__game.S.fade",timeout=T)
        k=a.evaluate("async()=>{const PT=await import('/src/game/party.js'),{G,dbg}=__game,m=G.mobs.find(m=>m.k===0);PT.won(m);m.gone=1;m.dead=1e9;return G.mobs.filter(m=>!m.gone).map(m=>m.kind+m.k).sort()}")
        b.evaluate("()=>__game.set({toasts:[],panel:{id:'party'}})"); b.wait_for_selector('text=Войти к нему',timeout=T); b.wait_for_timeout(700); b.screenshot(path='/tmp/g3.png'); b.click('text=Войти к нему'); b.wait_for_function("()=>__game.S.loc==='dungeon'&&!__game.S.fade&&!__game.S.cine",timeout=T); b.wait_for_function("()=>[...__game.G.peers.values()].length>0",timeout=T); b.wait_for_timeout(500)
        k2=b.evaluate("()=>__game.G.mobs.filter(m=>!m.gone).map(m=>m.kind+m.k).sort()"); print(d,'враги одни и те же, убитого нет:',k==k2,len(k))
        a.evaluate("async()=>{const PT=await import('/src/game/party.js'),{G}=__game,m=G.mobs.find(m=>m.k===1);PT.won(m)}"); b.wait_for_function("()=>!__game.G.mobs.some(m=>m.k===1)",timeout=T); print('  убитый другом враг пропал у второго: да')
        g=b.evaluate("()=>[__game.G.hero.inv.length,__game.S.dungeon.boss]"); a.evaluate("async()=>{const PT=await import('/src/game/party.js'),{G}=__game,m=G.mobs.find(m=>m.k===99);PT.won(m)}"); b.wait_for_function("()=>__game.S.dungeon?.boss",timeout=T); b.wait_for_timeout(900); print('  хозяин побеждён, у друга открыт выход:',b.evaluate("()=>__game.G.W.triggers.some(t=>t.exit||t.to||t.down)"),'подарок:',b.evaluate("()=>__game.G.hero.inv.length")-g[0])
        for q in (a,b): q.evaluate("()=>{__game.set({cine:null,loot:null});return __game.travel('town')}"); q.wait_for_function("()=>__game.S.loc==='town'&&!__game.S.fade",timeout=T)
    pid=a.evaluate("async()=>(await import('/src/game/party.js')).key()"); n3=page('Третий','Плут',U+'&party='+pid); n3.wait_for_selector('.squad li:nth-child(2)',timeout=T); print('по ссылке третий в группе: да, адрес чист:','party=' not in n3.url); n3.evaluate("()=>__game.set({toasts:[],panel:{id:'party'}})"); n3.wait_for_timeout(600); n3.screenshot(path='/tmp/g4.png')
    b.evaluate("async()=>(await import('/src/game/party.js')).leave()"); b.wait_for_timeout(500); print('вышел: ',b.evaluate("()=>__game.S.party"))
