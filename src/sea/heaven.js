// Небо, погода и свет моря. Каждая погода это набор красок; между ними всё плавно перетекает.
import * as THREE from 'three'
import { foam } from './water.js'
const S = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]
export const WEATHER = {
  river: { zen: '#7f93a8', hor: '#b8a498', cl: '#f0d8c0', cd: '#a8a0a8', sunC: '#ffd8a8', sun: S(.5, .16), sI: 1.5, hs: '#b8c4d4', hg: '#4a4a44', hI: 1.15, deep: '#24454a', shal: '#6f9a90', cover: .62, fd: [16, 92], star: 0, glow: 0, sw: .035, rain: 0, wind: .2, mood: .75 },
  open: { zen: '#1c62ac', hor: '#e2a874', cl: '#f6dcc0', cd: '#a87f88', sunC: '#ffe2a0', sun: S(-.42, .3), sI: 2.3, hs: '#b0d0f0', hg: '#4a6a70', hI: 1.25, deep: '#06364e', shal: '#1fae9e', cover: .5, fd: [150, 380], star: 0, glow: 0, sw: .42, rain: 0, wind: .55, mood: .35 },
  storm: { zen: '#141c28', hor: '#46545c', cl: '#5a6670', cd: '#161c26', sunC: '#9fb8c8', sun: S(.8, .5), sI: .85, hs: '#7f98ac', hg: '#1c2a30', hI: 1.25, deep: '#071a20', shal: '#2a6a62', cover: .95, fd: [42, 170], star: 0, glow: 0, sw: 1.85, rain: 1, wind: 1.6, mood: .8 },
  blood: { zen: '#3a2c5a', hor: '#ff8a4a', cl: '#ffb070', cd: '#6a2c4a', sunC: '#ff9a50', sun: S(.55, .1), sI: 3, hs: '#c89ac0', hg: '#4a3040', hI: 1.35, deep: '#1a1c3c', shal: '#b0586a', cover: .58, fd: [130, 360], star: .15, glow: 0, sw: .62, rain: 0, wind: .7, mood: .5 },
  night: { zen: '#060a1e', hor: '#1c3a58', cl: '#2c4468', cd: '#0c1428', sunC: '#a8c8ff', sun: S(-.3, .42), sI: 1.1, hs: '#6f90d0', hg: '#0c2430', hI: 1.15, deep: '#020c1c', shal: '#0d4a5c', cover: .42, fd: [110, 340], star: 1, glow: 1, sw: .16, rain: 0, wind: .25, mood: .55 },
}
Object.assign(WEATHER, {
  day: { ...WEATHER.open, zen: '#2a7ac8', hor: '#a4d4e8', cl: '#f4faff', cd: '#94bcd4', sunC: '#fff0c8', sun: S(-.42, .55), hs: '#c8e4ff', deep: '#07486a', shal: '#25c0b0', cover: .42, mood: .3 }, dusk: { ...WEATHER.open, zen: '#3a4a8a', hor: '#ffab70', cl: '#ffc8a0', cd: '#8a5a7a', sun: S(-.42, .16), sI: 2.5, deep: '#122a4c', shal: '#3a9a9a' },
  mist: { ...WEATHER.open, zen: '#5a7078', hor: '#8fa4a8', cl: '#a8b8bc', cd: '#6a7c84', sunC: '#d8e8e8', sun: S(.3, .4), sI: 1, hs: '#a8c0c8', hI: 1.2, deep: '#143038', shal: '#3f7a78', cover: .9, fd: [18, 135], sw: .22, wind: .3, mood: .6 },
  ash: { ...WEATHER.open, zen: '#4a3a48', hor: '#e08a5a', cl: '#c87a5a', cd: '#4a343c', sunC: '#ffb070', sun: S(.6, .2), sI: 1.9, hs: '#d8a898', deep: '#1c2434', shal: '#5a7a7a', cover: .72, fd: [90, 330], mood: .5 },
  rose: { ...WEATHER.open, zen: '#7a5ab0', hor: '#ffb8c8', cl: '#ffe0e8', cd: '#b87aa8', sunC: '#ffd8d0', sun: S(-.5, .24), hs: '#f0c8e8', deep: '#2a2a6a', shal: '#6ac8d0', sw: .3, mood: .4 },
  moss: { ...WEATHER.open, zen: '#4a6a58', hor: '#a8c08a', cl: '#c8d8a8', cd: '#5a7258', sunC: '#e8ffb0', sun: S(.4, .3), sI: 1.5, hs: '#b0d0a8', deep: '#12301f', shal: '#4f8a4a', cover: .7, fd: [50, 250], sw: .2, mood: .5 },
  polar: { ...WEATHER.open, zen: '#4a78b8', hor: '#d8ecf8', cl: '#ffffff', cd: '#a0b8d0', sunC: '#f0f6ff', sun: S(-.3, .2), sI: 1.9, hs: '#d0e4ff', deep: '#0c3454', shal: '#6ad0e0', cover: .55, sw: .5, wind: .8, mood: .4 },
  still: { ...WEATHER.open, zen: '#1c2a5a', hor: '#5a7ab0', cl: '#8aa0d0', cd: '#2a3a68', sunC: '#d8e8ff', sun: S(.2, .4), sI: 1.4, hs: '#90a8e0', deep: '#050c24', shal: '#1a4a6a', cover: .5, fd: [80, 300], star: .7, glow: .7, sw: .2, mood: .6 },
})
const COL = ['zen', 'hor', 'cl', 'cd', 'sunC', 'hs', 'hg', 'deep', 'shal'], NUM = ['sI', 'hI', 'cover', 'star', 'glow', 'sw', 'rain', 'wind', 'mood']
const pack = w => { const o = {}; for (const k of COL) o[k] = new THREE.Color(w[k]); for (const k of NUM) o[k] = w[k]; o.sun = new THREE.Vector3(...w.sun).normalize(); o.fd = new THREE.Vector2(...w.fd); return o }
export class Heaven {
  constructor(scene, water) {
    this.now = pack(WEATHER.river); this.from = pack(WEATHER.river); this.to = pack(WEATHER.river); this.k = 1; this.dur = 1; this.flash = 0; this.water = water; this.scene = scene
    const u = (this.u = { uF: { value: foam() }, uT: { value: 0 }, zen: { value: this.now.zen }, hor: { value: this.now.hor }, cl: { value: this.now.cl }, cd: { value: this.now.cd }, sunC: { value: this.now.sunC }, sun: { value: this.now.sun }, cover: { value: .5 }, star: { value: 0 }, fl: { value: 0 }, haze: { value: 0 } })
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p;}', fragmentShader: `
uniform sampler2D uF;uniform float uT,cover,star,fl,haze;uniform vec3 zen,hor,cl,cd,sunC,sun;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(y,.48));
 float s=max(dot(v,sun),0.);c+=sunC*(pow(s,8.)*.15+pow(s,46.)*.42);
 vec2 g=floor(vec2(atan(v.x,-v.z)*132.,asin(clamp(v.y,-1.,1.))*132.));
 if(star>.01&&v.y>.02){float r=h(g);float tw=.6+.4*sin(uT*(1.+r*3.)+r*40.);c+=star*step(.9955,r)*tw*mix(vec3(.7,.85,1.),vec3(1.,.9,.7),h(g+3.))*1.7*smoothstep(.02,.2,v.y);
  float mw=smoothstep(.34,0.,abs(dot(v,normalize(vec3(.72,.38,.3)))));c+=star*mw*vec3(.1,.12,.24)*texture2D(uF,v.xz*.9).g*1.3;}
 // солнце или луна: квадратный диск с ореолом
 vec3 sx=normalize(cross(sun,vec3(0.,1.,0.))),sy=cross(sx,sun);vec2 q=vec2(dot(v,sx),dot(v,sy));q=floor(q*150.)/150.;float disc=step(length(q),.052)*step(0.,dot(v,sun));c=mix(c,sunC*(star>.5?1.25:2.6),disc*(1.-smoothstep(.75,.95,cover)));
 if(star>.5)c-=disc*step(.6,texture2D(uF,q*3.+.2).g)*.22;
 // облака: два слоя, четыре ступени света
 if(v.y>.012){vec2 p=v.xz/(v.y+.13);float a=texture2D(uF,floor((p*.075+vec2(uT*.0011,uT*.0004))*256.)/256.).g,b=texture2D(uF,floor((p*.21+vec2(uT*.002,0.)+.4)*256.)/256.).g;float n=a*.68+b*.36;float m=smoothstep(1.-cover,1.-cover+.2,n+.02);
  float lit=clamp((n-.42)*2.+.5*pow(s,2.)+.25,0.,1.);lit=floor(lit*4.+.5)/4.;vec3 k=mix(cd,cl,lit)+sunC*pow(s,9.)*.5*(1.-m*.5)+fl*vec3(.75,.85,1.15)*(.35+a);c=mix(c,k,m*smoothstep(.012,.16,v.y)*.95);}
 c=mix(c,hor,smoothstep(.1,-.01,v.y)*.9);c+=fl*vec3(.12,.15,.22);gl_FragColor=vec4(c,1.);}` }))
    this.dome.frustumCulled = false; this.dome.renderOrder = -5; scene.add(this.dome)
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight(); const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -20, right: 20, top: 22, bottom: -20, near: 1, far: 90 }); s.shadow.bias = -.003; s.shadow.normalBias = .06; s.shadow.radius = 2; scene.add(this.hemi, s, s.target); this.bolt = new THREE.PointLight('#cfe0ff', 0, 0, 0); scene.add(this.bolt)
    scene.fog = new THREE.Fog('#fff', 50, 300)
    // дождь: косые штрихи вокруг камеры, движение целиком в шейдере
    const n = 520, pos = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 70, y = Math.random() * 40, z = (Math.random() - .5) * 70; pos.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1 }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: this.u.uT, k: { value: 0 } }, vertexShader: 'attribute float e;uniform float uT,k;varying float a;void main(){vec3 p=position;p.y=mod(p.y-uT*46.,40.);p.xz=mod(p.xz-cameraPosition.xz*.999+35.+uT*vec2(9.,3.),70.)-35.;p.y-=18.;p-=vec3(.3,-1.5,.1)*e;a=k*(.2+.2*e);gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.72,.82,.95,a);}' })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain)
  }
  set(id, dur = 6) { this.id = id; const c = (a, b) => { for (const k of COL) a[k].copy(b[k]); for (const k of NUM) a[k] = b[k]; a.sun.copy(b.sun); a.fd.copy(b.fd) }; c(this.from, this.now); this.to = pack(WEATHER[id]); this.k = 0; this.dur = Math.max(.01, dur) }
  strike() { this.flash = 1 }
  tick(dt, x, z) {
    const n = this.now, X = this.mix; if (this.k < 1 || X || this.wasX) { this.wasX = X; this.k = Math.min(1, this.k + dt / this.dur); const e = this.k * this.k * (3 - 2 * this.k), a = this.from, b = this.to; for (const k of COL) n[k].copy(a[k]).lerp(b[k], e); for (const k of NUM) n[k] = a[k] + (b[k] - a[k]) * e; n.sun.copy(a.sun).lerp(b.sun, e).normalize(); n.fd.copy(a.fd).lerp(b.fd, e); n.wsun = null; if (X) { const q = X.k, t = X.to; for (const k of COL) if (t[k]) n[k].lerp(t[k], q); for (const k of ['sI', 'hI', 'glow', 'wind', 'rain']) n[k] += (t[k] - n[k]) * q; n.wsun = n.sun.clone().lerp(t.wsun, q).normalize(); n.fd.lerp(t.fd, q) } }
    this.flash = Math.max(0, this.flash - dt * 2.6); const f = this.flash > .55 ? 1 : this.flash > .4 ? .15 : this.flash * 1.4, u = this.u; u.uT.value = (u.uT.value + dt) % 4000; u.cover.value = n.cover; u.star.value = n.star; u.fl.value = f
    this.hemi.color.copy(n.hs); this.hemi.groundColor.copy(n.hg); this.hemi.intensity = n.hI + f * 1.6; this.sun.color.copy(n.sunC); this.sun.intensity = n.sI + f * 2.4; this.sun.position.set(x + n.sun.x * 45, n.sun.y * 45 + 6, z + n.sun.z * 45); this.sun.target.position.set(x, 2, z); if (X) { const q = X.k, [a, b] = X.at, c = X.to.pos, S0 = this.sun.position, T0 = this.sun.target.position; S0.x += (a + c[0] - S0.x) * q; S0.y += (c[1] - S0.y) * q; S0.z += (b + c[2] - S0.z) * q; T0.x += (a - T0.x) * q; T0.y += (0 - T0.y) * q; T0.z += (b - 2 - T0.z) * q }
    this.scene.fog.color.copy(n.hor); this.scene.fog.near = n.fd.x; this.scene.fog.far = n.fd.y
    const w = this.water.material.uniforms; w.uDeep.value.copy(n.deep); w.uShal.value.copy(n.shal); w.uHor.value.copy(n.hor); w.uZen.value.copy(n.zen); w.uSunC.value.copy(n.sunC); w.uSun.value.copy(n.wsun || n.sun); w.uFog.value.copy(n.hor); w.uFd.value.copy(n.fd); w.uGlow.value = n.glow; w.uFlash.value = f; w.uRain.value = n.rain
    this.rain.visible = n.rain > .02; this.rain.material.uniforms.k.value = n.rain
  }
}
