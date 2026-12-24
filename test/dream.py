# Гибель: сон с Царём и пробуждение в своей кровати; осколки в окне героя; листовки на телефоне
from playwright.sync_api import sync_playwright
JS='''async()=>{ const {G,S,set,dbg}=__game, E=await import('/src/game/engine.js'), sl=n=>new Promise(r=>setTimeout(r,n||60)), h=G.hero, out=[]; h.intro=9; h.shards=['forest','baron']; G.fast=true
 const m=G.mobs?.[0]; set({dead:{by:'тест',lost:0}}); await sl(100); E.revive(); for(let i=0;i<200&&(S.loc!=='in_home'||S.fade);i++) await sl(30); let said=[]; for(let i=0;i<300;i++){ if(S.cine?.say&&!said.includes(S.cine.say))said.push(S.cine.say); if(!S.cine&&said.length)break; await sl(20) }
 out.push('где: '+S.loc); out.push('сон: '+said.map(x=>x.slice(0,40)).join(' | '))
 set({hero:{...G.hero}}); set({panel:{id:'hero'}}); await sl(150); out.push('окно героя: '+document.querySelector('.shards')?.innerText.replace(/\\n/g,' ').slice(0,120)); set({panel:null}); return out }'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':390,'height':760},device_scale_factor=2,is_mobile=True,has_touch=True); err=[]; pg.on('pageerror',lambda e:err.append(e.stack[:400]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(600)
    for l in pg.evaluate(JS): print(l)
    pg.evaluate("()=>{__game.set({hero:{...__game.G.hero}}); __game.set({panel:{id:'hero'}})}"); pg.wait_for_timeout(300); pg.evaluate("()=>document.querySelector('.shards')?.scrollIntoView()"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/shards.jpg',type='jpeg',quality=80)
    pg.evaluate("async()=>{const {set,travel}=__game; set({panel:null}); await travel('in_guild'); set({panel:{id:'guild'}})}"); pg.wait_for_timeout(800); pg.screenshot(path='/tmp/guild.jpg',type='jpeg',quality=80)
    print('ошибок', len(err), err[:2])
