// Причал справа от брода и царская цепь: отсюда начинается море
import { shade } from '../game/voxel.js'
export const PIER = [59, 62.2]
export function seaPier(W, at, clear, circ, lantern, r) {
  const [x, z] = PIER, a = at(x, z, 0, 1, false); clear(x, z + 4, 4.6); clear(x, z, 3); clear(68, 60, 3.4); clear(66, 50, 3)
  for (let i = -3.6; i <= 3.4; i += .42) a('leaf', 0, .06, i, 2.5, .12, .38, shade('#8a6040', .85 + r() * .3)); for (const s of [-1, 1]) for (const q of [-3.4, -.6, 2.4]) a('solid', s * 1.3, .4, q, .22, 1.2, .22, '#5a3a28')
  const b = at(x + 2.7, z - 2.6, .1, 1, false); b('leaf', 0, .2, 0, 1.5, .3, 3.6, '#7a4a30'); for (const s of [-1, 1]) b('leaf', s * .75, .46, 0, .14, .38, 3.6, '#a8794a'); b('leaf', 0, .46, 1.8, 1.3, .38, .16, '#8f5a3a'); b('leaf', 0, .46, -1.8, 1.1, .38, .16, '#8f5a3a'); b('solid', 0, .5, .4, 1.4, .08, .4, '#5a3a24'); b('solid', 0, 1.2, -1.7, .09, 1.6, .09, '#3a2a20'); b('glow', 0, 2, -1.7, .28, .36, .28, '#ffc46a')
  // две башни и цепь между ними
  for (const [X, Z] of [[68, 59.6], [66.4, 49.6]]) { const t = at(X, Z, 0, 1); t('leaf', 0, 1.3, 0, 1.7, 2.8, 1.7, '#6a6670'); t('leaf', 0, 2.9, 0, 2.1, .5, 2.1, '#827d8a'); t('leaf', 0, 3.6, 0, 1, .9, 1, '#c89a3a'); for (const q of [-.35, 0, .35]) t('leaf', q, 4.25, 0, .18, .5, .3, '#c89a3a'); t('glow', 0, 1.7, .88, .3, .5, .05, '#ff7a4a'); circ(X, Z, 1.1) }
  for (let i = 0; i <= 12; i++) { const k = i / 12, X = 68 + (66.4 - 68) * k, Z = 59 + (50.2 - 59) * k, y = 1.6 - Math.sin(k * Math.PI) * 1.75; if (y > -.1) at(X, Z, i % 2 ? .7 : 0, 1, false)('solid', 0, y, 0, .34, .3, .62, i % 2 ? '#3a3a42' : '#4c4c56') }
  lantern(W, x - 1.9, z + 3.6); W.triggers.push({ x, z: z - 2.6, r: 1.1, panel: 'seapier' }); W.labels.push({ x, y: 2.1, z: z - 1.6, text: 'Царская цепь', kind: 'door', far: 1 }); W.lights.push({ x: x + 2.7, y: 2, z: z - 4, color: '#ffc46a', power: 20, dist: 9 })
}
