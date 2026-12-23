// Взлом замка в самом мире: камера садится к сундуку, герой на колене ковыряет отмычкой, на крышке настоящий замок с шестернями.
// Правила прежние: ведёте отмычку, ищете точку; чем ближе, тем дальше идёт цилиндр. Давите мимо — отмычка гнётся и ломается.
import * as THREE from 'three'
import { S } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { moveKit } from './voxel.js'
import * as R from './rules.js'
import * as PK from './perks.js'
const PI = Math.PI, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a)
// вид замка: ширина точки, металл, что светится
export const TIERS = [
  { name: 'Простой замок', w: 15, face: ['#8a6a48', '#6a4c30', '#b08c60'], rim: '#5a5e68', bolt: '#8a8e98', rotor: '#a87c44', glow: '#ffb04a', gears: 2 },
  { name: 'Крепкий замок', w: 10, face: ['#a8742e', '#74481a', '#e8b860'], rim: '#6e4a1c', bolt: '#c8ccd8', rotor: '#d8a850', glow: '#ffd04a', gears: 3 },
  { name: 'Мастерский замок', w: 7, face: ['#34304a', '#1e1a30', '#7a6cb0'], rim: '#c89a40', bolt: '#e0b44c', rotor: '#4a4470', glow: '#b48aff', gears: 4 },
]
const TIP = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches ? 'Ведите пальцем, ищите точку. Держите кнопку, чтобы повернуть' : 'Ведите мышью или A и D, ищите точку. Держите пробел, чтобы повернуть'
const PICKS = 3
export function widthOf(h, tier) { return TIERS[tier].w + Math.max(0, R.mod(R.derive(h).s.dex)) * 1.5 + (h.cls === 'rogue' ? 4 : 0) + (PK.has(h, 'lucky') ? 2 : 0) - ((h.buzz?.v || 0) > 1.6 ? 3 : 0) }
// герой на колене: правая рука ведёт отмычку, левая держит натяжитель
const POSE = { a: 0, r: 0, s: 0, m: 1 }
moveKit.DO.lockpick = (p, t) => { const j = Math.sin(t * 60) * .05 * POSE.s, m = POSE.m, far = m > 0 ? p.aR : p.aL, near = m > 0 ? p.aL : p.aR, k = m > 0 ? [p.lL, p.lR] : [p.lR, p.lL]; p.up = -.24; k[0].x = -1.45; k[1].x = .95; p.torso.x = .34 + j; p.torso.y = .42 * m; p.head.x = .2 + Math.sin(t * 1.3) * .03; p.head.y = .25 * m; far.x = -1.5 - POSE.a * m * .22 + j; far.z = (.1 + POSE.a * m * .2) * m; near.x = -.78 - POSE.r * .2 + j; near.z = (-.12 + POSE.r * .12) * m }
// лицо замка: чеканка по металлу, крупными точками, как вся игра
function faceTex(T, tier) {
  const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), m = n / 2; let s = 7 + tier; const rr = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + .5 - m, dy = y + .5 - m, d = Math.hypot(dx, dy) / m, a = Math.atan2(dy, dx); let k = T.face[0]
    if (Math.abs(d - .93) < .03 || Math.abs(d - .5) < .025) k = T.face[1]; else if (Math.abs(d - .88) < .02) k = T.face[2]
    else if (d > .55 && d < .86) { const v = tier === 0 ? Math.sin(dy * .55 + Math.sin(dx * .2)) > .82 : tier === 1 ? Math.abs(Math.sin(a * 6) * .13 + .7 - d) < .025 || Math.abs(Math.sin(a * 6 + PI) * .13 + .7 - d) < .025 : Math.abs(((a / PI * 8 + 16) % 2) - 1) < .16 && d > .6 && d < .82 || Math.abs(d - .71) < .015; if (v) k = tier === 0 ? T.face[1] : T.face[2] }
    g.fillStyle = k; g.fillRect(x, y, 1, 1); const q = rr(); if (q < .16) { g.fillStyle = q < .08 ? '#0002' : '#fff1'; g.fillRect(x, y, 1, 1) } }
  g.fillStyle = '#fff3'; for (let i = 0; i < 9; i++) { const x = rr() * n, y = rr() * n, l = 4 + rr() * 9; for (let k = 0; k < l; k++) g.fillRect((x + k) | 0, (y + k * .4) | 0, 1, 1) }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t
}
const lam = (c, e = '#000', i = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e, emissiveIntensity: i }), glowM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q }, disc = (r, h, n = 20) => new THREE.CylinderGeometry(r, r, h, n).rotateX(PI / 2), bx = (x, y, z) => new THREE.BoxGeometry(x, y, z)
function gear(r, n, m, hole) { const g = new THREE.Group(); add(g, disc(r * .8, .022, 14), m); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, t = add(g, bx(r * .34, r * .3, .022), m, Math.cos(a) * r * .88, Math.sin(a) * r * .88); t.rotation.z = a } add(g, disc(r * .28, .03, 8), hole); return g }
export function buildLock(tier) {
  const T = TIERS[tier], g = new THREE.Group(), rim = lam(T.rim), bolt = lam(T.bolt), dark = lam('#1a1418'), o = { g, T, bolts: [], gears: [], lamps: [] }
  // скоба, обнимающая сундук, и засовы, которые уходят внутрь
  for (const s of [-1, 1]) add(g, bx(.1, .1, .05), rim, s * .33, 0, -.03); add(g, bx(.12, .2, .05), rim, 0, .33, -.03)
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.z = PI / 4 + i * PI / 2; const q = add(b, bx(.17, .052, .04), bolt, .33, 0, -.012); add(b, bx(.022, .075, .055), bolt, .425, 0, -.012); g.add(b); o.bolts.push(b) ; void q }
  const plate = add(g, disc(.3, .06, 28), rim), face = add(g, new THREE.CircleGeometry(.282, 36), new THREE.MeshLambertMaterial({ map: faceTex(T, tier) }), 0, 0, .0315); void plate; void face
  add(g, new THREE.TorusGeometry(.295, .024, 6, 32), rim, 0, 0, .026); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * PI * 2; add(g, bx(.03, .03, .022), bolt, Math.cos(a) * .295, Math.sin(a) * .295, .048).rotation.z = a }
  // окошки с шестернями
  for (let i = 0; i < T.gears; i++) { const a = PI / 2 + (i + .5) / T.gears * PI * 2 * (T.gears === 2 ? 1 : 1), x = Math.cos(a) * .205, y = Math.sin(a) * .205; add(g, new THREE.CircleGeometry(.062, 16), dark, x, y, .033); const q = gear(.056, 9, lam(i % 2 ? '#d8b060' : '#b8bcc8'), dark); q.position.set(x, y, .046); g.add(q); o.gears.push([q, i % 2 ? -1 : 1]) }
  // огоньки по кругу: сколько прошёл цилиндр
  for (let i = 0; i < 9; i++) { const a = PI * 1.25 - i / 8 * PI * 1.5, m = new THREE.MeshBasicMaterial({ color: '#2a2024', fog: false }); add(g, bx(.022, .022, .014), m, Math.cos(a) * .152, Math.sin(a) * .152, .037).rotation.z = a; o.lamps.push(m) }
  // цилиндр со скважиной
  const rot = o.rot = new THREE.Group(); rot.position.z = .05; g.add(rot); add(rot, disc(.125, .05, 24), lam(T.rotor)); add(rot, new THREE.TorusGeometry(.12, .012, 5, 24), bolt, 0, 0, .024); add(rot, bx(.012, .03, .006), dark, 0, .1, .027)
  add(rot, new THREE.CircleGeometry(.032, 14), dark, 0, .022, .0262); add(rot, bx(.032, .085, .002), dark, 0, -.025, .0262)
  o.hole = glowM(T.glow, 0); add(rot, new THREE.CircleGeometry(.024, 12), o.hole, 0, .022, .028); add(rot, bx(.02, .07, .002), o.hole, 0, -.022, .028); o.halo = glowM(T.glow, 0); const hl = add(g, new THREE.CircleGeometry(.24, 24), o.halo, 0, 0, .085); hl.castShadow = false
  // натяжитель торчит вниз и крутится вместе с цилиндром
  const steel = lam('#b8bcc8', '#3a4050', .3), wr = new THREE.Group(); wr.position.set(0, -.045, .03); rot.add(wr); add(wr, bx(.016, .016, .07), steel, 0, 0, .03); const arm = add(wr, bx(.018, .2, .014), steel, 0, -.095, .062); void arm; add(wr, bx(.03, .05, .02), lam('#4a2a1a'), 0, -.2, .062)
  // отмычка: щуп, гнущаяся часть и кожаная ручка
  const pk = o.pick = new THREE.Group(); pk.position.set(0, .015, .085); g.add(pk); const lean = new THREE.Group(); lean.rotation.x = .5; pk.add(lean); o.pm = lam('#d8dce8', '#5a6070', .35); add(lean, bx(.013, .17, .013), o.pm, 0, .075, 0); add(lean, bx(.03, .013, .013), o.pm, .008, -.012, 0)
  const bend = o.bend = new THREE.Group(); bend.position.y = .155; lean.add(bend); add(bend, bx(.014, .16, .014), o.pm, 0, .075, 0); add(bend, bx(.034, .14, .034), lam('#7a3e20'), 0, .215, 0); add(bend, bx(.038, .018, .038), bolt, 0, .15, 0); add(bend, bx(.038, .018, .038), bolt, 0, .285, 0)
  return o
}
// с какого наклона камеру ничто не заслоняет: стены подземелья, кроны, крыши
function openPitch(W, x, y, z, d, h, m) {
  const rc = new THREE.Raycaster(), L = []; W.group.updateMatrixWorld(); W.group.traverseVisible(o => { if (!o.isMesh) return; const m = [].concat(o.material)[0]; if (m && !m.transparent && m.depthWrite !== false) L.push(o) })
  let best = [99, 58]; for (const p of [28, 36, 44, 52, 60]) { const a = p * PI / 180, C = new THREE.Vector3(x, .9 + h + Math.sin(a) * d, z + Math.cos(a) * d); let bad = 0; for (const [dx, dy] of [[0, 0], [-1.05 * m, .7], [.4 * m, .3], [-1 * m, 0], [-1 * m, -.35], [.4 * m, -.35]]) { const T = new THREE.Vector3(x + dx, y + dy, z), v = T.clone().sub(C), l = v.length(); rc.set(C, v.normalize()); rc.near = d - 1.25; rc.far = l - .35; try { if (rc.intersectObjects(L, false).length) bad++ } catch { } } if (bad < best[0]) best = [bad, p]; if (!bad) break }
  return best
}
// ctx: E, G, sparks, begin, end, hud — от game/acts.js; done(res): clean, ok, fail, roll или leave
export function start({ E, G, sparks, begin, end, hud }, c, tier, done) {
  const h = G.hero, T = TIERS[tier], rogue = h.cls === 'rogue', width = widthOf(h, tier), total = PICKS + (rogue ? 1 : 0), back = [G.pos.x, G.pos.z], loc = S.loc, z0 = c.z + (c.g ? .34 : .43), a = begin('lock', {}), H = a.H, w2 = H.weapon2, L = buildLock(tier)
  if (w2) w2.visible = false; const portrait = innerWidth / innerHeight < .8, D = portrait ? 5 : 5.2, lift = -.34, tz = z0 + .1, view = m => { const q = openPitch(G.W, c.x, .42, tz, D * (portrait ? 1.2 : 1), lift, m); return [q[0] + (G.W.blocked(c.x - m * 1.12, z0 + .12, .2) ? .6 : 0), q[1], m] }, L1 = view(1), [, pit, side] = L1[0] < .7 ? L1 : (q => (q[0] < L1[0] ? q : L1))(view(-1)) // герой садится с той стороны, где его видно
  POSE.m = side; G.pos.set(c.x - side * 1.12, 0, z0 + .06); a.dir = side > 0 ? 2 : 3; H.task = 'lockpick'; 
  const tilt = -Math.min(.75, pit * PI / 180 * .72); L.g.position.set(c.x, .47, z0 + .1); L.g.scale.setScalar(1.28); L.g.rotation.x = tilt; a.g.add(L.g)
  a.light = new THREE.PointLight('#ffd2a0', 0, 5, 1.5); a.light.position.set(c.x + side * .55, 1.5, z0 + 1.3); a.light2 = new THREE.PointLight(T.glow, 0, 2.6, 1.6); a.light2.position.set(c.x, .5, z0 + .5); E.scene().add(a.light, a.light2)
  E.look({ x: c.x - side * (portrait ? .2 : .32), z: tz, d: D, t: 900, p: pit, h: lift, near: 1.25 }); sfx('key')
  Object.assign(a, { a: rnd(-20, 20), r: 0, s: 0, sweet: rnd(-80, 80), picks: total, broke: 0, ax: 0, st: 'pick', lag: 0, jam: 0, bits: [], tk: 0 }); if (import.meta.env?.DEV) window.__lock = a
  const world = (x, y, z = .1) => L.g.localToWorld(new THREE.Vector3(x, y, z)), spit = (n, cols, o) => { const p = world(0, .02); sparks.emit(p.x, p.y, p.z, cols, n, o) }
  const leave = res => { if (a.gone) return; a.gone = 1; if (w2) w2.visible = true; if (S.loc === loc) G.pos.set(back[0], 0, back[1]); a.done = null; end(); done(res) }
  a.cut = () => { if (w2) w2.visible = true } // мир сменился посреди взлома
  a.leave = () => { if (a.st === 'pick') leave('leave') }; a.alt = () => { if (a.st === 'pick') leave('roll') }
  a.stroke = d => { if (a.st === 'pick' && !a.down) a.a = cl(a.a + d * 95, -90, 90) }; a.axis = v => { a.ax = v }
  const chunk = (geo, m, p, v) => { const q = add(a.g, geo, m, p.x, p.y, p.z); a.bits.push({ q, v, w: [rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)] }) }
  const snap = () => { a.picks--; a.broke++; a.s = 0; a.jam = .75; a.block = 1; sfx('snap'); buzz('heavy'); E.shake(.16); const p = world(Math.sin(a.a * PI / 180) * .2, Math.cos(a.a * PI / 180) * .2, .2); chunk(bx(.02, .13, .02), lam('#d8dce8'), p, [rnd(-.8, .8), 2.4, 1.2]); chunk(bx(.034, .15, .034), lam('#7a3e20'), p, [rnd(-1, 1), 2, 1.5]); sparks.emit(p.x, p.y, p.z, ['#ffffff', '#ffd890', '#ff9a4a'], 16, { v: 1.8, up: 1.4, g: 6, size: .026, life: .5 }); H.play('hit', 1.4); if (a.picks <= 0) { a.st = 'fail'; a.k = 0 } }
  const win = () => { a.st = 'win'; a.k = 0; sfx('clunk'); buzz('good'); E.shake(.1); spit(30, [T.glow, '#ffffff', '#ffe08a'], { v: 1.6, up: 1.3, g: 1.5, size: .035, life: .8 }) }
  // замок отваливается, крышка поднимается, изнутри бьёт свет
  const openUp = broken => { a.st = 'open'; a.k = 0; a.fall = [rnd(-.3, .3), 1.3, 1.1]; c.lifted = 1; c.lid(); H.task = null; H.play(broken ? 'roar' : 'cheer'); sfx('door'); a.light2.color.set('#ffd46a'); a.light2.position.set(c.x, .85, z0 - .2); a.light2.distance = 4
    if (!broken) { const m = glowM('#ffb84a', .2); a.beam = new THREE.Mesh(new THREE.CylinderGeometry(.62, .34, 1.5, 18, 1, true), m); m.side = THREE.DoubleSide; a.beam.position.set(c.x, 1.2, z0 - .42); a.g.add(a.beam) } }
  a.step = dt => {
    a.lag = Math.min(1, a.lag + dt * 1.6); let max = 90, near = 0
    if (a.st === 'pick') {
      a.jam = Math.max(0, a.jam - dt); if (!a.down) a.block = 0; const hold = a.down && !a.block && a.jam <= 0 && a.lag > .5; if (!a.down) a.a = cl(a.a + a.ax * 95 * dt, -90, 90)
      const off = Math.abs(a.a - a.sweet); near = off <= width ? 1 : Math.max(0, 1 - (off - width) / 50); max = 90 * near
      if (hold) { const r0 = a.r; a.r = Math.min(max, a.r + 150 * dt); if ((a.r / 11 | 0) !== (r0 / 11 | 0)) { sfx('tick'); spit(2, [T.glow, '#ffffff'], { v: .5, up: .5, g: 2, size: .018, life: .35 }) }
        if (a.r >= max - .5 && max < 89.5) { a.s += dt; if ((a.tk -= dt) < 0) { a.tk = .13; sfx('creak'); spit(2, ['#ffb06a', '#ffffff'], { v: .7, up: .4, g: 4, size: .016, life: .3 }) } if (a.s > .8) snap() } else a.s = Math.max(0, a.s - dt * 2); if (a.r >= 89.5) win() }
      else { a.r = Math.max(0, a.r - 260 * dt); a.s = Math.max(0, a.s - dt * 3) }
    } else if (a.st === 'win') { a.r = 90; a.s = 0; near = 1; if ((a.k += dt) > .5) openUp(false) }
    else if (a.st === 'fail') { a.r = Math.max(0, a.r - 260 * dt); a.k += dt; if (a.k > .55 && !a.hit) { a.hit = 1; H.task = null; H.play('chop', 1.3); sfx('swing') } if (a.k > 1.1) { sfx('anvil'); E.shake(.4); buzz('heavy'); const p = world(0, 0); for (let i = 0; i < 7; i++) chunk(bx(rnd(.04, .1), rnd(.04, .09), .04), lam(i % 2 ? T.rim : T.bolt), p, [rnd(-1.6, 1.6), rnd(1, 2.8), rnd(.4, 1.8)]); spit(34, ['#ffffff', '#ffd890', '#ff8a3a'], { v: 3, up: 2, g: 7, size: .035, life: .7 }); L.pick.visible = false; openUp(true); L.g.visible = false } }
    else { a.k += dt; const f = a.fall; if (L.g.visible) { f[1] -= 7 * dt; L.g.position.x += f[0] * dt; L.g.position.z += f[2] * dt; L.g.position.y += f[1] * dt; L.g.rotation.x = Math.max(-1.5, L.g.rotation.x - dt * 2.4); if (L.g.position.y < .05) { L.g.position.y = .05; if (f[1] < -1) { sfx('thunk'); f[1] *= -.28; f[0] *= .5; f[2] *= .5 } else f.fill(0) } }
      if (L.g.visible && Math.random() < dt * 40) sparks.emit(c.x + rnd(-.35, .35), .6, z0 - .35 + rnd(-.2, .2), ['#ffd04a', '#fff2b0', '#ffb02a'], 1, { v: .3, up: 2, g: 1.4, size: .045, life: .9 }); if (a.k > 1.15) return leave(L.g.visible ? (a.broke ? 'ok' : 'clean') : 'fail') }
    // всё, что видно на замке
    const turn = a.r / 90, sh = a.s > 0 ? Math.sin(a.t * 70) * a.s * .05 : 0; L.rot.rotation.z = -a.r * PI / 180; for (const [q, d] of L.gears) q.rotation.z = d * a.r * .09; L.bolts.forEach(b => (b.children.forEach((q, i) => { q.position.x = (i ? .425 : .33) - turn * .13 })))
    L.lamps.forEach((m, i) => m.color.set(turn * 9 > i + .4 ? (a.s > .35 ? '#ff6a3a' : T.glow) : '#2a2024')); L.pick.visible = (a.st === 'pick' && a.jam <= .25 || a.st === 'win') && a.picks > 0; L.pick.rotation.z = -(a.a * PI / 180) + sh; L.pick.position.y = .015 - Math.max(0, a.jam) * .1; L.bend.rotation.z = -Math.sign(a.a || 1) * a.s * .6; L.bend.rotation.x = a.s * .35; L.pm.emissive.set(a.s > .2 ? '#ff5a2a' : '#5a6070'); L.pm.emissiveIntensity = .35 + a.s * 1.6
    const gl = a.st === 'win' ? 1 : turn * .85; L.hole.opacity = mix(L.hole.opacity, gl, Math.min(1, dt * 12)); L.halo.opacity = a.st === 'win' ? .3 * (1 - a.k) : turn * turn * .06; a.light.intensity = (loc === 'dungeon' ? .6 : 1.5) * a.lag + Math.sin(a.t * 9) * .12; a.light2.intensity = a.st === 'open' ? (L.g.visible ? 3 : 1) * Math.min(1, a.k * 4) : .2 + gl * .75; if (a.beam) { a.beam.material.opacity = .17 * Math.min(1, a.k * 5) * (1 - Math.max(0, a.k - .8) * 2); a.beam.rotation.y = a.t }
    for (const b of a.bits) { b.v[1] -= 8 * dt; b.q.position.x += b.v[0] * dt; b.q.position.y += b.v[1] * dt; b.q.position.z += b.v[2] * dt; if (b.q.position.y < .03) { b.q.position.y = .03; b.v = [0, 0, 0]; b.w = [0, 0, 0] } b.q.rotation.x += b.w[0] * dt; b.q.rotation.y += b.w[1] * dt; b.q.rotation.z += b.w[2] * dt }
    POSE.a = a.a / 90; POSE.r = turn; POSE.s = a.s
    const live = a.st === 'pick'; hud({ kind: 'lock', title: T.name, hint: live ? (a.s > .3 ? 'Трещит! Отпустите' : a.down && a.r > 60 ? 'Почти…' : TIP) : a.st === 'fail' ? 'Отмычки кончились. Придётся ломать' : a.st === 'win' ? 'Щёлк!' : '', picks: Array.from({ length: total }, (_, i) => i < a.picks), warn: a.s > .3, aim: 1, btn: live ? 'Повернуть' : null, hold: 1, altText: live ? 'Сбить замок' : null })
  }
}
