// Пиксельные материалы для окон: дерево, пергамент, кожа. Рисуются кодом один раз.
const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((col, x, y, a = 1, b = 1) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, a, b) }, rng(w * 31 + h)); return `url(${c.toDataURL()})` }
const wood = (pal, dark, ph) => make(128, ph * 6, (R, r) => { for (let i = 0; i < 6; i++) { const y = i * ph, seam = 20 + r() * 90; R(pal[i % pal.length], 0, y, 128, ph); for (let k = 0; k < 26; k++) R(k % 3 ? '#00000022' : '#ffffff12', r() * 128, y + r() * ph, 6 + r() * 26, 1); if (r() < .6) { const x = r() * 110, q = y + 3 + r() * (ph - 9); R('#00000040', x, q, 6, 4); R('#00000050', x + 1, q + 1, 4, 2); R('#0000002a', x - 3, q + 1, 12, 1) } R('#ffffff1c', 0, y, 128, 1); R(dark, 0, y + ph - 1, 128, 1); R(dark, seam, y, 1, ph); R('#1a100c', seam - 3, y + 3, 1, 1); R('#1a100c', seam + 3, y + 3, 1, 1) } })
const paper = (c, s) => make(64, 64, (R, r) => { R(c, 0, 0, 64, 64); for (let i = 0; i < 90; i++) R(r() < .5 ? '#6b4a2014' : '#ffffff22', r() * 64, r() * 64, 1 + r() * 5, 1 + r() * 2); for (let i = 0; i < 3; i++) { const x = r() * 56, y = r() * 56; R(s, x, y, 6, 1); R(s, x - 1, y + 1, 1, 4); R(s, x + 6, y + 1, 1, 4); R(s, x, y + 5, 6, 1) } })
const leather = (c, s) => make(64, 64, (R, r) => { R(c, 0, 0, 64, 64); for (let i = 0; i < 230; i++) R(['#00000018', '#ffffff0e', '#00000026', '#ffb87810'][i % 4], r() * 64, r() * 64, 1 + r() * 3, 1 + r() * 2); for (let i = 0; i < 5; i++) { let x = r() * 64, y = r() * 64; for (let k = 0; k < 9; k++) { R(s, x, y); x += r() * 3 - 1; y += r() * 2 } } })
let done
export function skins() { // кладём текстуры в CSS-переменные
  if (done) return; done = 1; const s = document.documentElement.style
  s.setProperty('--wood', wood(['#7a5138', '#6f4931', '#835a3f', '#74503a'], '#3a2419', 16)); s.setProperty('--beam', wood(['#4b3023', '#54372a'], '#24160f', 12))
  s.setProperty('--paper0', paper('#ead9b0', '#a8834a2c')); s.setProperty('--paper1', paper('#e0c998', '#8a602e30')); s.setProperty('--paper2', paper('#efe3c4', '#a0784428'))
  s.setProperty('--hide', leather('#8a5433', '#0000002e')); s.setProperty('--hide2', leather('#a3683f', '#0000002a')); s.setProperty('--lining', leather('#3a2620', '#00000040'))
}
