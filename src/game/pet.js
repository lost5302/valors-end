// Змей героя: вылупляется, ползёт следом, растёт от боёв и еды, кусает врага, бегает на бегах.
//  h.pet = { k: порода, n: имя, xp }   друзья видят его по полю pe: [порода, возраст]
import * as THREE from 'three'
import { creature } from './voxel.js'
export const BREED = {
  viper: { name: 'Изумрудный', c: '#8be05a', text: 'Кусает ядом: враг теряет здоровье каждый ход', skin: '#4a9a4a' }, spitcobra: { name: 'Янтарный', c: '#ffd04a', text: 'Плюёт издалека и ослабляет удар врага', skin: '#d8983a' },
  glasssnake: { name: 'Стеклянный', c: '#a8ecf8', text: 'Каждый третий укус вдвое больнее', skin: '#a8ecf8' }, twinhead: { name: 'Двуглавый', c: '#ff9a4a', text: 'Две головы кусают по очереди', skin: '#b8703a' },
}
export const AGE = [['Змеёныш', 0, .36, .34, .16], ['Полоз', 60, .52, .5, .26], ['Хранитель', 220, .7, .64, .38]] // имя, опыт, рост, шанс, сила
export const FOOD = { meat: 5 }
export const age = p => { let a = 0; AGE.forEach((q, i) => { if ((p?.xp || 0) >= q[1]) a = i }); return a }
export const next = p => AGE[age(p) + 1]?.[1] || 0
export function feed(h, xp) { const p = h.pet; if (!p) return 0; const a = age(p); p.xp = Math.min(9999, (p.xp || 0) + xp); return age(p) > a ? age(p) : 0 }
export const clean = v => (Array.isArray(v) && Object.hasOwn(BREED, v[0]) && [0, 1, 2].includes(v[1]) ? [v[0], v[1]] : null)
export const mine = h => (h?.pet && BREED[h.pet.k] ? [h.pet.k, age(h.pet)] : null)
// укус в бою: урон и что ещё случилось
export function bite(h, avg, bs, rand = Math.random) {
  const p = h.pet; if (!p || !BREED[p.k]) return null; const A = AGE[age(p)]; if (rand() > A[3]) return null; let n = Math.max(1, Math.round(avg * A[4] * (.85 + rand() * .3))), say = 'кусает', hits = 1
  if (p.k === 'viper') { bs.venom = Math.max(bs.venom || 0, 2); say = 'кусает ядом' } if (p.k === 'spitcobra') { bs.weak = 1; say = 'плюёт в глаза' } if (p.k === 'glasssnake' && rand() < .34) { n *= 2; say = 'бьёт осколком' } if (p.k === 'twinhead') { n = Math.max(1, Math.round(n * .62)); hits = 2; say = 'кусает двумя головами' } return { n, hits, say, c: BREED[p.k].c, far: p.k === 'spitcobra' }
}
// ─── Фигурки ─── одна на каждого хозяина
const L = new Map()
export function drop(key) { const e = L.get(key); if (e) { e.scene.remove(e.rig.g); L.delete(key) } }
export function clear() { for (const k of [...L.keys()]) drop(k) }
export function follow(scene, key, own, pos, dt, W, o = {}) {
  let e = L.get(key); const id = own && own.join(); if (e && (e.id !== id || e.scene !== scene)) { drop(key); e = null } if (!own) return
  if (!e) { const rig = creature(own[0]), s = o.size || AGE[own[1]][2]; rig.g.scale.multiplyScalar(s); rig.g.position.set(pos.x - .9, 0, pos.z + .5); scene.add(rig.g); L.set(key, e = { id, rig, scene, w: Math.random() * 6, t: 0 }) }
  // бросок на врага: туда, удар, обратно
  if (e.jump) { const J = e.jump, k = Math.min(1, (J.t += dt) / .62), u = k < .4 ? k / .4 : k < .62 ? 1 : 1 - (k - .62) / .38, s = u * u * (3 - 2 * u); e.rig.g.position.set(J.x + (J.tx - J.x) * s, Math.sin(Math.min(1, k / .4) * Math.PI) * J.h, J.z + (J.tz - J.z) * s); e.rig.face(Math.atan2(J.tx - J.x, J.tz - J.z)); e.rig.update(dt, u < 1 ? 5 : 0); if (k >= 1 || o.hide) { e.rig.g.position.y = 0; e.jump = null } if (!o.hide) return e }
  const g = e.rig.g; g.visible = !o.hide; if (o.hide) return; const q = g.position, a = (o.yaw || 0) + Math.PI + (o.ang ?? .7), tx = pos.x + Math.sin(a) * (o.gap || 1.25), tz = pos.z + Math.cos(a) * (o.gap || 1.25), dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz)
  if (d > 9) { q.x = tx; q.z = tz } let v = 0; if (d > (o.tight ? .12 : .45)) { v = Math.min(7.5, d * 3.4); const k = Math.min(1, v * dt / d); q.x += dx * k; q.z += dz * k; e.rig.face(Math.atan2(dx, dz)) } else if (o.look !== undefined) e.rig.face(o.look); else if ((e.t -= dt) < 0) { e.t = 2 + Math.random() * 4; e.rig.face(Math.random() * 6.28) } e.rig.update(dt, v > .4 ? 4 : 0); void W; return e
}
export function lunge(key, from, to, size = 1, high) { const e = L.get(key); if (!e) return; const p = e.rig.g.position, dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz) || 1, gap = .75 + size * .35; e.jump = { t: 0, x: p.x, z: p.z, tx: to[0] - dx / l * gap - dz / l * .55, tz: to[1] - dz / l * gap + dx / l * .55, h: high ? .9 : .45 } }
export const rigOf = key => L.get(key)?.rig
void THREE
