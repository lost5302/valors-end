# Белка-воровка: берёт немного, видна на экране и карте, монеты целы при бое и уходе. Нужен npx vite --port 5173
import sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else None
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':390,'height':844}); err=[]; q.on('pageerror',lambda e:err.append(e.stack[:500]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000)
    q.evaluate("async()=>{const g=__game;g.dbg.stop();Object.assign(g.G.hero,{lvl:16,intro:9,gold:5000,tales:{mill:{i:0,k:0,seen:[]}}});window.FUN=await import('/src/game/fun.js');g.G.fast=true;await g.travel('forest');g.G.fast=false;g.set({tip:null,toasts:[],news:null,hero:{...g.G.hero}});window.step=n=>{for(let i=0;i<n;i++){for(const m of g.G.mobs)m.calm=99;g.dbg.tick(.05)}}}")
    r=q.evaluate("()=>{const o=[[50,1],[500,5],[5000,16],[90000,16]].map(([gold,lvl])=>FUN.loot({gold,lvl}));step(30);__game.G.hero.gold=5000;FUN.debug('squirrel');step(30);return {берёт:o,золото:__game.G.hero.gold,точка:!!FUN.spotNow()}}"); print(r); assert r['берёт'][3]<=42 and r['золото']==5000 and r['точка']
    for w,h in [(390,844),(844,390),(1280,760)]:
        q.set_viewport_size({'width':w,'height':h}); q.wait_for_timeout(700)
        bad=q.evaluate("""()=>{const R=s=>[...document.querySelectorAll(s)].map(e=>e.getBoundingClientRect()).filter(r=>r.width),r=R('.eventbar')[0],o=[];if(!r)return ['нет полосы'];if(r.left<0||r.right>innerWidth)o.push('за краем');for(const s of ['.toasts>*','.plate','.mini','.menubtn','.qcard','.qnext','.qall','.tools'])for(const t of R(s))if(r.left<t.right-1&&t.left<r.right-1&&r.top<t.bottom-1&&t.top<r.bottom-1)o.push(s);return o}""")
        if OUT: q.evaluate("()=>{const e=FUN.current();e.left=40;step(3);__game.dbg.draw()}"); q.screenshot(path=f'{OUT}/sq_{w}.png')
        print(w,h,bad or 'чисто'); assert not bad
    # сбежала: списали ровно обещанное; бой и уход: всё цело; погоня: ловится и далеко не уходит
    r=q.evaluate("""async()=>{const g=__game,G=g.G,o={};G.hero.gold=5000;let e=FUN.current();e.left=.01;step(2);o.сбежала=5000-G.hero.gold;o.обещано=e.took
      G.hero.gold=5000;FUN.debug('squirrel');g.set({battle:{}});FUN.events(.05,1,false);g.set({battle:null});o.бой=G.hero.gold
      FUN.debug('squirrel');FUN.reset();o.уход=G.hero.gold
      const c0=G.hero.log?.ev?.ev_squirrel||0;o.поймал=0;o.секунд=[];o.макс=0;for(let n=0;n<8;n++){G.hero.gold=5000;FUN.debug('squirrel');e=FUN.current();let t=0;while(FUN.current()&&t<44){const s=e.q.g.position,dx=s.x-G.pos.x,dz=s.z-G.pos.z,d=Math.hypot(dx,dz);o.макс=Math.max(o.макс,d|0);G.pad.x=dx/d;G.pad.z=dz/d;step(1);t+=.05}G.pad.x=G.pad.z=0;if(!FUN.current())o.поймал++;o.секунд.push(Math.round(t));if(FUN.current())FUN.reset()}o.побед=G.hero.log.ev.ev_squirrel-c0;return o}"""); print(r); assert r['побед']==r['поймал']; assert r['сбежала']==r['обещано']<=42 and r['бой']==5000 and r['уход']==5000 and r['поймал']>=6 and r['макс']<=9 and sum(r['секунд'])>=16
    assert not err,err; print('Белка: ок')
