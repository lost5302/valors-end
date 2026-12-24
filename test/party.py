# Два героя в двух вкладках: сборы у одного входа, общий забег, общий ключ, своя доска у каждого. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
U='http://localhost:5173/?lan'
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=br.new_context(viewport={'width':375,'height':700})
    def page(n):
        q=c.new_page(); q.on('pageerror',lambda e:print('ERR',n,e.stack[:600])); q.goto(U); q.evaluate("()=>localStorage.removeItem('ashbones:hero')"); q.reload(); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name',n); q.click('.go .skip'); q.wait_for_selector('.plate')
        q.evaluate("()=>{const g=__game;g.dbg.stop();g.G.fast=true;g.G.hero.lvl=10;g.G.hero.field=1;g.G.hero.seen=['in:castle','in:mine','in:clock','in:dragon'];window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04);g.G.mobs.forEach(m=>m.calm=9);g.G.hero.hp=400},60)}"); return q
    a=page('Павло'); b=page('Друг'); T=20000
    print('доска одинаковая:',*[q.evaluate("async()=>{const Q=await import('/src/game/quests.js');const t=Math.floor(Date.now()/36e5);return JSON.stringify([1,2,3,4].map(i=>Q.sheet(i,t)))}") for q in (a,b)])
    for q in (a,b): q.evaluate("()=>__game.travel('field')"); q.wait_for_function("()=>__game.S.loc==='field'&&!__game.S.fade",timeout=T)
    for d in ('castle','deep'):
        for q in (a,b): q.evaluate("d=>__game.set({panel:{id:'prep',d}})",d)
        for q in (a,b): q.wait_for_selector('.mates li >> nth=1',timeout=T)
        a.click('.go2 .cta'); b.wait_for_selector('.mates li.ok',timeout=T); print(d,'у друга видно:',b.inner_text('.mates').replace('\n',' '), '| один ещё стоит:',a.evaluate("()=>__game.S.loc")); b.click('.go2 .cta')
        for q in (a,b): q.wait_for_function("()=>__game.S.loc==='dungeon'&&!__game.S.fade",timeout=T)
        r=[q.evaluate("()=>{const r=__game.G.run;return [r.seed,r.floor,__game.G.W.keyPos?.join()]}") for q in (a,b)]; print(d,'общий забег:',r[0]==r[1],r[0])
        for q in (a,b): q.evaluate("()=>{if(__game.S.cine)document.querySelector('.cine button').click()}")
        for q in (a,b): q.wait_for_function("()=>[...__game.G.peers.values()].some(e=>e.g?.visible!==false&&e.p.rn)",timeout=T); print('видят друг друга:',[q.evaluate("()=>[...__game.G.peers.values()].map(e=>e.p.n)") for q in (a,b)])
        a.evaluate("()=>{const g=__game.G;g.pos.set(g.W.keyPos[0],0,g.W.keyPos[1])}"); a.wait_for_function("()=>__game.S.dungeon?.key",timeout=T); b.wait_for_function("()=>__game.S.dungeon?.key",timeout=T); print('ключ общий: да')
        for q in (a,b): q.evaluate("()=>{if(__game.S.cine)document.querySelector('.cine button')?.click()}")
        a.evaluate("async()=>{const X=await import('/src/game/expedition.js');X.leave()}"); a.wait_for_function("()=>__game.S.loc==='field'&&!__game.S.fade",timeout=T); print('один ушёл, второй внутри:',b.evaluate("()=>__game.S.loc"))
        b.evaluate("async()=>{const X=await import('/src/game/expedition.js');X.leave()}"); b.wait_for_function("()=>__game.S.loc==='field'&&!__game.S.fade",timeout=T)
