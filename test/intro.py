# Начало игры: пробуждение в комнате, старик, Ратмир, первый бой с подсказками, конец обучения. Нужен npx vite --port 5173
import sys
from playwright.sync_api import sync_playwright
SHOT='shots' in sys.argv
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); vp=(390,844) if 'phone' in sys.argv else (1280,800)
    pg=b.new_page(viewport={'width':vp[0],'height':vp[1]}); errs=[]; pg.on('pageerror',lambda e:errs.append(e.stack[:400])); ev=pg.evaluate
    def snap(n):
        if SHOT: pg.screenshot(path=f'/tmp/gs/in_{n}.png')
    pg.goto('http://localhost:5173/?intro&shot'); pg.wait_for_selector('form.create',timeout=60000); pg.fill('#hero-name','Павло'); pg.click('.go .skip'); pg.wait_for_function("()=>__game.S.screen==='game'",timeout=60000)
    if not SHOT: ev("()=>{__game.G.fast=true}")
    log=[]
    if SHOT:
        pg.wait_for_selector('.cine',timeout=20000); pg.wait_for_timeout(2500); snap('1_title'); pg.wait_for_timeout(5000); snap('2_wake')
    pg.wait_for_function("()=>__game.S.coach&&!__game.S.cine&&__game.S.loc==='in_home'",timeout=90000); log.append(['комната',ev("()=>[__game.S.loc,__game.G.hero.intro,__game.S.coach.text.slice(0,30)]")]); snap('3_home_coach')
    ev("()=>__game.G.pos.set(0,0,4.2)"); pg.wait_for_function("()=>__game.S.loc==='town'",timeout=60000)
    if SHOT: pg.wait_for_selector('.cine',timeout=20000); pg.wait_for_timeout(3500); snap('4_oldman'); pg.wait_for_timeout(9000); snap('5_oldman2')
    pg.wait_for_function("()=>__game.S.coach&&!__game.S.cine&&__game.G.hero.intro===2",timeout=120000); log.append(['старик',ev("()=>[__game.G.hero.intro,__game.S.coach.who]")]); snap('6_town_coach')
    ev("()=>{__game.G.pos.set(8.4,0,38.6)}"); pg.wait_for_function("()=>__game.G.hero.intro===3",timeout=30000); snap('7_ratmir')
    for i in range(2): pg.click('.coach .cta'); pg.wait_for_timeout(300)
    log.append(['слизень',ev("()=>__game.G.mobs.filter(m=>m.kind==='slime').length")])
    ev("()=>{const m=__game.G.mobs.find(m=>m.kind==='slime');__game.G.pos.set(m.g.position.x+1,0,m.g.position.z)}"); pg.wait_for_function("()=>__game.S.battle",timeout=30000); pg.wait_for_timeout(600); snap('8_battle')
    hints=set()
    for t in range(400):
        st=ev("()=>{const S=__game.S;return [S.battle?S.battle.phase:null,!!S.roll,S.coach?S.coach.text.slice(0,24):'',!!S.loot,__game.G.hero.intro]}")
        if st[2]: hints.add(st[2])
        if st[0] is None and st[4]>=4: break
        if st[3]: ev("()=>__game.set({loot:null})")
        if st[0]=='player' and not st[1]:
            if len(hints)>=3 and SHOT and 'b' not in log: snap('9_battle_hint'); log.append('b')
            ev("()=>{__game.G.force=[17,17];__game.act('hit')}")
        if st[1]: pg.wait_for_timeout(200); ev("()=>{const d=document.querySelector('.roll button,.dice,.d20');d&&d.click()}")
        pg.wait_for_timeout(250)
    log.append(['подсказки в бою',len(hints),sorted(hints)])
    pg.wait_for_function("()=>__game.G.hero.intro>=4&&__game.S.coach",timeout=30000); ev("()=>__game.set({loot:null})"); snap('10_won')
    pg.click('.coach .cta'); pg.wait_for_timeout(300); snap('11_final'); pg.click('.coach .cta'); pg.wait_for_timeout(300)
    log.append(['конец',ev("()=>[__game.G.hero.intro,!!__game.S.coach]")])
    # дом, палатка, вход и выход из дома для уже обученного
    ev("()=>__game.travel('in_home')"); pg.wait_for_function("()=>__game.S.loc==='in_home'&&!__game.S.fade",timeout=30000); ev("()=>__game.G.pos.set(0,0,4.2)"); pg.wait_for_function("()=>__game.S.loc==='town'&&!__game.S.fade",timeout=30000)
    log.append(['из дома на улицу',ev("()=>[+__game.G.pos.x.toFixed(1),+__game.G.pos.z.toFixed(1),!!__game.S.cine,!!__game.S.coach]")])
    for l in log: print(l)
    print('ошибок',len(errs),errs[:3])
    assert not errs
    assert log[-1][1][2]==False and log[-1][1][3]==False
    assert [x for x in log if isinstance(x,list) and x[0]=='конец'][0][1]==[9,False]
