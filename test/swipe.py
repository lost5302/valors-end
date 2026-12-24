# Свайп пальцем в разговорах на телефоне: лента реплик листается вверх и вниз, ничего не уходит за край
from playwright.sync_api import sync_playwright
P = sync_playwright().start(); B = P.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
ctx = B.new_context(viewport={'width': 390, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True); q = ctx.new_page()
q.goto('http://localhost:5173/'); q.wait_for_selector('#hero-name', timeout=60000); q.fill('#hero-name', 'Павло'); q.click('.go .skip'); q.wait_for_selector('.plate', timeout=60000); q.wait_for_timeout(500)
cdp = ctx.new_cdp_session(q)
def swipe(x,y0,y1):
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y0}]})
    for i in range(1,11): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y0+(y1-y0)*i/10}]}); q.wait_for_timeout(16)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); q.wait_for_timeout(400)
for loc, who in [('field','otton'), ('field','starik'), ('in_tavern','borin')]:
    q.evaluate(f"async()=>{{const g=__game; g.G.hero.intro=9; if(g.S.loc!=='{loc}'){{ g.G.fast=true; await g.travel('{loc}'); g.G.fast=false; const X=await import('/src/game/expedition.js'); for(let i=0;i<200&&g.S.cine;i++){{X.cineSkip?.(); g.dbg.tick(.1); await new Promise(r=>setTimeout(r,30))}} for(const m of g.G.mobs)m.calm=1e9 }} const f=g.G.W.folk.all.find(x=>x.p.id==='{who}'); g.set({{panel:{{id:'talk',f}}}})}}"); q.wait_for_timeout(400)
    for k in range(14):
        n = q.evaluate("()=>{const b=[...document.querySelectorAll('.panel .row button')].filter(b=>!/Бывай|Помочь|Забрать|Удочки|Зелье|золота/.test(b.innerText)); if(!b.length) return 0; b[Math.floor(Math.random()*b.length)].click(); return b.length}")
        q.wait_for_timeout(150)
        q.evaluate(f"()=>{{ if(__game.S.panel?.id!=='talk'){{ const f=__game.G.W.folk.all.find(x=>x.p.id==='{who}'); __game.set({{panel:{{id:'talk',f}}}}) }} }}"); q.wait_for_timeout(60)
    r = q.evaluate("""()=>{ const out=[]; document.querySelectorAll('.panel *').forEach(e=>{ if(e.scrollHeight>e.clientHeight+6 && e.clientHeight>30 && !e.closest('svg')) { const cs=getComputedStyle(e); const b=e.getBoundingClientRect(); out.push({c:(e.className||e.tagName)+'', h:e.clientHeight, sh:e.scrollHeight, oy:cs.overflowY, st:e.scrollTop, x:b.x+b.width/2, y:b.y+b.height/2, top:b.y, bot:b.bottom}) } }); return {out, vh: innerHeight, panel: document.querySelector('.panel').getBoundingClientRect().height} }""")
    res=[]
    for e in r['out']:
        if e['oy'] not in ('auto','scroll'): res.append(('ОБРЕЗАНО', e['c'], e['h'], e['sh'])); continue
        print('   под пальцем:', q.evaluate(f"()=>{{const a=document.elementFromPoint({e['x']},{e['y']-60}), b=document.elementFromPoint({e['x']},{e['y']}); return [(a?.className||a?.tagName)+'', (b?.className||b?.tagName)+'', {e['top']}, {e['bot']}, innerHeight]}}")); st0=e['st']; swipe(e['x'], e['y']-60, e['y']+80); st1=q.evaluate(f"()=>[...document.querySelectorAll('.panel *')].filter(x=>(x.className||x.tagName)+''==={repr(e['c'])})[0]?.scrollTop")
        swipe(e['x'], e['y']+60, e['y']-80); st2=q.evaluate(f"()=>[...document.querySelectorAll('.panel *')].filter(x=>(x.className||x.tagName)+''==={repr(e['c'])})[0]?.scrollTop")
        res.append((e['c'], e['h'], e['sh'], st0, st1, st2))
    print(loc, who, 'панель', round(r['panel']), res)
    q.evaluate("()=>__game.set({panel:null})")
q.evaluate("()=>{}")
q.evaluate("async()=>{const g=__game; await g.travel('in_tavern'); const f=g.G.W.folk.all.find(x=>x.p.id==='borin'); g.set({panel:{id:'talk',f}})}"); q.wait_for_timeout(300)
for k in range(8): q.evaluate("()=>{const b=[...document.querySelectorAll('.panel .row button')].filter(b=>!/Бывай|Помочь|Забрать|Удочки|Зелье|золота/.test(b.innerText)); b[Math.floor(Math.random()*b.length)]?.click()}"); q.wait_for_timeout(120)
q.screenshot(path='/tmp/talkphone.jpg', type='jpeg', quality=75)
