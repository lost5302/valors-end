# Море на всех: чужие корабли видно, друзья отплывают вместе, пушки гостя бьют врага капитана, абордаж вдвоём, высадка, возврат. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:5173/?lan&shot'; T=180000
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=br.new_context(viewport={'width':390,'height':760}); errs=[]
    def page(n,cls,own):
        q=c.new_page(); q.on('pageerror',lambda e:(errs.append(n+' '+e.stack[:900]),print('ERR',n,e.stack[:900]))); q.on('console',lambda m:m.type in('error','warning') and any(k in m.text for k in('fleet','Error','error')) and 'Failed to load' not in m.text and (errs.append(n+m.text[:500]),print('C',n,m.text[:500]))); q.goto(U); q.evaluate("()=>{localStorage.removeItem('ashbones:hero');localStorage.removeItem('ashbones:alts')}"); q.reload(); q.wait_for_selector('form.create',timeout=T); q.fill('#hero-name',n); q.click(f'.classes button:has-text("{cls}")'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=T)
        q.evaluate("""async own=>{const g=__game,h=g.G.hero;g.dbg.stop();g.G.fast=true;h.lvl=16;for(const k in h.st)h.st[k]+=6;h.field=1;h.intro=9;h.log={news:0};h.gold=9000;h.garden={at:1,end:'spare'};h.seen=['port'];h.sea=own?{port:1,launched:1,v1:1,sunk:1,sailed:1,ship:{name:own,hull:own==='Чайка'?'wine':'ash',sail:own==='Чайка'?'blood':'sea',up:{hull:2,guns:2,sails:1}}}:{port:1};window.D=await import('/src/sea/isledata.js');const s=D.sea(h);for(const k in D.ISLES)s.isles[k]=1;window.FL=await import('/src/sea/fleet.js');window.PT=await import('/src/game/party.js');window.S=g.S;window.SEA=g.SEA;window.V=()=>SEA.voyage();window.god=1;
          window.__t=setInterval(()=>{try{for(let i=0;i<3;i++){if(g.G.sea){const F=V()?.fm?.F;if(F&&!window.wild){F.next=F.nextShip=F.storm=F.talk=F.row=F.whaleT=F.peace=9e9}g.G.sea.tick(.04)}else g.dbg.tick(.04)}if(god)h.hp=9999}catch(e){console.error('Error '+e.stack)}},45);await g.travel('port',{at:[1.6,-20]})}""",own); return q
    a=page('Павло','Воин','Чайка'); b=page('Друг','Маг',''); s=page('Чужой','Плут','Гарпия')
    def w(q,f,t=T,arg=None): q.wait_for_function(f,timeout=t,arg=arg)
    # 1. незнакомец в море один
    s.evaluate("()=>SEA.depart()"); w(s,"()=>S.sea&&!S.sea.cine&&V().mode==='helm'")
    pid=a.evaluate("()=>PT.create()"); b.evaluate("k=>PT.join(k)",pid); w(a,"()=>S.party?.list.length===1"); w(b,"()=>S.party?.list.length===1")
    # 2. отплываем вместе
    a.evaluate("()=>void FL.sail()"); w(b,"()=>S.seaCall||S.sea"); w(a,"()=>S.sea&&!S.sea.cine&&V().mode==='helm'"); w(b,"()=>S.sea&&!S.sea.cine&&V().mode==='deck'&&!!V().guest"); w(a,"()=>V().fleet.crew()===1")
    st=lambda q:q.evaluate("()=>{const p=V().p;return [+p.x.toFixed(1),+p.z.toFixed(1),+p.yaw.toFixed(2)]}")
    a.evaluate("()=>{const p=V().p;p.sail=2}"); a.wait_for_timeout(4000); A,B=st(a),st(b); print('капитан',A,'гость',B); assert abs(A[0]-B[0])<14 and abs(A[1]-B[1])<14
    print('корабль у гостя с видом капитана:',b.evaluate("()=>FL.lookFrom(FL.captain()).o.hull")); assert b.evaluate("()=>FL.lookFrom(FL.captain()).o.hull")=='wine'
    # 3. видно незнакомца
    s.evaluate("([x,z])=>{const p=V().p;p.x=x+40;p.z=z-30;p.sail=0;p.v=0}",A); a.evaluate("()=>{V().p.sail=0}"); 
    for q in (a,b): w(q,"()=>[...document.querySelectorAll('.stags div')].some(e=>/Гарпия/.test(e.textContent))")
    w(s,"()=>[...document.querySelectorAll('.stags div')].some(e=>/Чайка/.test(e.textContent))"); print('чужие корабли видно всем')
    if 'pic' in sys.argv:
        a.wait_for_timeout(1500)
        for n,q in (('a',a),('b',b),('s',s)): q.evaluate("()=>{__game.set({toasts:[]});__game.dbg.seaDraw()}"); q.wait_for_timeout(200); q.evaluate("()=>__game.dbg.seaDraw()"); q.screenshot(path=f'/tmp/s/fl_{n}1.png')
    s.evaluate("()=>{V().p.x=-400;V().p.z=-900}")
    # 4. гость у штурвала
    a.evaluate("()=>{const v=V();v.fm.F.busy=0}"); w(a,"()=>S.sea.act?.t==='Отойти от штурвала'"); a.evaluate("()=>SEA.press('act',true)"); w(a,"()=>V().mode==='deck'"); b.wait_for_timeout(900); b.evaluate("()=>{V().pos=[1,10.2]}"); w(b,"()=>S.sea.act?.t==='Встать к штурвалу'"); b.evaluate("()=>SEA.press('act',true)"); w(b,"()=>V().mode==='helm'"); y0=st(a); b.evaluate("()=>{V().p.sail=2;__game.G.pad.x=1}"); b.wait_for_timeout(3500); b.evaluate("()=>{__game.G.pad.x=0}"); y1=st(a); print('гость рулит:',y0,'→',y1); assert abs(y1[2]-y0[2])>.15 or abs(y1[0]-y0[0])+abs(y1[1]-y0[1])>12
    b.evaluate("()=>SEA.press('act',true)"); w(b,"()=>V().mode==='deck'"); a.evaluate("()=>{V().pos=[1,10.2]}"); w(a,"()=>S.sea.act?.t==='Встать к штурвалу'"); a.evaluate("()=>SEA.press('act',true)"); w(a,"()=>V().mode==='helm'")
    # 5. бой: гость у пушек
    a.evaluate("()=>{const v=V(),p=v.p;Object.assign(p,{x:0,z:-520,yaw:0});v.fm.fight(v.fm.spawn('corsair',[42,-520]));p.hp=p.max;window.__h=setInterval(()=>{if(V())V().p.hp=Math.max(V().p.hp,V().p.max*.6)},200)}"); w(a,"()=>V().fight"); w(b,"()=>V().fight&&V().e?.net"); mx=a.evaluate("()=>V().e.max"); w(b,"()=>S.sea.act?.t==='К пушкам'"); b.evaluate("()=>SEA.press('act',true)"); w(b,"()=>V().mode==='guns'")
    b.evaluate("()=>{window.__f=setInterval(()=>{const v=V();if(!v||v.mode!=='guns')return;if(v.reload<=0&&!v.hold)SEA.press('fire',true);else if(v.hold&&v.aim>.7)SEA.press('fire',false)},60)}")
    w(a,"m=>V().e&&V().e.hp<m*.93",90000,mx); print('враг',mx,'после залпов гостя',a.evaluate("()=>Math.round(V().e.hp)"),'у гостя видно',b.evaluate("()=>Math.round(V().e?.hp)"))
    if 'pic' in sys.argv:
        for n,q in (('a',a),('b',b)): q.evaluate("()=>{__game.set({toasts:[]});__game.dbg.seaDraw()}"); q.wait_for_timeout(200); q.evaluate("()=>__game.dbg.seaDraw()"); q.screenshot(path=f'/tmp/s/fl_{n}2.png')
    g0=b.evaluate("()=>__game.G.hero.gold"); a.evaluate("()=>{V().e.hp=0}"); w(a,"()=>S.sea.choice"); a.evaluate("()=>SEA.pick('board')")
    for q in (a,b): w(q,"()=>S.loc==='sea_deck'&&!S.fade")
    w(a,"()=>__game.G.peers.size===1"); a.evaluate("()=>{const G=__game.G,m=G.mobs[0];m.calm=0;G.pos.set(m.g.position.x-1.2,0,m.g.position.z)}"); b.evaluate("()=>{const G=__game.G,m=G.mobs[0];G.pos.set(m.g.position.x-1.6,0,m.g.position.z+1)}")
    for q in (a,b): w(q,"()=>S.battle?.ros?.length===2")
    print('абордаж вдвоём: да')
    for q in (a,b): q.evaluate("()=>{window.__b=setInterval(()=>{const {G,S,act}=__game;if(S.battle){G.hero.hp=9999;if(S.battle.ref?.st)0;if(S.battle.phase==='player'&&!S.roll){G.force=[19];act('hit')}}},40)}")
    a.evaluate("()=>{window.__k=setInterval(()=>{const m=__game.S.battle?.ref;if(m&&m.st)m.st.hp=Math.min(m.st.hp,m.st.hp)},100)}")
    for q in (a,b): w(q,"()=>S.loot||(S.sea&&!S.sea.board)",200000)
    for q in (a,b): q.evaluate("async()=>{clearInterval(__b);const E=await import('/src/game/engine.js');if(S.loot)E.closeLoot()}")
    for q in (a,b): w(q,"()=>!!__game.G.sea&&!S.sea.board")
    w(a,"()=>!V().fm.F.busy"); b.wait_for_timeout(1500); print('доля гостя, золото:',b.evaluate("()=>__game.G.hero.gold")-g0); assert b.evaluate("()=>__game.G.hero.gold")>g0; w(a,"()=>V().fleet.crew()===1")
    # 6. высаживаемся вместе
    a.evaluate("()=>{const p=V().p,[x,z]=D.whereIs('s1');Object.assign(p,{x:x+20,z:z+38,v:0,sail:0})}"); b.wait_for_timeout(1500); w(a,"()=>/Причалить/.test(S.sea.act?.t||'')"); a.evaluate("()=>SEA.press('act',true)")
    for q in (a,b): w(q,"()=>S.loc==='isle_s1'&&!S.sea",120000)
    w(a,"()=>__game.G.peers.size===1"); print('оба на острове')
    # 7. отплываем снова, гость без своего корабля
    a.evaluate("()=>void FL.sail()")
    for q in (a,b): w(q,"()=>S.sea&&!S.sea.cine",120000)
    w(a,"()=>V().fleet.crew()===1"); b.wait_for_timeout(800)
    # 8. капитан уходит в порт сам: гостя тоже высаживают
    a.evaluate("async()=>{SEA.leave(false,true);await __game.travel('port',{at:[1.6,-20]})}"); w(b,"()=>S.loc==='port'&&!S.sea",180000); print('капитан ушёл, гость в порту')
    # 9. догнать корабль друга
    a.evaluate("()=>SEA.depart()"); w(a,"()=>S.sea&&!S.sea.cine"); b.evaluate("()=>PT.answer&&0"); w(b,"()=>{const m=S.party.list[0];return m.l==='sea'&&PT.reach(m)}"); b.evaluate("()=>PT.go(S.party.list[0].i)"); w(b,"()=>V()?.guest&&!S.sea.fade"); w(a,"()=>V().fleet.crew()===1"); print('догнал')
    # 10. незнакомец приглашает салютом
    print('ошибки',errs); assert not errs; print('Море на всех: ок')
