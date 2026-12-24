# Взлом в мире (game/lock.js): лес, Поле, Сад, порт, подземелье. Снимки /tmp/lock_*.jpg. python3 test/lock.py [phone]
from playwright.sync_api import sync_playwright
import sys
phone = 'phone' in sys.argv; sfx = '_p' if phone else ''
P = sync_playwright().start(); B = P.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
q = B.new_page(**({'viewport': {'width': 390, 'height': 760}, 'is_mobile': True, 'has_touch': True} if phone else {'viewport': {'width': 1100, 'height': 680}})); err = []; q.on('pageerror', lambda e: err.append((e.stack or str(e))[:400])); q.on('console', lambda m: m.type == 'error' and err.append(m.text[:300]))
q.goto('http://localhost:5173/?lock&shot'); q.wait_for_selector('#hero-name', timeout=60000); q.fill('#hero-name', 'Павло'); q.click('.go .skip'); q.wait_for_selector('.plate', timeout=60000); q.wait_for_timeout(500)
q.evaluate("()=>{const g=__game,h=g.G.hero;h.intro=9;h.lvl=12;h.hp=300;h.field=1;h.garden={at:1,end:'spare'};h.sea={port:1};h.seen=['port'];g.dbg.stop();window.nap=n=>new Promise(r=>setTimeout(r,n||0));window.sim=async(t,d=.03)=>{for(let i=0;i<t/d;i++){g.dbg.tick(d);if(i%6==0)await nap()}};document.head.insertAdjacentHTML('beforeend','<style>.toasts,.coach{display:none!important}</style>')}")
def snap(n): q.evaluate("()=>{__game.dbg.draw();__game.dbg.draw()}"); q.wait_for_timeout(120); q.screenshot(path=f'/tmp/lock_{n}{sfx}.jpg', type='jpeg', quality=85)
def open_at(loc, i=0):
    if loc != 'dungeon': q.evaluate(f"async()=>{{const g=__game;g.G.fast=true;await g.travel('{loc}');g.G.fast=false}}")
    q.evaluate("async i=>{const g=__game,G=g.G;for(const m of G.mobs)m.calm=1e9;const L=G.W.chests.filter(c=>!c.open&&!c.mimic),c=L[i%L.length];window.C=c;window.gold=G.hero.gold;let p=null;for(let r=.7;r<1.25&&!p;r+=.1)for(let a=0;a<6.3;a+=.3){const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;if(!G.W.blocked(x,z,.38)){p=[x,z];break}}window.P0=p;G.pos.set(p[0],0,p[1]);await sim(.2)}", i)
    assert q.evaluate("()=>__game.S.act?.kind") == 'lock', loc; q.evaluate("()=>sim(2.2)")
st = lambda: q.evaluate("()=>{const L=__lock;return{a:+L.a.toFixed(1),r:+L.r.toFixed(1),s:+L.s.toFixed(2),picks:L.picks,st:L.st}}")
def hold(t, off=0): q.evaluate("async([t,o])=>{const A=await import('/src/game/acts.js'),L=__lock;L.a=Math.abs(L.sweet+o)<=90?L.sweet+o:L.sweet-o;A.input(true);await sim(t);window.LR=L.r;}", [t, off])
def rel(): q.evaluate("async()=>{const A=await import('/src/game/acts.js');A.input(false);await sim(.15)}")
def end(): q.evaluate("async()=>{for(let i=0;i<60&&__game.S.act;i++)await sim(.1)}"); return q.evaluate("()=>[__game.S.loot?.title,!!C.open,__game.G.hero.gold-gold,Math.hypot(__game.G.pos.x-P0[0],__game.G.pos.z-P0[1])<.05,__game.S.act]")
clear = lambda: q.evaluate("async()=>{__game.set({loot:null});await sim(.5)}")
# лес: промах гнёт и ломает отмычку, потом точно
open_at('forest'); snap('0'); hold(.35, 40); snap('1_bend'); print('мимо', st()); hold(.9, 40); print('сломана', st()); q.evaluate("()=>sim(.12)"); snap('2_snap'); rel(); q.evaluate("()=>sim(.8)"); hold(.45, 2); snap('3_turn'); print('почти', st()); hold(.4, 2); snap('4_win'); q.evaluate("()=>sim(.75)"); snap('5_open'); r = end(); print('лес', r); assert r[1] and r[3] and 'поддался' in r[0]; clear()
# управление: пальцем или мышью ведём, кнопкой держим
open_at('field', 2); a0 = st()['a']; W, H = q.viewport_size['width'], q.viewport_size['height']; dx = W * (.25 if a0 < 0 else -.25); q.mouse.move(W / 2, H * .45); q.mouse.down(); q.mouse.move(W / 2 + dx, H * .45, steps=5); q.mouse.up(); q.evaluate("()=>sim(.1)"); a1 = st()['a']; print('ведём', a0, a1); assert abs(a1 - a0) > 15
q.keyboard.down('d'); q.evaluate("()=>sim(.3)"); q.keyboard.up('d'); assert st()['a'] != a1; b = q.locator('.act-btn').bounding_box(); q.evaluate("()=>{__lock.a=__lock.sweet}"); q.mouse.move(b['x'] + 40, b['y'] + 20); q.mouse.down(); q.evaluate("()=>sim(.3)"); assert st()['r'] > 20, st(); snap('field'); q.mouse.up(); q.evaluate("()=>sim(.6)"); assert st()['r'] == 0
hold(.8); r = end(); print('Поле', r); assert 'чисто' in r[0]; clear()
# все отмычки сломаны; отойти; сбить замок
open_at('garden', 1); snap('garden')
for i in range(3): hold(1.3, 45); rel(); q.evaluate("()=>sim(.8)") if i < 2 else 0
snap('fail'); q.evaluate("()=>sim(1.15)"); snap('fail2'); r = end(); print('сломали', r); assert 'сломаны' in r[0]; clear()
open_at('port', 1); snap('port'); q.click('.act-x'); print('ушёл', end()); assert not q.evaluate("()=>C.open"); q.evaluate("()=>sim(1)"); assert not q.evaluate("()=>__game.S.act"), 'замок сразу открылся снова'
q.evaluate("async()=>{const G=__game.G;G.pos.set(G.W.spawn[0],0,G.W.spawn[1]);await sim(.2);G.pos.set(P0[0],0,P0[1]);await sim(.2)}"); assert q.evaluate("()=>__game.S.act?.kind") == 'lock'; q.click('.act-alt'); q.evaluate("async()=>{for(let i=0;i<80&&!__game.S.loot;i++){await sim(.1);await nap(40)}}"); print('сбил', q.evaluate("()=>[__game.S.loot?.title,C.open]")); clear()
# подземелье: стены не заслоняют, враг рядом ждёт, пока идёт взлом
q.evaluate("async()=>{const g=__game;g.G.fast=true;g.G.run={theme:'crypt',land:1,lvl:12};await g.travel('dungeon');g.G.fast=false}")
for i in range(min(3, q.evaluate("()=>__game.G.W.chests.filter(c=>!c.mimic).length"))):
    open_at('dungeon'); snap(f'dun{i}')
    if i == 0: q.evaluate("async()=>{const g=__game,m=g.dbg.spawn('skeleton',3,C.x+.6,C.z+1.4);await sim(1.5);window.B=!!g.S.battle;g.dbg.scene().remove(m.g);g.G.mobs=g.G.mobs.filter(x=>x!==m)}"); assert not q.evaluate("()=>B"), 'напали во время взлома'
    hold(.8); print('подземелье', end()); clear()
print('ошибок', len(err), err[:3]); assert not err; B.close(); P.stop()
