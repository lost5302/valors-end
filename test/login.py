# Вход по почте и Telegram с подставным сервером. Запуск: VITE_SUPABASE_URL=http://sb.test VITE_SUPABASE_ANON_KEY=k VITE_TG_BOT=bot npx vite --port 5174
import json, base64, time
from playwright.sync_api import sync_playwright
db={}; ok={'down':False,'slow':0}
def b64(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
def sess():
    e=int(time.time())+3600; u={'id':'11111111-1111-4111-8111-111111111111','email':'a@b.c','aud':'authenticated','role':'authenticated','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'}
    return {'access_token':b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':u['id'],'exp':e})+'.x','token_type':'bearer','expires_in':3600,'expires_at':e,'refresh_token':'r','user':u}
def server(rt):
    r=rt.request; p=r.url.split('sb.test')[1]; h={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
    out=lambda o,s=200: rt.fulfill(status=s,headers=h,content_type='application/json',body=json.dumps(o))
    if r.method=='OPTIONS': return rt.fulfill(status=200,headers=h)
    if '/signup' in p: # подтверждение почты выключено: сервер сразу впускает, а занятую почту называет занятой
        if ok['down']: return rt.abort()
        if 'pw' in ok: return out({'code':422,'error_code':'user_already_exists','msg':'User already registered'},422)
        ok['pw']=r.post_data_json['password']; ok['mail']=r.post_data_json['email']; return out(sess())
    if '/token' in p:
        if ok['down']: return rt.abort()
        j=r.post_data_json; return out(sess()) if j.get('password')==ok.get('pw') and j.get('email')==ok.get('mail') else out({'code':400,'error_code':'invalid_credentials','msg':'Invalid login credentials'},400)
    if '/functions/v1/telegram-auth' in p: return out({'token_hash':'t','linked':False})
    if '/verify' in p: return out(sess())
    if '/user' in p: return out(sess()['user'])
    if 'save_character' in p: db['h']=r.post_data_json['p_data']; return out(None)
    if '/characters' in p and ok['slow']: ok['slow']-=1; return rt.abort()
    if '/characters' in p: return out([{'data':db['h']}] if 'h' in db else [])
    return out([])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def page():
        c=b.new_context(viewport={'width':1200,'height':720}); q=c.new_page(); q.on('pageerror',lambda e:print('ERR',e.stack[:400])); q.route('**/*sb.test/**',server); q.route('**/telegram-widget.js*',lambda r:r.fulfill(content_type='text/javascript',body='')); q.goto('http://localhost:5174/'); q.wait_for_selector('.go .cta',timeout=40000); return q
    q=page(); q.fill('#hero-name','Облако'); q.click('.races button:has-text("Зольный")'); q.click('text=Войти по почте'); q.fill('#em',' A@B.con'); print('опечатка:',q.inner_text('.fixm')); q.fill('#em','A@b.c'); q.fill('#pw','password1'); q.screenshot(path='/tmp/s/l1.png')
    q.click('.auth .cta'); q.wait_for_selector('.choice'); print('нет аккаунта:',q.inner_text('.choice p >> nth=0')); q.screenshot(path='/tmp/s/l2.png'); q.click('.choice button'); q.wait_for_selector('.plate',timeout=20000); q.wait_for_timeout(2500); print('в облаке:',db['h']['name'],db['h']['race']); assert db['h']['name']=='Облако'
    # другое устройство: неверный пароль, регистрация на занятую почту, обрыв связи, потом вход
    y=page(); y.click('text=Войти по почте'); y.fill('#em','a@b.c'); y.fill('#pw','wrongpass'); y.click('.auth .cta'); y.wait_for_selector('.choice'); y.click('.choice button'); y.wait_for_selector('.choice >> text=пароль другой'); print('занятая почта:',y.inner_text('.choice p')); y.click('.choice button'); ok['down']=True; y.fill('#pw','password1'); y.click('.auth .cta'); y.wait_for_selector('.err >> text=Сервер не ответил',timeout=20000); ok['down']=False
    ok['slow']=2; y.click('.auth .cta'); y.wait_for_selector('.plate',timeout=20000); print('вошёл со второй попытки связи:',y.evaluate('__game.G.hero.name')); y.context.close()
    # регистрация с верным паролем на свою же почту просто впускает
    y=page(); y.click('text=Войти по почте'); y.click('text=Регистрация'); y.fill('#em','a@b.c'); y.fill('#pw','password1'); y.click('.auth .cta'); y.wait_for_selector('.plate',timeout=20000); print('регистрация вместо входа впустила:',y.evaluate('__game.G.hero.name')); y.context.close()
    z=page(); z.click('.go .tg'); z.wait_for_timeout(400); z.evaluate("onTgAuth({id:1,hash:'x'})"); z.wait_for_selector('.plate',timeout=20000); print('другое устройство через Telegram:',z.evaluate('__game.G.hero.name')); z.reload(); z.wait_for_selector('.heroes',timeout=40000); print('сессия сохранилась:',z.inner_text('.go p'))
    # второй герой с другого устройства: на первом видны оба, удалённый не возвращается
    z.click('.newhero'); z.fill('#hero-name','Второй'); z.click('.go .skip'); z.wait_for_selector('.plate'); z.wait_for_timeout(2600); q.reload(); q.wait_for_selector('.heroes',timeout=40000); print('на первом устройстве:',q.locator('.who1 b').all_inner_texts())
    q.locator('.who1',has_text='Второй').click(); q.click('.del'); q.click('.heroes .danger'); q.wait_for_timeout(2500); z.reload(); z.wait_for_selector('.heroes',timeout=40000); print('после удаления на втором:',z.locator('.who1 b').all_inner_texts())
