# Несколько героев: создать двух, переключаться, удалить, ничего не потерять после перезагрузки. python3 test/heroes.py [папка]
import sys
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else None
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for nm,vp in (('т',(375,740)),('к',(1280,760))):
        c=b.new_context(viewport=dict(zip(('width','height'),vp))); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERR',e.stack[:500])); pg.goto('http://localhost:5173/'); ev=pg.evaluate
        def snap(n):
            if D: pg.wait_for_timeout(700); pg.screenshot(path=f'{D}/{nm}-{n}.png')
        def menu(): ev("()=>__game.set({panel:{id:'hero'}})"); pg.click('text=Сменить героя'); pg.wait_for_selector('.heroes')
        pg.wait_for_selector('form.create',timeout=60000); pg.fill('#hero-name','Павло'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); ev("()=>{const h=__game.G.hero;h.gold=777;h.lvl=5;__game.dbg.commit()}"); ev("()=>__game.travel('forest')"); pg.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade")
        menu(); snap('список1'); pg.click('.newhero'); pg.wait_for_selector('form.create'); pg.click('.toheroes'); pg.wait_for_selector('.heroes'); pg.click('.newhero'); pg.locator('.classes button').nth(2).click(); pg.fill('#hero-name','Мерлин'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); print(nm,'в игре второй:',ev("()=>[__game.G.hero.name,__game.G.hero.gold,__game.S.loc]"))
        pg.wait_for_timeout(300); pg.reload(); pg.wait_for_selector('.heroes',timeout=60000); print(nm,'после перезагрузки:',pg.locator('.who1 b').all_inner_texts()); snap('список2'); pg.locator('.who1',has_text='Павло').click(); pg.click('.go .cta'); pg.wait_for_selector('.plate'); print(nm,'вернулись к первому:',ev("()=>[__game.G.hero.name,__game.G.hero.gold,__game.G.hero.lvl]"))
        menu(); pg.locator('.who1',has_text='Мерлин').click(); pg.click('.del'); pg.click('.heroes .danger'); pg.wait_for_function("()=>document.querySelectorAll('.who1').length===1"); pg.reload(); pg.wait_for_selector('.heroes',timeout=60000); print(nm,'после удаления:',pg.locator('.who1 b').all_inner_texts()); pg.click('.go .cta'); pg.wait_for_selector('.plate'); ev("()=>__game.set({panel:{id:'stars'}})"); pg.wait_for_selector('.sky canvas'); pg.wait_for_timeout(1500); snap('звёзды')
        print(nm,'кадр неба в покое, мс:',ev("()=>new Promise(r=>{const c=document.querySelector('.skymap .glint'),o=c.getContext('2d'),f=window.requestAnimationFrame;let n=0,s=0;window.requestAnimationFrame=g=>f(t=>{const a=performance.now();g(t);s+=performance.now()-a;if(++n===60){window.requestAnimationFrame=f;r(+(s/60).toFixed(2))}})})"))
        c.close()
