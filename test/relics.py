# Реликвии: каждую можно взять в руки, у каждой свой удар и свои частицы в руке; выпадают только на второй земле. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':1000,'height':640}); errs=[]; q.on('pageerror',lambda e:errs.append(e.stack[:400]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate'); q.wait_for_timeout(800)
    r=q.evaluate("""async()=>{const R=await import('/src/game/rules.js'),L=await import('/src/game/relics.js'),o={};
      o.drop1=Array.from({length:2000},()=>L.relicDrop('charred',1)).filter(Boolean).length; o.drop2=Array.from({length:2000},()=>L.relicDrop('charred',2)).filter(Boolean).length; o.any=Array.from({length:20000},()=>L.relicDrop('wolf',2)).filter(Boolean).length
      const h=__game.G.hero;o.items=[];for(const id of Object.keys(L.RELICS)){const it=R.makeUnique(id,8,h.cls);o.items.push([it.name,it.die.join('d'),it.proc[0],R.itemLines?R.itemLines(it).join('; '):''])}
      return o}""")
    print(r['drop1'],r['drop2'],r['any']); [print(*i) for i in r['items']]
    assert r['drop1']==0 and r['drop2']>200 and 30<r['any']<300
    # каждую реликвию в руку, ждём частицы, бьём манекен-врага
    import json
    for id in ['u_frost','u_storm','u_emberbow','u_bloodhammer']:
        q.evaluate("""async(id)=>{const R=await import('/src/game/rules.js'),h=__game.G.hero;h.cls=id==='u_storm'?'mage':id==='u_emberbow'?'ranger':'warrior';h.eq.weapon=R.makeUnique(id,8,h.cls);(await import('/src/game/engine.js')).commit()}""",id); q.wait_for_timeout(2500)
        q.screenshot(path=f'/tmp/cs/r_{id}.png')
    print('ошибок',len(errs),errs[:2]); assert not errs
