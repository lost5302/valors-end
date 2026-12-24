# Общий бой: автоматический вход друга, один враг, ходы вместе, удары врага по обоим, падение и подъём, передача боя, босс, поражение. Нужен npx vite --port 5173
import sys
from playwright.sync_api import sync_playwright
U='http://localhost:5173/?lan'; T=180000
PLAY="""async stop=>{const {G,S,act}=__game,w=ms=>new Promise(r=>setTimeout(r,ms));window.__log=[];let n=0,last='';window.__bot=1;while(window.__bot){const b=S.battle;const l=b?.log?.at(-1);if(l&&l!==last){last=l;__log.push(l)}if(!b){await w(30);if(S.loot||S.dead)break;continue}if(window.__god&&!S.battle.dn)G.hero.hp=Math.max(G.hero.hp,400);if(b.phase==='player'&&!S.roll&&!window.__hold){n++;act(window.__act||'hit')}await w(15)}return {ходов:n,добыча:!!S.loot,смерть:!!S.dead,ур:G.hero.lvl,лог:__log}}"""
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=br.new_context(viewport={'width':390,'height':760})
    def page(n,cls):
        q=c.new_page(); q.on('pageerror',lambda e:print('ERR',n,e.stack[:700])); q.on('console',lambda m:'coop' in m.text and print('C',n,m.text[:400])); q.goto(U); q.evaluate("()=>{localStorage.removeItem('ashbones:hero');localStorage.removeItem('ashbones:alts')}"); q.reload(); q.wait_for_selector('form.create',timeout=T); q.fill('#hero-name',n); q.click(f'.classes button:has-text("{cls}")'); q.click('.go .skip'); q.wait_for_selector('.plate')
        q.evaluate("()=>{const g=__game;g.dbg.stop();g.G.fast=true;g.G.hero.lvl=8;g.G.hero.field=1;g.G.hero.hp=300;g.G.hero.seen=['in:castle','in:mine','in:clock','in:dragon'];window.__calm=1;window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04);if(window.__calm)g.G.mobs.forEach(m=>m.calm=9)},40)}"); return q
    P=[page('Павло','Воин'),page('Друг','Жрец'),page('Третий','Следопыт')]; a,b,t3=P
    for q in P: q.evaluate("async()=>{const R=await import('/src/game/rules.js'),h=__game.G.hero;h.eq.weapon=R.makeItem(8,2,R.CLASSES[h.cls].weapon);for(const s of ['armor','head','cloak','hands','legs','amulet'])for(let i=0;i<80;i++){const x=R.makeItem(8,2,R.garb(s==='amulet'?'amulet':'armor',h.cls));if(x.slot===s){h.eq[s]=x;break}}h.st[R.CLASSES[h.cls].main]+=10;h.st.con+=4;h.hp=R.derive(h).hp}") # одеты по уровню
    pid=a.evaluate("async()=>(await import('/src/game/party.js')).create()")
    for q in (b,t3): q.evaluate("async k=>(await import('/src/game/party.js')).join(k)",pid)
    for q in P: q.wait_for_selector('.squad li:nth-child(2)',timeout=T)
    def go(loc,who=P):
        for q in who: q.evaluate("l=>{__game.set({loot:null,dead:null,panel:null});__game.travel(l)}",loc)
        for q in who: q.wait_for_function("l=>__game.S.loc===l&&!__game.S.fade",arg=loc,timeout=T)
    def heal():
        for q in P: q.evaluate("()=>{__game.G.hero.hp=999;__game.set({loot:null,dead:null})}")
    go('forest')
    for i,q in enumerate(P): q.evaluate("x=>{const G=__game.G;G.pos.set(x,0,20)}",30+i*1.4)
    a.wait_for_function("()=>__game.G.peers.size>=2",timeout=T); a.wait_for_timeout(500)
    # 1. обычный враг втроём
    def fight(kind,lvl,tag,hp=None):
        a.evaluate("([k,l])=>{const {G,dbg}=__game,m=dbg.spawn(k,l,G.pos.x+1,G.pos.z+1);dbg.battle(m)}",[kind,lvl]); mx=a.evaluate("()=>__game.S.battle.mob.max")
        for q in P[1:]: q.wait_for_function("()=>__game.S.battle?.co",timeout=T)
        for q in P: q.wait_for_function("()=>__game.S.battle?.ros?.length===3",timeout=T)
        a.wait_for_timeout(400); print(tag,'| в бою трое, здоровье врага было',mx,'стало',[q.evaluate("()=>__game.S.battle.mob.max") for q in P])
    fight('wolf',8,'волк'); a.evaluate("()=>{window.__hold=1}")
    for q in P: q.evaluate("()=>__game.dbg.draw()"); 
    a.wait_for_timeout(900); a.screenshot(path='/tmp/c1.png'); b.screenshot(path='/tmp/c3.png')
    for q in P: q.evaluate("f=>{window.__r=null;window.__hold=0;(eval('('+f+')'))().then(r=>window.__r=r,e=>window.__r={err:''+e.stack})}",PLAY)
    def res(tag):
        o=[]
        LOOK="()=>{const b=__game.S.battle;return [!!window.__r,b&&{ph:b.phase||b.st,round:b.round,hp:b.mob?.hp,max:b.mob?.max,log:(b.log||[]).slice(-3),ros:(b.ros||[]).map(r=>[r.n,r.hp,r.go,r.dn])}]}"
        for q in P:
            for t in range(6): # длинный бой ждём, пока он идёт; встал — показываем, на чём
                was=q.evaluate(LOOK)
                try: q.wait_for_function("()=>window.__r",timeout=60000); break
                except Exception:
                    if q.evaluate(LOOK)==was: print('БОЙ ВСТАЛ',[z.evaluate(LOOK) for z in P]); raise
                    print('   бой долгий, ждём',was)
            o.append(q.evaluate("()=>window.__r"))
        for x in o: print('  ',tag,{k:v for k,v in x.items() if k!='лог'})
        return o
    o=res('волк'); print('   журнал у второго:',o[1]['лог'][:9]); heal()
    # 2. ведущий сбежал посреди боя: остальные добивают
    fight('warlord',9,'воевода'); 
    for q in P[1:]: q.evaluate("f=>{window.__r=null;window.__act='hit';(eval('('+f+')'))().then(r=>window.__r=r,e=>window.__r={err:''+e.stack})}",PLAY)
    a.evaluate("()=>{const {G,act,S}=__game;const t=setInterval(()=>{if(!S.battle)return clearInterval(t);if(S.battle.phase==='player'&&!S.roll){G.force=[20];act('run')}},30)}"); a.wait_for_function("()=>!__game.S.battle",timeout=T); print('   ведущий сбежал, бой у второго идёт:',b.evaluate("()=>!!__game.S.battle")); 
    P2=P; P=[b,t3]; res('без ведущего'); P=P2; print('   у сбежавшего:',a.evaluate("()=>[!!__game.S.battle,!!__game.S.loot]")); heal()
    # 3. один падает, жрец поднимает или победа поднимает
    a.evaluate("()=>{__game.G.pos.set(30,0,20)}"); b.wait_for_timeout(600); fight('wolf',8,'падение'); a.evaluate("()=>{__game.G.hero.hp=1;window.__hold=0}"); 
    for q in P: q.evaluate("f=>{window.__r=null;window.__act=__game.G.hero.cls==='warrior'?'guard':'guard';(eval('('+f+')'))().then(r=>window.__r=r,e=>window.__r={err:''+e.stack})}",PLAY)
    a.wait_for_function("()=>__game.S.battle?.phase==='down'",timeout=120000); b.wait_for_timeout(500); print('   упал, у друзей видно:',b.evaluate("()=>__game.S.battle.ros.map(m=>m.dn)")); b.screenshot(path='/tmp/c2.png')
    for q in P: q.evaluate("()=>{window.__act='hit'}")
    o=res('падение'); heal()
    # 4. все пали
    fight('warlord',14,'разгром')
    for q in P: q.evaluate("f=>{__game.G.hero.hp=1;window.__r=null;window.__act='guard';(eval('('+f+')'))().then(r=>window.__r=r,e=>window.__r={err:''+e.stack})}",PLAY)
    res('разгром')
    # 5. подземелье: входят все сами
    go('town'); heal(); a.evaluate("async()=>{const X=await import('/src/game/expedition.js');await X.enter('forest','torch')}")
    b.wait_for_selector('.pask.go',timeout=T); 
    for q in P: q.wait_for_function("()=>__game.S.loc==='dungeon'&&!__game.S.fade",timeout=T)
    print('в подземелье все:',[q.evaluate("()=>__game.G.run.seed") for q in P])
    for q in P: q.wait_for_function("()=>__game.G.peers.size===2",timeout=T)
    # босс втроём: у каждого своя добыча, выход открыт у всех
    for q in P: q.evaluate("()=>{const {G,dbg}=__game,m=G.mobs.find(m=>m.k===99);G.W.openDoor();G.pos.set(m.g.position.x+(__game.G.hero.cls==='mage'?1:0),0,m.g.position.z+3)}")
    a.wait_for_timeout(500); a.evaluate("()=>{const {G,dbg}=__game;dbg.battle(G.mobs.find(m=>m.k===99))}")
    for q in P: q.wait_for_function("()=>__game.S.battle?.ros?.length===3",timeout=T)
    for q in P: q.evaluate("f=>{window.__r=null;window.__god=1;window.__act='hit';(eval('('+f+')'))().then(r=>window.__r=r,e=>window.__r={err:''+e.stack})}",PLAY)
    res('хозяин'); print('выход открыт:',[q.evaluate("()=>!!__game.S.dungeon?.boss") for q in P]); heal()
    # вышедшего назад не тянет
    c0=c; c0=a.evaluate("async()=>{const X=await import('/src/game/expedition.js');X.leave()}"); a.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade",timeout=T); a.wait_for_timeout(3000); print('вышел один и остался снаружи:',a.evaluate("()=>[__game.S.loc,!!__game.S.partyGo]"))
    # ведущий закрыл игру посреди боя: через несколько секунд бой подхватывает другой
    for q in (b,t3): q.evaluate("async()=>{window.__god=1;__game.set({loot:null});const X=await import('/src/game/expedition.js');X.leave()}"); q.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade",timeout=T)
    for i,q in enumerate(P): q.evaluate("x=>{__game.set({loot:null,panel:null});__game.G.hero.hp=400;__game.G.pos.set(x,0,20)}",30+i*1.4)
    a.wait_for_timeout(800); fight('wolf',8,'обрыв'); a.close()
    P=[b,t3]
    for q in P: q.evaluate("f=>{window.__r=null;(eval('('+f+')'))().then(r=>window.__r=r,e=>window.__r={err:''+e.stack})}",PLAY)
    res('обрыв')
