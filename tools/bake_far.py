#!/usr/bin/env python3
"""Снимает дальний вид островов с настоящих: python3 tools/bake_far.py (нужен запущенный vite на 5173). Перезапускать, когда меняется остров."""
import json, os, sys
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'sea', 'faraway_data.js')
JS = r"""async()=>{
 const THREE=await import('/node_modules/.vite/deps/three.js').catch(()=>null),IB=await import('/src/sea/islebuild.js'),D=await import('/src/sea/isledata.js'),out={},h=__game.G.hero;h.lvl=16;D.sea(h)
 for(const id in D.ISLES){const W=IB.buildIsle('isle_'+id,h),L=[];W.group.updateMatrixWorld(true);const skip=new Set([W.ship.g,W.vista.g]);
  const m=W.group.matrixWorld.clone(),p=W.group.position.clone(),s=p.clone(),c=[0,0,0]
  const hex=q=>['r','g','b'].map(k=>Math.max(0,Math.min(255,Math.round((q[k]<=.0031308?q[k]*12.92:1.055*Math.pow(q[k],1/2.4)-.055)*255))))
  const walk=o=>{if(skip.has(o)||o.userData.peak)return;if(o.isInstancedMesh&&o.instanceColor&&o.material.transparent&&o.material.isMeshBasicMaterial)return;if(o.isInstancedMesh&&o.instanceColor){o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox,bs=[bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z],bc=[(bb.max.x+bb.min.x)/2,(bb.max.y+bb.min.y)/2,(bb.max.z+bb.min.z)/2],gl=o.material.isMeshBasicMaterial;for(let i=0;i<o.count;i++){const e=o.instanceMatrix.array.subarray(i*16,i*16+16),sx=Math.hypot(e[0],e[1],e[2]),sy=Math.hypot(e[4],e[5],e[6]),sz=Math.hypot(e[8],e[9],e[10]);const a=[0,1,2].map(k=>e[12+k]+e[k]*bc[0]+e[4+k]*bc[1]+e[8+k]*bc[2]);const q=o.instanceColor.array.subarray(i*3,i*3+3);L.push([...a,sx*bs[0],sy*bs[1],sz*bs[2],Math.atan2(-e[2],e[0]),hex({r:q[0],g:q[1],b:q[2]}),gl?1:0])}}
   else if(o.isMesh&&o.geometry.attributes.color&&o.geometry.attributes.position.count%24===0){const P=o.geometry.attributes.position,C=o.geometry.attributes.color,v=p.clone();for(let i=0;i<P.count;i+=24){const g=k=>{v.fromBufferAttribute(P,i+k).applyMatrix4(o.matrixWorld);return[v.x,v.y,v.z]},q0=g(0),q1=g(1),q2=g(2),x0=g(8),x1=g(9),m2=[0,0,0];for(let k=0;k<24;k++)g(k).forEach((n,j)=>m2[j]+=n/24);const ds=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);const cc=hex({r:C.getX(i),g:C.getY(i),b:C.getZ(i)});L.push([...m2,ds(x0,x1),ds(q0,q2),ds(q0,q1),Math.atan2(-(x1[2]-x0[2]),x1[0]-x0[0]),cc,Math.max(...cc)>=250&&Math.min(...cc)<120?1:0,1])}}
   o.children.forEach(walk)};walk(W.group)
  // крупные рукотворные вещи берём как есть, зелень и мелочь складываем в столбики 2×2
  const small=!!D.ISLES[id].small,sc=q=>(Math.max(q[3],q[5])*q[4]+q[3]*q[5]*.3)*(q[8]?4:1),big=L.filter(q=>q[9]&&q[1]>-.6&&q[3]<60),veg=L.filter(q=>!q[9]&&q[1]>-.4&&q[3]<50&&q[5]<50),cells={};
  for(const q of veg){if(q[1]+q[4]/2<.9)continue;const n=Math.max(1,Math.ceil(q[3]/2)),m=Math.max(1,Math.ceil(q[5]/2)),c=Math.cos(q[6]),s2=Math.sin(q[6]);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=(i+.5)/n*q[3]-q[3]/2,w=(j+.5)/m*q[5]-q[5]/2,X=Math.round((q[0]+u*c+w*s2)/2),Z=Math.round((q[2]-u*s2+w*c)/2),Y=Math.floor(q[1]/2.4),k=X+','+Y+','+Z,v=q[3]*q[4]*q[5]/n/m;const e=cells[k]||={X,Z,v:0,c:[0,0,0],lo:1e9,hi:-1e9,g:0};e.v+=v;q[7].forEach((n2,t)=>e.c[t]+=n2*v);e.lo=Math.min(e.lo,q[1]-q[4]/2);e.hi=Math.max(e.hi,q[1]+q[4]/2);e.g+=q[8]?v:0}}
  const cols=Object.values(cells).filter(e=>e.v>.16).map(e=>{const w=Math.min(2.1,.8+Math.cbrt(e.v)*.75),h=Math.min(3.4,Math.max(.5,e.hi-e.lo));return[e.X*2,(e.hi+e.lo)/2,e.Z*2,w,h,w,(e.X*7+e.Z*3)%5*.3,e.c.map(n=>n/e.v),e.g>e.v*.5?1:0]}).sort((a,b)=>b[3]*b[4]-a[3]*a[4]);
  const K=[...big.sort((a,b)=>sc(b)-sc(a)).slice(0,small?90:300),...cols.slice(0,small?110:330)],B=new Uint8Array(K.length*14),V=new DataView(B.buffer),cl=n=>Math.max(1,Math.min(255,Math.round(n)));
  K.forEach((q,i)=>{const o=i*14;for(let k=0;k<3;k++)V.setInt16(o+k*2,Math.round((q[k]+(k===1?.62:0))*20));for(let k=0;k<3;k++)B[o+6+k]=cl(q[3+k]*5);let a=q[6]%Math.PI;if(a<0)a+=Math.PI;B[o+9]=Math.round(a*40);q[7].forEach((n,k)=>B[o+10+k]=n);B[o+13]=q[8]})
  out[id]=btoa(String.fromCharCode(...B));W.dispose()}
 return out}"""
with sync_playwright() as p:
    ex = '/usr/bin/google-chrome'; b = p.chromium.launch(executable_path=ex if os.path.exists(ex) else None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); q = b.new_page(viewport={'width': 500, 'height': 400})
    q.goto('http://localhost:5173/?shot'); q.wait_for_selector('#hero-name', timeout=60000); q.fill('#hero-name', 'Съёмка'); q.click('.go .cta'); q.wait_for_selector('.plate', timeout=60000); q.evaluate('()=>__game.dbg.stop()')
    r = q.evaluate(JS); b.close()
open(OUT, 'w').write('// Собрано tools/bake_far.py, руками не править: по 14 байт на брусок (место, размер, поворот, цвет, свечение)\nexport const FAR = {\n' + ''.join(f"  {k}: '{v}',\n" for k, v in r.items()) + '}\n')
print({k: len(v) * 3 // 4 // 14 for k, v in r.items()}, os.path.getsize(OUT) // 1024, 'КБ')
