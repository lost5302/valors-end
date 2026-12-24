# Деревня, армия, манекен и поединок двух игроков в двух вкладках. Нужен npx vite --port 5173. Картинки: python3 test/village.py <папка>
import sys
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else None
H='''window.T={sl:ms=>new Promise(r=>setTimeout(r,ms||1)),async until(f,n=4000){const g=__game;for(let i=0;i<n;i++){if(f())return true;g.dbg.tick(.04);await T.sl(1)}return !!f()},async go(x,z,stop){const {G,dbg,S}=__game;for(let t=0;t<1200&&Math.hypot(G.pos.x-x,G.pos.z-z)>.2&&!stop?.();t++){const d=Math.hypot(x-G.pos.x,z-G.pos.z),k=Math.min(1,d/.22);G.pad.x=(x-G.pos.x)/d*k;G.pad.z=(z-G.pos.z)/d*k;dbg.tick(.04);if(t%15==0)await T.sl()}G.pad.x=G.pad.z=0}}'''
def page(b,name,cls,vp,url='http://localhost:5173/'):
    c=b.new_context(viewport=dict(zip(('width','height'),vp)),has_touch=vp[0]<600,is_mobile=vp[0]<600,device_scale_factor=1) if not hasattr(b,'pages') else None
    pg=(c or b).new_page(); pg.on('pageerror',lambda e:print('ERR',name,e.stack[:700])); pg.on('console',lambda m:m.type in('error','warning') and 'GL' not in m.text and 'Canvas2D' not in m.text and print('CON',name,m.text[:300]))
    pg.goto(url); pg.evaluate("()=>localStorage.removeItem('ashbones:hero')"); pg.reload(); pg.wait_for_selector('form.create',timeout=60000); pg.fill('#hero-name',name); pg.click(f'.classes button:has-text("{cls}")'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.evaluate(H); return pg
def snap(pg,n):
    if D: pg.evaluate("()=>{for(let i=0;i<6;i++)__game.dbg.tick(.04);__game.dbg.draw()}"); pg.wait_for_timeout(150); pg.screenshot(path=f'{D}/{n}.png')
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for nm,vp in (('d',(1280,760)),('m',(390,800))) if 'duel' not in sys.argv else ():
        pg=page(br,'Павло','Воин',vp); pg.evaluate("()=>{__game.dbg.stop();__game.G.fast=true}")
        # указатель пешком
        pg.evaluate("async()=>{const g=__game;g.G.pos.set(0,0,47);await T.go(3.2,50.6,()=>g.S.panel)}"); pg.wait_for_selector('.deed'); pg.wait_for_timeout(300); snap(pg,nm+'1post'); print(nm,'купить без условий:',pg.locator('#vn').count())
        pg.evaluate("()=>{const h=__game.G.hero;Object.assign(h,{lvl:20,bosses:10,gold:60000});__game.dbg.commit()}"); pg.fill('#vn','Новый Бор'); pg.click('.deed .cta'); pg.wait_for_timeout(200)
        r=pg.evaluate("async()=>{const g=__game;await T.go(0,50.6);await T.go(0,52.6,()=>g.S.loc!=='town'||g.S.fade);await T.until(()=>g.S.loc!=='town'&&!g.S.fade);return [g.S.loc,g.G.hero.gold,g.G.hero.vil.n]}"); print(nm,'в деревне:',r); pg.evaluate("async()=>{await T.go(0,9)}"); snap(pg,nm+'2vil')
        # стройка: дом, тропинка, перенос, снос
        pg.click('.tools >> text=Стройка'); pg.wait_for_timeout(900); snap(pg,nm+'3cat'); pg.click('.cat button:has-text("Изба")'); pg.evaluate("async()=>{await T.go(-6,8)}"); pg.wait_for_timeout(100); snap(pg,nm+'4put'); pg.click('.buildbar .cta'); pg.wait_for_timeout(100)
        n=pg.evaluate("()=>__game.G.hero.vil.b.length"); pg.evaluate("()=>__game.set({build:{mode:'path',path:3,pen:true}})"); pg.evaluate("async()=>{const g=__game;await T.go(-6,10);await T.go(5,10)}"); pg.click('.buildbar .done'); snap(pg,nm+'5path'); print(nm,'построек',n,'золото',pg.evaluate("()=>[__game.G.hero.gold,Object.values(__game.G.hero.vil.p).filter(x=>x===3).length]"))
        pg.evaluate("()=>__game.set({build:{mode:'pick'}})"); pg.evaluate("async()=>{await T.go(-6,8.2)}"); pg.click('.buildbar .cta'); pg.evaluate("async()=>{await T.go(6,14)}"); bad=pg.evaluate("()=>__game.S.build.bad"); pg.click('.buildbar .cta'); pg.wait_for_timeout(50); print(nm,'перенос:',bad,pg.evaluate("()=>[__game.G.hero.vil.b.at(-1),__game.G.hero.gold]"))
        # армия
        pg.evaluate("async()=>{const g=__game,b=g.G.hero.vil.b.find(b=>b[0]==='barracks');await T.go(0,0);await T.go(b[1],0.4);await T.go(b[1],b[2]+3.5,()=>g.S.panel)}"); pg.wait_for_selector('.tabs',timeout=5000); pg.click('.unit:has-text("Ополченец") button >> nth=1'); pg.wait_for_timeout(100); snap(pg,nm+'6army'); pg.click('.tabs >> text=Вылазки'); pg.wait_for_timeout(300); snap(pg,nm+'7raids'); pg.click('.raids button >> nth=0'); pg.wait_for_timeout(100); snap(pg,nm+'8muster'); pg.click('.muster .cta'); pg.wait_for_timeout(100)
        print(nm,'вылазка:',pg.evaluate("()=>{const v=__game.G.hero.vil;return [v.raids.length,JSON.stringify(v.u),v.q[0].n]}")); pg.evaluate("()=>{const v=__game.G.hero.vil;v.raids[0].end=Date.now()-5;__game.dbg.commit()}"); pg.wait_for_timeout(1200); pg.click('.timers .cta'); pg.wait_for_timeout(200); snap(pg,nm+'9loot'); pg.click('.panel .cta'); print(nm,'после вылазки:',pg.evaluate("()=>{const g=__game;return [g.G.hero.gold,g.G.hero.vil.raids.length,JSON.stringify(g.G.hero.vil.u),JSON.stringify(g.G.hero.vil.hurt.length),JSON.parse(localStorage.getItem('ashbones:hero')).vil.b.length]}"))
        # ратуша, выход, проба
        pg.evaluate("async()=>{const g=__game;await T.until(()=>!g.S.loot,50);await T.go(0,1);await T.go(0,-7.3,()=>g.S.panel)}"); pg.wait_for_selector('.stats.three'); snap(pg,nm+'Ahall'); pg.click('.panel .x'); print(nm,'выход:',pg.evaluate("async()=>{const g=__game;await T.go(0,2);await T.go(0,18.4,()=>g.S.loc==='town');await T.until(()=>g.S.loc==='town'&&!g.S.fade);return [g.S.loc,g.G.pos.z]}"))
        pg.evaluate("async()=>{const g=__game;g.G.road={uid:'demo',demo:1,name:'Пробный участок'};await g.travel('village')}"); pg.evaluate("async()=>{await T.until(()=>!__game.S.fade);await T.go(0,7)}"); snap(pg,nm+'Bdemo'); pg.evaluate("async()=>{await T.go(0,-.5);await T.go(11,-.5)}"); snap(pg,nm+'Cdemo'); pg.evaluate("async()=>{await T.go(-4,0);await T.go(-11,0)}"); snap(pg,nm+'Ddemo')
        print(nm,'проба не трогает героя:',pg.evaluate("async()=>{const g=__game,G=g.G,before=G.hero.gold,S=await import('/src/game/steward.js');S.earn(-5000);S.upForge();return [G.hero.gold===before,G.vil.gold,G.hero.vil.forge]}"))
        # манекен
        pg.evaluate("async()=>{const g=__game;await g.travel('town');await T.until(()=>!g.S.fade);g.G.pos.set(11.8,0,45);await T.go(11.8,42.6,()=>g.S.panel)}"); pg.wait_for_selector('.kitnow'); pg.click('.item .cta >> nth=0')
        r=pg.evaluate("async()=>{const g=__game,{S,G,act}=g,hp=G.hero.hp,n0=G.hero.kills;for(let i=0;i<14;i++){await T.until(()=>S.battle?.phase==='player'&&!S.roll);if(i==9)break;act(i%3?'hit':'skill')}return [S.battle.dm,hp===G.hero.hp,n0===G.hero.kills]}"); print(nm,'манекен:',r); snap(pg,nm+'Edummy'); pg.click('.root.run'); pg.wait_for_selector('.trials'); snap(pg,nm+'Ftrials'); pg.click('.panel .x'); pg.context.close()
    # поединок и гости: две вкладки одного браузера
    c=br.new_context(viewport={'width':900,'height':640}); U='http://localhost:5173/?lan'; a=page(c,'Павло','Маг',(900,640),U); b=page(c,'Друг','Плут',(900,640),U)
    for q in (a,b): q.evaluate("()=>{const g=__game;g.dbg.stop();g.G.fast=true;clearInterval(window.__t);window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04)},15)}")
    for q in (a,b): q.evaluate("async()=>{const g=__game;const h=g.G.hero;h.lvl=9;h.hp=999;g.dbg.commit();await g.travel('in_arena')}")
    a.wait_for_timeout(1500); a.evaluate("()=>__game.G.pos.set(-1,0,3)"); b.evaluate("()=>__game.G.pos.set(1,0,3)"); a.wait_for_selector('.duelbtn',timeout=8000); snap(a,'P1'); a.click('.duelbtn'); b.wait_for_selector('.vsask',timeout=8000); snap(b,'P2'); b.click('.row button:not(.cta)'); a.wait_for_timeout(2500); print('отказ:',a.evaluate("()=>[!!__game.S.battle,__game.S.duel]"))
    a.wait_for_selector('.duelbtn',timeout=8000); a.click('.duelbtn'); b.wait_for_selector('.vsask',timeout=8000); b.click('.vsask ~ .row .cta'); AI="()=>{const {S,act}=__game;window.__ai=setInterval(()=>{if(S.battle?.duel&&S.battle.phase==='player'&&!S.roll){const o=S.battle.list.filter(a=>!a.off);act(o[Math.random()*o.length|0].id)}},30)}"
    a.wait_for_selector('.deck',timeout=8000); b.wait_for_selector('.deck',timeout=8000); a.wait_for_timeout(1200); snap(a,'P3'); snap(b,'P4'); a.evaluate(AI); b.evaluate(AI)
    for q in (a,b): q.wait_for_function("()=>__game.S.duel?.end",timeout=90000)
    snap(a,'P5'); print('поединок:',a.evaluate("()=>[__game.S.duel.end,__game.S.duel.why]"),b.evaluate("()=>[__game.S.duel.end,__game.S.duel.why]"),a.evaluate("()=>[__game.G.mobs.length,__game.G.hero.hp>0]"))
    # ещё десять боёв подряд
    res=[]
    for i in range(10):
        for q in (a,b): q.evaluate("()=>__game.set({duel:null})")
        a.wait_for_timeout(300); a.wait_for_selector('.duelbtn',timeout=15000); a.click('.duelbtn'); b.wait_for_selector('.vsask',timeout=9000); b.click('.vsask ~ .row .cta')
        for q in (a,b): q.wait_for_function("()=>__game.S.duel?.end",timeout=90000)
        res.append(a.evaluate("()=>__game.S.duel.end")[:3]+'/'+b.evaluate("()=>__game.S.duel.end")[:3])
    print('серия:',res)
    # соперник закрыл вкладку посреди боя
    for q in (a,b): q.evaluate("()=>{clearInterval(__ai);__game.set({duel:null})}")
    a.wait_for_selector('.duelbtn',timeout=15000); a.click('.duelbtn'); b.wait_for_selector('.vsask'); b.click('.vsask ~ .row .cta'); a.wait_for_selector('.deck'); b.evaluate("()=>{clearInterval(window.__t)}"); a.evaluate(AI); a.wait_for_function("()=>__game.S.duel?.end",timeout=40000); print('пропал:',a.evaluate("()=>[__game.S.duel.end,__game.S.duel.why]"))
    b.evaluate("()=>{const g=__game;window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04)},15)}"); b.wait_for_function("()=>__game.S.duel?.end",timeout=60000)
    for q in (a,b): q.evaluate("()=>{clearInterval(window.__ai);__game.set({duel:null})}")
    # гости
    a.evaluate("async()=>{const g=__game,V=await import('/src/game/village.js'),S=await import('/src/game/steward.js');Object.assign(g.G.hero,{lvl:20,bosses:10,gold:40000});V.found(g.G.hero,'Туманный');g.dbg.commit();await S.invite((await [...__lan.seen.keys()])[0],true);await g.travel('town');await new Promise(r=>setTimeout(r,1500));await g.travel('village')}")
    b.evaluate("async()=>{await __game.travel('town')}"); b.wait_for_timeout(800); b.evaluate("()=>__game.set({panel:{id:'post'}})"); b.wait_for_selector('text=«Туманный»'); snap(b,'P6'); b.click('.item:has-text("Туманный") .cta'); b.evaluate("async()=>{await __game.travel('village')}"); b.wait_for_timeout(2500); print('в гостях:',b.evaluate("()=>[__game.S.loc.slice(0,4),__game.G.vil.own,__game.G.vil.owner,__game.G.peers.size]"),'кнопка стройки',b.locator('text=Стройка').count()); a.evaluate("()=>__game.G.pos.set(2,0,12)"); b.wait_for_timeout(900); snap(b,'P7')
    n0=b.evaluate("()=>__game.G.vil.data.b.length"); a.evaluate("async()=>{const S=await import('/src/game/steward.js');__game.G.hero.vil.b.push(['statue',5,8,0]);S.keep()}"); b.wait_for_timeout(4500); print('гость видит новую статую:',n0,'→',b.evaluate("()=>__game.G.vil.data.b.length"))
