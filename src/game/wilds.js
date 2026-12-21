// Дикая природа: эталонный уголок «Плачущий утёс» (скала, водопад, грот за водой),
// набор мелочей для густого леса (мшистые камни, поваленные стволы, грибы, ветки, менгиры)
// и атмосфера края: лучи сквозь кроны, падающие листья, туман над водой.
// Всё дёшево: мелочи идут в общие участки (instancing), эффекты считаются только рядом с героем.
import * as THREE from 'three'
import { foliage } from './foliage.js'
import { cv, tex, lam, glow, rng } from './world.js'
import { shade } from './voxel.js'

// ─── Мелочи для леса ───  a — кисть участка at(x, z, yaw, s), r — случай
const MOSS = ['#4f7a3c', '#5c8442', '#46703a', '#6a8a44'], BARK = '#5a4238'
export const DECO = {
  // камень, поросший мхом, с травой у подножия
  moss(a, r, col = '#77707c', s = 1) { a(r() < .5 ? 'rock' : 'rock2', 0, .32 * s, 0, 1.1 * s, .85 * s, 1 * s, shade(col, .9 + r() * .2), r() * .2, r() * 6); a('pad', .05 * s, .62 * s, 0, .9 * s, .26 * s, .8 * s, MOSS[(r() * 4) | 0], 0, r() * 6); if (r() < .7) a('tuft', .55 * s, 0, .3 * s, .7, .55, .7, '#5f8a48', 0, r() * 3); if (r() < .4) a('rock', -.6 * s, .1, .2 * s, .38 * s, .3 * s, .36 * s, shade(col, .8), 0, r() * 6) },
  // поваленный ствол: корневая плита, мох, обломанные сучья
  fallen(a, r, L = 5) { const c = shade(BARK, .9 + r() * .2); a('trunk', 0, .34, 0, .62, L, .62, c, 0, 0, Math.PI / 2); a('trunk', L / 2 + .15, .55, 0, .95, .5, .95, shade(c, .8), 0, 0, -Math.PI / 2)
    for (let i = 0; i < 6; i++) { const q = i / 6 * 6.28; a('trunk', L / 2 + .25, .55 + Math.sin(q) * .55, Math.cos(q) * .55, .14, .8, .14, shade(c, .75), Math.cos(q) * .9, 0, -Math.sin(q) * .9 - 1.2) }
    a('solid', L / 2 + .42, .55, 0, .04, 1.2, 1.2, '#4a3428'); for (let i = 0; i < 3; i++) a('pad', -L / 2 + .6 + i * L * .33 + r() * .4, .62, (r() - .5) * .2, .7 + r() * .4, .2, .5, MOSS[(r() * 4) | 0], 0, r() * 6)
    for (let i = 0; i < 2; i++) a('trunk', -L * .2 + i * L * .35, .62, .3, .1, .7, .1, shade(c, .9), -.9, 0, .5); a('solid', -L / 2 - .02, .34, 0, .04, .5, .5, '#c8a478') },
  // гроздь грибов; светящиеся — для тёмных мест
  mush(a, r, lit) { const n = 3 + ((r() * 4) | 0), red = r() < .35; for (let i = 0; i < n; i++) { const x = (r() - .5) * .8, z = (r() - .5) * .8, h = .12 + r() * .2, w = .12 + r() * .14; a('solid', x, h / 2, z, .05, h, .05, '#e8dccb'); a(lit ? 'glow' : 'solid', x, h, z, w, .07, w, lit ? '#7fe0ff' : red ? '#b8382c' : pick(r, ['#9a6a44', '#b08a5a', '#7a5a3c'])); if (red && !lit) a('solid', x + .02, h + .04, z, .03, .02, .03, '#f4ecd8') } },
  // сухие ветки на земле
  twigs(a, r) { for (let i = 0; i < 2 + ((r() * 3) | 0); i++) a('trunk', (r() - .5) * 1.2, .03, (r() - .5) * .8, .05, .6 + r() * .6, .05, shade('#3e3028', .8 + r() * .3), 0, r() * 3, Math.PI / 2) },
  // древний камень-менгир с рунами
  menhir(a, r, h = 2.4, run) { const c = shade('#6f6878', .9 + r() * .2); a('slab', 0, h / 2 - .1, 0, 1.25, h, .95, c, (r() - .5) * .14, 0, (r() - .5) * .16); a('pad', 0, h - .05, 0, 1, .22, .8, MOSS[(r() * 4) | 0], 0, r() * 6); a('pad', .3, .25, .2, .6, .25, .5, MOSS[1], 0, 1); if (run) for (let i = 0; i < 3; i++) a('glow', 0, .7 + i * .45, .47, .16, .1, .02, '#7fd8c8') },
  // кости павшего: череп, рёбра, ржавый клинок
  bones(a, r) { a('solid', 0, .12, 0, .26, .24, .3, '#d8cfc0'); a('solid', 0, .1, .17, .16, .08, .06, '#2a2224'); for (let i = 0; i < 4; i++) a('solid', .45 + i * .14, .05, (r() - .5) * .2, .05, .06, .5, '#cfc6b4', 0, .2); a('solid', -.4, .04, .2, .7, .05, .06, '#d8cfc0', 0, r() * 3); if (r() < .6) a('solid', .2, .05, -.45, 1.1, .04, .1, '#6a6470', 0, r() * 3) },
  // старый пень с грибами
  stump(a, r) { a('trunk', 0, .3, 0, .7, .6, .7, shade(BARK, 1.05)); a('solid', 0, .6, 0, .52, .03, .52, '#c8a478'); for (let i = 0; i < 4; i++) { const q = i * 1.57 + r(); a('trunk', Math.cos(q) * .38, .12, Math.sin(q) * .38, .16, .5, .16, BARK, Math.sin(q) * 1.2, 0, -Math.cos(q) * 1.2) } if (r() < .6) a('solid', .36, .35, 0, .2, .05, .26, '#c89a5a') },
}
const pick = (r, l) => l[(r() * l.length) | 0]

// ─── Скала, водопад и грот ───  f — поля леса, C — участки, put/clear/circ — помощники леса
export const GLEN = { fall: [-68, 46.7], top: 6.1, grotto: [-66, 42.6] }
export function weepingCliff(W, C, f, h) {
  const r = rng(53), F = foliage(), { at, add } = C, { fall: [FX, FZ], top: TOP } = GLEN
  // столбы базальта: ряд за рядом, к востоку ниже; русло ручья и грот оставлены пустыми
  const cols = [], rm = F.mat.slab.clone(), geo = [F.geo.slab, F.geo.slab2]
  const put = (x, z, y0, y1, c) => cols.push([x, (y0 + y1) / 2, z, 1.25 + r() * .3, y1 - y0, 1.15 + r() * .3, c, r() * 6])
  for (let x = -81; x <= -61; x += 1.15) for (let z = 41.2; z <= 46; z += 1.1) {
    const X = x + (r() - .5) * .35, Z = z + (r() - .5) * .3, east = Math.max(0, (X + 66) / 5), front = Z > 45.3
    const inGrotto = X > -67.7 && X < -64.4 && Z > 41.6, inBed = Z > 43 && Z < 44.6 && X < FX + 1.4, atLip = front && Math.abs(X - FX) < 1.3
    let hgt = TOP + .3 + r() * 1.6 + (Z < 42.6 ? 1.1 : 0) - east * 3.2; if (inBed || atLip) hgt = TOP - .05; if (front && !atLip) hgt -= .3 * r()
    const c = shade(pick(r, ['#6a6574', '#726c7a', '#5f5a6a', '#7a7280']), .85 + r() * .25)
    if (inGrotto) { if (Z < 45.2) continue; put(X, Z, 2.7, Math.max(3.4, hgt), c); continue } // над входом: каменная притолока
    put(X, Z, -.2, Math.max(1.4, hgt), c)
  }
  const meshes = geo.map(() => null), d = new THREE.Object3D(), col = new THREE.Color(), part = [cols.filter((_, i) => i % 2 === 0), cols.filter((_, i) => i % 2)]
  part.forEach((list, k) => { const m = new THREE.InstancedMesh(geo[k], rm, list.length); list.forEach((b, i) => { d.position.set(b[0], b[1], b[2]); d.scale.set(b[3], b[4], b[5]); d.rotation.set(0, b[7], 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, col.set(b[6])) }); m.castShadow = m.receiveShadow = true; meshes[k] = m; W.group.add(m) })
  // мох, трава и ели на вершине
  for (const b of cols) { if (b[1] * 2 < 2.4 || r() < .35) continue; const y = b[1] + b[4] / 2; add('pad', b[0], y + .05, b[2], 1 + r() * .5, .22, 1 + r() * .4, pick(r, MOSS), 0, r() * 6); if (r() < .35) add('tuft', b[0] + .3, y, b[2] + .2, .8, .6, .8, '#6a9050', 0, r() * 3) }
  for (const [x, z, s] of [[-79, 41.6, 1.1], [-75.5, 42, .95], [-73, 41.4, 1.2], [-63, 42.2, .8]]) { const a = at(x, z, r() * 3, s), y = (x > -64 ? 3 : TOP + 1.3) / s; spruceUp(a, r, y) }
  // мох и подтёки на лицевой стороне у воды
  for (let x = -73; x < -63; x += .6) if (Math.abs(x - FX) > 1.3 || r() < .2) add('pad', x, .4 + r() * .8, 46.25, .7, .3 + r() * .4, .25, shade('#3c5a34', .8 + r() * .4), Math.PI / 2, 0, 0)
  // где нельзя ходить
  W.box(-74.3, 43.6, 6.7, 2.7); W.box(-62.8, 43.6, 1.7, 2.7); W.box(-66, 41.1, 2, .5); W.box(-67.6, 43.8, .35, 2.2); W.box(-64.5, 43.8, .25, 2.2)
  // прозрачнее, когда герой за скалой
  W.anim.push((t, dt, p) => { if (!p) return; const behind = p.z < 46.3 && p.z > 38.5 && p.x < -60.5; rm.transparent = true; rm.opacity += ((behind ? .42 : 1) - rm.opacity) * Math.min(1, dt * 6); rm.depthWrite = rm.opacity > .95 })

  // ручей наверху и сам водопад: пиксельные струи бегут вниз, у воды пена
  const U = { t: { value: 0 }, a: { value: new THREE.Color('#2f6a7a') }, b: { value: new THREE.Color('#9fd0dc') }, c: { value: new THREE.Color('#f2fbff') } }
  const VS = 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'
  const FS = (flowY, px) => `uniform float t;uniform vec3 a,b,c;varying vec2 vUv;varying vec3 vW;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec2 g=floor(vUv*${px})/${px};float col=floor(vUv.x*${px}.x),sp=.8+h(vec2(col,3.))*.6,y=g.y${flowY}t*sp*1.7;
 float s=h(vec2(col,floor(y*9.))),s2=h(vec2(col+.5,floor(y*3.)));vec3 k=mix(a,b,step(.45,s));k=mix(k,c*1.1,step(.82,s)*.9);k=mix(k,a*.7,step(.88,s2)*.6);
 float e=min(vUv.x,1.-vUv.x),edge=step(.03+.07*h(vec2(floor(vUv.y*${px}.y),floor(t*6.))),e);
 ${flowY === '+' ? 'float foam=step(vUv.y,.1+.06*h(vec2(col,floor(t*8.))));k=mix(k,c*1.25,foam);' : 'float foam=0.;'}
 gl_FragColor=vec4(k,(.86+foam*.1)*edge);}`
  const mk = (flowY, px) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS(flowY, px), transparent: true, depthWrite: false, side: THREE.DoubleSide })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, TOP), mk('+', 'vec2(24.,60.)')); sheet.position.set(FX, TOP / 2, FZ); W.group.add(sheet)
  const bend = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .9), mk('+', 'vec2(24.,9.)')); bend.rotation.x = -1.05; bend.position.set(FX, TOP - .18, FZ - .38); W.group.add(bend)
  const brook = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 13.5), mk('-', 'vec2(14.,110.)')); brook.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 + .04); brook.position.set(-75.4, TOP + .02, 44); W.group.add(brook)
  const brook2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), mk('-', 'vec2(24.,18.)')); brook2.rotation.x = -Math.PI / 2; brook2.position.set(FX, TOP + .03, 44.9); W.group.add(brook2)
  // пена и брызги у подножия, туман над чашей
  const mist = glow('#dff2ff', 6, .3); mist.position.set(FX, 1, FZ + 1.2); W.group.add(mist)
  for (let i = 0; i < 9; i++) { const q = i / 9 * 3.14, x = FX + Math.cos(q) * (1.3 + r() * .5), z = FZ + .3 + Math.sin(q) * (.6 + r() * .6); add('rock', x, .12, z, .6 + r() * .4, .4, .5, shade('#5f5a6a', .9 + r() * .3), 0, r() * 6) }
  const foam = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .08, .16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#f4fbff').multiplyScalar(1.3) }), 26); W.group.add(foam)
  W.anim.push((t, dt, p) => { U.t.value = t % 600; const near = p && Math.abs(p.x - FX) < 30 && Math.abs(p.z - FZ) < 26; sheet.visible = bend.visible = brook.visible = brook2.visible = foam.visible = mist.visible = !!near; if (!near) return
    mist.material.opacity = .26 + Math.sin(t * 1.3) * .06; for (let i = 0; i < 26; i++) { const k = (t * (.9 + (i % 5) * .2) + i * .37) % 1, a = i * 2.4; d.position.set(FX + Math.cos(a) * (.4 + k * 1.4), .06 + Math.sin(k * 3.14) * .35, FZ + .35 + Math.abs(Math.sin(a)) * k * 1.4); d.scale.setScalar(1 - k * .7); d.rotation.set(0, a, 0); d.updateMatrix(); foam.setMatrixAt(i, d.matrix) } foam.instanceMatrix.needsUpdate = true
    if (W.emit && Math.random() < dt * 10) W.emit(FX + (Math.random() - .5) * 2.2, .3, FZ + .4, ['#e8f6ff', '#bfe2ee'], 1, { v: .6, up: 1.4, g: .8, size: .08, life: 1 }) })
  W.lights.push({ x: FX, y: 2, z: FZ + 2, color: '#a8dcff', power: 10, dist: 9 })

  // грот за водопадом: тёмный пол, светящиеся грибы, кости неудачника
  { const [x, z] = GLEN.grotto; add('leaf', -66, .02, 43.4, 3.2, .04, 4.4, '#2a2630'); 
    for (let i = 0; i < 4; i++) DECO.mush(at(-67.2 + (i % 2) * 2.4, 41.9 + i * .9, r() * 3, .8, false), r, true)
    const b = at(-64.9, 43.4, .4, 1, false); b('solid', 0, .08, 0, .5, .12, .14, '#d8cfc0'); b('solid', .3, .1, .2, .22, .2, .22, '#e0d8c8'); b('solid', -.25, .05, .25, .6, .06, .06, '#d8cfc0')
    W.lights.push({ x, y: 1.4, z: z + .4, color: '#7fe0ff', power: 7, dist: 6 }) }
  return { blocked: (x, z) => x < -60.5 && z > 40 && z < 46.5 }
}
// ель, растущая на уступе: та же порода, приподнятая на высоту скалы
function spruceUp(a, r, y) { const b = (l, x, yy, z, ...o) => a(l, x, yy + y, z, ...o); b('trunk', 0, .75, 0, .42, 1.5, .42, BARK); for (let k = 0; k < 5; k++) { const f = k / 4, w = (2.6 - f * 1.9) * (.92 + r() * .16); b(k % 2 ? 'skirt' : 'skirt2', 0, .95 + k * .62, 0, w, 1.1 - f * .2, w, shade('#2c4a3c', .98 + f * .5), 0, r() * 6, 0) } }

// ─── Густота: мелочи вдоль троп и под деревьями ───  zone — для каких мест, box — где
export function scatter(C, f, r, box, o) {
  const { at } = C, [x0, x1, z0, z1] = box, near = [], ok = (x, z, q) => !near.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < q * q)
  const free = (x, z, rd = .8, wd = .9) => f.road(x, z) > rd && f.water(x, z) > wd && !o.skip?.(x, z)
  const plan = [['moss', o.moss, 1.6], ['fallen', o.fallen, 4.5], ['mush', o.mush, 1], ['twigs', o.twigs, 1], ['stump', o.stump, 1.6], ['fern', o.fern, .8]]
  for (const [k, n, gap] of plan) for (let i = 0, c = 0; c < n && i < n * 40; i++) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (!free(x, z, k === 'fallen' ? 2 : .6) || !ok(x, z, gap)) continue; c++; near.push([x, z])
    if (k === 'fallen') { const yaw = r() * 6.28, L = 3.6 + r() * 2.6; DECO.fallen(at(x, z, yaw, 1, false), r, L); const dx = Math.cos(yaw), dz = -Math.sin(yaw); for (let s = -L / 2; s <= L / 2; s += .8) o.circ(x + dx * s, z + dz * s, .36) }
    else if (k === 'moss') { const s = .7 + r() * 1; DECO.moss(at(x, z, r() * 6, 1, false), r, o.rock, s); if (s > 1.1) o.circ(x, z, .45 * s) }
    else if (k === 'stump') { DECO.stump(at(x, z, r() * 6, 1, false), r); o.circ(x, z, .36) }
    else if (k === 'fern') { const a = at(x, z, r() * 6, 1, false); a('fern', 0, .02, 0, 1.4 + r() * .8, 1 + r() * .5, 1.4 + r() * .8, shade(o.fernC || '#3f6a3c', .8 + r() * .4), 0, r() * 6) }
    else DECO[k](at(x, z, r() * 6, 1, false), r, k === 'mush' && o.dark && r() < .4)
  }
}

// ─── Атмосфера края ───  zones: { зона: { leaf: цвета | null, beams: 0…1 } }
export function atmosphere(W, f, zones) {
  // падающие листья и хвоя вокруг героя
  const N = 70, lm = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .11), lm, N), d = new THREE.Object3D(), c = new THREE.Color(), L = Array.from({ length: N }, (_, i) => ({ x: 0, y: -1, z: 0, s: .4 + (i % 7) * .07, p: i * 1.7 }))
  leaves.frustumCulled = false; W.group.add(leaves)
  // лучи сквозь кроны: наклонные полосы, ступенчатый край
  const bt = tex(cv(16, 64, g => { for (let y = 0; y < 64; y++) for (let x = 0; x < 16; x++) { const e = Math.min(x, 15 - x) / 7.5, v = Math.min(1, e * 1.6) * Math.sin(y / 64 * Math.PI) ** .7, q = Math.floor(v * 5) / 5; g.fillStyle = `rgba(255,255,255,${q})`; g.fillRect(x, y, 1, 1) } }))
  const bm = new THREE.MeshBasicMaterial({ map: bt, color: '#ffe2a8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), beams = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 11), bm.clone()); m.rotation.set(-.35, 0, .55); m.visible = false; W.group.add(m); return m })
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return s - Math.floor(s) }
  W.anim.push((t, dt, h) => {
    if (!h) return; const Z = zones[f.zone(h.x, h.z)] || {}, cols = Z.leaf
    for (let i = 0; i < N; i++) { const q = L[i]; if (q.y < 0) { if (!cols || Math.random() > .04) { d.scale.setScalar(0); d.updateMatrix(); leaves.setMatrixAt(i, d.matrix); continue } q.x = h.x + (Math.random() - .5) * 22; q.z = h.z + (Math.random() - .6) * 18; q.y = 4 + Math.random() * 4; leaves.setColorAt(i, c.set(cols[i % cols.length])) }
      q.y -= q.s * dt; const w = Math.sin(t * 1.6 + q.p); d.position.set(q.x + w * .5, q.y, q.z + Math.cos(t * 1.1 + q.p) * .3); q.x += dt * .25; d.rotation.set(t * 2 + q.p, q.p, w * 1.2); d.scale.setScalar(1); d.updateMatrix(); leaves.setMatrixAt(i, d.matrix) }
    leaves.instanceMatrix.needsUpdate = true; if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true
    // лучи стоят на месте в мире: клетки по 10 м, в каждой со своим случаем
    const ci = Math.floor(h.x / 10), cj = Math.floor(h.z / 10); let k = 0
    for (let a = -2; a <= 2 && k < beams.length; a++) for (let b = -2; b <= 1 && k < beams.length; b++) { const i = ci + a, j = cj + b, s = hash(i, j), x = i * 10 + 2 + s * 6, z = j * 10 + 2 + hash(j, i) * 6, zz = zones[f.zone(x, z)]; if (!zz?.beams || s > zz.beams || f.road(x, z) < -1 || f.water(x, z) < 0) continue; const m = beams[k++], dd = Math.hypot(x - h.x, z - h.z); m.visible = true; m.position.set(x, 4.4, z); m.material.opacity = Math.max(0, 1 - dd / 20) * (.09 + Math.sin(t * .4 + s * 9) * .035) }
    for (; k < beams.length; k++) beams[k].visible = false
  })
}
// туман над водой: несколько слоёв мазков медленно ползут
export function waterMist(W, spots) {
  const mt = tex(cv(64, 64, g => { const q = rng(7); for (let i = 0; i < 70; i++) { const x = q() * 64, y = q() * 64, w = 6 + q() * 14; g.fillStyle = `rgba(255,255,255,${.25 + q() * .35})`; g.fillRect(x | 0, y | 0, w | 0, 2 + (q() * 3 | 0)) } }), [3, 3])
  for (const [x, z, s, y] of spots) for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), new THREE.MeshBasicMaterial({ map: mt.clone(), color: '#d6e6ea', transparent: true, opacity: .08, depthWrite: false })); m.material.map.repeat.set(2, 2); m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping; m.rotation.x = -Math.PI / 2; m.position.set(x, (y || .28) + k * .35, z); W.group.add(m); W.anim.push((t, dt, h) => { m.visible = !!h && Math.abs(h.x - x) < s + 20 && Math.abs(h.z - z) < s + 18; if (!m.visible) return; m.material.map.offset.set(t * (.006 + k * .004), t * .003 * (k ? -1 : 1)); m.material.opacity = .06 + Math.sin(t * .3 + k * 2) * .025 }) }
}

// частицы своего места: у каждого места свой цвет и своя повадка (rise — вверх, fall — вниз, drift — кружат, blink — мерцают)
export function motes(W, zoneAt, cfg) {
  const N = 90, m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false }), N), d = new THREE.Object3D(), c = new THREE.Color(), P = Array.from({ length: N }, (_, i) => ({ x: 0, y: 0, z: 0, l: 0, s: i * .77 })); m.frustumCulled = false; W.group.add(m); let last
  W.anim.push((t, dt, h) => {
    if (!h) return; const zn = zoneAt(h.x, h.z), Z = cfg[zn]; m.visible = !!Z; if (!Z) return; const fresh = zn !== last; last = zn
    for (let i = 0; i < N; i++) { const p = P[i]; if (i >= Z.n) { d.scale.setScalar(0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); continue }
      if (fresh || p.l <= 0) { p.x = h.x + (Math.random() - .5) * 26; p.z = h.z + (Math.random() - .6) * 20; p.y = Z.mode === 'fall' ? 3 + Math.random() * 4 : Z.mode === 'rise' ? Math.random() * .6 : .3 + Math.random() * 3; p.l = 3 + Math.random() * 4; m.setColorAt(i, c.set(Z.c[i % Z.c.length]).multiplyScalar(Z.glow || 1.3)) }
      p.l -= dt; const k = Z.v || .5; if (Z.mode === 'rise') p.y += dt * k; else if (Z.mode === 'fall') { p.y -= dt * k; p.x += Math.sin(t + p.s) * dt * .4 } else { p.x += Math.sin(t * .7 + p.s) * dt * k; p.z += Math.cos(t * .6 + p.s * 1.3) * dt * k; p.y += Math.sin(t * 1.1 + p.s) * dt * .2 }
      const a = Z.mode === 'blink' ? Math.max(0, Math.sin(t * 3 + p.s * 5)) : Math.min(1, p.l, 1); d.position.set(p.x, Math.max(.05, p.y), p.z); d.rotation.set(t + p.s, p.s, 0); d.scale.setScalar((Z.size || .07) * (.4 + a * .6) * (p.y < 0 ? 0 : 1)); d.updateMatrix(); m.setMatrixAt(i, d.matrix) }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
}
