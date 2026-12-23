// Рыбалка в мире: где можно закинуть, заброс, поплавок, поклёвка. Сама борьба рисуется в Fishing.jsx
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as F from './fish.js'
import * as J from './journal.js'
import * as L from './loot.js'
import * as R from './rules.js'
import { prop } from './voxel.js'
import { G, E, commit } from './engine.js'
import * as C from './coil.js'
import * as DV from '../sea/dive.js'
const DW = { forge: 'lava', ice: 'ice', temple: 'temple', fungal: 'glow' }
// ближайшее место, куда долетит поплавок
export function spot() {
  if (S.loc === 'town') { for (const [x, z, r, q] of [[0, 0, 4.4, 1.6], [0, 35, 3.6, .95]]) { const d = Math.hypot(G.pos.x - x, G.pos.z - z); if (d < r) return { w: 'town', x: x + (G.pos.x - x) / d * q, z: z + (G.pos.z - z) / d * q, y: q > 1 ? .72 : .5 } } return null }
  if (S.loc.startsWith('vil_')) { for (const b of (G.vil?.own ? (G.vil.demo ? G.vil.data : G.hero.vil) : G.vil?.data)?.b || []) if (b[0] === 'pond' || b[0] === 'fountain') { const d = Math.hypot(G.pos.x - b[1], G.pos.z - b[2]); if (d < 3.4) return { w: b[0] === 'pond' ? 'pond' : 'town', x: b[1] + (G.pos.x - b[1]) / d * .6, z: b[2] + (G.pos.z - b[2]) / d * .5, y: b[0] === 'pond' ? .14 : .5 } } return null }
  const look = (ok, r0, r1) => { for (let r = r0; r <= r1; r += .4) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + .2, x = G.pos.x + Math.cos(a) * r, z = G.pos.z + Math.sin(a) * r; if (ok(x, z)) return [x, z] } return null }
  if (S.loc === 'garden') { const f = G.W.water; if (!f || f(G.pos.x, G.pos.z) > 3.4) return null; const p = look((x, z) => f(x, z) < -1.1 && !G.W.lilies?.some(l => Math.hypot(l.x - x, l.z - z) < 2.6), 1.6, 3.8); return p && { w: 'garden', x: p[0], z: p[1], y: .05 } }
  if (S.loc === 'port') { const f = G.W.water; if (!f || G.pos.z > -8.4) return null; const p = look((x, z) => f(x, z) < -1 && f(x - .6, z) < -1 && f(x + .6, z) < -1, 1.4, 4); return p && { w: 'sea', x: p[0], z: p[1], y: -.1 } }
  if (S.loc === 'forest') { const f = G.W.water; if (!f || f(G.pos.x, G.pos.z) > 3.2) return null; const p = look((x, z) => f(x, z) < -.75 && Math.abs(x) < 78, 1.4, 3.8); return p && { w: p[1] < 30 ? 'bog' : Math.hypot(p[0] + 58, (p[1] - 63) * 1.1) < 17 ? 'lake' : 'river', x: p[0], z: p[1], y: .08 } }
  if (S.loc === 'dungeon' && DW[G.W.theme]) { const { g } = G.W.D, N = 46, c = v => Math.floor((v + N) / 2), p = look((x, z) => g[c(z) * N + c(x)] === 4 && Math.abs((x + N) / 2 % 1 - .5) < .36 && Math.abs((z + N) / 2 % 1 - .5) < .36, 1, 2.6); return p && { w: DW[G.W.theme], x: p[0], z: p[1], y: .06 } }
  return null
}
export const quiet = () => !G.mobs.some(m => !m.dead && Math.hypot(m.g.position.x - G.pos.x, m.g.position.z - G.pos.z) < 5.5)
let V = null // всё, что сейчас стоит в сцене: удочка, леска, поплавок
const put = p => set(s => ({ fish: s.fish && { ...s.fish, ...p } }))
export function begin() {
  if (S.fish || S.battle) return; const p = spot(); if (!p) return; if (p.w === 'sea') return DV.open(p); if (!quiet()) return toast('Рядом враг, рыба боится. И правильно', 'warn')
  const h = E.hero(), rod = prop('rod'), bob = new THREE.Group(), red = new THREE.Mesh(new THREE.BoxGeometry(.2, .16, .2), new THREE.MeshLambertMaterial({ color: '#e0402e', emissive: '#601008' })), wh = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .2), new THREE.MeshLambertMaterial({ color: '#f4ecd8', emissive: '#4a4438' })), line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3)), new THREE.LineBasicMaterial({ color: '#f4f0ff', transparent: true, opacity: .75, fog: false })); red.position.y = .08; wh.position.y = -.04; bob.add(red, wh); bob.visible = false; line.frustumCulled = false; line.visible = false
  const q = h.hold(rod, 'aR', 1.15), hide = h.j.aR.children.concat(h.j.aL.children).filter(o => o !== q && o.isGroup); hide.forEach(o => (o.visible = false)); E.scene().add(bob, line); h.face(Math.atan2(p.x - G.pos.x, p.z - G.pos.z)); G.yaw = Math.atan2(p.x - G.pos.x, p.z - G.pos.z); G.dir = Math.abs(p.x - G.pos.x) > Math.abs(p.z - G.pos.z) ? (p.x > G.pos.x ? 2 : 3) : p.z > G.pos.z ? 0 : 1
  G.keys.clear(); G.pad.x = G.pad.z = 0; V = { p, h, rod: q, hide, bob, line, at: 0, t: 0, dip: 0, fly: 1, sh: 0 }; set({ fish: { st: 'aim', w: p.w }, panel: null }); sfx('key')
}
export function cast(q) { // q — точность 0..1
  if (S.fish?.st !== 'aim') return; V.q = q; V.h.task = null; const a = V.h.play('throw', 1.1); V.fly = 0; put({ st: 'fly', q }); a.hit.then(() => { if (!V) return; V.bob.visible = V.line.visible = true; V.fly = .001; sfx('swing') })
}
const wait0 = () => { V.catch = F.bite(V.p.w, G.hero, V.q); V.at = 1.4 + Math.random() * 3.4; V.nib = Math.random() < .55 ? V.at * (.35 + Math.random() * .3) : 0; V.t = 0; V.h.task = 'fish'; put({ st: 'wait' }) }
export function strike() { // потянул удочку
  const st = S.fish?.st; if (st === 'wait') { J.stat(G.hero, 'spook'); sfx('miss'); buzz('light'); put({ st: 'spook' }); V.t = 0; V.dip = 0; return }
  if (st !== 'bite') return; sfx('crit'); buzz('good'); V.h.play('cheer', 1.6); const { f } = V.catch
  if (V.p.w === 'garden') { put({ st: 'fight', fight: null, coil: {} }); C.start(V.p, f, res => finish(res)); return }
  put({ st: 'fight', fight: new F.Fight(f, G.hero) })
}
export function update(dt) {
  if (!V) return; const { p, bob, line, h } = V, st = S.fish?.st; if (!S.fish) return stop(); V.t += dt; V.life = (V.life || 0) + dt
  const tip = new THREE.Vector3(); h.g.updateMatrixWorld(true); rodTip(tip)
  if (V.fly > 0 && V.fly < 1) { V.fly = Math.min(1, V.fly + dt * 1.9); const k = V.fly; bob.position.set(tip.x + (p.x - tip.x) * k, tip.y + (p.y - tip.y) * k + Math.sin(k * Math.PI) * 1.6, tip.z + (p.z - tip.z) * k); if (k >= 1) { splash(14); sfx('splash'); wait0() } }
  else if (V.fly >= 1 && bob.visible) {
    if (st === 'wait') { V.dip = V.nib && Math.abs(V.t - V.nib) < .22 ? .07 : 0; if (V.nib && V.t > V.nib - .2 && !V.nibbed) { V.nibbed = 1; splash(3); sfx('nib') } if (V.t > V.at) { V.t = 0; V.nibbed = 0; V.dip = .3; splash(12); sfx('bite'); buzz('heavy'); put({ st: 'bite' }) } }
    else if (st === 'bite' && V.t > 1.15 + F.rodOf(G.hero).line * .5) { sfx('miss'); put({ st: 'late' }); V.t = 0; V.dip = 0 } else if ((st === 'late' || st === 'spook') && V.t > 1.1) wait0()
    else if (st === 'fight' && S.fish.coil) { const hp = C.update(dt); if (hp) { bob.position.copy(hp); V.coilAt = hp } }
    else if (st === 'fight') { const f = S.fish.fight; V.dip = .22 + Math.sin(V.life * 13) * .05; V.sh = f.x; if (Math.random() < dt * (f.on ? 5 : 11)) splash(3) }
    if (!(st === 'fight' && S.fish.coil)) bob.position.set(p.x + (st === 'fight' ? V.sh * .7 : 0), p.y + Math.sin(V.life * 2.6) * .03 - V.dip, p.z)
  }
  const a = line.geometry.attributes.position, b = bob.position, sag = st === 'fight' ? .05 : .45; for (let i = 0; i < 9; i++) { const k = i / 8; a.setXYZ(i, tip.x + (b.x - tip.x) * k, tip.y + (b.y + .1 - tip.y) * k - Math.sin(k * Math.PI) * sag, tip.z + (b.z - tip.z) * k) } a.needsUpdate = true
}
const rodTip = v => { const m = V.rod.children[0]; v.set(.03, 17 * .07, 2.6 * .07); m.localToWorld(v) }
const splash = n => G.W.emit?.(V.p.x, V.p.y + .08, V.p.z, V.p.w === 'lava' ? ['#ffe08a', '#ff7a2e'] : V.p.w === 'glow' ? ['#c8a8ff', '#ffffff'] : V.p.w === 'bog' ? ['#94ad62', '#c8d08a'] : ['#c8f0f0', '#ffffff'], n, { v: 1.4, up: 2.4, g: 7, size: .09, life: .55 })
// борьба закончилась
export function finish(g) {
  const h = G.hero, { f, junk, cm } = V.catch; V.dip = 0; if (S.fish?.st !== 'fight') return
  if (g.over !== 'win') { J.stat(h, 'snap'); sfx('fumble'); buzz('bad'); V.h.play('hit'); V.bob.visible = V.line.visible = false; put({ st: 'done', fight: null, lost: f ? f.id : junk }); return commit() }
  const id = f ? f.id : junk, r = J.caught(h, id, cm || 0), got = { id, cm, ...r, perfect: g.perfect && !!f }; if (got.perfect) { J.stat(h, 'perfect'); got.cm = Math.round(Math.min(f.b, cm * 1.12)); h.log.fish[id][1] = Math.max(h.log.fish[id][1], got.cm) }
  if (f) { L.add(h, 'f_' + id, 1); got.xp = Math.round((6 + f.rar * f.rar * 9 + f.rar * 8) * (1 + F.WATERS[f.w].lvl * .35)); const up = R.gainXp(h, got.xp); if (up) got.level = h.lvl; if (f.boon === 'gold') { got.gold = R.rnd(8, 20) * (1 + f.rar); h.gold += got.gold } } else { got.gold = R.rnd(2, 6); h.gold += got.gold }
  if (g.got) { J.stat(h, 'sunk'); const n = R.rnd(15, 35) + h.lvl * 9; h.gold += n; got.chest = { gold: n }; const ks = Object.keys(L.MATS).filter(k => !L.MATS[k].fish && L.MATS[k].lvl <= Math.min(5, h.lvl + 1)), k = R.pick(ks), c = R.rnd(2, 4); L.add(h, k, c); got.chest.mat = [k, c]; if (Math.random() < .35 && h.inv.length < R.BAG) { const it = R.makeItem(h.lvl, R.rollRarity(14), R.lootBase(h.cls)); h.inv.push(it); got.chest.it = it } }
  splash(26); sfx(f && f.rar > 2 ? 'level' : 'coin'); buzz('good'); V.h.task = null; V.h.play('cheer'); V.bob.visible = V.line.visible = false; put({ st: 'done', fight: null, got }); commit()
}
export function again() { if (!V || S.fish?.st !== 'done') return; V.bob.position.set(V.p.x, V.p.y, V.p.z); V.fly = 1; V.nibbed = 0; set({ fish: { st: 'aim', w: V.p.w } }) }
export function stop() { C.stop(); const v = V; V = null; if (v) { E.scene().remove(v.bob, v.line); v.h.task = null; v.rod.removeFromParent(); v.hide.forEach(o => (o.visible = true)) } if (S.fish) set({ fish: null }) }
export function eat(id) { const h = G.hero, f = F.FISH[id], d = R.derive(h); if (!L.count(h, 'f_' + id)) return; if (h.hp >= d.hp && !(f.boon === 'mp' && h.mp < d.mp)) return toast('Вы и так полны сил'); L.add(h, 'f_' + id, -1); h.hp = Math.min(d.hp, h.hp + R.fishHeal(h, f)); if (f.boon === 'mp') h.mp = Math.min(d.mp, h.mp + Math.round(d.mp * .3)); J.stat(h, 'eat'); sfx('heal'); commit() }
export const dbgV = () => V
