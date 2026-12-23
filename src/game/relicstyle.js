// Стиль реликвии «Ледяная Присяга» для всех вещей: свечение вещи, цепочка тёмных рун по клинку,
// светлые руны-строчки на одежде, искры на светлых местах; у значка — ореол и парящие осколки.
// Исходные рисунки автора не меняются: обработка делается при загрузке игры.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11
const ICE = [191, 232, 255]
const hue = ([r, g, b]) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (!d) return 0; const h = M === r ? (g - b) / d % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360 }

const pal0 = A => typeof A.pal === 'string' ? (A._p ||= Object.fromEntries(A.pal.match(/.{6}/g).map((c, i) => [String.fromCharCode(97 + i), '#' + c]))) : A.pal
// дерево, кожа и бурые тона не светятся — у них лёд
// цвет свечения вещи: самый яркий и насыщенный из часто встречающихся тонов, а у серых вещей — лёд, как у прототипа
export function tintOf(A) {
  const n = {}, R = typeof A.rows === 'string' ? A.rows.split('|') : A.rows; for (const r of R) for (const c of r) if (c !== '.' && pal0(A)[c]) n[c] = (n[c] || 0) + 1
  const pal = pal0(A)
  let best = null, bs = 0
  for (const [k, cnt] of Object.entries(n)) { const c = rgb(pal[k]), hi = Math.max(...c) / 255, sat = hi ? (Math.max(...c) - Math.min(...c)) / Math.max(...c) : 0; if (hi < .62 || sat < .36) continue; const hu = hue(c); if (hu > 14 && hu < 52 && hi < .92) continue; const s = sat * hi * hi * Math.sqrt(cnt); if (s > bs) { bs = s, best = c } }
  return best ? mixc(best, [255, 255, 255], .25) : ICE
}

// руны и искры внутри рисунка; размер рисунка не меняется, поэтому 3D-модели и одежда на герое не сдвигаются
export function relicPass(A, wear) {
  if (A.relic) return A
  const t = tintOf(A), h = A.rows.length, w = A.w, pal = { ...A.pal }, rows = A.rows.map(r => [...r])
  pal['0'] = hex(mixc(t, [14, 16, 28], .72)); pal['1'] = hex(mixc(t, [255, 255, 255], .72)); pal['2'] = hex(mixc(t, [255, 255, 255], .4)); pal['3'] = hex(mixc(t, [20, 22, 34], .45))
  // светлые тона тянутся к свечению: у клинка сильнее, у одежды слегка
  for (const k of Object.keys(A.pal)) { const c = rgb(A.pal[k]), l = lum(c); if (l > 95) pal[k] = hex(mixc(c, mixc(t, [255, 255, 255], .35), (wear ? .16 : .34) * Math.min(1, (l - 95) / 90))) }
  const on = (x, y) => (rows[y]?.[x] || '.') !== '.', L = (x, y) => on(x, y) ? lum(rgb(pal[rows[y][x]])) : 0
  const top = wear ? Math.round(h * .12) : 0, bot = wear ? Math.round(h * .78) : A.grip ? A.grip[1] - 3 : Math.round(h * .65)
  for (let y = top; y < bot; y++) {
    const runs = []; let s = -1
    for (let x = 0; x <= w; x++) { if (x < w && on(x, y)) { if (s < 0) s = x } else if (s >= 0) { runs.push([s, x - 1]); s = -1 } }
    for (const [a, b] of runs) {
      const W = b - a + 1, c = (a + b) >> 1, m = y % 6
      if (!wear) { // тёмная цепочка рун по середине клинка
        if (W >= 5 && L(c, y) > 85) { if (m === 0 || m === 1 || m === 4) rows[y][c] = '0'; if (m === 2) { if (W >= 7) { rows[y][c - 1] = '0'; rows[y][c + 1] = '0' } else rows[y][c] = '3' } }
        else if (W >= 3 && L(c, y) > 110 && y % 3 === 0) rows[y][c] = '3'
      } else if (W >= 9 && runs.length <= 2) { // светлая строчка рун по груди, у парных вещей — на каждой
        const k = y % 7; if (k === 1 || k === 2 || k === 4) rows[y][c] = '2'; if (k === 2 && W >= 13) { rows[y][c - 2] = '2'; rows[y][c + 2] = '2' }
      }
    }
  }
  // искры на светлых местах внутри вещи
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (!on(x, y) || !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1) || '0123'.includes(rows[y][x])) continue
    if (L(x, y) > 150 && (x * 31 + y * 17 + w) % (wear ? 23 : 13) === 0) rows[y][x] = '1'
  }
  return { ...A, pal, rows: rows.map(r => r.join('')), tint: hex(t), relic: 1 }
}

// ореол и осколки вокруг готового рисунка значка; t — холст с вещью, отдаёт холст больше на 2·P
export const PAD = 5
export function relicFrame(t, tint, seed = 0) {
  const w = t.width, h = t.height, W = w + PAD * 2, H = h + PAD * 2, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d'), D = t.getContext('2d').getImageData(0, 0, w, h).data, M = new Uint8Array(W * H)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[(y * w + x) * 4 + 3] > 100) M[(y + PAD) * W + x + PAD] = 1
  const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && M[Y * W + X] === 1) return true } return false }
  const T = rgb(tint), r1 = hex(mixc(T, [10, 12, 22], .18)), r2 = hex(mixc(T, [10, 12, 22], .5)), lt = hex(mixc(T, [255, 255, 255], .6))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (M[y * W + x]) continue
    if (near(x, y, 1)) { g.globalAlpha = .8; g.fillStyle = r1; g.fillRect(x, y, 1, 1); M[y * W + x] = 2 }
    else if (near(x, y, 2) && (x + y) % 2 === 0) { g.globalAlpha = .5; g.fillStyle = r2; g.fillRect(x, y, 1, 1) }
  }
  g.globalAlpha = 1; g.drawImage(t, PAD, PAD)
  // парящие осколки: ромбики и крестики рядом с вещью, но не вплотную
  let n = 0, q = (seed * 9301 + 49297) % 233280
  const rnd = () => (q = (q * 9301 + 49297) % 233280) / 233280
  for (let tries = 0; tries < 400 && n < 7; tries++) {
    const x = 2 + Math.floor(rnd() * (W - 4)), y = 2 + Math.floor(rnd() * (H - 4)), big = n % 2 === 0
    if (near(x, y, 2) || !near(x, y, big ? 7 : 5)) continue
    const pts = big ? [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [0, -2], [0, 2]] : [[0, 0], [0, -1], [0, 1]]
    g.fillStyle = lt; for (const [i, j] of pts) g.fillRect(x + i, y + j, 1, 1); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1)
    for (const [i, j] of pts) M[(y + j) * W + x + i] = 3; n++
  }
  return c
}
