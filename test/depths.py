# Поле: до каждого входа в пещеру, сундука, находки, странности и жителя можно дойти пешком от перевала; из зала пещеры есть выход. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':900,'height':600}); q.on('pageerror',lambda e:print('ERR',e.stack[:500]))
    q.goto('http://localhost:5173/'); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate'); q.wait_for_timeout(1000)
    q.evaluate("()=>{__game.G.hero.lvl=8;__game.G.hero.field=1;return __game.travel('field')}"); q.wait_for_function("()=>__game.S.loc==='field'&&!__game.S.fade",timeout=90000)
    r=q.evaluate("""()=>{const W=__game.G.W,S=.5,X0=-101,Z0=-98,NX=410,NZ=400,seen=new Uint8Array(NX*NZ),Q=[],k=(x,z)=>Math.round((z-Z0)/S)*NX+Math.round((x-X0)/S)
      const go=(x,z)=>{const i=k(x,z);if(seen[i])return;seen[i]=1;Q.push(i)};go(-94,66)
      for(let h=0;h<Q.length;h++){const i=Q[h],x=X0+(i%NX)*S,z=Z0+Math.floor(i/NX)*S;for(const [dx,dz] of [[S,0],[-S,0],[0,S],[0,-S]]){const X=x+dx,Z=z+dz;if(X<X0||Z<Z0||Z>Z0+(NZ-1)*S||X>X0+(NX-1)*S||W.blocked(X,Z,.38))continue;go(X,Z)}}
      const near=(x,z,R)=>{for(let a=-R;a<=R;a+=S)for(let b=-R;b<=R;b+=S){const X=x+a,Z=z+b;if(X<X0||Z<Z0||Z>Z0+(NZ-1)*S)continue;if(seen[k(X,Z)])return true}return false}
      const miss=[];for(const t of W.triggers.filter(t=>t.cave))if(!near(t.x,t.z,.8))miss.push('вход '+t.cave)
      for(const c of W.chests)if(c.z<100&&!near(c.x,c.z,1.2))miss.push('сундук '+c.id+' '+c.x.toFixed(0)+','+c.z.toFixed(0))
      for(const f of W.finds)if(!near(f.x,f.z,f.r))miss.push('находка '+f.ev+' '+f.x.toFixed(0)+','+f.z.toFixed(0))
      for(const l of W.looks)if(!near(l.x,l.z,l.r))miss.push('странность '+l.id)
      for(const s of W.folk.all)if(!near(s.pos.x,s.pos.z,2))miss.push('житель '+s.p.id)
      // залы: от входа до хозяина, сундука и выхода
      const halls=W.triggers.filter(t=>t.cave).map(t=>{const [x,z]=t.warp;return [!W.blocked(x,z,.38),!W.blocked(x,z+1.6,.38)]}).filter(v=>!v[0]||!v[1]).length
      // внутри каждой пещеры: от входа пешком до хозяина, свиты, сундука и выхода
      const inner=[];W.triggers.filter(t=>t.cave).forEach(t=>{const [sx,sz]=t.warp,seen2=new Set(),Q2=[[sx,sz]],key=(x,z)=>Math.round(x*2)+','+Math.round(z*2);seen2.add(key(sx,sz))
        for(let h=0;h<Q2.length&&h<20000;h++){const [x,z]=Q2[h];for(const [dx,dz] of [[S,0],[-S,0],[0,S],[0,-S]]){const X=x+dx,Z=z+dz,kk=key(X,Z);if(seen2.has(kk)||Math.abs(X-sx)>21||Math.abs(Z-sz+12)>18||W.blocked(X,Z,.38))continue;seen2.add(kk);Q2.push([X,Z])}}
        const ok=(x,z,R)=>{for(let a=-R;a<=R;a+=S)for(let b=-R;b<=R;b+=S)if(seen2.has(key(x+a,z+b)))return true;return false}
        const hx=sx,hz=sz-12;for(const m of W.spawns.filter(m=>Math.abs(m.x-hx)<20&&Math.abs(m.z-hz)<17))if(!ok(m.x,m.z,1.6))inner.push(t.cave+' враг '+m.kind)
        for(const c of W.chests.filter(c=>Math.abs(c.x-hx)<20&&Math.abs(c.z-hz)<17))if(!ok(c.x,c.z,1.2))inner.push(t.cave+' сундук')
        if(!ok(hx,hz+13.8,1))inner.push(t.cave+' выход');inner.push(t.cave+':'+Q2.length)})
      miss.push(...inner.filter(s=>!s.includes(':')));
      return {пещеры:inner.filter(s=>s.includes(':')).join(' '),доступно_клеток:Q.length,недоступно:miss,залы_с_ошибкой:halls}}""")
    print(r); assert not r['недоступно'] and not r['залы_с_ошибкой'], r
