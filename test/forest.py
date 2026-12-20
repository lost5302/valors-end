# Лес: всё достижимо ногами, задания жителей проходятся, путевой камень работает. Снимки мест кладёт в папку из аргумента.
import sys
from playwright.sync_api import sync_playwright
JS='''async()=>{ const {G,S,dbg,travel}=__game, TL=await import('/src/game/tales.js'); dbg.stop(); G.fast=true; const t0=performance.now(); await travel('forest'); const out={сборка_мс:Math.round(performance.now()-t0)}, W=G.W
 const H=.25,nx=640,nz=880,ox=80,oz=110,seen=new Uint8Array(nx*nz),q=[]; const id=(x,z)=>Math.round((z+oz)/H)*nx+Math.round((x+ox)/H); q.push(id(...W.spawn)); seen[q[0]]=1; const dist=new Int32Array(nx*nz)
 for(let i=0;i<q.length;i++){const k=q[i],x=k%nx,z=(k/nx)|0; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+b,n=Z*nx+X; if(X<0||Z<0||X>=nx||Z>=nz||seen[n]||W.blocked(X*H-ox,Z*H-oz,.385))continue; seen[n]=1;dist[n]=dist[k]+1;q.push(n)}}
 const reach=(x,z,r=1)=>{for(let a=-r;a<=r;a+=H)for(let b=-r;b<=r;b+=H)if(Math.hypot(a,b)<=r&&seen[id(x+a,z+b)])return true;return false}
 const bad=[]; for(const f of W.finds)if(!reach(f.x,f.z,f.r-.1))bad.push(f.ev+f.id); for(const f of W.folk.all)if(!reach(f.pos.x,f.pos.z,1.4))bad.push(f.p.n); for(const s of W.spawns)if(!reach(s.x,s.z,.8))bad.push(s.kind+[s.x|0,s.z|0]); for(const c of W.chests)if(!reach(c.x,c.z,1.1))bad.push('сундук '+c.id); for(const t of W.triggers)if(!reach(t.x,t.z,t.r-.1))bad.push('дверь '+(t.to||'камень')); if(W.blocked(...W.portalSpawn))bad.push('выход из подземелья'); for(const t of W.triggers)if(t.warp&&W.blocked(...t.warp))bad.push('цель камня')
 out.недостижимо=bad; out.до_портала_шагов_м=dist[id(W.portalSpawn[0],W.portalSpawn[1])]*H; out.площадь=Math.round(seen.reduce((a,b)=>a+b,0)*H*H); out.враги=W.spawns.reduce((a,s)=>(a[s.kind+s.lvl]=(a[s.kind+s.lvl]||0)+1,a),{}); out.деревья=W.treeList.length
 const N=W.nodes; out.тропы_путников=N.EDGES.filter(([a,b])=>{for(let i=0;i<=40;i++){const k=i/40;if(W.blocked(N.NODES[a][0]+(N.NODES[b][0]-N.NODES[a][0])*k,N.NODES[a][1]+(N.NODES[b][1]-N.NODES[a][1])*k,.2))return true}return false}).map(e=>e.map(i=>N.NODES[i]))
 return out }'''
QUEST='''async()=>{ const {G,S,dbg,act,set}=__game, TL=await import('/src/game/tales.js'), out=[], W=G.W, sl=n=>new Promise(r=>setTimeout(r,n||0)), h=G.hero; h.st.str+=40;h.st.con+=60;h.st.dex+=30;h.hp=9999; const err=[]
 const step=async()=>{dbg.tick(.04); if(S.battle){h.hp=Math.max(h.hp,500); if(S.battle.phase==='player'&&!S.roll)act('hit')} if(S.loot)document.querySelector('.panel .cta')?.click(); await sl()}
 const calm=async()=>{for(let i=0;i<4000&&(S.battle||S.loot||S.roll||S.fade);i++)await step()}
 const put=async(x,z)=>{await calm();G.pos.set(x,0,z);await step();await calm()}
 for(const t of TL.TALES){ const f=W.folk.all.find(q=>q.p.id===t.who); if(!f)continue; await put(f.pos.x,f.pos.z+1); set({panel:{id:'talk',f}}); await sl(40); const b=[...document.querySelectorAll('.errand .cta')][0]; if(!b){out.push(t.id+': нет кнопки');continue} b.click(); await sl(40); set({panel:null})
  for(let n=0;n<60&&TL.state(h,t.id)==='on';n++){ const s=t.steps[h.tales[t.id].i]; if(s.ev.startsWith('find')){const x=W.finds.find(q=>q.ev===s.ev&&!TL.got(h,t.id,s.ev,q.id)); await put(x.x,x.z)} else {const k=s.ev.slice(5),m=G.mobs.find(q=>q.kind===k&&!q.dead); if(!m){for(const q of G.mobs)if(q.dead)q.dead=.001;await put(0,90);continue} m.calm=0; await put(m.g.position.x+.6,m.g.position.z); for(let i=0;i<2500&&!m.dead;i++)await step(); await calm()} }
  const st=TL.state(h,t.id); await put(f.pos.x,f.pos.z+1); set({panel:{id:'talk',f}}); await sl(40); document.querySelector('.errand .cta')?.click(); await sl(40); out.push(`${t.name}: ${st} → ${TL.state(h,t.id)}, ${document.querySelector('.prize')?.innerText.replace(/\\n/g,' ')}`); set({panel:null}) }
 await put(...[W.triggers.filter(t=>t.warp)[1]].map(t=>[t.x,t.z])[0]); await step(); out.push('камень проснулся: '+!!h.way); await put(8,90); await put(8,97); for(let i=0;i<60;i++)await step(); out.push('перенёс к порталу: '+[G.pos.x|0,G.pos.z|0]); const c=W.chests[0],g=h.gold; await put(c.x,c.z+1); for(let i=0;i<60;i++)await step(); out.push('сундук: +'+(h.gold-g)+', открыт '+c.open); out.push('уровень '+h.lvl+', вещей '+h.inv.length); return out }'''
SHOT='''async([x,z])=>{const {G,S,dbg,set}=__game; set({toasts:[]}); for(const m of G.mobs)m.calm=99; G.pos.set(x,0,z); for(let i=0;i<70;i++)dbg.tick(.05); if(S.battle)return 'бой'; dbg.draw(); return S.zone?.n+' '+dbg.ren().info.render.triangles+' тр, '+dbg.ren().info.render.calls+' вызовов'}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1100,'height':640}); pg.on('pageerror',lambda e:print('ERR',e.stack[:600])); pg.on('console',lambda m:m.type=='error' and print('CON',m.text[:300]))
    pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .cta'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(500)
    for k,v in pg.evaluate(JS).items(): print(k,v)
    if len(sys.argv)>1:
        for n,c in {'1gate':(0,100),'2bridge':(4,71),'3mill':(26,60),'4lake':(-49,76),'5meadow':(-50,30),'6oak':(3,19),'7wolf':(38,29),'8den':(68,9),'9spider':(-60,-45),'10swamp':(56,-30),'11campgate':(0,-34),'12camp':(0,-55),'13portal':(-35,-91)}.items():
            print(n,pg.evaluate(SHOT,c)); pg.screenshot(path=f'{sys.argv[1]}/{n}.jpg',type='jpeg',quality=80)
    else:
        for l in pg.evaluate(QUEST): print(l)
