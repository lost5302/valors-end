// Берег без загрузок: пока корабль подходит, рядом по частям строится настоящий остров; причаливание, трап и выход в море идут одним кадром.
import * as THREE from 'three'
import { deckY } from './ship.js'
import { ISLES } from './isledata.js'
import { PORT_AT, moor } from './moor.js'
import { DETAIL } from '../game/detail.js'
import * as SKY from '../game/sky.js'
import * as SN from './sound.js'
const { sin, cos, min, max, abs, hypot, atan2, PI, sign } = Math, cl = v => max(0, min(1, v)), ease = v => { v = cl(v); return v * v * (3 - 2 * v) }
const NAME = id => id === 'port' ? 'port' : 'isle_' + id, P = new THREE.Vector3(), D = new THREE.Vector3()

// far: силуэты островов на горизонте, harb: силуэт порта
export function makeShore(V, A, far = {}, harb = null) {
  const p = V.p, seam = A.E.seam(), scene = V.scene; let cur = null, tt = 0, fr = 0
  const at = id => id === 'port' ? PORT_AT : [far[id].x, far[id].z], gap = id => { const [x, z] = at(id); return hypot(p.x - x, p.z - z) - (id === 'port' ? 46 : ISLES[id].rx) }, up = id => id === 'port' || (far[id].y0 ?? 1) > .6
  const mask = (id, on) => { if (id === 'port') { if (harb) harb.g.visible = !on } else if (far[id]) far[id].real = on }
  const free = W => { W.group.removeFromParent(); W.dispose() }
  function drop() { if (!cur) return; const c = cur; cur = null; if (c.W) free(c.W); mask(c.id, false) }
  function attach(c) { if (c.on || cur !== c) return; c.on = 1; const W = c.W; W.atSea = 1; if (W.wat) W.wat.visible = false; W.emit = null; W.onSupply = null; W.dusk = SKY.night(); scene.add(W.group); mask(c.id, true); DETAIL.uCO.value = 1; c.rot = c.id === 'port' ? 0 : far[c.id].yaw || 0; sit(c, 0) }
  function begin(id) { const c = (cur = { id, gen: seam.gen(NAME(id)) }); return c }
  function build(c, ms) { const t0 = performance.now(); while (c.gen) { const q = c.gen.next(); if (q.done) { c.gen = null; c.W = q.value; seam.polish(c.W); const go = () => attach(c); if (ms > 1e3) go(); else { c.W.dusk = SKY.night(); void Promise.all([seam.warm(c.W.group, scene), seam.warm(c.W.group)]).then(go) } } else if (performance.now() - t0 > ms) break } }
  // остров качается вместе с приливом и стоит на своём месте в море
  function sit(c, dt) { const W = c.W, [x, z] = at(c.id), f = far[c.id]; c.y = -W.level() + (ISLES[c.id]?.tide ? ((f.y0 ?? 1) - 1) * 24 : 0); if (c.rot && (gap(c.id) < 130 || c.hold)) c.rot += -c.rot * min(1, dt * .9); W.group.position.set(x, c.y, z); W.group.rotation.y = c.rot; DETAIL.uOrg.value.set(x, c.y, z) }
  const tween = (T, f) => { const t0 = V.T; return A.until(() => { const k = cl((V.T - t0) / T); f(k); return k >= 1 }) }
  // ── корабль идёт сам по плавной дуге ──
  const spd = () => (V.hurry ? 2.6 : 1)
  function glide(pts, T, end, o = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'); let t = 0; p.sail = 0; p.ship.sail = o.out ? .8 : .45
    return new Promise(done => { V.auto = dt => { t = min(1, t + dt * spd() / T); const u = o.out ? t * t * (2 - t) : t * (2 - t); c.getPointAt(u, P); c.getTangentAt(u, D); const m = hypot(P.x - p.x, P.z - p.z), yw = p.yaw; p.x = P.x; p.z = P.z; p.v += (min(15, m / max(dt, .001)) - p.v) * min(1, dt * 5); const w = o.back && t < .55 ? p.yaw : atan2(-D.x, -D.z), last = o.back ? ease((t - .5) / .4) : ease((t - .62) / .38); p.yaw += A.clamp(A.wrap(w - p.yaw), -1.5 * dt * spd(), 1.5 * dt * spd()) * (1 - last); p.yaw += A.wrap(end - p.yaw) * min(1, dt * spd() * 5) * last; if (t >= 1 && !o.out) p.yaw = end; p.yaw = A.wrap(p.yaw); p.turn += (A.clamp(-A.wrap(p.yaw - yw) / max(dt, .001), -1, 1) - p.turn) * min(1, dt * 3); o.f?.(t); if (t >= 1) { V.auto = o.out ? null : () => { p.v = 0; p.turn = 0 }; done() } } })
  }
  // ── герой идёт сам: точки в мире, каждая может двигаться вместе с палубой ──
  function walk(pts, v = 6.4) { const h = V.hero; let i = 0; return new Promise(done => { V.walk = dt => { let go = v * spd() * dt; while (i < pts.length) { const [x, y, z] = pts[i](), dx = x - h.g.position.x, dy = y - h.g.position.y, dz = z - h.g.position.z, d = hypot(dx, dz); if (d > .05) h.face(atan2(dx, dz)); if (d <= go) { h.g.position.set(x, y, z); go -= d; i++; continue } h.g.position.x += dx / d * go; h.g.position.z += dz / d * go; h.g.position.y += dy * go / d; break } h.update(dt * spd(), 5); if (i >= pts.length) { V.walk = null; h.update(0, 0); done() } } }) }
  const deck = (x, z) => () => { D.set(x, deckY(x, z), z); p.ship.g.updateMatrixWorld(); p.ship.g.localToWorld(D); return [D.x, D.y, D.z] }, soil = (c, x, z, y = 0) => () => { const [a, b] = at(c.id); return [a + x, c.y + y, b + z] }
  const deckWay = (B, flip) => { const s = B.side * (flip ? -1 : 1), z = (B.gz - B.z) * (flip ? -1 : 1), g = max(-1.25, min(1.3, z)); return [[s * 1.9, 10.3], [s * 2.05, 8.7], [s * 2.05, 5.6], [s * 2.05, 4], [s * 1.75, g], [s * 3.5, g]] }
  const loose = () => { const h = V.hero; h.g.updateMatrixWorld(); scene.attach(h.g); h.yaw = h.yawT = A.wrap(h.yaw + p.yaw); h.seat = 0; V.mode = 'shore' }
  // камера берега в координатах моря
  const eye = (c, x, z) => { V.over = { w: 0, x, z, pose() { const q = seam.cam(c.W, V.over.x, V.over.z), [a, b] = at(c.id); return [a + q.x, c.y + q.y, b + q.z, a + q.lx, c.y + q.ly, b + q.lz, q.f] } }; return V.over }
  const tint = (c, x, z) => { const W = c.W; W.dusk = SKY.night(); W.paint(); const U = W.tide, l = seam.lit(W, x, z); return { ...l, zen: U.uZen.value.clone(), deep: U.uDeep.value.clone(), shal: U.uShal.value.clone(), glow: U.uGlow.value, wsun: U.uSun.value.clone(), wind: .2, rain: 0 } }
  const mooring = c => { V.still = 1; c.hold = 1; V.calm = c.W.calm }
  const S3 = {
    get cur() { return cur }, near(id) { return cur?.id === id && cur.on },
    // ближайшее место, к которому можно причалить
    best() { let b = null, m = 1e9; for (const id in far) { if (!up(id)) continue; const d = gap(id); if (d < m) { m = d; b = id } } return [b, m] },
    tick(dt) {
      if (!cur?.hold && (tt -= dt) < 0) { tt = .4; let [b, m] = S3.best(); const q = gap('port'); if (q < m) { m = q; b = 'port' } if (cur && (gap(cur.id) > 290 || cur.id !== b && m < 140 && gap(cur.id) > m + 30)) drop(); if (!cur && b && m < 215 && !V.fight && !V.fm?.F.mon) begin(b) }
      const c = cur; if (!c) { V.calm = null; return } if (c.gen) build(c, 7); if (!c.on) return
      sit(c, dt); if (!c.hold) V.calm = gap(c.id) < 60 ? c.W.calm + (V.heaven.now.sw - c.W.calm) * cl(gap(c.id) / 60) : null
      const W = c.W, far2 = gap(c.id) > 60 && !c.hold; c.acc = (c.acc || 0) + dt; if (far2 && ++fr % 3) return; W.lean = far2 ? 1 : 0; W.dusk = SKY.night(); const B = W.berth, h = c.hold ? { x: B.foot[0], z: B.foot[1] } : null; W.update(seam.T(), c.acc, h); if (!far2) W.folk?.update(c.acc, { x: 999, z: 999 }, null); c.acc = 0
    },
    // ─── Причалить ───
    async land(id, before) {
      V.free = 0; V.hurry = 0; p.sail = 0; A.ui({ cine: true, goal: '', act: null, hurry: true }); if (cur?.id !== id) { drop(); begin(id) } if (cur.gen) build(cur, 1e9); attach(cur); const c = cur, W = c.W, B = W.berth, [ox, oz] = at(id), x0 = p.x - ox, z0 = p.z - oz, port = id === 'port'; c.hold = 1
      // с юга корабль встаёт носом на север, с севера носом на юг
      const flip = port ? 1 : z0 < 0 ? 1 : 0, s = flip ? -1 : 1, pts = [[p.x, p.z]]; if (port) { pts.push([ox + B.x + (x0 - B.x) * .3, oz + min(z0 * .75, -62)], [ox + B.x, oz - 48]) } else { const ex = ISLES[id].rx + 24, ez = ISLES[id].rz + 26, a0 = abs(atan2(z0 / ez, x0 / ex)); for (let a = a0 + .35; a < PI - .85; a += .4) pts.push([ox + cos(a) * ex, oz + s * sin(a) * ez]); pts.push([ox + B.x - 5, oz + s * (B.lead + 6)], [ox + B.x, oz + s * 18]) } pts.push([ox + B.x, oz + B.z])
      let L = 0; for (let i = 1; i < pts.length; i++) L += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); SN.fx('bell'); V.dolph.on = 0; V.calm = W.calm; const O = eye(c, ...B.foot); V.heaven.mix = { k: 0, to: tint(c, ...B.foot), at: [ox + B.foot[0], oz + B.foot[1]] }
      if (V.mode === 'deck') { loose(); void walk([deck(...V.pos), ...deckWay(B, flip).slice(3, 5).map(q => deck(...q))]) }
      await glide(pts, max(3.4, min(8, L / 11)), flip ? PI : 0, { f(t) { if (t > .55) V.still = 1; O.w = ease((t - .3) / .7); V.heaven.mix.k = ease((t - .15) / .7) } }); SN.fx('wood', .3); mooring(c)
      const wy = deckWay(B, flip); if (V.mode !== 'shore') loose(); else { await A.until(() => !V.walk); wy.splice(0, 4) }
      await walk([...wy.map(q => deck(...q)), soil(c, ...B.plank, .35), soil(c, B.foot[0] - (port ? 0 : 1.6), port ? B.gz + .6 : B.foot[1]), soil(c, ...B.foot)])
      // кадр моря и кадр берега сейчас одинаковы: меняем одно на другое
      before?.(); const yaw = V.hero.yaw, rigs = Object.values(V.crew).filter(q => q.rig.g.parent === p.ship.g && q.rig.g.visible).map(q => q.rig); cur = null; W.atSea = 0; p.ship.hole(0); moor(W, p.ship, rigs, flip); W.group.removeFromParent(); seam.enter(NAME(id), W, ...B.foot, yaw); A.leave(false, true)
    },
    // ─── Отчалить ─── hero: где он стоит на причале; stay: только подняться на борт, дальше ведёт игрок
    async out(id, hero, o = {}) {
      const W = seam.release(), c = (cur = { id, W, hold: 1 }); V.free = 0; V.hurry = 0; const flip = W.flip || 0, B = W.berth, [ox, oz] = at(id), port = id === 'port'; attach(c); c.rot = 0; sit(c, 0); Object.assign(p, { x: ox + B.x, z: oz + B.z, yaw: flip ? PI : 0, v: 0, sail: 0, y: .05, pit: 0, rol: 0 }); p.ship.sail = 0; V.auto = () => { p.v = 0; p.turn = 0 }; mooring(c); V.wake.reset()
      const O = eye(c, hero.x, hero.z); O.w = 1; V.heaven.mix = { k: 1, to: tint(c, hero.x, hero.z), at: [ox + hero.x, oz + hero.z] }; const h = V.hero; scene.add(h.g); h.g.position.set(ox + hero.x, c.y, oz + hero.z); h.yaw = h.yawT = hero.yaw; V.mode = 'shore'; V.cut = 1; V.camYaw = p.yaw; W.update(seam.T(), 0, hero); A.ui({ fade: false, cine: true, hurry: true, mode: 'deck' })
      const wy = deckWay(B, flip).reverse(), up = walk([soil(c, ...B.plank, .35), ...(o.stay || o.crew ? wy.slice(0, 2) : wy).map(q => deck(...q)), ...(o.stay || o.crew ? [] : [deck(0, 10.35)])]); if (o.stay) { await up; const [x, z] = wy[1]; V.pos = [x, z]; A.mountHero('deck'); void tween(2.6, k => { O.w = 1 - ease(k); V.heaven.mix.k = 1 - ease(k) }).then(() => { V.over = null; V.heaven.mix = null }); V.auto = null; V.still = 0; c.hold = 0; A.ui({ cine: false, hurry: false }); return }
      await until2(up); if (o.crew) { V.pos = [...wy[1]]; A.mountHero('deck') } else A.mountHero('helm'); SN.fx('creak'); const n = flip && !port ? -1 : 1, q = B.out, pts = port ? [[ox + B.x, oz + B.z], [ox + B.x, oz - 48], [ox + q[0], oz + q[1]]] : [[ox + B.x, oz + B.z], [ox + B.x, oz - n * 20], [ox + B.x - 12, oz - n * 44], [ox + B.x - 26, oz - n * 62]]
      await glide(pts, 6.2, port ? 0 : n < 0 ? PI + .5 : .5, { out: 1, back: port && flip, f(t) { if (t > .15) V.still = 0; const k = 1 - ease((t - .05) / .85); O.w = k; V.heaven.mix.k = k; V.calm = W.calm + (V.heaven.now.sw - W.calm) * (1 - k) } })
      V.over = null; V.heaven.mix = null; c.hold = 0; V.hurry = 0; if (!o.crew) p.sail = 1; A.ui({ cine: false, hurry: false })
    },
  }
  const until2 = q => q
  return S3
}
void sin; void sign
