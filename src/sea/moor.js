// Корабль у причала и вид на море с пирса: общее для порта и островов.
import * as THREE from 'three'
import { sea } from './water.js'
import { Heaven } from './heaven.js'
import { makeFar } from './faraway.js'
import { makeHarbor } from './land.js'
import * as SKY from '../game/sky.js'
import { ISLES, HARBOR, whereIs, risen } from './isledata.js'
const { sin, hypot, max } = Math

// Место порта в морских координатах; у островов их собственная точка
export const PORT_AT = [HARBOR[0], HARBOR[1] + 30]
export const spotOf = id => id === 'port' ? [...PORT_AT, 0] : whereIs(id)
// ─── Корабль стоит у берега, пока W.atSea не отдаст его морю ─── команда остаётся на палубе
export function moor(W, ship, rigs = [], flip = 0) {
  const B = W.berth, U = W.tide; if (W.ship && W.ship !== ship) W.ship.g.removeFromParent(); W.ship = ship; W.rigs = rigs; W.flip = flip; ship.sail = 0; ship.see = 0; W.group.add(ship.g); if (!rigs.length) for (let i = 0; i < 40; i++) ship.update(.1, 0); ship.g.traverse(o => { if (!o.isSkinnedMesh) o.frustumCulled = false })
  if (W.moored) return; W.moored = 1
  W.anim.push((t, dt, h) => { const q = W.ship; if (W.launching) return; if (!(q.g.visible = !W.atSea)) return; const y = Math.PI * W.flip; q.g.position.set(B.x, W.level() + sin(sea.t * .8) * .06 - .1, B.z); q.g.rotation.set(sin(sea.t * .7) * .008, y, sin(sea.t * .9) * .016, 'YXZ'); U.uS.value[0].set(B.x, B.z, W.flip ? -1 : 1, 0); q.update(dt, .2); if (h && hypot(h.x - B.x, h.z - B.z) < 34) for (const r of W.rigs) r.update(dt, 0) })
}
// ─── Небо и соседние острова ─── видны, только когда герой вышел на пирс и камера подняла взгляд
const NIL = { material: { uniforms: new Proxy({}, { get: () => ({ value: { copy() { } } }) }) } }, WX = { grave: 'mist', horn: 'ash', reef: 'rose', omut: 'moss', frost: 'polar', s8: 'polar' }
export const skyAt = id => { const h = new Date().getHours(); return WX[id] || (SKY.isNight() ? 'night' : h >= 17 || h < 8 ? 'dusk' : 'day') }
export function vista(W, id, o) {
  const H = new Heaven(new THREE.Scene(), NIL), g = new THREE.Group(), [x0, z0] = spotOf(id); H.set(skyAt(id), .01); H.tick(1, 0, 0); g.add(H.dome); g.visible = false; W.group.add(g)
  const L = [...Object.keys(ISLES), 'port'].filter(k => k !== id && !(ISLES[k]?.tide && !risen())).map(k => { const [x, z] = spotOf(k); return { k, x: x - x0, z: z - z0, d: hypot(x - x0, z - z0) } }).filter(q => q.d < 480).sort((a, b) => a.d - b.d).slice(0, 8)
  for (const q of L) { if (q.k === 'port') { makeHarbor(g, q.x, q.z - 26); continue } const f = makeFar(q.k, 0); f.g.position.set(q.x, 0, q.z); g.add(f.g) }
  let t = 0; W.vista = { ...o, fog: [130, 400], g, at: (x, z) => W.lookout?.(x, z) || 0, tick(dt, k, fog) {
    g.visible = k > .01; const U = W.tide; U.uFd.value.set(40 + 90 * k, 96 + 304 * k); if (!g.visible) return; if ((t -= dt) < 0) { t = 6; const s = skyAt(id); if (s !== H.id) H.set(s, .01); H.tick(1, 0, 0) }
    H.u.uT.value += dt; H.now.hor.copy(fog.color); H.now.zen.copy(U.uZen.value); g.position.y = W.level() } }
}
void max
