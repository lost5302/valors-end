# Дорога в Сад пешком: от начала Поля до тоннеля, внутрь, обратно к закрытому выходу, а после концовки снова на Поле. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
P = sync_playwright().start(); B = P.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
q = B.new_page(viewport={'width': 390, 'height': 844}); err = []; q.on('pageerror', lambda e: err.append(str(e))); q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name', timeout=60000); q.fill('#hero-name', 'Павло'); q.click('.go .skip'); q.wait_for_selector('.plate', timeout=60000)
WALK = """async () => { const g = __game, G = g.G, S = .4, W = G.W, k = (x, z) => x + ',' + z, a = [Math.round(G.pos.x / S), Math.round(G.pos.z / S)], t = W.triggers.find(t => t.garden), from = new Map([[k(...a), null]]); let Q = [a], end = null
  while (Q.length && !end) { const N = []; for (const c of Q) { if (Math.hypot(c[0] * S - t.x, c[1] * S - t.z) < t.r - .3) { end = c; break } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + i, c[1] + j]; if (!from.has(k(...n)) && !W.blocked(n[0] * S, n[1] * S, .5)) { from.set(k(...n), c); N.push(n) } } } Q = N }
  if (!end) return 'нет дороги'; const path = []; for (let c = end; c; c = from.get(k(...c))) path.unshift(c); let t2 = 0
  for (const c of path) { let n = 0; while (Math.hypot(c[0] * S - G.pos.x, c[1] * S - G.pos.z) > .3 && n++ < 80) { for (const m of G.mobs) m.calm = 9; const dx = c[0] * S - G.pos.x, dz = c[1] * S - G.pos.z, l = Math.hypot(dx, dz); G.pad.x = dx / l; G.pad.z = dz / l; g.dbg.tick(.03); t2 += .03; if (g.S.roll || g.S.loot) { await new Promise(r => setTimeout(r, 30)); g.set({ loot: null }) } if (g.S.panel || g.S.fade) break } if (g.S.panel || g.S.fade) break } G.pad.x = G.pad.z = 0
  return { шагов: path.length, секунд: Math.round(t2), панель: g.S.panel?.id, загрузка: !!g.S.fade, где: [G.pos.x.toFixed(1), G.pos.z.toFixed(1)] } }"""
q.evaluate("async () => { const g = __game, G = g.G; g.dbg.stop(); G.hero.field = 1; G.fast = true; await g.travel('field') }")
r1 = q.evaluate(WALK); print('по Полю', r1); assert r1['панель'] == 'gardenin'
q.evaluate("() => __game.dbg.draw()"); q.screenshot(path='/tmp/gate.png'); q.click('text=Войти и не оглядываться')
q.evaluate("() => { window.__tk = setInterval(() => __game.dbg.tick(.03), 30) }")
q.wait_for_function("() => __game.S.loc === 'in_wake' && !__game.S.fade && !__game.S.cine", timeout=120000); q.evaluate("() => __game.dbg.draw()"); q.screenshot(path='/tmp/wake.png')
q.evaluate("() => { const t = __game.G.W.triggers.find(t => t.to === 'garden'); __game.G.pos.x = t.x; __game.G.pos.z = t.z - .2; __game.G.pad.z = 1; for (let i = 0; i < 20; i++) __game.dbg.tick(.03); __game.G.pad.z = 0 }")
q.wait_for_function("() => __game.S.loc === 'garden' && !__game.S.fade && !__game.S.cine && __game.G.hero.seen?.includes('wakeout')", timeout=120000); print('проснулся в доме и вышел в Сад', q.evaluate("() => [__game.G.pos.x.toFixed(1), __game.G.pos.z.toFixed(1)]")); q.evaluate("() => clearInterval(window.__tk)")
r2 = q.evaluate(WALK); print('к запертому выходу', r2, q.evaluate("() => __game.S.panel?.title")); assert q.evaluate("() => __game.S.loc") == 'garden' and r2['панель'] == 'look'
q.evaluate("async () => { const g = __game; g.set({ panel: null }); g.G.hero.garden.end = 'spare'; await g.travel('garden') }")
r3 = q.evaluate(WALK); q.wait_for_function("() => __game.S.loc === 'field' && !__game.S.fade", timeout=60000); p = q.evaluate("() => [__game.S.loc, __game.G.pos.x, __game.G.pos.z, __game.G.W.blocked(__game.G.pos.x, __game.G.pos.z)]"); print('после концовки', r3, p); assert not p[3] and not err; print('Дорога в Сад в порядке')
