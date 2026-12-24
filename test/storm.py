# Гроза: вспышка гаснет, свет после десятка молний такой же, как до них. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':420,'height':760}); err=[]; q.on('pageerror',lambda e:err.append(e.stack[:600]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000)
    q.evaluate("""async()=>{const g=__game;g.dbg.stop();const h=g.G.hero;h.lvl=16;h.intro=9;h.field=1;h.garden={at:1,end:'spare'};h.sea={port:1};h.seen=['port'];(await import('/src/game/sky.js')).pin(0);window.FUN=await import('/src/game/fun.js');g.G.fast=true;
      window.lum=()=>{g.dbg.draw();g.dbg.draw();const c=document.querySelector('canvas'),o=document.createElement('canvas');o.width=60;o.height=100;const x=o.getContext('2d');x.drawImage(c,0,0,60,100);const d=x.getImageData(0,0,60,100).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]+d[i+1]+d[i+2];return n/d.length*4/3};
      window.run=async t=>{for(let i=0;i<t/.05;i++){g.dbg.tick(.05);if(i%20==0)await new Promise(r=>setTimeout(r,0))}}}""")
    for loc in ['town','forest','field','port']:
        r=q.evaluate("""async loc=>{if(__game.S.loc!==loc)await __game.travel(loc);FUN.setWx('storm',true);await run(30);await new Promise(r=>setTimeout(r,600));const a=lum();let peak=0;for(let i=0;i<10;i++){FUN.strike();for(let k=0;k<8;k++){__game.dbg.tick(.016);if(k===1)peak=Math.max(peak,lum())}}await new Promise(r=>setTimeout(r,600));const b=lum();return [a,peak,b].map(v=>+v.toFixed(1))}""",loc)
        print(loc,'до, вспышка, после',r); assert r[1]>r[0]+2 and abs(r[2]-r[0])<2.5,r
    assert not err,err; print('Гроза: ок')
