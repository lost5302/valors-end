# Кувшинки тяжелее: лист под ногами уходит быстрее, прыжок туда, где листа нет, — падение в воду; выплыл — забрался на свой лист
from playwright.sync_api import sync_playwright
P = sync_playwright().start(); B = P.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
q = B.new_page(); err=[]; q.on('pageerror', lambda e: err.append(str(e))); q.goto('http://localhost:5173/'); q.wait_for_selector('#hero-name', timeout=60000); q.fill('#hero-name', 'Павло'); q.click('.go .skip'); q.wait_for_selector('.plate', timeout=60000)
r = q.evaluate("""async () => { const g = __game, G = g.G, out={}; g.dbg.stop(); G.hero.lvl = 12; G.hero.garden = { at: 1 }; G.fast = true; await g.travel('garden'); G.fast = false; for (const m of G.mobs) m.calm = 1e9
 const L=G.W.lilies, a=L[20], b=L[21]
 // 1) стоим на листе: сколько секунд до погружения
 g.SW.reset(); for(const l of L){l.st='up';l.up=1;l.on=0} G.pos.set(a.x,0,a.z); let t=0; while(!g.S.swim&&t<400){ g.dbg.tick(.05); t++ } out.стоять_сек=+(t*.05).toFixed(2)
 // 2) соседний лист ушёл под воду, прыгаем в него
 g.SW.reset(); for(const l of L){l.st='up';l.up=1;l.on=0} b.st='gone'; b.up=0; b.t=0; G.pos.set(a.x,0,a.z); let k=0; for(;k<200&&!g.S.swim;k++){ const dx=b.x-G.pos.x,dz=b.z-G.pos.z,d=Math.hypot(dx,dz); G.pad.x=dx/d; G.pad.z=dz/d; g.dbg.tick(.03) } G.pad.x=G.pad.z=0; const m=g.SW.dbgSwim(); out.упал_в_пустой_лист=!!m&&m.l===b
 // 3) прыжок с края в воду, где листа нет вовсе
 g.SW.reset(); for(const l of L){l.st='up';l.up=1;l.on=0} G.pos.set(a.x,0,a.z); const ux=(b.z-a.z), uz=-(b.x-a.x), n=Math.hypot(ux,uz); let fell=null; for(let i=0;i<200&&!g.S.swim;i++){ G.pad.x=ux/n; G.pad.z=uz/n; g.dbg.tick(.03) } G.pad.x=G.pad.z=0; const m2=g.SW.dbgSwim(); out.в_пустую_воду=m2?{свой_лист:m2.l===a, глубина:+m2.D.toFixed(1)}:'нет, '+[G.pos.x.toFixed(1),G.pos.z.toFixed(1)]
 // выплыть: попадаем в дугу
 if(m2){ for(let i=0;i<3000&&g.S.swim;i++){ const mm=g.SW.dbgSwim(); if(mm&&mm.st==='play'){ const df=((mm.a-mm.c+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; if(Math.abs(df)<mm.w*.2) g.SW.tap() } g.dbg.tick(.02) } out.выплыл_на_свой_лист=Math.hypot(G.pos.x-a.x,G.pos.z-a.z)<1.5 }
 return out }""")
print(r, err)
