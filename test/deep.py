# Глубинная рыбалка порта: автопилот ловит цепочку честными стрелками, поднимается, сдаёт заказ, верши, записки, крючок без рыбы. Нужен npx vite --port 5173
import sys
from playwright.sync_api import sync_playwright
BOT="""async([want,gear,maxT])=>{const {G,S,set}=__game,v0=DV.dive(),lag=[];let t=0,bites=0;for(;t<maxT;t+=.04){const v=DV.dive();if(!v||S.dive.st==='done')break;G.pad.x=G.pad.z=0;
 if(v.st==='bite'){if(v.bt<v.bt0-.32){DV.act('hit');bites++}}
 else if(v.st==='tug'){lag.push(v.tug.dir);const d=lag.length>7?lag[lag.length-7]:0;G.pad.x=-d}
 else{lag.length=0;const go=v.chain.length>=want||v.hp<=1||v.fuel<8;if(go&&!v.rise)DV.act('rise');
  if(v.sh&&v.sh.t<0)G.pad.x=v.sh.s>0?(v.x<0?1:-1):(v.x>0?-1:1);
  if(!go){let b=null,m=1e9;for(const f of v.fish){if(!D.takes(v.tier,f.t)||f.st==='flee'||f.cd>.5)continue;const d=Math.hypot((f.x-v.x)*1.2,f.y-v.y)+(f.y>v.y+3?14:0);if(-f.y<v.depthM-1&&d<m){m=d;b=f}}
   let x=b?b.x-v.x:0,z=b?-(b.y-v.y):1;for(const j of v.jelly){const p=j.g.position,dx=v.x-p.x,dy=v.y-p.y;if(Math.hypot(dx,dy)<3){x+=dx*2;z-=dy*1.5}}const l=Math.hypot(x,z)||1,k=m<4.4?.12:.85;G.pad.x=x/l*k;G.pad.z=z/l*k}}
 G.sea.tick(.04);if(Math.round(t*25)%10===0)await new Promise(r=>setTimeout(r,0))}
 G.pad.x=G.pad.z=0;const s=S.dive;return {t:Math.round(t),st:s?.st,got:s?.got&&[s.got.id,s.got.cm,s.got.chain,s.got.bites,s.got.xp],snap:s?.snap,deep:s?.deep,bites,hp:s?.hp}}"""
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':420,'height':760}); err=[]; q.on('pageerror',lambda e:err.append(e.stack[:600])); q.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and err.append(m.text[:300]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000); js=lambda c,*a:q.evaluate(c,*a)
    js("""async()=>{const g=__game,h=g.G.hero;g.dbg.stop();h.lvl=14;h.gold=20000;h.intro=9;h.field=1;h.garden={at:1,end:'spare'};h.sea={port:1};h.seen=['port'];window.W=ms=>new Promise(r=>setTimeout(r,ms));window.DV=await import('/src/sea/dive.js');window.D=await import('/src/sea/deep.js');window.TL=await import('/src/game/tales.js');g.G.fast=true;await g.travel('port');g.G.fast=false;g.G.pos.set(0,0,-20);for(let i=0;i<30;i++)g.dbg.tick(.05)}""")
    q.wait_for_selector('.fishbtn',timeout=8000); q.click('.fishbtn'); q.wait_for_selector('.dive',timeout=5000); print('кнопка открывает глубину')
    # начальные снасти: пять спусков
    res=[]
    for i in range(6):
        if i: js("()=>{DV.close();DV.open({})}")
        res.append(js(BOT,[2 if i<3 else 3,0,170])); print('простые снасти',res[-1])
    assert all(r['st']=='done' for r in res); ok=[r for r in res if r['got'] and r['got'][1]]; assert len(ok)>=4 and max(len(r['got'][2]) for r in ok)>=2,res
    # лучшие снасти, история Клима
    js("()=>{const h=__game.G.hero;h.sea.gear={reel:3,lamp:3,line:3};TL.start(h,'s_deep')}"); res=[]
    for i in range(5): js("()=>{DV.close();DV.open({})}"); res.append(js(BOT,[4,3,260])); print('лучшие снасти',res[-1])
    ok=[r for r in res if r['got'] and r['got'][1]]; assert len(ok)>=3 and max(len(r['got'][2]) for r in ok)>=3,res
    print(js("()=>{const h=__game.G.hero;return [h.tales.s_deep,h.sea,Object.keys(h.log.fish).length]}"))
    # все записки, сундуки и планктон достижимы: точки не внутри препятствий
    print(js("()=>{DV.close();DV.open({});const v=DV.dive(),bad=v.loot.filter(l=>v.ob.some(([x,y,w,h])=>Math.abs(l.x-x)<w+.2&&Math.abs(l.y-y)<h+.2)||Math.abs(l.x)>9);return bad.map(l=>[l.k,l.i])}"))
    # записки собираются, обрыв лески и пустой крючок с бантиком
    r=js("""async()=>{const {G,S}=__game,h=G.hero;h.tales.s_deep={i:2,k:0,seen:[]};DV.close();DV.open({});const v=DV.dive();for(const l of v.loot.filter(l=>l.k==='note').slice(0,3)){v.inv=9;v.x=l.x;v.y=l.y;G.sea.tick(.04)}const n=TL.state(h,'s_deep');v.saw=1;v.chain=[];v.bait='';v.tier=0;v.y=-1;v.st='dive';v.T=5;v.rise=1;for(let i=0;i<30;i++)G.sea?.tick(.04);const b=S.dive.got?.id;DV.close();DV.open({});const w=DV.dive();w.hp=1;w.T=3;w.y=-24;G.sea.tick(.04);w.x=w.jelly[0].g.position.x;for(let i=0;i<300&&S.dive.st!=='done';i++){w.y=w.jelly[0].g.position.y;w.x=w.jelly[0].g.position.x;w.st='dive';G.sea.tick(.04)}return [n,b,S.dive.snap]}"""); print(r); assert r==['full','bow',True],r
    # снасти, верши, заказ
    r=js("""async()=>{const {G,S,set}=__game,h=G.hero;DV.close();await W(50);h.sea.gear={};set({panel:{id:'pklim'}});await W(80);const b=t=>[...document.querySelectorAll('.panel button')].find(b=>b.textContent.includes(t)&&!b.disabled);document.querySelector('.panel .item .cta').click();b('Поставить').click();await W(50);const a=[h.sea.gear.reel,h.sea.pots.length];h.sea.pots[0].t=0;__game.dbg.commit();set({panel:null});await W(30);set({panel:{id:'pklim'}});await W(60);b('Достать').click();await W(30);set({panel:null});return [...a,h.sea.pots.length,!!G.sea,S.loc]}"""); print(r); assert r==[1,1,0,False,'port'],r
    print('ошибки',err); assert not err; print('Глубина: ок')
