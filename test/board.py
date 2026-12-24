# Доска и рюкзак в браузере: сорвать, выполнить в настоящем бою, забрать награду, надеть вещь, увидеть её на герое.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':900,'height':700}); pg.on('pageerror',lambda e:print('ERR',e.stack[:600]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate')
    ev=pg.evaluate
    ev("(async()=>{const Q=await import('/src/game/quests.js'),h=__game.G.hero;if(h.board.list.some(s=>s.id==='slime'))return;let no=1;while(Q.sheet(no).id!=='slime')no++;h.board.list[0]={...h.board.list[0],...Q.sheet(no),u:'n'+no,gold:60,xp:30}})()")
    ev("__game.set({panel:{id:'guild'}})"); pg.locator('.flyer',has_text='Липкая дорога').locator('button').click(); ev("__game.set({panel:null})")
    n=ev("(()=>{const s=__game.G.hero.board.list.find(s=>s.id=='slime');s.n=1;return s.on})()"); ev("__game.travel('forest')"); pg.wait_for_function("__game.S.loc=='forest'&&!__game.S.fade",timeout=60000)
    ev("(()=>{const G=__game.G,m=G.mobs.find(m=>m.kind=='slime');G.hero.hp=500;G.pos.set(m.g.position.x,0,m.g.position.z+.8)})()"); pg.wait_for_selector('.deck')
    for i in range(200):
        if ev("!!__game.S.loot"): break
        if ev("!!__game.S.battle&&__game.S.battle.phase=='player'&&!__game.S.roll"): ev("__game.G.hero.hp=500;void __game.act('hit')")
        pg.wait_for_timeout(250)
    print('взято',n,'прогресс',ev("(()=>{const s=__game.G.hero.board.list.find(s=>s.id=='slime');return s.k+'/'+s.n})()")); pg.click('.panel .cta')
    g=ev("__game.G.hero.gold"); ev("__game.set({panel:{id:'guild'}})"); pg.locator('.flyer.full button').click(); print('награда +',ev("__game.G.hero.gold")-g,'листовка снята',ev("!__game.G.hero.board.list.some(s=>s.id=='slime')"))
    ev("(async()=>{const R=await import('/src/game/rules.js');__game.G.hero.inv.push(R.makeItem(2,3,'axe'));__game.set({panel:{id:'bag'},hero:{...__game.G.hero}})})()"); pg.wait_for_timeout(500); pg.locator('.grid .slot[aria-label*=топор]').click(); pg.click('.tag .cta'); pg.wait_for_timeout(300); print('в руках',ev("__game.G.hero.eq.weapon.name"),'| в рюкзаке',ev("__game.G.hero.inv.map(i=>i.name).join()"))
    pg.reload(); pg.click('.go .cta',timeout=40000); pg.wait_for_selector('.plate',timeout=30000); print('после перезагрузки',ev("__game.G.hero.eq.weapon.icon+' '+__game.G.hero.board.list.length+' листовок'"))
