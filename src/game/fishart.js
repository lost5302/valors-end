// Рисунки рыб: каждая собирается из формы, трёх цветов, узора и особенности. Размер 44×26 пикселей
import { FISH, JUNK } from './fish.js'
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mul = (c, k) => '#' + hex(c).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('')
// половина высоты тела в доле u от носа до хвоста
const BODY = { slim: [26, u => 3.2 * Math.sin(Math.PI * Math.pow(u, .7))], norm: [25, u => 6 * Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .8)], fat: [24, u => 8 * Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .62)], flat: [21, u => 9.6 * Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), 1.05)], pike: [32, u => (u < .28 ? 1.6 + u * 11 : 4.7) * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + u * .84)), .35)], cat: [30, u => (u < .25 ? 4.5 + u * 12 : 7.6 * (1.16 - u)) * (u < .04 ? .6 : 1)], fan: [20, u => 6.4 * Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .7)], puff: [20, u => 9.6 * Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2)))], angler: [23, u => 9 * Math.pow(Math.sin(Math.PI * Math.pow(u, .5)), .7)], tad: [13, u => 5.4 * Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2)))], whale: [31, u => (u < .5 ? 9.5 : 9.5 * (1.5 - u) * 1) * Math.pow(Math.min(1, u * 5 + .5), .6) * (u > .9 ? .55 : 1)] }
const cache = {}
export function fishArt(id, shadow) {
  const key = id + (shadow ? '#' : ''); if (cache[key]) return cache[key]
  const W = 44, H = 26, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), P = (x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h) }
  if (JUNK[id]) junk(id, P); else {
    const f = FISH[id], C = f.c, B = f.belly, F = f.fin, D = mul(C, .62), L = mul(C, 1.28), cy = 13; let eye = [8, 11]
    const pat = (x, y, v, u) => { // v: −1 спина, 1 брюхо
      const p = f.pat; if (v > .42 && p !== 'mirror') return p === 'belly' ? B : v > .62 ? B : mix(C, B); if (p === 'belly' && v > 0) return B
      if (p === 'bar' && x % 6 < 2 && v < .45) return D; if (p === 'spot' && (x * 7 + y * 13) % 11 === 0) return D; if (p === 'dots' && (x * 5 + y * 9) % 13 < 2) return B; if (p === 'scale' && (x + (y % 2) * 2) % 4 === 0) return v < -.2 ? D : L; if (p === 'line' && Math.abs(v) < .16) return B; if (p === 'mirror' && (x + y * 2) % 7 < 2) return '#ffffff'; if (p === 'ridge' && v < -.45 && x % 4 < 2) return D; if (p === 'moss' && (x * 3 + y * 5) % 9 < 2) return F; if (p === 'crack' && (x * 5 + y * 3) % 13 < 2) return F; if (p === 'patch' && Math.sin(x * .55 + 1) + Math.sin(y * .7 + x * .2) > .75) return B; if (p === 'moon' && Math.hypot(x - 20, y - 11) < 3.4 && Math.hypot(x - 22, y - 10) > 2.8) return '#fff6cf'; if (p === 'aurora') return [C, B, F][Math.floor((x + Math.sin(y * .8) * 2) / 4) % 3]
      return v < -.5 ? D : v < -.15 ? C : mul(C, 1.1) }
    const S = BODY[f.shape]
    if (S) {
      const [len, prof] = S, x0 = f.shape === 'tad' ? 8 : Math.max(3, 20 - len / 2 - 2), xe = x0 + len
      // хвост и плавники
      const tail = f.shape === 'fan' ? 10 : f.shape === 'whale' ? 8 : 6; if (f.shape === 'tad') for (let i = 0; i < 16; i++) P(xe - 1 + i, cy - 1 + Math.sin(i * .6) * 2, i % 3 ? C : F, 1, i < 10 ? 2 : 1); else for (let i = 0; i < tail; i++) { const h = 1.5 + i * (f.shape === 'fan' ? 1 : 1.05); for (let y = -h; y <= h; y++) if (!(i > tail - 3 && Math.abs(y) < i - tail + 4)) P(xe - 1 + i, cy + y, (Math.round(y) + i) % 3 ? F : mul(F, .7)) }
      const back = f.shape === 'pike' || f.shape === 'cat' ? .72 : .42; for (let i = 0; i < 9; i++) { const x = x0 + len * back - 4 + i, h = prof((x - x0) / len); for (let k = 0; k < 4 - Math.abs(i - 3) * .6 + (f.shape === 'fan' ? 3 : 0); k++) P(x, cy - h - k, k % 2 ? F : mul(F, .75)) } for (let i = 0; i < 5; i++) { const x = x0 + len * .55 + i; P(x, cy + prof((x - x0) / len), F, 1, 3 - (i >> 1) + (f.shape === 'fan' ? 2 : 0)) }
      for (let i = 0; i < len; i++) { const u = (i + .5) / len, h = prof(u); for (let y = Math.round(-h); y <= Math.round(h); y++) P(x0 + i, cy + y, pat(x0 + i, cy + y, h ? y / h : 0, u)) }
      for (let i = 0; i < 5; i++) P(x0 + len * .36 + i, cy + 1 + i * .5, i % 2 ? F : mul(F, .7), 1, 3); P(x0 + len * .27, cy - 3, D, 1, 6); eye = [x0 + (f.shape === 'pike' ? 8 : len * .14 + 1), cy - Math.max(1, prof(.16) * .42)]; if (f.shape === 'whale') { eye = [x0 + 5, cy + 1]; P(x0 + 1, cy + 4, D, 11, 1) } else P(x0, cy + 1, D, f.shape === 'cat' ? 6 : 3, 1)
      if (f.shape === 'angler') { for (let i = 0; i < 8; i++) P(x0 + i, cy + 3 + (i % 2), '#f4ead8'); P(x0, cy + 5, '#140c18', 9, 1) } if (f.shape === 'puff') for (let a = 0; a < 12; a++) P(20 + Math.cos(a * .52) * 11.5 - 2, cy + Math.sin(a * .52) * 11, D)
      if (f.ex === 'fang') for (let i = 0; i < 4; i++) P(x0 + 1 + i * 2, cy + (i % 2 ? 2 : 0), '#ffffff'); if (f.ex === 'whisk') { for (let i = 0; i < 6; i++) { P(x0 + 1 - i * .4, cy + 3 + i, D); P(x0 + 4 - i * .2, cy + 4 + i, D) } } if (f.ex === 'spike') for (let i = 0; i < 5; i++) P(x0 + len * .3 + i * 3, cy - prof(.3 + i * 3 / len) - 3 - (i % 2), '#f4ead8', 1, 3)
      if (f.ex === 'ears') { P(x0 + 5, cy - 8, C, 2, 4); P(x0 + 9, cy - 8, C, 2, 4); for (const y of [2, 4]) P(x0 - 3, cy + y, '#f8e0c0', 4, 1) } if (f.ex === 'letter') { P(0, cy - 1, '#f3ead2', 6, 5); P(1, cy, '#b5412f', 1, 1); P(2, cy + 2, '#8a7a64', 3, 1) } if (f.ex === 'horn') { P(x0 + 4, cy - 8, '#f4ead8', 1, 5); P(x0 + 5, cy - 6, '#f4ead8', 1, 3) } if (f.ex === 'ice') for (const x of [8, 14, 20, 26]) P(x, cy + prof(.5), '#f0fcff', 2, 4)
      if (f.ex === 'crown') { const y = cy - prof(.2) - 4; P(x0 + 4, y + 2, '#e0b44c', 7, 2); for (const i of [0, 3, 6]) P(x0 + 4 + i, y, '#ffe9a0', 1, 3); P(x0 + 7, y + 2, '#cf3a3a') } if (f.ex === 'petal') for (const [x, y] of [[6, 4], [34, 3], [38, 20], [12, 22]]) P(x, y, '#ffd0e0', 2, 2)
    } else if (f.shape === 'eel') { for (let i = 0; i < 38; i++) { const y = cy + Math.sin(i * .28) * 5, w = i < 5 ? 2 + i * .5 : 4.4 * (1 - i / 60); for (let k = -w; k <= w; k++) P(3 + i, y + k, pat(3 + i, Math.round(y + k), k / w, i / 38)); if (i > 8 && i % 2) P(3 + i, y - w - 1, F, 1, 2) } eye = [6, cy + 1]; P(3, cy + 4, D, 3, 1); if (f.ex === 'horn') { P(7, 5, '#f4ead8', 1, 6); P(10, 6, '#f4ead8', 1, 5); for (let i = 0; i < 6; i++) P(2 - i * .3, cy + 4 + i, '#e0b44c') } if (f.ex === 'whisk') for (let i = 0; i < 5; i++) P(3 - i * .4, cy + 4 + i, D)
    } else if (f.shape === 'ray') { for (let x = -17; x <= 17; x++) { const h = 9 * Math.pow(1 - Math.abs(x) / 18, .8); for (let y = -h; y <= h * .8; y++) P(22 + x, 12 + y - Math.abs(x) * .12, pat(22 + x, Math.round(12 + y), y / (h + .1) * .55, .5)) } for (let i = 0; i < 9; i++) P(22 + Math.sin(i * .7) * 2, 18 + i, F, 1, 1); P(18, 7, '#14101a', 2, 2); P(25, 7, '#14101a', 2, 2); P(18, 7, '#ffffff'); P(25, 7, '#ffffff'); eye = null
    } else if (f.shape === 'squid') { for (let y = 0; y < 13; y++) { const w = 7 * Math.sqrt(Math.sin((y + 1) / 14 * Math.PI * .62)); for (let x = -w; x <= w; x++) P(22 + x, 2 + y, pat(22 + x, 2 + y, (x / w) * .4, .5)) } for (let i = -3; i <= 3; i++) for (let k = 0; k < 10 - Math.abs(i); k++) P(22 + i * 2 + Math.sin(k * .8 + i) * 1.4, 15 + k, k % 2 ? C : B); P(18, 11, '#14101a', 2, 2); P(25, 11, '#14101a', 2, 2); P(18, 11, '#ffffff'); P(25, 11, '#ffffff'); eye = null
    } else if (f.shape === 'horse') { for (let i = 0; i < 26; i++) { const a = i / 26, x = 22 + Math.sin(a * 5) * 5, y = 6 + i * .72, w = 3.6 * Math.sin(Math.PI * Math.min(1, .25 + a * .8)) + .6; for (let k = -w; k <= w; k++) P(x + k, y, pat(Math.round(x + k), Math.round(y), k / w * .5, a)); if (i % 3 === 0) P(x + w + 1, y, F, 2, 1) } P(13, 5, C, 9, 4); P(11, 6, D, 3, 2); P(19, 1, F, 4, 4); eye = [18, 5]
    } else if (f.shape === 'crab') { for (let y = 0; y < 9; y++) { const w = 10 * Math.sqrt(Math.sin((y + 1) / 11 * Math.PI)); for (let x = -w; x <= w; x++) P(22 + x, 9 + y, y < 3 ? L : y > 6 ? D : C) } for (const s of [-1, 1]) { P(22 + s * 14 - 2, 5, C, 5, 5); P(22 + s * 14, 4, '#1b1422', 1, 3); P(22 + s * 11 - 1, 10, C, 3, 2); for (let i = 0; i < 3; i++) P(22 + s * (7 + i * 3), 17 + i, D, 2, 4 - i); P(22 + s * 4 - 1, 5, '#14101a', 2, 2); P(22 + s * 4, 7, C, 1, 3) } P(14, 6, '#8a8f9c', 16, 4); P(16, 5, '#a8b0bc', 12, 1); eye = null
    } else if (f.shape === 'shrimp') { for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 1.15, x = 22 - Math.cos(a) * 11, y = 17 - Math.sin(a) * 10; for (let k = 0; k < 5 - i * .12; k++) P(x + Math.cos(a) * -k * .6, y + Math.sin(a) * k * .6, i % 4 < 2 ? C : B) } for (let i = 0; i < 12; i++) { P(11 - i * .6, 13 - i, F); P(13 - i * .3, 12 - i, F) } P(31, 17, F, 4, 3); eye = [12, 13]
    } else if (f.shape === 'star') { for (let a = 0; a < 5; a++) for (let k = 0; k < 12; k++) { const t = a * 1.2566 - 1.57, w = 4.4 - k * .34; P(22 + Math.cos(t) * k - w / 2, 14 + Math.sin(t) * k - w / 2, k < 5 ? B : k % 3 ? C : F, Math.ceil(w), Math.ceil(w)) } P(19, 12, '#14101a', 2, 2); P(24, 12, '#14101a', 2, 2); P(20, 16, '#c05a70', 4, 1); eye = null
    } else if (f.shape === 'school') { for (const [x, y] of [[4, 5], [18, 2], [30, 6], [9, 13], [23, 11], [34, 15], [3, 20], [17, 19], [28, 21]]) { P(x, y + 1, C, 7, 2); P(x + 1, y, L, 4, 1); P(x + 7, y, F, 2, 4); P(x + 1, y + 1, '#14101a') } eye = null }
    if (f.ex === 'lamp') { for (let i = 0; i < 9; i++) P(13 - i, 4 - Math.sin(i / 9 * Math.PI) * 3, D); P(3, 4, F, 3, 3); P(4, 5, '#ffffff'); P(2, 5, F); P(6, 5, F); P(4, 7, F) } if (f.ex === 'glow') for (const [x, y] of [[12, 13], [17, 15], [22, 13], [27, 14]]) if (S || f.shape === 'eel') P(x, y, '#ffffff', 1, 1); if (f.ex === 'fire') for (const [x, y, q] of [[14, 2, 3], [20, 0, 4], [27, 2, 3], [34, 5, 3]]) { P(x, y, '#ff8a2e', 2, q); P(x, y + 1, '#ffe08a', 1, q - 1) }
    if (eye) { P(eye[0], eye[1], '#ffffff', 3, 3); P(eye[0], eye[1] + 1, '#14101a', 2, 2); P(eye[0], eye[1] + 1, '#ffffff') }
  }
  return (cache[key] = hd(c, shadow))
}
// Чистовая отрисовка вдвое крупнее: объём телу (свет сверху, блик, тень снизу), чешуйчатый отлив,
// цветная обводка вместо чёрной и мягкая тень под рыбой. Неизвестные — тёмный силуэт с бликом
function hd(src, shadow) {
  const w = src.width, h = src.height, S = 2, W2 = w * S, H2 = h * S, s0 = src.getContext('2d').getImageData(0, 0, w, h).data
  const out = document.createElement('canvas'); out.width = W2; out.height = H2; const g = out.getContext('2d'), im = g.createImageData(W2, H2), d = im.data
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s0[(y * w + x) * 4 + 3] > 0, top = new Array(w).fill(-1), bot = new Array(w).fill(-1)
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (A(x, y)) { if (top[x] < 0) top[x] = y; bot[x] = y }
  const put = (X, Y, r, gg, b, a = 255) => { const i = (Y * W2 + X) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = a }
  for (let Y = 0; Y < H2; Y++) for (let X = 0; X < W2; X++) { const x = X >> 1, y = Y >> 1; if (!A(x, y)) continue; const i = (y * w + x) * 4; let r = s0[i], gg = s0[i + 1], b = s0[i + 2]
    const t0 = top[x], t1 = bot[x], t = t1 > t0 ? (Y / S - t0) / (t1 - t0 + .5) : .5
    let k = .82 + .34 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))); if (t > .82) k *= .86; if (t < .1) k *= .92
    if (!shadow && ((X + Y) & 3) === 0 && t > .2 && t < .75) k += .05
    if (shadow) { const v = 18 + 22 * Math.sin(Math.PI * t); put(X, Y, v * .55, v * .7, v + 14); if (t > .16 && t < .26) put(X, Y, 60, 74, 104); continue }
    r *= k; gg *= k; b *= k
    if (t > .16 && t < .3 && (r + gg + b) > 120) { const q = .32 * (1 - Math.abs(t - .23) / .07); r += (255 - r) * q; gg += (255 - gg) * q; b += (255 - b) * q }
    put(X, Y, Math.min(255, r), Math.min(255, gg), Math.min(255, b)) }
  // обводка: тёмная версия соседнего цвета
  const on = (X, Y) => X >= 0 && Y >= 0 && X < W2 && Y < H2 && d[(Y * W2 + X) * 4 + 3] === 255, edge = []
  for (let Y = 0; Y < H2; Y++) for (let X = 0; X < W2; X++) if (!on(X, Y)) { let n = null; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (on(X + ox, Y + oy)) { n = (Y + oy) * W2 + X + ox; break } if (n !== null) edge.push([X, Y, n]) }
  for (const [X, Y, n] of edge) { const i = n * 4; put(X, Y, d[i] * .28 + 6, d[i + 1] * .26 + 4, d[i + 2] * .3 + 10, 255) }
  // мягкая тень под рыбой
  const sh = document.createElement('canvas'); sh.width = W2; sh.height = H2; const sg = sh.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = W2; tmp.height = H2; tmp.getContext('2d').putImageData(im, 0, 0)
  if (!shadow) { const mk = sg.createImageData(W2, H2); for (let i = 3; i < d.length; i += 4) if (d[i]) { mk.data[i - 3] = 8; mk.data[i - 2] = 6; mk.data[i - 1] = 14; mk.data[i] = 255 } const mc = document.createElement('canvas'); mc.width = W2; mc.height = H2; mc.getContext('2d').putImageData(mk, 0, 0); sg.globalAlpha = .07; for (const [ox, oy] of [[1, 2], [2, 3], [0, 3], [1, 4], [2, 4], [1, 3]]) sg.drawImage(mc, ox, oy) }
  g.drawImage(sh, 0, 0); g.drawImage(tmp, 0, 0); return out
}
const mix = (a, b) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round((v + q[i]) / 2).toString(16).padStart(2, '0')).join('') }
function junk(id, P) {
  if (id === 'bones') { P(3, 8, '#e8e0cc', 9, 10); P(2, 11, '#e8e0cc', 2, 5); P(6, 10, '#140c18', 3, 3); P(3, 15, '#8a8474', 6, 1); P(12, 12, '#d8d0bc', 22, 2); for (let i = 0; i < 7; i++) P(14 + i * 3, 9 + (i > 4 ? 1 : 0), '#c8c0ac', 1, 8 - (i > 4 ? 2 : 0)); for (let i = 0; i < 6; i++) P(34 + i, 12 - i, '#e8e0cc', 1, 2 + i * 2) }
  if (id === 'bow') { for (let i = 0; i < 9; i++) { P(20 - i, 12 - i * .6, '#c8d0dc', 2, 2 + i * .8); P(23 + i, 12 - i * .6, '#c8d0dc', 2, 2 + i * .8) } P(20, 11, '#f0f4f8', 5, 5); P(18, 16, '#a8b0bc', 2, 6); P(25, 16, '#a8b0bc', 2, 6); P(21, 3, '#8affe8', 2, 8) }
  if (id === 'boot') { P(14, 3, '#6a4630', 9, 13); P(14, 3, '#8a6040', 3, 13); P(14, 14, '#6a4630', 17, 6); P(13, 20, '#2c1c14', 19, 2); P(14, 5, '#c9a45c', 9, 1); P(25, 16, '#4f8a4a', 3, 4) }
  if (id === 'bucket') { for (let y = 0; y < 15; y++) P(13 + y * .25, 6 + y, y % 5 === 1 ? '#4a4650' : '#8a8f9c', 18 - y * .5, 1); P(13, 5, '#c8ced8', 18, 2); P(19, 11, '#141018', 4, 4); for (let i = 0; i < 18; i++) P(13 + i, 5 - Math.sin(i / 18 * Math.PI) * 4, '#5a5460') }
  if (id === 'weed') for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.25; P(22 + Math.cos(a) * r * 1.4, 13 + Math.sin(a) * r, ['#3f6a3a', '#5a8a48', '#2f5030', '#7aa858'][i % 4], 2, 2) }
  if (id === 'wig') { P(13, 5, '#d8c8a8', 18, 9); P(11, 8, '#c8b48c', 5, 13); P(28, 8, '#c8b48c', 5, 13); for (let i = 0; i < 6; i++) { P(12, 9 + i * 2, '#a89068', 3, 1); P(29, 9 + i * 2, '#a89068', 3, 1); P(15 + i * 3, 6, '#f0e4c8', 1, 5) } P(20, 2, '#b04a3a', 5, 3) }
  if (id === 'spoon') { for (let i = 0; i < 22; i++) P(10 + i, 20 - i * .6, '#c8d0dc', 3, 2); P(28, 3, '#e8eef4', 9, 7); P(30, 4, '#a8b0bc', 5, 4) }
  if (id === 'edict') { P(11, 4, '#e8dcb8', 22, 17); P(9, 3, '#c8b88c', 26, 3); P(9, 20, '#c8b88c', 26, 3); for (const y of [8, 11, 14]) P(14, y, '#8a7a94', 12 + (y % 3) * 2, 1); P(25, 15, '#a82a3a', 5, 5) }
  if (id === 'doll') { P(18, 8, '#8a3a5a', 9, 10); P(15, 9, '#e0ad8a', 3, 7); P(27, 9, '#e0ad8a', 3, 7); P(19, 18, '#e0ad8a', 3, 5); P(23, 18, '#e0ad8a', 3, 5); P(20, 6, '#f3ead2', 5, 2); P(21, 10, '#e8dcc0', 3, 5) }
  if (id === 'helm') { P(13, 6, '#8a6a54', 18, 12); P(15, 4, '#a0806a', 14, 2); P(13, 11, '#141018', 14, 3); P(13, 18, '#5f4434', 7, 4); P(21, 3, '#c8502a', 3, 5); for (const [x, y] of [[16, 7], [26, 8], [22, 16], [28, 14]]) P(x, y, '#c8703a', 2, 1) }
}
