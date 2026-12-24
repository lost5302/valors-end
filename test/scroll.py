# Листает каждое окно настоящим касанием пальца: окно целиком на экране, а низ содержимого достижим.
import re
from playwright.sync_api import sync_playwright
SETUP=re.search(r"SETUP='''(.*?)'''",open(__file__.replace('scroll.py','ui_audit.py')).read(),re.S).group(1)
BOX='''()=>{const p=document.querySelector('.panel'),b=p.querySelector('.body'),r=p.getBoundingClientRect(),q=b.getBoundingClientRect(),H=innerHeight;return{top:Math.min(r.top,p.querySelector('header').getBoundingClientRect().top),bot:Math.max(r.bottom,q.bottom),H,left:Math.round(b.scrollHeight-b.clientHeight-b.scrollTop),max:b.scrollHeight-b.clientHeight,x:q.left+q.width/2,y0:q.top,y1:Math.min(q.bottom,H)}}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); bad=0
    for nm,vp in (('телефон',(360,740)),('низкий телефон',(375,560)),('боком',(800,360)),('компьютер',(1280,640))):
        touch=nm!='компьютер'
        c=b.new_context(viewport=dict(zip(('width','height'),vp)),has_touch=touch,is_mobile=touch); pg=c.new_page(); cdp=c.new_cdp_session(pg)
        pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=60000); pg.fill('#hero-name','Павло'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.evaluate(SETUP,'mage')
        def swipe(x,a,z):
            if not touch: pg.mouse.move(x,(a+z)/2); pg.mouse.wheel(0,a-z); return
            t=lambda k,pts: cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':pts})
            t('touchStart',[{'x':x,'y':a}])
            for i in range(1,7): t('touchMove',[{'x':x,'y':a+(z-a)*i/6}]); pg.wait_for_timeout(12)
            t('touchEnd',[])
        def look(n,fx=.5):
            global bad
            pg.wait_for_timeout(200); o=s=pg.evaluate(BOX); last=None
            for _ in range(60):
                if s['left']<=1: break
                h=s['y1']-s['y0']; swipe(s['x']+(fx-.5)*200,s['y0']+h*.8,s['y0']+h*.2); pg.wait_for_timeout(60); s=pg.evaluate(BOX)
            e=[]
            if o['top']<-1 or o['bot']>o['H']+1: e.append(f"выше экрана: верх {o['top']:.0f}, низ {o['bot']:.0f} из {o['H']}")
            if s['left']>1: e.append(f"не долистать {s['left']} px")
            if e: bad+=1; print(nm,'|',n,'|',e)
            elif n in('bag','post'): print(nm,'|',n,'| листается на',o['max'],'px')
        for pn in ('bag','post','hero','smith','alchemy','tavern','hearth','guild','clan','map','craft','beasts','dummy','tackle','journal'):
            pg.evaluate("id=>__game.set({panel:{id}})",pn); look(pn)
            if pn=='journal':
                for t in range(5): pg.locator('.marks button').nth(t).click(); look(f'летопись{t}')
            if pn=='craft':
                for t in range(5): pg.locator('.tabs button').nth(t).click(); look(f'мастерская{t}')
            if pn=='bag': pg.evaluate("()=>document.querySelector('.panel .body').scrollTo(0,0)"); look('рюкзак: палец на герое',.1)
        pg.evaluate("()=>__game.set({panel:null})")
        pg.evaluate("async()=>{const g=__game;g.G.fast=true;g.G.hero.field=1;await g.travel('field');g.G.mobs.forEach(m=>m.calm=99)}")
        for d in ('forest','castle','deep'): pg.evaluate("d=>__game.set({panel:{id:'prep',d}})",d); look('сборы '+d)
        pg.evaluate("()=>__game.set({panel:{id:'map'}})"); look('карта поля')
        for i in range(pg.evaluate("()=>__game.G.W.folk.all.length")): pg.evaluate("i=>__game.set({panel:{id:'talk',f:__game.G.W.folk.all[i]}})",i); look(f'разговор {i}')
        pg.evaluate("()=>__game.set({panel:null})")
        pg.evaluate("async()=>{const g=__game;g.G.fast=true;g.G.road={uid:'demo',demo:1,name:'Пробный участок'};await g.travel('village')}")
        for pn in ('hall','army'): pg.evaluate("id=>__game.set({panel:{id}})",pn); look(pn)
        c.close()
    print('окон с бедой:',bad)
