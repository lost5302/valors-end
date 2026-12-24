# Все «Осмотреть» во всех местах: кнопка появляется, окно открывается, ошибок нет. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
import json, sys
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':900,'height':650}); err=[]; q.on('pageerror',lambda e:err.append(e.stack[:500]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000)
    r=q.evaluate("""async()=>{const g=__game,h=g.G.hero;g.dbg.stop();h.lvl=16;h.gold=5000;h.intro=9;h.field=1;h.garden={at:1,end:'spare'};h.sea={port:1,launched:1,v1:1,sunk:1,isles:{}};h.seen=['port'];
      const X=await import('/src/game/expedition.js'),D=await import('/src/sea/isledata.js'),W=ms=>new Promise(r=>setTimeout(r,ms));
      const todo=['town','forest','field','garden','port',...Object.keys(D.ISLES).map(k=>'isle_'+k)],seen=new Set(),bad=[],ok=[];
      while(todo.length){const L=todo.shift(); if(seen.has(L))continue; seen.add(L);
        try{await g.travel(L)}catch(e){bad.push(L+' travel '+e);continue}
        for(let i=0;i<4;i++)g.dbg.tick(.05);
        for(const t of (g.G.W.triggers||[])){const to=t.to; if(typeof to==='string'&&!seen.has(to)&&(to.startsWith('in_')||to.startsWith('vil_')))todo.push(to)} for(const k of Object.keys(g.G.W.doors||{})) if(!seen.has(k)&&k.startsWith('in_'))todo.push(k)
        for(const l of (g.G.W.looks||[])){ g.set({panel:null}); g.G.pos.set(l.x,0,l.z); for(const m of g.G.mobs)m.calm=1e9; for(let i=0;i<12;i++)g.dbg.tick(.05); const seenBtn=g.S.look?.id===l.id;
          let e=null; try{ const pr=X.inspect(l); await Promise.race([pr,W(2500)]) }catch(x){e=String(x).slice(0,140)}
          const pn=g.S.panel; const good=!e&&(pn||g.S.battle||g.S.cine||g.S.roll); (good&&seenBtn?ok:bad).push(L+':'+l.id+(seenBtn?'':' [нет кнопки]')+(e?' '+e:'')+(pn?'':' [нет окна]')); g.set({panel:null,roll:null,cine:null}); await W(30)}
      }
      return {bad,ok:ok.length,locs:[...seen]}}""")
    print(json.dumps(r,ensure_ascii=False,indent=0)[:6000]); print('err',err[:5]); br.close()
