# Поле по Библии: «Сто сорок имён» Ратмира (расспросы на Поле, жетоны, выбор в Старом Бору), страница у Игната, выбор у Азарга
from playwright.sync_api import sync_playwright
JS='''async()=>{ const {G,S,set,travel}=__game, TL=await import('/src/game/tales.js'), X=await import('/src/game/expedition.js'), sl=n=>new Promise(r=>setTimeout(r,n||60)), h=G.hero, out=[]; h.intro=9; h.lvl=7; (h.tales||={}).day={done:1}
 const talk=async id=>{ set({hero:{...G.hero}}); await sl(30); const f=G.W.folk.all.find(q=>q.p.id===id); if(!f)return ['нет '+id,'']; set({panel:{id:'talk',f}}); await sl(80); return [[...document.querySelectorAll('.talk .lines p')].map(p=>p.innerText).join(' | '), document.querySelector('.panel h2')?.innerText] }
 if(S.loc!=='town') await travel('town'); await sl(200)
 let [t]=await talk('ratmir'); out.push('Ратмир: '+t.slice(0,60)); document.querySelector('.errand .cta')?.click(); await sl(); out.push('взято: '+TL.state(h,'hundred')); set({panel:null})
 G.fast=true; await travel('field'); for(let i=0;i<400&&S.cine;i++){ __game.dbg.tick(.1); await sl(30) } await sl(100); const g=G.W.goals(h); out.push('метки на Поле: '+g.length); [t]=await talk('otton'); out.push('Оттон: '+t.slice(0,50)+' / '+document.querySelector('.panel')?.innerText.slice(0,80)); set({panel:null})
 out.push('same hero '+(G.hero===h)+' wantsG '+TL.wants(G.hero,'hundred','find:token')+' wild '+G.W.wild+' triggers near: '+G.W.triggers.filter(t=>Math.hypot(t.x-12,t.z+24)<4).length); out.push('жетонов на Поле: '+G.W.finds.filter(f=>f.ev==='find:token').length+', меток: '+G.W.goals(h).length)
 for(const m of G.mobs)m.calm=999; for(const f of G.W.finds.filter(f=>f.ev==='find:token')){ for(let i=0;i<20;i++){ G.pos.set(f.x,0,f.z); __game.dbg.tick(.05); await sl(15) } out.push('у жетона '+[f.x.toFixed(1),f.z.toFixed(1)]+' герой '+[G.pos.x.toFixed(1),G.pos.z.toFixed(1)]+' blocked '+G.W.blocked(f.x,f.z,.3)+' free? '+JSON.stringify({b:!!S.battle,l:!!S.loot,r:!!S.roll,sw:!!S.swim,d:!!S.dead,f:!!S.fish})); await sl(20) }
 out.push('отладка: wants='+TL.wants(h,'hundred','find:token')+' бой='+!!S.battle+' панель='+S.panel?.id+' cine='+!!S.cine+' fade='+S.fade+' screen='+S.screen); out.push('запись: '+JSON.stringify(h.tales.hundred)); out.push('после жетонов: '+TL.goal(h,TL.byId.hundred).text); [t]=await talk('ignat'); out.push('Игнат: '+t.slice(0,50)); set({panel:null})
 out.push('старик на Поле: '+TL.at('field').starik?.id+', знак: '+(G.W.givers(h).length)); 
 await travel('town'); await sl(300); [t]=await talk('ratmir'); out.push('поворот: '+t.slice(0,50)); const b=[...document.querySelectorAll('.picks .cta')]; out.push('вариантов: '+b.length); b[0]?.click(); await sl(); out.push('итог: '+TL.state(h,'hundred')+' '+TL.chose(h,'hundred')+' | '+document.querySelector('.prize')?.innerText.replace(/\\n/g,' ')); set({panel:null})
 const p=X.choose('Азарг','тест',[['listen','Выслушать'],['fight','Драться']]); await sl(80); out.push('кнопки выбора: '+[...document.querySelectorAll('.picks .cta')].map(x=>x.innerText).join('/')); document.querySelector('.picks .cta').click(); out.push('выбрано: '+await p)
 out.push('осколок: '+X.giveShard('dragon')+' '+h.shards); return out }'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1100,'height':640}); err=[]; pg.on('pageerror',lambda e:err.append(e.stack[:400]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(600)
    for l in pg.evaluate(JS): print(l)
    print('ошибок', len(err), err[:2])
