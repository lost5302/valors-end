# Пролог: «Вычеркнутый день» в Старом Боре — расспросы в городе и в таверне, поворот у старика, имя Велемира после знамён
from playwright.sync_api import sync_playwright
JS='''async()=>{ const {G,S,set,travel}=__game, TL=await import('/src/game/tales.js'), sl=n=>new Promise(r=>setTimeout(r,n||60)), h=G.hero, out=[]; h.intro=9; __game.set({hero:{...h}}); await sl(50)
 const talk=async id=>{ set({hero:{...G.hero}}); await sl(30); const f=G.W.folk.all.find(q=>q.p.id===id); if(!f){out.push('нет '+id+' в '+S.loc+': '+G.W.folk?.all?.map(q=>q.p.id).join());return ['','']} set({panel:{id:'talk',f}}); await sl(80); const t=[...document.querySelectorAll('.talk .lines p')].map(p=>p.innerText).join(' | '), ti=document.querySelector('.panel h2,.panel .title')?.innerText; return [t,ti] }
 if(S.loc!=='town') await travel('town'); await sl(300)
 let [t]=await talk('starik'); out.push('старик: '+t.slice(0,70)); document.querySelector('.errand .cta')?.click(); await sl(); out.push('взято: '+TL.state(h,'day')+', цель: '+TL.goal(h,TL.byId.day).text); set({panel:null})
 await travel('in_tavern'); await sl(300); [t]=await talk('borin'); out.push('Борин: '+t.slice(0,60)); set({panel:null})
 await travel('town'); await sl(300); [t]=await talk('g1'); out.push('Вит: '+t.slice(0,60)); set({panel:null}); await travel('in_bakery'); await sl(300); [t]=await talk('ponchik'); out.push('Пончик: '+t.slice(0,60)); set({panel:null}); await travel('town'); await sl(300)
 let ti; [t,ti]=await talk('starik'); out.push('поворот: '+t.slice(0,60)); const g=h.gold; document.querySelector('.errand .cta')?.click(); await sl(); out.push('итог: '+TL.state(h,'day')+' +'+(h.gold-g)+' золота'); set({panel:null})
 h.tales.banner={done:1,c:'talk'}; [t,ti]=await talk('starik'); out.push('после знамён: '+ti+' | '+t.slice(0,50)); set({panel:null}); [t,ti]=await talk('starik'); out.push('второй раз: '+ti+' | '+t.slice(0,40)); set({panel:null}); return out }'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1100,'height':640}); err=[]; pg.on('pageerror',lambda e:err.append(e.stack[:400]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(600)
    for l in pg.evaluate(JS): print(l)
    print('ошибок', len(err), err[:2])
