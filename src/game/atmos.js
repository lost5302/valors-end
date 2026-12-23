// Атмосфера: то, что делает кадр живым картиной, а не схемой.
// Лучи света сквозь кроны и между домами, пылинки и пыльца в солнце, падающие листья, пепел над Полем,
// споры в Саду, синие искры ночью. Всё лёгкое: один InstancedMesh лучей и одна Points-туча вокруг камеры.
import * as THREE from 'three'

let scene = null, flakes = null, mist = null, beams = null, motes = null, leaves = null, cfg = null, on = false, inside = false
const N_FLAKE = 1100, N_BEAM = 14, N_MOTE = 360, N_LEAF = 46
// палитры мест: луч, пылинки, листья (null — без), плотность лучей
const LOOK = {
  town: { mist: .12, beam: '#ffe2a8', mote: ['#ffe9b0', '#fff6d8'], leaf: ['#c8742f', '#e0a040', '#8a4a1a'], beams: .8, rise: .05 },
  forest: { mist: .75, beam: '#e8ffb8', mote: ['#f4ffb0', '#d8ff8a', '#ffffff'], leaf: ['#6a8a2a', '#a8a82a', '#c87a2a', '#4a6a1a'], beams: 1.15, rise: .03 },
  field: { mist: .55, beam: '#ffc890', mote: ['#ff9a4a', '#ffd08a', '#5a4a4a'], leaf: null, beams: .7, rise: .22, ash: 1 },
  garden: { mist: .7, beam: '#c8fff0', mote: ['#9affe0', '#e0fff4', '#ffb0e8'], leaf: ['#e8a0c8', '#ffd0e8', '#a8e0c8'], beams: 1, rise: .12 },
  port: { mist: .45, beam: '#fff0d0', mote: ['#ffffff', '#d8f0ff'], leaf: null, beams: .6, rise: .02 },
  def: { mist: .4, beam: '#fff0c8', mote: ['#ffe9b0', '#ffffff'], leaf: null, beams: .7, rise: .04 }
}
const NIGHT = { beam: '#9ab8ff', mote: ['#8ab0ff', '#c8e0ff', '#9affe0'] }

// луч: вертикальная наклонная плоскость, мягкий край, медленно плывущий «дым» внутри
const BEAM_VS = `attribute float seed;varying vec2 v;varying float s;varying float f;uniform float fade;
void main(){v=uv;s=seed;vec4 w=instanceMatrix*vec4(position,1.);vec4 mv=modelViewMatrix*w;f=fade;gl_Position=projectionMatrix*mv;}`
const BEAM_FS = `varying vec2 v;varying float s;varying float f;uniform float time;uniform vec3 col;uniform float k;
float n(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}float sn(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(n(i),n(i+vec2(1,0)),q.x),mix(n(i+vec2(0,1)),n(i+1.),q.x),q.y);}
void main(){float edge=smoothstep(0.,.32,v.x)*smoothstep(1.,.68,v.x);float top=smoothstep(0.,.25,v.y)*smoothstep(1.,.55,v.y);
float smoke=.55+.45*sn(vec2(v.x*3.+s*7.,v.y*2.2-time*.18+s));float pulse=.75+.25*sin(time*.6+s*6.);
float a=edge*top*smoke*pulse*k*.42;gl_FragColor=vec4(col*a,a);}`

export function init(sc) {
  scene = sc
  // лучи
  const g = new THREE.PlaneGeometry(2.6, 16, 1, 1); g.translate(0, 8, 0)
  const seed = new Float32Array(N_BEAM).map(() => Math.random()); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1))
  const bm = new THREE.ShaderMaterial({ vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, col: { value: new THREE.Color() }, k: { value: 0 }, fade: { value: 1 } } })
  beams = new THREE.InstancedMesh(g, bm, N_BEAM); beams.frustumCulled = false; beams.renderOrder = 8; beams.userData.spots = Array.from({ length: N_BEAM }, () => ({ x: 0, z: 0, a: 0, w: 1, life: 0 }))
  // пылинки: точки с мягким ореолом
  const mg = new THREE.BufferGeometry(), mp = new Float32Array(N_MOTE * 3), mc = new Float32Array(N_MOTE * 3), ms = new Float32Array(N_MOTE)
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('color', new THREE.BufferAttribute(mc, 3)); mg.setAttribute('sz', new THREE.BufferAttribute(ms, 1))
  const mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { time: { value: 0 }, k: { value: 0 }, px: { value: 1 } },
    vertexShader: `attribute float sz;varying vec3 c;varying float tw;uniform float time,px;void main(){c=color;vec4 mv=modelViewMatrix*vec4(position,1.);tw=.55+.45*sin(time*(1.3+sz*2.)+position.x*3.+position.z);gl_PointSize=max(2.,sz*px*150./-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 c;varying float tw;uniform float k;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float a=smoothstep(.5,.0,d);a=a*a*a*tw*k;gl_FragColor=vec4(c*a*1.1,a);}` })
  motes = new THREE.Points(mg, mm); motes.frustumCulled = false; motes.renderOrder = 9; motes.userData = { v: new Float32Array(N_MOTE * 3), ph: new Float32Array(N_MOTE).map(() => Math.random() * 9) }
  // листья: маленькие квадратики, которые кружат и падают
  const lg = new THREE.PlaneGeometry(.16, .11), lm = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, transparent: true, opacity: .95 })
  leaves = new THREE.InstancedMesh(lg, lm, N_LEAF); leaves.frustumCulled = false; leaves.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N_LEAF * 3), 3); leaves.userData = { p: Array.from({ length: N_LEAF }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, r: Math.random() * 6, rs: 0, ph: Math.random() * 9 })) }
  // низкий туман: три слоя у самой земли, плывут, вокруг героя расступаются
  const fg = new THREE.PlaneGeometry(80, 80, 1, 1); fg.rotateX(-Math.PI / 2)
  mist = new THREE.Group(); mist.renderOrder = 7
  for (const [y, k] of [[.18, 1], [.55, .7], [1.05, .45]]) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, k: { value: 0 }, col: { value: new THREE.Color('#c8d0d8') }, hp: { value: new THREE.Vector2() }, lay: { value: y * 3.1 + k } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float time,k,lay;uniform vec3 col;uniform vec2 hp;
float n(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1,0)),f.x),mix(n(i+vec2(0,1)),n(i+1.),f.x),f.y);}
void main(){vec2 p=w.xz*.07+vec2(time*.02+lay,time*.008);float f=sn(p)*.5+sn(p*2.1+lay)*.3+sn(p*4.3-time*.03)*.2;f=smoothstep(.38,.85,f);
float hole=smoothstep(2.2,6.5,length(w.xz-hp));float edge=1.-smoothstep(26.,38.,length(w.xz-hp));float a=f*k*hole*edge;gl_FragColor=vec4(col,a*.5);}` })
    const q = new THREE.Mesh(fg, m); q.position.y = y; q.frustumCulled = false; q.renderOrder = 7; q.userData.k = k; mist.add(q) }
  // снег, пепел и светящиеся споры: одна туча точек, что падает или поднимается
  const fg2 = new THREE.BufferGeometry(), fp = new Float32Array(N_FLAKE * 3), fs = new Float32Array(N_FLAKE).map(() => .6 + Math.random() * .9)
  for (let i = 0; i < N_FLAKE; i++) { fp[i * 3] = (Math.random() - .5) * 40; fp[i * 3 + 1] = Math.random() * 14; fp[i * 3 + 2] = (Math.random() - .5) * 40 }
  fg2.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg2.setAttribute('sz', new THREE.BufferAttribute(fs, 1))
  flakes = new THREE.Points(fg2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, px: { value: 1 }, col: { value: new THREE.Color('#ffffff') }, col2: { value: new THREE.Color('#ffffff') }, glow: { value: 0 } },
    vertexShader: 'attribute float sz;uniform float px;varying float s;void main(){s=sz;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=max(2.,sz*px*170./-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float k,glow;uniform vec3 col,col2;varying float s;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;float a=(1.-smoothstep(.25,.5,d))*k;vec3 c=mix(col,col2,step(1.25,s));gl_FragColor=vec4(c*(1.+glow*step(1.25,s)*2.),a*(.9-glow*.3));}' }))
  flakes.frustumCulled = false; flakes.renderOrder = 10; flakes.userData.ph = new Float32Array(N_FLAKE).map(() => Math.random() * 9)
  sc.add(beams, motes, leaves, mist, flakes)
}
function snowfall(dt, x, z, wx, px) {
  const amt = Math.max(wx.snow, wx.ash, wx.spores), u = flakes.material.uniforms; flakes.visible = amt > .02; if (!flakes.visible) return
  const mode = wx.snow >= wx.ash && wx.snow >= wx.spores ? 0 : wx.ash >= wx.spores ? 1 : 2
  u.k.value = Math.min(1, amt * 1.1); u.px.value = px || 1
  if (mode === 0) { u.col.value.set('#f4f8ff'); u.col2.value.set('#ffffff'); u.glow.value = 0 } else if (mode === 1) { u.col.value.set('#6a5a5a'); u.col2.value.set('#ff8a3a'); u.glow.value = 1 } else { u.col.value.set('#c8fff0'); u.col2.value.set('#ff9ae0'); u.glow.value = 1 }
  const P = flakes.geometry.attributes.position.array, ph = flakes.userData.ph, n = Math.floor(N_FLAKE * Math.min(1, amt)), fall = mode === 0 ? 1.1 : mode === 1 ? .35 : -.25, drift = wx.wind * (mode === 1 ? 1.6 : .7)
  for (let i = 0; i < N_FLAKE; i++) { const j = i * 3; if (i >= n) { P[j + 1] = -50; continue } ph[i] += dt; if (P[j + 1] < -10) P[j + 1] = Math.random() * 14
    P[j] += (Math.sin(ph[i] * .9 + i) * .4 + drift) * dt; P[j + 1] -= fall * (.7 + (i % 7) * .08) * dt; P[j + 2] += Math.cos(ph[i] * .7 + i * 1.3) * .3 * dt
    const dx = P[j] - x, dz = P[j + 2] - z; if (P[j + 1] < 0 || P[j + 1] > 15 || dx * dx + dz * dz > 22 * 22) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 20; P[j] = x + Math.cos(a) * r - drift * 3; P[j + 2] = z + Math.sin(a) * r; P[j + 1] = fall > 0 ? 9 + Math.random() * 5 : Math.random() * 1.5 } }
  flakes.geometry.attributes.position.needsUpdate = true
}
const tmp = new THREE.Object3D(), col = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color()
// новое место: палитра и заново рассыпать всё вокруг героя
export function place(loc, W, x, z) {
  inside = !!W?.inside || loc === 'dungeon' || /^in_/.test(loc)
  on = !!scene && !inside && loc !== 'sea'
  cfg = LOOK[loc] || LOOK.def; if (!scene) return
  beams.visible = motes.visible = mist.visible = on; flakes.visible = false; leaves.visible = on && !!cfg.leaf; pend = on
}
let pend = false
function scatter(x, z) {
  pend = false
  for (const s of beams.userData.spots) respawnBeam(s, x, z, true)
  const P = motes.geometry.attributes.position.array, S = motes.geometry.attributes.sz.array
  for (let i = 0; i < N_MOTE; i++) { respawnMote(i, x, z, P, true); S[i] = .45 + Math.random() * (Math.random() < .1 ? 1.6 : .5) }
  paintMotes(0)
  if (cfg.leaf) { const L = leaves.userData.p; L.forEach((p, i) => { respawnLeaf(p, x, z, true); leaves.setColorAt(i, col.set(cfg.leaf[i % cfg.leaf.length]).multiplyScalar(.85 + Math.random() * .3)) }); leaves.instanceColor.needsUpdate = true }
}
function respawnBeam(s, x, z, any) { const a = Math.random() * 6.28, r = any ? Math.random() * 26 : 18 + Math.random() * 8; s.x = x + Math.cos(a) * r; s.z = z + Math.sin(a) * r * .8 - (any ? 0 : 4); s.a = -.5 + (Math.random() - .5) * .06; s.yaw = .3 + (Math.random() - .5) * .08; s.w = .7 + Math.random() * 1.6; s.life = 0; s.dur = 14 + Math.random() * 14 }
function respawnMote(i, x, z, P, any) { const r = Math.sqrt(Math.random()) * 17, a = Math.random() * 6.28; P[i * 3] = x + Math.cos(a) * r; P[i * 3 + 1] = any ? Math.random() * 6 : (cfg.rise > .1 ? Math.random() * .6 : Math.random() * 6); P[i * 3 + 2] = z + Math.sin(a) * r }
function respawnLeaf(p, x, z, any) { const a = Math.random() * 6.28, r = Math.random() * 16; p.x = x + Math.cos(a) * r; p.z = z + Math.sin(a) * r - 3; p.y = any ? Math.random() * 9 : 8 + Math.random() * 3; p.vy = -(.45 + Math.random() * .5); p.rs = (Math.random() - .5) * 5 }
let nightNow = 0
function paintMotes(n) { const C = motes.geometry.attributes.color.array, L = cfg.mote; for (let i = 0; i < N_MOTE; i++) { cA.set(L[i % L.length]); cB.set(NIGHT.mote[i % NIGHT.mote.length]); col.copy(cA).lerp(cB, n); C.set([col.r, col.g, col.b], i * 3) } motes.geometry.attributes.color.needsUpdate = true; nightNow = n }

// rain — 0..1, n — ночь 0..1, sunK — сила солнца в этом месте
export function tick(dt, T, x, z, n, wx, px, fogCol) {
  if (!on || !scene) return
  const rain = Math.min(1, wx.rain); snowfall(dt, x, z, wx, px)
  mist.position.set(Math.round(x), 0, Math.round(z)); for (const q of mist.children) { const u = q.material.uniforms; u.time.value = T % 2000; u.hp.value.set(x, z); u.k.value += ((wx.mist * q.userData.k * (1 + n * .25)) - u.k.value) * Math.min(1, dt * .5); if (fogCol) u.col.value.copy(fogCol).lerp(cA.set(n > .5 ? '#8aa0d8' : '#f0e8dc'), .55) }
  if (pend) scatter(x, z)
  const day = 1 - n, wet = 1 - rain * .85
  // лучи: днём золотые, ночью — бледные лунные и реже
  const bm = beams.material.uniforms; bm.time.value = T % 1000; bm.col.value.set(cfg.beam).lerp(cA.set(NIGHT.beam), n); bm.k.value += ((cfg.beams * (day * .95 + n * .38)) * wet * wx.beams - bm.k.value) * Math.min(1, dt * .8)
  beams.userData.spots.forEach((s, i) => {
    s.life += dt; if (s.life > s.dur || Math.hypot(s.x - x, s.z - z) > 30) respawnBeam(s, x, z, false)
    const f = Math.min(1, s.life / 3, (s.dur - s.life) / 3); tmp.position.set(s.x, 0, s.z); tmp.rotation.set(0, s.yaw, s.a); tmp.scale.set(s.w * Math.max(.01, f), 1, 1); tmp.updateMatrix(); beams.setMatrixAt(i, tmp.matrix)
  }); beams.instanceMatrix.needsUpdate = true
  // пылинки: плавают, в Поле поднимается пепел, в Саду — споры
  const P = motes.geometry.attributes.position.array, V = motes.userData.v, ph = motes.userData.ph, rise = cfg.rise
  for (let i = 0; i < N_MOTE; i++) { const j = i * 3; ph[i] += dt; V[j] += (Math.sin(ph[i] * .7 + i) * .18 - V[j]) * dt; V[j + 2] += (Math.cos(ph[i] * .53 + i * 1.7) * .18 - V[j + 2]) * dt
    P[j] += (V[j] + .12) * dt; P[j + 1] += (rise + Math.sin(ph[i] * 1.1) * .06) * dt; P[j + 2] += V[j + 2] * dt
    if (P[j + 1] > 7.5 || P[j + 1] < 0 || Math.hypot(P[j] - x, P[j + 2] - z) > 18) respawnMote(i, x, z, P, false) }
  motes.geometry.attributes.position.needsUpdate = true; const mu = motes.material.uniforms; mu.time.value = T % 1000; mu.px.value = px || 1; mu.k.value += ((day * .75 + n * 1) * (1 - rain * .6) - mu.k.value) * Math.min(1, dt)
  if (Math.abs(n - nightNow) > .08) paintMotes(n)
  // листья
  if (cfg.leaf) { const L = leaves.userData.p; L.forEach((p, i) => { p.ph += dt; p.y += p.vy * dt * (1 + rain); p.x += (Math.sin(p.ph * 1.6) * .55 + .35 * wx.wind * wx.wind) * dt; p.z += Math.cos(p.ph * 1.2) * .3 * dt; p.r += p.rs * dt
    if (p.y < .02) { p.y = .02; p.vy = 0; p.rs = 0; p.lay = (p.lay || 0) + dt; if (p.lay > 6) { p.lay = 0; p.vy = -(.45 + Math.random() * .5); p.rs = (Math.random() - .5) * 5; respawnLeaf(p, x, z, false) } }
    if (Math.hypot(p.x - x, p.z - z) > 20) respawnLeaf(p, x, z, false)
    tmp.position.set(p.x, p.y, p.z); tmp.rotation.set(p.vy ? Math.sin(p.ph * 2.3) * 1.2 : -Math.PI / 2, p.r, p.vy ? Math.cos(p.ph * 1.7) * .9 : 0); tmp.scale.setScalar(1); tmp.updateMatrix(); leaves.setMatrixAt(i, tmp.matrix) }); leaves.instanceMatrix.needsUpdate = true }
}
