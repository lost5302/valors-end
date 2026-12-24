# Мастерская ногами и обмен в двух вкладках. Нужен npx vite --port 5173
import sys
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else None; U='http://localhost:5173/?lan'
def snap(q,n):
    if D: q.evaluate("()=>{__game.dbg.draw()}"); q.screenshot(path=f'{D}/{n}.png')
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=br.new_context(viewport={'width':900,'height':700})
    def page(n):
        q=c.new_page(); q.on('pageerror',lambda e:print('ERR',n,e.stack[:600])); q.goto(U); q.evaluate("()=>localStorage.removeItem('ashbones:hero')"); q.reload(); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name',n); q.click('.go .skip'); q.wait_for_selector('.plate'); q.evaluate("()=>{const g=__game;g.dbg.stop();g.G.fast=true;window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04)},15)}"); return q
    a=page('Павло'); b=page('Друг')
    # мастерская
    a.evaluate("async()=>{const L=await import('/src/game/loot.js'),h=__game.G.hero;h.lvl=6;h.gold=5000;L.add(h,'wolfhide',20);L.add(h,'wolffang',3);L.add(h,'tusk',4);__game.dbg.commit();__game.G.pos.set(6.8,0,25);__game.G.pad.z=-1}"); a.wait_for_function("()=>__game.S.loc==='in_craft'&&!__game.S.fade",timeout=20000); a.evaluate("()=>{const G=__game.G;G.pad.z=0;G.pos.set(-.6,0,0)}"); a.wait_for_timeout(300); snap(a,'t1'); a.evaluate("()=>{__game.G.pad.z=-1}"); a.wait_for_selector('.recipes',timeout=9000); a.evaluate("()=>{__game.G.pad.z=0}"); a.click('.recipes button:has-text("Волчий плащ")'); 
    for _ in range(4): a.click('.lvpick button >> nth=0')
    a.click('.row .cta'); a.wait_for_selector('.errand.made',timeout=9000); snap(a,'t2'); print('сшито:',a.evaluate("()=>{const i=__game.G.hero.inv.at(-1);return [i.name,i.lvl,i.ac,i.hp,__game.G.hero.mats.wolfhide]}"))
    a.click('.lvpick button >> nth=1'); a.click('.lvpick button >> nth=1'); a.click('.row .cta'); a.wait_for_function("()=>__game.G.hero.inv.length===2||__game.G.hero.inv.length===3"); a.wait_for_timeout(300); a.click('.panel .x'); a.evaluate("()=>__game.travel('town')"); a.wait_for_timeout(900)
    for q,x in ((a,-1),(b,1)): q.evaluate(f"()=>__game.G.pos.set({x},0,16)")
    b.evaluate("()=>{const h=__game.G.hero;h.lvl=3;h.gold=700;__game.dbg.commit()}"); a.wait_for_selector('.tradebtn',timeout=9000); a.wait_for_timeout(500); inv=lambda q:q.evaluate("()=>{const h=__game.G.hero;return [h.inv.map(i=>i.name+' '+i.lvl),h.gold,JSON.stringify(h.mats||{})]}"); print('до:',inv(a),inv(b))
    a.click('.tradebtn'); b.wait_for_selector('.vsask.trade',timeout=9000); snap(b,'t3'); b.click('.row .cta'); a.wait_for_selector('.table2',timeout=9000); b.wait_for_selector('.table2')
    print('слишком высокий уровень закрыт:',a.evaluate("()=>[...document.querySelectorAll('.give button')].map(x=>[x.innerText.replace(/\\s+/g,' ').slice(0,60),x.disabled])"))
    a.click('.give button:not([disabled]):has-text("Волчий плащ")'); a.click('.tabs >> text=Материалы'); a.click('.give .pair:has-text("Волчья шкура") button >> nth=1'); print('клыки орка:',a.evaluate("()=>[...document.querySelectorAll('.give .pair')].filter(x=>/Орочий/.test(x.innerText)).map(x=>x.querySelector('button').disabled)")); b.fill('#tg','250'); a.wait_for_timeout(700); snap(a,'t4'); snap(b,'t5')
    b.click('.deal-go .cta'); a.wait_for_timeout(500); a.click('.pile button >> nth=1'); b.wait_for_timeout(600); print('после правки согласие снято:',b.evaluate("()=>__game.S.trade.ok===false"))
    b.click('.deal-go .cta'); a.wait_for_timeout(400); a.click('.deal-go .cta'); a.wait_for_function("()=>!__game.S.trade",timeout=9000); b.wait_for_function("()=>!__game.S.trade",timeout=9000); print('после:',inv(a),inv(b))
    # подделка: передать вещь выше уровня напрямую, минуя окно
    a.wait_for_timeout(800); a.wait_for_selector('.tradebtn',timeout=20000); a.click('.tradebtn'); b.wait_for_selector('.vsask.trade',timeout=20000); b.click('.row .cta'); a.wait_for_selector('.table2'); a.evaluate("async()=>{const T=await import('/src/game/trade.js'),R=await import('/src/game/rules.js'),h=__game.G.hero,i=R.makeItem(6,4,'sword');h.inv.push(i);T.change(o=>o.its.push(i))}"); b.wait_for_function("()=>__game.S.trade?.theirs.its.length",timeout=9000); print('получатель защищён:',b.evaluate("()=>[document.querySelector('.deal-go .cta').disabled,document.querySelector('.deal-go small').innerText]"),'отправитель:',a.evaluate("()=>document.querySelector('.deal-go .cta').disabled")); snap(b,'t6')
    b.click('.deal-go >> text=Уйти'); a.wait_for_function("()=>!__game.S.trade",timeout=9000); print('отмена ок')
    tot=lambda q:q.evaluate("async()=>{const J=await import('/src/game/journal.js'),h=__game.G.hero;return h.gold-Object.keys(h.log.ach).reduce((a,k)=>a+J.reward(J.achBy(k)),0)}") # награды за подвиги не в счёт
    ok=0
    for i in range(8):
        a.wait_for_selector('.tradebtn',timeout=20000); a.click('.tradebtn'); b.wait_for_selector('.vsask.trade',timeout=20000); b.click('.row .cta'); a.wait_for_selector('.table2'); b.wait_for_selector('.table2'); s0=tot(a)+tot(b); a.fill('#tg','10'); b.fill('#tg','3'); a.wait_for_timeout(350); a.click('.deal-go .cta'); b.click('.deal-go .cta'); a.wait_for_function("()=>!__game.S.trade",timeout=15000); b.wait_for_function("()=>!__game.S.trade",timeout=15000); ok+=s0==tot(a)+tot(b)
    print('восемь обменов подряд, золото сходится:',ok)
    b.set_viewport_size({'width':360,'height':740}); a.wait_for_selector('.tradebtn',timeout=20000); a.click('.tradebtn'); b.wait_for_selector('.vsask.trade',timeout=20000); b.click('.row .cta'); a.wait_for_selector('.table2'); a.evaluate("async()=>{const T=await import('/src/game/trade.js'),h=__game.G.hero;T.change(o=>{o.its.push(h.inv[0]);o.m.wolfhide=2;o.g=77})}"); b.wait_for_timeout(600); snap(b,'t7')
