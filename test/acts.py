# Мини-игры в мире (game/acts.js): горн, котёл, печь, дротики, Мурка, фонтан. Снимки /tmp/act_*.jpg
from playwright.sync_api import sync_playwright
import sys, json
phone = 'phone' in sys.argv
P = sync_playwright().start(); B = P.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
q = B.new_page(**({'viewport': {'width': 390, 'height': 760}, 'device_scale_factor': 2, 'is_mobile': True, 'has_touch': True} if phone else {'viewport': {'width': 1100, 'height': 700}})); err = []; q.on('pageerror', lambda e: err.append((e.stack or str(e))[:300]))
q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name', timeout=60000); q.fill('#hero-name', 'Павло'); q.click('.go .skip'); q.wait_for_selector('.plate', timeout=60000); q.wait_for_timeout(500)
q.evaluate("()=>{const h=__game.G.hero; h.intro=9; h.gold=5000; __game.set({toasts:[]})}")
def go(loc, pid, btn):
    q.evaluate(f"async()=>{{ const g=__game; if(g.S.loc!=='{loc}') await g.travel('{loc}'); g.set({{panel:{{id:'{pid}'}}, toasts:[]}}) }}"); q.wait_for_timeout(500)
    if btn: q.click(btn)
    q.wait_for_selector('.act', timeout=5000); q.wait_for_timeout(1000)
    if q.locator('.act-how').count(): q.keyboard.press('Escape' if False else 'Space'); q.wait_for_timeout(200)
def shot(n): q.screenshot(path=f'/tmp/act_{n}{"_p" if phone else ""}.jpg', type='jpeg', quality=80)
def A(): return q.evaluate("()=>__game.S.act")
def wait_end():
    for i in range(80):
        if not A(): return True
        q.wait_for_timeout(100)
    return False
res = {}
go('in_smith', 'forge', '.panel .cta')
for i in range(5):
    for k in range(60):
        a = A(); m = a and a.get('meter')
        if m and abs(m['x'] - m['c']) < m['w'] * .2: break
        q.wait_for_timeout(16)
    q.keyboard.press('Space'); q.wait_for_timeout(250)
    if i == 2: shot('forge')
    q.wait_for_timeout(300)
q.wait_for_timeout(1300); shot('forge_end'); wait_end(); res['горн'] = q.evaluate("()=>__game.G.hero.buff?.name||'-'")
go('in_alchemy', 'brew', '.mg-row .cta')
for i in range(150):
    a = A(); t = a and a.get('tube')
    if not t: break
    q.keyboard.down('Space') if t['y'] < t['z'] else q.keyboard.up('Space')
    q.wait_for_timeout(80)
    if i == 40: shot('brew')
q.keyboard.up('Space'); wait_end(); res['котёл'] = q.evaluate("()=>JSON.stringify(__game.G.hero.pots)")
go('in_bakery', 'bake', '.mg-row .cta')
for i in range(3):
    for k in range(200):
        a = A()
        if a and a.get('crust', 0) > .64: break
        q.wait_for_timeout(30)
    if i == 1: shot('bake')
    q.keyboard.press('Space'); q.wait_for_timeout(1000)
wait_end(); res['печь'] = q.evaluate("()=>__game.G.hero.buff?.name")
g0 = q.evaluate("()=>__game.G.hero.gold")
go('in_tavern', 'darts', '.mg-row .cta')
for i in range(3):
    q.wait_for_timeout(500)
    if i == 1: shot('darts')
    q.keyboard.press('Space'); q.wait_for_timeout(900)
q.wait_for_timeout(800); shot('darts_end'); wait_end(); res['дротики'] = q.evaluate(f"()=>__game.G.hero.gold-{g0}")
q.evaluate("async()=>{await __game.travel('town'); __game.G.pos.set(2,0,34)}"); q.wait_for_timeout(600)
go('town', 'cat', None)
box = q.locator('.act').bounding_box()
for i in range(40):
    a = A()
    if not a: break
    if a.get('warn'): q.wait_for_timeout(200); continue
    y = box['height'] * .6; q.mouse.move(60, y); q.mouse.down(); q.mouse.move(box['width'] - 60, y, steps=6); q.mouse.up(); q.wait_for_timeout(120)
    if i == 1: shot('cat')
wait_end(); res['кот'] = q.evaluate("()=>__game.G.hero.buff?.name")
go('town', 'wish', '.panel .cta'); shot('wish')
q.keyboard.press('Space'); q.wait_for_timeout(700); q.keyboard.press('Space'); q.wait_for_timeout(700); shot('wish_fly'); res['фонтан'] = wait_end()
print(json.dumps(res, ensure_ascii=False)); print('errors', len(err), err[:3]); B.close(); P.stop()
