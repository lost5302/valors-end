# Онлайн целиком: собранный сайт, подставной Supabase с живым каналом, два игрока в разных браузерах, обновление на лету.
# Запуск: python3 test/online.py (сам собирает сайт)
import json, base64, time, os, subprocess, threading, http.server
from playwright.sync_api import sync_playwright
ENV={**os.environ,'VITE_SUPABASE_URL':'http://sb.test','VITE_SUPABASE_ANON_KEY':'k','VITE_DEBUG':'1','VITE_UPDATE_SEC':'3'}; OUT='/tmp/online'
def build(): subprocess.run(['npx','vite','build','--mode',os.environ.get('MODE_','production'),'--outDir',OUT,'--emptyOutDir'],env=ENV,check=True,capture_output=True)
build(); 
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=OUT,**k)
    def log_message(s,*a): pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',5175),Q).serve_forever,daemon=True).start()
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
def user(n): return {'id':f'{n}1111111-1111-4111-8111-111111111111','email':f'p{n}@b.c','aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
def sess(n):
    e=int(time.time())+3600; return {'access_token':b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':user(n)['id'],'exp':e})+'.x','token_type':'bearer','expires_in':3600,'expires_at':e,'refresh_token':'r','user':user(n)}
saves={}; socks=[]; sent=[0]
def server(n):
    def f(rt):
        r=rt.request; p=r.url.split('sb.test')[1]; h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
        out=lambda o,s=200: rt.fulfill(status=s,headers=h,content_type='application/json',body=json.dumps(o))
        if r.method=='OPTIONS': return rt.fulfill(status=200,headers=h)
        if '/signup' in p or '/token' in p: return out(sess(n)) # подтверждение почты выключено: сразу сессия
        if '/user' in p: return out(user(n))
        if 'save_character' in p: saves[n]=r.post_data_json['p_data']; return out(None)
        if '/characters' in p: return out([{'data':saves[n]}] if n in saves else [])
        return out([])
    return f
def ws(w): # протокол Phoenix 2.0: [join_ref, ref, topic, event, payload]
    me={'w':w,'t':set()}; socks.append(me)
    def cast(t,p):
        sent[0]+=1
        for o in socks:
            if o is not me and t in o['t']:
                try: o['w'].send(json.dumps([None,None,t,'broadcast',p]))
                except Exception: pass
    def msg(m):
        if os.environ.get('V'): print('WS',str(m)[:260])
        if isinstance(m,bytes): # рассылка: [3, длины join_ref, ref, topic, event, meta, кодировка] + строки + тело
            L=m[1:6]; i=7; f=[]
            for n in L: f.append(m[i:i+n].decode()); i+=n
            return cast(f[2],{'type':'broadcast','event':f[3],'payload':json.loads(m[i:])})
        j,r,t,e,p=json.loads(m)
        if e in('phx_join','heartbeat','phx_leave','access_token'):
            if e=='phx_join': me['t'].add(t)
            if e=='phx_leave': me['t'].discard(t)
            w.send(json.dumps([j,r,t,'phx_reply',{'status':'ok','response':{'postgres_changes':[]} if e=='phx_join' else {}}])); return
        if e=='broadcast': cast(t,p)
    w.on_message(msg)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def page(n,name):
        c=b.new_context(viewport={'width':480,'height':640}); q=c.new_page(); q.on('pageerror',lambda e:print('ERR',n,e.stack[:400])); c.route('**/*sb.test/**',server(n)); c.route_web_socket(lambda u:'sb.test' in u,ws); q.goto('http://localhost:5175/'); q.wait_for_selector('.go .cta',timeout=40000)
        q.fill('#hero-name',name); q.click('text=Регистрация по почте'); q.fill('#em',f'p{n}@b.c'); q.fill('#pw','password1'); q.click('.auth .cta'); q.wait_for_selector('.plate',timeout=30000); q.evaluate("()=>{__game.set({gfx:'low'});window.__old=1}"); return q
    a=page(1,'Павло'); d=page(2,'Друг'); near="n=>[...__game.G.peers.values()].some(e=>e.p.n===n)"
    a.wait_for_function(near,arg='Друг',timeout=30000); d.wait_for_function(near,arg='Павло',timeout=30000); print('в городе видят друг друга: да')
    for q in (a,d): q.evaluate("()=>{__game.travel('forest')}")
    for q in (a,d): q.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade",timeout=40000)
    a.evaluate("()=>{const g=__game.G;g.pos.x+=1.5;for(const m of g.mobs)m.calm=999}"); a.wait_for_function(near,arg='Друг',timeout=30000); print('в лесу видят друг друга: да, сообщений',sent[0])
    # группа: позвать соседа, уйти в другое место и всё равно видеть друг друга, пережить обновление
    d.evaluate("()=>{for(const m of __game.G.mobs)m.calm=999}"); a.click('.partybtn',timeout=20000); d.click('.pask .cta',timeout=20000)
    for q in (a,d): q.wait_for_selector('.squad li:not(.away)',timeout=20000)
    d.evaluate("()=>{__game.travel('town')}"); a.wait_for_selector('.squad li:not(.away) small:has-text("Город")',timeout=30000); a.wait_for_timeout(9000); print('в группе из разных мест:',a.inner_text('.squad').replace('\n',' '),'|',d.inner_text('.squad').replace('\n',' '))
    d.evaluate("()=>__game.set({panel:{id:'party'}})"); d.click('text=К другу'); d.wait_for_function("()=>__game.S.loc==='forest'&&!__game.S.fade",timeout=40000); d.wait_for_function(near,arg='Павло',timeout=30000); print('прыгнул к другу: да')
    # общий бой через настоящий канал: друг входит сам, оба ходят, победа у обоих
    for q in (a,d): q.evaluate("()=>{const g=__game.G;g.fast=true;g.hero.lvl=6;g.hero.hp=80;window.__calm=setInterval(()=>g.mobs.forEach(m=>m.calm=9),200)}")
    a.evaluate("()=>{const {G,dbg}=__game;dbg.battle(dbg.spawn('wolf',2,G.pos.x+1.2,G.pos.z+.6))}"); d.wait_for_function("()=>__game.S.battle?.co&&__game.S.battle.ros?.length===2",timeout=30000)
    for q in (a,d): q.evaluate("()=>{window.__n=0;window.__b=setInterval(()=>{const b=__game.S.battle;__game.G.hero.hp=Math.max(__game.G.hero.hp,60);if(b?.phase==='player'&&!__game.S.roll){window.__n++;__game.act('hit')}},40)}")
    for q in (a,d): q.wait_for_function("()=>!!__game.S.loot",timeout=90000)
    print('общий бой: добыча у обоих, ходов',[q.evaluate("()=>{clearInterval(window.__b);clearInterval(window.__calm);__game.G.fast=false;__game.set({loot:null});return window.__n}") for q in (a,d)],'сообщений всего',sent[0])
    pos=a.evaluate("()=>[__game.G.pos.x,__game.G.pos.z,__game.G.hero.id]"); d.evaluate("()=>__game.set({panel:{id:'bag'}})"); build(); t=time.time()
    a.wait_for_function("()=>!window.__old&&window.__game?.S.screen==='game'&&__game.S.loc==='forest'&&!__game.S.fade",timeout=90000); a.wait_for_timeout(600); n=a.evaluate("()=>[__game.G.pos.x,__game.G.pos.z,__game.G.hero.id]"); print('обновился сам за',round(time.time()-t),'с; то же место и герой:',abs(n[0]-pos[0])+abs(n[1]-pos[1])<.5 and n[2]==pos[2])
    a.wait_for_selector('.squad li:not(.away)',timeout=20000); print('после обновления группа на месте: да')
    print('друг с открытым рюкзаком не прерван:',d.evaluate('()=>!!window.__old')); d.evaluate("()=>__game.set({panel:null})"); d.wait_for_function("()=>!window.__old&&window.__game?.S.screen==='game'&&__game.S.loc==='forest'&&!__game.S.fade",timeout=90000); print('закрыл рюкзак и обновился: да')
    a.wait_for_function(near,arg='Друг',timeout=40000); print('после обновления снова вместе: да'); a.wait_for_timeout(8000); print('лишних перезапусков нет:',a.evaluate("()=>{const k=window.__once;window.__once=1;return performance.now()>8000}"))
    # регистрация без имени героя: игра подсказывает следующий шаг, герой потом сохраняется; выход не оставляет героев в браузере
    c=b.new_context(viewport={'width':390,'height':760},has_touch=True,is_mobile=True); q=c.new_page(); c.route('**/*sb.test/**',server(3)); c.route_web_socket(lambda u:'sb.test' in u,ws); q.goto('http://localhost:5175/'); q.wait_for_selector('.go .cta',timeout=40000)
    q.click('text=Регистрация по почте'); q.fill('#em','p3@b.c'); q.fill('#pw','password1'); q.click('.auth .cta'); q.wait_for_selector('.hello',timeout=20000); q.wait_for_timeout(500); q.screenshot(path='/tmp/hello.png'); print('без имени:',q.inner_text('.hello'),'| видно:',q.locator('.hello').evaluate('e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}'))
    q.fill('#hero-name','Новичок'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=30000); q.wait_for_timeout(2500); print('герой в облаке:',saves[3]['name'])
    q.evaluate("()=>localStorage.setItem('probe','1')"); q.reload(); q.wait_for_selector('.heroes',timeout=40000); q.click('text=Выйти из аккаунта'); q.wait_for_selector('#hero-name',timeout=40000); print('после выхода в браузере героев нет:',q.evaluate("()=>!['hero','alts','draft'].some(k=>localStorage.getItem('ashbones:'+k))"))
