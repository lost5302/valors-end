# Обходит все окна и бои всех классов на телефоне и компьютере. Ищет: текст вылез за свою кнопку или строку, тексты налезли друг на друга,
# окно шире экрана, чужой стиль подцепился к кнопке приёма. Картинки: python3 test/ui_audit.py <папка>
import sys
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else None
CHECK='''()=>{const out=[],vis=e=>{const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.02},R=[],W=innerWidth,H=innerHeight;
 const root=document.querySelector('.app'),w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const p=n.parentElement;if(p.closest('.labels,.toasts,.fade,.sky canvas,option,.roll')||!p.checkVisibility?.({opacityProperty:true,visibilityProperty:true}))continue;const g=document.createRange();g.selectNodeContents(n);for(const r of g.getClientRects()){if(r.width<2||r.height<2)continue;
  // обрезано прокруткой — не считаем
  let c=p,hid=false;while(c&&c!==root){const s=getComputedStyle(c);if(/auto|scroll|hidden/.test(s.overflowY+s.overflowX)){const b=c.getBoundingClientRect();if(r.bottom>b.bottom+1||r.top<b.top-1||r.right>b.right+1)hid=s.overflow==='hidden'&&s.textOverflow!=='ellipsis'&&r.right>b.right+3?'cut':true}c=c.parentElement}
  if(hid==='cut')out.push('обрезан: '+t.slice(0,40));if(hid)continue;
  const top=document.elementFromPoint(Math.min(W-1,Math.max(0,r.left+r.width/2)),Math.min(H-1,Math.max(0,r.top+r.height/2)));if(top&&!(p.contains(top)||top.contains(p)))continue; // закрыт окном поверх
  const B=p.closest('button,.item,.slot,.flyer,.pocket,.root,.side,.meter div,.pile,.errand,.stats div');if(B){const b=B.getBoundingClientRect();if(r.right>b.right+2||r.left<b.left-2||r.bottom>b.bottom+3||r.top<b.top-3)if(!p.closest('.dot,.new,.uparrow'))out.push('вылез из '+(B.className||B.tagName)+': '+t.slice(0,40))}
  if(r.right>W+2||r.left<-2)out.push('за экраном: '+t.slice(0,40));R.push([r,t,p])}}
 for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const [a,s,p]=R[i],[b,t,q]=R[j];if(p===q)continue;const x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>4&&y>Math.min(a.height,b.height)*.4)out.push(`налез: «${s.slice(0,24)}» на «${t.slice(0,24)}»`)}
 for(const b of document.querySelectorAll('button')){const s=getComputedStyle(b.querySelector('span')||b);if(b.matches('.move')&&s.backgroundColor!=='rgba(0, 0, 0, 0)')out.push('чужой фон внутри приёма: '+b.innerText.slice(0,30));if(b.checkVisibility()&&b.scrollWidth>b.clientWidth+3&&!b.querySelector('.dot,.uparrow'))out.push('тесно в кнопке: '+b.innerText.replace(/\\s+/g,' ').slice(0,40))}
 return [...new Set(out)]}'''
SETUP='''async(cls)=>{const g=__game,R=await import('/src/game/rules.js'),L=await import('/src/game/loot.js'),K=await import('/src/game/skills.js'),S=await import('/src/game/stars.js'),h=g.G.hero;g.dbg.stop();h.cls=cls;h.lvl=24;h.gold=128450;h.bosses=14;h.kills=1240;h.perks=[];h.tree=K.SKILLS[cls].filter(x=>!x.base).map(x=>'a:'+cls+':'+x.id);h.st.int+=14;h.st.str+=14;h.st.dex+=14;h.st.wis+=14;h.st.con+=12;h.eq.weapon=R.makeItem(24,4,R.CLASSES[cls].weapon,'Морозного великана');h.eq.armor=R.makeItem(24,4,'armor','Морозного великана');h.eq.amulet=R.makeItem(24,3,'amulet');h.eq.cloak=L.build(L.recipe('king'),24,10);const WK=Object.keys((await import('/src/game/wear.js')).WEAR);h.inv=Array.from({length:26},(_,i)=>R.makeItem(1+i,i%5,i%2?WK[i*4]:undefined));h.eq.head=R.makeItem(24,4,'gm_witchhat','Морозного великана');h.eq.hands=R.makeItem(24,4,'gm_sewn','Морозного великана');h.eq.legs=R.makeItem(24,3,'gw_greaves');for(const m in L.MATS)L.add(h,m,7+m.length*9);h.slain=Object.fromEntries(Object.keys(L.LOOT).map((k,i)=>[k,i%4?i*13:0]));h.hp=R.derive(h).hp;h.mp=R.derive(h).mp;const F=await import('/src/game/fish.js'),J=await import('/src/game/journal.js');for(const f in F.FISH)if(f.length%3)L.add(h,'f_'+f,3+f.length*7);h.log={fish:Object.fromEntries([...Object.entries(F.FISH).filter(([k,f],i)=>i%3).map(([k,f])=>[k,[128,f.b]]),['boot',[4,0]]]),items:{},mats:{},ev:{walk:48230,fish:4812,crit:30},ach:Object.fromEntries(J.ACH.filter((a,i)=>i%2).map(a=>[a.id,1])),news:57};h.title='ball';h.rod=2;h.duels={w:12,l:9};h.clan={id:'c',name:'Северный ветер',tag:'СВР'};g.dbg.commit();for(let i=0;i<5;i++)g.dbg.tick(.04)}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); bad=0
    for nm,vp in (('телефон',(360,740)),('телефон боком',(800,380)),('компьютер',(1280,760))):
        c=b.new_context(viewport=dict(zip(('width','height'),vp)),has_touch=vp[0]<900,is_mobile=vp[0]<900,device_scale_factor=1); pg=c.new_page(); pg.on('pageerror',lambda e:print('ERR',e.stack[:500])); pg.goto('http://localhost:5173/'); pg.wait_for_selector('form.create',timeout=60000)
        def look(n):
            global bad
            pg.wait_for_timeout(230); r=pg.evaluate(CHECK); bad+=len(r)
            if r: print(nm,'|',n,'|',r[:7],len(r))
            if D: pg.screenshot(path=f'{D}/{nm[-5:].strip()}-{n}.png')
        for t in range(pg.locator('.steps button').count()): pg.locator('.steps button').nth(t).click(); look(f'создание {t}')
        pg.click('.steps >> text=Герой'); pg.fill('#hero-name','Константин Вели'); pg.click('.go .skip'); pg.wait_for_selector('.plate'); pg.evaluate(SETUP,'mage'); look('город')
        for pn in ('bag','hero','smith','alchemy','tavern','hearth','guild','clan','map','stars','post','craft','beasts','dummy','tackle','journal'):
            pg.evaluate("id=>__game.set({panel:{id}})",pn); look(pn)
            if pn=='bag': pg.locator('.mats button').first.click(); look('bag-материал'); pg.locator('.grid .slot').first.click(); look('bag-вещь')
            if pn=='craft':
                for t in range(5): pg.locator('.tabs button').nth(t).click(); look(f'craft{t}'); pg.locator('.recipes button').last.click(); look(f'craft{t}-рецепт'); pg.click('.row >> text=Назад')
            if pn=='journal':
                for t in range(5): pg.locator('.marks button').nth(t).click(); look(f'летопись{t}')
                pg.locator('.marks button').nth(1).click(); pg.select_option('#grp','done'); look('летопись-совершённые'); pg.select_option('#grp','war'); look('летопись-бои')
                pg.locator('.marks button').nth(2).click()
                for w in ('lake','town','lava','glow','junk'): pg.select_option('#wtr',w); pg.locator('.shelf button').nth(1).click(); look('рыба '+w)
                pg.locator('.marks button').nth(4).click()
                for t in range(7): pg.locator('.tabs.four button').nth(t).click(); pg.locator('.rack button').first.click(); look(f'снаряжение{t}')
            if pn=='beasts':
                for t in range(7): pg.select_option('#reg',str(t)); look(f'beasts{t}')
            if pn=='hero': pg.evaluate("()=>document.querySelector('.panel .body').scrollTo(0,700)"); look('hero-низ')
        pg.evaluate("()=>{const g=__game;g.set({panel:null});const f=g.G.W.folk.all[0];g.set({panel:{id:'talk',f}})}"); look('разговор'); pg.evaluate("()=>__game.set({panel:null})")
        pg.evaluate("async()=>{const R=await import('/src/game/rules.js');__game.set({loot:{title:'Победа: Орк-огнеслов',xp:340,gold:412,pot:'hp',level:25,star:1,rare:1,items:[__game.G.hero.inv[3],__game.G.hero.inv[9]],mats:[['bead',1],['feather',2],['tusk',4]]}})}"); look('добыча'); pg.evaluate("()=>__game.set({loot:null})")
        for cl in ('warrior','rogue','mage','priest','ranger'):
            pg.evaluate(SETUP,cl); pg.evaluate("()=>{const {G,dbg}=__game;G.pos.set(-.8,0,7);const m=dbg.spawn('orcsham',24,.8,7);dbg.battle(m);Object.assign(G.bs,{cd:{power:2},ward:80,rage:2,stealth:1,poison:2,fire:3,chill:1,burn:3,venom:2,bleed:3,mark:2,sunder:1,weak:1,slow:1});__game.set({battle:{...__game.S.battle,st:{...G.bs}}});for(let i=0;i<4;i++)dbg.tick(.04);dbg.draw()}")
            for q in ('.root.main >> nth=0','.root.magic'):
                if pg.locator(q).get_attribute('aria-expanded')!='true': pg.click(q)
                assert pg.locator('.moves .move').count()>1
                look(f'бой {cl} {"удар" if "nth" in q else "чары"}')
            if cl=='mage': pg.click('.root.potion'); look('бой лечение'); pg.click('.root.magic')
            pg.evaluate("()=>{const {G,dbg,S,set}=__game;for(const m of G.mobs)dbg.scene().remove(m.g);G.mobs.length=0;set({battle:null})}")
        for k in (1,0):
            pg.evaluate("async k=>{const T=await import('/src/game/trade.js'),h=__game.G.hero;h.inv[0].name='Легендарный клинок Морозного великана';const m={its:h.inv.slice(0,5),m:{wolfhide:120,forgeheart:3},g:125000};__game.set({trade:{q:'t'+k,st:'on',name:'Константин Вели',lvl:k?24:3,mine:m,theirs:m,ok:true,his:true,look:['orc',null]}})}",k); look(f'обмен {k}')
            pg.locator('.tabs button').nth(1).click(); look(f'обмен {k} материалы')
        pg.evaluate("()=>__game.set({trade:null,duel:{wait:'Константин Вели'}})"); look('вызов'); pg.evaluate("()=>__game.set({duel:null})")
        pg.evaluate("async()=>{const F=await import('/src/game/fish.js'),g=__game,w='glow';g.G.pos.set(0,0,3.4);const f=F.FISH.spyash,x=new F.Fight(f,g.G.hero);window.__f=x;g.set({fish:{st:'aim',w},panel:null})}"); look('рыбалка заброс'); pg.evaluate("()=>__game.set({fish:{st:'wait',w:'glow'}})"); look('рыбалка ждём'); pg.evaluate("()=>{__f.leap={t:.9};__f.half=9;__game.set({fish:{st:'fight',w:'glow',fight:__f}})}"); look('рыбалка борьба')
        pg.evaluate("()=>__game.set({fish:{st:'done',w:'glow',got:{id:'zolot',cm:26,first:true,perfect:true,xp:340,gold:60,level:25,chest:{gold:251,mat:['wolfhide',3],it:__game.G.hero.inv[4]}}}})"); look('улов'); pg.evaluate("()=>__game.set({fish:{st:'done',w:'glow',lost:'spyash'}})"); look('сорвалась'); pg.evaluate("()=>__game.set({fish:null})")
        # вторая земля: сборы, уход, находка, камни, карта, разговоры
        pg.evaluate("async()=>{const g=__game;g.G.fast=true;g.G.hero.field=1;await g.travel('field');g.G.mobs.forEach(m=>m.calm=99);for(let i=0;i<20;i++)g.dbg.tick(.04)}"); look('поле')
        for d in ('forest','castle','deep'):
            for lv in (3,24): pg.evaluate("([d,l])=>{__game.G.hero.lvl=l;__game.set({panel:{id:'prep',d}})}",[d,lv]); look(f'сборы {d} {lv}'); pg.evaluate("()=>document.querySelector('.panel .body').scrollTo(0,9999)"); look(f'сборы {d} {lv} низ'); pg.evaluate("()=>__game.set({panel:null})")
        for q in ("{id:'leave'}","{id:'look',title:'Камень с надписью',text:'Здесь лежит тот, кто просил не писать имени.',it:__game.G.hero.inv[2],note:'Ещё две могилы в поле.'}","{id:'way',at:'camp'}","{id:'map'}"): pg.evaluate("()=>{__game.G.hero.way=__game.G.hero.way2=1;__game.set({panel:%s})}"%q); look('поле '+q[5:9])
        for i in range(pg.evaluate("()=>__game.G.W.folk.all.length")): pg.evaluate("i=>__game.set({panel:{id:'talk',f:__game.G.W.folk.all[i]}})",i); look(f'поле разговор {i}')
        pg.evaluate("()=>__game.set({panel:null,cine:{n:3,i:1,who:'Азарг, последний дракон',say:'Ещё один с железкой. Я видел многих. Имена помню все. Это моё проклятие: драконы не умеют забывать.'}})"); look('сцена'); pg.evaluate("()=>__game.set({cine:null})")
        # деревня
        pg.evaluate("async()=>{const g=__game;g.G.fast=true;g.G.road={uid:'demo',demo:1,name:'Пробный участок'};await g.travel('village');for(let i=0;i<40;i++)g.dbg.tick(.04)}"); look('деревня')
        pg.evaluate("()=>__game.set({panel:{id:'hall'}})"); look('ратуша'); pg.evaluate("()=>__game.set({panel:{id:'army'}})"); look('казарма'); pg.click('.tabs button >> nth=1'); look('вылазки'); pg.locator('.raids button').last.click(); look('сбор'); pg.evaluate("()=>__game.set({panel:null,build:{mode:'menu'}})")
        for t in range(5): pg.locator('.tabs button').nth(t).click(); look(f'стройка{t}')
        for m in ("{mode:'put',id:'manor',rot:0}","{mode:'path',path:5,pen:true}","{mode:'pick'}"): pg.evaluate("()=>{__game.set({build:%s});for(let i=0;i<4;i++)__game.dbg.tick(.04)}"%m); look('плашка '+m[7:11])
        c.close()
    print('замечаний:',bad)
