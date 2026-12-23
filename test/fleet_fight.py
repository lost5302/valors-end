# Море на всех: чудища с другом у пушек, помощь соседу, пропавший капитан. Начало берёт из fleet.py.
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fleet.py')).read()
head=src.split("    # 1. незнакомец")[0]
body='''
    pid=a.evaluate("()=>PT.create()")
    for q in (b,s): q.evaluate("k=>PT.join(k)",pid)
    w(a,"()=>S.party?.list.length===2"); s.evaluate("()=>SEA.depart()"); w(s,"()=>S.sea&&!S.sea.cine&&V().mode==='helm'")
    a.evaluate("()=>void FL.sail()"); w(b,"()=>S.sea&&!S.sea.cine&&V().mode==='deck'&&!!V().guest"); w(a,"()=>V().fleet.crew()===1&&!S.sea.cine&&V().mode==='helm'")
    def snap(n,*Q):
        for q in Q: q.evaluate("()=>{__game.set({toasts:[]});__game.dbg.seaDraw()}"); q.wait_for_timeout(200); q.evaluate("()=>__game.dbg.seaDraw()"); q.screenshot(path=f'/tmp/s/{n}_{"abs"[[a,b,s].index(q)]}.png')
    for k in ('kraken','serpent'):
        a.evaluate("k=>{const p=V().p,q=k==='kraken'?D.KRAKEN:D.SERPENT;Object.assign(p,{x:q[0],z:q[1]+50,yaw:0,v:0,sail:0});window.wild=1;V().fm.F.peace=0;window.__h=setInterval(()=>{if(V())V().p.hp=Math.max(V().p.hp,V().p.max*.6)},200)}",k); a.wait_for_timeout(4000); print(k,a.evaluate("()=>JSON.stringify([window.wild,V().T,V().fm.F.peace,V().fm.F.busy,V().mode,!!V().fm.F.mon,V().p.x,V().p.z,__game.G.hero.sea.kraken,V().fm.F.t,S.sea.cine,S.panel])")); w(a,"()=>!!V().fm.F.mon",8000); a.evaluate("()=>{window.wild=0}"); w(b,"()=>V().fm.F.mon&&S.sea.act?.t==='К пушкам'"); b.evaluate("()=>SEA.press('act',true)"); w(b,"()=>V().mode==='guns'"); h0=a.evaluate("()=>V().fm.F.mon.hp"); b.evaluate("()=>{window.__f=setInterval(()=>{const v=V();if(!v||v.mode!=='guns')return;if(v.reload<=0&&!v.hold)SEA.press('fire',true);else if(v.hold&&v.aim>.7)SEA.press('fire',false)},60)}"); a.wait_for_timeout(9000); snap('mo_'+k,a,b); w(a,"h=>V().fm.F.mon.hp<h-2",60000,h0); print(k,h0,'→',a.evaluate("()=>V().fm.F.mon.hp"),'у гостя',b.evaluate("()=>V().fm.F.mon.hp")); g0=b.evaluate("()=>__game.G.hero.gold"); b.evaluate("()=>clearInterval(__f)")
        a.evaluate("()=>{const M=V().fm.F.mon;M.wound(9999)}"); 
        if k=='serpent': w(a,"()=>S.sea.choice"); a.evaluate("()=>SEA.pick('end')")
        w(a,"()=>!V().fm.F.mon&&!V().fm.F.busy"); w(b,"()=>!V().fm.F.mon"); b.wait_for_timeout(1500); print('  гостю:',b.evaluate("()=>__game.G.hero.gold")-g0,b.evaluate("k=>[__game.G.hero.sea[k],__game.G.hero.sea.tro]",k)); w(b,"()=>V().mode==='deck'")
    # дальние воды: за старым краем карты корабли стоят там же, на палубе наёмники капитана
    for q,x in ((a,1150),(s,1185)): q.evaluate("x=>{Object.assign(V().p,{x,z:-2150,v:0,sail:0})}",x)
    a.wait_for_timeout(5000); r=b.evaluate("()=>[V().p.x,V().p.z,Object.keys(V().crew).filter(k=>/^h/.test(k)||!!0),Object.keys(V().crew).length]"); print('  дальние воды у гостя:',r,'у капитана на палубе',a.evaluate("()=>Object.keys(V().crew).length")); assert abs(r[0]-1150)<30 and abs(r[1]+2150)<30
    # помощь на своём корабле
    a.evaluate("()=>{const v=V(),p=v.p;Object.assign(p,{x:0,z:-520,yaw:0});v.fm.fight(v.fm.spawn('corsair',[42,-520]))}"); s.evaluate("()=>{Object.assign(V().p,{x:80,z:-500,yaw:0,sail:1})}"); w(s,"()=>/Помочь/.test(S.sea.act?.t||'')"); snap('he',s); s.evaluate("()=>SEA.press('act',true)"); w(s,"()=>V().fight&&V().e?.net"); h0=a.evaluate("()=>V().e.hp"); s.evaluate("()=>{window.__f=setInterval(()=>{const v=V();if(!v)return;v.p.hp=v.p.max;if(v.reload<=0&&!v.hold)SEA.press('fire',true);else if(v.hold&&v.aim>.7)SEA.press('fire',false)},60)}"); w(a,"h=>V().e.hp<h-3",90000,h0); snap('he2',s,b); print('помощь:',h0,'→',a.evaluate("()=>V().e.hp")); a.evaluate("()=>{V().e.hp=0}"); w(a,"()=>S.sea.choice"); g=s.evaluate("()=>__game.G.hero.gold"); a.evaluate("()=>SEA.pick('sink')"); w(s,"()=>!V().fight"); s.wait_for_timeout(5000); print('помощнику золото',s.evaluate("()=>__game.G.hero.gold")-g)
    # капитан пропал
    a.close(); w(b,"()=>S.loc==='port'&&!S.sea",60000); print('капитан пропал: гость без корабля в порту'); print('ошибки',errs)
'''
body=body.replace('''w(b,"()=>V().fm.F.mon&&S.sea.act?.t==='К пушкам'")''','''b.wait_for_timeout(5000); print(a.evaluate("()=>JSON.stringify([V().T,V().fm.F.busy,V().mode,V().fm.F.mon?.name,V().p.x,V().p.z,S.sea.cine])"),b.evaluate("()=>JSON.stringify([V().T,V().fm.F.busy,V().mode,V().fm.F.mon?.name,V().fight,V().free,S.sea,V().pos])")); w(b,"()=>V().fm.F.mon&&S.sea.act?.t==='К пушкам'",15000)'''); exec(compile(head+body,'fl2','exec'))
