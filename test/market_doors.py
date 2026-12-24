# Нужен npx vite на 5173
# каждая дверь и прилавок достижимы ногами; вход-выход возвращает к той же двери; панели открываются
import sys,time
from playwright.sync_api import sync_playwright
class Game:
    def __init__(s,w=1280,h=760,q='?shot',**k):
        s.p=sync_playwright().start(); s.b=s.p.chromium.launch(executable_path='/usr/bin/google-chrome' if __import__('os').path.exists('/usr/bin/google-chrome') else None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        s.c=s.b.new_context(viewport={'width':w,'height':h},**k); s.q=s.c.new_page(); s.err=[]; s.q.on('pageerror',lambda e:s.err.append(str(e)[:600])); s.q.on('console',lambda m:m.type=='error' and s.err.append(m.text[:300]))
        s.q.goto('http://localhost:5173/'+q); s.q.wait_for_selector('#hero-name',timeout=60000); s.q.fill('#hero-name','Павло'); s.q.click('.go .skip'); s.q.wait_for_selector('.plate',timeout=60000)
        s.js("()=>{__game.dbg.stop();window.sim=(t,d=.05)=>{for(let i=0;i<t/d;i++)__game.dbg.tick(d)}}")
    def js(s,c,*a): return s.q.evaluate(c,*a)
    def garden(s,lvl=12):
        s.js("""async lvl=>{const g=__game,h=g.G.hero;h.lvl=lvl;h.field=1;h.garden={at:1};h.gold=9999;for(const k in h.st)h.st[k]+=4;h.pots.hp=20;g.G.fast=true;await g.travel('garden');g.G.fast=false;h.hp=999}""",lvl)
    def shot(s,n,sim=1.5):
        s.js("t=>{sim(t);__game.dbg.draw()}",sim); s.q.screenshot(path=f'/tmp/s/{n}.png')
    def at(s,x,z,n,sim=1.2): s.js("([x,z])=>{const G=__game.G;G.pos.set(x,0,z);for(const m of G.mobs)m.calm=99}",[x,z]); s.shot(n,sim)

g=Game(420,860,'?lan',is_mobile=True,has_touch=True,device_scale_factor=2); g.garden()
g.js("()=>{sim(9);const h=__game.G.hero;h.gold=99999;h.oils={blood:2};h.hp=50;h.inv=[]}")
r=g.js("""async()=>{const g=__game,G=g.G,out=[];const bfs=(W,sx,sz,tx,tz,r)=>{const S=.4;sx=Math.round(sx/S)*S;sz=Math.round(sz/S)*S;const k=(x,z)=>Math.round(x/S)+','+Math.round(z/S),seen=new Map([[k(sx,sz),null]]),q=[[sx,sz]];let i=0;while(i<q.length){const c=q[i++];if(Math.hypot(c[0]-tx,c[1]-tz)<r){const p=[c];let a=seen.get(k(...c));while(a){p.unshift(a);a=seen.get(k(...a))}return p}for(const [a,b] of [[S,0],[-S,0],[0,S],[0,-S]]){const n=[c[0]+a,c[1]+b];if(seen.has(k(...n))||W.blocked(n[0],n[1],.38)||W.triggers.some(t=>(t.x!==tx||t.z!==tz)&&(t.to||t.panel)&&Math.hypot(t.x-n[0],t.z-n[1])<t.r+.15&&Math.hypot(t.x-sx,t.z-sz)>t.r+.2)||Math.hypot(n[0]-tx,n[1]-tz)>95)continue;seen.set(k(...n),c);q.push(n)}}return null};
 G.pos.set(3,0,11);const doors=G.W.triggers.filter(t=>t.to?.startsWith('in_g_')).map(t=>[t.to,t.x,t.z]);out.push(doors.length);
 const walk=async p=>{for(const q of p){const dx=q[0]-G.pos.x,dz=q[1]-G.pos.z;for(let i=0;i<9;i++){const ex=q[0]-G.pos.x,ez=q[1]-G.pos.z,l=Math.hypot(ex,ez);if(l<.12)break;G.pad.x=ex/Math.max(l,.3);G.pad.z=ez/Math.max(l,.3);g.dbg.tick(.03)}if(g.S.fade||g.S.panel)break}G.pad.x=G.pad.z=0};const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const [id,x,z] of doors){for(const m of G.mobs)m.calm=1e9;const p=bfs(G.W,G.pos.x,G.pos.z,x,z,.5);if(!p){out.push('НЕТ ПУТИ '+id+' от '+g.S.loc+' '+G.pos.x.toFixed(1)+','+G.pos.z.toFixed(1)+' '+G.W.name);continue}await walk(p);for(let i=0;i<30&&g.S.loc!==id;i++){await wait(60);g.dbg.tick(.03)}if(g.S.loc!==id){out.push('НЕ ВОШЁЛ '+id+' '+g.S.loc+G.pos.x.toFixed(1)+','+G.pos.z.toFixed(1));continue}await wait(500);
  const W=G.W,pan=[];for(const t of W.triggers.filter(t=>t.panel)){const p2=bfs(W,G.pos.x,G.pos.z,t.x,t.z,.4);if(!p2){pan.push('X'+t.panel);continue}g.dbg.tick(.03);await walk(p2);for(let i=0;i<4;i++)g.dbg.tick(.03);await wait(60);pan.push((g.S.panel?.id===t.panel?'':'!')+t.panel);g.set({panel:null})}
  const T=W.triggers.find(t=>t.to==='garden'),b=bfs(W,G.pos.x,G.pos.z,T.x,T.z,.6);if(!b){out.push('НЕТ ВЫХОДА '+id);await g.travel('garden')}else{g.dbg.tick(.03);await walk(b);for(let i=0;i<30&&g.S.loc!=='garden';i++){await wait(60);g.dbg.tick(.03)}await wait(500)}out.push(id+':'+pan.join(',')+(g.S.loc==='garden'?'':' ЗАСТРЯЛ')+' назад '+Math.hypot(G.pos.x-x,G.pos.z-z).toFixed(1))}
 for(const t of G.W.triggers.filter(t=>t.panel)){const p=bfs(G.W,G.pos.x,G.pos.z,t.x,t.z,.4);out.push(t.panel+(p?' ok':' НЕТ ПУТИ'))}return out}""")

print(r)
assert r[0]==12 and not [x for x in r[1:] if 'НЕТ' in x or 'НЕ В' in x or 'ЗАСТРЯЛ' in x or 'X' in x or '!' in x], r
print('Рынок: все двери и прилавки открываются ногами')
