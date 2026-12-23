# Мелочи мира: взлом замка, выпивка и хмель, белка-воровка, курица, падающая звезда, вороны и следы
from playwright.sync_api import sync_playwright
import sys
shots = 'shots' in sys.argv
P = sync_playwright().start(); B = P.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
q = B.new_page(viewport={'width': 1100, 'height': 680}); err = []; q.on('pageerror', lambda e: err.append(e.stack[:400] if e.stack else str(e)))
q.goto('http://localhost:5173/?lock'); q.wait_for_selector('#hero-name', timeout=60000); q.fill('#hero-name', 'Павло'); q.click('.go .cta'); q.wait_for_selector('.plate', timeout=60000); q.wait_for_timeout(500)
r = q.evaluate("""async () => { const g = __game, G = g.G, S = g.S, sl = n => new Promise(r => setTimeout(r, n || 60)), out = {}, FUN = await import('/src/game/fun.js'); G.hero.intro = 9; G.hero.gold = 500
 // 1) взлом: сундук в лесу
 G.fast = true; await g.travel('forest'); G.fast = false; for (const m of G.mobs) m.calm = 1e9; const c = G.W.chests.find(c => !c.open); G.pos.set(c.x, 0, c.z); for (let i = 0; i < 10 && S.panel?.id !== 'lock'; i++) { g.dbg.tick(.03); await sl(30) }
 out.замок = S.panel?.id; const L = window.__lock; if (L) { L.a = L.sweet + 40; L.hold = true; const t0 = performance.now(); for (let i = 0; i < 60 && !L.broke; i++) await sl(50); out.сломано_при_промахе = L.broke + ' за ' + ((performance.now() - t0) / 1000).toFixed(1) + 'с, поворот ' + L.r.toFixed(0); L.hold = false; await sl(200); L.a = L.sweet; L.hold = true; for (let i = 0; i < 40 && !L.won; i++) await sl(60); out.открыт = !!L.won; await sl(700); out.добыча = S.loot?.title }
 g.set({ loot: null })
 // 2) медовуха и горькая
 const h = G.hero; FUN.drink(h, 'ale'); FUN.drink(h, 'mead'); out.хмель = FUN.level(h) + ' ' + FUN.LEVEL[FUN.level(h)]; const d0 = (await import('/src/game/rules.js')).derive(h).s; out.сила_ловкость = d0.str + '/' + d0.dex
 const before = [G.pos.x, G.pos.z]; G.pad.z = -1; for (let i = 0; i < 40; i++) { g.dbg.tick(.03); await sl(5) } G.pad.z = 0; out.шаг_вбок = +(G.pos.x - before[0]).toFixed(2)
 // 3) белка
 out.белка = FUN.debug('squirrel'); const ev = FUN.current(); const sq = ev?.q.g.position; out.белка_унесла = ev?.took
 for (let i = 0; i < 600 && FUN.current(); i++) { const dx = sq.x - G.pos.x, dz = sq.z - G.pos.z, dd = Math.hypot(dx, dz); G.pad.x = dx / dd; G.pad.z = dz / dd; g.dbg.tick(.03); await sl(4) } G.pad.x = G.pad.z = 0; out.белка_поймана = !FUN.current() ? 'да' : 'нет'
 // 4) звезда
 (await import('/src/game/sky.js')).pin(1); out.звезда = FUN.debug('star')
 return out }""")
print(r)
if shots:
    q.evaluate("""async () => { const g = __game, FUN = await import('/src/game/fun.js'); for (let i = 0; i < 50; i++) { g.dbg.tick(.05) } g.dbg.draw?.() }"""); q.wait_for_timeout(600); q.screenshot(path='/tmp/fun_drunk.jpg', type='jpeg', quality=80)
print('ошибок', len(err), err[:3])
