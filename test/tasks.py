# Листок с заданием: виден целиком и ни на что не ложится, светлячок знает дорогу. Нужен npx vite --port 5173
import sys
from playwright.sync_api import sync_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else None
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':390,'height':844}); err=[]; q.on('pageerror',lambda e:err.append(e.stack[:600]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .cta'); q.wait_for_selector('.plate',timeout=60000)
    q.evaluate("""async()=>{const g=__game;g.dbg.stop();const h=g.G.hero;Object.assign(h,{lvl:16,intro:9,field:1,garden:{at:1,end:'spare'},sea:{port:1},seen:['port']});window.GU=await import('/src/game/guide.js');window.TL=await import('/src/game/tales.js');const s=()=>({i:0,k:0,seen:[]});h.tales={day:s(),mill:s(),relics:s(),g_door:s(),p_nail:s()};g.G.fast=true;window.sim=t=>{for(let i=0;i<t/.05;i++){for(const m of g.G.mobs||[])m.calm=99;g.dbg.tick(.05)}}}""")
    for loc in ['town','in_guild','forest','field','garden','port']:
        q.evaluate("async loc=>{const g=__game;if(g.S.loc!==loc)await g.travel(loc);g.set({tip:null,toasts:[],news:null,hero:{...g.G.hero}});sim(4)}",loc); assert q.evaluate("()=>__game.S.loc")==loc
        for w,h in [(390,844),(360,640),(844,390),(1280,760)]:
            q.set_viewport_size({'width':w,'height':h}); q.wait_for_timeout(500)
            bad=q.evaluate("""()=>{const R=s=>[...document.querySelectorAll(s)].map(e=>[s,e.getBoundingClientRect()]).filter(x=>x[1].width),a=R('.qcard,.qnext,.qall'),b=['.plate','.mini','.mapbtn','.menubtn','.tools','.pad','.chat'].flatMap(R),o=[];if(!a.length)o.push('нет листка');for(const [,r] of a){if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)o.push('за краем '+[r.left,r.top,r.right,r.bottom].map(Math.round));for(const [n,t] of b)if(r.left<t.right-1&&t.left<r.right-1&&r.top<t.bottom-1&&t.top<r.bottom-1)o.push(n)}return o}""")
            if OUT: q.evaluate("()=>__game.dbg.draw()"); q.screenshot(path=f'{OUT}/t_{loc}_{w}.png')
            print(loc,w,h,bad or 'чисто'); assert not bad,(loc,w,h,bad)
        print('  цель:',q.evaluate("()=>GU.target()?.t"))
    # герой идёт по огонькам и приходит
    q.set_viewport_size({'width':390,'height':844})
    d=q.evaluate("""async()=>{const g=__game,G=g.G;await g.travel('town');G.hero.noGuide=false;sim(1);const a=GU.target(),P=GU.route([G.pos.x,G.pos.z],[a.x,a.z]);if(!P)return 99;for(const [x,z] of P)if(G.W.blocked(x,z,.2)&&Math.hypot(x-a.x,z-a.z)>2.5)return 'сквозь стену '+[x,z];return P.length}"""); print('дорога в городе',d); assert isinstance(d,int) and d<99
    q.evaluate("()=>{const g=__game;TL.bump(g.G.hero,'ask:borin');g.set({hero:{...g.G.hero}})}"); q.wait_for_selector('.qstamp'); q.wait_for_timeout(2000); assert not q.query_selector('.qstamp')
    q.click('.qall'); q.wait_for_selector('.qbook'); assert len(q.query_selector_all('.qbook nav button'))==5; q.click('.qbook nav button >> nth=2'); q.click('.qacts button >> nth=1'); assert len(q.evaluate("()=>__game.G.hero.pins"))==1; q.click('.qacts .cta'); assert not q.query_selector('.qbook')
    assert not err,err; print('Листок и книжка: ок')
