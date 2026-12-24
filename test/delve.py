# Вторая земля целиком: переход из леса, сцены, сборы, замок, три яруса Провала, ловушки, вагонетка, алтарь, верёвка. python3 test/delve.py [папка]
import sys
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else None
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport={'width':375,'height':740},has_touch=True,is_mobile=True); pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(e.stack[:500])); pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=60000); pg.fill('#hero-name','Павло'); pg.click('.go .skip'); pg.wait_for_selector('.plate')
    ev=pg.evaluate; shots=0
    def snap(n):
        if D: pg.screenshot(path=f'{D}/{n}.png')
    def go(x,z): ev("([x,z])=>{const {G}=__game;G.pos.set(x,0,z)}",[x,z]); pg.wait_for_timeout(350)
    def until(js,t=20000): pg.wait_for_function(js,timeout=t)
    def talk(n):
        until("()=>__game.S.cine"); k=0
        while ev("()=>!!__game.S.cine"):
            if n and k<6 and ev("()=>!!document.querySelector('.csay,.ctitle')"): pg.wait_for_timeout(900); snap(f'{n}{k}')
            k+=1; pg.mouse.click(180,200); pg.wait_for_timeout(250)
        return k
    def win():
        ev("()=>{const {G,S}=__game;G.hero.hp=9e3}"); 
        for _ in range(60):
            st=ev("()=>{const {G,S,set}=__game;G.hero.hp=Math.max(G.hero.hp,900);if(S.loot)return 'loot';if(S.cine)return 'cine';const b=S.battle;if(!b)return 'none';if(b.phase==='player'&&!S.roll){b.ref.st.hp=1;G.force=[20];__game.act('hit')}return b.phase}")
            if st in('loot','cine'): return st
            pg.wait_for_timeout(250)
        return 'завис'
    def loot(): until("()=>!!__game.S.loot",40000); snap('добыча'); ev("()=>{document.querySelector('.panel .cta').click()}"); pg.wait_for_timeout(250)
    ev("()=>{const {G}=__game;G.fast=false;const h=G.hero;h.lvl=10;h.hp=400;h.gold=900;h.pots.hp=6}")
    ev("()=>__game.travel('forest')"); until("()=>__game.S.loc==='forest'&&!__game.S.fade"); pg.wait_for_timeout(500)
    go(-36,-92); go(-36,-97.2); pg.wait_for_selector('.prep'); snap('сборы-лес'); pg.click('.go2 .cta'); until("()=>__game.S.loc==='dungeon'&&!__game.S.fade"); print('лес: сборы и вход', ev("()=>__game.G.W.theme"), 'делвы нет:', ev("()=>!__game.G.W.delve"))
    ev("()=>__game.travel('forest')"); until("()=>__game.S.loc==='forest'&&!__game.S.fade"); go(70,-84); snap('застава'); go(75.3,-84); until("()=>__game.S.loc==='field'"); print('сцена на поле, кадров', talk('интро')); pg.wait_for_timeout(500); snap('поле'); print('поле помнит:',ev("()=>__game.G.hero.field"))
    # задание про книгу
    ev("async()=>{const T=await import('/src/game/tales.js');T.start(__game.G.hero,'madman');__game.G.mobs.forEach(m=>m.calm=99)}")
    go(-6,-76); go(-6,-80.2); pg.wait_for_selector('.prep'); pg.wait_for_timeout(500); snap('сборы-замок'); ev("()=>document.querySelector('.prep .body').scrollTo(0,620)"); pg.wait_for_timeout(200); snap('сборы-замок2'); pg.locator('.kits button').nth(0).click(); pg.locator('.go2 .cta').click(); until("()=>__game.S.loc==='dungeon'"); print('замок, слов', talk('замок'), ev("()=>__game.G.run.kit")); snap('замок')
    ev("()=>{const {G,dbg}=__game;for(const m of G.mobs)if(!m.lord)dbg.scene().remove(m.g);G.mobs=G.mobs.filter(m=>m.lord)}")
    t=ev("()=>{const l=__game.G.W.looks.find(q=>q.id==='tome');return [l.x+1.2,l.z+.4]}"); go(*t); pg.wait_for_timeout(600); pg.click('.lookbtn'); print('книга', talk('книга'), ev("()=>JSON.stringify(__game.G.hero.tales.madman)"))
    t=ev("()=>{const l=__game.G.W.looks.find(q=>q.id==='shelf');return [l.x-.2,l.z+.6]}"); go(*t); pg.wait_for_timeout(700); pg.click('.lookbtn'); pg.wait_for_timeout(2200); print('тайник:', ev("()=>{const {G}=__game;return Math.hypot(G.pos.x-G.W.X(15),G.pos.z-G.W.Z(43))<2}")); snap('кот')
    hp=ev("()=>__game.G.hero.hp"); t=ev("()=>{const q=__game.G.W.trapList[0];return [q.X,q.Z]}"); go(*t); pg.wait_for_timeout(3600); print('ловушка:', hp,'→',ev("()=>[__game.G.hero.hp,__game.G.hero.log.ev.trap]"))
    t=ev("()=>{const c=__game.G.W.chests.find(c=>c.mimic);return [c.x,c.z+1]}"); go(*t); until("()=>__game.S.battle"); snap('обманка'); print('обманка:',win()); loot()
    t=ev("()=>__game.G.W.keyPos"); go(*t); talk('ключ'); t=ev("()=>__game.G.W.doorPos"); go(t[0],t[1]+.6); print('дверь, слов', talk('барон'))
    ev("()=>{const {G}=__game;const m=G.mobs.find(q=>q.lord);m.calm=0;G.pos.set(m.g.position.x,0,m.g.position.z+2)}"); until("()=>__game.S.battle"); pg.wait_for_timeout(600); snap('бой-барон'); win(); print('прощание', talk('финал')); loot(); snap('после')
    t=ev("()=>{const q=__game.G.W.triggers.find(t=>t.exit);return [q.x,q.z]}"); go(*t); until("()=>__game.S.loc==='field'&&!__game.S.fade"); print('вышли у замка', ev("()=>[Math.round(__game.G.pos.x),Math.round(__game.G.pos.z)]"), ev("()=>JSON.stringify(__game.G.hero.tales.madman)"))
    # Провал
    ev("async()=>{const T=await import('/src/game/tales.js'),h=__game.G.hero;T.start(h,'below');T.start(h,'song');h.hp=500}"); go(82,-50); go(82,-54.6); pg.wait_for_selector('.prep'); snap('сборы-провал'); pg.locator('.kits button').nth(1).click(); pg.locator('.go2 .cta').click()
    for fl in (1,2,3):
        until(f"()=>__game.G.run?.floor==={fl}&&__game.S.loc==='dungeon'&&!__game.S.fade"); talk(f'ярус{fl}-'); snap(f'ярус{fl}'); ev("()=>{const {G,dbg}=__game;for(const m of G.mobs)if(!m.lord)dbg.scene().remove(m.g);G.mobs=G.mobs.filter(m=>m.lord)}")
        if fl==1:
            go(*ev("()=>__game.G.W.cart.path[0]")); pg.wait_for_timeout(900); snap('вагонетка'); until("()=>!__game.S.cine"); print('проехали', ev("()=>{const {G}=__game,p=G.W.cart.path.at(-1);return Math.round(Math.hypot(G.pos.x-p[0],G.pos.z-p[1]))===0}"))
        ev("()=>{const l=__game.G.W.looks.find(q=>q.id==='altar');__game.G.pos.set(l.x,0,l.z+1)}"); pg.wait_for_timeout(800); pg.click('.lookbtn'); pg.wait_for_selector('.look',timeout=9000); snap(f'алтарь{fl}'); txt=pg.inner_text('.look .hint') if pg.locator('.look .hint').count() else 'вещь'; pg.click('.look .cta'); print(' алтарь:',txt)
        go(*ev("()=>__game.G.W.keyPos")); talk(f'ключ{fl}-' if fl==3 else None); t=ev("()=>__game.G.W.doorPos"); go(t[0],t[1]+.6); talk(f'дверь{fl}-'); m=ev("()=>__game.G.mobs.find(q=>q.lord)?.kind"); print('ярус',fl,ev("()=>__game.G.W.theme"),'старший:',m)
        if m:
            ev("()=>{const {G}=__game;const m=G.mobs.find(q=>q.lord);m.calm=0;G.pos.set(m.g.position.x,0,m.g.position.z+2)}"); until("()=>__game.S.battle"); pg.wait_for_timeout(600); snap(f'бой{fl}'); win()
            if fl==3: print('дракон, слов', talk('дракон'))
            loot()
        if fl<3: ev("()=>{const q=__game.G.W.triggers.find(t=>t.down);__game.G.pos.set(q.x,0,q.z+1.2)}"); pg.wait_for_timeout(300); ev("()=>{const q=__game.G.W.triggers.find(t=>t.down);__game.G.pos.set(q.x,0,q.z+.6)}")
    t=ev("()=>{const q=__game.G.W.triggers.find(t=>t.exit);return [q.x,q.z]}"); go(*t); until("()=>__game.S.loc==='field'&&!__game.S.fade"); print('задания', ev("()=>[JSON.stringify(__game.G.hero.tales.below),JSON.stringify(__game.G.hero.tales.song),__game.G.hero.slain.dragon,__game.G.hero.bosses]"))
    # верёвка
    gold=ev("()=>__game.G.hero.gold"); ev("async()=>{const X=await import('/src/game/expedition.js');await X.enter('deep','rope')}"); pg.wait_for_timeout(1500); ev("()=>{const {G,dbg}=__game;const m=G.mobs[0];m.calm=0;G.hero.hp=1;dbg.battle(m)}"); pg.wait_for_timeout(400)
    for _ in range(40):
        if ev("()=>{const {G,S}=__game;G.hero.hp=Math.min(G.hero.hp,1);if(S.dead)return 1;if(S.battle?.phase==='player'&&!S.roll){G.force=[1,20];__game.act('hit')}return 0}"): break
        pg.wait_for_timeout(350)
    snap('верёвка'); pg.click('.dead .cta'); until("()=>__game.S.loc==='field'&&!__game.S.fade"); print('верёвка: золото цело', ev("()=>__game.G.hero.gold")>=gold)
    # пробный участок: туда и обратно
    ev("()=>{__game.G.hero.vil=null;__game.set({panel:{id:'post'}})}"); pg.wait_for_timeout(400); pg.locator('.item .cta').last.click(); ev("()=>__game.set({panel:{id:'post'}})"); pg.wait_for_timeout(300); snap('указатель'); pg.get_by_text('Убрать стрелку').click(); pg.wait_for_timeout(200); print('стрелка убрана:', ev("()=>__game.G.road===null"), 'ошибки:', errs)
