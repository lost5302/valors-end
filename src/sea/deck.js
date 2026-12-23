// Палуба вражеского корабля для абордажа. Обычная локация: здесь ходят ногами и дерутся по ходам, как везде.
import * as THREE from 'three'
import { base } from '../game/world.js'
import { creature, heroRig, addCreature, shade } from '../game/voxel.js'
import { MOBS, uid } from '../game/rules.js'
import { MOVES } from '../game/moves.js'
import { LOOT } from '../game/loot.js'
import { makeShip, lookOf, halfAt, bricks } from './ship.js'
import { makeWater, sea } from './water.js'
import { WEATHER } from './heaven.js'
import { CREW } from './crew.js'
MOBS.seacap = { name: 'Капитан Осип', hp: 1.9, ac: 3, dmg: 1.15, xp: 3.6, size: 2.9, elite: 1, as: 'knight', heavy: 'снимает перчатку и смотрит на часы' }; MOVES.seacap = MOVES.captain || MOVES.knight; LOOT.seacap = { ...(LOOT.captain || LOOT.knight) }
addCreature('seacap', ['H', { skin: '#d0a488', hair: '#c8c8d0', beard: 1, eye: '#2a2a34', plate: '#3a2a34', trim: '#e0b44c', cloak: '#8a1f28', tint: '#8a1f28', nocape: 0 }, 1.16, 'w_short', { style: 'slash' }])
MOBS.portguard = { name: 'Старшина таможни', hp: 1.45, ac: 2, dmg: 1.05, xp: 2.4, size: 2.4, elite: 1, as: 'knight', heavy: 'разворачивает приказ и читает его вслух' }; MOVES.portguard = MOVES.knight; LOOT.portguard = { ...LOOT.knight }
addCreature('portguard', ['H', { skin: '#c89878', hair: '#3a3a40', eye: '#2a2a34', helm: '#4a5264', plate: '#4a4a5a', trim: '#c8a83a', cloak: '#a82a3a', tint: '#a82a3a' }, 1.08, 'w_short', { style: 'slash' }])
void uid
import { G } from '../game/engine.js'
export function buildDeck(hero) {
  const O = G.deck
  const W = base('sea_deck', O ? `Палуба «${O.n}»` : 'Палуба «Безмятежного»'), P = WEATHER.blood, { sin, cos, PI, abs } = Math
  Object.assign(W, { bounds: [-3.4, 3.4, -4.6, 7.6], sky: P.hor, fog: [60, 170], hemi: ['#d8a8b8', '#4a3040', .95], sun: ['#ffa060', 1.9], sunPos: [-14, 13, -8], spawn: [1.15, 5.4], deck: 1 })
  const T = makeShip(O?.paint || 'tsar'); T.sail = 0; T.see = 0; T.hole(.6); T.g.rotation.y = PI; T.g.position.y = -2.2; W.group.add(T.g); for (let i = 0; i < 60; i++) T.update(.1, 0)
  const M = makeShip('mine', lookOf(hero.sea?.ship, hero.sea)); M.sail = 0; M.g.position.set(9.1, -2.35, 1); M.g.rotation.y = PI + .05; W.group.add(M.g); for (let i = 0; i < 60; i++) M.update(.1, 0)
  const w = makeWater(64), u = w.material.uniforms, C = (k, c) => u[k].value.set(c); C('uDeep', P.deep); C('uShal', P.shal); C('uHor', P.hor); C('uZen', P.zen); C('uSunC', P.sunC); C('uFog', P.hor); u.uSun.value.set(-.4, .22, -.9).normalize(); u.uFd.value.set(70, 190); u.uS.value[0].set(0, 0, -1, 0); u.uS.value[1].set(9.1, 1, -1, 0); w.sync(0, 0); w.position.set(0, 0, 0); W.group.add(w)
  // море ниже палубы: опускаем через матрицу, высота берётся в шейдере
  u.uY.value = -2.2
  for (let z = -4.5; z < 8; z += .5) for (const s of [-1, 1]) if (!(s > 0 && z > 4.2 && z < 6.4)) W.circle(s * (halfAt(-z) - .1), z, .3)
  W.circle(0, .9, .5); W.circle(0, 6.5, .45); W.box(0, -1.8, 1.25, 1.35); for (const g of [-4.7, -2.3, .1, 2.5]) for (const s of [-1, 1]) if (!(s > 0 && g < -4)) W.box(s * (halfAt(g) - .7), -g, .55, .35)
  // мостик между кораблями и крючья
  const B = bricks(3); for (let i = 0; i < 9; i++) B.b(3.1 + i * .42, .72 + (i % 2) * .02, 5.4, .38, .1, 1.3, ['#8a6440', '#7a5636'][i % 2]); for (const z of [-3, 1.4, 3.4]) { B.line([3.4, 1.1, z], [5.9, .8, z + .6], .06, '#c8b088'); B.b(3.3, 1.1, z, .3, .16, .16, '#6a6a74') } for (let i = 0; i < 26; i++) B.b((B.r() - .5) * 5.4, .06, -3.6 + B.r() * 10, .2 + B.r() * .6, .08, .1, B.pick(['#3a2c28', '#5a4432', '#2a2022']), 0, B.r() * 6); W.add(B.mesh())
  W.lights.push({ x: -2.6, y: 2, z: -3, color: '#ff8a4a', power: 26, dist: 11 }, { x: 2.4, y: 2, z: 3, color: '#ffc46a', power: 16, dist: 9 })
  // команда держит бой вокруг: пары дерутся сами
  const pair = (x, z, k, foe, d) => { const c = CREW[k], a = heroRig(c.race, c.cls, c.look, c.gear), b = creature(O?.paint === 'corsair' || O?.paint === 'rat' || O?.paint === 'goose' ? 'corsair' : foe); a.g.position.set(x - .7, 0, z); b.g.position.set(x + .7, 0, z); W.group.add(a.g, b.g); a.yaw = a.yawT = PI / 2; b.yaw = b.yawT = -PI / 2; W.circle(x - .7, z, .3); W.circle(x + .7, z, .3); let t = d, n = 0; const A = [['chop', 'block'], ['slash', 'lean'], ['stab', 'sidestep']], D = ['slash', 'chop', 'slash']; W.anim.push((_, dt) => { if ((t -= dt) < 0) { t = 1.1 + Math.random() * .7; n++; const my = n % 2, s = A[n % 3]; (my ? a : b).play(my ? s[0] : D[n % 3]); (my ? b : a).play(my ? s[1] : 'block'); if (W.emit) W.emit(x, 1.2, z, ['#ffe08a', '#ffffff'], 4, { v: 2, up: 1.6, size: .06, life: .3 }) } a.update(dt, 0); b.update(dt, 0) }) }
  pair(-1.9, 4.9, 'martin', 'knight', .3); pair(-1.7, 2.4, 'ragna', 'knight', .9)
  W.foes = O ? [{ kind: O.kind, lvl: O.lvl || hero.lvl, x: 1.9, z: -.6 }] : [{ kind: 'seacap', lvl: hero.lvl, x: 1.9, z: -.6 }]
  let fire = 0; W.anim.push((t, dt) => { sea.sw += (.4 - sea.sw) * Math.min(1, dt); sea.t += dt; u.uT.value = sea.t; u.uSw.value = sea.sw * .7; u.uRh.value.x = 0; M.g.position.y = -2.35 + sin(t * .9) * .16; M.g.rotation.z = sin(t * .7) * .022; T.update(dt, .2); if ((fire -= dt) < 0 && W.emit) { fire = .07; W.emit(-2.5 + Math.random() * 1.2, .3, -3.5 + Math.random() * .6, ['#ffd26a', '#ff8a2e', '#3a3034'], 1, { v: .3, up: 2.4, g: -1.5, size: .16, life: 1 }) } })
  void cos; void abs; void shade; return W
}
