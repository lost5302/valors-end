# Мини-игры краёв: стрельбище (лес), подковы (Поле), змея (Сад), пушка (порт). Снимки /tmp/a2_*.jpg
from playwright.sync_api import sync_playwright
import json, sys
phone = 'phone' in sys.argv
with sync_playwright() as p:
    B=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    q=B.new_page(**({'viewport':{'width':390,'height':760},'device_scale_factor':2,'is_mobile':True,'has_touch':True} if phone else {'viewport':{'width':1100,'height':700}})); err=[]; q.on('pageerror',lambda e:err.append((e.stack or str(e))[:300]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000)
    q.evaluate("()=>{const h=__game.G.hero;h.lvl=16;h.intro=9;h.field=1;h.garden={at:1,end:'spare'};h.sea={port:1,launched:1,v1:1,sunk:1,isles:{}};h.gold=500}")
    A=lambda:q.evaluate("()=>__game.S.act")
    def wait_end():
        for i in range(120):
            if not A(): return True
            q.wait_for_timeout(100)
        return False
    res={}
    for loc,k in [('forest','archery'),('field','shoes'),('garden','charm'),('port','cannon')]:
        q.evaluate(f"async()=>{{await __game.travel('{loc}'); __game.set({{cine:null,toasts:[]}})}}"); q.wait_for_timeout(1500)
        mg=q.evaluate("()=>{const m=__game.G.W.mg; return m&&{kind:m.kind,x:m.x,z:m.z}}")
        if not mg: res[loc]='нет станции'; continue
        q.evaluate(f"()=>{{for(const m of __game.G.mobs)m.calm=1e9; __game.G.pos.set({mg['x']},0,{mg['z']}); __game.set({{panel:null,cine:null}})}}"); q.wait_for_timeout(1800)
        opened=q.evaluate("()=>__game.S.panel?.id")
        if opened!='mg_'+k: q.evaluate(f"()=>__game.set({{panel:{{id:'mg_{k}'}}}})"); q.wait_for_timeout(300)
        (q.locator('.panel .cta').first.tap() if phone else q.locator('.panel .cta').first.click()); q.wait_for_selector('.act',timeout=5000); q.wait_for_timeout(1200); hw=q.locator('.act-how').count(); q.screenshot(path=f'/tmp/a2_{k}_how{"_p" if phone else ""}.jpg',type='jpeg',quality=75); q.keyboard.press('Space'); q.wait_for_timeout(300)
        for i in range(70):
            a=A()
            if not a or a.get('fin'): break
            if k=='charm':
                t=a.get('tube'); q.keyboard.down('Space') if t and t['y']<t['z'] else q.keyboard.up('Space'); q.wait_for_timeout(90)
            elif k=='shoes':
                q.keyboard.down('Space'); q.wait_for_timeout(880); q.keyboard.up('Space'); q.wait_for_timeout(1500)
            else:
                q.wait_for_timeout(500); q.keyboard.press('Space'); q.wait_for_timeout(1100)
            if i==2: q.screenshot(path=f'/tmp/a2_{k}{"_p" if phone else ""}.jpg',type='jpeg',quality=80)
        q.keyboard.up('Space')
        a=A() or {}; ok=wait_end(); res[loc]={'how':hw,'kind':mg['kind'],'opened_by_walk':opened,'stars':a.get('stars'),'ended':ok,'buff':q.evaluate("()=>__game.G.hero.buff?.name")}
    print(json.dumps(res,ensure_ascii=False)); print('errors',len(err),err[:3]); B.close()
