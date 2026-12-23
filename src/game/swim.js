// Кувшинки и мини-игра «Выплыть». Всё происходит в том же 3D-мире: герой прыгает по листьям, лист уходит из-под ног,
// камера опускается за героем под воду, вокруг него бежит светящаяся рыбка-змейка. Нажал, когда она в светлой дуге — гребок вверх.
// Выплыл — забирается обратно на лист. Кончился воздух — водяная змея уносит к началу озера.
import * as THREE from 'three'
import { S, set } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from './engine.js'
import { moveKit, creature } from './voxel.js'
import * as J from './journal.js'
// ─── Настройки ───
export const RULE = { stand: 2, regrow: 3.8, strokes: 4, air: 12, speed: 2.9, arc: 1.02, miss: .12, perfect: .22, gain: .12, faster: 1.06, narrower: .95, reach: 3.3 }
const { sin, cos, abs, min, max, hypot, PI } = Math, TAU = PI * 2, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), cl = (v, a = 0, b = 1) => max(a, min(b, v)), Q = (k, a, b) => ease(cl((k - a) / (b - a))), hump = (k, a, b) => sin(cl((k - a) / (b - a)) * PI)
// ─── Движения героя в воде ───
moveKit.DO.drown = (p, t) => { p.aL.x = -1.2 + sin(t * 5) * .5; p.aR.x = -1.2 - sin(t * 5) * .5; p.aL.z = 1.25 + cos(t * 4.3) * .3; p.aR.z = -1.25 - cos(t * 4.7) * .3; p.lL.x = sin(t * 7) * .55 - .2; p.lR.x = -sin(t * 7) * .55 - .2; p.torso.x = -.12 + sin(t * 2.1) * .1; p.torso.z = sin(t * 1.6) * .14; p.head.x = -.35 + sin(t * 2.6) * .1; p.body.z = sin(t * 1.3) * .12; p.cloak.x = .9 + sin(t * 2) * .25 }
const DEF = {
  // руки вверх, потом мощный гребок вниз, ноги толкают
  stroke: [.62, .4, (p, k) => { const w = Q(k, 0, .28), h = Q(k, .28, .58), r = 1 - Q(k, .72, 1); p.aL.x = p.aR.x = (-3 * w + 2.7 * h) * r; p.aL.z = (.3 * w + 1.1 * hump(k, .26, .62)) * r; p.aR.z = -(.3 * w + 1.1 * hump(k, .26, .62)) * r; p.lL.x = (-1.3 * w + 1.2 * h) * r; p.lR.x = (-1.3 * w + 1.2 * h) * r; p.lL.z = .5 * w * (1 - h); p.lR.z = -.5 * w * (1 - h); p.head.x = -.6 * r; p.torso.x = (.2 * w - .25 * h) * r; p.sq = 1 + .1 * hump(k, .28, .7); p.cloak.x = 1.1 * h }],
  choke: [.55, .5, (p, k) => { const s = hump(k, 0, 1) ** .5; p.aR.x = -2.3 * s; p.aL.x = -2.2 * s; p.aR.z = .6 * s; p.aL.z = -.6 * s; p.torso.x = .55 * s + sin(k * 50) * .08 * s; p.head.x = .4 * s; p.lL.x = -1 * s; p.lR.x = -.7 * s; p.body.z = sin(k * 44) * .12 * s }],
  lilyhop: [.42, .9, (p, k) => { const j = hump(k, 0, 1); p.aL.x = p.aR.x = -2.5 * Q(k, 0, .35) * (1 - Q(k, .7, 1)); p.aL.z = .5 * j; p.aR.z = -.5 * j; p.lL.x = -1.2 * j; p.lR.x = .75 * j; p.torso.x = .22 * j; p.cloak.x = .8 * j }],
  climb: [1.15, .5, (p, k) => { const a = 1 - Q(k, .1, .42), b = hump(k, .3, .82), sh = k > .82 ? sin(k * 120) * .1 * (1 - k) * 5 : 0; p.aL.x = p.aR.x = -2.8 * a - .9 * b; p.torso.x = .95 * b; p.lL.x = -1.5 * b + .3 * a; p.lR.x = -.3 * b - .3 * a; p.head.x = -.4 * a + .2 * b; p.torso.y = sh; p.head.y = -sh * 1.4 }],
  tumble: [2.6, .5, (p, k) => { p.pv = .8; p.body.x = -PI * 5 * k; p.body.y = PI * 2 * k; p.aL.z = 1.6 + sin(k * 30) * .3; p.aR.z = -1.6 - sin(k * 26) * .3; p.aL.x = sin(k * 22) * .7; p.aR.x = -sin(k * 22) * .7; p.lL.x = sin(k * 24) * .7; p.lR.x = -sin(k * 24) * .7 }],
  coughsit: [1.9, .5, (p, k) => { const o = 1 - Q(k, .82, 1), c = abs(sin(k * 26)) * hump(k, .1, .75); p.up = -.42 * o; p.lL.x = p.lR.x = -1.45 * o; p.torso.x = (.25 + c * .35) * o; p.head.x = c * .3 * o; p.aR.x = (-1.9 * hump(k, .1, .78)) * o; p.aR.z = .5 * hump(k, .1, .78); p.aL.x = .5 * o; p.aL.z = .4 * o }],
}
for (const [k, [d, at, f]] of Object.entries(DEF)) { moveKit.ACT[k] = f; moveKit.DUR[k] = d; moveKit.IMPACT[k] = at; moveKit.CALM.add(k) }

let m = null, hop = null, ring = null, t0 = 0, snake = null
export const active = () => !!m || !!hop
export function reset() { m = hop = null; if (ring) { ring.g.parent?.remove(ring.g); ring = null } if (snake) { snake.g.parent?.remove(snake.g); snake = null } if (S.swim) set({ swim: null }) }
const splash = (x, z, n = 26) => { G.W.emit?.(x, .2, z, ['#c8fff4', '#4ff0d8', '#ffffff'], n, { v: 2.6, up: 4, g: 9, size: .12, life: .8 }); sfx('swing') }, bubbles = (n = 1) => { const p = G.pos; G.W.emit?.(p.x + (Math.random() - .5) * .5, p.y + 1.5, p.z + .2, ['#d8fff8', '#8affec'], n, { v: .35, up: 1.3, g: -1.4, size: .08, life: 1.3 }) }
const wet = (x, z) => G.W.water(x, z) < .1 && !G.W.zoneAt.never
// ─── Кадр ───  возвращает true, если движением героя сейчас управляем мы
export function tick(dt, free, mx, mz) {
  const W = G.W; if (!W?.lilies) { if (m || hop) reset(); return false } t0 += dt; const px = G.pos.x, pz = G.pos.z, onL = !hop && !m && W.lilies.find(l => l.up && hypot(l.x - px, l.z - pz) < l.r && W.water(px, pz) < .1), stand = RULE.stand * (G.hero?.garden?.end === 'spare' ? 1.8 : 1)
  for (const l of W.lilies) {
    const here = l === onL && S.screen === 'game', mine = m?.l === l; l.t += dt; let y = 0, rot = 0
    if (l.st === 'gone') { l.y = max(-1.5, l.y - dt * 2.6); l.up = 0; if (l.t > RULE.regrow && !(mine && !m.end)) { l.st = 'rise'; l.t = 0 } y = l.y }
    else if (l.st === 'rise') { l.y = min(0, l.y + dt * 2); y = l.y; if (l.y >= 0) { l.st = 'up'; l.up = 1; l.on = 0 } }
    else { if (here && free) l.on += dt * (mx || mz ? .85 : 1); else if (!here) l.on = max(0, l.on - dt * 1.5); const f = l.on / stand; y = -.07 * cl(f, 0, 1); if (f > .5) { rot = sin(t0 * 34) * .06 * f; y += sin(t0 * 30) * .02 } if (f > .5 && here && Math.random() < dt * 14) W.emit?.(l.x + (Math.random() - .5) * 2, .1, l.z + (Math.random() - .5) * 2, ['#c8fff4', '#4ff0d8'], 1, { v: .6, up: 1, g: 3, size: .08, life: .5 })
      if (l.dive && !here && !(hop?.l === l)) { const c = (t0 + l.ph) % 4.6; if (c > 3.1) { const k = sin((c - 3.1) / 1.5 * PI); y = -1.1 * k; l.up = k < .2 ? 1 : 0 } else { l.up = 1; if (c > 2.5) rot = sin(t0 * 30) * .06 } } else if (l.st === 'up') l.up = 1
      if (here && free && f >= 1) { drown(l); return true } }
    l.g.position.y = y + sin(t0 * 1.3 + l.ph) * .015; l.g.rotation.z = rot; l.g.visible = y > -1.4 && !(m && ['sink', 'play', 'rise'].includes(m.st) && l !== m.l && hypot(l.x - m.ox, l.z + 1.4 - m.oz) < 2.5) && abs(l.x - px) < 34 && abs(l.z - pz) < 34; if (l.gl) l.gl.visible = l.g.visible && y > -.3
  }
  if (m) { run(dt); return true }
  if (hop) { hop.t += dt / .42; if (hop.fall && hop.t >= 1) { const f = hop; hop = null; G.pos.y = 0; drown(f.fall, f.x1, f.z1); return true } const k = min(1, hop.t); G.pos.x = mix(hop.x0, hop.x1, k); G.pos.z = mix(hop.z0, hop.z1, k); G.pos.y = sin(k * PI) * .85; G.yaw = hop.yaw; if (k >= 1) { const l = hop.l; hop = null; G.pos.y = 0; if (l && !l.up) { drown(l); return true } if (l) { l.on = max(l.on, .1); W.emit?.(l.x, .1, l.z, ['#c8fff4', '#4ff0d8'], 10, { v: 1.6, up: 1.4, g: 5, size: .09, life: .5 }); sfx('coin') } } return true }
  if (free && (mx || mz)) { const d = hypot(mx, mz), ux = mx / d, uz = mz / d; if (wet(px + ux * .5, pz + uz * .5) || (onL && !W.onLily(px + ux * .45, pz + uz * .45))) { // край листа или берега: прыжок туда, куда смотрим
      let best = null, bs = 1e9; for (const l of W.lilies) { if (l === onL || (!l.up && l.st === 'up' && !l.dive)) continue; const dx = l.x - px, dz = l.z - pz, q = hypot(dx, dz), c = (dx * ux + dz * uz) / (q || 1); if (q > RULE.reach + (onL ? .3 : 0) || c < .58) continue; const s = q - c * 2 + (l.up ? 0 : c > .9 ? .5 : 9); if (s < bs) { bs = s; best = l } }
      if (!best && onL) land: for (const da of [0, .3, -.3, .6, -.6, .9, -.9]) { const vx = ux * cos(da) - uz * sin(da), vz = ux * sin(da) + uz * cos(da); for (let q = .9; q < 3.3; q += .2) { const x = px + vx * q, z = pz + vz * q; if (W.water(x, z) > .25 && !W.blocked(x, z)) { best = { x, z, land: 1 }; break land } } }
      if (!best && onL && !W.onLily(px + ux * .45, pz + uz * .45)) { const x = px + ux * 2.3, z = pz + uz * 2.3; if (W.water(x, z) < -.9) best = { x, z, fall: onL } } // впереди нет листа: прыгаем в воду
      if (best) { const a = Math.atan2(best.x - px, best.z - pz); hop = { x0: px, z0: pz, x1: best.x, z1: best.z, t: 0, l: best.land || best.fall ? null : best, fall: best.fall, yaw: a }; const H = E.hero(); H.face(a); H.play('lilyhop'); sfx('swing'); return true } } }
  return false
}
// ─── Кольцо вокруг героя ───
function makeRing() {
  const N = 150, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }), N), g = new THREE.Group(), d = new THREE.Object3D(), c = new THREE.Color(); im.frustumCulled = false; im.renderOrder = 40; g.add(im); E.scene().add(g)
  return (ring = { g, n: 0, put(x, y, s, col, k = 1, h = s) { if (ring.n >= N) return; d.position.set(x, y, 0); d.scale.set(s, h, s); d.updateMatrix(); im.setMatrixAt(ring.n, d.matrix); im.setColorAt(ring.n++, c.set(col).multiplyScalar(k)) }, end() { d.scale.setScalar(0); d.updateMatrix(); for (let i = ring.n; i < N; i++) im.setMatrixAt(i, d.matrix); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; ring.n = 0 } })
}
const PITCHD = 50
function drown(l, fx, fz) {
  const W = G.W, sx = fx ?? l.x, sz = fz ?? l.z; let ox = sx, oz = sz, bd = 1e9; const good = (x, z) => [[0, 0, -1.4], [0, 1.6, -.8], [0, 3.2, -.6], [-1.8, 1.4, -.5], [1.8, 1.4, -.5], [0, -1.6, -.5]].every(([a, b, w]) => W.water(x + a, z + b) < w); for (let q = 0; q < 200; q++) { const a = q * 2.4, r = q * .055, x = sx + cos(a) * r, z = sz + sin(a) * r; if (good(x, z)) { ox = x; oz = z; bd = r; break } } void bd // тонем там, где глубоко: берег не закрывает героя
  const depth = Math.min(2.7, max(1.7, -W.floorY(ox, oz) - .15)), first = !J.ev(G.hero, 'swim'); if (fx == null) { l.st = 'gone'; l.up = 0; l.t = 0; l.y = -.1 } hop = null; G.keys.clear(); G.pad.x = G.pad.z = 0
  m = { l, x: sx, z: sz, sx, sz, ox, oz, D: depth, d: 0, to: depth, k: 0, n: first ? 3 : RULE.strokes, air: 1, a: -PI / 2, dir: 1, sp: first ? 2.3 : RULE.speed, w: first ? 1.25 : RULE.arc, c: 0, st: 'sink', t: 0, lock: .4, flash: 0 }; m.c = m.a + 2.6; splash(sx, sz, 40); sfx('hurt'); buzz('heavy'); E.shake(.4); const H = E.hero(); H.play('hit'); H.task = 'drown'; E.look({ x: ox, z: oz, d: 14.5, t: 750, p: PITCHD, h: -depth * .55 }); set({ swim: { st: 'sink', k: 0, n: m.n, air: 1 }, panel: null, near: null })
}
const ui = p => set({ swim: { ...S.swim, ...p } })
export function tap() {
  if (!m || m.st !== 'play' || m.lock > 0) return; const H = E.hero(), df = ((m.a - m.c + PI) % TAU + TAU) % TAU - PI
  if (abs(df) <= m.w / 2 + .09) { const pf = abs(df) < m.w * RULE.perfect; m.k++; if (pf) m.air = min(1, m.air + RULE.gain); H.play('stroke'); m.to = mix(m.D, .5, m.k / m.n); m.flash = 1; m.dir *= -1; m.sp *= RULE.faster; m.w *= RULE.narrower; m.c = m.a + m.dir * (2 + Math.random() * 1.7); m.lock = .24; sfx(pf ? 'crit' : 'coin'); buzz('light'); bubbles(9); ui({ k: m.k, msg: pf ? 'Отлично!' : 'Гребок!', good: 1, at: Date.now() }); if (m.k >= m.n) { m.st = 'rise'; m.t = 0 } }
  else { m.air -= RULE.miss; H.play('choke'); m.to = min(m.D + .3, m.to + .28); m.lock = .42; m.flash = -1; E.shake(.35); sfx('miss'); buzz('bad'); bubbles(14); ui({ msg: 'Мимо!', good: 0, at: Date.now() }) }
}
function run(dt) {
  const W = G.W, H = E.hero(); m.t += dt; if (W.waterClear) W.waterClear.value += ((['done', 'cough', 'climb'].includes(m.st) ? 1 : .3) - W.waterClear.value) * min(1, dt * 5)
  if (m.st === 'sink') { { const k = ease(min(1, m.t / .95)); m.d = m.D * k; m.x = mix(m.sx, m.ox, k); m.z = mix(m.sz, m.oz, k) } if (Math.random() < dt * 24) bubbles(2); if (m.t > 1.05) { m.st = 'play'; m.t = 0; makeRing(); ui({ st: 'play' }) } }
  else if (m.st === 'play' || m.st === 'rise') { m.lock -= dt; m.flash *= 1 - min(1, dt * 5); m.d += (m.to - m.d) * min(1, dt * 4.4); if (m.st === 'play') { m.air -= dt / RULE.air * (m.n === 3 ? .8 : 1); m.a += m.dir * m.sp * dt } if (Math.random() < dt * 5) bubbles(1); const q = Math.ceil(max(0, m.air) * 8); if (q !== m.q) { m.q = q; ui({ air: q / 8 }) }
    if (m.st === 'rise' && m.t > .6) { m.st = 'climb'; m.t = 0; ring?.g.parent?.remove(ring.g); ring = null; const l = m.l; l.st = 'up'; l.up = 1; l.y = 0; l.on = 0; splash(l.x, l.z, 30); H.task = null; H.play('climb'); E.look({ x: m.l.x, z: m.l.z, d: 17, t: 600, p: 47, h: 0 }); ui({ st: 'climb' }); J.stat(G.hero, 'swim'); sfx('heal') }
    else if (m.air <= 0 && m.st === 'play') { m.st = 'swept'; m.t = 0; ring?.g.parent?.remove(ring.g); ring = null; H.task = null; H.play('tumble'); J.stat(G.hero, 'drown'); sfx('fumble'); buzz('bad'); bubbles(24); snake = creature('mirewurm'); snake.g.scale.setScalar(.62); E.scene().add(snake.g); ui({ st: 'swept', msg: '' }) } }
  else if (m.st === 'climb') { const k = m.t / 1.15; m.d = mix(.55, 0, Q(k, .1, .6)); { const e = Q(k, 0, .5); m.x = mix(m.ox, m.l.x, e); m.z = mix(m.oz, m.l.z, e) } m.l.on = 0; if (m.t > 1.2) { G.W.emit?.(G.pos.x, 1.2, G.pos.z, ['#c8fff4', '#ffffff'], 16, { v: 2, up: 1.4, g: 7, size: .08, life: .6 }); return finish(-1.1) } }
  else if (m.st === 'swept') { const k = min(1, m.t / 2.5), e = ease(k), [sx, sz] = W.shoreStart, x = mix(m.x, sx, e), z = mix(m.z, sz, e); m.d = k < .82 ? mix(m.d, 1.5, min(1, dt * 3)) : mix(1.5, 0, Q(k, .82, 1)) - hump(k, .84, 1) * 1.4; const a = Math.atan2(sx - m.x, sz - m.z); G.pos.set(x, -m.d, z); G.yaw = a; const w = hypot(sx - m.x, sz - m.z) || 1, b = k < .84 ? 1.5 : 1.5 + (k - .84) * 14; snake.g.position.set(x - (sx - m.x) / w * b, -1.7 - max(0, k - .84) * 5, z - (sz - m.z) / w * b); snake.yaw = snake.yawT = a; snake.update(dt, 6); E.look({ x, z, d: 17, t: 0, p: 50, h: -.8 }); if (Math.random() < dt * 60) bubbles(3)
    if (k > .86 && !m.out) { m.out = 1; splash(sx, sz - 1.6, 44); E.shake(.5) } if (k >= 1) { m.st = 'cough'; m.t = 0; snake.g.parent?.remove(snake.g); snake = null; H.act?.end(); H.act = null; H.j.body.rotation.set(0, 0, 0); H.play('coughsit'); ui({ st: 'cough' }) } return }
  else if (m.st === 'cough') { G.pos.set(...[W.shoreStart[0], 0, W.shoreStart[1]]); m.d = 0; if (Math.random() < dt * 12) W.emit?.(G.pos.x, 1, G.pos.z + .3, ['#c8fff4'], 1, { v: .8, up: 1.2, g: 6, size: .07, life: .5 }); if (m.t > 1.9) return finish(0) ; return }
  G.pos.set(m.x + sin(t0 * 1.2) * .06 * cl(m.d), -m.d, m.z); G.yaw = m.st === 'climb' ? 0 : sin(t0 * .7) * .5
  if (ring && m.st === 'play') { // рисуем кольцо лицом к камере
    const R = 1.62, r = ring; r.g.position.set(m.x, -m.d + .95, m.z); r.g.rotation.x = -PITCHD * PI / 180; const df = abs(((m.a - m.c + PI) % TAU + TAU) % TAU - PI), hot = df < m.w / 2; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; r.put(cos(a) * R, sin(a) * R, .075, m.flash < -.2 ? '#ff5a5a' : '#2f8a90', .9) }
    const an = Math.round(m.w / .085); for (let i = 0; i <= an; i++) { const o = -m.w / 2 + m.w * i / an, pf = abs(o) < m.w * RULE.perfect; r.put(cos(m.c + o) * R, sin(m.c + o) * R, pf ? .24 : .17, hot ? '#fff6c0' : pf ? '#ffe08a' : '#ffa83c', hot ? 1.7 : 1.25) }
    for (let i = 24; i >= 0; i--) { const a = m.a - m.dir * i * .05, q = R + sin(t0 * 11 - i * .7) * .05; r.put(cos(a) * q, sin(a) * q, i ? max(.07, .2 - i * .006) : .34, i % 4 < 2 ? '#5affe0' : '#1fae98', 1.3) } for (const s of [-1, 1]) r.put(cos(m.a + .07 * m.dir) * (R + s * .09), sin(m.a + .07 * m.dir) * (R + s * .09), .07, '#0c2028')
    for (let i = 0; i < 8; i++) { const on = i < m.air * 8; r.put((i - 3.5) * .3, R + .55 + sin(t0 * 3 + i) * .03, on ? .21 : .07, m.air < .3 ? '#ff6a6a' : '#a8f4ff', on ? 1.2 : .5) } for (let i = 0; i < m.n; i++) r.put((i - (m.n - 1) / 2) * .34, -R - .4, .22, i < m.k ? '#ffe08a' : '#1c4a54', i < m.k ? 1.4 : .9, .1); r.end() }
}
function finish(on) { const H = E.hero(); H.task = null; if (m.l) { m.l.on = on; m.l.st = m.l.st === 'gone' ? 'rise' : 'up' } if (G.W.waterClear) G.W.waterClear.value = 1; G.pos.y = 0; m = null; E.look(null); set({ swim: null }); E.commit() }
export const dbgSwim = () => m
