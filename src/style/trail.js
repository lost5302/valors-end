// Шлейф за клинком. Тянется за настоящим остриём, поэтому у каждого взмаха и каждого оружия своя фигура в воздухе.
import * as THREE from 'three'
const N = 56, LIFE = .22, A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3()
// полосы шлейфа: [от, до по длине клинка, сдвиг вбок], sh — рисунок края, al — плотность
const KIND = { blade: { L: [[.4, 1]] }, thin: { L: [[.86, 1.02]], al: 1.2 }, thick: { L: [[.12, 1.04]], al: .95 }, twin: { L: [[.3, .46], [.8, 1.02]] }, tri: { L: [[.88, 1, -.22], [.92, 1.06], [.88, 1, .22]], al: 1.2 }, claw: { L: [[.78, .88, -.24], [.86, .98, -.08], [.86, .98, .08], [.78, .88, .24]], al: 1.2 }, wave: { L: [[.5, 1]], sh: i => [Math.sin(i * 1.3) * .16, Math.sin(i * 1.3) * .16] }, saw: { L: [[.55, .92]], sh: i => [0, i % 2 ? .2 : -.08] }, chain: { L: [[.3, 1.05]], gap: i => i % 3 === 0 ? .15 : 1 }, dots: { L: [[.55, .72], [.86, 1.04]], gap: i => i % 2 }, mist: { L: [[.3, 1.18]], al: .5, sh: i => [Math.sin(i * .9) * .1, Math.cos(i * 1.1) * .14] } }
export class Trails {
  constructor(scene) { this.scene = scene; this.list = [] }
  start(rig, kind, cols) { for (const w of [rig.weapon, rig.weapon2]) if (w && w.visible) this.add(rig, w, KIND[kind] || KIND.blade, cols) }
  add(rig, w, K, cols) {
    const mesh = w.children[0]; if (!mesh?.geometry) return; mesh.geometry.computeBoundingBox(); const top = mesh.geometry.boundingBox.max.y, n = K.L.length, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * N * 6), col = new Float32Array(n * N * 6), idx = []
    for (let l = 0; l < n; l++) for (let i = 0; i < N - 1; i++) { const a = (l * N + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const m = new THREE.Mesh(geo, this.mat ||= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.frustumCulled = false; m.renderOrder = 6; this.scene.add(m)
    this.list.push({ rig, w, mesh, K, top, m, S: [], act: rig.act, c: [new THREE.Color(cols[0]), new THREE.Color(cols[1] || '#ffffff')], n: 0 })
  }
  update(dt) {
    for (let q = this.list.length - 1; q >= 0; q--) {
      const e = this.list[q], live = e.rig.act === e.act && e.act; for (const s of e.S) s.t += dt; while (e.S.length && e.S.at(-1).t > LIFE) e.S.pop()
      if (live && dt > 0) {
        e.w.updateWorldMatrix(true, true); const M = e.mesh.matrixWorld; A.set(0, 0, 0).applyMatrix4(M); B.set(0, e.top, 0).applyMatrix4(M); X.set(1, 0, 0).transformDirection(M); const p = e.S[0], v = p ? Math.hypot(B.x - p.b[0], B.y - p.b[1], B.z - p.b[2]) / dt : 0, st = e.act.st, k = e.act.t / e.act.dur, hot = !st || st.beats.some(b => b.h != null && k > b.h - .13 && k < b.h + .06)
        const s = { t: 0, a: A.toArray(), b: B.toArray(), x: X.toArray(), v: Math.min(1, Math.max(0, (v - 3.2) / 7)) * (hot ? 1 : .22) }
        // между кадрами досчитываем дугу, чтобы след был круглым, а не ломаным
        if (p && v * dt > .12) { const q = e.P || p, n = Math.min(7, Math.ceil(v * dt / .16)), r = (x, y, z) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) || 1e-4, R = (r(s.b, s.a) + r(p.b, p.a)) / 2; for (let i = 1; i < n; i++) { const u = i / n, m = {}; for (const c of ['a', 'b', 'x']) m[c] = s[c].map((z, d) => { const d0 = (z - q[c][d]) * .5, d1 = z - p[c][d]; return (2 * u ** 3 - 3 * u * u + 1) * p[c][d] + (u ** 3 - 2 * u * u + u) * d0 + (3 * u * u - 2 * u ** 3) * z + (u ** 3 - u * u) * d1 }); const l = r(m.b, m.a); m.b = m.b.map((z, d) => m.a[d] + (z - m.a[d]) * R / l); e.S.unshift({ ...m, t: dt * (1 - u), v: p.v + (s.v - p.v) * u, i: e.n++ }) } }
        s.i = e.n++; e.P = p; e.S.unshift(s); while (e.S.length > N) e.S.pop()
      }
      if (!live && !e.S.length) { this.scene.remove(e.m); e.m.geometry.dispose(); this.list.splice(q, 1); continue }
      const P = e.m.geometry.attributes.position, C = e.m.geometry.attributes.color, H = e.top * 1.0
      e.K.L.forEach(([u, v, off = 0], l) => { for (let i = 0; i < N; i++) { const s = e.S[Math.min(i, e.S.length - 1)], o = (l * N + i) * 2; if (!s) { P.setXYZ(o, 0, -9, 0); P.setXYZ(o + 1, 0, -9, 0); C.setXYZ(o, 0, 0, 0); C.setXYZ(o + 1, 0, 0, 0); continue }
        const [d0, d1] = e.K.sh ? e.K.sh(s.i) : [0, 0], age = 1 - s.t / LIFE, f = i >= e.S.length ? 0 : age * age * s.v * (e.K.al || .8) * (e.K.gap ? e.K.gap(s.i) : 1), at = (w, z) => { const y = w; P.setXYZ(z, s.a[0] + (s.b[0] - s.a[0]) * y + s.x[0] * off * H, s.a[1] + (s.b[1] - s.a[1]) * y + s.x[1] * off * H, s.a[2] + (s.b[2] - s.a[2]) * y + s.x[2] * off * H) }
        at(u + d0, o); at(v + d1, o + 1); const c = e.c[0], w = e.c[1], h = age ** 3; C.setXYZ(o, c.r * f * .35, c.g * f * .35, c.b * f * .35); C.setXYZ(o + 1, (c.r + (w.r - c.r) * h) * f, (c.g + (w.g - c.g) * h) * f, (c.b + (w.b - c.b) * h) * f) } })
      P.needsUpdate = C.needsUpdate = true
    }
  }
  clear() { for (const e of this.list) { this.scene.remove(e.m); e.m.geometry.dispose() } this.list = [] }
}
