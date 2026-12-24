# Автопилот: город → лес → подземелье → ключ → дверь → босс → выход. Нужен запущенный npm run dev.
from playwright.sync_api import sync_playwright
JS='''async(seedHero)=>{
 const {G,S,dbg,travel,act}=__game, sl=()=>new Promise(r=>setTimeout(r,1)), log=[]; dbg.stop(); G.fast=true
 const h=G.hero; h.st.str+=40; h.st.con+=40; h.st.dex+=20; h.hp=9999
 const step=async()=>{ dbg.tick(.04); if(S.battle){ h.hp=Math.max(h.hp,300); if(S.battle.phase==='player'&&!S.roll) act('hit'); if(!S.battle) return } if(S.loot) document.querySelector('.panel .cta')?.click(); if(S.battle||S.roll||S.loot||S.fade) await sl() }
 const until=async(f,n=20000)=>{ for(let i=0;i<n;i++){ if(f()) return true; await step(); if(i%40==0) await sl() } return false }
 const go=async(x,z,stop)=>{ let t=0; while(Math.hypot(G.pos.x-x,G.pos.z-z)>.25&&t++<4000){ if(stop&&stop()) break; const d=Math.hypot(x-G.pos.x,z-G.pos.z),k=Math.min(1,d/.22); G.pad.x=(x-G.pos.x)/d*k; G.pad.z=(z-G.pos.z)/d*k; await step(); if(t%60==0) await sl() } G.pad.x=G.pad.z=0; return t<4000 }
 // ногами через ворота
 await go(4.4,4.4); await go(4.4,-4); await go(0,-8); await go(0,-16.2,()=>S.loc!=='town'); await until(()=>S.loc==='forest'&&!S.fade); log.push('лес: '+S.loc)
 if(S.loc==='forest'){ G.hero.hp=9999; for(const p of [[0,98],[-6,88],[1,78],[4,72],[4,54],[0,46],[5,35],[0,22],[-7,18],[-9,11],[-6,4],[0,2],[3,-10],[-3,-22],[0,-36],[0,-78],[-8,-86],[-22,-92],[-34,-92],[-36,-97.4]]) if(S.loc==='forest') await go(...p,()=>S.loc!=='forest'||S.panel) }
 await until(()=>S.panel?.id==='prep',500); log.push('сборы: '+S.panel?.id); await new Promise(r=>setTimeout(r,200)); document.querySelector('.go2 .cta')?.click(); await until(()=>S.loc==='dungeon'&&!S.fade); log.push('данж: '+S.loc); if(S.loc!=='dungeon') return {log,pos:[G.pos.x,G.pos.z]}
 log.push(G.W.theme); const W=G.W,D=W.D,N=46,T=2,X=c=>(c+.5)*T-N, cell=()=>[Math.floor((G.pos.x+N)/T),Math.floor((G.pos.z+N)/T)], walk=(x,y)=>{const v=D.g[y*N+x];return v&&v!==4&&(v!==2||W.doorOpen)}
 // точный путь по сетке 0.25 м с учётом декора
 const H=.25,sz=400,o=50, path=(to)=>{ const gx=v=>Math.round((v+o)/H), a=[gx(G.pos.x),gx(G.pos.z)], tx=X(to[0]),tz=X(to[1]), prev=new Map([[a[1]*sz+a[0],-1]]),q=[a]; let end=-1
  for(const [x,y] of q){ if(Math.hypot(x*H-o-tx,y*H-o-tz)<.3){end=y*sz+x;break} for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(y+d)*sz+x+c; if(!prev.has(k)&&!W.blocked((x+c)*H-o,(y+d)*H-o,.385)){prev.set(k,y*sz+x);q.push([x+c,y+d])}} }
  if(end<0) return null; const r=[]; for(let k=end;k!==-1;k=prev.get(k)) r.unshift([(k%sz)*H-o,((k/sz)|0)*H-o]); return r }
 const follow=async(to,stop)=>{ for(let t=0;t<40;t++){ const p=path(to); if(!p) return false; let ok=true; for(const [x,z] of p){ if(stop&&stop()) return true; let n=0; while(Math.hypot(G.pos.x-x,G.pos.z-z)>.06){ if(stop&&stop()) return true; const d=Math.hypot(x-G.pos.x,z-G.pos.z),k=Math.min(1,d/.216); G.pad.x=(x-G.pos.x)/d*k; G.pad.z=(z-G.pos.z)/d*k; const fight=S.battle||S.loot||S.roll; await step(); if(fight){ok=false} else if(++n>30){ok=false;break} } G.pad.x=G.pad.z=0; if(!ok) break } if(ok) return true } return false }
 const bossNoKey=path([D.boss.cx,D.boss.cy]); log.push('к боссу без ключа: '+(bossNoKey?'ПРОХОД ЕСТЬ!':'нет пути'))
 await follow([D.porch.x,D.porch.y]); G.pad.z=-1; for(let i=0;i<60;i++) await step(); G.pad.z=0; log.push('дверь без ключа открыта: '+W.doorOpen+', выход: '+W.triggers.length)
 await follow([D.key.x,D.key.y],()=>S.dungeon.key); log.push('ключ: '+S.dungeon?.key); if(!S.dungeon?.key) return {СТОП:log,pos:[G.pos.x,G.pos.z],key:W.keyPos,cell:cell(),blocked:W.blocked(G.pos.x,G.pos.z),battle:S.battle&&S.battle.phase,roll:S.roll,loot:!!S.loot,dead:S.dead,fade:S.fade,path:path([D.key.x,D.key.y])?.slice(0,6),chests:W.chests.map(c=>[c.x,c.z]),mobs:G.mobs.filter(m=>!m.dead).map(m=>[m.g.position.x.toFixed(1),m.g.position.z.toFixed(1)]).slice(0,4)}
 await follow([D.porch.x,D.porch.y]); await until(()=>W.doorOpen,50); log.push('дверь с ключом: '+W.doorOpen)
 await follow([D.boss.cx,D.boss.cy],()=>S.dungeon.boss); await until(()=>S.dungeon.boss&&!S.loot&&!S.battle,3000); log.push('босс: '+S.dungeon.boss+', порталов: '+W.triggers.length)
 const tr=W.triggers[0]; if(tr) await go(tr.x,tr.z,()=>S.loc!=='dungeon'); await until(()=>S.loc==='forest'&&!S.fade,3000); log.push('после выхода: '+S.loc)
 const inv=h.inv.map(i=>i.name); __game.dbg.tick(.04); return {log,kills:h.kills,bosses:h.bosses,inv:inv.length,leg:h.inv.filter(i=>i.rar===4).map(i=>i.name),lvl:h.lvl,saved:JSON.parse(localStorage.getItem('ashbones:hero')).inv.length}
}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for i in range(int(__import__("sys").argv[1]) if len(__import__("sys").argv)>1 else 3):
        c=b.new_context(viewport={'width':700,'height':500}); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERR',e.stack[:500]))
        pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.fill('#hero-name','Тест'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.wait_for_timeout(500)
        print(pg.evaluate(JS,None)); c.close()
