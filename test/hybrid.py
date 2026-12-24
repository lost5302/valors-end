# Гибрид и перерождение через звёздное небо: врата чужого созвездия, его приёмы, приёмы пары, смена класса без потерь. Нужен npx vite --port 5173
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); q=br.new_page(viewport={'width':1000,'height':700}); errs=[]; q.on('pageerror',lambda e:errs.append(e.stack[:400]))
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('form.create',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate'); q.wait_for_timeout(800)
    r=q.evaluate("""async()=>{const {G,S,dbg,act}=__game,T=await import('/src/game/stars.js'),R=await import('/src/game/rules.js'),SK=await import('/src/game/skills.js'),h=G.hero,o={};h.cls='warrior';h.lvl=3;h.tree=[];h.st.con=60
      o.рано=T.path(h,'ma0,0').length;h.lvl=12;const p=T.path(h,'ma0,0');o.путь=p.length;for(const id of p)T.light(h,id);o.врата=T.lit(h,'ma0,0');o.гибрид=SK.attuned(h).join('+')
      for(const id of [...T.path(h,'a:mage:arc')])T.light(h,id);for(const id of [...T.path(h,'a:hy4:hy_rune')])T.light(h,id)
      const names=R.actions(h,{ac:12,hp:20,max:20,run:10}).map(a=>a.id);o.приёмы=names.filter(n=>['arc','hy_rune'].includes(n)).join(',');o.посох=SK.canUse(h,'w_orb')||SK.canUse(h,'staff')
      // бой гибридным приёмом
      dbg.stop();G.fast=true;await __game.travel('town');for(const m of G.mobs)dbg.scene().remove(m.g);G.mobs.length=0;h.eq.weapon=R.makeItem(6,1,'sword');dbg.commit();G.pos.set(-.8,0,7);const m=dbg.spawn('wolf',3,.8,7);m.calm=0;dbg.battle(m);let used=0
      for(let t=0;t<2600&&!S.loot&&!S.dead;t++){h.hp=400;h.mp=60;dbg.tick(.04);if(S.battle?.phase==='player'&&!S.roll){G.force=[18,18];act(used++%2?'arc':'hy_rune')}await new Promise(r=>setTimeout(r))}
      o.бой=!!S.loot;__game.set({loot:null})
      // перерождение
      const need=T.REBIRTH-T.inSign(h,'mage');for(const n of T.NODES.values()){if(T.inSign(h,'mage')>=T.REBIRTH)break;if(n.cls==='mage'&&T.open(h,n.id))T.light(h,n.id)}
      const before=T.spent(h),sk=R.actions(h,{ac:12,hp:20,max:20,run:10}).length;o.можно=T.canReborn(h,'mage');o.стал=T.reborn(h,'mage')&&h.cls;dbg.commit()
      o.звёзд_до_после=[before,T.spent(h)];o.воин_открыт=SK.attuned(h).includes('warrior');o.меч=SK.canUse(h,h.eq.weapon.icon);o.приёмы_воина=R.actions(h,{ac:12,hp:20,max:20,run:10}).some(a=>a.id==='hy_rune');return o}""")
    print(r)
    assert r['рано']==0 and r['врата'] and r['приёмы']=='arc,hy_rune' and r['бой'] and r['стал']=='mage' and r['воин_открыт'] and r['меч'] and r['приёмы_воина'] and r['звёзд_до_после'][1]==r['звёзд_до_после'][0]-1
    q.evaluate("()=>__game.set({panel:{id:'stars'}})"); q.wait_for_timeout(2500); q.screenshot(path='/tmp/cs/sky1.png')
    wh=q.evaluate("()=>{const r=document.querySelector('.sky').getBoundingClientRect();return [r.width,r.height,innerWidth,innerHeight]}"); print('небо на всё окно',wh); assert wh[0]==wh[2] and wh[1]==wh[3]
    q.click('.skybar >> text=Всё небо'); q.wait_for_timeout(3500); q.screenshot(path='/tmp/cs/sky2.png')
    print('ошибок',len(errs),errs[:2]); assert not errs
