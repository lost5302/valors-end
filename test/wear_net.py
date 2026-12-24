# Одежда по сети: вторая вкладка видит комплект, вещь переходит в обмене, старое сохранение получает набор. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
U='http://localhost:5173/?lan'
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=br.new_context(viewport={'width':900,'height':700})
    def page(n):
        q=c.new_page(); q.on('pageerror',lambda e:print('ERR',n,e.stack[:600])); q.goto(U); q.evaluate("()=>localStorage.removeItem('ashbones:hero')"); q.reload(); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name',n); q.click('.go .skip'); q.wait_for_selector('.plate'); q.evaluate("()=>{const g=__game;g.dbg.stop();g.G.fast=true;setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04)},60)}"); return q
    a=page('Павло'); b=page('Друг')
    a.evaluate("async()=>{const R=await import('/src/game/rules.js'),h=__game.G.hero;h.lvl=3;for(const id of ['gw_scale','gw_horned','gw_pauldrons','gw_gauntlets','gw_greaves','gw_fang'])h.eq[R.SLOT_OF(id)]=R.makeItem(1,2,id);h.inv.push(R.makeItem(1,2,'gw_visor'));__game.dbg.commit();__game.G.pos.set(-1,0,16)}"); b.evaluate("()=>__game.G.pos.set(1,0,16)")
    b.wait_for_function("()=>[...__game.G.peers.values()].some(e=>e.p.e?.t?.[0]==='gw_horned')",timeout=20000); print('друг видит:',b.evaluate("()=>JSON.stringify([...__game.G.peers.values()][0].p.e)"))
    a.wait_for_selector('.tradebtn',timeout=20000); a.click('.tradebtn'); b.wait_for_selector('.vsask.trade',timeout=20000); b.click('.row .cta'); a.wait_for_selector('.table2'); a.click('.give button:has-text("забралом")'); a.wait_for_timeout(500); a.click('.deal-go .cta'); b.click('.deal-go .cta'); b.wait_for_function("()=>!__game.S.trade",timeout=15000)
    print('получил:',b.evaluate("()=>__game.G.hero.inv.map(i=>[i.name,i.slot,i.icon])"))
    b.evaluate("()=>{const h=JSON.parse(localStorage.getItem('ashbones:hero'))||{};window.__h=h}")
