import { SIG } from './relics.js'
// Вся пиксельная графика рисуется кодом: никаких внешних картинок.
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k)))
  return '#' + ((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)
}
function outline(c, color = '#120c16') {
  const g = c.getContext('2d'), { width: w, height: h } = c, d = g.getImageData(0, 0, w, h).data
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0
  g.fillStyle = color
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1)
  return c
}

import { hasBig, bigIcon } from './itemart.js'
import { MATS, CLOAK } from './loot.js'
import { fishArt } from './fishart.js'
import { ART, RELIC_SKIP } from './uniques.js'
import { relicFrame } from './relicstyle.js'
import { FACE } from './arms.js'
import { OLD_BODY } from './wear.js'
export const RACE_LOOK = {
  human: { skin: '#e0ad8a', hair: '#2b2029', eye: '#39505c', cloak: '#2c2536', messy: 1 },
  elf: { skin: '#ecc9a6', hair: '#d8cfa6', eye: '#3f8f6d', cloak: '#234239', long: 1, ears: 1 },
  dwarf: { skin: '#d79a73', hair: '#a5482a', eye: '#4a3a2a', cloak: '#463227', beard: 1 },
  orc: { skin: '#7d9a55', hair: '#1d1a1c', eye: '#c9432f', cloak: '#3c2b2c', tusks: 1, mohawk: 1, ears: 1 },
  ash: { skin: '#8e8490', hair: '#efe6dc', eye: '#ff7a3c', cloak: '#35202a', horns: 1, long: 1 },
}
export const CLASS_TINT = { warrior: '#b5412f', rogue: '#6d8f45', mage: '#4f86c6', priest: '#d9c48a', ranger: '#4b9a7c' }

// ─── Портрет 32×32 для выбора расы и профиля ───
const portraits = {}
export function portrait(race, look) {
  const key = race + (look ? JSON.stringify(look) : '')
  if (portraits[key]) return portraits[key]
  const c = canvas(32, 32), g = c.getContext('2d'), L = { ...RACE_LOOK[race], ...look }
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
  const sk = L.skin, sd = shade(sk, .76), sl = shade(sk, 1.12), hr = L.hair, hl = shade(hr, 1.55), hd = shade(hr, .7)
  const ck = L.cloak, cl = shade(ck, 1.5), cd = shade(ck, .6)
  // плечи и плащ
  for (let i = 0; i < 8; i++) { const h = 9 + Math.min(6, i * 1.2) | 0; R(16 - h, 24 + i, h * 2, 1, ck); R(16 - h, 24 + i, 3, 1, cl); R(16 + h - 4, 24 + i, 4, 1, cd) }
  if (L.long) { R(6, 10, 4, 15, hr); R(22, 10, 4, 15, hd); R(7, 12, 1, 12, hl) }
  R(13, 21, 6, 4, sd) // шея
  // лицо
  R(10, 8, 12, 12, sk); R(11, 20, 10, 2, sk); R(13, 22, 6, 1, sd); R(10, 9, 2, 8, sl); R(20, 9, 2, 11, sd); R(19, 20, 2, 2, sd)
  if (L.ears) { R(7, 12, 3, 4, sk); R(5, 10, 2, 4, sk); R(4, 9, 1, 2, sk); R(22, 12, 3, 4, sd); R(25, 10, 2, 4, sd); R(27, 9, 1, 2, sd) }
  else { R(9, 13, 1, 3, sd); R(22, 13, 1, 3, sd) }
  // глаза, брови, нос, рот
  R(11, 14, 4, 2, '#f4efe6'); R(17, 14, 4, 2, '#f4efe6'); R(13, 14, 2, 2, L.eye); R(17, 14, 2, 2, L.eye); R(13, 14, 1, 1, '#16101a'); R(18, 14, 1, 1, '#16101a')
  R(11, 13, 4, 1, hd === '#000000' ? '#16101a' : shade(hr, .6)); R(17, 13, 4, 1, shade(hr, .6)); R(16, 15, 1, 3, sd); R(15, 18, 2, 1, sd); R(13, 20, 5, 1, shade(sk, .55))
  if (race === 'human' && !look) { R(20, 16, 1, 3, shade(sk, .6)) } // шрам
  if (L.tusks) { R(12, 18, 2, 3, '#f4ecd2'); R(18, 18, 2, 3, '#d8cfb0') }
  if (L.beard) { R(9, 17, 14, 5, hr); R(10, 22, 12, 5, hr); R(12, 27, 8, 3, hr); R(13, 18, 6, 1, sd); R(14, 20, 4, 1, shade(sk, .5)); R(12, 22, 1, 5, hl); R(16, 23, 1, 5, hl); R(19, 22, 1, 4, hd); R(14, 28, 4, 1, '#e0b44c') }
  // волосы
  if (L.mohawk) { R(13, 1, 6, 8, hr); R(14, 1, 1, 7, hl); R(12, 5, 1, 4, hr); R(10, 7, 12, 1, sd) }
  else {
    R(9, 5, 14, 5, hr); R(10, 4, 12, 1, hr); R(8, 7, 2, 6, hr); R(22, 7, 2, 6, hd); R(11, 5, 6, 1, hl)
    if (L.messy) {
      // взъерошенная шевелюра
      R(6, 5, 3, 2, hr); R(5, 8, 3, 2, hr); R(6, 11, 3, 2, hr); R(9, 2, 3, 3, hr); R(8, 1, 2, 2, hr); R(13, 1, 3, 3, hr); R(14, 0, 2, 1, hr); R(18, 1, 3, 3, hr); R(20, 0, 2, 2, hr); R(22, 3, 3, 3, hr); R(24, 2, 2, 2, hr); R(24, 7, 3, 2, hd); R(23, 11, 3, 2, hd)
      R(10, 10, 3, 2, hr); R(11, 12, 1, 1, hr); R(14, 10, 2, 1, hr); R(17, 10, 4, 2, hr); R(19, 12, 1, 1, hr)
      R(10, 3, 1, 4, hl); R(14, 2, 1, 4, hl); R(19, 2, 1, 4, hl); R(7, 9, 2, 1, hl); R(12, 8, 4, 1, hl); R(18, 8, 3, 1, hl)
    } else { R(10, 10, 4, 1, hr); R(18, 10, 4, 1, hr); R(13, 7, 1, 2, hd) }
  }
  if (L.horns) { R(6, 4, 4, 4, '#3a2b33'); R(4, 1, 3, 5, '#584650'); R(5, 0, 2, 1, '#7a6570'); R(22, 4, 4, 4, '#2c2027'); R(25, 1, 3, 5, '#463840'); R(25, 0, 2, 1, '#7a6570'); R(20, 17, 1, 3, '#ff7a3c'); R(11, 18, 1, 2, '#ff7a3c') }
  // поднятый воротник плаща
  if (!L.beard) { R(6, 20, 5, 7, cl); R(7, 19, 3, 1, cl); R(8, 21, 3, 6, ck); R(21, 20, 5, 7, ck); R(22, 19, 3, 1, ck); R(21, 21, 2, 6, cd); R(11, 25, 10, 2, cd); R(14, 25, 4, 2, '#c79a48'); R(15, 25, 1, 1, '#fff0b8') }
  else { R(5, 22, 4, 5, cl); R(23, 22, 4, 5, ck) }
  return (portraits[key] = outline(c))
}

// ─── Иконки предметов 16×16 ───
const I = {
  sword: ['.............ss.', '............swb.', '...........swb..', '..........swb...', '.........swb....', '........swb.....', '.......swb......', '......swb.......', '..g..swb........', '..ggswb.........', '...ggb..........', '...kgg..........', '..kk.gg.........', '.kk.............', 'gk..............', '................'],
  axe: ['................', '......ss........', '....sswwb..k....', '...swwwwbbkk....', '..swwwwwbkk.....', '..swwwwbkkb.....', '..bwwwbkkwwb....', '...bbbkk.wwb....', '.....kk..bb.....', '....kk..........', '...kk...........', '..kk............', '.kk.............', 'kk..............', '................', '................'],
  dagger: ['................', '................', '...........ss...', '..........swb...', '.........swb....', '........swb.....', '.......swb......', '....g.swb.......', '....ggwb........', '.....gg.........', '....kkgg........', '...kk..g........', '..gk............', '................', '................', '................'],
  staff: ['...........ttt..', '..........tcct..', '.........ktcct..', '.........kktt...', '........kk......', '.......kk.......', '......kk........', '......k.........', '.....kk.........', '....kk..........', '...kk...........', '..kk............', '.kk.............', '.k..............', '................', '................'],
  mace: ['................', '.........bsbs...', '........sswwsb..', '.......bswwwbs..', '........swwbbb..', '.......bsbbbs...', '........bskb....', '.......kk.......', '......kk........', '.....kk.........', '....kk..........', '...kk...........', '..gk............', '..g.............', '................', '................'],
  bow: ['................', '....kkkk........', '..kk...wkk......', '.......w..k.....', '......w....k....', '......w....k....', '.....w......k...', '.....w......k...', '....w.......k...', '....w......k....', '...w.......k....', '...w......k.....', '..wkk...kk......', '....kkkk........', '................', '................'],
  armor: ['................', '..ss......ss....', '.swws....swwb...', '.swwwssssswwb...', '.swwwwwwwwwbb...', '..bwwwwwwwbb....', '...swwwwwwb.....', '...swggggwb.....', '...swwwwwwb.....', '...swwwwwwb.....', '...sggggggb.....', '...swwwwwwb.....', '...swwbbwwb.....', '...bbb..bbb.....', '................', '................'],
  robe: ['................', '....tt..tt......', '...tccttcct.....', '..tcccccccct....', '.tccctccctcct...', '.tct.tcct.tct...', '.tt..tcct..tt...', '.....gggg.......', '....tcccct......', '....tcctct......', '...tcccctct.....', '...tccccctt.....', '..tccccccctt....', '..tttttttttt....', '................', '................'],
  amulet: ['................', '...gg....gg.....', '..g........g....', '..g........g....', '..g........g....', '...g......g.....', '....g....g......', '.....g..g.......', '.....gggg.......', '....gtccg.......', '....gtttg.......', '....gttcg.......', '.....ggg........', '................', '................', '................'],
  hpot: ['................', '......kk........', '......kk........', '.....wwww.......', '......ww........', '.....w..w.......', '....wrrrrw......', '...wrrrrrrw.....', '...wrfrrrrw.....', '...wrfrrrrw.....', '...wrrrrrrw.....', '....wrrrrw......', '.....wwww.......', '................', '................', '................'],
  mpot: ['................', '......kk........', '......kk........', '.....wwww.......', '......ww........', '.....w..w.......', '....wuuuuw......', '...wuuuuuuw.....', '...wucuuuuw.....', '...wucuuuuw.....', '...wuuuuuuw.....', '....wuuuuw......', '.....wwww.......', '................', '................', '................'],
  key: ['................', '....ggg.........', '...g...g........', '...g...g........', '...g...g........', '....ggg.........', '.....g..........', '.....g..........', '.....g..........', '.....ggg........', '.....g..........', '.....gg.........', '.....ggg........', '................', '................', '................'],
}
const IP = { s: '#c3ccd3', w: '#eef2f4', b: '#79848f', g: '#e0b44c', k: '#7a5233', r: '#cf3a3a', f: '#ff9c8a', u: '#3f74c9' }
// Иконки меню и характеристик, нарисованные прямоугольниками
const DRAW = {
  rod: R => { for (let i = 0; i < 12; i++) R(2 + i, 13 - i, 2, 2, i < 4 ? '#5a3a24' : '#a06a3a'); R(13, 2, 1, 8, '#d8e4ec'); R(12, 10, 3, 2, '#e0402e'); R(12, 12, 3, 1, '#f4ecd8'); R(5, 10, 3, 3, '#e9bd58'); R(6, 11, 1, 1, '#8a6a28') },
  map: R => { R(1, 3, 14, 10, '#d8bf8c'); R(1, 3, 14, 1, '#f0dcae'); R(1, 12, 14, 1, '#a88c58'); R(5, 3, 1, 10, '#b89c68'); R(10, 3, 1, 10, '#b89c68'); R(2, 6, 3, 2, '#5a9a5a'); R(7, 8, 3, 2, '#5a9a5a'); R(3, 9, 1, 1, '#7a5638'); R(5, 10, 1, 1, '#7a5638'); R(7, 6, 1, 1, '#7a5638'); R(9, 5, 1, 1, '#7a5638'); R(11, 5, 1, 1, '#c8202c'); R(13, 5, 1, 1, '#c8202c'); R(12, 6, 1, 1, '#c8202c'); R(11, 7, 1, 1, '#c8202c'); R(13, 7, 1, 1, '#c8202c') },
  book: R => { R(2, 2, 12, 12, '#7a2f2b'); R(2, 2, 2, 12, '#5a1f1e'); R(4, 12, 10, 2, '#f3ead2'); R(4, 13, 10, 1, '#c9b99a'); R(6, 4, 6, 6, '#8f3a34'); R(8, 5, 2, 4, '#e9bd58'); R(7, 6, 4, 2, '#e9bd58'); R(12, 2, 2, 2, '#e9bd58'); R(12, 10, 2, 2, '#e9bd58'); R(10, 13, 1, 3, '#cf3a3a') },
  pack: R => { R(5, 1, 6, 2, '#5f3a24'); R(6, 2, 4, 1, '#0000'); R(3, 3, 10, 12, '#8a5633'); R(3, 3, 2, 12, '#a86c40'); R(12, 3, 1, 12, '#5f3a24'); R(2, 4, 12, 5, '#9c633b'); R(2, 4, 12, 1, '#bd8050'); R(2, 8, 12, 1, '#6a4028'); R(5, 10, 6, 4, '#7a4a2c'); R(5, 10, 6, 1, '#b5764a'); R(4, 6, 2, 5, '#5f3a24'); R(10, 6, 2, 5, '#5f3a24'); R(4, 9, 2, 2, '#e9bd58'); R(10, 9, 2, 2, '#e9bd58'); R(1, 10, 1, 4, '#6a4028'); R(14, 10, 1, 4, '#6a4028') },
  chat: R => { R(1, 2, 14, 9, '#eee3cd'); R(2, 1, 12, 1, '#eee3cd'); R(2, 11, 12, 1, '#c9b99a'); R(4, 12, 4, 1, '#c9b99a'); R(4, 13, 2, 1, '#c9b99a'); R(4, 5, 2, 2, '#4a3a52'); R(7, 5, 2, 2, '#4a3a52'); R(10, 5, 2, 2, '#4a3a52') },
  str: R => { R(3, 4, 10, 8, '#e0ad8a'); for (let i = 0; i < 4; i++) R(3 + i * 2.5 | 0, 3, 2, 6, i % 2 ? '#d09a76' : '#ecc09c'); R(12, 6, 2, 5, '#c98f6c'); R(5, 12, 7, 3, '#8f2f35'); R(5, 12, 7, 1, '#b5412f'); R(3, 9, 9, 1, '#b07a58') },
  dex: R => { R(5, 2, 5, 8, '#7a5233'); R(5, 2, 2, 8, '#96683f'); R(5, 9, 9, 4, '#7a5233'); R(5, 13, 10, 1, '#3f2a1c'); R(5, 4, 5, 1, '#e9bd58'); R(0, 4, 4, 1, '#d8f0ff'); R(1, 7, 3, 1, '#d8f0ff'); R(0, 10, 4, 1, '#d8f0ff'); R(11, 9, 2, 1, '#96683f') },
  con: R => { R(2, 3, 5, 5, '#cf3a3a'); R(9, 3, 5, 5, '#cf3a3a'); R(3, 2, 3, 1, '#e2605a'); R(10, 2, 3, 1, '#cf3a3a'); R(6, 4, 4, 6, '#cf3a3a'); R(3, 8, 10, 2, '#b53030'); R(4, 10, 8, 2, '#9c2626'); R(6, 12, 4, 1, '#832020'); R(7, 13, 2, 1, '#832020'); R(3, 4, 2, 2, '#ffb0a0') },
  int: R => { R(2, 3, 12, 10, '#3f5fa8'); R(2, 3, 2, 10, '#2b4380'); R(5, 4, 8, 8, '#eee3cd'); R(5, 12, 9, 1, '#cbb98f'); for (const y of [5, 7, 9]) R(6, y, 6, 1, '#8a7a64'); R(10, 1, 2, 5, '#cf3a3a'); R(7, 6, 2, 3, '#7fd0ff') },
  wis: R => { R(4, 4, 8, 8, '#f2ece2'); R(2, 6, 12, 4, '#f2ece2'); R(1, 7, 14, 2, '#d8cdbb'); R(5, 5, 6, 6, '#62b79c'); R(7, 7, 2, 2, '#16101a'); R(6, 5, 2, 2, '#c8f5e4'); R(7, 1, 2, 2, '#e9bd58'); R(3, 2, 1, 2, '#e9bd58'); R(12, 2, 1, 2, '#e9bd58') },
  cha: R => { R(2, 4, 12, 3, '#e9bd58'); for (const x of [2, 7, 12]) R(x, 2, 2, 3, '#e9bd58'); R(2, 7, 12, 4, '#d0a040'); R(2, 11, 12, 2, '#b08030'); R(7, 8, 2, 2, '#cf3a3a'); R(3, 8, 2, 2, '#62b79c'); R(11, 8, 2, 2, '#62b79c'); R(3, 4, 4, 1, '#fff0a8') },
  shield: R => { R(2, 2, 12, 7, '#4f78b8'); R(3, 9, 10, 2, '#4f78b8'); R(5, 11, 6, 2, '#44689f'); R(7, 13, 2, 1, '#44689f'); R(7, 2, 2, 11, '#e9bd58'); R(2, 5, 12, 2, '#e9bd58'); R(2, 2, 2, 5, '#7aa0d8') },
  boot: R => { R(5, 2, 5, 8, '#7a5233'); R(5, 9, 9, 4, '#8a6040'); R(5, 13, 10, 1, '#3f2a1c'); R(5, 4, 5, 1, '#e9bd58'); R(1, 5, 3, 1, '#d8f0ff'); R(0, 8, 4, 1, '#d8f0ff') },
  star: R => { R(7, 1, 2, 14, '#ffd65a'); R(1, 6, 14, 3, '#ffd65a'); R(4, 4, 8, 8, '#ffd65a'); R(6, 6, 4, 4, '#fff6cf'); R(3, 11, 2, 2, '#e9a93a'); R(11, 11, 2, 2, '#e9a93a') },
  d20: R => { R(5, 1, 6, 1, '#b5412f'); R(3, 2, 10, 11, '#b5412f'); R(2, 4, 12, 7, '#b5412f'); R(5, 13, 6, 1, '#7a2530'); R(4, 5, 8, 6, '#cf5a48'); R(5, 6, 2, 1, '#fbeeda'); R(6, 7, 1, 1, '#fbeeda'); R(5, 8, 1, 2, '#fbeeda'); R(5, 9, 2, 1, '#fbeeda'); R(8, 6, 3, 4, '#fbeeda'); R(9, 7, 1, 2, '#cf5a48') },
  up: R => { R(7, 2, 2, 2, '#ffe9a0'); R(5, 4, 6, 2, '#ffd65a'); R(3, 6, 10, 2, '#e9bd58'); R(6, 8, 4, 6, '#d0a040'); R(6, 8, 1, 6, '#ffd65a') },
}
// Иконки приёмов: рисуются линиями толщиной в пиксель
const Ln = (R, x, y, u, v, c, w = 2) => { const n = Math.max(Math.abs(u - x), Math.abs(v - y)) || 1; for (let i = 0; i <= n; i++) R(Math.round(x + (u - x) * i / n), Math.round(y + (v - y) * i / n), w, w, c) }
const Arc = (R, x, y, r0, a, b, c, w = 2) => { for (let t = a; t <= b; t += .12) R(Math.round(x + Math.cos(t) * r0), Math.round(y + Math.sin(t) * r0), w, w, c) }
const Ball = (R, x, y, q, c) => { for (let j = -q; j <= q; j++) { const w = Math.floor(Math.sqrt(q * q - j * j + .5)); R(x - w, y + j, w * 2 + 1, 1, c) } }
Object.assign(DRAW, {
  spin: R => { Arc(R, 7, 7, 5, .6, 5.6, '#eef2f4'); Arc(R, 7, 7, 5, 4.2, 5.6, '#ffd65a'); R(11, 1, 4, 2, '#ffd65a'); R(12, 3, 3, 2, '#ffd65a'); R(6, 6, 4, 4, '#e2603f') },
  eye: R => { R(3, 5, 10, 6, '#f2ece2'); R(1, 7, 14, 2, '#f2ece2'); R(6, 5, 4, 6, '#3f7fd0'); R(7, 7, 2, 2, '#16101a'); R(6, 5, 2, 2, '#bfe0ff'); R(7, 1, 2, 2, '#ffd65a'); R(7, 13, 2, 2, '#ffd65a') },
  fist: R => { R(4, 4, 9, 8, '#e0ad8a'); for (let i = 0; i < 3; i++) R(4 + i * 3, 4, 1, 4, '#a87a5a'); R(4, 9, 9, 1, '#c98f6c'); R(5, 12, 7, 3, '#8f2f35'); R(1, 2, 2, 2, '#ffd65a'); R(13, 1, 2, 2, '#ffd65a'); R(7, 0, 2, 3, '#ffd65a') },
  cleave: R => { Arc(R, 2, 14, 11, -1.5, -.1, '#ff9a6a', 3); Arc(R, 2, 14, 8, -1.4, -.2, '#ffe0c0'); R(1, 12, 3, 3, '#7a5233') },
  horn: R => { Ln(R, 2, 12, 9, 7, '#d8cfc0', 3); Ln(R, 9, 7, 12, 3, '#f0e6d0', 4); R(2, 11, 3, 4, '#e9bd58'); R(14, 9, 1, 2, '#ffd65a'); R(12, 11, 2, 1, '#ffd65a') },
  quake: R => { R(0, 11, 16, 4, '#6a5a52'); R(0, 11, 16, 1, '#a89080'); Ln(R, 8, 10, 6, 15, '#ff8a2e'); Ln(R, 8, 10, 11, 14, '#ffd65a', 1); R(6, 1, 5, 6, '#c3ccd3'); R(7, 7, 3, 3, '#7a5233'); R(1, 7, 3, 3, '#8a7868'); R(13, 6, 2, 3, '#8a7868') },
  whirl: R => { Arc(R, 7, 7, 6, 0, 4.4, '#eef2f4'); Arc(R, 7, 7, 4, 2, 6.2, '#ffd0a0'); Arc(R, 7, 7, 2, 0, 5, '#ff9a6a', 1); R(12, 5, 3, 3, '#ffffff') },
  sand: R => { for (const [x, y] of [[3, 3], [7, 2], [11, 4], [5, 6], [9, 7], [13, 8], [2, 9], [6, 10], [10, 11], [4, 13], [8, 13], [12, 13]]) R(x, y, 2, 2, (x + y) % 3 ? '#d8c08a' : '#f0e0b0'); R(0, 6, 3, 3, '#8a7a50') },
  knife: R => { Ln(R, 14, 1, 6, 9, '#eef2f4', 2); Ln(R, 13, 3, 7, 9, '#9aa8b4', 1); R(4, 8, 4, 4, '#e0b44c'); Ln(R, 4, 11, 1, 14, '#7a5233', 2); R(0, 3, 4, 1, '#bfe0ff'); R(2, 6, 3, 1, '#bfe0ff') },
  back: R => { R(3, 3, 8, 12, '#3a3048'); R(5, 0, 4, 4, '#3a3048'); Ln(R, 15, 3, 8, 8, '#eef2f4', 2); R(7, 7, 3, 3, '#e2304a'); R(7, 10, 1, 4, '#c8203a') },
  venom: R => { R(7, 1, 2, 3, '#8be05a'); R(5, 4, 6, 3, '#8be05a'); Ball(R, 8, 10, 4, '#7fd03a'); R(6, 8, 2, 2, '#e0ffb0'); R(2, 12, 2, 2, '#5a8a2c'); R(13, 6, 2, 2, '#5a8a2c') },
  smoke: R => { Ball(R, 5, 10, 4, '#5a5068'); Ball(R, 11, 10, 3, '#4a4258'); Ball(R, 8, 5, 4, '#7a6f88'); R(6, 4, 2, 2, '#e8e0f4'); R(9, 4, 2, 2, '#e8e0f4') },
  blood: R => { R(7, 1, 2, 3, '#e2304a'); R(6, 4, 4, 2, '#e2304a'); Ball(R, 8, 9, 4, '#c8203a'); R(5, 8, 2, 3, '#ff8a9a'); Ln(R, 1, 3, 4, 14, '#eef2f4', 1) },
  skull: R => { R(3, 2, 10, 8, '#e8e0d0'); R(5, 10, 6, 3, '#e8e0d0'); R(4, 5, 3, 3, '#3a1a4a'); R(9, 5, 3, 3, '#3a1a4a'); R(5, 6, 1, 1, '#c173e0'); R(10, 6, 1, 1, '#c173e0'); R(7, 8, 2, 2, '#8a8069'); R(6, 12, 1, 1, '#3a1a4a'); R(9, 12, 1, 1, '#3a1a4a') },
  spark: R => { R(7, 0, 2, 16, '#ffd65a'); R(0, 7, 16, 2, '#ffd65a'); R(5, 5, 6, 6, '#ff9a3a'); R(6, 6, 4, 4, '#fff6cf'); R(3, 3, 2, 2, '#ff8a2e'); R(11, 11, 2, 2, '#ff8a2e'); R(11, 3, 2, 2, '#ff8a2e'); R(3, 11, 2, 2, '#ff8a2e') },
  ice: R => { Ln(R, 8, 0, 8, 15, '#8fd8f5', 1); for (const [a, b, c, d] of [[1, 3, 14, 12], [14, 3, 1, 12]]) Ln(R, a, b, c, d, '#bfeaff', 1); R(6, 6, 5, 4, '#ffffff'); for (const [x, y] of [[6, 2], [10, 2], [6, 13], [10, 13]]) R(x, y, 1, 1, '#e8fbff') },
  bolt: R => { Ln(R, 10, 0, 5, 7, '#d8c8ff', 3); R(5, 7, 7, 2, '#ffffff'); Ln(R, 10, 8, 4, 15, '#b8a0ff', 2) },
  arcane: R => { for (const [x, y] of [[2, 10], [6, 6], [10, 2]]) { Ln(R, x - 2, y + 3, x + 2, y, '#8a4fa8', 1); R(x + 1, y - 1, 4, 4, '#c173e0'); R(x + 2, y, 2, 2, '#f7e0ff') } },
  fire: R => { R(7, 0, 2, 3, '#e8512a'); R(5, 3, 6, 4, '#e8512a'); Ball(R, 8, 10, 5, '#e8512a'); Ball(R, 8, 11, 3, '#ffa13d'); R(7, 10, 3, 4, '#fff0a8'); R(3, 5, 2, 3, '#e8512a') },
  cage: R => { for (const x of [2, 6, 10, 13]) R(x, 1, 1, 14, '#8fd8f5'); R(1, 1, 14, 2, '#e8fbff'); R(1, 13, 14, 2, '#e8fbff'); Ball(R, 8, 8, 2, '#5ab8e8') },
  siphon: R => { Ball(R, 5, 5, 4, '#4a7fcd'); R(3, 3, 2, 2, '#bfe0ff'); Ln(R, 8, 8, 14, 13, '#8fb8ff', 2); R(12, 9, 3, 2, '#bfe0ff'); R(9, 13, 3, 2, '#bfe0ff') },
  meteor: R => { Ball(R, 5, 10, 4, '#5a3a3a'); Ball(R, 5, 10, 2, '#ff8a2e'); Ln(R, 8, 7, 14, 1, '#ff8a2e', 2); Ln(R, 5, 5, 9, 1, '#ffd65a', 1); Ln(R, 10, 10, 14, 6, '#ffd65a', 1) },
  storm: R => { Ball(R, 5, 4, 3, '#6a6f88'); Ball(R, 10, 4, 3, '#8a90a8'); R(2, 5, 12, 2, '#6a6f88'); for (const x of [3, 7, 11]) { Ln(R, x + 1, 8, x, 11, '#ffe27a', 1); Ln(R, x + 1, 11, x, 15, '#ffe27a', 1) } },
  hands: R => { R(3, 6, 4, 8, '#e0ad8a'); R(9, 6, 4, 8, '#e0ad8a'); R(4, 3, 2, 4, '#e0ad8a'); R(10, 3, 2, 4, '#e0ad8a'); R(7, 1, 2, 5, '#9fffd0'); R(5, 2, 6, 2, '#9fffd0') },
  sun: R => { Ball(R, 8, 8, 4, '#ffd65a'); R(6, 6, 3, 3, '#fff6cf'); for (const [x, y] of [[7, 0], [7, 14], [0, 7], [14, 7], [2, 2], [12, 2], [2, 12], [12, 12]]) R(x, y, 2, 2, '#ffb04a') },
  judge: R => { Arc(R, 7, 7, 6, 0, 6.3, '#ffe08a', 1); R(7, 0, 2, 5, '#ffe08a'); R(7, 11, 2, 5, '#ffe08a'); R(0, 7, 5, 2, '#ffe08a'); R(11, 7, 5, 2, '#ffe08a'); R(6, 6, 4, 4, '#e2405f') },
  wrath: R => { R(5, 0, 6, 12, '#fff6cf'); R(6, 0, 4, 14, '#ffffff'); R(3, 11, 10, 3, '#ffd65a'); R(1, 13, 14, 2, '#ffb04a'); R(2, 4, 2, 4, '#ffe9a0'); R(12, 4, 2, 4, '#ffe9a0') },
  arrows: R => { for (const y of [3, 9]) { Ln(R, 1, y + 3, 11, y, '#c9a26a', 1); R(11, y - 2, 4, 3, '#eef2f4'); R(0, y + 2, 3, 3, '#9ad0b8') } },
  leaf: R => { Ball(R, 9, 6, 5, '#4f8a48'); R(3, 8, 5, 5, '#4f8a48'); Ln(R, 1, 14, 12, 3, '#bfe08a', 1); R(9, 3, 3, 2, '#8fc05a') },
  heart: R => { DRAW.con(R); Ln(R, 1, 14, 13, 2, '#eef2f4', 1); R(12, 1, 3, 3, '#eef2f4') },
  // d20 в мастерскую кубика: шестиугольник, грань с двадцаткой
  d20: R => { for (let j = 0; j < 14; j++) { const w = j < 4 ? 4 + j * 2 : j > 9 ? 4 + (13 - j) * 2 : 12; R(8 - w / 2, 1 + j, w, 1, '#8f2f35') } for (let j = 0; j < 7; j++) R(8 - j, 4 + j, j * 2, 1, '#b84a4a'); R(4, 11, 8, 1, '#5d1a22'); R(6, 7, 1, 3, '#fbeeda'); R(6, 7, 2, 1, '#fbeeda'); R(7, 8, 1, 1, '#fbeeda'); R(9, 7, 2, 3, '#fbeeda'); R(10, 8, 0, 1, '#b84a4a'); R(8, 1, 1, 1, '#ffd86a') },
  // меню игры: щит-плашка с тремя золотыми полосами
  menu: R => { R(2, 1, 12, 13, '#5a3320'); R(3, 2, 10, 11, '#8a5633'); R(3, 2, 10, 1, '#b5764a'); R(2, 14, 12, 1, '#3a2014'); R(4, 14, 8, 1, '#5a3320'); R(6, 15, 4, 1, '#3a2014'); for (const y of [4, 7, 10]) { R(5, y, 6, 2, '#e9bd58'); R(5, y + 1, 6, 1, '#b8862c') } R(2, 1, 1, 1, '#e9bd58'); R(13, 1, 1, 1, '#e9bd58') },
  // продолжить: костёр
  fire2: R => { R(2, 13, 12, 2, '#5a3320'); R(3, 12, 4, 1, '#7a4a2c'); R(9, 12, 4, 1, '#7a4a2c'); R(5, 5, 6, 8, '#e0602a'); R(4, 8, 8, 5, '#e0602a'); R(6, 3, 3, 3, '#e0602a'); R(6, 7, 4, 6, '#ffb040'); R(7, 5, 2, 3, '#ffb040'); R(7, 9, 2, 4, '#fff0a0'); R(10, 4, 1, 1, '#ffd060'); R(4, 6, 1, 1, '#ffd060') },
  // что нового: свиток с красной печатью
  scroll: R => { R(3, 2, 10, 12, '#efe2c0'); R(2, 1, 12, 2, '#c9a870'); R(2, 13, 12, 2, '#c9a870'); R(2, 1, 1, 2, '#9a7a48'); R(13, 13, 1, 2, '#9a7a48'); for (const y of [4, 6, 8]) R(5, y, 6, 1, '#8a7458'); R(5, 10, 3, 1, '#8a7458'); R(9, 9, 4, 4, '#b8302a'); R(10, 10, 2, 2, '#e05a4a') },
  // настройки: шестерня
  gear: R => { R(6, 1, 4, 14, '#8a8e98'); R(1, 6, 14, 4, '#8a8e98'); R(3, 3, 10, 10, '#a8acb6'); R(2, 2, 3, 3, '#8a8e98'); R(11, 2, 3, 3, '#8a8e98'); R(2, 11, 3, 3, '#8a8e98'); R(11, 11, 3, 3, '#8a8e98'); R(3, 3, 10, 1, '#c8ccd4'); R(6, 6, 4, 4, '#3a3440'); R(7, 7, 2, 2, '#e9bd58') },
  // главное меню: дверь с аркой
  door: R => { R(3, 3, 10, 12, '#3a2a20'); R(4, 1, 8, 2, '#3a2a20'); R(4, 3, 8, 12, '#8a5633'); R(5, 2, 6, 1, '#8a5633'); R(4, 3, 8, 1, '#b5764a'); R(7, 3, 1, 12, '#6a4028'); R(4, 7, 8, 1, '#6a4028'); R(4, 11, 8, 1, '#6a4028'); R(10, 8, 1, 2, '#e9bd58'); R(2, 15, 12, 1, '#5a5a62') },
  // выход из аккаунта: ключ
  key: R => { Ball(R, 5, 6, 4, '#e9bd58'); R(4, 5, 2, 2, '#5a3a14'); R(8, 6, 7, 2, '#e9bd58'); R(12, 8, 1, 3, '#e9bd58'); R(14, 8, 1, 2, '#e9bd58'); R(8, 6, 7, 1, '#fff0a0') },
  sky: R => { Ball(R, 8, 8, 7, '#1b2348'); for (const [x, y, w] of [[4, 4, 2], [11, 5, 1], [6, 10, 1], [10, 11, 2], [8, 2, 1]]) R(x, y, w, w, '#ffffff'); R(7, 5, 2, 6, '#ffe9a0'); R(5, 7, 6, 2, '#ffe9a0'); R(7, 7, 2, 2, '#ffffff') },
})
const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('') }
export const RARITY_COLOR = ['#a89db0', '#6fbf73', '#5a9be0', '#c173e0', '#f0873c']
const icons = {}
// рисунки добычи: R(x, y, ш, в, цвет), c — основной, l — светлый, d — тёмный
const PIC = {
  gel: (R, c, l, d) => { R(4, 6, 8, 7, c); R(3, 8, 10, 5, c); R(2, 11, 12, 3, c); R(3, 13, 10, 1, d); R(5, 7, 3, 2, l); R(4, 9, 1, 2, l); R(9, 10, 2, 2, d); R(6, 4, 3, 2, c); R(7, 3, 1, 1, l) },
  gem: (R, c, l, d) => { R(5, 2, 6, 12, c); R(3, 4, 10, 8, c); R(2, 6, 12, 4, c); R(5, 3, 3, 4, l); R(4, 5, 2, 3, l); R(9, 9, 3, 3, d); R(7, 12, 3, 2, d); R(7, 7, 2, 2, '#ffffff') },
  hide: (R, c, l, d) => { R(4, 3, 8, 10, c); R(1, 2, 4, 3, c); R(11, 2, 4, 3, c); R(1, 11, 4, 3, c); R(11, 11, 4, 3, c); R(6, 1, 4, 2, c); R(7, 13, 2, 2, d); R(5, 4, 3, 7, l); R(9, 5, 1, 6, d); R(6, 6, 1, 2, c); R(1, 4, 2, 1, d); R(13, 4, 2, 1, d) },
  meat: (R, c, l, d) => { R(2, 4, 9, 7, c); R(3, 3, 7, 9, c); R(3, 4, 4, 2, l); R(4, 7, 3, 3, l); R(5, 8, 1, 1, c); R(2, 10, 8, 1, d); R(10, 9, 2, 2, '#f4ead8'); R(11, 10, 2, 2, '#f4ead8'); R(12, 11, 3, 2, '#f4ead8'); R(12, 13, 2, 1, '#cfc0a4') },
  cloth: (R, c, l, d) => { R(2, 3, 12, 10, c); R(2, 3, 12, 1, l); for (const x of [4, 8, 12]) R(x, 4, 1, 9, d); R(2, 7, 12, 1, l); R(3, 13, 2, 2, c); R(7, 13, 2, 1, c); R(11, 13, 2, 2, c); R(9, 9, 3, 2, d) },
  ingot: (R, c, l, d) => { R(4, 5, 9, 2, l); R(3, 7, 10, 3, c); R(2, 10, 11, 3, d); R(5, 5, 2, 1, '#ffffff'); R(10, 2, 3, 3, c); R(11, 3, 1, 1, d); R(5, 8, 3, 1, l) },
  fang: (R, c, l, d) => { R(4, 2, 7, 3, d); R(4, 4, 7, 3, c); R(5, 7, 5, 3, c); R(6, 10, 4, 2, c); R(7, 12, 2, 2, c); R(5, 4, 2, 5, l); R(9, 6, 1, 4, d) },
  claw: (R, c, l, d) => { for (const [x, y] of [[2, 3], [6, 1], [10, 3]]) { R(x, y, 3, 4, d); R(x, y + 3, 3, 4, c); R(x, y + 3, 1, 4, l); R(x + 1, y + 7, 2, 3, c); R(x + 2, y + 10, 1, 2, l) } },
  silk: (R, c, l, d) => { R(4, 2, 8, 2, '#7a5233'); R(4, 12, 8, 2, '#7a5233'); R(3, 4, 10, 8, c); for (const y of [4, 6, 8, 10]) { R(3, y, 10, 1, l); R(3, y + 1, 10, 1, y % 4 ? c : d) } R(13, 9, 1, 4, l); R(14, 12, 1, 3, l) },
  eye: (R, c, l, d) => { R(4, 2, 8, 12, '#f2ece2'); R(2, 4, 12, 8, '#f2ece2'); R(5, 5, 6, 6, c); R(6, 6, 4, 4, d); R(7, 6, 2, 4, '#0f0a12'); R(5, 5, 2, 2, l); R(3, 11, 3, 1, '#d8a0a0'); R(10, 12, 2, 1, '#d8a0a0') },
  feather: (R, c, l, d) => { for (let i = 0; i < 9; i++) { R(11 - i, 2 + i, 3, 3, i % 3 ? c : l); R(12 - i, 4 + i, 2, 1, d) } R(2, 12, 2, 2, '#f2ece2'); R(1, 14, 1, 1, '#f2ece2') },
  coin: (R, c, l, d) => { R(5, 2, 6, 12, c); R(3, 3, 10, 10, c); R(2, 5, 12, 6, c); R(5, 5, 6, 6, d); R(6, 5, 4, 1, l); R(7, 6, 2, 4, l); R(4, 4, 2, 2, l) },
  bone: (R, c, l, d) => { for (let i = 0; i < 7; i++) R(4 + i, 10 - i, 3, 3, c); R(2, 10, 3, 3, c); R(4, 12, 3, 3, c); R(9, 1, 3, 3, c); R(12, 3, 3, 3, c); R(5, 9, 5, 1, l); R(2, 10, 1, 2, l); R(5, 14, 2, 1, d); R(13, 5, 2, 1, d) },
  wing: (R, c, l, d) => { R(2, 3, 12, 3, c); R(2, 2, 3, 2, l); R(3, 6, 3, 5, c); R(7, 6, 3, 7, c); R(11, 6, 3, 5, c); R(6, 5, 1, 7, d); R(10, 5, 1, 7, d); R(2, 5, 12, 1, l); R(4, 11, 1, 2, c); R(8, 13, 1, 2, c); R(12, 11, 1, 2, c) },
  crown: (R, c, l, d) => { R(2, 8, 12, 4, c); R(2, 12, 11, 2, d); for (const x of [2, 7, 12]) R(x, 4, 2, 5, c); R(2, 8, 12, 1, l); R(7, 9, 2, 2, '#cf3a3a'); R(4, 9, 1, 1, '#7fd0ff'); R(11, 9, 1, 1, '#7fd0ff'); R(2, 4, 1, 2, l); R(13, 13, 1, 1, '#0000') },
  horn: (R, c, l, d) => { R(2, 10, 5, 4, d); R(3, 8, 6, 4, c); R(6, 6, 5, 4, c); R(9, 4, 4, 4, c); R(12, 2, 2, 4, l); R(4, 8, 2, 1, l); R(7, 6, 2, 1, l); R(5, 10, 1, 2, d); R(8, 8, 1, 2, d) },
  heart: (R, c, l, d) => { R(2, 4, 5, 5, c); R(9, 4, 5, 5, c); R(3, 3, 3, 1, l); R(10, 3, 3, 1, c); R(6, 5, 4, 7, c); R(3, 9, 10, 2, c); R(5, 11, 6, 2, d); R(7, 13, 2, 1, d); R(6, 6, 4, 3, l); R(3, 5, 2, 2, l) },
  shard: (R, c, l, d) => { R(7, 1, 3, 13, c); R(5, 4, 3, 10, l); R(9, 4, 2, 10, d); R(2, 8, 3, 6, c); R(2, 8, 1, 5, l); R(12, 7, 2, 7, c); R(13, 8, 1, 6, d); R(7, 2, 1, 5, '#ffffff') },
  drop: (R, c, l, d) => { R(7, 1, 2, 3, c); R(6, 4, 4, 3, c); R(4, 7, 8, 6, c); R(5, 13, 6, 1, d); R(5, 8, 2, 3, l); R(9, 10, 2, 2, d); R(6, 5, 1, 2, l) },
  shell: (R, c, l, d) => { R(3, 5, 10, 7, c); R(5, 3, 6, 2, c); R(2, 8, 12, 3, c); R(5, 4, 3, 2, l); for (const x of [4, 7, 10]) R(x, 6, 1, 6, d); R(3, 12, 10, 1, d); R(3, 7, 1, 2, l) },
  tentacle: (R, c, l, d) => { R(6, 11, 5, 3, c); R(4, 8, 4, 4, c); R(4, 5, 3, 4, c); R(6, 3, 5, 3, c); R(10, 2, 3, 3, c); R(5, 6, 1, 4, l); R(7, 3, 3, 1, l); for (const [x, y] of [[7, 9], [6, 6], [9, 5], [9, 12]]) R(x, y, 1, 1, l); R(6, 14, 5, 1, d) },
  pearl: (R, c, l, d) => { R(5, 3, 6, 10, c); R(3, 5, 10, 6, c); R(5, 5, 3, 3, l); R(6, 5, 1, 1, '#ffffff'); R(9, 10, 3, 2, d); R(2, 12, 12, 2, '#c9b8a0'); R(3, 14, 10, 1, '#8a7a68') },
  dust: (R, c, l, d) => { for (const [x, y, s] of [[2, 10, 4], [6, 9, 5], [10, 11, 4], [4, 12, 8]]) R(x, y, s, 3, c); for (const [x, y] of [[4, 6], [8, 4], [11, 7], [6, 2], [12, 3]]) R(x, y, 2, 2, l); R(7, 10, 2, 1, l); R(4, 14, 9, 1, d) },
  petal: (R, c, l, d) => { R(6, 2, 5, 4, c); R(4, 5, 8, 5, c); R(5, 10, 5, 3, c); R(6, 13, 2, 2, d); R(6, 4, 2, 7, l); for (const [x, y] of [[3, 6], [12, 6], [4, 10], [10, 10]]) R(x, y, 1, 2, '#fff4e0') },
  charm: (R, c, l, d) => { R(4, 1, 1, 4, '#7a5233'); R(11, 1, 1, 4, '#7a5233'); R(5, 0, 6, 1, '#7a5233'); R(4, 5, 8, 5, c); R(5, 4, 6, 7, c); R(6, 6, 1, 2, '#1a1014'); R(9, 6, 1, 2, '#1a1014'); R(5, 5, 2, 1, l); R(6, 10, 4, 1, d); for (const x of [4, 7, 10]) { R(x, 11, 2, 2, l); R(x, 13, 1, 2, d) } },
}
const CAPE = (R, c, rc) => { const l = shade(c, 1.35), d = shade(c, .6); R(5, 1, 6, 2, l); R(4, 2, 8, 3, c); R(3, 5, 10, 5, c); R(2, 10, 12, 4, c); R(2, 13, 12, 1, rc); R(6, 3, 4, 2, d); R(7, 2, 2, 2, '#e9bd58'); R(4, 5, 1, 8, l); R(7, 6, 1, 8, d); R(11, 6, 1, 7, d); R(5, 14, 2, 1, c); R(10, 14, 2, 1, d) }
export function icon(id, rar = 0) {
  id = FACE[id] || OLD_BODY[id] || id; if (ART[id]) rar = 0; const k = id + rar
  if (icons[k]) return icons[k]
  if (hasBig(id)) return (icons[k] = bigIcon(id))
  const c = canvas(16, 16), g = c.getContext('2d'), col = RARITY_COLOR[rar]
  if (ART[id]) { // большой рисунок наклоняем, чтобы он заполнял ячейку, как остальное оружие
    const A0 = ART[id]; let t = canvas(A0.w, A0.h), q = t.getContext('2d'); A0.rows.forEach((r, y) => [...r].forEach((k2, x) => { if (k2 !== '.') { q.fillStyle = A0.pal[k2]; q.fillRect(x, y, 1, 1) } }))
    if (A0.tint && !RELIC_SKIP(id)) t = relicFrame(t, A0.tint, [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) & 65535, 7))
    const A = { ...A0, w: t.width, h: t.height }
    c.width = c.height = 192; g.imageSmoothingEnabled = false; g.translate(96, 96); if (A.arm) { const a = A.up ? 0 : Math.PI / 4, s = Math.abs(Math.sin(a)), q = Math.cos(a), z = Math.min(5, 188 / (A.w * q + A.h * s), 188 / (A.w * s + A.h * q)); g.rotate(a); const long = !A.up && A.h / A.w > 1.7 && id !== 'w_bow', k = A.wear ? Math.floor(z) : long ? z * 1.42 : z; g.scale(k, k); g.drawImage(t, -A.w / 2, long ? -A.h / 2 / 1.42 + 1 : -A.h / 2) } // длинное показываем крупнее: рукоять уходит за угол
    else { g.rotate(.66); g.scale(1.95, 1.95); g.drawImage(t, -A.w * .56, -A.h * .52) } return (icons[k] = c) }
  if (MATS[id]?.fish) return (icons[k] = fishArt(MATS[id].fish))
  const mt = MATS[id], cape = CLOAK[id]; if (mt || cape || DRAW[id]) { (mt ? R => PIC[mt.pic](R, mt.c, mt.l, mt.d) : cape ? R => CAPE(R, cape, col) : DRAW[id])((x, y, w, h, f) => { if (f === '#0000') g.clearRect(x, y, w, h); else { g.fillStyle = f; g.fillRect(x, y, w, h) } }); return (icons[k] = outline(c)) }
  I[id].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; g.fillStyle = ch === 't' ? shade(col, .75) : ch === 'c' ? shade(col, 1.2) : rar >= 2 && 'swb'.includes(ch) && id !== 'key' ? mix(IP[ch], col, ch === 'w' ? .3 : .5) : IP[ch]; g.fillRect(x, y, 1, 1) }))
  return (icons[k] = outline(c))
}

// ─── Живые рисунки: светлые места вещи дышат волной, по краям вспыхивают искры ───
// Это SVG-картинка с собственной анимацией внутри, поэтому работает в любом <img>
const live = new Map(), still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const lively = (id, rar) => { const A = ART[id]; return rar >= 1 || id.startsWith('oil_') || !!A?.arm || !!A && !!SIG[id]?.aura }
export function iconURL(id, rar = 0) {
  const k = id + rar; if (live.has(k)) return live.get(k); const src = icon(id, rar), plain = src.toDataURL(); if (still()) return live.set(k, plain), plain
  const w = src.width, h = src.height, D = src.getContext('2d').getImageData(0, 0, w, h).data, N = 3, L = Array.from({ length: N }, () => { const c = canvas(w, h), g = c.getContext('2d'); return { c, g, im: g.createImageData(w, h), n: 0 } }), hot = []; let sum = 0, cnt = 0
  for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 200) { sum += Math.max(D[i], D[i + 1], D[i + 2]); cnt++ } const mid = Math.max(130, cnt ? sum / cnt * 1.12 : 130), st = w / 16
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, r = D[i], g = D[i + 1], b = D[i + 2]; if (D[i + 3] < 200) continue; const hi = Math.max(r, g, b), sat = hi ? (hi - Math.min(r, g, b)) / hi : 0; if (hi < mid || (sat < .32 && hi < 225)) continue; const q = L[Math.floor(((x + y) / st) / 2.4) % N], v = q.im.data; v[i] = r + (255 - r) * .55; v[i + 1] = g + (255 - g) * .55; v[i + 2] = b + (255 - b) * .55; v[i + 3] = 235; q.n++; if ((x * 7 + y * 13) % 97 === 0) hot.push([x, y, `rgb(${r},${g},${b})`]) }
  const pic = u => `<image width="${w}" height="${h}" href="${u}" style="image-rendering:${ART[id] ? 'auto' : 'pixelated'}"`, T = 2.4; let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${pic(plain)}/>`
  // нечему светиться: по вещи просто пробегает блик
  if (hot.length < 4) { const d = (6.4 - rar).toFixed(1); return live.set(k, 'data:image/svg+xml;base64,' + btoa(o + `<mask id="m" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">${pic(plain)}/></mask><g mask="url(#m)"><g transform="rotate(28 ${w / 2} ${h / 2})"><rect x="${-w * .2}" y="${-h * .5}" width="${w * .16}" height="${h * 2}" fill="#fff" opacity=".55"><animate attributeName="x" values="${-w * .5};${w * 1.4};${w * 1.4}" keyTimes="0;.22;1" dur="${d}s" repeatCount="indefinite"/></rect></g></g></svg>`)), live.get(k) }
  L.forEach((q, i) => { if (!q.n) return; q.g.putImageData(q.im, 0, 0); o += `${pic(q.c.toDataURL())} opacity="0"><animate attributeName="opacity" values="0;.95;0;0" keyTimes="0;.25;.6;1" dur="${T}s" begin="${-T + i * T / N}s" repeatCount="indefinite"/></image>` })
  const S = w / 16; for (let i = 0; i < 4; i++) { const [x, y, c] = hot[Math.floor((i + .37) / 4 * hot.length)], d = (1.7 + i * .37).toFixed(2); o += `<g transform="translate(${x} ${y})"><g opacity="0"><path d="M0 ${-S}L${S * .28} ${-S * .28}L${S} 0L${S * .28} ${S * .28}L0 ${S}L${-S * .28} ${S * .28}L${-S} 0L${-S * .28} ${-S * .28}Z" fill="#fff" stroke="${c}" stroke-width="${S * .18}"/><animate attributeName="opacity" values="0;1;0;0" keyTimes="0;.12;.3;1" dur="${d}s" begin="${-i * .6}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 ${S};0 ${-S * 1.6};0 ${-S * 1.6}" keyTimes="0;.3;1" dur="${d}s" begin="${-i * .6}s" repeatCount="indefinite"/></g></g>` }
  const u = 'data:image/svg+xml;base64,' + btoa(o + '</svg>'); live.set(k, u); return u
}
