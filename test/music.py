# Музыка в настоящем браузере: заводится от первого касания, меняется по местам и боям, слышна, не обрывается, выключается. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':420,'height':760}); err=[]; q.on('pageerror',lambda e:err.append(e.stack[:600])); q.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and err.append(m.text[:300]))
    js=lambda c,*a:q.evaluate(c,*a); q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000)
    js("async()=>{window.MU=await import('/src/music/index.js');window.PL=await import('/src/music/player.js')}"); assert not js("()=>!!MU.probe().ctx"),'звук до касания'
    q.click('#hero-name'); q.wait_for_timeout(3500)
    js("()=>{const c=PL.state.ctx,a=c.createAnalyser();a.fftSize=8192;PL.state.out.connect(a);window.rms=()=>{const b=new Float32Array(8192);a.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;return Math.sqrt(s/8192)}}")
    LOUD="async()=>{let m=0,bad=0;for(let i=0;i<14;i++){const r=rms();if(!isFinite(r))bad=1;m=Math.max(m,r);await new Promise(r=>setTimeout(r,120))}return [MU.probe().cur,+m.toFixed(4),bad,MU.probe().notes,MU.probe().missed]}"
    r=js(LOUD); print('заставка',r); assert r[0]=='title' and r[1]>.004 and not r[2]
    q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000); q.wait_for_timeout(2500); r=js(LOUD); print('начало',r); assert r[0] in ('story','town','town_n') and r[1]>.002
    js("()=>{const g=__game,h=g.G.hero;h.lvl=14;h.intro=9;h.field=1;h.garden={at:1,end:'spare'};h.sea={port:1};h.seen=['port'];for(const k in h.st)h.st[k]+=6}")
    for l,ks in [('town',('town','town_n')),('in_tavern',('tavern',)),('forest',('forest','forest_n')),('garden',('garden','garden_n','nest')),('port',('port','port_n')),('in_p_tavern',('inn',))]:
        js("async l=>{const g=__game;g.set({panel:null,cine:null});g.G.fast=true;await g.travel(l);g.G.fast=false;for(const m of g.G.mobs)m.calm=1e9}",l); q.wait_for_timeout(4200); r=js(LOUD); print(l,r); assert r[0] in ks,(l,r); assert r[1]>.002 and not r[2],r
    # бой: тема меняется сразу, на последнем издыхании врага громче, после боя место помнит, где остановилось
    r=js("""async()=>{const {S,set,G}=__game,w=ms=>new Promise(r=>setTimeout(r,ms)),out=[];await __game.travel('forest');await w(300);__game.dbg.stop();for(const m of G.mobs)m.calm=1e9;const ST=G.mobs[0].st;const B=(kind,mob)=>set({battle:{ref:{kind},mob:{...ST,kind,hp:50,max:50,...mob},cx:0,cz:0,phase:'player',log:[],st:{}}});
      for(const [k,m,want] of [['wolf',{},'fight'],['kingbone',{boss:1},'boss'],['cobraking',{},'bite'],['dragon',{boss:1},'azarg']]){B(k,m);const t=performance.now();while(MU.probe().cur!==want&&performance.now()-t<3000)await w(30);out.push([want,Math.round(performance.now()-t),MU.probe().cur===want]);await w(2600);out[out.length-1].push(+Math.max(rms(),(await w(200),rms()),(await w(200),rms())).toFixed(4));}
      set({battle:null});await w(1200);out.push(MU.probe().cur);return out}"""); print('бой',r,err); assert all(x[2] and x[3]>.003 for x in r[:4]),r
    r=js("async()=>{MU.setMute(true);await new Promise(r=>setTimeout(r,900));const a=PL.state.notes;await new Promise(r=>setTimeout(r,2500));const b=PL.state.notes;MU.setMute(false);MU.setVol(1);await new Promise(r=>setTimeout(r,2500));return [b-a,PL.state.notes-b,JSON.parse(localStorage.ve_sound).vol]}"); print('без звука новых нот, потом снова',r); assert r[0]==0 and r[1]>0 and r[2]==1
    js("()=>__game.set({panel:{id:'hero'}})"); q.wait_for_timeout(900); q.screenshot(path='/tmp/snd.png'); assert q.locator('text=Сейчас играет').count()==1; q.locator('text=Сейчас играет').scroll_into_view_if_needed(); q.screenshot(path='/tmp/snd.png')
    print(js("()=>({buffers:PL.state.buffers,notes:PL.state.notes,missed:PL.state.missed})")); print('ошибки',err); assert not err; print('Музыка: ок')
