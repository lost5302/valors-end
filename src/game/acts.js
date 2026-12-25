// Мини-игры в самом мире, как «Выплыть» в Саду: камера подъезжает, герой работает руками,
// искры, пламя, пар и брызги — настоящие, в 3D. Поверх экрана — только тонкая шкала и большая кнопка (ui/Act.jsx).
// Виды: forge (горн), brew (котёл), bake (печь), darts (дротики), cat (Мурка), wish (фонтан), lock (замок сундука, game/lock.js).
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { prop } from './voxel.js'
import * as R from './rules.js'
const bump = (h, k, n = 1) => { if (!h) return; const l = (h.log ||= {}); (l.ev ||= {})[k] = (l.ev[k] || 0) + n }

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
const HOW = { forge: ['Метка бегает по полосе', 'Бейте, когда она в светлой середине', 'Пять ударов: чем точнее, тем крепче клинок'], brew: ['Держите кнопку — огонь сильнее, отпустите — слабее', 'Пузырь должен быть в зелёной полосе', 'Полоса сама гуляет — следуйте за ней'], bake: ['Корка темнеет на глазах', 'Вынимайте, когда метка в золотой рамке', 'Три каравая подряд'], darts: ['Прицел сам гуляет по мишени', 'Бросайте, когда он в центре', 'Три дротика: 100 очков — ставка втрое'], cat: ['Водите пальцем слева направо', 'Когда Мурка легла на спину — не трогайте', 'Гладьте, пока она не замурлычет'], wish: ['Золотое кольцо плавает вокруг колонны', 'Голубая метка показывает, куда упадёт монетка', 'Когда метка позеленела в кольце — бросайте'] }
function hud(o) { if (o && !o.how && !o.fin && HOW[o.kind]) o.how = HOW[o.kind]; set({ act: o }) }
function begin(kind, o) {
  const H = E.hero(); G.keys.clear(); G.pad.x = G.pad.z = 0; const g = new THREE.Group(); G.W.group.add(g)
  A = { kind, t: 0, g, H, wasWeapon: H.weapon?.visible, held: null, down: false, ...o }
  if (H.weapon) H.weapon.visible = false; try { G.W.clearView?.(G.pos.x, G.pos.z) } catch (e) {} return A
}
function holdProp(mesh, rx = Math.PI / 2, ry = 0, rz = 0) { const H = A.H; A.held = H.hold(mesh, 'aR', rx, ry, rz) }
export function end() {
  if (!A) return; { const st = S.act; if (st?.fin && A.kind) { const h = G.hero; bump(h, 'mg'); bump(h, 'mg_' + A.kind); if ((st.stars || 0) >= 3) { bump(h, 'mg3'); bump(h, 'mg3_' + A.kind) } } } const a = A; A = null; a.g.parent?.remove(a.g); a.light && a.light.parent?.remove(a.light); a.light2 && a.light2.parent?.remove(a.light2); if (a.held) a.held.parent?.remove(a.held)
  a.cut?.(); const H = a.H; H.task = null; if (H.weapon) H.weapon.visible = a.wasWeapon !== false; try { G.W.clearView?.() } catch (e) {} E.look(null); hud(null); a.done?.(); E.commit()
}
export function input(down) { if (!A) return; const was = A.down; A.down = down; if (down && !was) A.tap?.() ; if (!down && was) A.up?.() }
export function tick(dt) { if (!A) return false; if (A.slow > 0) { A.slow -= dt; dt *= .22 } A.t += dt; if (A.dir != null) G.dir = A.dir; E.disarm(); try { A.step(dt) } catch (e) { console.error(e); end() } return true }
const say = (t, k = 'good') => toast(t, k)

// ═══ ГОРН: пять ударов молотом в такт; клинок раскаляется добела от точных ═══
// opt.title — чей горн, opt.done(stars) — что сделать с закалкой (перековка у кузнеца); без него — временная закалка клинка
export function forge(opt = {}) {
  let [x, z] = spotNear(1, 0), a = begin('forge', {}); G.pos.set(x, 0, z); const H = a.H; A.dir = 2; const TT = opt.title || 'Горн Харды'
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
    hud({ kind: 'forge', title: TT, hint: 'Бейте, когда метка в светлой полосе', meter: { x: a.mx, c: a.c, w: a.w }, dots: a.hits, n: 5, btn: a.i < 5 ? 'Удар молотом' : 'Закалка…' })
  }
  const quench = a => { if (A !== a) return; sfx('hiss'); for (let i = 0; i < 6; i++) setTimeout(() => sparks.emit(ax - .05, .8, z, ['#e8eef4', '#c8d0d8'], 10, { v: .5, up: 2.2, g: -1.2, size: .1, life: 1.4 }), i * 90); blade.emissiveIntensity = 0; a.heat = 0; H.play('cheer')
    const n = a.q >= 4.2 ? 3 : a.q >= 3 ? 2 : a.q >= 1.6 ? 1 : 0; a.stars = n
    a.done = opt.done ? () => opt.done(n) : () => { if (n === 3) R.giveBuff(G.hero, 'Клинок мастерской закалки', { hit: 2, crit: 1 }, 40); else if (n === 2) R.giveBuff(G.hero, 'Закалённый клинок', { hit: 1, crit: 1 }, 30); else if (n === 1) R.giveBuff(G.hero, 'Подправленный клинок', { hit: 1 }, 20)
      say(n === 3 ? 'Клинок звенит, как колокол. Харда молча кивает: высшая похвала. +2 к попаданию и +1 к криту на 40 минут' : n === 2 ? 'Добрая закалка. +1 к попаданию и криту на полчаса' : n === 1 ? 'Сойдёт. +1 к попаданию на 20 минут' : 'Перекалили. Харда цокает языком: «В воду надо было, а не в небо»', n ? 'good' : 'warn') }
    hud({ kind: 'forge', title: TT, stars: n, dots: a.hits, n: 5, fin: 1 }); setTimeout(() => end(), 2400) }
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
  // мишень ставим туда, где есть 3,6 шага свободного места: лучше всего перед героем «вглубь» кадра, иначе сбоку
  const W = G.W, x0 = G.pos.x, z0 = G.pos.z, D = [[0, -1], [1, 0], [-1, 0], [0, 1]]; let pick = null
  for (let r = 0; r < 6 && !pick; r += .5) for (let a = 0; a < 6.28 && !pick; a += .6) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (W.blocked(x, z, .45)) continue; for (const d of D) { let ok = true; for (let k = .6; k <= 3.9; k += .3) if (W.blocked(x + d[0] * k, z + d[1] * k, k > 3.3 ? .25 : .4)) { ok = false; break } if (ok) { pick = [x, z, d]; break } } }
  const [x, z, [dx, dz]] = pick || [x0, z0, [0, -1]], a = begin('darts', {}); G.pos.set(x, 0, z); const H = a.H; a.dir = dz < 0 ? 1 : dz > 0 ? 0 : dx > 0 ? 2 : 3
  const L = 3.6, bx = x + dx * L, bz = z + dz * L, lx = -dz, lz = dx, by = 1.45, g = a.g, R1 = .46, yaw = Math.atan2(-dx, -dz)
  const stand = new THREE.Group(); stand.position.set(bx, 0, bz); stand.rotation.y = yaw; g.add(stand)
  box(.08, by, .08, lam('#4a2a16'), 0, by / 2, -.08, stand); box(.5, .08, .5, lam('#4a2a16'), 0, .04, -.08, stand)
  const board = new THREE.Mesh(new THREE.CircleGeometry(R1, 32), new THREE.MeshLambertMaterial({ map: dartboard(), emissive: '#3a2a1a', emissiveIntensity: .35 })); board.position.set(0, by, 0); stand.add(board); const back = new THREE.Mesh(new THREE.CylinderGeometry(R1 + .04, R1 + .04, .06, 24), lam('#3a2416')); back.rotation.x = Math.PI / 2; back.position.set(0, by, -.04); stand.add(back)
  const aim = new THREE.Group(), am = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true }); aim.add(new THREE.Mesh(new THREE.RingGeometry(.045, .062, 20), am)); for (const [w, h] of [[.16, .012], [.012, .16]]) aim.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), am)); aim.children.forEach(c => c.renderOrder = 30); aim.position.z = .03; stand.add(aim)
  a.light = new THREE.PointLight('#ffe0b0', 1.8, 5, 1.6); a.light.position.set(bx - dx * .9, by + .7, bz - dz * .9); E.scene().add(a.light)
  E.look({ x: x + dx * 1.6, z: z + dz * 1.6, d: 10, t: 800, p: 26, h: 1 })
  a.n = 0; a.sum = 0; a.fly = null; const sway = .1 + (G.hero.buzz?.v || 0) * .085
  a.tap = () => { if (a.fly || a.n >= 3) return; const d = Math.hypot(aim.position.x, aim.position.y - by) / R1 * 128, p = d < 12 ? 50 : d < 28 ? 25 : d < 54 ? 15 : d < 78 ? 10 : d < 104 ? 5 : 0; H.play('throw', 1.3); sfx('swing')
    const dart = new THREE.Group(); box(.02, .02, .22, lam('#c8a060'), 0, 0, 0, dart); box(.005, .05, .06, lam('#2a6ac8'), 0, 0, .12, dart); box(.05, .005, .06, lam('#2a6ac8'), 0, 0, .12, dart); stand.add(dart); a.fly = { dart, k: -.25, p, to: [aim.position.x, aim.position.y, .1], from: [-.2, 1.6, L - .3] }; a.n++ }
  a.step = dt => { const t = a.t, ay = by + Math.cos(t * 1.3) * sway * .8 + Math.sin(t * 4.7) * sway * .3, ax = Math.sin(t * 1.7) * sway + Math.sin(t * 3.9) * sway * .35; aim.position.set(ax, ay, .03); aim.visible = a.n < 3 && !a.fly
    if (a.fly) { const f = a.fly; f.k += dt * 3; const k = cl(f.k, 0, 1); f.dart.position.set(mix(f.from[0], f.to[0], k), mix(f.from[1], f.to[1], k) + Math.sin(k * Math.PI) * .3, mix(f.from[2], f.to[2], k)); f.dart.rotation.x = -.3 + k * .4
      if (f.k >= 1) { a.fly = null; a.sum += f.p; sfx('thunk'); buzz('medium'); const wx = bx + lx * f.to[0] * (dz ? -1 : 1), wz = bz + lz * f.to[0]; sparks.emit(bx, f.to[1], bz, f.p >= 25 ? ['#ffe08a', '#ffffff'] : ['#c8a060'], f.p >= 25 ? 18 : 5, { v: 1, up: 1, g: 3, size: .03, life: .6 }); E.pop([bx, bz], f.p ? '+' + f.p : 'мимо', f.p >= 25 ? 'crit' : f.p ? 'heal' : 'miss')
        if (a.n >= 3) setTimeout(() => fin(), 700) } }
    if (!a.over) hud({ kind: 'darts', title: 'Дротики у камина', hint: 'Ловите миг, когда прицел в центре', score: a.sum, n: a.n, btn: a.n < 3 ? 'Бросить' : '…' }) }
  const fin = () => { a.over = 1; const m = a.sum >= 100 ? 3 : a.sum >= 60 ? 2 : a.sum >= 35 ? 1 : 0; G.hero.gold += bet * m; H.play(m >= 2 ? 'cheer' : m ? 'drink' : 'hit'); sfx(m >= 2 ? 'crit' : m ? 'coin' : 'fumble')
    a.done = () => say(m === 3 ? `${a.sum} очков! Таверна ревёт. Борин ставит кружку за свой счёт. Выигрыш: ${bet * 3}` : m === 2 ? `${a.sum} очков. Таверна хлопает. Ставка вдвое: ${bet * 2}` : m ? `${a.sum} очков. Своё вернули` : `${a.sum} очков. Мимо. «Целился в доску, попал в судьбу»`, m ? 'good' : 'warn')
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
  // Герой у восточного края чаши, камера сверху-сбоку: видно всю воду. Золотое кольцо плавает по кругу у колонны,
  // по воде бежит метка, куда упадёт монетка. Три монетки на одно желание
  const fx = 0, fz = 35, WY = .46, a = begin('wish', {}); G.pos.set(2.55, 0, 35.2); const H = a.H, g = a.g; a.dir = 3
  const ringM = new THREE.MeshLambertMaterial({ color: '#ffd04a', emissive: '#ffb02a', emissiveIntensity: 1.1 }), ring = new THREE.Mesh(new THREE.TorusGeometry(.27, .045, 6, 24), ringM); ring.rotation.x = Math.PI / 2; g.add(ring)
  const halo = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending })); halo.rotation.x = -Math.PI / 2; g.add(halo)
  const mk = marker(g, '#9ad8ff', .2), trail = dots(g, 10, '#ffe8a0')
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .018, 14), new THREE.MeshLambertMaterial({ color: '#ffd04a', emissive: '#a87a1a', emissiveIntensity: .5 })); coin.visible = false; g.add(coin)
  a.light = new THREE.PointLight('#ffd890', 1.2, 5, 1.6); a.light.position.set(0, 1.6, 35); E.scene().add(a.light)
  try { G.W.clearView?.(fx, fz) } catch (e) {} E.look({ x: .9, z: 35.4, d: 8, t: 800, p: 56, h: .3 })
  a.n = 0; a.res = []; a.fly = null; a.won = false; const NS = 3, from = new THREE.Vector3(2.2, 1.35, 35.2)
  const ringAt = t => { const q = -t * .55, r = .72 + Math.sin(t * .9) * .12; return [fx + Math.cos(q) * r, fz + Math.sin(q) * r] }
  const aimAt = t => { const q = t * 1.25, r = .62 + Math.sin(t * 2.3) * .3; return [fx + Math.cos(q) * r, fz + Math.sin(q) * r] }
  a.tap = () => { if (a.fly || a.n >= NS || a.won) return; const [x1, z1] = aimAt(a.t); H.play('throw', 1.25); sfx('coin'); coin.visible = true; a.fly = { k: 0, x1, z1 }; a.n++ }
  a.step = dt => { const [rx, rz] = ringAt(a.t), [mx, mz] = aimAt(a.t); ring.position.set(rx, WY + Math.sin(a.t * 2) * .012, rz); ring.rotation.z = a.t; halo.position.set(rx, WY - .005, rz); halo.material.opacity = .25 + Math.sin(a.t * 4) * .1
    const over = Math.hypot(mx - rx, mz - rz) < .24; mk.visible = !a.fly && !a.won && a.n < NS; mk.position.set(mx, WY + .01, mz); mk.userData.mat.color.set(over ? '#5aff8a' : '#9ad8ff'); mk.scale.setScalar(over ? 1.3 : 1)
    if (mk.visible) trail(from, mk.position, .9); else trail(new THREE.Vector3(0, -9, 0), new THREE.Vector3(0, -9, 0), 0)
    if (Math.random() < dt * 3) sparks.emit(rx, WY + .05, rz, ['#ffe08a', '#fff6c8'], 1, { v: .2, up: .8, g: -.2, size: .04, life: 1 })
    if (a.fly) { const f = a.fly; f.k = Math.min(1, f.k + dt * 1.6); const k = f.k; coin.position.set(mix(from.x, f.x1, k), mix(from.y, WY, k) + Math.sin(k * Math.PI) * .9, mix(from.z, f.z1, k)); coin.rotation.x += dt * 16
      if (k >= 1) { a.fly = null; coin.visible = false; const [rx2, rz2] = ringAt(a.t), hit = Math.hypot(f.x1 - rx2, f.z1 - rz2) < .3; sfx('splash'); sparks.emit(f.x1, WY + .05, f.z1, ['#cfe8ff', '#ffffff'], hit ? 10 : 22, { v: 1, up: 1.8, g: 6, size: .05, life: .7 }); a.res.push(hit ? 2 : 0)
        if (hit) { a.won = true; juicy(a, 1); for (let i = 0; i < 8; i++) setTimeout(() => sparks.emit(rx2, WY + .1 + i * .15, rz2, ['#ffd04a', '#ffffff', '#9ad8ff'], 14, { v: .6, up: 3.4, g: 1.5, size: .07, life: 1.6 }), i * 90); E.pop([rx2, rz2], 'В кольцо!', 'crit'); setTimeout(() => fin(true), 900) }
        else { E.pop([f.x1, f.z1], 'Мимо', 'miss'); if (a.n >= NS) setTimeout(() => fin(false), 700) } } }
    if (!a.over) hud({ kind: 'wish', title: 'Фонтан желаний', hint: over ? 'Сейчас! Метка на кольце' : 'Голубая метка бежит по воде. Бросайте, когда она в золотом кольце', dots: a.res, n: NS, btn: a.n < NS && !a.won ? 'Бросить монетку' : '…', how: ['Золотое кольцо плавает вокруг колонны', 'Голубая метка показывает, куда упадёт монетка', 'Когда метка позеленела в кольце — бросайте. Три монетки'] }) }
  const fin = (hit) => { a.over = 1; const q = G.hero; let msg
    if (hit) { const k = (Math.random() * 4) | 0; H.play('cheer'); sfx('level')
      if (k === 0) { q.gold += 40 + q.lvl * 5; msg = `Вода вспыхивает золотом. На дне монеты, которых тут не было: ${40 + q.lvl * 5}` } else if (k === 1) { R.giveBuff(q, 'Желание сбылось', { crit: 1, hit: 1 }, 25); msg = 'Желание сбылось: +1 к попаданию и криту на 25 минут' } else if (k === 2) { q.xp = (q.xp || 0) + 30 + q.lvl * 15; msg = `Вы загадали стать сильнее. Фонтан засчитал: +${30 + q.lvl * 15} опыта` } else { q.pots.mp++; q.pots.hp++; msg = 'Из фонтана выплыли две склянки. Кто-то здесь очень добрый' }
      q.wishes = (q.wishes || 0) + 1; bump(q, 'wishwin') }
    else { H.play('hit'); msg = 'Три монетки мимо кольца. Фонтан делает вид, что не заметил' }
    a.done = () => say(msg, hit ? 'good' : ''); hud({ kind: 'wish', title: 'Фонтан желаний', stars: hit ? 3 - a.n + 1 : 0, dots: a.res, n: NS, fin: 1 }); setTimeout(() => end(), 2400) }
}
export function stroke(d) { A?.stroke?.(d) }
export function axis(v) { A?.axis?.(v) }
export function alt() { A?.alt?.() }
// замок сундука: сцена в game/lock.js
export function lock(c, tier, done) { if (A) return; LK.start({ E, G, sparks, begin, end, hud }, c, tier, done) }
export const dig = (at, done) => { if (!A) DG.dig({ E, G, sparks, begin, end, hud }, at, done) }, beam = done => { if (!A) DG.beam({ E, G, sparks, begin, end, hud }, done) }
export function quit() { if (A?.leave) return void A.leave(); if (A && !A.done) A.done = () => toast('Вы отошли. Монеты остались у хозяина', 'warn'); end() }

// ═══════════ Новые мини-игры в краях: лес, Поле, Сад, порт ═══════════
// Станция ставится при входе в край: ищем у входа ровный свободный коридор нужной длины.
function lane(W, sx, sz, len, rmin = 5, rmax = 22) {
  // сперва ищем дорожку «вглубь» кадра (на север): так её видно целиком и на узком экране телефона; потом вбок
  const ok = (x, z, d) => { for (let k = 0; k <= len; k += .5) if (W.blocked(x + d[0] * k, z + d[1] * k, 1)) return false
    for (let k = 1.5; k <= 9; k += 1.5) for (const t of [0, .5, 1]) if (W.blocked(x + d[0] * len * t, z + d[1] * len * t + k, .6)) return false; return true }
  for (const d of [[0, -1], [1, 0], [-1, 0]]) for (let r = rmin; r < rmax; r += 1.5) for (let a = 0; a < 6.28; a += .45) { const x = sx + Math.cos(a) * r, z = sz + Math.sin(a) * r; if (!W.blocked(x, z, 1.2) && ok(x, z, d)) return { x, z, d } }
  return null
}
// пушка в порту — у самой кромки причала, стволом в открытое море
function seaLane(W) { const sea = (x, z) => W.water(x, z) < -1
  for (let r = 0; r < 90; r += 2) for (const sg of [1, -1]) { const x = W.spawn[0] + r * sg; if (x < W.bounds[0] + 12 || x > W.bounds[1] - 12) continue; for (let z = -13; z < 2; z += .5) { if (W.blocked(x, z, .9) || sea(x, z)) continue; if (!sea(x, z - 2.2)) continue; let ok = true; for (let k = 3; k <= 14 && ok; k += 1) for (const lx of [-2.8, 0, 2.8]) if (!sea(x + lx, z - k)) { ok = false; break } if (ok) return { x, z, d: [0, -1] } } }
  return null }
const STATIONS = { forest: ['archery', 10.5, 'Стрельбище охотника'], field: ['shoes', 5, 'Подковы у лагеря'], garden: ['charm', 3, 'Корзина заклинателя'], port: ['cannon', 13, 'Пушка на причале'] }
export function decorate(W, loc) {
  const S0 = STATIONS[loc]; W.mg = null; if (!S0 || !W.spawn) return
  const st = (kind0 => kind0 === 'cannon' && W.water ? seaLane(W) : null)(S0[0]) || lane(W, W.spawn[0], W.spawn[1], S0[1], S0[0] === 'shoes' ? 12 : 5, S0[0] === 'shoes' ? 30 : 22) || lane(W, W.spawn[0], W.spawn[1], S0[1], 3, 40) || lane(W, 0, 0, S0[1], 0, 40); if (!st) return
  const [kind, len, name] = S0, { x, z, d: [dx, dz] } = st, ex = x + dx * len, ez = z + dz * len, g = new THREE.Group(); W.group.add(g)
  if (kind === 'archery') { for (const k of [6, 8.5, 10.5]) { const tx = x + dx * k, tz = z + dz * k; box(.08, 1.2, .08, lam('#5a4028'), tx, .6, tz, g); const t = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .16, 16), new THREE.MeshLambertMaterial({ map: dartboard() })); t.rotation.set(Math.PI / 2, 0, 0); t.rotation.y = Math.atan2(-dx, -dz); t.position.set(tx, 1.35, tz); g.add(t) } box(.9, .9, .9, lam('#c8a858'), x - dz * 1.3, .45, z + dx * 1.3, g) }
  if (kind === 'shoes') { box(.08, .5, .08, lam('#6a6a70'), ex, .25, ez, g); for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.TorusGeometry(.17, .035, 5, 12, Math.PI * 1.4), lam('#8a8a92')); h.rotation.x = -Math.PI / 2; h.position.set(ex + (i - 1) * .45, .03, ez + .6); g.add(h) } box(1.6, .06, 1.6, lam('#7a6a4a'), ex, .02, ez, g) }
  if (kind === 'charm') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.42, .34, .55, 12), lam('#a8844a')); b.position.set(ex, .28, ez); g.add(b); const lid = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .07, 12), lam('#8a6a3a')); lid.position.set(ex + .5, .04, ez + .3); g.add(lid); box(1.2, .05, .8, lam('#6a2a4a'), x, .03, z, g) }
  if (kind === 'cannon') { const c = cannonMesh(); c.position.set(x + dx * .9, 0, z + dz * .9); c.rotation.y = Math.atan2(dx, dz); g.add(c); for (let i = 0; i < 3; i++) { const b = barrel(); b.position.set(x + dx * (6 + i * 3) + (i - 1) * -dz * 1.2, .4, z + dz * (6 + i * 3) + (i - 1) * dx * 1.2); g.add(b) } }
  W.mg = { kind, x, z, d: st.d, len, g }; W.labels.push({ x, y: 2.2, z, text: name, kind: 'door' }); W.triggers.push({ x, z, r: 1.1, run: () => set({ panel: { id: 'mg_' + kind } }) })
}
function cannonMesh() { const c = new THREE.Group(); box(.7, .3, 1.1, lam('#5a4030'), 0, .35, 0, c); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .1, 12), lam('#3a2a1a')); w.rotation.z = Math.PI / 2; w.position.set(s * .4, .3, 0); c.add(w) } const p = new THREE.Group(); p.position.set(0, .62, 0); const tube = new THREE.Mesh(new THREE.CylinderGeometry(.13, .19, 1.4, 10), lam('#2a2a30')); tube.rotation.x = Math.PI / 2; tube.position.z = .45; p.add(tube); c.add(p); c.userData.pitch = p; return c }
function barrel() { const b = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .8, 10), lam('#8a5a2a')); b.castShadow = true; for (const y of [-.25, .25]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.33, .025, 4, 14), lam('#3a3a40')); r.rotation.x = Math.PI / 2; r.position.y = y; b.add(r) } return b }
const coolOk = k => { const h = G.hero, t = (h.mgT ||= {})[k] || 0; return Date.now() > t }
const coolSet = (k, min) => { (G.hero.mgT ||= {})[k] = Date.now() + min * 60000 }
function station(kind) { const M = G.W.mg; if (!M || M.kind !== kind) return null; return M }
// ── общие «сочные» штуки: метка, куда прилетит; пунктир траектории; щепки; замедление на попадании ──
function marker(g, col = '#ff5a3a', r = .55) { const m = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  const o = new THREE.Mesh(new THREE.RingGeometry(r * .78, r, 28), mat); o.rotation.x = -Math.PI / 2; m.add(o); const c = new THREE.Mesh(new THREE.CircleGeometry(r * .16, 12), mat); c.rotation.x = -Math.PI / 2; m.add(c)
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(r * .5, r * .08), mat); t.rotation.x = -Math.PI / 2; t.rotation.z = i * Math.PI / 2; t.position.set(Math.cos(i * Math.PI / 2) * r * 1.15, 0, -Math.sin(i * Math.PI / 2) * r * 1.15); m.add(t) }
  m.renderOrder = 20; m.userData.mat = mat; g.add(m); return m }
function dots(g, n = 14, col = '#fff2c8') { const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .75, depthWrite: false }), l = Array.from({ length: n }, () => { const d = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 4), mat); g.add(d); return d }); return (a, b, hgt) => l.forEach((d, i) => { const k = (i + 1) / (n + 1); d.position.set(mix(a.x, b.x, k), mix(a.y, b.y, k) + Math.sin(k * Math.PI) * hgt, mix(a.z, b.z, k)) }) }
function debris(g, x, y, z, cols, n = 14) { const l = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(rnd(.08, .22), .05, rnd(.04, .1)), lam(cols[i % cols.length])); m.position.set(x, y, z); g.add(m); l.push({ m, v: new THREE.Vector3(rnd(-3, 3), rnd(2, 5), rnd(-3, 3)), r: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)) }) } return dt => { for (const q of l) { q.v.y -= 12 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += q.r.x * dt; q.m.rotation.y += q.r.y * dt; if (q.m.position.y < .02) { q.m.position.y = .02; q.v.multiplyScalar(.4) } } } }
const juicy = (a, big) => { a.slow = big ? .45 : .2; E.shake(big ? .35 : .15); buzz(big ? 'heavy' : 'medium') }
const faceTo = (dx, dz) => dz < 0 ? 1 : dz > 0 ? 0 : dx > 0 ? 2 : 3

// ── ЛЕС: стрельбище. Кольцо прицела зеленеет, когда оно на мишени. Шесть стрел по трём мишеням ──
export function archery() {
  const M = station('archery'); if (!M) return; const { x, z, d: [dx, dz] } = M, a = begin('archery', {}); G.pos.set(x, 0, z); const H = a.H; a.dir = faceTo(dx, dz); M.g.visible = false
  const g = a.g, root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = Math.atan2(-dx, -dz); g.add(root)
  const T = [6, 8.5, 10.5].map((k, i) => { const t = new THREE.Group(); box(.08, 1.2, .08, lam('#5a4028'), 0, .6, 0, t); box(.6, .08, .5, lam('#5a4028'), 0, .04, 0, t); const fm = new THREE.MeshLambertMaterial({ map: dartboard(), emissive: '#ffffff', emissiveIntensity: 0 }), f = new THREE.Mesh(new THREE.CircleGeometry(.48, 24), fm); f.position.set(0, 1.35, .05); t.add(f); t.position.set(0, 0, -k); root.add(t); return { t, k, ph: i * 2.1, sp: .6 + i * .3, fm, flash: 0, wob: 0 } })
  const ring = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true }); ring.add(new THREE.Mesh(new THREE.RingGeometry(.11, .15, 24), rm)); for (const [w, h] of [[.36, .02], [.02, .36]]) ring.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), rm)); ring.children.forEach(c => c.renderOrder = 30); root.add(ring)
  const bow = new THREE.Group(); const arc = new THREE.Mesh(new THREE.TorusGeometry(.42, .03, 4, 14, Math.PI), lam('#6a4020')); arc.rotation.z = -Math.PI / 2; bow.add(arc); holdProp(bow, 0, 0, 0)
  a.light = new THREE.PointLight('#fff0c8', 1.2, 16, 1.4); a.light.position.set(x + dx * 6, 4, z + dz * 6); E.scene().add(a.light)
  try { G.W.clearView?.(x + dx * 5, z + dz * 5) } catch (e) {} E.look({ x: x + dx * 5.5, z: z + dz * 5.5 + 1.5, d: 12.5, t: 900, p: 40, h: .8 })
  a.n = 0; a.sum = 0; a.fly = null; a.ti = 0; a.res = []; const sway = .14 + (G.hero.buzz?.v || 0) * .1, NS = 6
  a.tap = () => { if (a.fly || a.n >= NS) return; const tg = T[a.ti], dd = Math.hypot(ring.position.x - tg.t.position.x, ring.position.y - 1.35) / .48, p = dd < .22 ? 30 : dd < .55 ? 20 : dd < .85 ? 10 : dd < 1.05 ? 5 : 0
    H.play('bow', 1.4); sfx('swing'); const ar = new THREE.Group(); box(.025, .025, .55, lam('#c8a060'), 0, 0, 0, ar); box(.005, .07, .12, lam('#e8e8e8'), 0, 0, .24, ar); root.add(ar); a.fly = { ar, k: 0, p, tg, to: [ring.position.x, ring.position.y, -tg.k + .12], rel: ring.position.x - tg.t.position.x }; a.n++ }
  a.step = dt => { const tg = T[a.ti]
    for (const q of T) { if (!q.stuck) q.t.position.x = Math.sin(a.t * q.sp + q.ph) * 1.3; q.flash = Math.max(0, q.flash - dt * 3); q.fm.emissiveIntensity = q.flash * .8 + (q === tg ? .08 + Math.sin(a.t * 6) * .05 : 0); q.wob = Math.max(0, q.wob - dt * 4); q.t.rotation.z = Math.sin(a.t * 30) * q.wob * .15 }
    ring.position.set(tg.t.position.x * .5 + Math.sin(a.t * 1.7) * sway * 4 + Math.sin(a.t * 4.1) * sway, 1.35 + Math.cos(a.t * 1.3) * sway * 2, -tg.k + .1); ring.visible = !a.fly && a.n < NS
    const on = Math.hypot(ring.position.x - tg.t.position.x, ring.position.y - 1.35) < .3; rm.color.set(on ? '#5aff8a' : '#ffffff'); ring.scale.setScalar(on ? 1.15 + Math.sin(a.t * 14) * .05 : 1)
    if (a.fly) { const f = a.fly; f.k = Math.min(1, f.k + dt * 2.4); const k = f.k; f.ar.position.set(mix(.25, f.to[0], k), mix(1.5, f.to[1], k) + Math.sin(k * Math.PI) * .45, mix(-.4, f.to[2], k)); f.ar.rotation.x = .25 - k * .5
      if (k >= 1) { a.fly = null; a.sum += f.p; a.res.push(f.p >= 20 ? 2 : f.p ? 1 : 0); if (f.p) { f.tg.t.add(f.ar); f.ar.position.set(f.rel, f.to[1], .14) } sfx(f.p ? 'thunk' : 'miss'); const wp = new THREE.Vector3(); f.ar.getWorldPosition(wp)
        if (f.p) { f.tg.flash = 1; f.tg.wob = 1; sparks.emit(wp.x, wp.y, wp.z, f.p >= 20 ? ['#ffe08a', '#ffffff', '#ff9a3a'] : ['#c8a060', '#6a4a2a'], f.p >= 30 ? 40 : f.p >= 20 ? 22 : 8, { v: 1.6, up: 1.4, g: 3, size: .05, life: .7 }); juicy(a, f.p >= 30) }
        E.pop([wp.x, wp.z], f.p >= 30 ? 'В яблочко! +30' : f.p ? '+' + f.p : 'Мимо', f.p >= 20 ? 'crit' : f.p ? 'heal' : 'miss'); if (a.n % 2 === 0) a.ti = Math.min(2, a.ti + 1); if (a.n >= NS) setTimeout(() => fin(), 900) } }
    if (!a.over) hud({ kind: 'archery', title: 'Стрельбище охотника', hint: on ? 'Сейчас! Кольцо на мишени' : `Мишень ${a.ti + 1} из 3: ждите, пока кольцо позеленеет`, score: a.sum, n: a.n, of: NS, dots: a.res, btn: a.n < NS ? 'Выстрел' : '…', how: ['Кольцо прицела гуляет, мишени ходят', 'Когда кольцо стало зелёным — стреляйте', 'По две стрелы в каждую мишень, дальше — сложнее'] }) }
  const fin = () => { a.over = 1; const n = a.sum >= 130 ? 3 : a.sum >= 80 ? 2 : a.sum >= 35 ? 1 : 0, ok = coolOk('archery'); H.play(n >= 2 ? 'cheer' : 'hit'); sfx(n >= 2 ? 'level' : n ? 'coin' : 'fumble')
    a.done = () => { M.g.visible = true; if (!n) return say(`${a.sum} очков. Охотник собирает стрелы из кустов и молчит`, 'warn'); if (!ok) return say(`${a.sum} очков. Охотник кивает: «Уже лучше». Награду даёт раз в 10 минут`); coolSet('archery', 10); R.giveBuff(G.hero, 'Глаз охотника', n === 3 ? { hit: 2, crit: 1 } : n === 2 ? { hit: 1, crit: 1 } : { hit: 1 }, 15 + n * 5); G.hero.gold += 10 * n + G.hero.lvl * n; say(`${a.sum} очков. «Глаз охотника» на ${15 + n * 5} минут и ${10 * n + G.hero.lvl * n} золота`) }
    hud({ kind: 'archery', title: 'Стрельбище охотника', score: a.sum, stars: n, fin: 1 }); setTimeout(() => end(), 2600) }
}

// ── ПОЛЕ: подковы. Пока держите, по земле ползёт метка «куда упадёт». Отпустите, когда она на колышке ──
export function shoes() {
  const M = station('shoes'); if (!M) return; const { x, z, d: [dx, dz], len } = M, a = begin('shoes', {}); G.pos.set(x, 0, z); const H = a.H; a.dir = faceTo(dx, dz)
  const g = a.g, root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = Math.atan2(-dx, -dz); g.add(root)
  const mk = marker(root, '#ffd04a', .32); mk.visible = false; const zone = marker(root, '#5aff8a', .5); zone.position.set(0, .03, -len); zone.userData.mat.opacity = .35
  const trail = dots(root, 12, '#ffe8a0'); const peg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .6, 6), new THREE.MeshLambertMaterial({ color: '#c8c8d0', emissive: '#5a5a40', emissiveIntensity: .5 })); peg.position.set(0, .3, -len); root.add(peg)
  try { G.W.clearView?.(x + dx * len * .6, z + dz * len * .6) } catch (e) {} E.look({ x: x + dx * len * .55, z: z + dz * len * .55 + 1.2, d: 9.5, t: 900, p: 50, h: .3 })
  a.n = 0; a.sum = 0; a.pow = 0; a.pv = 1; a.fly = null; a.hold = false; a.wind = rnd(-.5, .5); a.res = []; const NS = 5, land = () => ({ d: .8 + a.pow * (len + 1.8), l: a.wind * a.pow * .9 }), mkS = () => { const s = new THREE.Mesh(new THREE.TorusGeometry(.17, .04, 5, 12, Math.PI * 1.4), new THREE.MeshLambertMaterial({ color: '#c8c8d0', emissive: '#3a3a40' })); root.add(s); return s }
  a.tap = () => { if (a.fly || a.n >= NS) return; a.hold = true; a.pow = 0; a.pv = 1; H.task = 'lamp'; sfx('swing') }
  a.up = () => { if (!a.hold) return; a.hold = false; H.task = null; H.play('throw', 1.3); sfx('swing'); const L = land(); a.fly = { s: mkS(), k: 0, dist: L.d, lat: L.l }; a.n++; mk.visible = false }
  a.step = dt => { if (a.hold) { a.pow += a.pv * dt * .7; if (a.pow > 1) { a.pow = 1; a.pv = -1 } if (a.pow < 0) { a.pow = 0; a.pv = 1 } const L = land(); mk.visible = true; mk.position.set(L.l, .04, -L.d); const good = Math.hypot(L.l, L.d - len) < .3; mk.userData.mat.color.set(good ? '#5aff8a' : '#ffd04a'); mk.scale.setScalar(good ? 1.2 : 1); trail(new THREE.Vector3(.2, 1.3, -.3), mk.position, 1 + L.d * .15) } else trail(new THREE.Vector3(0, -5, 0), new THREE.Vector3(0, -5, 0), 0)
    zone.scale.setScalar(1 + Math.sin(a.t * 3) * .06); if (a.dbr) a.dbr(dt)
    if (a.fly) { const f = a.fly; f.k = Math.min(1, f.k + dt * 1.6); const k = f.k; f.s.position.set(mix(.2, f.lat, k), 1.3 + Math.sin(k * Math.PI) * (1 + f.dist * .15) - k * 1.27, -mix(.3, f.dist, k)); f.s.rotation.set(-Math.PI / 2 + Math.sin(k * 9) * .4, k * 14, 0)
      if (k >= 1) { a.fly = null; const off = Math.hypot(f.lat, f.dist - len), p = off < .22 ? 3 : off < .5 ? 1 : 0; a.sum += p; a.res.push(p ? (p > 1 ? 2 : 1) : 0); f.s.rotation.set(-Math.PI / 2, 0, 0); if (p > 1) { f.s.position.set(0, .22, -len); juicy(a, 1); sfx('anvil') } else { f.s.position.y = .03; sfx(p ? 'thunk' : 'miss') }
        const wp = new THREE.Vector3(); f.s.getWorldPosition(wp); sparks.emit(wp.x, .15, wp.z, p > 1 ? ['#ffe08a', '#ffffff', '#5aff8a'] : ['#a8946a', '#8a7a5a'], p > 1 ? 34 : 10, { v: 1.6, up: 1.6, g: 4, size: .06, life: .8 }); E.pop([wp.x, wp.z], p > 1 ? 'В КОЛЬЦО! +3' : p ? 'Рядом +1' : 'Мимо', p > 1 ? 'crit' : p ? 'heal' : 'miss'); a.wind = rnd(-.6, .6); if (a.n >= NS) setTimeout(() => fin(), 900) } }
    if (!a.over) hud({ kind: 'shoes', title: 'Подковы у лагеря', hint: a.hold ? 'Отпустите, когда метка зелёная и на колышке' : `Зажмите и держите. Ветер ${a.wind > .15 ? 'сносит вправо →' : a.wind < -.15 ? '← сносит влево' : 'стих'}`, dots: a.res, n: NS, btn: a.n < NS ? (a.hold ? 'Отпустить!' : 'Зажать') : '…', hold: 1, how: ['Зажмите кнопку: по земле поползёт метка', 'Это место, куда упадёт подкова', 'Отпустите, когда метка зелёная на колышке'] }) }
  const fin = () => { a.over = 1; const n = a.sum >= 10 ? 3 : a.sum >= 6 ? 2 : a.sum >= 2 ? 1 : 0, ok = coolOk('shoes'); H.play(n >= 2 ? 'cheer' : 'hit'); sfx(n >= 2 ? 'level' : n ? 'coin' : 'fumble')
    a.done = () => { if (!n) return say('Подковы разлетелись по полю. Солдаты делают вид, что не смотрят', 'warn'); if (!ok) return say('Хорошо кидаете. Награду лагерь даёт раз в 10 минут'); coolSet('shoes', 10); R.giveBuff(G.hero, 'Подкова на счастье', n === 3 ? { ac: 2, hp: 15 } : n === 2 ? { ac: 1, hp: 10 } : { hp: 10 }, 20 + n * 5); G.hero.gold += 15 * n + G.hero.lvl * 2 * n; say(`«Подкова на счастье» на ${20 + n * 5} минут и ${15 * n + G.hero.lvl * 2 * n} золота`) }
    hud({ kind: 'shoes', title: 'Подковы у лагеря', stars: n, dots: a.res, n: NS, fin: 1 }); setTimeout(() => end(), 2600) }
}

// ── САД: заклинатель змей ──
export function charm() {
  const M = station('charm'); if (!M) return; const { x, z, d: [dx, dz], len } = M, a = begin('charm', {}); G.pos.set(x, 0, z); const H = a.H; a.dir = faceTo(dx, dz); H.task = 'lute'
  const g = a.g, bx = x + dx * len, bz = z + dz * len, sn = new THREE.Group(); sn.position.set(bx, .45, bz); g.add(sn)
  const segs = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.15 - i * .005, 8, 6), new THREE.MeshLambertMaterial({ color: i % 3 ? '#3a9a4a' : '#e8c040', emissive: '#103a1a', emissiveIntensity: .5 })); sn.add(m); return m })
  const head = new THREE.Mesh(new THREE.BoxGeometry(.26, .14, .32), lam('#2a8a3a')); sn.add(head); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffe060' })); e.position.set(s * .08, .06, .12); head.add(e) }
  const hood = new THREE.Mesh(new THREE.CircleGeometry(.3, 12), new THREE.MeshLambertMaterial({ color: '#2a7a3a', side: THREE.DoubleSide })); sn.add(hood)
  a.light = new THREE.PointLight('#c8ffb0', 1.4, 6, 1.6); a.light.position.set(bx, 1.8, bz); E.scene().add(a.light)
  try { G.W.clearView?.((x + bx) / 2, (z + bz) / 2) } catch (e) {} E.look({ x: (x + bx) / 2, z: (z + bz) / 2 + .6, d: 8.5, t: 900, p: 40, h: .6 }); a.y = .4; a.v = 0; a.zc = .5; a.zv = 0; a.p = 0; a.tt = 0; a.rise = 0; a.mad = 0; a.note = 0
  a.step = dt => { if (!a.fin) { a.tt += dt; a.v += (a.down ? 1.5 : -1.2) * dt; a.v = cl(a.v, -.8, .8); a.y = cl(a.y + a.v * dt, 0, 1); if (a.y === 0 || a.y === 1) a.v = 0
      if (Math.random() < dt * 1.2) a.zv = rnd(-.4, .4); a.zc = cl(a.zc + a.zv * dt, .15, .85); const inz = Math.abs(a.y - a.zc) < .17; a.inz = inz; a.p = cl(a.p + (inz ? .16 : -.04) * dt, 0, 1); a.mad = cl(a.mad + (inz ? -.45 : .15) * dt, 0, 1)
      if ((a.note -= dt) < 0) { a.note = inz ? .25 : .6; sparks.emit(x + dx * .5, 1.55, z + dz * .5, inz ? ['#c8ffb0', '#ffe8a0', '#ff9ae0'] : ['#8a8a8a'], inz ? 3 : 1, { v: .5, up: 1, g: -.3, size: .08, life: 1.3 }) }
      if (a.mad >= 1) { lunge(); return } if (a.p >= 1 || a.tt > 18) win() }
    a.rise += ((a.fin === 'bad' ? .2 : .3 + a.p * 1.4) - a.rise) * Math.min(1, dt * 2)
    segs.forEach((m, i) => { const k = i / 13, sw = Math.sin(a.t * 2.4 - i * .5) * (.08 + k * .2) * (1 + a.mad * 2); m.position.set(sw, k * a.rise, Math.sin(a.t * 1.7 - i * .4) * .05) })
    const tip = segs[13].position; head.position.set(tip.x, tip.y + .1, tip.z + .06); head.rotation.y = Math.atan2(-dx, -dz) + Math.sin(a.t * 2.4) * .3; hood.position.set(tip.x, tip.y - .02, tip.z - .04); hood.scale.setScalar(.3 + a.p * .9); hood.rotation.y = head.rotation.y
    if (!a.fin) hud({ kind: 'charm', title: 'Корзина заклинателя', hint: a.mad > .6 ? 'Змея злится! Верните ноту в зелёную полосу' : a.inz ? 'В лад! Змея поднимается' : 'Держите — нота выше, отпустите — ниже', tube: { y: a.y, z: a.zc, p: a.p, col: ['#2a7a3a', '#c8ffb0'] }, btn: 'Дуть в дудочку', hold: 1, how: ['Белая точка — ваша нота', 'Держите кнопку: нота идёт вверх, отпустите — вниз', 'Держите точку в зелёной полосе, пока змея не встанет'] }) }
  const lunge = () => { a.fin = 'bad'; H.task = null; H.play('hit'); sfx('hiss'); juicy(a, 1); a.done = () => say('Змея бросилась и спряталась. Укуса нет, но руки ещё дрожат', 'warn'); hud({ kind: 'charm', title: 'Корзина заклинателя', stars: 0, fin: 1 }); setTimeout(() => end(), 2000) }
  const win = () => { a.fin = 'good'; const n = a.p >= 1 ? (a.tt < 11 ? 3 : 2) : a.p > .5 ? 1 : 0, ok = coolOk('charm'); H.task = null; H.play(n ? 'cheer' : 'hit'); sfx(n ? 'level' : 'fumble'); if (n) { sparks.emit(bx, 1.8, bz, ['#c8ffb0', '#ffe8a0', '#ff9ae0'], 50, { v: 1.6, up: 2.2, g: 1, size: .09, life: 1.5 }); juicy(a) }
    a.done = () => { if (!n) return say('Змея зевнула и легла обратно', 'warn'); if (!ok) return say('Змея танцует. Подарок даёт раз в 10 минут'); coolSet('charm', 10); R.giveBuff(G.hero, 'Змеиная грация', n === 3 ? { evade: 2, crit: 1 } : n === 2 ? { evade: 1, crit: 1 } : { evade: 1 }, 15 + n * 5); G.hero.pots.mp += n; say(`Змея танцует. «Змеиная грация» на ${15 + n * 5} минут и ${n} зелий маны из корзины`) }
    hud({ kind: 'charm', title: 'Корзина заклинателя', stars: n, fin: 1 }); setTimeout(() => end(), 2600) }
}

// ── ПОРТ: пушка. По воде скользит красный прицел, к нему тянется пунктир полёта ядра. Огонь, когда прицел на бочке ──
export function cannon() {
  const M = station('cannon'); if (!M) return; const { x, z, d: [dx, dz] } = M, a = begin('cannon', {}); G.pos.set(x + dz * 1.3, 0, z - dx * 1.3 + 1); const H = a.H; a.dir = faceTo(dx, dz); M.g.visible = false
  const g = a.g, root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = Math.atan2(-dx, -dz); g.add(root)
  const gun = cannonMesh(); gun.position.set(0, 0, -.6); gun.rotation.y = Math.PI; gun.scale.setScalar(1.3); root.add(gun); const pitch = gun.userData.pitch
  const B = [[-1.6, 6], [1.4, 8], [-.6, 10.5], [1.8, 12.5]].map(([lx, k], i) => { const b = barrel(); b.position.set(lx, .4, -k); root.add(b); return { b, lx, k, up: 1, ph: i * 1.7, v: (i % 2 ? 1 : -1) * .35 } })
  const mk = marker(root, '#ff3a2a', .7), trail = dots(root, 16), muzzle = new THREE.Vector3(0, 1.2, -1.9)
  a.light = new THREE.PointLight('#ffb05a', 0, 9, 1.6); a.light.position.set(x + dx * 2, 1.5, z + dz * 2); E.scene().add(a.light)
  try { G.W.clearView?.(x + dx * 6, z + dz * 6) } catch (e) {} E.look({ x: x + dx * 6, z: z + dz * 6 + 2, d: 15, t: 900, p: 46, h: .3 })
  a.n = 0; a.sum = 0; a.fly = null; a.flash = 0; a.res = []; const NS = 6, aimAt = () => ({ x: Math.sin(a.t * .9) * 2.4, z: -(8.5 + Math.sin(a.t * 1.37) * 4.2) })
  a.tap = () => { if (a.fly || a.n >= NS) return; const p = aimAt(); H.play('cast', 1.4); sfx('crit'); E.shake(.35); buzz('heavy'); a.flash = 1; const ball = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), lam('#1a1a1a')); root.add(ball); a.fly = { ball, k: 0, to: p }; a.n++
    const wm = muzzle.clone().applyMatrix4(root.matrixWorld); sparks.emit(wm.x, wm.y, wm.z, ['#ffd04a', '#ff7a2a', '#ffffff'], 30, { v: 2.6, up: 1.4, g: 1, size: .09, life: .5 }); for (let i = 0; i < 6; i++) setTimeout(() => sparks.emit(wm.x, wm.y + .2, wm.z, ['#8a8a8a', '#c8c8c8'], 5, { v: .6, up: 1.3, g: -.6, size: .2, life: 1.6 }), i * 60) }
  a.step = dt => { const p = aimAt(); a.flash = Math.max(0, a.flash - dt * 5); a.light.intensity = a.flash * 8; if (a.dbr) a.dbr(dt)
    gun.rotation.y = Math.PI + Math.atan2(p.x, -p.z) * -1; pitch.rotation.x = -(.15 + (-p.z - 4) / 12 * .5)
    for (const o of B) { if (o.up) { o.lx += o.v * dt; if (Math.abs(o.lx) > 2.6) o.v = -o.v; o.b.position.set(o.lx, .4 + Math.sin(a.t * 1.3 + o.ph) * .06, -o.k); o.b.rotation.z = Math.sin(a.t * 1.1 + o.ph) * .08 } else o.b.position.y = Math.max(-1.5, o.b.position.y - dt * .8) }
    const over = B.find(o => o.up && Math.hypot(o.lx - p.x, o.k + p.z) < .85); mk.visible = !a.fly && a.n < NS; mk.position.set(p.x, .06, p.z); mk.userData.mat.color.set(over ? '#5aff8a' : '#ff3a2a'); mk.scale.setScalar(over ? 1.15 + Math.sin(a.t * 14) * .06 : 1); mk.rotation.y = a.t * 1.5
    if (!a.fly && a.n < NS) trail(muzzle, new THREE.Vector3(p.x, .1, p.z), 1.5 + (-p.z) * .18); else trail(new THREE.Vector3(0, -9, 0), new THREE.Vector3(0, -9, 0), 0)
    if (a.fly) { const f = a.fly; f.k = Math.min(1, f.k + dt * 1.2); const k = f.k; f.ball.position.set(mix(muzzle.x, f.to.x, k), mix(muzzle.y, .1, k) + Math.sin(k * Math.PI) * (1.5 + (-f.to.z) * .18), mix(muzzle.z, f.to.z, k))
      if (k >= 1) { a.fly = null; root.remove(f.ball); const hit = B.find(o => o.up && Math.hypot(o.lx - f.to.x, o.k + f.to.z) < .9), wp = new THREE.Vector3(f.to.x, .3, f.to.z).applyMatrix4(root.matrixWorld)
        if (hit) { hit.up = 0; a.sum += 1; a.res.push(2); sfx('crit'); juicy(a, 1); sparks.emit(wp.x, .7, wp.z, ['#ffb03a', '#ff6a2a', '#ffe08a', '#ffffff'], 60, { v: 3.4, up: 3.4, g: 6, size: .1, life: 1 }); a.dbr = debris(g, wp.x, .6, wp.z, ['#8a5a2a', '#6a4020', '#3a3a40']); E.pop([wp.x, wp.z], 'БАХ! Бочка!', 'crit') }
        else { a.res.push(0); sfx('splash'); sparks.emit(wp.x, .2, wp.z, ['#cfe8ff', '#ffffff'], 34, { v: 1.4, up: 3.4, g: 6, size: .07, life: .9 }); E.pop([wp.x, wp.z], 'Мимо', 'miss') }
        if (a.n >= NS || B.every(o => !o.up)) setTimeout(() => fin(), 1000) } }
    if (!a.over) hud({ kind: 'cannon', title: 'Пушка на причале', hint: over ? 'ОГОНЬ! Прицел на бочке' : 'Ждите, пока красный прицел на воде наползёт на бочку', score: a.sum, n: a.n, of: NS, dots: a.res, btn: a.n < NS ? 'Огонь!' : '…', how: ['Красный прицел сам скользит по воде', 'Пунктир показывает, куда летит ядро', 'Когда прицел позеленел на бочке — огонь!'] }) }
  const fin = () => { a.over = 1; const n = a.sum >= 4 ? 3 : a.sum >= 3 ? 2 : a.sum >= 1 ? 1 : 0, ok = coolOk('cannon'); H.play(n >= 2 ? 'cheer' : 'hit'); sfx(n >= 2 ? 'level' : n ? 'coin' : 'fumble')
    a.done = () => { M.g.visible = true; if (!n) return say('Ни одной бочки. Чайки смеются', 'warn'); if (!ok) return say('Хороший выстрел. Награду порт даёт раз в 10 минут'); coolSet('cannon', 10); G.hero.gold += 20 * n + G.hero.lvl * 3 * n; R.giveBuff(G.hero, 'Канонирская рука', n === 3 ? { hit: 2, crit: 1 } : n === 2 ? { hit: 1, crit: 1 } : { hit: 1 }, 15 + n * 5); say(`Бочек: ${a.sum} из 4. «Канонирская рука» на ${15 + n * 5} минут и ${20 * n + G.hero.lvl * 3 * n} золота`) }
    hud({ kind: 'cannon', title: 'Пушка на причале', score: a.sum, stars: n, dots: a.res, n: NS, fin: 1 }); setTimeout(() => end(), 2600) }
}
