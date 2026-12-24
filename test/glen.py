# Плачущий утёс: грот за водопадом доступен пешком от озера, скала твёрдая, водопад есть. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':1100,'height':700}); q.on('pageerror',lambda e:print(e.stack[:400]))
    q.goto('http://localhost:5173/'); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate'); q.wait_for_timeout(1500)
    q.evaluate("()=>__game.travel('forest')"); q.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade",timeout=60000)
    r=q.evaluate("""()=>{const W=__game.G.W,c=W.chests.find(c=>c.id==='h');const S=.25,key=(x,z)=>Math.round(x/S)+','+Math.round(z/S),seen=new Set(),Q=[[-48,53]];seen.add(key(-48,53));let found=0,n=0
      while(Q.length&&n<200000){const [x,z]=Q.shift();n++;if(Math.hypot(x-c.x,z-c.z)<1.1){found=1;break}for(const [dx,dz] of [[S,0],[-S,0],[0,S],[0,-S]]){const X=x+dx,Z=z+dz,k=key(X,Z);if(seen.has(k)||X<-76||X>-40||Z<36||Z>70||W.blocked(X,Z,.38))continue;seen.add(k);Q.push([X,Z])}}
      // в скалу зайти нельзя
      const solid=[[-74,43],[-71,44.5],[-62.5,43]].map(p=>W.blocked(p[0],p[1],.38));return {сундук:[+c.x.toFixed(1),+c.z.toFixed(1)],дошёл:!!found,скала_твёрдая:solid,menhir:W.blocked(-42+3.3*Math.cos(.3),50+2.7*Math.sin(.3),.38)}}""")
    print(r); assert r['дошёл'] and all(r['скала_твёрдая']), r
