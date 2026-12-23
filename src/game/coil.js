// «Змеиные кольца»: рыбалка в заводях Сада Сброшенных Кож. Всё в том же 3D-мире, как в «Выплыть».
// Клюнувшая змея-рыба кружит вокруг поплавка под прозрачной водой, по кругу горят фонарики-кувшинки.
// Один фонарик золотой: нажми, когда голова змеи проходит через него, — подсечка, кольцо сжимается, змея злится и плывёт быстрее.
// Три промаха или кончилось время — леска лопается. Нужное число подсечек — змея выпрыгивает прямо в руки.
import * as THREE from 'three'
import { S, set } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from './engine.js'
// ─── Настройки: сколько подсечек нужно по редкости, допуск, скорость ───
export const RULE = { need: [3, 4, 4, 5, 6], miss: 3, time: 30, R0: 2.3, R1: .75, sp0: 1.5, spUp: 1.13, lamps: 7, win: .36, perfect: .38 }
const { sin, cos, abs, min, max, PI } = Math, TAU = PI * 2, mix = (a, b, k) => a + (b - a) * k, wrap = a => ((a + PI) % TAU + TAU) % TAU - PI
let c = null
export const on = () => !!c
const ui = p => set(s => ({ fish: s.fish && { ...s.fish, coil: { ...s.fish.coil, ...p } } }))
const splash = (x, z, n, col = ['#c8fff4', '#4ff0d8', '#ffffff']) => G.W.emit?.(x, .15, z, col, n, { v: 1.8, up: 3, g: 8, size: .1, life: .7 })

export function start(p, f, done) {
  stop(); const rar = f ? f.rar : 0, g = new THREE.Group(), body = [], n = 12 + rar * 2, s = .9 + rar * .14
  const mat = new THREE.MeshLambertMaterial({ color: f?.c || '#5a7a4a', emissive: new THREE.Color(f?.c || '#5a7a4a').multiplyScalar(.35) }), belly = new THREE.MeshLambertMaterial({ color: f?.belly || '#c8d8a0', emissive: '#1a3a30' })
  for (let i = 0; i < n; i++) { const k = 1 - i / n, w = (.12 + .1 * sin(k * PI)) * s, m = new THREE.Mesh(new THREE.BoxGeometry(w, w * .8, .2 * s), i % 3 === 1 ? belly : mat); g.add(m); body.push(m) }
  const head = body[0]; head.scale.set(1.35, 1.1, 1.5); for (const d of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .04), new THREE.MeshBasicMaterial({ color: '#ffe07a' })); e.position.set(d * .08 * s, .05 * s, .08 * s); head.add(e) }
  const glowM = new THREE.MeshBasicMaterial({ color: '#7affe0', transparent: true, opacity: .35, depthWrite: false }); const aura = new THREE.Mesh(new THREE.CircleGeometry(.5, 12), glowM); aura.rotation.x = -PI / 2; g.add(aura)
  // фонарики-кувшинки по кругу
  const lamps = []; for (let i = 0; i < RULE.lamps; i++) { const L = new THREE.Group(), pad = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .04, 8), new THREE.MeshLambertMaterial({ color: '#2a8a60', emissive: '#0a3a2a' })), bulb = new THREE.Mesh(new THREE.BoxGeometry(.14, .16, .14), new THREE.MeshBasicMaterial({ color: '#3ff0d8' })), halo = new THREE.Mesh(new THREE.CircleGeometry(.42, 12), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false })); halo.rotation.x = -PI / 2; halo.position.y = .03; bulb.position.y = .12; L.add(pad, bulb, halo); g.add(L); lamps.push({ L, bulb, halo, a: i / RULE.lamps * TAU }) }
  // столб света над золотым фонариком: его видно издалека
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.22, .34, 3.2, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.y = 1.6; g.add(beam)
  G.W.group.add(g); g.position.set(p.x, 0, p.z)
  const need = RULE.need[rar]; c = { beam, p, f, done, g, body, head, aura, lamps, trail: [], a: Math.random() * TAU, dir: Math.random() < .5 ? 1 : -1, sp: RULE.sp0 + rar * .12, R: RULE.R0, Rt: RULE.R0, hits: 0, need, miss: 0, perfect: 0, t: 0, target: 0, lock: .6, st: 'play', k: 0 }
  pickTarget(); E.look({ x: p.x, z: p.z - .6, d: 13, p: 62, h: .2, t: 700 }); ui({ hits: 0, need, miss: 0, max: RULE.miss, left: 1, msg: '', at: 0 }); sfx('bite')
}
function pickTarget() { const head = c.a; let best = 0, bd = -1; for (let i = 0; i < RULE.lamps; i++) { const d = abs(wrap(c.lamps[i].a - head)), ahead = wrap(c.lamps[i].a - head) * c.dir > 0; const score = (ahead ? d : TAU - d) + Math.random() * 1.2; if (d > 1.2 && i !== c.target && score > bd && score < 5.2) { bd = score; best = i } } c.target = best }
export function tap() {
  if (!c || c.st !== 'play' || c.lock > 0) return; const df = abs(wrap(c.lamps[c.target].a - c.a))
  if (df <= RULE.win + c.R * .02) { const pf = df < RULE.win * RULE.perfect; c.hits++; if (pf) c.perfect++; c.Rt = mix(RULE.R0, RULE.R1, c.hits / c.need); c.sp *= RULE.spUp; if (Math.random() < .45) c.dir *= -1; c.lock = .28; const hp = c.head.getWorldPosition(new THREE.Vector3()); splash(hp.x, hp.z, pf ? 34 : 22, pf ? ['#fff6c0', '#ffe08a', '#7affe0'] : undefined); sfx(pf ? 'crit' : 'reel'); buzz(pf ? 'good' : 'light'); E.hero().play('cheer', 1.8); E.shake(.15); c.thrash = .5
    if (c.hits >= c.need) return void end(true); pickTarget(); ui({ hits: c.hits, msg: pf ? 'Идеально!' : 'Подсёк!', good: 1, at: Date.now() }) }
  else { c.miss++; c.lock = .45; const hp = c.head.getWorldPosition(new THREE.Vector3()); splash(hp.x, hp.z, 10, ['#ff8a7a', '#ffffff']); sfx('miss'); buzz('bad'); E.shake(.3); c.sp *= 1.04; ui({ miss: c.miss, msg: 'Мимо!', good: 0, at: Date.now() }); if (c.miss >= RULE.miss) end(false) }
}
function end(win) { c.st = win ? 'leap' : 'flee'; c.k = 0; c.from = c.head.getWorldPosition(new THREE.Vector3()); c.to = win ? new THREE.Vector3(G.pos.x, 1.3, G.pos.z) : new THREE.Vector3(c.p.x + (c.from.x - c.p.x) * 3, 0, c.p.z + (c.from.z - c.p.z) * 3); if (win) { sfx('level'); E.hero().play('cheer') } else { sfx('fumble'); E.hero().play('hit') } ui({ msg: win ? 'Змея в руках!' : 'Леска лопнула!', good: win ? 1 : 0, at: Date.now(), left: 0 }) }
// возвращает, где сейчас голова змеи: туда тянется леска
export function update(dt) {
  if (!c) return null; const { g, body, head, lamps } = c; c.t += dt; if (G.W.waterClear) G.W.waterClear.value += ((c.st === 'play' ? .28 : 1) - G.W.waterClear.value) * min(1, dt * 4); c.lock -= dt; c.thrash = max(0, (c.thrash || 0) - dt)
  for (let i = 0; i < lamps.length; i++) { const l = lamps[i], hot = i === c.target && c.st === 'play'; l.L.position.set(cos(l.a) * c.R, .1 + sin(c.t * 2 + i) * .03, sin(l.a) * c.R); l.bulb.material.color.set(hot ? '#ffe08a' : '#3ff0d8'); l.bulb.scale.setScalar(hot ? 1.3 + sin(c.t * 9) * .15 : 1); l.halo.material.opacity = hot ? .45 + sin(c.t * 9) * .15 : 0 }
  { const T = lamps[c.target].L.position; c.beam.position.x = T.x; c.beam.position.z = T.z; c.beam.visible = c.st === 'play'; c.beam.material.opacity = .35 + sin(c.t * 9) * .15 }
  let hp
  if (c.st === 'play') { c.R += (c.Rt - c.R) * min(1, dt * 3); c.a += c.dir * c.sp * dt / max(.8, c.R * .6) * (1 + (c.thrash > 0 ? 1.4 : 0)); const r = c.R + sin(c.a * 3 + c.t) * .12, y = -.1 + sin(c.t * 3) * .05 + (c.thrash > 0 ? sin(c.t * 40) * .08 : 0); hp = new THREE.Vector3(cos(c.a) * r, y, sin(c.a) * r)
    if (c.t > RULE.time) end(false); else if (((c.t * 10) | 0) % 3 === 0) ui({ left: max(0, 1 - c.t / RULE.time) }) }
  else { c.k += dt / (c.st === 'leap' ? .95 : 1.1); const k = min(1, c.k), from = c.from, to = c.to, wp = new THREE.Vector3(mix(from.x, to.x, k), mix(from.y, to.y, k) + sin(k * PI) * 2.4, mix(from.z, to.z, k)); hp = wp.sub(g.position); if (k >= 1) { const ok = c.st === 'leap', res = { over: ok ? 'win' : 'snap', perfect: ok && c.miss === 0 && c.perfect >= Math.ceil(c.need / 2) }, done = c.done; splash(G.pos.x, G.pos.z, ok ? 30 : 0); stop(); done(res); return null } }
  c.trail.unshift(hp.clone()); if (c.trail.length > body.length * 3 + 2) c.trail.length = body.length * 3 + 2
  for (let i = 0; i < body.length; i++) { const q = c.trail[min(c.trail.length - 1, i * 3)], q2 = c.trail[min(c.trail.length - 1, i * 3 + 1)]; body[i].position.copy(q); body[i].lookAt(q2.x + g.position.x, q2.y, q2.z + g.position.z); if (c.st !== 'play') body[i].rotation.z += c.k * 9 }
  c.aura.position.set(hp.x, .12, hp.z); c.aura.material.opacity = c.st === 'play' ? .25 + sin(c.t * 6) * .1 : 0
  if (Math.random() < dt * (c.thrash > 0 ? 20 : 3)) splash(hp.x + g.position.x, hp.z + g.position.z, 2)
  return new THREE.Vector3(hp.x + g.position.x, max(.05, hp.y + .25), hp.z + g.position.z)
}
export function stop() { if (!c) return; c.g.parent?.remove(c.g); c = null; E.look(null); if (G.W?.waterClear) G.W.waterClear.value = 1 }
export const dbgCoil = () => c
