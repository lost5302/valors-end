// Большая пиксельная надпись: буквы выложены «камнями», между словами лежит меч.
const G = {
  V: ['XX...XX', 'XX...XX', 'XX...XX', 'XX...XX', 'XX...XX', '.XX.XX.', '.XX.XX.', '..XXX..', '...X...'], A: ['..XXX..', '.XXXXX.', 'XX...XX', 'XX...XX', 'XX...XX', 'XXXXXXX', 'XXXXXXX', 'XX...XX', 'XX...XX'], L: ['XX....', 'XX....', 'XX....', 'XX....', 'XX....', 'XX....', 'XX....', 'XXXXXX', 'XXXXXX'],
  O: ['.XXXXX.', 'XXXXXXX', 'XX...XX', 'XX...XX', 'XX...XX', 'XX...XX', 'XX...XX', 'XXXXXXX', '.XXXXX.'], R: ['XXXXXX.', 'XXXXXXX', 'XX...XX', 'XX...XX', 'XXXXXX.', 'XXXXX..', 'XX.XX..', 'XX..XX.', 'XX...XX'], "'": ['XX', 'XX', '.X', 'X.', '..', '..', '..', '..', '..'], S: ['.XXXXX.', 'XXXXXXX', 'XX...XX', 'XX.....', '.XXXXX.', '.....XX', 'XX...XX', 'XXXXXXX', '.XXXXX.'],
  E: ['XXXXXX', 'XXXXXX', 'XX....', 'XX....', 'XXXXX.', 'XX....', 'XX....', 'XXXXXX', 'XXXXXX'], N: ['XX...XX', 'XXX..XX', 'XXX..XX', 'XXXX.XX', 'XX.XXXX', 'XX..XXX', 'XX..XXX', 'XX...XX', 'XX...XX'], D: ['XXXXX..', 'XXXXXX.', 'XX..XXX', 'XX...XX', 'XX...XX', 'XX...XX', 'XX..XXX', 'XXXXXX.', 'XXXXX..'],
}
let url
export function logo() {
  if (url) return url; const K = 4, W = 54, H = 31, on = new Map(), put = (t, y) => { const w = [...t].reduce((a, c) => a + G[c][0].length + 1, -1); let x = Math.round((W - w) / 2); for (const c of t) { G[c].forEach((r, j) => [...r].forEach((q, i) => q === 'X' && on.set((x + i) + ',' + (y + j), j))); x += G[c][0].length + 1 } }
  put("VALOR'S", 1); put('END', 19); const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'), R = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h) }, has = (x, y) => on.has(x + ',' + y)
  const each = f => on.forEach((j, k) => { const [x, y] = k.split(',').map(Number); f(x, y, j) }), face = ['#fff6d8', '#ffeaa8', '#ffd972', '#f7c04c', '#eda33a', '#e08534', '#cf6630', '#b94b2c', '#a03a2c']
  each((x, y) => R('#0d090f', x * K - 2, y * K - 2, K + 4, K + 9)); each((x, y) => { R('#4a1a22', x * K, y * K + K, K, 5); R('#6e2628', x * K, y * K + K, K, 2) })
  each((x, y, j) => { const n = ((x * 7 + y * 13) % 5) - 2; R(face[j], x * K, y * K, K, K); if (n === 2) R('#ffffff22', x * K, y * K, K, K); if (n === -2) R('#00000018', x * K, y * K, K, K); if (!has(x, y - 1)) R('#ffffffb0', x * K, y * K, K, 1); if (!has(x - 1, y)) R('#ffffff60', x * K, y * K, 1, K); if (!has(x + 1, y)) R('#00000040', x * K + K - 1, y * K, 1, K); if (!has(x, y + 1)) R('#00000050', x * K, y * K + K - 1, K, 1) })
  const y = 13.4 * K | 0, S = (f, x, dy, w, h) => R(f, x, y + dy, w, h); S('#0d090f', 2, -2, 18, 10); S('#0d090f', 16, -9, 9, 24); S('#0d090f', 22, -3, 180, 12); S('#0d090f', 200, -1, 8, 8); S('#0d090f', 206, 1, 6, 4) // клинок: контур, рукоять, гарда, лезвие
  S('#7a3a2a', 6, 0, 12, 6); for (let i = 7; i < 18; i += 3) S('#a8573a', i, 0, 1, 6); S('#f7c04c', 3, -1, 4, 8); S('#fff0b0', 3, -1, 4, 2); S('#e0a53c', 18, -7, 5, 20); S('#ffe9a0', 18, -7, 2, 20); S('#e2405f', 19, 1, 3, 4)
  S('#8794a4', 23, -1, 178, 8); S('#e8f1f6', 23, -1, 178, 2); S('#c3d0da', 23, 1, 178, 2); S('#5d6a7c', 23, 5, 178, 2); S('#c3d0da', 200, 1, 6, 4); S('#e8f1f6', 206, 2, 3, 2); for (let i = 40; i < 190; i += 24) S('#ff9a5a', i, 2, 8, 1)
  return (url = c.toDataURL())
}
