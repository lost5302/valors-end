# Сад после истории: дела каждой концовки, сундук, питомец в бою, общий мир группы, Ссаэра втроём. Нужен npx vite --port 5173
import sys
from playwright.sync_api import sync_playwright
U='http://localhost:5173/?lan'; T=60000
PLAY="""async stop=>{const {G,S,act}=__game,w=ms=>new Promise(r=>setTimeout(r,ms));window.__log=[];let n=0,last='';window.__bot=1;while(window.__bot){const b=S.battle;const l=b?.log?.at(-1);if(l&&l!==last){last=l;__log.push(l)}if(!b){await w(30);if(S.loot||S.dead)break;continue}if(window.__god&&!S.battle.dn)G.hero.hp=Math.max(G.hero.hp,400);if(b.phase==='player'&&!S.roll&&!window.__hold){n++;act(window.__act||'hit')}await w(15)}return {ходов:n,добыча:!!S.loot,смерть:!!S.dead,ур:G.hero.lvl,лог:__log}}"""
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=br.new_context(viewport={'width':390,'height':760})
    def page(n,cls):
        q=c.new_page(); q.on('pageerror',lambda e:print('ERR',n,e.stack[:700])); q.on('console',lambda m:'coop' in m.text and print('C',n,m.text[:400])); q.goto(U); q.evaluate("()=>{localStorage.removeItem('ashbones:hero');localStorage.removeItem('ashbones:alts')}"); q.reload(); q.wait_for_selector('form.create',timeout=T); q.fill('#hero-name',n); q.click(f'.classes button:has-text("{cls}")'); q.click('.go .skip'); q.wait_for_selector('.plate')
        q.evaluate("()=>{const g=__game;g.dbg.stop();g.G.fast=true;g.G.hero.lvl=8;g.G.hero.field=1;g.G.hero.hp=300;g.G.hero.seen=['in:castle','in:mine','in:clock','in:dragon'];window.__calm=1;window.__t=setInterval(()=>{for(let i=0;i<3;i++)g.dbg.tick(.04);if(window.__calm)g.G.mobs.forEach(m=>m.calm=9)},40)}"); return q
    P=[page('Павло','Воин'),page('Друг','Жрец'),page('Третий','Следопыт')]; a,b,t3=P
    def go(q,loc): q.evaluate("l=>{__game.set({loot:null,dead:null,panel:null});__game.travel(l)}",loc); q.wait_for_function("l=>__game.S.loc===l&&!__game.S.fade",arg=loc,timeout=T)
    # 1. сундук помнит вещи и не теряет их
    r=a.evaluate("""async()=>{const s=await import('/src/game/stash.js'),R=await import('/src/game/rules.js'),h=__game.G.hero;h.inv=[];for(let i=0;i<5;i++)h.inv.push(R.makeItem(4,1,R.lootBase(h.cls)));const n=h.inv.length;s.putAll(h);const o=[h.inv.length,h.stash.i.length];s.take(h,h.stash.i[0].id);return [n,...o,h.inv.length,h.stash.i.length]}"""); print('сундук',r); assert r==[5,0,5,1,4],r
    # 2. дела каждой концовки: взять, дойти до каждой находки, сдать
    for end in ([] if 'group' in sys.argv else ('spare','kill','throne')):
        a.evaluate("e=>{const h=__game.G.hero;h.lvl=14;h.garden={at:1,end:e};h.tales={};for(const id of ['g_door','g_face','g_flute','g_king','g_shell2','g_wall','g_mother'])h.tales[id]={done:1}}",end); go(a,'town'); go(a,'garden')
        r=a.evaluate("""async()=>{const {G,dbg}=__game,TL=await import('/src/game/tales.js'),E=await import('/src/game/epilogue.js'),SKY=await import('/src/game/sky.js'),h=G.hero,o={},w=ms=>new Promise(r=>setTimeout(r,ms));SKY.pin(1);await w(400)
          for(const f of E.LATER_FOLK){const s=G.W.folk.all.find(s=>s.p.id===f.id);if(!s)continue;for(const t of E.LATER_TALES.filter(t=>t.who===f.id)){const st=TL.state(h,t.id);if(st!=='new'){o[t.id]=st;continue}TL.start(h,t.id)
            for(let k=0;k<4&&TL.state(h,t.id)==='on';k++){const q=t.steps[h.tales[t.id].i];if(q.ev.startsWith('kill:'))for(let i=0;i<q.n;i++)TL.bump(h,q.ev,'m'+i);else for(const x of G.W.finds.filter(x=>x.ev===q.ev)){G.pos.set(x.x,0,x.z);await w(130);if(TL.state(h,t.id)!=='on')break}}
            o[t.id]=TL.state(h,t.id);if(o[t.id]==='full'){TL.finish(h,t.id);o[t.id]=TL.state(h,t.id)}}}SKY.pin(null);return o}"""); print(end,r); assert len(r)>=3 and all(v=='done' for v in r.values()),r
    # 3. питомец кусает в бою и растёт
    r=a.evaluate("""async()=>{const PET=await import('/src/game/pet.js'),h=__game.G.hero;h.pet={k:'viper',n:'Искра',xp:300};let n=0,s=0;for(let i=0;i<400;i++){const v=PET.bite(h,20,{burn:0},Math.random);if(v){n++;s+=v.n??v.dmg??(+v||0)}}return [n/400,s,PET.mine(h)]}"""); print('питомец',r); assert .5<r[0]<.78 and r[2]==['viper',2],r
    # 4. общий мир: у друга история не пройдена, значит Мать жива для всех
    pid=a.evaluate("async()=>(await import('/src/game/party.js')).create()")
    for q in (b,t3): q.evaluate("async k=>(await import('/src/game/party.js')).join(k)",pid); q.evaluate("()=>{const h=__game.G.hero;h.garden={at:1};h.lvl=12}")
    for q in P: q.wait_for_selector('.squad li:nth-child(2)',timeout=T); q.evaluate("()=>{__game.G.hero.hp=400;__game.set({loot:null,panel:null})}")
    go(b,'garden'); go(t3,'garden'); 
    if a.evaluate("()=>__game.S.loc")!='garden': go(a,'garden')
    for q in P: q.wait_for_function("()=>__game.G.W.end===''&&!__game.S.fade",timeout=T)
    print('мир у всех один:',[q.evaluate("()=>[__game.G.W.end,__game.G.mobs.some(m=>m.kind==='ssaera'&&!m.dead)]") for q in P]); 
    for i,q in enumerate(P): q.evaluate("x=>{window.__calm=1;const G=__game.G,s=G.mobs.find(m=>m.kind==='ssaera');G.pos.set(s.g.position.x+x,0,s.g.position.z+5)}",i*1.4-1.4)
    for q in P: q.wait_for_function("()=>__game.G.peers.size===2",timeout=T)
    print('питомца видят друзья:',b.evaluate("()=>[...__game.G.peers.values()].map(x=>x.p?.pe||null)"))
    a.wait_for_timeout(600); a.evaluate("()=>{const {G,dbg}=__game;dbg.battle(G.mobs.find(m=>m.kind==='ssaera'))}")
    for q in P: q.wait_for_function("()=>__game.S.battle?.ros?.length===3",timeout=T)
    for q in P: q.evaluate("f=>{window.__r=null;window.__god=1;window.__act='hit';window.__say=[];window.__s=setInterval(()=>{const s=__game.S.battle?.say;if(s&&__say.at(-1)!==s)__say.push(s)},60);(eval('('+f+')'))().then(r=>window.__r=r,e=>window.__r={err:''+e.stack})}",PLAY)
    b.wait_for_timeout(9000); b.screenshot(path='/tmp/s/co_ss.png')
    for i,q in enumerate(P):
        try: q.wait_for_function("()=>window.__r",timeout=400000)
        except Exception: print('ЗАВИС',q.evaluate("()=>{const b=__game.S.battle;return [b?.phase,b?.mob?.hp,b?.mob?.max,b?.log?.slice(-5),__say.slice(-6),b?.ros]}")); raise
        print(i,q.evaluate("()=>[window.__r,[...new Set(__say)].slice(0,24),!!__game.S.loot]"))
    say=' '.join(q.evaluate("()=>__say.join(' ')+' '+__log.join(' ')") for q in P); print('взгляд был:','взгляд' in say.lower() or 'смотрит' in say or 'камен' in say.lower())
