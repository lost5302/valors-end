// Живая вода. Высота волны считается одной и той же формулой в шейдере и здесь, поэтому корабль честно стоит на волне.
import * as THREE from 'three'
import { markWater, DETAIL, HDON } from '../game/detail.js'
const { sin, cos, exp, sqrt, hypot, PI } = Math
// направление, длина, высота: длинная зыбь, волны, рябь
const SET = [[.35, 74, 1], [-.55, 43, .58], [1.25, 25, .34], [2.5, 15, .2], [-1.7, 9, .11], [.95, 5.6, .062]].map(([a, l, h]) => { const k = 2 * PI / l; return { x: sin(a) * k, z: -cos(a) * k, w: sqrt(9.8 * k) * .62, a: h } })
const F = SET.map(w => `vec4(${w.x.toFixed(5)},${w.z.toFixed(5)},${w.w.toFixed(5)},${w.a.toFixed(4)})`)
// sw: сила зыби, rg: волна-стена {x,z,dx,dz,h}
export const sea = { t: 0, sw: .3, rg: { x: 0, z: 0, dx: 0, dz: -1, h: 0, w: 15 } }
const amp = i => (i < 3 ? sea.sw : sqrt(sea.sw) * .62)
export function rogue(x, z) { const r = sea.rg; if (r.h <= 0) return 0; const s = (x - r.x) * r.dx + (z - r.z) * r.dz, l = -(x - r.x) * r.dz + (z - r.z) * r.dx, w = s > 0 ? r.w * .55 : r.w; return r.h * exp(-(s / w) * (s / w)) * exp(-(l / 95) * (l / 95)) }
export function height(x, z) { let h = 0; for (let i = 0; i < 6; i++) { const w = SET[i]; h += w.a * amp(i) * (exp(sin(w.x * x + w.z * z - w.w * sea.t) - 1) - .466) * 2 } return h + rogue(x, z) }

const NZ = 128
function foamTex() { // R: прожилки пены, G: крупный шум, B: искры
  const d = new Uint8Array(NZ * NZ * 4), P = []; let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  for (let i = 0; i < 90; i++) P.push([r() * NZ, r() * NZ]); const g = Float32Array.from({ length: 256 }, r), sm = k => k * k * (3 - 2 * k)
  const v = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j), q = (p, o) => g[(((o % n) + n) % n) * 16 + (((p % n) + n) % n)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b }
  for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) { let a = 1e9, b = 1e9; for (const [px, py] of P) { let dx = Math.abs(x - px), dy = Math.abs(y - py); if (dx > 64) dx = NZ - dx; if (dy > 64) dy = NZ - dy; const q = hypot(dx, dy); if (q < a) { b = a; a = q } else if (q < b) b = q } const i = (y * NZ + x) * 4
    d[i] = 255 * Math.max(0, 1 - (b - a) / 5.5); d[i + 1] = 255 * (v(x / 16, y / 16, 8) * .55 + v(x / 8, y / 8, 16) * .45); d[i + 2] = r() * 255; d[i + 3] = 255 }
  const t = new THREE.DataTexture(d, NZ, NZ, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}
let FT = null; export const foam = () => (FT ||= foamTex())
export const WAVE = `
uniform float uT,uSw;uniform vec4 uRg;uniform vec2 uRh;
vec3 wv(vec4 w,float A,vec2 p){float q=dot(w.xy,p)-w.z*uT,e=exp(sin(q)-1.);float a=w.w*A*2.;return vec3((e-.466)*a,w.xy*cos(q)*e*a);}
float rog(vec2 p){vec2 q=p-uRg.xy;float s=dot(q,uRg.zw),l=dot(q,vec2(-uRg.w,uRg.z)),w=s>0.?uRh.y*.55:uRh.y;return uRh.x*exp(-(s/w)*(s/w))*exp(-(l/95.)*(l/95.));}
vec3 waves(vec2 p,float far){float a=uSw,b=sqrt(uSw)*.62;vec3 h=vec3(0.);${F.map((f, i) => `h+=wv(${f},${i < 3 ? 'a' : 'b'}${i > 3 ? '*far' : ''},p);`).join('')}
 if(uRh.x>.01){float r=rog(p);h.x+=r;h.y+=(rog(p+vec2(.6,0.))-r)/.6;h.z+=(rog(p+vec2(0.,.6))-r)/.6;}return h;}`
const VS = `${WAVE}uniform float uY;varying vec3 vW;varying vec3 vH;varying float vD;void main(){vec3 p=position;p.x+=modelMatrix[3].x;p.z+=modelMatrix[3].z;vD=length(p.xz-cameraPosition.xz);float far=1.-smoothstep(70.,150.,vD);vec3 h=waves(p.xz,far);p.y=h.x+uY;vW=p;vH=vec3(h.y,h.x,h.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
// два корабля вырезают воду под собой и гонят пену вдоль борта
const FS = `
precision highp float;uniform float uT,uSw,uGlow,uFlash,uRain,uCalm,uHD;uniform vec4 uRg;uniform vec2 uRh;uniform sampler2D uF;uniform vec3 uDeep,uShal,uHor,uZen,uFoam,uSunC,uSun,uFog;uniform vec2 uFd;uniform float uEdge;uniform vec4 uS[2];uniform vec4 uSd[2];varying vec3 vW;varying vec3 vH;varying float vD;
float hull(vec2 p,vec4 s,vec4 d){vec2 q=p-s.xy;vec2 l=vec2(q.x*s.z+q.y*s.w,-q.x*s.w+q.y*s.z);float u=clamp((l.y+d.x)/(d.x+d.y),0.,1.);float w=d.z*min(1.,pow(u/.42,.62))*(1.-.24*smoothstep(.6,1.,u));float e=max(-d.x-l.y,l.y-d.y);return max(abs(l.x)-w,e);}
void main(){
 if(vW.z>uEdge)discard;float n0=1.-smoothstep(25.,120.,vD);vec2 P=vW.xz;
 float d0=hull(P,uS[0],uSd[0]),d1=hull(P,uS[1],uSd[1]),dh=min(d0,d1);if(dh<-.35)discard;
 vec3 a=texture2D(uF,P*.043+vec2(uT*.012,uT*.008)).rgb,b=texture2D(uF,P*.091-vec2(uT*.019,-uT*.011)).rgb,c=texture2D(uF,P*.0125+vec2(-uT*.003,uT*.002)).rgb;
 vec2 rp=(vec2(a.g,b.g)-.5)*(.5+.5*min(1.,uSw*2.))*(.35+.65*n0)*uCalm;
 vec3 N=normalize(vec3(-vH.x-rp.x,1.,-vH.z-rp.y)),V=normalize(cameraPosition-vW);float nv=max(dot(N,V),.03);
 float fr=.03+.97*pow(1.-nv,4.6);vec3 R=reflect(-V,N);R.y=abs(R.y);
 vec3 sky=mix(uHor,uZen,pow(clamp(R.y*.92+.07,0.,1.),.46));
 float hh=vH.y,cr=smoothstep(.1,1.,hh/(1.1+uSw*1.5));
 float df=max(dot(N,uSun),0.);
 vec3 body=mix(uDeep,uShal,clamp(cr*.75+c.g*.28-.08+df*.22,0.,1.));
 body+=uShal*pow(max(dot(-V,normalize(vec3(uSun.x,.12,uSun.z))),0.),3.)*cr*.95; // свет сквозь гребень
 float lv=clamp(fr*.72,0.,.56);vec3 col=mix(body,sky,mix(floor(lv*9.+a.b*.9)/9.,lv,max(uHD,smoothstep(18.,90.,vD))));
 // дорожка солнца рассыпается на пиксели
 float g=pow(max(dot(normalize(R),uSun),0.),46.);col+=uSunC*(mix(smoothstep(.42,.9,g+b.b*.42-.12)*1.25,g*.1,smoothstep(24.,100.,vD))+g*.16)*(1.-uRain*.8);
 float st=length(vH.xz);
 // пена на гребнях, у бортов и на волне-стене
 float fm=smoothstep(.42,1.05,(uRh.x>.5?min(st,.42):st)*.95+cr*.42+c.g*.5-.42)*smoothstep(.5,1.6,uSw)*1.05;
 fm+=smoothstep(.0,.12,uSw-.22)*smoothstep(.8,.98,cr*.6+c.g*.62)*.35;
 if(uRh.x>.5){vec2 q=P-uRg.xy;float s=dot(q,uRg.zw);fm+=(smoothstep(4.2,0.,abs(s-2.2))*.95+smoothstep(-26.,-2.,s)*step(s,2.)*.34)*smoothstep(1.,5.,uRh.x)*exp(-pow(dot(q,vec2(-uRg.w,uRg.z))/80.,2.));}
 float bf=smoothstep(2.1,.1,dh)*(.35+.65*min(1.,uSd[0].w*.12+uSw*.35));fm+=bf*1.1;
 float pat=a.r*.62+b.r*.5+a.g*.16;float fk=step(1.02,pat+fm*.92)*step(.04,fm);
 float soft=step(.8,pat+fm*.92)*step(.04,fm)*.28;
 vec3 fc=uFoam*(.62+.38*df);col=mix(col,fc,max(fk,soft)*(1.-smoothstep(130.,230.,vD)));
 col+=uGlow*vec3(.05,.95,.85)*(fk*1.1+soft*.8+step(.955,b.b)*step(.6,c.g)*n0*.8);
 if(uRain>.01){float rr=step(.985-uRain*.02,fract(texture2D(uF,floor(P*5.)/128.+floor(uT*9.)*.137).b+uT*.01));col+=vec3(.14,.18,.22)*rr*uRain*n0;}
 col+=uFlash*vec3(.4,.5,.7)*(.25+fr);
 float f=smoothstep(uFd.x,uFd.y,vD);col=mix(col,uFog,f);
 gl_FragColor=vec4(col,1.);}`
export function makeWater(n = 116) {
  const pos = [], idx = [], q = i => { const u = i / n * 2 - 1; return Math.sign(u) * (58 * Math.abs(u) + 440 * Math.abs(u) ** 3.4) }
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(q(i), 0, q(j))
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1; idx.push(a, c, b, b, c, c + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const C = c => ({ value: new THREE.Color(c) }), V4 = (...a) => new THREE.Vector4(...a)
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uEdge: { value: 1e9 }, uY: { value: 0 }, uT: { value: 0 }, uSw: { value: .3 }, uGlow: { value: 0 }, uFlash: { value: 0 }, uRain: { value: 0 }, uCalm: { value: 1 }, uRg: { value: V4(0, 0, 0, -1) }, uRh: { value: new THREE.Vector2(0, 15) }, uF: { value: foam() }, uDeep: C('#0a2a3a'), uShal: C('#2a8a8a'), uHor: C('#e8c8a0'), uZen: C('#4a7ab0'), uFoam: C('#f4f0e4'), uSunC: C('#ffe0a0'), uSun: { value: new THREE.Vector3(0, .3, -1).normalize() }, uFog: C('#e8c8a0'), uFd: { value: new THREE.Vector2(80, 300) }, uS: { value: [V4(0, 0, 1, 0), V4(0, 9999, 1, 0)] }, uSd: { value: [V4(14, 12, 3.6, 0), V4(14, 12, 3.6, 0)] } } })
  m.uniforms.uHD = DETAIL.uHD; if (HDON()) { const f = m.uniforms.uF.value; f.magFilter = THREE.LinearFilter; f.minFilter = THREE.LinearMipmapLinearFilter; f.generateMipmaps = true; f.needsUpdate = true }
  markWater(m); const w = new THREE.Mesh(g, m); w.frustumCulled = false; w.renderOrder = -1
  w.sync = (cx, cz) => { w.position.set(Math.round(cx / 2) * 2, 0, Math.round(cz / 2) * 2); const u = m.uniforms, r = sea.rg; u.uT.value = sea.t; u.uSw.value = sea.sw; u.uRg.value.set(r.x, r.z, r.dx, r.dz); u.uRh.value.set(r.h, r.w) }
  return w
}
// Кильватерный след: лента пены по истории корабля
export function makeWake(scene, N = 54) {
  const pos = new Float32Array((N + 1) * 9), uv = new Float32Array((N + 1) * 9), idx = []; for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = a + 3; idx.push(a, a + 1, c, a + 1, c + 1, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uvw', new THREE.BufferAttribute(uv, 3)); g.setIndex(idx)
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, uniforms: { uF: { value: foam() }, uC: { value: new THREE.Color('#f4f0e4') }, uT: { value: 0 }, uGlow: { value: 0 } }, vertexShader: 'attribute vec3 uvw;varying vec3 q;varying vec2 w;void main(){q=uvw;w=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D uF;uniform vec3 uC;uniform float uGlow;varying vec3 q;varying vec2 w;void main(){vec3 a=texture2D(uF,w*.055).rgb,b=texture2D(uF,w*.12+.3).rgb;float e=abs(q.x),s=q.y*(.55+.6*smoothstep(.25,.95,e))*(1.-smoothstep(.93,1.,e));float k=step(1.05,a.r*.6+b.r*.45+s*.95)*step(.03,s);if(k<.5)discard;gl_FragColor=vec4(uC*.86+uGlow*vec3(.05,1.,.9)*1.2,.9);}' })
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; scene.add(me); const H = []; let acc = 0
  return { m: me, reset() { H.length = 0 }, tick(dt, x, z, yaw, v, w0) {
    acc += v * dt; if (!H.length || acc > 1.3) { acc = 0; H.unshift({ x, z, yaw, a: Math.min(1, v / 7), t: 0 }); if (H.length > N + 1) H.pop() } H[0].x = x; H[0].z = z; H[0].yaw = yaw; for (const h of H) h.t += dt
    for (let i = 0; i <= N; i++) { const h = H[Math.min(i, H.length - 1)], w = w0 + h.t * .85, cx = cos(h.yaw), cz = -sin(h.yaw), a = i < H.length ? h.a * Math.max(0, 1 - h.t / 9) * (1 - (me.userData.calm || 0)) : 0; for (let k = 0; k < 3; k++) { const s = k - 1, X = h.x + cx * s * w, Z = h.z + cz * s * w, o = (i * 3 + k) * 3; pos[o] = X; pos[o + 1] = height(X, Z) + .16; pos[o + 2] = Z; uv[o] = s; uv[o + 1] = a; uv[o + 2] = 0 } }
    g.attributes.position.needsUpdate = g.attributes.uvw.needsUpdate = true } }
}
