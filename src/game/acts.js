// Мини-игры в самом мире, как «Выплыть» в Саду: камера подъезжает, герой работает руками,
// искры, пламя, пар и брызги — настоящие, в 3D. Поверх экрана — только тонкая шкала и большая кнопка (ui/Act.jsx).
// Виды: forge (горн), brew (котёл), bake (печь), darts (дротики), cat (Мурка), wish (фонтан), lock (замок сундука, game/lock.js).
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { prop } from './voxel.js'
import * as R from './rules.js'
import * as LK from './lock.js'
import * as DG from '../sea/digs.js'

let E = null, G = null, sparks = null, A = null
export function init(o) { E = o.E; G = o.G; sparks = o.sparks }
export const active = () => !!A
const rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k
const lam = (c, e, ei = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000', emissiveIntensity: ei })
const box = (w, h, d, m, x = 0, y = 0, z = 0, g) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; g?.add(q); return q }
// где встать: свободное место рядом, и чтобы в сторону dx тоже было свободно
function spotNear(dx, dz, far = 1.2) {
  const W = G.W, x0 = G.pos.x, z0 = G.pos.z
  for (let r = 0; r < 4; r += .3) for (let a = 0; a < 6.28; a += .5) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (W.blocked(x, z, .45)) continue; if (W.blocked(x + dx * far, z + dz * far, .45) || W.blocked(x + dx * far * .5, z + dz * far * .5, .4)) continue; return [x, z] }
  return [x0, z0]
}
function hud(o) { set({ act: o }) }
function begin(kind, o) {
  const H = E.hero(); G.keys.clear(); G.pad.x = G.pad.z = 0; const g = new THREE.Group(); G.W.group.add(g)
  A = { kind, t: 0, g, H, wasWeapon: H.weapon?.visible, held: null, down: false, ...o }
  if (H.weapon) H.weapon.visible = false; return A
}
function holdProp(mesh, rx = Math.PI / 2, ry = 0, rz = 0) { const H = A.H; A.held = H.hold(mesh, 'aR', rx, ry, rz) }
export function end() {
  if (!A) return; const a = A; A = null; a.g.parent?.remove(a.g); a.light && a.light.parent?.remove(a.light); a.light2 && a.light2.parent?.remove(a.light2); if (a.held) a.held.parent?.remove(a.held)
  a.cut?.(); const H = a.H; H.task = null; if (H.weapon) H.weapon.visible = a.wasWeapon !== false; E.look(null); hud(null); a.done?.(); E.commit()
}
export function input(down) { if (!A) return; const was = A.down; A.down = down; if (down && !was) A.tap?.() ; if (!down && was) A.up?.() }
export function tick(dt) { if (!A) return false; A.t += dt; if (A.dir != null) G.dir = A.dir; E.disarm(); try { A.step(dt) } catch (e) { console.error(e); end() } return true }
const say = (t, k = 'good') => toast(t, k)

// ═══ ГОРН: пять ударов молотом в такт; клинок раскаляется добела от точных ═══
export function forge() {
  let [x, z] = spotNear(1, 0), a = begin('forge', {}); G.pos.set(x, 0, z); const H = a.H; A.dir = 2
  const ax = x + 1.05, g = a.g; z += .3
  const iron = lam('#3a3a44'), dark = lam('#24242a'), wood = lam('#5a3a22'), blade = lam('#4a2014', '#ff5a1a', .4)
  box(.42, .32, .36, dark, ax, .16, z, g); box(.3, .14, .3, wood, ax, .4, z, g); box(.78, .16, .3, iron, ax, .55, z, g); const horn = new THREE.Mesh(new THREE.ConeGeometry(.1, .32, 6), iron); horn.rotation.z = Math.PI / 2; horn.position.set(ax + .52, .57, z); g.add(horn)
  const bl = box(.7, .035, .1, blade, ax - .05, .655, z, g); box(.16, .05, .05, wood, ax - .47, .655, z, g)
  // жаровня с углями за наковальней
  const coal = lam('#2a1410', '#ff6a1a', 1.4); box(.6, .5, .5, dark, ax + .3, .25, z - 1.05, g); const coals = box(.5, .08, .4, coal, ax + .3, .52, z - 1.05, g); const flames = [0, 1, 2].map(i => { const f = new THREE.Mesh(new THREE.ConeGeometry(.08, .34, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd04a' : '#ff7a2a', transparent: true, opacity: .85 })); f.position.set(ax + .15 + i * .15, .72, z - 1.05); g.add(f); return f })
  a.light = new THREE.PointLight('#ff8a3a', 1.4, 6, 1.6); a.light.position.set(ax, 1.1, z - .2); E.scene().add(a.light)
  holdProp(prop('hammer')); E.look({ x: x + .6, z, d: 8.6, t: 800, p: 36, h: .55 })
  a.i = 0; a.mx = 0; a.v = .85; a.c = rnd(.3, .7); a.w = .2; a.q = 0; a.heat = .15; a.hits = []; a.swing = -1; a.flash = 0; a.cool = 0
  a.tap = () => { if (a.i >= 5 || a.swing >= 0 || a.cool > 0) return; a.swing = 0; a.at = a.mx; H.play('chop', 1.35); sfx('swing') }
  a.step = dt => {
    for (const [i, f] of flames.entries()) { f.scale.set(1, .8 + Math.sin(a.t * 11 + i * 2) * .25, 1); f.position.y = .72 + Math.sin(a.t * 9 + i) * .02 }
    a.flash = Math.max(0, a.flash - dt * 4); a.light.intensity = 1.1 + a.heat * 1.6 + a.flash * 4 + Math.sin(a.t * 13) * .1; blade.emissiveIntensity = .3 + a.heat * 2.2 + a.flash; blade.emissive.setHSL(.04 + a.heat * .09, 1, .45 + a.heat * .2); coal.emissiveIntensity = 1.2 + Math.sin(a.t * 7) * .3
    if (Math.random() < dt * 6) sparks.emit(ax + .3, .6, z - 1.05, ['#ff9a3a', '#ffd04a'], 1, { v: .3, up: 1.2, g: -.4, size: .04, life: .9 })
    if (a.i < 5) { a.mx += a.v * dt; if (a.mx > 1 || a.mx < 0) { a.v = -a.v; a.mx = cl(a.mx, 0, 1) } }
    if (a.swing >= 0) { a.swing += dt; if (a.swing > .42) { a.swing = -1; const off = Math.abs(a.at - a.c) / (a.w / 2), q = cl(1 - off, 0, 1), perfect = off < .3; a.i < 5 && 0; a.q += q; a.hits.push(perfect ? 2 : q > 0 ? 1 : 0); a.heat = cl(a.heat + q * .17, 0, 1); a.flash = perfect ? 1.4 : q * .7; sfx(q > 0 ? 'anvil' : 'thunk'); if (perfect) buzz('heavy'); E.shake(perfect ? .25 : .1)
      sparks.emit(ax - .05, .7, z, perfect ? ['#ffffff', '#fff2a8', '#ffd04a'] : ['#ffd04a', '#ff8a2a'], perfect ? 46 : q > 0 ? 22 : 6, { v: 3.4, up: 2.6, g: 7, size: .045, life: .75 }); a.i++
      if (a.i < 5) { a.c = rnd(.15, .85); a.w = Math.max(.12, a.w - .02); a.v = Math.sign(a.v) * (Math.abs(a.v) + .15) } else { a.cool = 1.6; setTimeout(() => quench(a), 700) } } }
    a.cool = Math.max(0, a.cool - dt)
    hud({ kind: 'forge', title: 'Горн Харды', hint: 'Бейте, когда метка в светлой полосе', meter: { x: a.mx, c: a.c, w: a.w }, dots: a.hits, n: 5, btn: a.i < 5 ? 'Удар молотом' : 'Закалка…' })
  }
  const quench = a => { if (A !== a) return; sfx('hiss'); for (let i = 0; i < 6; i++) setTimeout(() => sparks.emit(ax - .05, .8, z, ['#e8eef4', '#c8d0d8'], 10, { v: .5, up: 2.2, g: -1.2, size: .1, life: 1.4 }), i * 90); blade.emissiveIntensity = 0; a.heat = 0; H.play('cheer')
    const n = a.q >= 4.2 ? 3 : a.q >= 3 ? 2 : a.q >= 1.6 ? 1 : 0; a.stars = n
    a.done = () => { if (n === 3) R.giveBuff(G.hero, 'Клинок мастерской закалки', { hit: 2, crit: 1 }, 40); else if (n === 2) R.giveBuff(G.hero, 'Закалённый клинок', { hit: 1, crit: 1 }, 30); else if (n === 1) R.giveBuff(G.hero, 'Подправленный клинок', { hit: 1 }, 20)
      say(n === 3 ? 'Клинок звенит, как колокол. Харда молча кивает: высшая похвала. +2 к попаданию и +1 к криту на 40 минут' : n === 2 ? 'Добрая закалка. +1 к попаданию и криту на полчаса' : n === 1 ? 'Сойдёт. +1 к попаданию на 20 минут' : 'Перекалили. Харда цокает языком: «В воду надо было, а не в небо»', n ? 'good' : 'warn') }
    hud({ kind: 'forge', title: 'Горн Харды', stars: n, dots: a.hits, n: 5, fin: 1 }); setTimeout(() => end(), 2400) }
}

// ═══ КОТЁЛ: держите жар, чтобы пузырь был в зелёной полосе ═══
export function brew(kind) {
  const [x, z] = spotNear(1, 0), a = begin('brew', {}); G.pos.set(x, 0, z); const H = a.H; A.dir = 2; H.task = 'stir'
  const cx = x + 1.05, g = a.g, col = kind === 'mp' ? ['#2a4aff', '#8ab8ff'] : ['#c8203a', '#ff7a8a']
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.46, .36, .52, 14, 1, true), new THREE.MeshLambertMaterial({ color: '#2a2a30', side: THREE.DoubleSide })); pot.position.set(cx, .62, z); g.add(pot); const bottom = new THREE.Mesh(new THREE.CircleGeometry(.36, 14), lam('#1a1a20')); bottom.rotation.x = -Math.PI / 2; bottom.position.set(cx, .37, z); g.add(bottom)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.46, .04, 6, 18), lam('#3a3a44')); rim.rotation.x = Math.PI / 2; rim.position.set(cx, .88, z); g.add(rim)
  const liqM = new THREE.MeshLambertMaterial({ color: col[0], emissive: col[1], emissiveIntensity: .5 }), liq = new THREE.Mesh(new THREE.CircleGeometry(.42, 16), liqM); liq.rotation.x = -Math.PI / 2; liq.position.set(cx, .8, z); g.add(liq)
  for (const [lx, lz] of [[-.3, -.2], [.3, -.2], [0, .32]]) box(.06, .38, .06, lam('#1a1a20'), cx + lx, .18, z + lz, g)
  const flames = [0, 1, 2, 3].map(i => { const f = new THREE.Mesh(new THREE.ConeGeometry(.09, .3, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd04a' : '#ff6a1a', transparent: true, opacity: .9 })); f.position.set(cx - .18 + i * .12, .2, z + (i % 2 ? .05 : -.05)); g.add(f); return f })
  a.light = new THREE.PointLight('#ff8a3a', 1, 5, 1.6); a.light.position.set(cx, .3, z + .3); E.scene().add(a.light); a.light2 = new THREE.PointLight(col[1], .8, 4, 1.6); a.light2.position.set(cx, 1.3, z); E.scene().add(a.light2)
  holdProp(prop('ladle'), Math.PI / 2 + .4); E.look({ x: x + .55, z, d: 9, t: 800, p: 38, h: .5 })
  a.y = .3; a.v = 0; a.zc = .5; a.zv = 0; a.p = .25; a.tt = 0; a.fin = false
  a.step = dt => { a.light.intensity = .5 + a.y * 2 + Math.sin(a.t * 12) * .1; for (const [i, f] of flames.entries()) f.scale.set(1, .5 + a.y * 1.4 + Math.sin(a.t * 13 + i * 2) * .2, 1); liq.position.y = .8 + Math.sin(a.t * 3) * .01; liqM.emissiveIntensity = .3 + a.y * .8
    if (Math.random() < dt * (3 + a.y * 14)) { sparks.emit(cx + rnd(-.3, .3), .82, z + rnd(-.3, .3), [col[1], '#ffffff'], 1, { v: .2, up: .9 + a.y, g: .5, size: .05 + a.y * .05, life: .6 }); if (Math.random() < .3) sfx('bubble') }
    if (a.y > .75 && Math.random() < dt * 10) sparks.emit(cx, 1, z, ['#d8d8e0'], 1, { v: .3, up: 1.4, g: -.6, size: .12, life: 1.3 })
    if (a.fin) return; a.tt += dt; a.v += (a.down ? 1.6 : -1.3) * dt; a.v = cl(a.v, -.9, .9); a.y = cl(a.y + a.v * dt, 0, 1); if (a.y === 0 || a.y === 1) a.v = 0
    if (Math.random() < dt * 1.4) a.zv = rnd(-.5, .5); a.zc = cl(a.zc + a.zv * dt, .15, .85); const inz = Math.abs(a.y - a.zc) < .14; a.inz = inz; a.p = cl(a.p + (inz ? .2 : -.08) * dt, 0, 1)
    if (a.p >= 1 || a.tt > 14) { a.fin = true; const n = a.p >= 1 ? (a.tt < 8 ? 4 : 3) : a.p > .6 ? 2 : a.p > .3 ? 1 : 0; G.hero.pots[kind] += n; sfx(n ? 'heal' : 'sizzle'); H.task = null; H.play(n ? 'cheer' : 'hit'); if (n) sparks.emit(cx, 1.1, z, [col[1], '#ffffff', '#ffe08a'], 40, { v: 2, up: 3, g: 3, size: .07, life: 1.1 })
      a.done = () => say(n ? `Котёл булькнул и отдал ${n} ${kind === 'hp' ? 'зелий здоровья' : 'зелий маны'}. Селена одобрительно хмыкает` : 'Варево свернулось. Пахнет мокрой собакой', n ? 'good' : 'warn'); hud({ kind: 'brew', title: 'Котёл Селены', stars: n >= 4 ? 3 : n >= 3 ? 2 : n ? 1 : 0, fin: 1 }); setTimeout(() => end(), 2200); return }
    hud({ kind: 'brew', title: 'Котёл Селены', hint: 'Держите, чтобы раздуть огонь. Пузырь — в зелёной полосе', tube: { y: a.y, z: a.zc, p: a.p, col }, btn: 'Держать жар', hold: 1 })
  }
}

// ═══ ПЕЧЬ: три каравая, вынуть, пока корка золотая ═══
export const BREADS = [['Медовый калач', { hp: 12 }], ['Вишнёвый пирог', { hit: 1 }], ['Ржаной каравай', { ac: 1 }], ['Булка с корицей', { mp: 10 }]]
export function bake(id) {
  const [x, z] = spotNear(1, 0, 1.6), a = begin('bake', {}); G.pos.set(x, 0, z); const H = a.H; A.dir = 2
  const ox = x + 1.55, g = a.g, brick = lam('#7a3a24'), brick2 = lam('#5a2a1a')
  for (let i = 0; i < 4; i++) box(.9, .2, .9, i % 2 ? brick : brick2, ox, .1 + i * .2, z, g)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.48, 12, 8, 0, 6.28, 0, Math.PI / 2), brick); dome.position.set(ox, .8, z); g.add(dome); box(.12, .5, .12, brick2, ox + .2, 1.35, z - .2, g)
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(.24, 12, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#ff8a2a' })); mouth.rotation.y = -Math.PI / 2; mouth.position.set(ox - .46, .82, z); g.add(mouth)
  box(.7, .06, .5, lam('#6a4426'), x + .35, .78, z + .95, g); for (const [lx, lz] of [[.05, .75], [.65, .75], [.05, 1.15], [.65, 1.15]]) box(.06, .76, .06, lam('#4a2a16'), x + lx, .38, z + lz, g)
  a.light = new THREE.PointLight('#ff7a2a', 1.6, 5, 1.6); a.light.position.set(ox - .7, .9, z); E.scene().add(a.light)
  const peel = new THREE.Group(); box(.05, .05, 1.2, lam('#8a6a3a'), 0, 0, .6, peel); box(.3, .02, .28, lam('#a8844a'), 0, 0, 1.25, peel); a.held = H.hold(peel, 'aR', Math.PI / 2, 0, 0)
  const loafM = new THREE.MeshLambertMaterial({ color: '#f0e0c0' }), loaf = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 7), loafM); loaf.scale.set(1.3, .65, 1); g.add(loaf)
  E.look({ x: x + .8, z: z + .3, d: 11, t: 800, p: 38, h: .5 })
  a.i = 0; a.k = 0; a.sp = rnd(.24, .34); a.got = []; a.st = 'in'; a.out = 0; const shelf = []
  const color = k => k < .55 ? new THREE.Color().setHSL(.11, .5 + k * .4, .88 - k * .3) : k < .78 ? new THREE.Color().setHSL(.1 - (k - .55) * .1, .8, .58 - (k - .55) * .6) : new THREE.Color().setHSL(.05, .4, Math.max(.06, .44 - (k - .78) * 1.2))
  a.tap = () => { if (a.st !== 'in') return; const k = a.k, gold = k > .55 && k < .78, raw = k <= .55; a.got.push(gold ? 'g' : raw ? 'r' : 'b'); sfx(gold ? 'coin' : raw ? 'miss' : 'sizzle'); H.play('stab', 1.2); a.st = 'out'; a.out = 0; if (gold) sparks.emit(ox - .4, .9, z, ['#ffe08a', '#fff6c8'], 22, { v: 1.4, up: 1.6, g: 2, size: .05, life: .9 }) }
  a.step = dt => { a.light.intensity = 1.4 + Math.sin(a.t * 10) * .25 + Math.sin(a.t * 23) * .1; mouth.material.color.setHSL(.07, 1, .5 + Math.sin(a.t * 8) * .06)
    if (a.st === 'in') { a.k += a.sp * dt; loaf.position.set(ox - .1, .78, z); loafM.color.copy(color(a.k)); if (a.k > .82 && Math.random() < dt * 14) sparks.emit(ox - .45, 1, z, ['#5a5a5a', '#888888'], 1, { v: .2, up: 1.2, g: -.5, size: .12, life: 1.2 }); if (a.k > 1.15) a.tap() }
    else if (a.st === 'out') { a.out = Math.min(1, a.out + dt * 2.4); const sx = x + .2 + a.i * .2, sz = z + .95; loaf.position.set(mix(ox - .1, sx, a.out), .78 + Math.sin(a.out * Math.PI) * .35 + (a.out >= 1 ? .07 : 0), mix(z, sz, a.out)); if (a.out >= 1) { const c = loaf.clone(); c.material = loafM.clone(); g.add(c); shelf.push(c); sparks.emit(c.position.x, c.position.y + .1, c.position.z, ['#e8e8f0'], 6, { v: .2, up: 1, g: -.4, size: .08, life: 1 }); a.i++; if (a.i >= 3) { a.st = 'end'; loaf.visible = false; fin() } else { a.st = 'in'; a.k = 0; a.sp = rnd(.24, .38) + a.i * .05 } } }
    if (a.st !== 'end') hud({ kind: 'bake', title: 'Печь Малуши', hint: 'Вынимайте, когда корка золотая', crust: Math.min(1, a.k), loaves: a.got, btn: 'Вынуть лопатой' }) }
  const fin = () => { const gN = a.got.filter(q => q === 'g').length, [n, m] = BREADS[id] || BREADS[0]; H.play(gN ? 'cheer' : 'hit')
    a.done = () => { if (!gN) { say('Угольки. Малуша смеётся до слёз и дарит вам корку: «Ешь, герой, на счастье»', 'warn'); return } const mm = Object.fromEntries(Object.entries(m).map(([q, v]) => [q, gN === 3 ? Math.ceil(v * 1.5) : v])); R.giveBuff(G.hero, `${n} своими руками`, mm, 15 + gN * 15); say(`${n} своими руками: ${gN} из 3 золотых. Сила хлеба на ${15 + gN * 15} минут`) }
    hud({ kind: 'bake', title: 'Печь Малуши', stars: gN, loaves: a.got, fin: 1 }); setTimeout(() => end(), 2400) }
}

// ═══ ДРОТИКИ: мишень на стойке, прицел гуляет по доске; после выпивки сильнее ═══
let boardTex = null
function dartboard() { if (boardTex) return boardTex; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R0 = [[128, '#2a1a10'], [118, '#1a1a1a'], [104, '#e8d8b0'], [78, '#a82a2a'], [54, '#e8d8b0'], [28, '#2a6a3a'], [12, '#c8203a']]; for (const [r, col] of R0) { x.fillStyle = col; x.beginPath(); x.arc(128, 128, r, 0, 7); x.fill() } x.strokeStyle = '#0006'; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; x.beginPath(); x.moveTo(128 + Math.cos(a) * 28, 128 + Math.sin(a) * 28); x.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); x.stroke() } return (boardTex = new THREE.CanvasTexture(c)) }
export function darts(bet) {
  const [x, z] = spotNear(0, -1, 3.4), a = begin('darts', {}); G.pos.set(x, 0, z); const H = a.H; a.dir = 1
  const bz = z - 3.6, by = 1.45, g = a.g, R1 = .46
  box(.08, by, .08, lam('#4a2a16'), x, by / 2, bz - .08, g); box(.5, .08, .5, lam('#4a2a16'), x, .04, bz - .08, g)
  const board = new THREE.Mesh(new THREE.CircleGeometry(R1, 32), new THREE.MeshLambertMaterial({ map: dartboard(), emissive: '#3a2a1a', emissiveIntensity: .3 })); board.position.set(x, by, bz); g.add(board); const back = new THREE.Mesh(new THREE.CylinderGeometry(R1 + .04, R1 + .04, .06, 24), lam('#3a2416')); back.rotation.x = Math.PI / 2; back.position.set(x, by, bz - .04); g.add(back)
  const aim = new THREE.Group(), am = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true }); const ring = new THREE.Mesh(new THREE.RingGeometry(.045, .062, 20), am); aim.add(ring); for (const [w, h] of [[.16, .012], [.012, .16]]) aim.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), am)); aim.children.forEach(c => c.renderOrder = 30); g.add(aim)
  a.light = new THREE.PointLight('#ffe0b0', 1.6, 5, 1.6); a.light.position.set(x + .3, by + .7, bz + .9); E.scene().add(a.light)
  E.look({ x, z: z - 1.6, d: 10, t: 800, p: 26, h: 1 })
  a.n = 0; a.sum = 0; a.fly = null; a.pts = []; const sway = .1 + (G.hero.buzz?.v || 0) * .085
  a.tap = () => { if (a.fly || a.n >= 3) return; const dx = aim.position.x - x, dy = aim.position.y - by, d = Math.hypot(dx, dy) / R1 * 128, p = d < 12 ? 50 : d < 28 ? 25 : d < 54 ? 15 : d < 78 ? 10 : d < 104 ? 5 : 0; H.play('throw', 1.3); sfx('swing')
    const dart = new THREE.Group(); box(.22, .02, .02, lam('#c8a060'), 0, 0, 0, dart); box(.06, .05, .005, lam('#2a6ac8'), -.12, 0, 0, dart); box(.06, .005, .05, lam('#2a6ac8'), -.12, 0, 0, dart); g.add(dart); a.fly = { dart, k: -.25, p, to: [aim.position.x, aim.position.y, bz + .1], from: [x + .2, 1.6, z - .3] }; a.n++ }
  a.step = dt => { const t = a.t, ay = by + Math.cos(t * 1.3) * sway * .8 + Math.sin(t * 4.7) * sway * .3, ax = x + Math.sin(t * 1.7) * sway + Math.sin(t * 3.9) * sway * .35; aim.position.set(ax, ay, bz + .02); aim.visible = a.n < 3 && !a.fly
    if (a.fly) { const f = a.fly; f.k += dt * 3; const k = cl(f.k, 0, 1); if (f.k > 0) { f.dart.position.set(mix(f.from[0], f.to[0], k), mix(f.from[1], f.to[1], k) + Math.sin(k * Math.PI) * .3, mix(f.from[2], f.to[2], k)); f.dart.rotation.y = Math.PI / 2; f.dart.rotation.z = .3 - k * .5 } else f.dart.position.set(...f.from)
      if (f.k >= 1) { a.fly = null; a.sum += f.p; sfx('thunk'); buzz('medium'); sparks.emit(f.to[0], f.to[1], f.to[2], f.p >= 25 ? ['#ffe08a', '#ffffff'] : ['#c8a060'], f.p >= 25 ? 18 : 5, { v: 1, up: 1, g: 3, size: .03, life: .6 }); E.pop([f.to[0], f.to[2]], f.p ? '+' + f.p : 'мимо', f.p >= 25 ? 'crit' : f.p ? 'heal' : 'miss')
        if (a.n >= 3) setTimeout(() => fin(), 700) } }
    if (!a.over) hud({ kind: 'darts', title: 'Дротики у камина', hint: 'Ловите миг, когда прицел в центре', score: a.sum, n: a.n, btn: a.n < 3 ? 'Бросить' : '…' }) }
  const fin = () => { a.over = 1; const m = a.sum >= 100 ? 3 : a.sum >= 60 ? 2 : a.sum >= 35 ? 1 : 0; G.hero.gold += bet * m; H.play(m >= 2 ? 'cheer' : m ? 'drink' : 'hit'); sfx(m >= 2 ? 'crit' : m ? 'coin' : 'fumble')
    a.done = () => say(m === 3 ? `${a.sum} очков! Таверна ревёт. Велес ставит кружку за свой счёт. Выигрыш: ${bet * 3}` : m === 2 ? `${a.sum} очков. Таверна хлопает. Ставка вдвое: ${bet * 2}` : m ? `${a.sum} очков. Своё вернули` : `${a.sum} очков. Пузырь качает головой: «Целился в доску, попал в судьбу»`, m ? 'good' : 'warn')
    hud({ kind: 'darts', title: 'Дротики у камина', score: a.sum, stars: m, fin: 1 }); setTimeout(() => end(), 2400) }
}

// ═══ МУРКА: гладить по шерсти; когда перевернётся пузом — руки прочь ═══
export function cat(rig) {
  if (!rig) return; const cp = rig.g.position, a = begin('cat', {}); G.pos.set(cp.x - .75, 0, cp.z + .05); const H = a.H; a.dir = 2; rig.face(-Math.PI / 2); H.task = null
  E.look({ x: cp.x - .3, z: cp.z, d: 9, t: 800, p: 38, h: .2 }); a.p = 0; a.mad = 0; a.belly = 0; a.next = rnd(3, 5); a.drag = 0; a.bit = 0; a.purT = 0
  const ready = !G.hero.catT || Date.now() - G.hero.catT > 30 * 60000
  a.stroke = d => { if (a.fin) return; if (a.belly > .5) { a.mad += Math.abs(d) * 2.5; if (a.mad > .6 && !a.bit) bite(); return } if (d > 0) { a.p = cl(a.p + d * .55, 0, 1); a.drag = .3; if ((a.purT -= 1) < 0) { sfx('purr'); a.purT = 6 } if (Math.random() < .25) sparks.emit(cp.x, .7, cp.z, ['#ff7a9a', '#ffb0c8'], 1, { v: .2, up: .9, g: -.3, size: .07, life: 1.2 }) } else { a.mad += -d * 1.2; if (a.mad > 1 && !a.bit) bite() } if (a.p >= 1) win() }
  const bite = () => { a.bit = 1; a.p = Math.max(0, a.p - .3); a.mad = 0; sfx('hurt'); buzz('heavy'); H.play('hit'); E.shake(.2); sparks.emit(cp.x - .3, .5, cp.z, ['#ff3a3a'], 8, { v: 1, up: .6, g: 3, size: .04, life: .5 }); toast('Мурка цапнула! Живот — запретная зона', 'warn'); setTimeout(() => { a.bit = 0 }, 900) }
  const win = () => { a.fin = 1; G.hero.catT = Date.now(); sfx('level'); buzz('good'); H.task = null; for (let i = 0; i < 4; i++) setTimeout(() => sparks.emit(cp.x, .8, cp.z, ['#ff7a9a', '#ffb0c8', '#ffffff'], 10, { v: .7, up: 1.6, g: -.4, size: .08, life: 1.6 }), i * 200)
    a.done = () => { if (ready) { R.giveBuff(G.hero, 'Кошачья удача', { crit: 1, evade: 1 }, 20); say('Мурка мурлычет так, что дрожит фонтан. «Кошачья удача»: +1 к криту и уклонению на 20 минут') } else say('Мурка мурлычет. Удачу уже дарила, но ей приятно', 'good') }
    hud({ kind: 'cat', title: 'Мурка', purr: 1, fin: 1, stars: 3 }); setTimeout(() => end(), 2200) }
  a.step = dt => { a.drag = Math.max(0, a.drag - dt); H.task = a.drag > 0 ? 'wipe' : null; a.mad = Math.max(0, a.mad - dt * .2)
    if (!a.fin) { a.next -= dt; if (a.next < 0 && a.belly <= 0) { a.belly = rnd(1.6, 2.6); a.next = rnd(4, 7); sfx('miss') } a.belly = Math.max(0, a.belly - dt) }
    rig.g.rotation.z = mix(rig.g.rotation.z, a.belly > .2 ? 1.5 : 0, Math.min(1, dt * 6)); rig.g.position.y = rig.g.rotation.z * .08
    if (!a.fin) hud({ kind: 'cat', title: 'Мурка', hint: a.belly > .2 ? 'Перевернулась пузом! Не трогать!' : 'Ведите пальцем слева направо по шерсти', purr: a.p, warn: a.belly > .2, btn: null, strip: 1 }) }
}

// ═══ ФОНТАН ЖЕЛАНИЙ: направление, потом сила; монета в плавающее кольцо ═══
export function wish() {
  const fx = 0, fz = 35, a = begin('wish', {}); G.pos.set(0, 0, 37.5); const H = a.H, g = a.g, WY = .45; a.dir = 1
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 6, 20), new THREE.MeshLambertMaterial({ color: '#ffd04a', emissive: '#ffb02a', emissiveIntensity: .8 })); ring.rotation.x = Math.PI / 2; g.add(ring)
  const arrow = new THREE.Group(); box(.04, .02, 1, new THREE.MeshBasicMaterial({ color: '#ffe08a' }), 0, 0, -.5, arrow); const tip = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 6), new THREE.MeshBasicMaterial({ color: '#ffe08a' })); tip.rotation.x = -Math.PI / 2; tip.position.z = -1.05; arrow.add(tip); arrow.position.set(0, WY + .05, 37); g.add(arrow)
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .015, 12), new THREE.MeshLambertMaterial({ color: '#ffd04a', emissive: '#a87a1a', emissiveIntensity: .4 })); coin.visible = false; g.add(coin)
  a.light = new THREE.PointLight('#ffd890', .9, 4, 1.6); a.light.position.set(0, 1.4, 35.6); E.scene().add(a.light)
  E.look({ x: 0, z: 36, d: 11, t: 800, p: 46, h: .3 }); a.ph = 0; a.ang = 0; a.pow = 0; a.rx = rnd(-.5, .5); a.rz = rnd(-.5, .5); a.vx = rnd(-.25, .25); a.vz = rnd(-.25, .25)
  a.tap = () => { if (a.ph === 0) { a.ph = 1; a.ang = Math.sin(a.t * 2.2) * .7; sfx('coin') } else if (a.ph === 1) { a.ph = 2; a.pow = (Math.sin(a.t * 3.1) + 1) / 2; H.play('throw', 1.2); sfx('swing'); const d = .9 + a.pow * 2.4; a.fly = { k: 0, x0: 0, z0: 37.3, x1: Math.sin(a.ang) * -d * -1, z1: 37.3 - Math.cos(a.ang) * d }; coin.visible = true } }
  a.step = dt => { a.rx += a.vx * dt; a.rz += a.vz * dt; if (Math.hypot(a.rx, a.rz) > .85 || Math.hypot(a.rx, a.rz) < .35) { a.vx = -a.vx; a.vz = -a.vz; a.rx += a.vx * dt * 2; a.rz += a.vz * dt * 2 } ring.position.set(fx + a.rx, WY + Math.sin(a.t * 2) * .01, fz + a.rz); ring.rotation.z = a.t
    if (a.ph === 0) arrow.rotation.y = -Math.sin(a.t * 2.2) * .7; else arrow.rotation.y = -a.ang; arrow.scale.z = a.ph === 1 ? .9 + ((Math.sin(a.t * 3.1) + 1) / 2) * 2.4 : 1.4; arrow.visible = a.ph < 2
    if (a.fly) { const f = a.fly; f.k = Math.min(1, f.k + dt * 1.4); coin.position.set(mix(f.x0, f.x1, f.k), 1.3 + (WY - 1.3) * f.k + Math.sin(f.k * Math.PI) * 1.1, mix(f.z0, f.z1, f.k)); coin.rotation.x += dt * 14
      if (f.k >= 1) { a.fly = null; coin.visible = false; const inWater = Math.hypot(f.x1 - fx, f.z1 - fz) < 1.12, hit = Math.hypot(f.x1 - ring.position.x, f.z1 - ring.position.z) < .24; sfx(inWater ? 'splash' : 'coin'); sparks.emit(f.x1, WY + .05, f.z1, ['#cfe8ff', '#ffffff'], inWater ? 26 : 6, { v: 1.2, up: 2, g: 6, size: .05, life: .7 }); fin(hit, inWater) } }
    if (!a.over) hud({ kind: 'wish', title: 'Фонтан желаний', hint: a.ph === 0 ? 'Поймайте направление стрелки' : 'Теперь сила броска', power: a.ph === 1 ? (Math.sin(a.t * 3.1) + 1) / 2 : null, btn: a.ph === 0 ? 'Направление' : a.ph === 1 ? 'Сила' : '…' }) }
  const fin = (hit, wet) => { a.over = 1; const q = G.hero; let msg
    if (hit) { const k = (Math.random() * 4) | 0; H.play('cheer'); sfx('level'); buzz('good'); for (let i = 0; i < 5; i++) setTimeout(() => sparks.emit(ring.position.x, WY + .1, ring.position.z, ['#ffd04a', '#ffffff', '#9ad8ff'], 12, { v: .8, up: 3, g: 2, size: .06, life: 1.4 }), i * 120)
      if (k === 0) { q.gold += 40 + q.lvl * 5; msg = `Вода вспыхивает золотом. На дне монеты, которых тут не было: ${40 + q.lvl * 5}` } else if (k === 1) { R.giveBuff(q, 'Желание сбылось', { crit: 1, hit: 1 }, 25); msg = 'Желание сбылось: +1 к попаданию и криту на 25 минут' } else if (k === 2) { q.xp = (q.xp || 0) + 30 + q.lvl * 15; msg = `Вы загадали стать сильнее. Фонтан засчитал: +${30 + q.lvl * 15} опыта` } else { q.pots.mp++; q.pots.hp++; msg = 'Из фонтана выплыли две склянки. Кто-то здесь очень добрый' } }
    else msg = wet ? ['Монета булькнула мимо кольца. Желание обиделось', 'Мимо. Фонтан делает вид, что не заметил'][(Math.random() * 2) | 0] : 'Монета звякнула о камень бортика и укатилась. Пончик её уже подобрал'
    a.done = () => say(msg, hit ? 'good' : ''); hud({ kind: 'wish', title: 'Фонтан желаний', stars: hit ? 3 : 0, fin: 1 }); setTimeout(() => end(), 2200) }
}
export function stroke(d) { A?.stroke?.(d) }
export function axis(v) { A?.axis?.(v) }
export function alt() { A?.alt?.() }
// замок сундука: сцена в game/lock.js
export function lock(c, tier, done) { if (A) return; LK.start({ E, G, sparks, begin, end, hud }, c, tier, done) }
export const dig = (at, done) => { if (!A) DG.dig({ E, G, sparks, begin, end, hud }, at, done) }, beam = done => { if (!A) DG.beam({ E, G, sparks, begin, end, hud }, done) }
export function quit() { if (A?.leave) return void A.leave(); if (A && !A.done) A.done = () => toast('Вы отошли. Монеты остались у хозяина', 'warn'); end() }
