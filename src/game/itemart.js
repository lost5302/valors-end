// Большие рисунки предметов 32×32: шкуры, клыки, слизь, камни, ткани, плащи, зелья, амулеты.
// Каждый рисунок собран из объёмных фигур: свет сверху-слева, пять тонов, мягкий переход точками, тёмная обводка.
// У каждого предмета свой силуэт и свои детали, а не перекраска общего значка.
const N = 32
const hexRgb = c => { const n = parseInt(c.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255] }
const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const tone = (c, k, warm = 0) => { const [r, g, b] = hexRgb(c); return k >= 1 ? rgbHex(r + (255 - r) * (k - 1) + warm * 8, g + (255 - g) * (k - 1) + warm * 4, b + (255 - b) * (k - 1) * .8) : rgbHex(r * k, g * k * .97, b * k * 1.04 + (1 - k) * 18) }
const ramp = c => [tone(c, .42), tone(c, .64), tone(c, .86), tone(c, 1.16, 1), tone(c, 1.42, 1)]
const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const BAYER = [0, .5, .75, .25]

// ─── фигуры ───  каждая даёт высоту в точке; где выше — та и видна
const ell = (cx, cy, rx, ry, h = 1, m = 0, z = 0) => (x, y) => { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; return d < 1 ? [z + h * Math.sqrt(1 - d), m] : null }
const cap = (x1, y1, x2, y2, r, h = 1, m = 0, z = 0) => (x, y) => { const vx = x2 - x1, vy = y2 - y1, L = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / L)), d = Math.hypot(x - x1 - vx * t, y - y1 - vy * t) / r; return d < 1 ? [z + h * Math.sqrt(1 - d * d), m] : null }
const box = (x, y, w, h, bev = 2, ht = 1, m = 0, z = 0) => (px, py) => { if (px < x || py < y || px >= x + w || py >= y + h) return null; const e = Math.min(px - x, py - y, x + w - 1 - px, y + h - 1 - py); return [z + ht * Math.min(1, (e + .5) / bev), m] }
const poly = (P, ht = 1, m = 0, z = 0, bev = 2.2) => (x, y) => { let inside = false, dm = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; const vx = xj - xi, vy = yj - yi, L = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - xi) * vx + (y - yi) * vy) / L)); dm = Math.min(dm, Math.hypot(x - xi - vx * t, y - yi - vy * t)) } return inside ? [z + ht * Math.min(1, dm / bev), m] : null }
// грани: плоские куски с наклоном, как у огранённого камня
const facet = (P, nx, ny, m = 0, z = 1) => { const f = poly(P, 0, m, 0, 1); return (x, y) => f(x, y) ? [z + nx * (x - 16) * .06 + ny * (y - 16) * .06, m] : null }

function paint(spec) {
  const H = new Float32Array(N * N).fill(-1), M = new Int8Array(N * N), cv = document.createElement('canvas'); cv.width = cv.height = N
  const g = cv.getContext('2d'), R = spec.cols.map(c => Array.isArray(c) ? c : ramp(c))
  for (const f of spec.shape) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = f(x + .5, y + .5); if (q && q[0] > H[y * N + x]) { H[y * N + x] = q[0]; M[y * N + x] = q[1] } }
  const at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : H[y * N + x]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = at(x, y); if (h < 0) continue
    const hl = at(x - 1, y), hr = at(x + 1, y), hu = at(x, y - 1), hd = at(x, y + 1), dx = (hl < 0 ? h - .4 : hl) - (hr < 0 ? h - .4 : hr), dy = (hu < 0 ? h - .4 : hu) - (hd < 0 ? h - .4 : hd)
    const nz = 1, l = Math.hypot(dx * 2.2, dy * 2.2, nz), s = (dx * 2.2 * .55 + dy * 2.2 * .62 + nz * .56) / l, rim = (hr < 0 || hd < 0) ? -.12 : 0
    let v = (s + rim + (spec.flat || 0)) * 4.6 - .3; v += (BAYER[(x & 1) + (y & 1) * 2] - .375) * .55; const k = Math.max(0, Math.min(4, Math.floor(v)))
    g.fillStyle = R[M[y * N + x]][k]; g.fillRect(x, y, 1, 1)
  }
  const P = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h) }, on = (x, y) => at(x | 0, y | 0) >= 0
  spec.deco?.(P, on, rng(spec.seed || 7), R)
  // обводка: снаружи тёмная, у нижнего-правого края шире — предмет «стоит»
  const d = g.getImageData(0, 0, N, N).data, op = (x, y) => x >= 0 && y >= 0 && x < N && y < N && d[(y * N + x) * 4 + 3] > 0
  g.fillStyle = spec.ink || '#140c16'; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!op(x, y) && (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1))) g.fillRect(x, y, 1, 1)
  if (spec.glow) { const c2 = document.createElement('canvas'); c2.width = c2.height = N; const q = c2.getContext('2d'); q.drawImage(cv, 0, 0); g.globalCompositeOperation = 'destination-over'; g.globalAlpha = .45; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { g.filter = 'none'; g.fillStyle = spec.glow; } const d2 = q.getImageData(0, 0, N, N).data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (d2[(y * N + x) * 4 + 3]) continue; let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < N && Y < N && d2[(Y * N + X) * 4 + 3]) n++ } if (n) { g.globalAlpha = Math.min(.5, n * .06); g.fillStyle = spec.glow; g.fillRect(x, y, 1, 1) } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
  return cv
}

// ─── заготовки по видам ───
// шкура: тело, четыре лапы, голова, мех штрихами
const hide = (c, o = {}) => ({ cols: [c, o.inner || tone(c, .78)], seed: o.seed, glow: o.glow,
  shape: [ell(16, 17, 10, 8, .8), ell(16, 17, 6.5, 5, .3, 1, .55), ell(7.5, 11, 4, 3, .55), ell(24.5, 11, 4, 3, .55), ell(7.5, 23, 4, 3, .55), ell(24.5, 23, 4, 3, .55), ell(16, 7.5, 4.4, 3.4, .7), cap(16, 25, 18, 30, 1.6, .5)],
  deco: (P, on, r, R) => { for (let i = 0; i < 46; i++) { const x = 5 + r() * 22, y = 6 + r() * 20; if (on(x, y) && on(x, y + 2)) P(r() < .5 ? R[0][3] : R[0][1], x, y, 1, 2) } P(R[0][0], 14, 7); P(R[0][0], 17, 7); o.deco?.(P, on, r, R) } })
// клык или зуб: изогнутый конус
const fang = (c, o = {}) => ({ cols: [c, o.root || '#8a6a48'], seed: o.seed,
  shape: [...Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = (o.bend ?? .9) * t; return ell(10 + t * 13 + Math.sin(a) * 2, 25 - t * 19 + (1 - Math.cos(a)) * 3, 4.6 - t * 3.6, 4.6 - t * 3.6, .9) }), ...(o.cord ? [cap(4, 26, 28, 28, 1.1, .3, 1, -.2)] : [])],
  deco: (P, on, r, R) => { for (let i = 0; i < 5; i++) P(R[0][4], 11 + i * 2, 22 - i * 3); P(R[0][1], 10, 27, 3, 1); o.deco?.(P, on, r, R) } })
// слизь: капля-купол с потёками и пузырями
const gel = (c, o = {}) => ({ cols: [c, o.core || tone(c, 1.2)], seed: o.seed, glow: o.glow,
  shape: [ell(16, 19, 11, 8, 1), ell(16, 13, 7, 6, .9, 0, .3), cap(8, 22, 7, 28, 1.8, .4), cap(22, 23, 23, 29, 1.5, .4), cap(14, 26, 14, 30, 1.3, .4), ...(o.core ? [ell(16, 17, 3.5, 3, .5, 1, .9)] : [])],
  deco: (P, on, r, R) => { P(R[0][4], 11, 12, 3, 1); P(R[0][4], 10, 13, 1, 2); for (let i = 0; i < 6; i++) { const x = 9 + r() * 14, y = 13 + r() * 9; P(R[0][4], x, y); P(R[0][1], x + 1, y + 1) } o.deco?.(P, on, r, R) } })
// огранённый камень: шестиугольник гранями
const gem = (c, o = {}) => { const s = o.s || 1; return { cols: [c], seed: o.seed, glow: o.glow, flat: .1,
  shape: [facet([[16, 3 * s + 16 * (1 - s)], [26, 10], [26, 22], [16, 29], [6, 22], [6, 10]].map(([x, y]) => [16 + (x - 16) * s, 16 + (y - 16) * s]), 0, 0, 0, .5), facet([[16, 9], [21, 13], [21, 19], [16, 23], [11, 19], [11, 13]].map(([x, y]) => [16 + (x - 16) * s, 16 + (y - 16) * s]), -.3, -.3, 0, 1.2), facet([[16, 3], [26, 10], [21, 13], [16, 9]].map(([x, y]) => [16 + (x - 16) * s, 16 + (y - 16) * s]), .8, 1.6, 0, .7), facet([[6, 10], [16, 3], [16, 9], [11, 13]].map(([x, y]) => [16 + (x - 16) * s, 16 + (y - 16) * s]), 1.8, 1.4, 0, .9), facet([[26, 22], [16, 29], [16, 23], [21, 19]].map(([x, y]) => [16 + (x - 16) * s, 16 + (y - 16) * s]), -1.6, -1.8, 0, .35)],
  deco: (P, on, r, R) => { P(R[0][4], 13, 11, 2, 1); P('#ffffff', 13, 11); P(R[0][4], 12, 12, 1, 2); o.deco?.(P, on, r, R) } } }
// ткань: сложенный лоскут с бахромой
const cloth = (c, o = {}) => ({ cols: [c, o.trim || tone(c, .62)], seed: o.seed,
  shape: [poly([[5, 9], [26, 6], [28, 24], [7, 27]], .55), poly([[5, 9], [26, 6], [24, 12], [7, 15]], .5, 0, .35), ...Array.from({ length: 7 }, (_, i) => cap(8 + i * 3, 26 - i * .4, 8 + i * 3, 29 - i * .3, .9, .3, 1))],
  deco: (P, on, r, R) => { for (let i = 0; i < 4; i++) P(R[0][1], 8 + i * 5, 17 + (i & 1), 3, 1); P(R[0][4], 8, 10, 12, 1); o.deco?.(P, on, r, R) } })
// слиток: брусок с фаской
const ingot = (c, o = {}) => ({ cols: [c], seed: o.seed, glow: o.glow,
  shape: [poly([[4, 22], [9, 12], [27, 12], [28, 22], [24, 26], [6, 26]], 1, 0, 0, 3)],
  deco: (P, on, r, R) => { P(R[0][4], 10, 13, 15, 1); P(R[0][4], 9, 14, 1, 2); o.deco?.(P, on, r, R) } })
// монета или печать: диск с ободом и знаком
const coin = (c, o = {}) => ({ cols: [c, tone(c, .74)], seed: o.seed,
  shape: [ell(16, 16, 12, 12, .6), ell(16, 16, 8.5, 8.5, .35, 1, .45)],
  deco: (P, on, r, R) => { (o.sign || ((P, R) => { P(R[0][4], 13, 11, 6, 2); P(R[0][4], 15, 13, 2, 7); P(R[1][0], 13, 20, 6, 1) }))(P, R, r); P(R[0][4], 9, 7, 4, 1); o.deco?.(P, on, r, R) } })
const bone = (c, o = {}) => ({ cols: [c], seed: o.seed, glow: o.glow,
  shape: [cap(9, 23, 23, 9, 2.6, .8), ell(7, 22, 3.2, 3.2, 1), ell(10, 26, 3.2, 3.2, 1), ell(22, 6, 3.2, 3.2, 1), ell(26, 10, 3.2, 3.2, 1)],
  deco: (P, on, r, R) => { for (let i = 0; i < 6; i++) P(R[0][4], 11 + i * 2, 19 - i * 2); o.deco?.(P, on, r, R) } })
const claw = (c, o = {}) => ({ cols: [c, o.base || '#5a3a2a'], seed: o.seed,
  shape: [...[0, 1, 2].map(k => { const f = []; for (let i = 0; i < 7; i++) { const t = i / 6; f.push(ell(8 + k * 7 + t * 4, 26 - t * 18 + t * t * 4, 2.8 - t * 2, 2.8 - t * 2, .9)) } return f }).flat(), ell(15, 27, 9, 3.4, .6, 1)],
  deco: (P, on, r, R) => { for (const k of [0, 1, 2]) P(R[0][4], 9 + k * 7, 21, 1, 3); o.deco?.(P, on, r, R) } })
const wing = (c, o = {}) => ({ cols: [c, o.memb || tone(c, 1.25)], seed: o.seed,
  shape: [poly([[3, 8], [29, 4], [27, 13], [23, 11], [21, 19], [17, 15], [13, 24], [10, 17], [4, 22]], .45, 1), cap(3, 8, 29, 4, 1.3, .8), cap(10, 7, 10, 18, .9, .6), cap(17, 6, 16, 16, .9, .6), cap(23, 5, 22, 12, .9, .6)],
  deco: (P, on, r, R) => { P(R[0][4], 6, 7, 10, 1); o.deco?.(P, on, r, R) } })
const eye = (c, o = {}) => ({ cols: [o.white || '#e8dccc', c, '#1a1014'], seed: o.seed, glow: o.glow,
  shape: [ell(16, 16, 12, 11, .9), ell(16, 16, 6.5, 6.5, .3, 1, .85), ell(16, 16, 2.6, o.slit ? 5 : 2.6, .2, 2, 1.12), ...(o.veins ? [] : [])],
  deco: (P, on, r, R) => { P('#ffffff', 13, 12, 2, 2); if (o.veins) for (let i = 0; i < 5; i++) { let x = 5 + r() * 3, y = 10 + r() * 12; for (let k = 0; k < 4; k++) { P('#b0303a', x, y); x += 1; y += (r() - .5) * 2 } } o.deco?.(P, on, r, R) } })
const silk = (c, o = {}) => ({ cols: [c, '#6a4a30'], seed: o.seed, glow: o.glow,
  shape: [box(8, 4, 16, 3, 1, .6, 1), box(8, 25, 16, 3, 1, .6, 1), box(10, 7, 12, 18, 3, .9)],
  deco: (P, on, r, R) => { for (let y = 8; y < 25; y += 2) P(R[0][(y >> 1) % 2 ? 3 : 1], 10, y, 12, 1); P(R[0][4], 11, 8, 1, 16); P(R[0][2], 23, 14, 5, 1); P(R[0][2], 27, 15, 1, 6); o.deco?.(P, on, r, R) } })
const feather = (c, o = {}) => ({ cols: [c, '#e8dcc8'], seed: o.seed,
  shape: [...Array.from({ length: 10 }, (_, i) => { const t = i / 9; return ell(9 + t * 14, 25 - t * 20, 2 + Math.sin(t * 3.1) * 4.5, 2 + Math.sin(t * 3.1) * 4.5, .6) }), cap(6, 29, 22, 6, .7, .9, 1, .2)],
  deco: (P, on, r, R) => { for (let i = 0; i < 9; i++) { const t = i / 8; if (o.bands && i % 3 === 0) { P(R[0][0], 7 + t * 14, 22 - t * 18, 5, 1) } P(R[0][3], 10 + t * 13, 23 - t * 18, 3, 1) } o.deco?.(P, on, r, R) } })
const shard = (c, o = {}) => ({ cols: [c], seed: o.seed, glow: o.glow, flat: .08,
  shape: [facet([[14, 2], [20, 8], [19, 28], [12, 28], [10, 9]], .8, 0, 0, 1), facet([[14, 2], [10, 9], [12, 28], [8, 26], [6, 12]], 1.8, 0, 0, .8), facet([[22, 12], [27, 16], [26, 28], [20, 28]], -.6, .2, 0, .9), facet([[4, 18], [8, 16], [9, 28], [3, 28]], 1.4, -.4, 0, .7)],
  deco: (P, on, r, R) => { P('#ffffff', 13, 5, 1, 6); P(R[0][4], 12, 11, 1, 8); o.deco?.(P, on, r, R) } })
// склянка или капля
const vial = (c, o = {}) => ({ cols: [c, '#c8d8e8', '#8a5a34'], seed: o.seed, glow: o.glow,
  shape: [ell(16, 21, 9, 8.5, .9, 1), ell(16, 22, 7.5, 6.5, .8, 0, .2), box(13, 6, 6, 8, 1, .7, 1), box(12, 3, 8, 4, 1, .8, 2)],
  deco: (P, on, r, R) => { P('#ffffff', 11, 17, 2, 3); P(R[1][4], 14, 7, 1, 6); P(R[0][4], 10, 21, 1, 2); for (let i = 0; i < 3; i++) P(R[0][4], 13 + r() * 6, 19 + r() * 5); o.deco?.(P, on, r, R) } })
const drop = (c, o = {}) => ({ cols: [c], seed: o.seed, glow: o.glow,
  shape: [ell(16, 20, 8.5, 8.5, 1), ...Array.from({ length: 6 }, (_, i) => ell(16, 13 - i * 1.6, 7 - i * 1.15, 3, .9 - i * .05))],
  deco: (P, on, r, R) => { P('#ffffff', 12, 16, 2, 3); P(R[0][4], 13, 12, 1, 3); o.deco?.(P, on, r, R) } })
const shell = (c, o = {}) => ({ cols: [c, o.belly || tone(c, 1.3)], seed: o.seed,
  shape: [ell(16, 17, 12, 10, 1), ell(16, 25, 9, 3.5, .5, 1, .3), ...(o.spikes ? [0, 1, 2, 3].map(k => cap(7 + k * 6, 10, 6 + k * 6.5, 5, 1.4, .8)) : [])],
  deco: (P, on, r, R) => { for (let k = 0; k < 5; k++) { const x = 8 + k * 4; P(R[0][1], x, 9 + Math.abs(k - 2), 1, 13 - Math.abs(k - 2) * 2) } P(R[0][4], 9, 10, 6, 1); o.deco?.(P, on, r, R) } })
const heart = (c, o = {}) => ({ cols: [c, o.vein || tone(c, .6)], seed: o.seed, glow: o.glow,
  shape: [ell(11, 12, 7, 7, 1), ell(21, 12, 7, 7, 1), poly([[4, 13], [28, 13], [16, 29]], 1, 0, 0, 4), cap(14, 5, 12, 1, 1.4, .6, 1), cap(19, 5, 22, 1, 1.4, .6, 1)],
  deco: (P, on, r, R) => { P(R[0][4], 8, 9, 3, 2); P(R[0][4], 7, 11, 1, 3); for (let i = 0; i < 6; i++) P(R[1][0], 13 + i, 14 + i * 1.6, 1, 2); o.deco?.(P, on, r, R) } })
const meat = (c, o = {}) => ({ cols: [c, '#f0e6d0', '#f4b0a0'], seed: o.seed,
  shape: [ell(13, 17, 10, 8, .9), ell(13, 17, 7, 5, .4, 2, .5), cap(20, 14, 28, 8, 1.8, .9, 1, .3), ell(28, 7, 2.4, 2.4, 1, 1, .4), ell(26, 5.5, 2.4, 2.4, 1, 1, .4)],
  deco: (P, on, r, R) => { P(R[0][4], 7, 12, 4, 1); for (let i = 0; i < 4; i++) P(R[0][1], 8 + i * 3, 18 + (i & 1) * 2, 2, 1); o.deco?.(P, on, r, R) } })
const crown = (c, o = {}) => ({ cols: [c, '#c0304a', '#5ab8ff'], seed: o.seed,
  shape: [box(5, 15, 22, 9, 2, .9), poly([[5, 16], [7, 6], [11, 15], [16, 4], [21, 15], [25, 6], [27, 16]], .9, 0, 0, 2.2), ell(16, 19, 2.4, 2.4, .5, 1, .9), ell(10, 20, 1.6, 1.6, .4, 2, .9), ell(22, 20, 1.6, 1.6, .4, 2, .9), poly([[22, 15], [27, 13], [28, 26], [24, 26]], .2, 0, -.2)],
  deco: (P, on, r, R) => { P(R[0][4], 6, 16, 18, 1); P('#1a1014', 21, 17, 1, 7); P('#1a1014', 20, 20, 3, 1); o.deco?.(P, on, r, R) } })
const horn = (c, o = {}) => ({ cols: [c, '#5a3a2a'], seed: o.seed,
  shape: Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = t * 2.2; return ell(8 + Math.sin(a) * 10 + t * 6, 26 - t * 12 - Math.sin(a * .7) * 6, 5 - t * 4, 5 - t * 4, .9, t < .2 ? 1 : 0) }),
  deco: (P, on, r, R) => { for (let i = 1; i < 8; i++) { const t = i / 11, a = t * 2.2; P(R[0][1], 5 + Math.sin(a) * 10 + t * 6, 24 - t * 12 - Math.sin(a * .7) * 6, 5, 1) } o.deco?.(P, on, r, R) } })
const tentacle = (c, o = {}) => ({ cols: [c, o.suck || tone(c, 1.35)], seed: o.seed, glow: o.glow,
  shape: Array.from({ length: 16 }, (_, i) => { const t = i / 15; return ell(6 + t * 18 + Math.sin(t * 5) * 3, 27 - t * 18 - Math.cos(t * 4) * 3, 4.5 - t * 3.4, 4.5 - t * 3.4, .9) }),
  deco: (P, on, r, R) => { for (let i = 1; i < 12; i += 2) { const t = i / 15; P(R[1][3], 7 + t * 18 + Math.sin(t * 5) * 3, 28 - t * 18 - Math.cos(t * 4) * 3, 2, 1) } o.deco?.(P, on, r, R) } })
const pearl = (c, o = {}) => ({ cols: [c, '#d8c8b0'], seed: o.seed, glow: o.glow,
  shape: [ell(16, 24, 13, 5, .4, 1), ell(16, 25, 10, 3, .3, 1, .4), ell(16, 15, 8, 8, 1, 0, .3)],
  deco: (P, on, r, R) => { P('#ffffff', 12, 10, 2, 2); P(R[0][4], 11, 12, 1, 2); P(R[0][3], 19, 18, 2, 1); o.deco?.(P, on, r, R) } })
const pouch = (c, o = {}) => ({ cols: ['#8a6a48', c], seed: o.seed, glow: o.glow,
  shape: [ell(16, 20, 10, 9, 1), box(12, 7, 8, 6, 2, .7), cap(10, 9, 22, 9, 1.2, .9, 0, .4), ell(16, 7, 5.5, 2.6, .5, 1, .8)],
  deco: (P, on, r, R) => { for (let i = 0; i < 14; i++) { const x = 10 + r() * 12, y = 2 + r() * 6; P(R[1][3 + (r() < .4)], x, y) } P(R[0][4], 10, 15, 4, 1); o.deco?.(P, on, r, R) } })
const petal = (c, o = {}) => ({ cols: [c, '#f0f0e0', '#5a8a3a'], seed: o.seed,
  shape: [...[0, 1, 2, 3, 4].map(k => { const a = k / 5 * 6.28 - 1.57; return ell(16 + Math.cos(a) * 7, 15 + Math.sin(a) * 7, 5, 5, .8) }), ell(16, 15, 3.5, 3.5, .6, 1, .7), cap(16, 21, 14, 30, 1, .5, 2, -.1)],
  deco: (P, on, r, R) => { if (o.teeth) for (let k = 0; k < 6; k++) P('#ffffff', 13 + k, 16 + (k & 1)); o.deco?.(P, on, r, R) } })
const charm = (c, o = {}) => ({ cols: [c, '#8a6a48', o.gem || '#e8622e'], seed: o.seed, glow: o.glow,
  shape: [cap(6, 3, 16, 10, .8, .4, 1), cap(26, 3, 16, 10, .8, .4, 1), ...(o.body || [ell(16, 19, 8, 9, .8)]), ell(16, o.gy || 18, 2.6, 2.6, .5, 2, .8)],
  deco: (P, on, r, R) => { P('#ffffff', 15, (o.gy || 18) - 1); o.deco?.(P, on, r, R) } })
const cloak = (c, o = {}) => ({ cols: [c, o.lining || tone(c, .55), o.clasp || '#e9bd58'], seed: o.seed,
  shape: [poly([[10, 4], [22, 4], [27, 28], [16, 30], [5, 28]], .7, 0, 0, 3), poly([[9, 4], [23, 4], [24, 9], [8, 9]], .5, 0, .4), poly([[13, 9], [19, 9], [21, 28], [11, 28]], .35, 1, .1), ell(16, 6, 2.3, 2.3, .4, 2, 1)],
  deco: (P, on, r, R) => { for (const x of [9, 14, 19, 23]) P(R[0][1], x, 12 + (x & 3), 1, 14); P(R[0][4], 10, 5, 4, 1); o.deco?.(P, on, r, R) } })
const potion = (c, o = {}) => ({ cols: [c, '#c8d8e8', '#8a5a34'], seed: o.seed, glow: o.glow,
  shape: [ell(16, 20, 10, 9.5, .9, 1), ell(16, 21.5, 8.6, 7.6, .8, 0, .25), box(13, 7, 6, 6, 1, .7, 1), box(12, 3, 8, 5, 1, .8, 2)],
  deco: (P, on, r, R) => { P('#ffffff', 10, 16, 2, 4); P('#ffffff', 12, 15); P(R[0][4], 9, 20, 1, 3); for (let i = 0; i < 4; i++) P(R[0][4], 14 + r() * 7, 19 + r() * 7); P(R[0][3], 8, 17, 16, 1); o.deco?.(P, on, r, R) } })

// ─── предметы ───
const fur = (c) => (P, on, r) => { for (let i = 0; i < 14; i++) { const x = 6 + r() * 20, y = 8 + r() * 16; if (on(x, y)) P(c, x, y, 1, 1 + (r() * 2 | 0)) } }
const stripes = (c) => (P) => { for (let i = 0; i < 4; i++) P(c, 10 + i * 3, 13, 1, 8) }
const runes = (c) => (P) => { P(c, 13, 12, 1, 7); P(c, 14, 14, 3, 1); P(c, 17, 12, 1, 3); P(c, 16, 17, 2, 1) }
const ember = (P, on, r) => { for (let i = 0; i < 10; i++) { const x = 6 + r() * 20, y = 8 + r() * 18; if (on(x, y)) P(r() < .5 ? '#ffb04a' : '#ff6a2e', x, y) } }
const frost = (P, on, r) => { for (let i = 0; i < 12; i++) { const x = 5 + r() * 22, y = 6 + r() * 20; if (on(x, y)) P('#ffffff', x, y) } }
const ART2 = {
  gel: gel('#4fb97c'), slimecore: gem('#3f9fa0', { glow: '#7affff40' }), rag: cloth('#8a7a48', { deco: (P) => { P('#5a4a2a', 18, 19, 3, 2); P('#5a4a2a', 11, 22, 2, 1) } }), buckle: ingot('#c9a04a', { deco: (P) => { P('#1a1014', 12, 16, 10, 1); P('#1a1014', 12, 20, 10, 1); P('#1a1014', 12, 16, 1, 5); P('#1a1014', 21, 16, 1, 5); P('#e8e0c0', 16, 15, 2, 7) } }),
  wolfhide: hide('#7a7284', { deco: fur('#9a92a6') }), meat: meat('#c4504a'), wolffang: fang('#e8dfc8', { cord: 1 }), alphahide: hide('#c9c6d2', { deco: (P, on, r) => { fur('#ffffff')(P, on, r); P('#8f8a9c', 13, 10, 7, 2) } }),
  silk: silk('#d8d0e4'), spidereye: eye('#c0304a', { white: '#2a1a2a', deco: (P) => { for (const [x, y] of [[8, 9], [23, 9], [7, 22], [24, 22]]) { P('#c0304a', x, y, 2, 2); P('#ffffff', x, y) } } }), starsilk: silk('#a8b8ff', { glow: '#a8b8ff50', deco: (P) => { for (const [x, y] of [[14, 10], [18, 16], [12, 20]]) { P('#ffffff', x, y); P('#ffffff', x - 1, y + 0, 3, 1) } } }),
  tusk: fang('#d8c08a', { bend: 1.3, deco: (P) => { P('#9a7f4c', 12, 20, 6, 1); P('#9a7f4c', 14, 16, 5, 1) } }), iron: ingot('#8a8f9c', { deco: (P, on, r) => { P('#565a68', 14, 15, 1, 8); P('#565a68', 15, 18, 5, 1); P('#b0603a', 20, 20, 3, 2) } }), feather: feather('#b0703a', { bands: 1 }), bead: gem('#e8622e', { s: .75, glow: '#ff8a3a50', deco: ember }), seal: coin('#a82a3a', { sign: (P, R) => { P(R[0][4], 12, 11, 8, 2); P(R[0][4], 13, 13, 6, 1); P(R[0][4], 15, 14, 2, 6); P(R[0][0], 12, 20, 8, 1) } }),
  bone: bone('#e8dfc8'), bonetip: fang('#d8cfc0', { bend: 0, root: '#6a4a30', deco: (P) => { P('#6a4a30', 8, 26, 6, 2) } }), ghoulclaw: claw('#9aa08a', { base: '#4a5a40' }), batwing: wing('#3a2a40', { memb: '#6a4a68' }), crown: crown('#c9a04a'), shadowsilk: silk('#4a3268', { glow: '#8a5ad040' }), venomsac: gel('#6ab030', { core: '#d8ff6a', glow: '#8aff3a30', deco: (P) => { P('#2a5a18', 12, 20, 8, 1) } }), grubskin: hide('#c8b878', { deco: (P) => { for (let i = 0; i < 5; i++) P('#8a7a48', 8, 11 + i * 3, 16, 1) } }),
  amber: drop('#e8a030', { glow: '#ffc04a40', deco: (P) => { P('#6a3a10', 15, 19, 2, 1); P('#6a3a10', 16, 18, 1, 3); P('#6a3a10', 14, 21, 1, 1); P('#6a3a10', 18, 21, 1, 1) } }), queeneye: eye('#ffb030', { slit: 1, glow: '#ffb03040', veins: 1 }), imphorn: horn('#a8302a', { deco: (P) => { P('#ffb04a', 22, 8) } }), coal: gem('#2a2228', { glow: '#ff6a2e60', deco: (P, on, r) => { ember(P, on, r); P('#ff6a2e', 12, 14, 8, 1); P('#ffb04a', 15, 18, 3, 1) } }),
  burnhide: hide('#6a4030', { deco: (P, on, r) => { ember(P, on, r); for (let i = 0; i < 8; i++) { const x = 6 + r() * 20, y = 8 + r() * 16; if (on(x, y)) P('#1a1014', x, y, 2, 1) } } }), ashcloth: cloth('#6a6268', { deco: (P, on, r) => { ember(P, on, r); P('#2a2228', 20, 22, 4, 3) } }), forgeheart: heart('#d84a1e', { glow: '#ff8a3a60', vein: '#ffd65a', deco: ember }), icebone: bone('#bfe8ff', { glow: '#bfe8ff40', deco: frost }),
  snowhide: hide('#e8f0f8', { inner: '#c8d8e8', deco: frost }), iceshard: shard('#8fd8ff', { glow: '#bfe8ff50' }), snowball: gel('#f0f8ff', { deco: frost }), tear: drop('#6ab8ff', { glow: '#8fd0ff40' }),
  oldcoin: coin('#8a9a6a', { sign: (P, R) => { P(R[0][4], 14, 11, 4, 9); P(R[0][0], 13, 14, 6, 1); P('#4a6a5a', 18, 18, 3, 2) } }), shell: shell('#c8603a', { spikes: 1 }), tentacle: tentacle('#7a4ab0', { glow: '#b08aff40', suck: '#e8c0ff' }), deepgel: gel('#2a5a8a', { core: '#5affd0', glow: '#3affd030' }),
  pearl: pearl('#3a3448', { glow: '#8a7ab040' }), spore: pouch('#c8a0ff', { glow: '#c8a0ff30' }), petal: petal('#e05a8a', { teeth: 1 }), mold: gel('#9a5ac8', { core: '#e0a0ff' }),
  charm: charm('#6a8a4a', { body: [ell(16, 19, 7, 8, .8), cap(10, 26, 8, 30, 1, .4), cap(22, 26, 24, 30, 1, .4)], gem: '#c8a0ff', deco: (P) => { P('#1a1014', 13, 16, 2, 2); P('#1a1014', 17, 16, 2, 2) } }), rootheart: heart('#6a4a30', { vein: '#5aff8a', glow: '#5aff8a30', deco: (P) => { P('#3a2a20', 4, 26, 4, 1); P('#3a2a20', 24, 26, 5, 1) } }), mask: cloth('#2a2430', { deco: (P) => { P('#e8dcc8', 9, 15, 5, 3); P('#e8dcc8', 18, 15, 5, 3); P('#1a1014', 10, 16, 3, 1); P('#1a1014', 19, 16, 3, 1) } }), moonsteel: ingot('#a8c0e8', { glow: '#c8e0ff40', deco: (P) => { P('#ffffff', 14, 17, 4, 4); P('#a8c0e8', 15, 17, 3, 3) } }),
  bloodvial: vial('#b0203a', { glow: '#ff3a5a30' }), crest: coin('#4a6aa8', { sign: (P) => { P('#e9bd58', 12, 10, 8, 10); P('#c0304a', 14, 12, 4, 6); P('#e9bd58', 15, 13, 2, 4) } }), flagcloth: cloth('#a8203a', { trim: '#e9bd58', deco: (P) => { P('#e9bd58', 13, 13, 6, 6); P('#a8203a', 14, 14, 4, 4); P('#e9bd58', 15, 15, 2, 2) } }), ravenring: coin('#2a2430', { sign: (P) => { P('#c0304a', 13, 12, 6, 6); P('#ffffff', 14, 13) } }),
  ore: gem('#6a5a4a', { deco: (P) => { P('#ffd65a', 12, 13, 3, 2); P('#ffd65a', 18, 18, 2, 3); P('#8affd0', 15, 22, 2, 2) } }), cog: { cols: ['#8a8f9c'], seed: 2, shape: [ell(16, 16, 10, 10, .8), ...Array.from({ length: 8 }, (_, k) => { const a = k / 8 * 6.28; return box(16 + Math.cos(a) * 11 - 2, 16 + Math.sin(a) * 11 - 2, 4, 4, 1, .7) })], deco: (P) => { P('#140c16', 14, 14, 4, 4); P('#c9d0da', 11, 9, 5, 1) } }, runestone: shard('#6a7aa8', { glow: '#8fb0ff40', deco: runes('#bfe8ff') }), scale: shell('#c8502e', { belly: '#ffd65a', deco: (P) => { for (let k = 0; k < 4; k++) P('#ffd65a', 9 + k * 4, 12, 2, 1) } }),
  hymn: cloth('#d8c8a0', { trim: '#3a2a20', deco: (P, on, r) => { for (let i = 0; i < 4; i++) P('#3a2a20', 9, 13 + i * 3, 12, 1); P('#1a1014', 19, 20, 6, 5); ember(P, on, r) } }), dragontear: drop('#ff7a3a', { glow: '#ffb04a50', deco: (P) => { P('#ffe08a', 14, 18, 4, 4) } }),
  // плащи
  cloak_rag: cloak('#8a7a48', { clasp: '#8a8f9c', deco: (P) => { P('#5a4a2a', 18, 20, 3, 3); P('#5a4a2a', 9, 25, 2, 2) } }), cloak_wolf: cloak('#6f6878', { deco: (P, on, r) => { fur('#a8a0b2')(P, on, r); P('#e8dfc8', 9, 3, 14, 2) } }), cloak_alpha: cloak('#cfccd8', { deco: (P, on, r) => { fur('#ffffff')(P, on, r); P('#8f8a9c', 8, 3, 16, 2) } }), cloak_silk: cloak('#b8aed0', { lining: '#6a5a8a', deco: (P) => { for (let y = 12; y < 28; y += 4) P('#ffffff', 8 + (y & 4), y, 2, 1) } }),
  cloak_bat: cloak('#5a3850', { deco: (P) => { for (const x of [6, 11, 16, 21, 26]) P('#140c16', x, 28, 2, 2) } }), cloak_shadow: cloak('#4a3268', { lining: '#1a1028', clasp: '#b06af0', deco: (P) => { P('#b06af0', 14, 18, 4, 1) } }), cloak_ash: cloak('#8a3040', { deco: ember }), cloak_snow: cloak('#dfeaf2', { lining: '#8fb8d8', clasp: '#bfe8ff', deco: frost }),
  cloak_deep: cloak('#2f6aa0', { lining: '#123048', clasp: '#5affd0', deco: (P) => { for (let x = 7; x < 26; x += 3) P('#5affd0', x, 26 + (x & 1), 1, 1) } }), cloak_moss: cloak('#a03a60', { lining: '#3f5a38', deco: (P) => { P('#5a8a3a', 7, 25, 6, 2); P('#5a8a3a', 20, 26, 5, 2) } }), cloak_king: cloak('#8a2330', { clasp: '#ffd65a', deco: (P) => { P('#ffd65a', 6, 27, 20, 1); P('#ffffff', 9, 4, 14, 2) } }),
  cloak_raven: cloak('#1f1a2a', { lining: '#3a3448', clasp: '#c0304a', deco: (P) => { for (const [x, y] of [[8, 14], [21, 16], [12, 22], [18, 24]]) P('#4a4258', x, y, 2, 3) } }), cloak_royal: cloak('#b02a3a', { clasp: '#ffd65a', lining: '#ffd65a', deco: (P) => { P('#ffffff', 8, 4, 16, 2); for (let x = 9; x < 24; x += 3) P('#1a1014', x, 4) } }), cloak_dragon: cloak('#c8502e', { lining: '#5a1a14', clasp: '#ffd65a', deco: (P) => { for (let k = 0; k < 5; k++) P('#ffd65a', 8 + k * 4, 14 + (k & 1) * 2, 2, 1); ember(P, () => 1, Math.random) } }),
  // зелья и ключ
  hpot: potion('#d8303a', { glow: '#ff5a5a30' }), mpot: potion('#3a6ad8', { glow: '#5a8aff30' }),
  key: { cols: ['#c9a04a'], seed: 3, shape: [ell(10, 10, 6.5, 6.5, .9), cap(14, 14, 27, 27, 2, .9), box(20, 23, 3, 5, 1, .8, 0, .2), box(24, 19, 5, 3, 1, .8, 0, .2)], deco: (P) => { P('#140c16', 8, 8, 4, 4); P('#ffe9a0', 6, 7, 3, 1); P('#ffe9a0', 15, 15, 1, 1) } },
  // амулеты из мастерской
  amulet: charm('#c9a04a', { gem: '#5ab8ff' }),
  am_fangs: { cols: ['#e8dfc8', '#8a6a48'], seed: 4, shape: [cap(4, 6, 16, 12, .8, .4, 1), cap(28, 6, 16, 12, .8, .4, 1), ...[-2, -1, 0, 1, 2].map(k => cap(16 + k * 5, 13 + Math.abs(k), 16 + k * 5.6, 24 - Math.abs(k) * 1.6, 1.9 - Math.abs(k) * .25, .9))], deco: (P) => { for (const k of [-2, -1, 0, 1, 2]) P('#ffffff', 15 + k * 5, 15 + Math.abs(k), 1, 4) } },
  am_eyea: charm('#5a3a5a', { gem: '#c0304a', body: [ell(16, 19, 9, 7, .8)], deco: (P) => { for (const [x, y] of [[10, 17], [22, 17], [13, 22], [19, 22]]) { P('#c0304a', x, y, 2, 2); P('#ffffff', x, y) } } }),
  am_coina: charm('#8a9a6a', { gem: '#4a6a5a', body: [ell(16, 19, 8, 8, .6)], deco: (P) => { P('#c8d8a8', 13, 15, 6, 1); P('#4a6a5a', 18, 22, 3, 2) } }),
  am_ambera: charm('#c9a04a', { gem: '#e8a030', gy: 19, body: [poly([[16, 10], [24, 19], [16, 28], [8, 19]], .9)], glow: '#ffc04a30' }),
  am_charma: charm('#8a5a3a', { gem: '#c8a0ff', body: [ell(16, 21, 7, 6, .8), ell(16, 15, 9, 4, .7, 2, .2)], glow: '#c8a0ff30' }),
  am_queena: charm('#c9a04a', { gem: '#ffb030', body: [ell(16, 19, 8, 8, .8)], glow: '#ffb03040', deco: (P) => { P('#1a1014', 15, 15, 2, 7) } }),
  am_teara: charm('#bfe8ff', { gem: '#6ab8ff', body: [...Array.from({ length: 5 }, (_, i) => ell(16, 24 - i * 2.4, 6 - i * 1.1, 4, .9))], gy: 22, glow: '#8fd0ff40' }),
  am_vialm: { cols: ['#b0203a', '#c8d8e8', '#c9a04a'], seed: 9, glow: '#ff3a5a30', shape: [cap(6, 3, 16, 9, .8, .4, 2), cap(26, 3, 16, 9, .8, .4, 2), box(14, 9, 4, 4, 1, .7, 2), ell(16, 20, 7, 8, .9, 1), ell(16, 21, 5.6, 6.5, .8, 0, .2)], deco: (P) => { P('#ffffff', 12, 16, 1, 3); P('#ffd0d8', 14, 19, 2, 1) } },
  // третья земля: Сад Сброшенных Кож
  snakeskin: hide('#b8c890', { deco: (P) => { for (let y = 9; y < 26; y += 3) for (let x = 7 + (y & 2); x < 25; x += 4) P('#7a8a58', x, y, 2, 1) } }),
  vipergland: gel('#6fd03a', { core: '#e8ff8a', glow: '#8aff3a30', deco: (P) => { P('#1a4a10', 13, 22, 6, 1); P('#ffffff', 18, 14) } }),
  cobrahood: wing('#c8963a', { memb: '#e8c060', deco: (P) => { P('#1a1014', 12, 9, 3, 3); P('#1a1014', 19, 8, 3, 3); P('#ffe9a0', 13, 10); P('#ffe9a0', 20, 9) } }),
  glassscale: shard('#a8ecf8', { glow: '#c8f8ff50', deco: (P) => { P('#ffffff', 20, 15, 1, 8) } }),
  twinfang: { cols: ['#f0e4c0', '#6a4a30'], seed: 5, shape: [...[0, 1].map(k => Array.from({ length: 8 }, (_, i) => { const t = i / 7; return ell(9 + k * 11 + t * 4, 26 - t * 19, 3.6 - t * 2.8, 3.6 - t * 2.8, .9) })).flat(), cap(6, 27, 26, 27, 1.6, .5, 1, -.1)], deco: (P) => { P('#ffffff', 10, 20, 1, 4); P('#ffffff', 21, 20, 1, 4); P('#8aff5a', 13, 8); P('#8aff5a', 24, 8) } },
  nagabead: gem('#2fb898', { s: .8, glow: '#5affd040', deco: (P) => { P('#1a4a40', 15, 11, 2, 10) } }),
  songreed: { cols: ['#8affd0', '#3a7a5a'], seed: 6, glow: '#8affd030', shape: [cap(8, 29, 22, 3, 1.8, .8), cap(13, 29, 26, 6, 1.4, .7, 1), ell(22, 4, 2.4, 2.4, .5, 0, .6)], deco: (P) => { for (let i = 0; i < 4; i++) P('#1a3a2a', 11 + i * 3, 24 - i * 5, 2, 1); P('#ffffff', 21, 3) } },
  poisonbloom: petal('#c8ff5a', { deco: (P) => { P('#6a2a8a', 15, 14, 3, 3); for (const [x, y] of [[9, 8], [23, 10], [10, 22]]) P('#8aff3a', x, y) } }),
  stonetear: drop('#a8b4b0', { deco: (P) => { P('#6a7a74', 13, 19, 6, 1); P('#6a7a74', 17, 22, 3, 1); P('#ffffff', 12, 15) } }),
  emptyface: { cols: ['#e8dcc0', '#1a1014'], seed: 7, shape: [ell(16, 15, 10, 12, .8), ell(11.5, 12, 2.6, 3, .2, 1, 1), ell(20.5, 12, 2.6, 3, .2, 1, 1), ell(16, 21, 3.6, 1.6, .2, 1, 1)], deco: (P) => { P('#a89a80', 8, 17, 2, 5); P('#a89a80', 23, 17, 2, 5); P('#ffffff', 10, 6, 6, 1) } },
  lotus: petal('#ff8ac8', { deco: (P) => { P('#ffe08a', 14, 13, 4, 4); P('#ffffff', 15, 14) } }),
  kingcrest: crown('#ffc83a', { deco: (P) => { P('#2fb898', 15, 18, 3, 3) } }),
  blindveil: silk('#e8f0ea', { deco: (P) => { P('#c0304a', 10, 14, 12, 2) } }),
  bonepipe: { cols: ['#d8c8f0'], seed: 8, shape: [cap(5, 26, 27, 6, 2.6, .9), ell(27, 6, 3, 3, .9)], deco: (P) => { for (let i = 0; i < 5; i++) P('#1a1014', 9 + i * 3.6, 22 - i * 3.3, 2, 2); P('#ffffff', 7, 23, 2, 1) } },
  mirepearl: pearl('#2fa8a0', { glow: '#5affd040' }),
  motherscale: shell('#1f8a80', { belly: '#5affd0', deco: (P) => { for (let k = 0; k < 4; k++) P('#5affd0', 9 + k * 4, 13, 2, 1) } }),
  goldskin: hide('#ffd04a', { inner: '#e8a030', glow: '#ffe08a40', deco: (P) => { for (let y = 9; y < 26; y += 3) for (let x = 7 + (y & 2); x < 25; x += 4) P('#fff4c0', x, y, 2, 1) } }),
  am_pearla: charm('#2fa8a0', { gem: '#2a3448', body: [ell(16, 21, 7, 4, .5), ell(16, 18, 4.6, 4.6, 1)], gy: 18, glow: '#5affd030' }),
  am_stonea: charm('#a8b4b0', { gem: '#6a7a74', body: [...Array.from({ length: 5 }, (_, i) => ell(16, 24 - i * 2.4, 6 - i * 1.1, 4, .9))], gy: 22 }),
  cloak_skin: cloak('#aab884', { lining: '#5a6a40', deco: (P) => { for (let y = 12; y < 28; y += 3) for (let x = 8 + (y & 2); x < 24; x += 4) P('#7a8a58', x, y, 2, 1) } }),
  cloak_mother: cloak('#1f7a74', { lining: '#0a2a28', clasp: '#5affd0', deco: (P) => { for (let k = 0; k < 6; k++) P('#5affd0', 8 + k * 3, 14 + (k & 1) * 6, 2, 1) } }),
  cloak_hood: cloak('#a8842a', { clasp: '#2fb898', deco: (P) => { P('#1a1014', 12, 6, 3, 3); P('#1a1014', 18, 6, 3, 3); P('#ffe9a0', 13, 7); P('#ffe9a0', 19, 7) } }),
  // масла для оружия: высокие склянки с каплей и ярлыком
  // у старых масел тоже свои сосуды: клык, капюшон кобры, две колбы, каменный горшок, кристалл, полумесяц, коготь, амфора
  oil_viper: { cols: ['#8be05a', '#e8e0c8', '#4a5a30', '#d8ff9a'], seed: 31, glow: '#8be05a40', shape: [cap(15, 11, 13, 20, 5.6, 1, 1), cap(13, 20, 18, 28.5, 3, .9, 1), cap(15, 14, 14, 21, 3.4, .8, 0, .5), box(9, 4, 13, 5, 1.5, 1, 2)], deco: (P) => { P('#ffffff', 11, 13, 1, 6); P('#d8ff9a', 16, 16, 2, 2); P('#8be05a', 18, 30); P('#d8ff9a', 24, 24, 2, 3) } },
  oil_cobra: { cols: ['#ffd04a', '#c8863a', '#6a3a18', '#fff0a0'], seed: 32, glow: '#ffd04a30', shape: [poly([[16, 6], [25, 11], [27, 18], [20, 28], [12, 28], [5, 18], [7, 11]], 1, 1), poly([[16, 13], [21, 15], [22, 19], [18, 26], [14, 26], [10, 19], [11, 15]], .9, 0, .5), box(12, 2, 8, 5, 1.2, .9, 2)], deco: (P) => { P('#1a1014', 8, 13, 3, 3); P('#1a1014', 21, 13, 3, 3); P('#fff0a0', 9, 14); P('#fff0a0', 22, 14); P('#ffffff', 13, 17, 1, 4) } },
  oil_twin: { cols: ['#ff9a4a', '#a8c8d0', '#5a4a3a', '#5ac8f0'], seed: 33, glow: '#ff9a4a30', shape: [ell(9.5, 21, 6.4, 7.4, 1, 1), ell(22.5, 21, 6.4, 7.4, 1, 1), ell(9.5, 22, 4.6, 5.4, .8, 0, .5), ell(22.5, 22, 4.6, 5.4, .8, 3, .5), cap(9.5, 14, 14, 8, 2, .7, 1), cap(22.5, 14, 18, 8, 2, .7, 1), box(12.5, 3, 7, 6, 1.2, .9, 2)], deco: (P) => { P('#ffffff', 6, 18, 1, 4); P('#ffffff', 19, 18, 1, 4) } },
  oil_stone: { cols: ['#c8d4cc', '#7a8a84', '#4a5a54', '#8affe0'], seed: 34, glow: '#8affe030', shape: [poly([[8, 11], [24, 11], [27, 20], [23, 29], [9, 29], [5, 20]], 1, 1), box(9, 7, 14, 5, 1, 1, 2), ell(16, 7, 5, 1.6, .5, 0, .5)], deco: (P) => { P('#8affe0', 10, 18, 4, 2); P('#8affe0', 18, 18, 4, 2); P('#2a3a34', 13, 24, 6, 1); P('#2a3a34', 20, 12, 1, 4); P('#2a3a34', 21, 15, 1, 3); P('#e8f0ea', 8, 14, 3, 1) } },
  oil_glass: { cols: ['#a8ecf8', '#d8f8ff', '#5a8aa0', '#ffffff'], seed: 35, glow: '#a8ecf840', shape: [poly([[16, 5], [23, 14], [21, 28], [11, 28], [9, 14]], 1, 1), poly([[16, 14], [20, 17], [19, 26], [13, 26], [12, 17]], .9, 0, .5), box(13, 2, 6, 5, .8, 1, 2)], deco: (P) => { for (let y = 8; y < 27; y++) P('#ffffff', 15 - (y > 14 ? 0 : (14 - y) >> 2), y); P('#ffffff', 11, 15, 1, 7); P('#5aa8c8', 20, 16, 1, 9); P('#ffffff', 25, 9); P('#ffffff', 6, 20); P('#ffffff', 25, 22, 2, 2) } },
  oil_moon: { cols: ['#ffb0e0', '#c8b8f0', '#5a4a7a', '#ffffff'], seed: 36, glow: '#ffb0e040', shape: [cap(21, 5.5, 11, 9, 3, 1, 1), cap(11, 9, 8, 17, 4.4, 1, 1), cap(8, 17, 12, 25, 4.4, 1, 1), cap(12, 25, 22, 27.5, 3, 1, 1), cap(10, 12, 9, 18, 2.2, .8, 0, .6), cap(9, 18, 13, 24, 2.2, .8, 0, .6), box(20, 3, 6, 5, 1, .9, 2)], deco: (P) => { P('#ffffff', 21, 14, 1, 5); P('#ffffff', 19, 16, 5, 1); P('#ffffff', 26, 20); P('#ffffff', 17, 11); P('#ffe0f4', 7, 14, 1, 4) } },
  oil_drake: { cols: ['#ff5a2a', '#6a2a24', '#2a1418', '#ffd06a'], seed: 37, glow: '#ff5a2a50', shape: [ell(16, 21, 8.6, 8, 1, 1), ell(16, 22, 6, 5.4, .9, 0, .4), box(12.5, 7, 7, 7, 1, .8, 1), cap(9, 15, 6, 5, 1.6, .9, 2), cap(23, 15, 26, 5, 1.6, .9, 2), cap(16, 8, 16, 3, 2.2, .9, 0)], deco: (P) => { P('#ffd06a', 15, 2, 2, 3); P('#fff4c0', 14, 20, 4, 5); P('#ffd06a', 11, 23, 2, 3); P('#ffd06a', 20, 18, 1, 4) } },
  oil_gold: { cols: ['#ffd04a', '#e8a82a', '#8a5a14', '#fff8c8'], seed: 38, glow: '#ffd04a60', shape: [ell(16, 19, 8, 9, 1, 1), box(12, 5, 8, 7, 1, .9, 1), box(10, 3, 12, 3, 1, 1, 2), box(11, 27, 10, 3, 1, 1, 2), cap(9, 9, 6, 15, 1.3, .8, 2), cap(23, 9, 26, 15, 1.3, .8, 2)], deco: (P) => { P('#fff8c8', 11, 15, 1, 6); for (let x = 10; x < 23; x += 3) { P('#8a5a14', x, 18, 2, 1); P('#8a5a14', x + 1, 20, 2, 1) } P('#3ff0d8', 15, 22, 2, 2); P('#ffffff', 26, 6); P('#ffffff', 5, 24) } },
  oil_blood: { cols: ['#ff4a5a', '#d8c8c8', '#4a2020', '#ffe08a'], seed: 41, glow: '#ff4a5a40', shape: [ell(16, 20, 10, 9, 1, 1), ell(16, 21, 8, 7, .8, 0, .5), box(13, 5, 6, 8, 1, .7, 1), box(12, 2, 8, 4, 1, .8, 2)], deco: (P) => { P('#ffffff', 10, 16, 2, 4); P('#8a0a1a', 15, 18, 2, 6); P('#8a0a1a', 13, 20, 6, 2); P('#ff4a5a', 24, 28, 2, 3) } },
  oil_leech: { cols: ['#c03a6a', '#a8c8b0', '#5a4a2a', '#3a1a2a'], seed: 42, glow: '#c03a6a40', shape: [box(8, 9, 16, 20, 4, .9, 1), box(10, 14, 12, 13, 2, .8, 0, .5), box(9, 5, 14, 5, 1.5, .8, 2), cap(12, 24, 19, 18, 2.4, .6, 3, 1.2)], deco: (P) => { P('#ffffff', 10, 12, 1, 8); P('#ff9ac0', 19, 17); P('#e8dcc0', 11, 7, 10, 1); P('#ff9ac0', 13, 22) } },
  oil_mark: { cols: ['#ffcf3a', '#c8a878', '#5a3a20', '#c03a2a'], seed: 43, glow: '#ffcf3a30', shape: [cap(10, 24, 22, 8, 5.4, 1, 1), cap(11, 22.6, 17, 14.6, 3.6, .8, 0, .5), cap(22, 8, 25, 4, 2.6, .9, 2), cap(7, 26, 9, 25, 3, .8, 2)], deco: (P) => { P('#c03a2a', 13, 17, 1, 5); P('#c03a2a', 11, 19, 5, 1); P('#ffffff', 16, 12, 2, 1); P('#5a3a20', 18, 14, 3, 1) } },
  oil_eel: { cols: ['#5ad8ff', '#a8b8d0', '#b08a40', '#ffffff'], seed: 44, glow: '#5ad8ff50', shape: [box(11, 8, 10, 20, 4, .9, 1), box(12.5, 10, 7, 16, 2, .8, 0, .5), box(9, 5, 14, 3, 1, 1, 2), box(9, 27, 14, 3, 1, 1, 2), box(9, 16, 14, 2, 1, 1, 2, .2)], deco: (P) => { P('#ffffff', 16, 10, 1, 2); P('#ffffff', 15, 12, 1, 2); P('#ffffff', 17, 13); P('#ffffff', 16, 19, 1, 2); P('#ffffff', 14, 21, 2, 1); P('#ffffff', 15, 23, 1, 2); P('#5ad8ff', 24, 12, 2, 1); P('#5ad8ff', 6, 20, 2, 1) } },
  oil_dream: { cols: ['#a08aff', '#d8d0f0', '#6a5aa0', '#ffffff'], seed: 45, glow: '#a08aff40', shape: [ell(16, 21, 8, 8, 1, 1), ell(16, 22, 6.2, 6, .8, 0, .5), cap(16, 14, 16, 8, 2.2, .7, 1), ell(16, 6, 4, 3.2, .9, 2)], deco: (P) => { P('#ffffff', 12, 18, 1, 3); P('#ffffff', 17, 20, 2, 1); P('#ffffff', 16, 21, 1, 2); P('#ffffff', 17, 23, 2, 1); P('#e8e0ff', 24, 10); P('#e8e0ff', 7, 12); P('#e8e0ff', 25, 18) } },
  oil_naga: { cols: ['#5fd0a0', '#c8a878', '#3a5a4a', '#ffe08a'], seed: 46, glow: '#5fd0a030', shape: [poly([[11, 10], [21, 10], [26, 24], [22, 29], [10, 29], [6, 24]], 1, 1), poly([[12.5, 16], [19.5, 16], [23, 24], [20, 27], [12, 27], [9, 24]], .8, 0, .5), box(12, 5, 8, 6, 1, .8, 2)], deco: (P) => { P('#ffe08a', 15, 18, 2, 2); P('#ffe08a', 13, 21, 2, 2); P('#ffe08a', 17, 21, 2, 2); P('#ffe08a', 15, 24, 2, 2); P('#ffffff', 11, 19, 1, 3) } },
  oil_scale: { cols: ['#d8e0a0', '#8a9a70', '#6a4a30', '#5a6a40'], seed: 47, glow: '#d8e0a030', shape: [ell(16, 20, 9.4, 9.4, 1, 1), box(13, 5, 6, 7, 1, .7, 1), box(11, 3, 10, 3, 1, .9, 2)], deco: (P) => { for (let y = 13; y < 29; y += 3) for (let x = 8 + ((y / 3 | 0) % 2) * 2; x < 24; x += 4) P('#5a6a40', x, y, 3, 1); P('#f4ffd0', 14, 17, 4, 5); P('#ffffff', 14, 17, 1, 2) } },
  oil_king: { cols: ['#ff9a2a', '#ffd86a', '#b8761f', '#2ff08a'], seed: 48, glow: '#ff9a2a50', shape: [ell(16, 21, 9, 8.4, 1, 1), ell(16, 22, 6.6, 6, .9, 0, .5), box(12, 9, 8, 6, 1, .8, 1), box(9, 6, 14, 4, 1, .9, 2), cap(10, 6, 9, 2, 1.4, .8, 2), cap(16, 6, 16, 1, 1.6, .9, 2), cap(22, 6, 23, 2, 1.4, .8, 2)], deco: (P) => { P('#2ff08a', 15, 7, 2, 2); P('#ffffff', 11, 18, 1, 3); P('#fff0c0', 15, 20, 3, 3) } },
}
const cache = {}
export const hasBig = id => Object.hasOwn(ART2, id)
export function bigIcon(id) { return cache[id] ||= paint(ART2[id]) }
// для списка в документе: что получило новый рисунок
export const BIG_IDS = Object.keys(ART2)
