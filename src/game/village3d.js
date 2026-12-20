// Деревня в 3D: земля с тропинками, постройки, жители и солдаты. sync() перестраивает всё по данным
import * as THREE from 'three'
import { base, ground, lam, px, cv, rng, P, glow, trees, tufts, roam, lantern } from './world.js'
import { heroRig, prop } from './voxel.js'
import { appear, randLook } from './looks.js'
import { building, buildGeo, lightOf } from './kit.js'
import * as V from './village.js'
const GW = 72, GH = 58, OX = GW / 2, OZ = GH / 2, mix = (x, z) => { let h = (x * 374761393 + z * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0 }
// одна клетка тропинки; на свободных краях она осыпается в траву
function tile(type, x, z, near) {
  return cv(16, 16, g => {
    const r = rng(mix(x, z)), dots = (n, c, w = 2, h = 1) => { for (let i = 0; i < n; i++) px(g, c[(r() * c.length) | 0], r() * 16, r() * 16, 1 + r() * w, 1 + r() * h) }
    if (type === 'dirt') { px(g, '#7a5f44', 0, 0, 16, 16); dots(26, ['#866a4c', '#6d543c', '#927656', '#624a35'], 4, 1) }
    if (type === 'gravel') { px(g, '#6f6672', 0, 0, 16, 16); dots(46, ['#8d8490', '#a69da8', '#5a525f', '#7d7482'], 2, 2) }
    if (type === 'plank') for (let y = 0; y < 16; y += 4) { px(g, ['#8a6444', '#7c593c', '#96704e'][(r() * 3) | 0], 0, y, 16, 4); px(g, '#4a3324', 0, y + 3, 16, 1); px(g, '#4a3324', (r() * 14) | 0, y, 1, 3); px(g, '#ffffff14', 0, y, 16, 1) }
    if (type === 'stone') { px(g, '#403846', 0, 0, 16, 16); for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) { const X = i * 8 + (j % 2 ? 4 : 0) + (z & 1 ? 2 : 0); px(g, ['#766c80', '#857a90', '#695f73', '#8f8499'][(r() * 4) | 0], X, j * 5.4, 7, 4.6); px(g, '#ffffff1a', X, j * 5.4, 7, 1) } }
    if (type === 'brick') { px(g, '#4a2a26', 0, 0, 16, 16); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) px(g, ['#a0543c', '#8f4a36', '#b06248', '#9a5a44'][(r() * 4) | 0], i * 6 + (j % 2) * 3, j * 4, 5, 3) }
    if (type === 'flower') { px(g, '#3f5c40', 0, 0, 16, 16); dots(20, ['#4a6b48', '#35503a', '#567a50'], 3, 1); px(g, '#8f8499', 4, 4, 8, 7); px(g, '#a59ab0', 4, 4, 8, 1); px(g, '#766c80', 5, 10, 6, 2); for (let i = 0; i < 5; i++) { const X = (r() * 15) | 0, Y = r() < .5 ? r() * 3 : 12 + r() * 3; px(g, ['#e2607f', '#f0c860', '#e8e4d8', '#b08ae0'][(r() * 4) | 0], X, Y, 2, 2) } }
    if (type === 'moon') { px(g, '#5a6a9a', 0, 0, 16, 16); px(g, '#a8bce8', 1, 1, 6, 6); px(g, '#93a8d8', 9, 1, 6, 6); px(g, '#93a8d8', 1, 9, 6, 6); px(g, '#b8caf0', 9, 9, 6, 6); px(g, '#e8f2ff', (r() * 13) | 0, (r() * 13) | 0, 2, 1); px(g, '#e8f2ff', (r() * 13) | 0, (r() * 13) | 0, 1, 2) }
    const cut = (f, n) => { if (!n) for (let i = 0; i < 16; i++) { const k = (r() * 2.6) | 0; if (k) f(i, k) } }; cut((i, k) => g.clearRect(i, 0, 1, k), near[0]); cut((i, k) => g.clearRect(16 - k, i, k, 1), near[1]); cut((i, k) => g.clearRect(i, 16 - k, 1, k), near[2]); cut((i, k) => g.clearRect(0, i, k, 1), near[3])
  })
}
const LAWN = ['#48693f', '#4f7145', '#567a4b', '#43623c']
export function buildVillage(name, data, own) {
  const W = base(name, data.n), r = rng(41); Object.assign(W, { bounds: [-22.6, 22.6, -17.6, 18.6], sky: '#3a3550', fog: [24, 58], hemi: ['#b8a8c8', '#5a4a40', 1.35], sun: ['#ffd2a0', 1.5], spawn: [0, 15.4], own })
  const gm = ground(W, GW, GH, 16, (g, w, h) => {
    px(g, '#2c4532', 0, 0, w, h); for (let i = 0; i < w * h / 30; i++) { const x = r() * w, y = r() * h, inn = Math.abs(x / 16 - OX) < 22.6 && Math.abs(y / 16 - OZ) < 17.6; px(g, (inn ? LAWN : ['#2a4230', '#324c38', '#27402f', '#385540'])[(r() * 4) | 0], x, y, 2 + r() * 6, 1 + r() * 3) }
    for (let i = 0; i < w * h / 240; i++) { const x = r() * w, y = r() * h; px(g, '#628a58', x, y, 1, 3); px(g, '#527a4c', x + 1, y + 1, 1, 2) }
    for (let z = 17; z < OZ; z++) for (let x = -2; x < 2; x++) g.drawImage(tile('dirt', x, z, [1, x < 1, 1, x > -2]), (x + OX) * 16, (z + OZ) * 16)
  }), G0 = W.groundCanvas, clean = cv(G0.width, G0.height, g => g.drawImage(G0, 0, 0)), gg = G0.getContext('2d'), map = gm.material.map
  let paths = {}
  const drawCell = (x, z) => { const X = (x + OX) * 16, Z = (z + OZ) * 16; gg.drawImage(clean, X, Z, 16, 16, X, Z, 16, 16); const t = paths[x + ',' + z]; if (t !== undefined) gg.drawImage(tile(V.PATHS[t].id, x, z, [paths[x + ',' + (z - 1)], paths[(x + 1) + ',' + z], paths[x + ',' + (z + 1)] ?? (z === 16 ? 0 : undefined), paths[(x - 1) + ',' + z]].map(q => q !== undefined)), X, Z) }
  W.path = (x, z, p) => { paths = p; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) drawCell(x + a, z + b); map.needsUpdate = true }
  // лес вокруг участка и плетень на въезде
  const rim = []; for (let i = 0; i < 150; i++) { const a = r() * 4 | 0, s = r(); rim.push(a === 0 ? [-30 + s * 60, -19.6 - r() * 5, 1.1 + r() * .5] : a === 1 ? [-24.6 - r() * 7, -20 + s * 42, 1 + r() * .4] : a === 2 ? [24.6 + r() * 7, -20 + s * 42, 1 + r() * .4] : [(s < .5 ? -1 : 1) * (5 + r() * 24), 21.6 + r() * 4, .62 + r() * .2]) }
  trees(W, rim, r, ['#2f5a49', '#3a6a4e', '#2a5040', '#7a5a33'])
  const edge = new THREE.Object3D(), fg = buildGeo('fence'), spots = []; for (let x = -22; x < 22; x += 2) { if (Math.abs(x + 1) > 2.2) spots.push([x + 1, 18.2, 0]); spots.push([x + 1, -17.9, 0]) } for (let z = -17; z < 18; z += 2) spots.push([-22.9, z + 1, 1], [22.9, z + 1, 1])
  const fences = new THREE.InstancedMesh(fg, building('fence').material, spots.length); spots.forEach(([x, z, q], i) => { edge.position.set(x, 0, z); edge.rotation.y = q * Math.PI / 2; edge.updateMatrix(); fences.setMatrixAt(i, edge.matrix) }); fences.castShadow = true; fences.frustumCulled = false; W.group.add(fences)
  W.box(-12.4, 18.3, 10.4, .3); W.box(12.4, 18.3, 10.4, .3); for (const s of [-1, 1]) lantern(W, s * 2.6, 17.9)
  // постройки
  let objs = [], solid = [], live = new THREE.Group(), lit = [], trig = []; W.group.add(live); const b0 = W.blocked, fixed = W.lights.slice()
  W.blocked = (x, z, R = .38) => b0(x, z, R) || solid.some(([a, b, hx, hz]) => Math.abs(x - a) < hx + R && Math.abs(z - b) < hz + R)
  const body = ([id, x, z, rot]) => { const i = V.item(id), f = (a, b) => (rot % 2 ? [b, a] : [a, b]); if (id === 'arch') return [-1.6, 1.6].map(k => { const c = Math.cos(rot * Math.PI / 2), s = Math.sin(rot * Math.PI / 2); return [x + k * c, z - k * s, .45, .45] }); const [hx, hz] = id === 'fence' ? f(1, .15) : id === 'wall' ? f(1, .38) : id === 'bench' ? f(.85, .28) : i.w === 1 ? [.32, .32] : f(i.w / 2 - (i.w > 4 ? .5 : .15), i.d / 2 - (i.d > 3 ? .5 : .15)); return [[x, z, hx, hz]] }
  W.sync = v => {
    for (const o of objs) live.remove(o); live.clear(); objs = []; solid = []; lit = []; trig = []; W.labels.length = 0; W.title = v.n; W.labels.push({ x: 0, y: 2.2, z: 18.4, text: 'На главную аллею', kind: 'gate' })
    for (const b of v.b) {
      const [id, x, z, rot] = b, m = building(id), a = rot * Math.PI / 2, [, d] = [0, V.item(id).d], out = k => [x + Math.sin(a) * k, z + Math.cos(a) * k]; m.position.set(x, 0, z); m.rotation.y = a; live.add(m); objs.push(m); solid.push(...body(b))
      const lh = lightOf(id); if (lh) { lit.push({ x, y: lh + .3, z: z + .2, color: id === 'obelisk' ? '#8fe0ff' : '#ff9c55', power: id === 'campfire' ? 24 : 16, dist: 9 }); const gl = glow(id === 'obelisk' ? '#8fe0ff' : '#ff9a4a', 3.2, .4); gl.position.set(x, lh, z); live.add(gl) } else if (d >= 4 && id !== 'fountain') { const [lx, lz] = out(d / 2 + .8); lit.push({ x: lx, y: 2, z: lz, color: id === 'magetower' ? '#a890ff' : '#ffa860', power: 10, dist: 6 }) }
      if (id === 'hall' || id === 'barracks') { const [tx, tz] = out(d / 2 + .55); trig.push({ x: tx, z: tz, r: 1, panel: id === 'hall' ? 'hall' : 'army' }); W.labels.push({ x: tx, y: id === 'hall' ? 4.6 : 3.4, z: tz - .6, text: id === 'hall' ? `Ратуша «${v.n}»` : 'Казарма', kind: 'door' }) } else if (d >= 4 && V.item(id).tab === 'army') W.labels.push({ x, y: 3, z: z + d / 2, text: V.item(id).name, kind: 'npc' })
    }
    paths = v.p; gg.drawImage(clean, 0, 0); for (const k in paths) drawCell(...k.split(',').map(Number)); map.needsUpdate = true
    W.lights.length = 0; W.lights.push(...fixed, ...lit); W.triggers.length = 0; W.triggers.push({ x: 0, z: 18.2, r: 1.1, to: 'town' }, ...(own ? trig : [])); people(v)
  }
  // жители гуляют, солдаты тренируются у казармы и ходят дозором
  let folk = [], sig = ''
  const soldier = k => { const U = V.UNITS[k], arm = { militia: ['armor', 0], spear: ['armor', 1], archer: ['armor', 1], rider: ['armor', 2], knight: ['armor', 4], mage: ['robe', 3] }[k], look = { ...appear('human', { ...randLook('human'), hc: (Math.random() * 7) | 0, cl: 0, cc: 2 }) }, q = heroRig('human', U.cls, U.w === 'spear' ? { ...look, nowep: 1 } : look, { w: U.w === 'spear' ? null : [U.w, k === 'knight' ? 2 : 1], a: arm, m: null }); if (U.w === 'spear') { q.armed = true; q.hold(prop('spear'), 'aR', .35) } return q }
  function people(v) {
    const homes = v.b.filter(b => V.item(b[0]).beds).length, s = JSON.stringify(v.u) + homes + v.b.find(b => b[0] === 'barracks'); if (s === sig) return; sig = s; for (const f of folk) W.group.remove(f.q.g); folk = []
    const all = Object.entries(v.u).flatMap(([k, n]) => Array(Math.min(n, 4)).fill(k)).slice(-12), B = v.b.find(b => b[0] === 'barracks'), put = (q, o) => { W.group.add(q.g); folk.push({ q, t: Math.random() * 3, sp: 1.4, ...o }) }
    all.forEach((k, i) => { const q = soldier(k); if (B && i < 5) { const a = B[3] * Math.PI / 2, X = (i - 2) * 1.35, Z = 5.2, x = B[1] + Math.cos(a) * X + Math.sin(a) * Z, z = B[2] - Math.sin(a) * X + Math.cos(a) * Z; if (!W.blocked(x, z, .3)) { q.g.position.set(x, 0, z); q.yaw = q.yawT = a; q.t = 0; q.task = 'train'; return put(q, { drill: 1 }) } } spot(q.g.position); put(q, {}) })
    for (let i = 0; i < Math.min(6, homes + 1); i++) { const race = ['human', 'human', 'elf', 'dwarf', 'orc', 'ash'][(Math.random() * 6) | 0], lk = { ...randLook(race), hc: (Math.random() * 8) | 0 }, q = heroRig(race, 'folk', { ...appear(race, lk), nowep: 1, kid: i === 2 ? 1 : 0 }); spot(q.g.position); put(q, { sp: i === 2 ? 2.4 : 1.2 }) }
  }
  const spot = p => { for (let i = 0; i < 60; i++) { const x = (Math.random() - .5) * 40, z = (Math.random() - .5) * 31; if (!W.blocked(x, z, .5)) return p.set(x, 0, z) } p.set(0, 0, 14) }
  W.anim.push((t, dt, h) => { for (const f of folk) {
    const p = f.q.g.position, far = h && Math.hypot(h.x - p.x, h.z - p.z); f.q.g.visible = far < 28; if (!f.q.g.visible) continue; let v = 0
    if (!f.drill) { if ((f.t -= dt) < 0 && !f.to) { const o = new THREE.Vector3(); const a = Math.random() * 6.28, R = 3 + Math.random() * 6; o.set(p.x + Math.cos(a) * R, 0, p.z + Math.sin(a) * R); f.to = o; f.k = 8 } if (f.to) { const dx = f.to.x - p.x, dz = f.to.z - p.z, l = Math.hypot(dx, dz); f.k -= dt; if (l < .15 || f.k < 0 || far < .9) { f.to = null; f.t = 1 + Math.random() * 5 } else { const s = Math.min(l, f.sp * dt), nx = p.x + dx / l * s, nz = p.z + dz / l * s; if (W.blocked(nx, nz, .3)) { f.to = null; f.t = .3; if (W.blocked(p.x, p.z, .2)) spot(p) } else { p.x = nx; p.z = nz; f.q.face(Math.atan2(dx, dz)); v = f.sp } } } }
    f.q.update(dt, v)
  } })
  for (const [k, x, z] of [['hen', 6, 11], ['hen', 7, 11.6], ['cat', -6, 2], ['rabbit', -19, 4], ['duck', -13, 12]]) roam(W, r, k, .6, x, z, 2, 1.2)
  // призрак постройки и рамка вокруг выбранной
  const gmat = new THREE.MeshLambertMaterial({ color: '#7fffb0', emissive: '#2a8a50', transparent: true, opacity: .62, depthWrite: false }), gh = new THREE.Mesh(buildGeo('hut'), gmat), plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#7fffb0', transparent: true, opacity: .35, depthWrite: false, fog: false })), gr = new THREE.Group(); plate.rotation.x = -Math.PI / 2; plate.position.y = .06; gh.renderOrder = 2; gr.add(gh, plate); gr.visible = false; W.group.add(gr)
  W.ghost = (o) => { gr.visible = !!o; if (!o) return; const c = o.bad ? '#ff6a5a' : o.pick ? '#ffd65a' : '#7fffb0'; gmat.color.set(c); gmat.emissive.set(c).multiplyScalar(.35); plate.material.color.set(c); gr.position.set(o.x, 0, o.z); plate.scale.set(o.w, o.d, 1); gh.visible = !!o.id; if (o.id) { gh.geometry = buildGeo(o.id); gh.rotation.y = o.rot * Math.PI / 2 } }
  tufts(W, 260, r, () => { const x = (r() - .5) * 60, z = (r() - .5) * 46; return Math.abs(x) < 23 && Math.abs(z) < 18.5 ? null : [x, z] }, ['#4f7a52', '#3f6646', '#5f8a58'])
  W.sync(data); W.disposeExtra = () => { gmat.dispose() }; return W
}
