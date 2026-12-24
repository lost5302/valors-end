// Живопись природы: кроны подушками, ели ярусами, гранёные скалы, папоротники, пучки травы, вода и земля мазками.
// Каждая форма единичного размера, участок растягивает и красит её. Форма и мазки — со скриншота автора, тона — наши, приглушённые.
import * as THREE from 'three'
import { DETAIL, markWater, CAUSTIC, HDON } from './detail.js'
const rnd = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
// гладкий шум с периодом 256: по нему ложатся пятна травы, мох, глубина
export const noise = seed => { const r = rnd(seed), t = Float32Array.from({ length: 65536 }, r), s = k => k * k * (3 - 2 * k); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), q = (p, o) => t[((o & 255) << 8) | (p & 255)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b } }
const pic = (w, h, f, wrap) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((q, x, y, a = 1, b = 1) => { g.fillStyle = q; g.fillRect(x | 0, y | 0, a, b) }, g); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }
const gray = v => { const k = Math.max(0, Math.min(255, Math.round(v * 255))); return `rgb(${k},${k},${k})` }
class Geo { constructor() { this.p = []; this.n = []; this.t = []; this.c = [] }
  tri(v, uv, col, nor) { // обход вершин всегда наружу: иначе грань считается изнанкой и чернеет
    { const e = (i, k) => v[i][k] - v[0][k], f = [e(1, 1) * e(2, 2) - e(1, 2) * e(2, 1), e(1, 2) * e(2, 0) - e(1, 0) * e(2, 2), e(1, 0) * e(2, 1) - e(1, 1) * e(2, 0)], o = nor ? nor[0] : [0, 1, 2].map(k => (v[0][k] + v[1][k] + v[2][k]) / 3); if (f[0] * o[0] + f[1] * o[1] + f[2] * o[2] < 0) { const w = q => q && [q[0], q[2], q[1]]; v = w(v); uv = w(uv); col = w(col); nor = w(nor) } }
    let n = nor; if (!n) { const a = new THREE.Vector3(...v[1]).sub(new THREE.Vector3(...v[0])), b = new THREE.Vector3(...v[2]).sub(new THREE.Vector3(...v[0])); const q = a.cross(b).normalize(); n = [q, q, q].map(o => [o.x, o.y, o.z]) } for (let i = 0; i < 3; i++) { this.p.push(...v[i]); this.n.push(...n[i]); this.t.push(...uv[i]); this.c.push(...col[i]) } }
  quad(v, uv, col, nor) { const g = a => a && [a[0], a[1], a[2]], h = a => a && [a[0], a[2], a[3]]; this.tri(g(v), g(uv), g(col), g(nor)); this.tri(h(v), h(uv), h(col), h(nor)) }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.userData.keep = true; return g } }
const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }, mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
const LIT = [1.3, 1.22, .98], MID = [.8, .86, .88], LOW = [.34, .44, .56] // верх тёплый и светлый, низ холодный

// подушка листвы: приплюснутый купол с рваным краем, под ним бахрома
function pad(seed) { const r = rnd(seed), G = new Geo(), N = 10, R = [[0, .42], [.2, .4], [.38, .27], [.5, .02], [.42, -.2], [.16, -.3]], J = Array.from({ length: R.length * N }, () => [.86 + r() * .26, (r() - .5) * .09])
  const V = (k, i) => { const a = (i % N) / N * 6.283 + (k % 2) * .31, q = J[k * N + i % N], R0 = R[k][0] * (k ? q[0] : 1); return [Math.cos(a) * R0, R[k][1] + (k ? q[1] : 0), Math.sin(a) * R0] }, C = y => y > 0 ? mixc(MID, LIT, Math.min(1, y / .36)) : mixc(MID, LOW, Math.min(1, -y / .2)), uv = p => [p[0] * 1.15 + .5, p[2] * 1.15 + .5 + p[1] * .7], nn = p => unit(p[0] * 1.1, p[1] * 1.7 + .24, p[2] * 1.1)
  for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < N; i++) { const v = [V(k, i), V(k, i + 1), V(k + 1, i + 1), V(k + 1, i)]; G.quad(v, v.map(uv), v.map(p => C(p[1])), v.map(nn)) }
  return G.done() }
// бахрома по краю подушки: листья торчат наружу и ломают ровный контур
function fringe(seed) { const r = rnd(seed), G = new Geo(), N = 13; for (let i = 0; i < N; i++) { const a = i / N * 6.283 + r() * .2, c = Math.cos(a), s = Math.sin(a), w = .17 + r() * .06, R0 = .43, R1 = .57 + r() * .06, y0 = .07, y1 = -.16 - r() * .1, v = [[c * R0 + s * w, y0, s * R0 - c * w], [c * R0 - s * w, y0, s * R0 + c * w], [c * R1 - s * w, y1, s * R1 + c * w], [c * R1 + s * w, y1, s * R1 - c * w]], u = (r() * 2 | 0) * .5, n = unit(c * .6, .8, s * .6); G.quad(v, [[u, 1], [u + .5, 1], [u + .5, 0], [u, 0]], [MID, MID, [.74, .8, .82], [.74, .8, .82]], [n, n, n, n]) } return G.done() }
// ярус ели: шатёр из лап-чешуй, у каждой светлый нижний край
function skirt(seed) { const r = rnd(seed), G = new Geo(), N = 9; for (let l = 0; l < 2; l++) for (let i = 0; i < N; i++) { const a = (i + l * .5) / N * 6.283 + r() * .12, w = .44, c = Math.cos(a), s = Math.sin(a), R0 = l ? .05 : .14, R1 = (l ? .36 : .5) * (.92 + r() * .16), y0 = l ? .55 : .34, y1 = (l ? -.08 : -.42) - r() * .1, A = [a - w * .5, a + w * .5], v = [[Math.cos(A[1]) * R0, y0, Math.sin(A[1]) * R0], [Math.cos(A[0]) * R0, y0, Math.sin(A[0]) * R0], [Math.cos(A[0] - .07) * R1, y1, Math.sin(A[0] - .07) * R1], [Math.cos(A[1] + .07) * R1, y1, Math.sin(A[1] + .07) * R1]], n = unit(c * .75, .66, s * .75), u = (r() * 3 | 0) / 3; const d = l ? 1 : .86; G.quad(v, [[u, 1], [u + 1 / 3, 1], [u + 1 / 3, 0], [u, 0]], [[.34 * d, .44 * d, .56 * d], [.34 * d, .44 * d, .56 * d], [1.2 * d, 1.17 * d, 1.04 * d], [1.2 * d, 1.17 * d, 1.04 * d]], [n, n, n, n]) } return G.done() }
function trunk() { const G = new Geo(), N = 7, R = [[-.5, .74], [-.42, .52], [-.28, .42], [.1, .36], [.5, .3]]; for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < N; i++) { const P = (q, j) => { const a = j / N * 6.283, fl = q < 2 ? 1 + ((j % N) % 2 ? .28 : -.12) * (q ? .5 : 1) : 1; return [Math.cos(a) * R[q][1] * fl, R[q][0], Math.sin(a) * R[q][1] * fl] }, v = [P(k + 1, i), P(k + 1, i + 1), P(k, i + 1), P(k, i)], m = (i + .5) / N * 6.283, n = unit(Math.cos(m), .15, Math.sin(m)), C = y => { const t = 1.28 - (y + .5) * .2; return [t * 1.06, t, t * .94] }; G.quad(v, v.map((p, j) => [(i + (j === 1 || j === 2 ? 1 : 0)) / 3.5, p[1] * 1.4]), v.map(p => C(p[1])), [n, n, n, n]) } return G.done() }
// камень: гранёная глыба, верхние грани светлые; col — столбчатая плита для берега
function rock(seed, col) { const r = rnd(seed), G = new Geo(), N = col ? 6 : 7, R = col ? [[.5, .34], [.44, .47], [-.1, .5], [-.5, .53]] : [[.5, .2], [.34, .4], [0, .5], [-.5, .46]], J = Array.from({ length: 40 }, () => [.8 + r() * .36, (r() - .5) * (col ? .08 : .14)]), P = (k, i) => { const a = (i % N) / N * 6.283 + (k && !col ? k * .2 : 0), q = J[(col ? 0 : k) * N + i % N], s = R[k][1] * q[0]; return [Math.cos(a) * s, R[k][0] + (k < 3 ? J[20 + i % N][1] : 0), Math.sin(a) * s] }
  const top = [0, 0, 0]; for (let i = 0; i < N; i++) { const p = P(0, i); for (let k = 0; k < 3; k++) top[k] += p[k] / N } top[1] += .02; const tc = [1.5, 1.42, 1.24], uv = p => [p[0] + p[2] * .6 + .5, p[1] + .5]
  for (let i = 0; i < N; i++) { const a = P(0, i), b = P(0, i + 1); G.tri([top, b, a], [top, b, a].map(p => [p[0] + .5, p[2] + .5]), [tc, tc, tc]) }
  for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < N; i++) { const v = [P(k, i), P(k, i + 1), P(k + 1, i + 1), P(k + 1, i)], s = .74 + J[30 + i % N][0] * .2, hi = k ? mixc([1.04, 1, 1], [.66, .65, .76], k / 2) : [1.3, 1.24, 1.12], lo = mixc([1.04, 1, 1], [.56, .55, .68], (k + 1) / 3); G.quad(v, v.map(uv), [hi, hi, lo, lo].map(c => c.map(q => q * s))) } return G.done() }
// папоротник: дуги вай от центра
function fern(seed) { const r = rnd(seed), G = new Geo(), N = 8; for (let i = 0; i < N; i++) { const a = i / N * 6.283 + r() * .4, c = Math.cos(a), s = Math.sin(a), L = .42 + r() * .14, w = .15, S = [[.02, 0], [.45, .5 + r() * .12], [.8, .42], [1, .12]], P = (k, d) => [c * S[k][0] * L - s * w * d * (k === 3 ? .5 : 1), S[k][1], s * S[k][0] * L + c * w * d * (k === 3 ? .5 : 1)]; for (let k = 0; k < 3; k++) { const n = unit(c * .4, .9, s * .4), t0 = .56 + k * .22, t1 = .56 + (k + 1) * .22; G.quad([P(k, 1), P(k, -1), P(k + 1, -1), P(k + 1, 1)], [[0, k / 3], [1, k / 3], [1, (k + 1) / 3], [0, (k + 1) / 3]], [t0, t0, t1, t1].map(t => [t, t * 1.02, t * .92]), [n, n, n, n]) } } return G.done() }
// пучок травы: три карточки звездой
function tuft() { const G = new Geo(); for (let i = 0; i < 3; i++) { const a = i / 3 * 3.1416 + .3, c = Math.cos(a) * .5, s = Math.sin(a) * .5, u = i / 4, n = [0, 1, 0], d = [.5, .56, .6], t = [1.16, 1.12, .96]; G.quad([[-c, 1, -s], [c, 1, s], [c * .72, 0, s * .72], [-c * .72, 0, -s * .72]], [[u, 1], [u + .25, 1], [u + .25, 0], [u, 0]], [t, t, d, d], [n, n, n, n]) } return G.done() }

let kit
export function foliage() {
  if (kit) return kit
  const dabs = pic(48, 48, (px, g) => { const q = rnd(11); px(gray(.8), 0, 0, 48, 48); for (let i = 0; i < 210; i++) { const x = q() * 48, y = q() * 48, v = .62 + q() * .4, w = 2 + q() * 4; for (const [a, b] of [[0, 0], [48, 0], [0, 48], [-48, 0], [0, -48]]) { px(gray(v), x + a, y + b, w, 1 + (q() * 2 | 0)); px(gray(v * 1.06), x + a + 1, y + b - 1, w - 2, 1) } } for (let i = 0; i < 60; i++) px(gray(.5 + q() * .1), q() * 48, q() * 48, 2, 1) }, 1)
  const edge = pic(32, 16, px => { const q = rnd(4); for (let k = 0; k < 2; k++) for (let x = 0; x < 16; x++) { const h = 8 + Math.sin((x + .5) / 16 * 3.14) * 6 - (q() * 4 | 0) + ((x >> 1) % 3 ? 0 : -3); for (let y = 0; y < h; y++) px(gray(y > h - 3 ? 1 : .68 + q() * .22), k * 16 + x, y) } })
  const scale = pic(48, 24, px => { const q = rnd(9); for (let k = 0; k < 3; k++) for (let x = 0; x < 16; x++) { const m = Math.abs(x - 7.5) / 8, h = 23 - m * m * 7 - (q() * 2 | 0) - ((x % 5) === 4 ? 2 : 0); for (let y = 0; y < h; y++) { const e = h - y; px(gray(e < 3 ? 1 : x < 2 ? .5 : .68 + q() * .1 + (((y >> 1) + (x >> 2)) % 4 === 0 ? .12 : 0)), k * 16 + x, y) } } })
  const bark = pic(24, 32, px => { const q = rnd(8); for (let x = 0; x < 24; x++) { let v = .74 + q() * .26; for (let y = 0; y < 32; y++) { if (q() < .16) v = .7 + q() * .3; px(gray(x % 6 === 0 && q() < .7 ? .54 : v), x, y) } } for (let i = 0; i < 12; i++) { const x = q() * 22, y = q() * 28; px(gray(1), x, y, 1, 3 + q() * 4) } }, 1)
  const stone = pic(48, 48, px => { const q = rnd(6); px(gray(.82), 0, 0, 48, 48); for (let i = 0; i < 130; i++) { const v = .66 + q() * .34; px(gray(v), q() * 48, q() * 48, 2 + q() * 7, 1 + q() * 4) } for (let i = 0; i < 4; i++) { let x = q() * 48, y = q() * 20; for (let k = 0; k < 13; k++) { px(gray(.62), x, y); y++; x += (q() * 3 | 0) - 1 } } for (let i = 0; i < 26; i++) px(gray(1), q() * 48, q() * 48, 2 + q() * 3, 1) }, 1)
  const frond = pic(16, 24, px => { const q = rnd(2); for (let y = 0; y < 24; y++) { const w = y < 3 ? 2 + y : 7.4 - Math.abs(y - 13) * .12; px(gray(.5), 7, y, 2); if (y % 3 !== 2) for (let x = 0; x < w; x++) { const v = .74 + q() * .2 + x * .02; px(gray(v), 8 + x, y + (x >> 2)); px(gray(v * .86), 7 - x, y + (x >> 2)) } } })
  const blades = pic(64, 24, px => { const q = rnd(5); for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const x0 = 2 + q() * 12, h = 10 + q() * 13, lean = (q() - .5) * 7, v = .62 + q() * .34; for (let y = 0; y < h; y++) { const x = Math.max(0, Math.min(14, x0 + lean * (y / h) ** 2)); px(gray(v * (.82 + y / h * .22)), k * 16 + x, 23 - y, y < h * .5 ? 2 : 1) } } })
  // листья-карточки светим одинаково с обеих сторон
  const M = (map, o) => { const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, ...o }); if (o?.side === THREE.DoubleSide) { m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);') }; m.customProgramCacheKey = () => 'leafcard' } return m }, A = { alphaTest: .5, side: THREE.DoubleSide }
  const block = pic(32, 32, px => { const q = rnd(21); px(gray(.8), 0, 0, 32, 32); for (let i = 0; i < 90; i++) px(gray(.66 + q() * .3), q() * 32, q() * 32, 3 + q() * 8, 1 + (q() * 2 | 0)); for (let i = 0; i < 7; i++) px(gray(.64), q() * 28, q() * 30, 3 + q() * 5, 1); px(gray(1), 0, 0, 32, 2); px(gray(.92), 0, 0, 2, 32); px(gray(.56), 0, 30, 32, 2); px(gray(.62), 30, 0, 2, 32); for (const [x, y] of [[0, 0], [29, 1], [1, 28], [28, 29]]) px(gray(.6 + q() * .2), x, y, 3, 2) })
  const solid = pic(16, 16, px => { const q = rnd(3); px(gray(.95), 0, 0, 16, 16); for (let i = 0; i < 26; i++) px(gray(.84 + q() * .16), q() * 16, q() * 16, 2 + q() * 4, 1); px(gray(1), 0, 0, 16, 1); px(gray(.74), 0, 15, 16, 1); px(gray(.82), 15, 0, 1, 16) })
  const pm = M(dabs), rm = M(stone), gm = M(blades, A), sway = (m, k) => (m.userData.sway = k, m); sway(pm, .035); sway(gm, .09)
  // при HD-фактурах кроны, кора и камни сглажены: без пиксельной лесенки, рельеф и мелочь даёт шейдер
  if (HDON()) for (const t of [dabs, edge, scale, bark, stone, frond, blades, block, solid]) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true }
  return (kit = { tex: { block, solid, stone, dabs }, geo: { pad: pad(3), pad2: pad(17), fringe: fringe(5), skirt: skirt(2), skirt2: skirt(12), trunk: trunk(), rock: rock(4), rock2: rock(15), slab: rock(7, 1), slab2: rock(23, 1), fern: fern(6), tuft: tuft() },
    mat: { pad: pm, pad2: pm, fringe: sway(M(edge, A), .04), skirt: sway(M(scale, A), .025), skirt2: sway(M(scale, A), .025), trunk: M(bark), rock: rm, rock2: rm, slab: rm, slab2: rm, fern: sway(M(frond, A), .07), tuft: gm }, noShadow: new Set(['tuft', 'glow', 'grass', 'fringe']) })
}

// ─── Земля ───  считает каждый пиксель: pick(X, Z, v) даёт цвет [r,g,b] и множитель; v — тон мазка 0…3
// пятна крупные и мелкие, между тонами рваный край, как кистью
export function land(w, h, PX, HX, HZ, at, seed = 5) {
  const n = noise(seed), n2 = noise(seed + 9), img = new ImageData(w, h), D = img.data
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / PX - HX, Z = y / PX - HZ, br = n2(x * .31 + y * .12, y * .46), a = n(X * .34, Z * .34) * .5 + n(X * 1.1 + 40, Z * 1.3) * .3 + br * .3, v = Math.max(0, Math.min(3, (a - .22) * 5.4 | 0)), big = n2(X * .075 + 7, Z * .075 + 3), q = at(X, Z, v, big, br, n(X * .9 + 90, Z * .9)), i = (y * w + x) * 4, k = q[1] * (.93 + br * .15); D[i] = Math.min(255, q[0][0] * k); D[i + 1] = Math.min(255, q[0][1] * k); D[i + 2] = Math.min(255, q[0][2] * k); D[i + 3] = 255 }
  return img
}
// короткие мазки поверх: стебли, листья, камешки
// при HD-фактурах мазки не рисуем, но случайные числа тратим так же: мир у всех игроков расставлен одинаково
export function dashes(g0, n, r, W, H, cols) { const g = HDON() ? { fillRect() { } } : g0; for (let i = 0; i < n; i++) { const x = r() * W | 0, y = r() * H | 0, c = cols(x, y); if (!c) continue; g.fillStyle = c; const d = r(); if (d < .4) { g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y - 1, 1, 1) } else if (d < .75) { g.fillRect(x, y, 1, 3); g.fillRect(x + 1, y - 1, 1, 2) } else g.fillRect(x, y, 3, 1) } }

// ─── Вода ───  сетка по берегу; глубина в вершинах, рисунок и пена считаются в шейдере по пикселям 11 см
export function waterMesh(f, box, o) {
  const [x0, x1, z0, z1] = box, S = .5, pos = [], dep = [], idx = [], id = new Map(), V = (i, j) => { const k = i * 4096 + j; let n = id.get(k); if (n === undefined) { n = pos.length / 3; const x = x0 + i * S, z = z0 + j * S; pos.push(x, .045, z); dep.push(f(x, z)); id.set(k, n) } return n }
  for (let i = 0; x0 + (i + 1) * S <= x1; i++) for (let j = 0; z0 + (j + 1) * S <= z1; j++) { const x = x0 + (i + .5) * S, z = z0 + (j + .5) * S; if (f(x, z) > .5 || o.skip?.(x, z)) continue; const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1); idx.push(a, c, b, a, d, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aDep', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(idx)
  const m = new THREE.MeshLambertMaterial({ transparent: true, emissive: o.glow || '#0a1a20' }), u = { uT: { value: 0 }, uA: { value: new THREE.Color(o.deep) }, uB: { value: new THREE.Color(o.mid) }, uC: { value: new THREE.Color(o.light) }, uF: { value: new THREE.Color(o.foam) }, uS: { value: o.speed ?? .6 }, uW: { value: o.foamy ?? 1 }, uO: { value: 1 } }
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.uniforms.uLit = DETAIL.uLit; s.uniforms.uHD = DETAIL.uHD; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDep;varying float vDep;varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDep=aDep;vP=position.xz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vDep;varying vec2 vP;uniform float uT,uS,uW,uO,uLit,uHD;uniform vec3 uA,uB,uC,uF;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
${CAUSTIC}`).replace('#include <map_fragment>', `
 vec2 q=mix((floor(vP*9.)+.5)/9.,vP,uHD);float T=mix(floor(uT*8.)/8.,uT,uHD)*uS,wob=(vn(q*1.7)-.5)*.34,d=vDep+wob*.6;if(d>.02)discard;
 vec2 fl=vec2(q.x-T*1.5,q.y+sin(q.x*.35)*.5);float a=vn(fl*vec2(.5,.95)),b=vn(fl*vec2(1.6,3.1)+7.),c2=vn(vec2(q.x*.8-T*2.2,q.y*2.6)+21.);
 vec3 col=mix(uB,uA,smoothstep(-.2,-1.7,d+(b-.5)*.8));col*=.84+.3*floor(a*4.)/3.;
 float lt=smoothstep(.6,.64,a*.62+b*.4);col=mix(col,uC,lt*.5);col=mix(col,uC*1.25,step(.83,c2)*step(.5,b)*.55);
 if(uLit>.01){float cs=cauF(q*1.6,uT*.5)*(1.-smoothstep(-.15,-1.3,d))*smoothstep(.0,-.12,d);col*=1.+cs*.55*uLit;}
 float fo=step(-.14-.2*uW*vn(vec2(q.x*2.1-T*1.2,q.y*2.1+T*.5)),d)*step(.3,vn(q*3.3-vec2(T*.9,0.)));col=mix(col,uF,fo*.8*uW);
 float rg=step(abs(d+.5+.1*sin(uT*.9+q.x*.7)),.045)*step(.55,vn(q*1.9+T*.3));col=mix(col,uF,rg*.5*uW);
 diffuseColor.rgb=col;diffuseColor.a=mix(.8,.94,smoothstep(-.1,-1.4,d))+fo*.15;diffuseColor.a*=uO;
 vec3 wNw=normalize(vec3((a-.5)*.55+(c2-.5)*.35,1.,(b-.5)*.55+sin(q.x*1.3+T*3.)*.06));`).replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
 if (uLit > .01) { vec3 wN=normalize((viewMatrix*vec4(wNw,0.)).xyz),wV=normalize(vViewPosition),wL=directionalLights[0].direction,wH=normalize(wL+wV);
  float sp=pow(max(dot(wN,wH),0.),220.),tw=.6+.4*h2(q*3.1+floor(uT*7.)),gl=smoothstep(.25,.55,sp*tw)*(1.-fo);
  float fr=pow(1.-max(dot(wN,wV),0.),3.);vec3 sky=vec3(.6,.7,.85);
  #if NUM_HEMI_LIGHTS > 0
  sky=hemisphereLights[0].skyColor;
  #endif
  outgoingLight+=(directionalLights[0].color*(gl*1.6+sp*.35)+sky*fr*.06)*uLit;diffuseColor.a=min(1.,diffuseColor.a+gl*.3); }
#endif
#include <opaque_fragment>`) }
  m.customProgramCacheKey = () => 'water'; markWater(m); const w = new THREE.Mesh(g, m); w.receiveShadow = true; w.userData.tick = t => { u.uT.value = t % 900 }; w.userData.clear = u.uO; return w
}
// берег: гранёные плиты вдоль кромки; ok отсекает мосты и причалы
export function shore(f, box, r, ok, put, step = .6) { const [x0, x1, z0, z1] = box, used = []; for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { const X = x + (r() - .5) * step * .8, Z = z + (r() - .5) * step * .8, w = f(X, Z); if (w < -.28 || w > .2 || !ok(X, Z)) continue; if (used.some(u => Math.abs(u[0] - X) < .62 && Math.abs(u[1] - Z) < .5)) continue; used.push([X, Z]); if (used.length > 60) used.splice(0, 20); const gx = f(X + .4, Z) - f(X - .4, Z), gz = f(X, Z + .4) - f(X, Z - .4); put(X, Z, Math.atan2(gx, gz)) } }
