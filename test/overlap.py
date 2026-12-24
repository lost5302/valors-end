# Кнопки и надписи интерфейса не налезают друг на друга: ПК, Mac, телефон, телефон боком, маленький телефон. Аргумент: pc,mac,phone,phoneL,small
from playwright.sync_api import sync_playwright
import json,sys
VP={'pc':{'viewport':{'width':1280,'height':720}},'mac':{'viewport':{'width':1440,'height':800}},'phone':{'viewport':{'width':390,'height':760},'device_scale_factor':2,'is_mobile':True,'has_touch':True},'phoneL':{'viewport':{'width':844,'height':390},'device_scale_factor':2,'is_mobile':True,'has_touch':True},'small':{'viewport':{'width':360,'height':640},'device_scale_factor':2,'is_mobile':True,'has_touch':True}}
JS="""()=>{const sel='.track p,button,.plate,.minimap,.mm,.toast,.eventbar,.quick,.bar,.lookbtn,.talkbtn,.hud-act,[class*=btn],.pad,.joy,.hotbar,.chat,.party,.goal,.tip';
 const els=[...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>4&&r.height>4&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05&&!e.closest('.panel,.veil')});
 const top=els.filter(e=>!els.some(o=>o!==e&&o.contains(e)&&o.tagName==='BUTTON'));
 const out=[];for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++){const a=top[i],b=top[j];if(a.contains(b)||b.contains(a))continue;const r=a.getBoundingClientRect(),q=b.getBoundingClientRect();const w=Math.min(r.right,q.right)-Math.max(r.left,q.left),h=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(w>3&&h>3){const n=e=>(e.className||e.tagName).toString().slice(0,40)+'«'+(e.innerText||'').slice(0,18).replace(/\\n/g,' ')+'»';out.push(n(a)+' × '+n(b))}}
 return out}"""
with sync_playwright() as p:
    B=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for k in sys.argv[1].split(','):
        q=B.new_page(**VP[k])
        q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name',timeout=60000); q.fill('#hero-name','Павло'); q.click('.go .skip'); q.wait_for_selector('.plate',timeout=60000); q.wait_for_timeout(1500)
        res={}
        for st,js in [('start',''),('near_npc_look',"const g=__game,l=(g.G.W.looks||[])[0]||{x:2,z:33};g.G.pos.set(l.x,0,l.z)"),('forest',"await __game.travel('forest')"),('toasts',"__game.set({toasts:[{id:1,t:'Подвиг «Клюёт!», +60 золота',k:'good'},{id:2,t:'Пошёл снег. Всё вокруг белеет',k:''}]})")]:
            q.evaluate("async()=>{const h=__game.G.hero;h.intro=9;"+js+"}"); q.wait_for_timeout(1800)
            res[st]=sorted(set(q.evaluate(JS)))
            q.screenshot(path=f'/tmp/ovl_{k}_{st}.jpg',type='jpeg',quality=70)
        print(k, json.dumps(res,ensure_ascii=False,indent=0)); q.close()
    B.close()
