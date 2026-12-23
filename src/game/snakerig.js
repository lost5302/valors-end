// Змеи, змеелюды и анаконда. Тело — цепочка звеньев: каждый кадр звенья расставляются по кривой,
// поэтому змея ползёт, сворачивается в кольцо, поднимает голову и бросается по-настоящему.
import * as THREE from 'three'
import { Rig, vox, shade, humanoid, CREATURES, moveKit, prop } from './voxel.js'
const U = .092, geo = {}, G = (k, f) => (geo[k] ||= f()), sin = Math.sin, cos = Math.cos, PI = Math.PI
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, E = (k, a, b) => { const q = cl((k - a) / (b - a)); return q * q * (3 - 2 * q) }, bump = (k, a, b) => sin(cl((k - a) / (b - a)) * PI)
// звено: круглое сечение, ромбы на спине, светлое брюхо
const segGeo = (L, w, i) => G(`sg${L.c}${L.l}${L.s}${w}${i % 3}`, () => vox(b => {
  const h = Math.max(2, Math.round(w * 1.5)), c = L.c, d = shade(c, .62), t = shade(c, 1.22); b(-w, 1, -2, w * 2, h - 1, 5, c); if (w > 1) { b(-w + 1, 0, -2, w * 2 - 2, 1, 5, L.l); b(-w + 1, h, -2, w * 2 - 2, 1, 5, t); b(-w, 1, -2, 1, 1, 5, d); b(w - 1, 1, -2, 1, 1, 5, d) } else b(-1, 0, -2, 2, 1, 5, L.l)
  if (i % 3 === 0) { b(-1, h, -1, 2, w > 1 ? 2 : 1, 3, L.s, L.lit); if (w > 2) { b(-w, h - 2, 0, 1, 2, 2, L.s, L.lit); b(w - 1, h - 2, 0, 1, 2, 2, L.s, L.lit) } } else if (w > 1) { b(-w + 1, h, i % 3 === 1 ? 1 : -2, 1, 1, 2, d); b(w - 2, h, i % 3 === 1 ? 1 : -2, 1, 1, 2, d) }
}, U, .16))
const headGeo = L => G('sh' + JSON.stringify(L), () => vox(b => {
  const c = L.c, d = shade(c, .62), t = shade(c, 1.25); b(-3, 0, -2, 6, 4, 6, c); b(-2, 0, 4, 4, 3, 4, t); b(-3, 0, -1, 6, 1, 6, L.l); b(-2, 4, -2, 4, 1, 5, t); b(-3, 2, 3, 1, 1, 2, L.eye, 1); b(2, 2, 3, 1, 1, 2, L.eye, 1); b(-3, 3, 2, 1, 1, 3, d); b(2, 3, 2, 1, 1, 3, d); b(-1, 2, 8, 1, 1, 1, '#101418'); b(1, 2, 7, 1, 1, 1, '#101418'); b(-1, 4, -1, 2, 1, 3, L.s, L.lit)
  if (L.hood) { for (let y = -5; y < 4; y++) { const w = 7 - Math.abs(y + 1) * .8 | 0; b(-w, y, -3, w * 2, 1, 1, y % 2 ? c : t); b(-w + 1, y, -2, w * 2 - 2, 1, 1, L.l) } b(-3, -2, -4, 2, 2, 1, L.s, 1); b(1, -2, -4, 2, 2, 1, L.s, 1); b(-1, -4, -4, 2, 1, 1, L.s, 1) }
  if (L.horn) for (const x of [-3, 2]) { b(x, 4, -1, 1, 2, 2, L.horn); b(x, 5, -3, 1, 1, 2, L.horn) }
}, U, .12))
const jawGeo = L => G('sj' + L.c, () => vox(b => { b(-2, -1, 0, 4, 1, 7, shade(L.c, .7)); b(-1, 0, 1, 2, 1, 5, '#a8304a'); b(-2, 0, 6, 1, 1, 1, '#fff6e0'); b(1, 0, 6, 1, 1, 1, '#fff6e0') }))
const tongueGeo = () => G('stg', () => vox(b => { b(0, 0, 0, 1, 1, 4, '#ff4a6a', 1); b(-1, 0, 4, 1, 1, 2, '#ff4a6a', 1); b(1, 0, 4, 1, 1, 2, '#ff4a6a', 1) }))
const fangGeo = () => G('sfg', () => vox(b => { b(-2, -2, 6, 1, 2, 1, '#fffaf0'); b(1, -2, 6, 1, 2, 1, '#fffaf0') }))
const TMP = new THREE.Vector3()
// поставить звено между двумя точками
function lay(o, a, b, roll = 0) { const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2]; o.position.set(a[0], a[1], a[2]); o.rotation.order = 'YXZ'; o.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), roll) }
const strike = q => (q.act?.strike ? q.act.t / q.act.dur : -1)

export function snake(L, size, o = {}) {
  const r = new Rig(size, 1.15), n = o.n || 15, W = o.w || 3, two = !!o.two, segs = [], P = Array.from({ length: n + 1 }, () => [0, 0, 0]), S = .27 + W * .02
  r.base = function (p) { p.sq = 1 + sin(this.t * 2) * .012 }
  for (let i = 0; i < n; i++) { const w = i < 2 ? Math.max(1, W - 1) : i > n - 3 ? 1 : i > n * .62 ? Math.max(1, W - 1) : W; segs.push(r.part('g' + i, segGeo(L, w, i), null, 0, 0, 0)) }
  const mk = k => { const h = r.part(k ? 'head2' : 'head', headGeo(k && L.two ? { ...L, ...L.two } : L), null, 0, 0, 0), g = new THREE.Mesh(fangGeo(), r.mat); h.add(g); const j = new THREE.Group(), jm = new THREE.Mesh(jawGeo(L), r.mat), tm = new THREE.Mesh(tongueGeo(), r.mat); j.add(jm); tm.position.set(-U / 2, 0, 6 * U); j.add(tm); j.position.set(0, .2 * U, .5 * U); h.add(j); return { h, j, tm } }, heads = two ? [mk(0), mk(1)] : [mk(0)], neck2 = two ? [0, 1, 2].map(i => r.part('k' + i, segGeo({ ...L, ...L.two }, 2, i), null, 0, 0, 0)) : []
  r.jaw = (p, t, q) => {
    const mv = cl(q.speed / 1.4), st = strike(q), wind = st >= 0 ? E(st, 0, .34) * (1 - E(st, .36, .46)) : 0, hit = st >= 0 ? E(st, .34, .46) * (1 - E(st, .62, .95)) : 0, roar = q.act?.name === 'roar' ? bump(q.act.t / q.act.dur, 0, 1) : 0, up = (L.hood ? 1.25 : .82) * (1 - mv * .55) + roar * .3 + wind * .35 - hit * .35, zf = .25 + mv * .55 - wind * .35 + hit * 1.05
    for (let i = 0; i <= n; i++) { const s = i * S, a = .6 + i * .86 + t * .05, R = .17 + i * .035, wv = sin(q.ph * 1.5 - s * 2.4) * (.1 + Math.min(1, i / 5) * .2), sx = wv, sz = .75 - s * .93, cx = cos(a) * R, cz = sin(a) * R - .12, k = 1 - mv; P[i][0] = mix(sx, cx, k); P[i][1] = mix(0, Math.max(0, 5 - i) * .1, k); P[i][2] = mix(sz, cz, k) }
    // шея: четыре звена от тела к голове
    const B = P[4], H = [sin(t * 1.3) * .07 * (1 - mv), up, zf]; for (let i = 0; i < 4; i++) { const u = (4 - i) / 4.4, v = 1 - u; P[i][0] = v * v * B[0] + 2 * u * v * (H[0] * .5) + u * u * H[0]; P[i][1] = v * v * B[1] + 2 * u * v * (up * .75) + u * u * (up - .02); P[i][2] = v * v * B[2] + 2 * u * v * (zf - .75) + u * u * (zf - .16) }
    for (let i = 0; i < n; i++) lay(segs[i], P[i], P[i + 1])
    heads.forEach((e, k) => { const x = two ? (k ? .27 : -.27) : 0, z = two && hit ? (k ? .1 : -.05) : 0; e.h.position.set(H[0] + x, H[1] + (two ? sin(t * 1.7 + k * 2) * .06 : 0), H[2] + z); e.h.rotation.order = 'YXZ'; e.h.rotation.set(p.head.x * .5 + .12 - wind * .5 + hit * .25 - roar * .4, p.head.y + (two ? (k ? .22 : -.22) + sin(t + k * 3) * .16 : sin(t * .7) * .15 * (1 - mv)), 0); e.j.rotation.x = .06 + wind * .95 + hit * .35 + roar * .8; const tk = (t * .8 + k * .4) % 2.6; e.tm.scale.set(1, 1, wind + hit > .1 ? .01 : tk < .5 ? sin(tk / .5 * PI) * (1 + sin(t * 40) * .15) + .01 : .01) })
    if (two) { neck2.forEach((o2, i) => { const u = (i + 1) / 3.4, A = [mix(P[4][0], H[0] + .27, u), mix(P[4][1], H[1] - .02, Math.sqrt(u)), mix(P[4][2], H[2] - .16, u * u)], v = i / 3.4, B2 = [mix(P[4][0], H[0] + .27, v), mix(P[4][1], H[1] - .02, Math.sqrt(v)), mix(P[4][2], H[2] - .16, v * v)]; lay(o2, A, B2) }); for (let i = 0; i < 3; i++) segs[i].position.x -= .27 * (1 - i / 3.4) }
  }
  if (o.glass) { r.mat.transparent = true; r.mat.opacity = .5; r.mat.depthWrite = true } return r
}

// ─── Змеелюди ───  верх от человека, вместо ног хвост
const tailL = c => ({ c, l: shade(c, 1.5), s: shade(c, .55) })
export function nagafy(r, color, o = {}) {
  const L = { ...tailL(color), ...o }, n = 13, segs = [], P = Array.from({ length: n + 1 }, () => [0, 0, 0]); r.j.lL.visible = r.j.lR.visible = false; if (r.j.cloak && !o.cape) r.j.cloak.visible = false
  for (let i = 0; i < n; i++) segs.push(r.part('n' + i, segGeo(L, i < 6 ? 3 : i < 9 ? 2 : 1, i), null, 0, 0, 0)); for (const s of segs) s.children[0].material = r.mat; const old = r.jaw
  r.jaw = (p, t, q) => { old?.(p, t, q); const mv = cl(q.speed / 1.4), hip = .62 + (r.j.torso.position.y - 7.2 * U)
    P[0][0] = 0; P[0][1] = hip - .08; P[0][2] = -.02; P[1][0] = 0; P[1][1] = hip * .55; P[1][2] = -.04; P[2][0] = sin(t * 1.4) * .03; P[2][1] = .1; P[2][2] = .02
    for (let i = 3; i <= n; i++) { const s = (i - 2) * .29, a = -.9 - (i - 3) * .62 + sin(t * .8) * .06, R = .42 + (i - 3) * .02, sx = sin(q.ph * 1.3 - s * 2.3) * (.12 + i * .014), sz = -s * .9, cx = cos(a) * R - .1, cz = sin(a) * R - .05, k = 1 - mv; P[i][0] = mix(sx, cx, k); P[i][1] = .0; P[i][2] = mix(sz, cz, k) }
    for (let i = 0; i < n; i++) lay(segs[i], P[i], P[i + 1]) }
  return r
}
const face = { nose: 1 }
function naga(L, tail, size, hold, o = {}) { return () => { const r = humanoid({ skin: '#6a9a70', hair: '#1a2a20', eye: '#ffe04a', glowEyes: 1, cloak: '#2a4a3a', tint: '#ffd04a', nocape: 1, ...L }, { size, ...o }); void face; if (hold) { r.armed = true; r.hold(prop(hold), 'aR', o.rx ?? 1.1) } nagafy(r, tail, o.tail); if (o.hair) snakeHair(r, o.hair); if (o.hood) hood(r, o.hood); return r } }
// волосы горгоны: живые змейки
function snakeHair(r, c) { const L = { c, l: shade(c, 1.4), s: '#ffe04a' }, A = []; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, g = new THREE.Group(), parts = [0, 1, 2].map(k => { const m = new THREE.Mesh(G('gh' + c + k, () => vox(b => { b(-1, 0, -1, 2, 4, 2, k % 2 ? L.l : c); if (k === 2) { b(-1, 3, -1, 2, 2, 3, c); b(-1, 4, 1, 1, 1, 1, '#ff5a4a', 1); b(0, 4, 1, 1, 1, 1, '#ff5a4a', 1) } })), r.mat); m.castShadow = true; return m }); parts[0].add(parts[1]); parts[1].add(parts[2]); parts[1].position.y = parts[2].position.y = 3.4 * U; g.add(parts[0]); g.position.set(cos(a) * 2.6 * U, 7.6 * U, sin(a) * 2.6 * U - .4 * U); r.j.head.add(g); A.push([g, parts, a]) }
  const old = r.jaw; r.jaw = (p, t, q) => { old?.(p, t, q); A.forEach(([g, ps, a], i) => { g.rotation.set(sin(a) * .75 + sin(t * 1.7 + i) * .14, 0, -cos(a) * .75 + cos(t * 1.4 + i * 2) * .14); ps[1].rotation.set(sin(t * 2.1 + i) * .35, 0, cos(t * 1.9 + i) * .35); ps[2].rotation.set(sin(t * 2.6 + i * 2) * .45, 0, sin(t * 2.2 + i) * .4) }) } }
// капюшон короля кобр за спиной
function hood(r, L) { const m = new THREE.Mesh(G('khood' + L.c, () => vox(b => { for (let y = 0; y < 17; y++) { const w = Math.round(9.5 * Math.sin((y + 2) / 19 * PI) ** .7); b(-w, y - 3, 0, w * 2, 1, 1, y % 3 ? L.c : shade(L.c, 1.2)); b(-w + 1, y - 3, 1, w * 2 - 2, 1, 1, L.l); b(-w, y - 3, 1, 1, 1, 1, L.s, 1); b(w - 1, y - 3, 1, 1, 1, 1, L.s, 1) } b(-5, 4, 2, 3, 3, 1, L.s, 1); b(2, 4, 2, 3, 3, 1, L.s, 1); b(-4, 5, 3, 1, 1, 1, '#1a1010'); b(3, 5, 3, 1, 1, 1, '#1a1010') })), r.mat); m.castShadow = true; m.position.set(0, 1 * U, -3.6 * U); r.j.torso.add(m); const old = r.jaw; r.jaw = (p, t, q) => { old?.(p, t, q); const s = strike(q), k = s >= 0 ? bump(s, .05, .9) : 0; m.scale.set(1 + sin(t * 1.6) * .03 + k * .3, 1 + k * .16, 1); m.rotation.x = -.12 + k * .2 } }

// ─── Анаконда ───  кольца на земле, шея в восемь звеньев и большая голова; dark — до сброса кожи, gold — после
const ANA = { mother: { c: '#122a32', l: '#3a7a78', s: '#3ff0d8', eye: '#ffc83a', lit: 1 }, gold: { c: '#a4600a', l: '#ffc23a', s: '#ffcf3a', eye: '#ff5a3a', lit: 1 }, old: { c: '#b8ac88', l: '#ece2c0', s: '#8a7e60', eye: '#8affe8' } }
const ringGeo = (K, w, i) => G('an' + K + w + (i % 4), () => vox(b => { const L = ANA[K], c = L.c, d = shade(c, .6), t = shade(c, 1.3), h = Math.round(w * 1.55); b(-w, 2, -3, w * 2, h - 3, 7, c); b(-w + 1, 1, -3, w * 2 - 2, h - 1, 7, c); b(-w + 2, 0, -3, w * 2 - 4, 1, 7, L.l); b(-w + 1, 1, -3, 1, 1, 7, L.l); b(w - 2, 1, -3, 1, 1, 7, L.l); b(-w + 2, h, -3, w * 2 - 4, 1, 7, t)
  for (let z = -3; z < 4; z += 2) { b(-w, 3, z, 1, 1, 1, d); b(w - 1, 3, z, 1, 1, 1, d); b(-w + 1, h - 1, z, 1, 1, 1, d); b(w - 2, h - 1, z, 1, 1, 1, d) }
  if (i % 4 === 0) { b(-2, h + 1, -1, 4, 1, 3, L.s, L.lit); b(-1, h + 1, -2, 2, 1, 5, L.s, L.lit); b(-w, h - 4, -1, 1, 2, 3, L.s, L.lit); b(w - 1, h - 4, -1, 1, 2, 3, L.s, L.lit) } if (i % 4 === 2) { b(-1, h + 1, 0, 2, 3, 2, t); b(-1, h + 3, 1, 2, 1, 1, L.s, L.lit) } }, U, .2))
const bigHead = K => G('ah' + K, () => vox(b => { const L = ANA[K], c = L.c, d = shade(c, .6), t = shade(c, 1.35)
  b(-6, 1, -5, 12, 6, 9, c); b(-5, 0, -5, 10, 8, 9, c); b(-5, 1, 4, 10, 5, 5, t); b(-4, 1, 9, 8, 4, 4, t); b(-3, 1, 13, 6, 3, 1, shade(c, 1.15)); b(-5, 0, -4, 10, 1, 13, L.l); b(-4, 8, -4, 8, 1, 8, t); b(-3, 9, -5, 6, 1, 6, d); b(-4, 6, 4, 8, 1, 5, c); b(-1, 5, 9, 2, 1, 4, d)
  for (const s of [-1, 1]) { const X = (x, w) => s < 0 ? -x - w : x; b(X(5, 2), 5, 1, 2, 2, 5, d); b(X(5, 1), 3, 2, 1, 2, 3, L.eye, 1); b(X(6, 1), 3, 3, 1, 2, 1, '#0a0808'); b(X(6, 2), 1, -5, 2, 5, 6, c); b(X(7, 1), 2, -4, 1, 3, 3, L.s, L.lit); b(X(2, 1), 4, 13, 1, 1, 1, '#0a0808'); for (let i = 0; i < 4; i++) { b(X(3 + i, 1), 8 + i, -5 - i * 2, 1, 2, 3, i > 1 ? L.s : t, i > 1 && L.lit); b(X(5 + (i >> 1), 1), 6 - i, -7 - i, 1, 2, 3, d) } b(X(2, 1), 9, -2, 1, 1, 3, L.s, L.lit) } b(-1, 10, -3, 2, 1, 3, L.s, L.lit) }, U, .14))
const bigJaw = K => G('aj' + K, () => vox(b => { const L = ANA[K]; b(-4, -2, 0, 8, 2, 14, shade(L.c, .75)); b(-3, -3, 1, 6, 1, 11, L.l); b(-2, 0, 1, 4, 1, 10, '#8a2440'); for (const x of [-4, 3]) for (let z = 4; z < 14; z += 3) b(x, 0, z, 1, 1, 1, '#fff6e0'); b(-3, 0, 13, 1, 2, 1, '#fff6e0'); b(2, 0, 13, 1, 2, 1, '#fff6e0') }))
const bigFang = () => G('af', () => vox(b => { for (const x of [-4, 3]) { b(x, -3, 10, 1, 4, 1, '#fffaf0'); b(x, -4, 10, 1, 1, 1, '#c8ff9a', 1); b(x, -1, 7, 1, 2, 1, '#fff6e0'); b(x, -1, 4, 1, 2, 1, '#fff6e0') } }))
export function anaconda(kind, size) {
  const r = new Rig(size, 3.1), N = 27, K = 8, first = kind === 'old' ? 'old' : 'mother', sets = kind === 'old' ? ['old'] : ['mother', 'gold'], parts = []
  const add = (name, f) => { const o = r.part(name, f(first), null, 0, 0, 0); o.userData.set = [o.children[0]]; if (sets[1]) { const m = new THREE.Mesh(f(sets[1]), r.mat); m.castShadow = true; m.visible = false; o.add(m); o.userData.set.push(m) } parts.push(o); return o }
  const wd = i => (i < 14 ? 6 : i < 18 ? 5 : i < 21 ? 4 : i < 24 ? 3 : 2), body = Array.from({ length: N }, (_, i) => add('b' + i, k => ringGeo(k, wd(i), i))), neck = Array.from({ length: K }, (_, i) => add('c' + i, k => ringGeo(k, i > 4 ? 4 : 5, i + 1))), head = add('head', bigHead)
  const jaw = new THREE.Group(), jm = new THREE.Mesh(bigJaw(first), r.mat); jaw.add(jm); const jg = sets[1] && new THREE.Mesh(bigJaw(sets[1]), r.mat); if (jg) { jg.visible = false; jaw.add(jg) } jaw.position.set(0, .5 * U, -1 * U); head.add(jaw); head.add(new THREE.Mesh(bigFang(), r.mat)); const tg = new THREE.Mesh(tongueGeo(), r.mat); tg.position.set(-U / 2, .5 * U, 13 * U); tg.scale.set(1.6, 1.6, 1.6); jaw.add(tg)
  r.gold = v => { r.isGold = !!v; for (const o of parts) { const [a, b] = o.userData.set; if (b) { a.visible = !v; b.visible = !!v } } if (jg) { jm.visible = !v; jg.visible = !!v } }; r.base = () => { }; r.ana = 1; r.smooth = 10
  const P = Array.from({ length: N + 1 }, () => [0, 0, 0]), Q = Array.from({ length: K + 1 }, () => [0, 0, 0]), Hs = [0, 2.1, .7], T = [0, 0, 0]; let first2 = 1
  r.jaw = (p, t, q) => {
    const a = q.act, n = a?.name, k = a ? cl(a.t / a.dur) : 0, spd = r.isGold ? 1.7 : 1; let spin = t * .1 * spd, wide = 1, open = .05 + Math.max(0, sin(t * .7)) * .05, pitch = .12, yaw = sin(t * .5) * .14, sink = 0, lift = 0, tail = 0, tw = sin(t * 1.4) * .25
    T[0] = sin(t * .62 * spd) * .24; T[1] = 2.15 + sin(t * .9) * .08; T[2] = .75 + cos(t * .55) * .1
    if (n === 'ana_bite') { const w = E(k, 0, .36), h = E(k, .38, .47), b = E(k, .62, .96), on = 1 - b; T[1] += (.55 * w - 1.75 * h) * on; T[2] += (-.95 * w + 2.35 * h) * on; pitch += (-.5 * w + .75 * h) * on; open = .1 + (1 * w - .55 * h) * on; T[0] *= 1 - w * on }
    else if (n === 'ana_tail') { const w = E(k, 0, .3), h = E(k, .32, .56), b = E(k, .7, 1); T[1] += .4 * w * (1 - b); T[2] -= .5 * w * (1 - b); tail = bump(k, .05, .98); tw = mix(-2.2 * w, 2.4, h) * (1 - b); pitch -= .25 * w * (1 - b); spin += (w * -.35 + h * 1.2) * (1 - b) }
    else if (n === 'ana_coil') { const w = E(k, 0, .25), h = E(k, .3, .55), b = E(k, .74, 1), on = 1 - b, an = -PI * 2 * E(k, .22, .6); wide = 1 + (.45 * w - .15 * h) * on; spin += PI * 2.2 * E(k, .12, .72); T[0] = mix(T[0], sin(an) * 1.75, w * on); T[1] += (-.35 * w - .55 * h) * on; T[2] = mix(T[2], cos(an) * 1.6 + .25, w * on); yaw += an * .3 * on; lift = .35 * h * on; open = .1 + .5 * h * on }
    else if (n === 'ana_gaze') { const w = E(k, 0, .35), b = E(k, .82, 1), on = w * (1 - b); T[0] *= 1 - on; T[1] += .75 * on; T[2] += .35 * on; pitch += .42 * on; yaw *= 1 - on; open = .02; r.eye = on }
    else if (n === 'ana_rain') { const w = E(k, 0, .32), b = E(k, .8, 1), on = w * (1 - b); T[1] += .95 * on; T[2] -= .55 * on; pitch -= 1.05 * on; open = .1 + 1.05 * on; T[0] += sin(k * 60) * .04 * on }
    else if (n === 'ana_shed') { const w = E(k, 0, .2), b = E(k, .82, 1), on = w * (1 - b); T[0] += sin(k * 70) * .35 * on; T[1] += (.6 + sin(k * 44) * .3) * on; T[2] += cos(k * 58) * .3 * on; wide = 1 + sin(k * 50) * .1 * on; spin += PI * 3 * E(k, .1, .9); open = .1 + 1 * on; pitch -= .5 * on }
    else if (n === 'ana_die') { const f = E(k, .1, .3), s = E(k, .34, .72); T[1] += .7 * f - 2.55 * s; T[2] += -.4 * f + 1.7 * s; T[0] += .7 * s; pitch += -.7 * f + .55 * s; yaw += .5 * s; open = .1 + .8 * f - .5 * s; sink = .12 * s; wide = 1 + .12 * s; spin = r.sp0 ?? spin; q.dead1 = 1 }
    else if (n === 'ana_sway') { const o = E(k, 0, .28) * (1 - E(k, .6, 1)); T[0] += 1.25 * o * (a.sgn || 1); T[1] -= .3 * o; T[2] -= .5 * o; yaw -= .3 * o * (a.sgn || 1) }
    else if (n === 'roar') { const o = bump(k, 0, 1) ** .6; T[1] += .5 * o; T[2] += .3 * o; pitch -= .3 * o; open = .1 + 1 * o; T[0] += sin(k * 60) * .06 * o }
    else if (n === 'hit' || n === 'knock') { const o = bump(k, 0, .95) * (n === 'knock' ? 1.5 : 1); T[0] += .3 * o * (a.sgn || 1); T[1] += .1 * o; T[2] -= .75 * o; pitch -= .35 * o; open = .1 + .5 * o; wide = 1 + sin(k * 40) * .04 * o }
    if (n !== 'ana_die') r.sp0 = spin; if (n !== 'ana_gaze') r.eye = 0; const sm = first2 ? 1 : n ? .5 : .14; first2 = 0; for (let i = 0; i < 3; i++) Hs[i] += (T[i] - Hs[i]) * sm
    // кольца: два витка внизу, один сверху, хвост уходит наружу
    for (let i = 0; i <= N; i++) { const u = i / N, low = i > 9, b = low ? i - 9 : i, an = spin * (n === 'ana_die' ? 1 : 1) + (low ? 2.2 - b * .415 : -PI / 2 - i * .56), R = (low ? 1.12 + Math.max(0, i - 19) * .11 : .7 + i * .035) * wide, y = low ? 0 : (.72 - i * .035 + lift) * (1 - sink); let x = cos(an) * R, z = sin(an) * R - .12; const e = cl((i - 20) / 7); if (e > 0) { const ta = -PI / 2 + tw * (tail ? 1 : .4), L = 1.1 + e * (1.1 + tail * 1.7); x = mix(x, cos(ta + e * .5) * L, e * (tail || .6)); z = mix(z, sin(ta + e * .5) * L * (tail ? -1 : 1) + (tail ? .4 : 0), e * (tail || .6)) } P[i][0] = x; P[i][1] = y + (e && tail ? sin(e * PI) * .5 * tail : 0) + sin(t * 1.2 + i * .5) * .012; P[i][2] = z; void u }
    for (let i = 0; i < N; i++) lay(body[i], P[i], P[i + 1])
    const B = [P[0][0] * .6, .78 - sink, P[0][2] * .6], C1 = [B[0] * .4, 1.5, -.95 + (Hs[2] - .7) * .2], C2 = [Hs[0] * .8, Hs[1] + .25, Hs[2] - 1.15]; for (let i = 0; i <= K; i++) { const u = i / K, v = 1 - u; for (let j = 0; j < 3; j++) Q[i][j] = v * v * v * B[j] + 3 * u * v * v * C1[j] + 3 * u * u * v * C2[j] + u * u * u * (Hs[j] - (j === 2 ? .38 : 0)) }
    for (let i = 0; i < K; i++) lay(neck[i], Q[i + 1], Q[i]); head.position.set(Hs[0], Hs[1], Hs[2]); head.rotation.order = 'YXZ'; head.rotation.set(pitch, yaw, 0); jaw.rotation.x = open; const tk = (t * .9) % 2.4; tg.scale.z = open > .4 ? .01 : tk < .6 ? sin(tk / .6 * PI) * 1.9 + .01 : .01
    if (r.eye > .05 && Math.random() < .3) r.mat.userData.flash.value.setRGB(.05 * r.eye, .16 * r.eye, .14 * r.eye), r.fl = .06
  }
  void TMP; return r
}
// движения анаконды: длительность и миг удара
const none = () => { }; for (const [k, d, at] of [['ana_bite', 1.25, .43], ['ana_tail', 1.5, .46], ['ana_coil', 1.8, .5], ['ana_gaze', 1.9, .5], ['ana_rain', 1.7, .42], ['ana_shed', 2.6, .5], ['ana_die', 2.6, .6], ['ana_sway', .8, .5]]) { moveKit.BEAST[k] = none; moveKit.DUR[k] = d; moveKit.IMPACT[k] = at }
for (const k of ['ana_die', 'ana_sway', 'ana_shed']) moveKit.CALM.add(k); moveKit.FINAL.add('ana_die')

Object.assign(CREATURES, {
  viper: () => snake({ c: '#3f8a3a', l: '#d8f0a0', s: '#1f4a24', eye: '#ffcf3a' }, .92, { w: 2, n: 16 }), spitcobra: () => snake({ c: '#8a6a2a', l: '#f0d890', s: '#ffe04a', eye: '#ff4a3a', hood: 1 }, 1.02, { w: 2, n: 14 }),
  moonsnake: () => snake({ c: '#a8a8f0', l: '#ffffff', s: '#5a58b0', eye: '#ffffff', lit: 1 }, 1.3, { w: 3, n: 19, glass: 1 }), glasssnake: () => snake({ c: '#8adcf0', l: '#f0ffff', s: '#ffffff', eye: '#ffffff', lit: 1 }, .98, { w: 2, n: 17, glass: 1 }), twinhead: () => snake({ c: '#7a4a2a', l: '#e8c890', s: '#2a1810', eye: '#ffb04a', two: { c: '#5a3a3a' } }, 1.12, { w: 3, n: 15, two: 1 }),
  nagaspear: naga({ skin: '#5a9a68', hair: '#142a1c', mohawk: 1, plate: '#8a7a3a', trim: '#ffd04a' }, '#2f7a4a', 1.06, 'w_spear', { rx: .5 }), nagasinger: naga({ skin: '#8ab8b0', fem: 1, long: 1, hair: '#1f4a5a', wear: 4, cloak: '#2a6a6a', tint: '#8affd0', gem: '#8affd0' }, '#2a8a88', 1.02, 'w_tuner', { rx: .4 }), venompriest: naga({ skin: '#a8a850', hood: '#3a4a1a', robe: '#3a4a1a', trim: '#c8ff5a', cloak: '#3a4a1a', tint: '#c8ff5a', eye: '#c8ff5a' }, '#6a7a24', 1.08, 'w_skull', { rx: .35 }),
  gorgon: naga({ skin: '#8a9a94', bald: 1, fem: 1, eye: '#ffffff', plate: '#6a7a74', trim: '#c8d4cc', cloak: '#5a6a64', tint: '#e8f8f0' }, '#6a7a74', 1.08, 'w_rust', { hair: '#5a7a68' }), husk: () => { const r = humanoid({ skin: '#e8dcc0', hair: '#d0c4a0', eye: '#8affd0', glowEyes: 1, bare: 1, bald: 1, nocape: 1, cloak: '#d8ccac', tint: '#c8bc98', pants: '#d0c4a0', glove: '#e8dcc0' }, { size: 1.04 }); r.mat.transparent = true; r.mat.opacity = .72; r.style = 'slash'; return r },
  cobraking: naga({ skin: '#8a7a30', bald: 1, crown: '#ffc83a', plate: '#5a4a14', trim: '#ffd04a', cloak: '#3a3010', tint: '#ffd04a', eye: '#ff3a2a' }, '#a8842a', 1.55, 'greatsword', { hood: { c: '#6a5a1c', l: '#e8c860', s: '#ff5a2a' }, tail: { s: '#2a1c08', l: '#ffe9a0' } }), blindgorgon: naga({ skin: '#c8d4cc', bald: 1, fem: 1, eye: '#e8f0ea', mk: 0, plate: '#a8b4ac', trim: '#ffffff', robe: '#7a8a84', cloak: '#7a8a84', tint: '#ffffff', wear: 3 }, '#98a8a0', 1.42, 'w_quartz', { rx: .5, hair: '#a8c8b8' }),
  twins: () => snake({ c: '#c85a24', l: '#ffd8a0', s: '#5a1c0c', eye: '#ffe04a', horn: '#ffe0b0', two: { c: '#2a7ab8', l: '#c8f0ff', s: '#0c2a5a', eye: '#8affff' } }, 1.75, { w: 4, n: 17, two: 1 }), piper: () => { const r = humanoid({ skin: '#e8e0f0', hair: '#b8a8d8', long: 1, eye: '#d0a8ff', glowEyes: 1, cloak: '#3a2a5a', cape: '#4a3470', tint: '#d0a8ff', robe: '#3a2a5a', trim: '#d0a8ff' }, { size: 1.3 }); r.armed = true; r.hold(prop('w_twig'), 'aR', 1.2); r.style = 'cast'; return r },
  mirewurm: () => snake({ c: '#1f6a68', l: '#b8e8c8', s: '#3fd8c8', eye: '#ffe04a', lit: 1, horn: '#8affe8' }, 1.95, { w: 5, n: 13 }), ssaera: () => anaconda('mother', 1.55), oldskin: () => anaconda('old', 1.5),
  smallsnake: () => snake({ c: '#5a9a4a', l: '#e8f0b0', s: '#ffd04a', eye: '#ffffff' }, .5, { w: 2, n: 12 }),
})
