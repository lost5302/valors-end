# Возврат на то же место: вышел из игры в лесу или в поле — после перезагрузки там же; из подземелья — у последнего места снаружи. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1000,'height':640}); errs=[]; pg.on('pageerror',lambda e:errs.append(e.stack[:300])); ev=pg.evaluate
    ok=lambda: pg.wait_for_function("()=>{const o=__game.G.hero.spot,p=__game.G.pos;return o&&o.loc===__game.S.loc&&Math.hypot(o.x-p.x,o.z-p.z)<.3}",timeout=60000)
    def back():
        pg.wait_for_timeout(400); pg.reload(); pg.wait_for_selector('.heroes',timeout=60000); pg.locator('.who1',has_text='Павло').click(); pg.click('.go .cta'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(800); return ev("()=>[__game.S.loc,+__game.G.pos.x.toFixed(1),+__game.G.pos.z.toFixed(1)]")
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=60000); pg.fill('#hero-name','Павло'); pg.click('.go .skip'); pg.wait_for_selector('.plate')
    print('новый герой начинает в', ev("()=>__game.S.loc"))
    ev("()=>{__game.G.hero.lvl=8;__game.G.hero.field=1;return __game.travel('forest')}"); pg.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade",timeout=90000)
    f=ev("()=>{__game.G.mobs.length=0;const [x,z]=__game.G.W.spawn;__game.G.pos.set(x+2,0,z-3);return [x+2,z-3]}"); ok(); r1=back(); print('лес',r1,'ждали',f)
    ev("()=>__game.travel('field')"); pg.wait_for_function("()=>__game.S.loc==='field'&&!__game.S.fade",timeout=90000); ev("()=>{__game.G.mobs.length=0;__game.G.pos.set(-40,0,60)}"); ok()
    ev("()=>__game.travel('dungeon')"); pg.wait_for_function("()=>__game.S.loc==='dungeon'&&!__game.S.fade",timeout=90000); pg.wait_for_timeout(2600); r2=back(); print('из подземелья',r2)
    ev("()=>__game.travel('town')"); pg.wait_for_function("()=>__game.S.loc==='town'&&!__game.S.fade",timeout=90000); ev("()=>__game.G.pos.set(6,0,10)"); ok(); r3=back(); print('город',r3)
    assert r1[0]=='forest' and abs(r1[1]-f[0])<1 and abs(r1[2]-f[1])<1, r1
    assert r2[0]=='field' and abs(r2[1]+40)<1.6 and abs(r2[2]-60)<1.6, r2
    assert r3[0]=='town' and abs(r3[1]-6)<1 and abs(r3[2]-10)<1, r3
    print('ошибок',len(errs),errs[:2]); assert not errs
