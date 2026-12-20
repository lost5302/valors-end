# Физическая проходимость: заливка с шагом 0.25 м с учётом колонн, сундуков и стен (радиус героя 0.38).
import sys
from playwright.sync_api import sync_playwright
JS='''async(n)=>{ const {buildDungeon}=await import('/src/game/dungeon3d.js'),{THEME_IDS}=await import('/src/game/themes.js'); const bad=[]
 for(let t=0;t<n;t++){ const W=buildDungeon(3,THEME_IDS[t%6]),D=W.D,H=.25,sz=400,o=50,run=()=>{const s=new Uint8Array(sz*sz),q=[],put=(i,j)=>{const k=j*sz+i;if(!s[k]&&!W.blocked(i*H-o,j*H-o)){s[k]=1;q.push([i,j])}};put(Math.round((W.spawn[0]+o)/H),Math.round((W.spawn[1]+o)/H));for(const [i,j] of q){put(i+1,j);put(i-1,j);put(i,j+1);put(i,j-1)}return (x,z,r)=>{for(let i=-Math.ceil(r/H);i<=r/H;i++)for(let j=-Math.ceil(r/H);j<=r/H;j++)if(Math.hypot(i,j)*H<r&&s[(Math.round((z+o)/H)+j)*sz+Math.round((x+o)/H)+i])return true;return false}}
  let r=run(); const e=[]; if(!r(...W.keyPos,.9))e.push('ключ'); if(!r(W.doorPos[0],W.doorPos[1],1.1))e.push('дверь'); if(r(...W.bossPos,2))e.push('босс без ключа!'); W.chests.forEach(c=>{if(!r(c.x,c.z,1.2))e.push('сундук')}); W.doorOpen=true; r=run(); if(!r(...W.bossPos,.5))e.push('босс'); W.openExit(); const x=W.triggers[0]; if(!r(x.x,x.z,.9))e.push('выход'); if(e.length)bad.push(W.theme+': '+e.join()); W.dispose(); if(t%10==0)await new Promise(f=>setTimeout(f,0)) }
 return {проверено:n,плохих:bad.length,bad:bad.slice(0,8)} }'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':300,'height':200}); pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=30000); pg.evaluate('__game.dbg.stop()')
    print(pg.evaluate(JS,int(sys.argv[1]) if len(sys.argv)>1 else 150))
