// Голова человека, эльфа, дварфа, орка и зольного: детали вдвое мельче, чем у тела.
// Координаты в половинках «пикселя»: череп x −8…7, y 0…15, z −8…7, лицо смотрит в +z. Всё парное рисуется через M, поэтому симметрично.
import * as THREE from 'three'
const { round, cos, sin, abs, max, min, PI } = Math
const A = new THREE.Color(), B2 = new THREE.Color()
const hex = c => '#' + c.getHexString(), h3 = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export const mix = (a, b, k) => hex(A.set(a).lerp(B2.set(b), k)), sh = (c, k) => hex(A.set(c).multiplyScalar(k))
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), lum = c => { const [r, g, b] = rgb(c); return .3 * r + .59 * g + .11 * b }
// черта лица обязана читаться на любой коже: слишком близкий цвет уводим в тень, а на тёмной коже в свет
export function vs(c, sk, d = .2) { const s = lum(sk); let q = c, i = 0; while (abs(lum(q) - s) < d && i++ < 14) q = s > .3 ? mix(q, '#0c0608', .14) : mix(q, '#fff0e0', .1); return q }
// ─── Глаза: правый глаз, слева направо от носа к виску, строки сверху вниз (y 9…6). L веко, W белок, I радужка, P зрачок, H блик, s тень
export const EYE = [
  [['....', 'LLLL', 'WPIW', 'sIIs'], ['LLLLL', 'WPHWL', 'WIIW.', '.ss..']],
  [['....', 'ssss', 'LLLL', 'WPIW'], ['.....', 'LLLLL', 'WPIWL', '.sss.']],
  [['LLLL', 'WPHW', 'WIIW', 'ssss'], ['LLLLL', 'WPHWL', 'WPIW.', 'WIIW.']],
  [['...L', '.LLL', 'LPIW', 'sss.'], ['...LL', '.LLWL', 'LPHW.', 'WII..']],
  [['....', 'LLLL', 'GGGG', 'ssss'], ['LLLLL', 'GGGGL', 'GGGG.', '.ss..']],
  [['....', 'ssss', 'LLLL', 'sPIs'], ['.....', 'sssss', 'LLLLL', 'WPIW.']],
  [['....', '.LLL', 'LPIW', '.sss'], ['..LLL', '.LWWL', 'LPHW.', '.IIs.']],
  [['.LL.', 'LPHL', 'WIIW', '.LL.'], ['.LLL.', 'LPHWL', 'WPIW.', '.II..']],
  [['....', 'LL..', 'WPLL', 'WIIW'], ['LL...', 'WPLL.', 'WIHWL', '.IIW.']],
  [['...L', '.LLW', 'LIPW', '.LL.'], ['...LL', '.LLWL', 'LIPW.', '.LLL.']],
  [['....', 'LLLL', 'WWWW', 'ssss'], ['LLLLL', 'WWWWL', 'WWWW.', '.ss..']],
  [['....', 'LLLL', 'PPPP', 'ssss'], ['LLLLL', 'PPHPL', 'PPPP.', '.ss..']],
]
// брови: от носа к виску, строки y 12, 11, 10
export const BR = [
  [['......', '.####.', '##....'], ['......', '..###.', '.#...#']], [['.####.', '######', '######'], ['......', '.#####', '######']], [['......', '......', '.####.'], ['......', '.####.', '......']],
  [['...##.', '.####.', '###...'], ['......', '..###.', '##....']], [['.####.', '#....#', '......'], ['.####.', '#....#', '......']], [['......', '.##.#.', '###.#.'], ['......', '.##.#.', '......']],
  [['..##..', '.####.', '#....#'], ['..##..', '.#..#.', '#....#']], [['......', '######', '......'], ['......', '#####.', '......']], [['....##', '..###.', '.##...'], ['....#.', '..##..', '.#....']],
  [['......', '#####.', '#####.'], ['......', '#####.', '......']], [['......', '.###..', '.###..'], ['......', '.##...', '......']], [['#.#.#.', '######', '#####.'], ['..#.#.', '#####.', '......']], [['......', '......', '......'], ['......', '......', '......']],
]
// ─── Лицо ───
function visage(b, M, L, c) {
  const { sk, fem } = c, f = fem ? 1 : 0, dark = lum(sk) < .3, line = vs(mix(sk, '#2a1016', .72), sk, .24), soft = dark ? mix(sk, '#fff0e0', .1) : mix(sk, '#4a1c20', .2), hi = mix(sk, '#fff4e4', .16), P = (x, y, w, h, q, g) => b(x, y, 7, w, h, 1, q, g), PP = (x, y, w, h, q, g) => M(x, y, 7, w, h, 1, q, g)
  // румянец ложится пятном на щёки, веснушки — отдельными точками
  if (L.bl) { const k = [0, .28, .55, .4, .45][L.bl], q = mix(sk, L.bl === 3 ? '#8a5ac8' : '#e8444a', dark ? k * .7 : k), q2 = mix(sk, q, .55); PP(3, 4, 4, 1, q); PP(4, 5, 3, 1, q2); PP(4, 3, 2, 1, q2); if (L.bl === 4) P(-2, 4, 4, 2, q) }
  if (L.fr) { const q = vs(mix(sk, dark ? '#ffd0a0' : '#7a3214', .62), sk, .1), D = [[[3, 5], [5, 4], [2, 3]], [[2, 5], [4, 5], [6, 5], [3, 4], [5, 4], [2, 3], [4, 3], [6, 3]], [[1, 6], [2, 5], [3, 6]], [[2, 5], [4, 5], [6, 4], [3, 3], [5, 3], [7, 6], [2, 1], [5, 1], [3, 12], [6, 12], [1, 13]]][L.fr - 1]; for (const [x, y] of D) PP(x, y, 1, 1, q); if (L.fr > 1) c.nose = q }
  if (L.mp) { const q = L.mcol || '#7a3a8a', k = [0, .4, .75, .85, 1][L.mp]; if (L.mp < 4) { PP(2, 9, 5, 1, mix(sk, q, k)); if (L.mp > 1) { PP(6, 7, 1, 2, mix(sk, q, k * .8)); PP(3, 10, 4, 1, mix(sk, q, k * .5)) } if (L.mp > 2) PP(2, 5, 4, 1, mix(sk, q, .45)) } }
  // глаза
  const E = EYE[L.es | 0] || EYE[0], rows = E[f], lid = L.mp === 4 || L.mp === 3 ? '#0e080c' : vs('#1c1014', sk, .16), white = '#f2ece2'
  for (const s of [1, -1]) { const eye = s < 0 && L.eye2 || L.eye, map = { L: lid, W: L.glowEyes && L.es !== 10 ? eye : white, I: eye, P: vs(sh(eye, .38), white, .4), H: '#ffffff', G: eye, s: soft }; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; const x = s > 0 ? 2 + i : -3 - i, g = ch === 'G' || (L.glowEyes && 'WIH'.includes(ch)) ? 1 : 0; P(x, 9 - j, 1, 1, map[ch], g) })) }
  if (L.mp === 4) { PP(6, 9, 2, 1, lid); PP(7, 10, 1, 1, lid) } if (f && !L.lash0) PP(6, 10, 1, 1, lid)
  // брови выступают над глазами
  const bq = BR[L.br | 0] || BR[0], bc = vs(sh(c.hr, .6), sk, .2); if (!L.nobrow) bq[f].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '#') return; const y = 12 - j; for (const s of [1, -1]) { if (L.br === 5 && s < 0 && i === 3) continue; b(s > 0 ? 1 + i : -2 - i, y, 7, 1, 1, f ? 1 : 2, bc) } })); if (L.br === 9 && !L.nobrow) b(-1, 11, 7, 2, 1, f ? 1 : 2, bc)
  // нос: всегда ровно посередине
  const n = L.no | 0, nl = mix(sk, dark ? '#ffe8d0' : '#fff2e0', dark ? .14 : .1), nd = dark ? mix(sk, '#000000', .35) : mix(sk, '#3a141a', .3), ns = c.nose || nl
  const bridge = (y, h, d = 1) => b(-1, y, 8, 2, h, d, nl), tip = (w, y, h, d, q = ns) => b(-w / 2, y, 8, w, h, d, q), nost = (x, y) => PP(x, y, 1, 1, nd)
  if (n === 0) { f ? tip(2, 5, 1, 1) : (bridge(5, 4), tip(2, 4, 2, 2)); P(-1, f ? 4 : 3, 2, 1, nd) }
  else if (n === 1) { bridge(6, 3, 2); tip(4, 4, 2, 2); P(-2, 3, 4, 1, nd) } else if (n === 2) { tip(2, 5, 1, 1); P(-1, 4, 2, 1, nd) } else if (n === 3) { bridge(5, 5); b(-1, 7, 9, 2, 1, 1, nl); tip(2, 4, 2, 2); P(-1, 3, 2, 1, nd) }
  else if (n === 4) { bridge(6, 2); tip(2, 5, 1, 2, hi); nost(0, 4) } else if (n === 5) { bridge(4, 6); tip(2, 3, 2, 3); P(-1, 2, 2, 1, nd) } else if (n === 6) { bridge(6, 2); tip(6, 4, 2, 1); nost(1, 3); P(-1, 3, 2, 1, soft) }
  else if (n === 7) { bridge(6, 3); tip(2, 5, 1, 3); tip(2, 4, 1, 2); P(-1, 3, 2, 1, nd) } else if (n === 8) { P(-2, 5, 4, 1, soft); nost(1, 4) } else if (n === 9) { bridge(5, 6, 2); tip(2, 4, 1, 2); P(-1, 3, 2, 1, nd) }
  else if (n === 10) { bridge(7, 1); tip(4, 4, 3, 2); b(-1, 5, 10, 2, 1, 1, hi); P(-2, 3, 4, 1, nd) } else if (n === 11) { bridge(5, 4); PP(1, 5, 1, 1, soft); tip(2, 4, 1, 1); nost(0, 3) }
  // рот
  const m = L.mo | 0, lipc = L.lip || (f ? mix(sk, '#c0303e', .55) : mix(sk, '#7a2a28', .42)), lp = vs(lipc, sk, L.lip ? .06 : f ? .13 : .12), lp2 = mix(lp, '#ffffff', .16), ml = vs(mix(lp, '#1a0608', .55), sk, .26), teeth = '#f6efdf'
  const lips = (w, y = 2) => { P(-w / 2, y, w, 1, ml); if (f || L.lip) { P(-w / 2 + 1, y + 1, w - 2, 1, lp); P(-w / 2 + 1, y - 1, w - 2, 1, lp2) } else P(-1, y - 1, 2, 1, soft) }
  if (m === 0) lips(4); else if (m === 1) { lips(4); PP(2, 3, 1, 1, ml) } else if (m === 2) { lips(4); P(2, 3, 2, 1, ml) } else if (m === 3) { lips(4); PP(2, 1, 1, 1, ml) } else if (m === 4) { P(-1, 1, 2, 3, '#3a0e14'); PP(1, 2, 1, 1, lp); P(-1, 3, 2, 1, lp); P(-1, 0, 2, 1, lp2) }
  else if (m === 5) { P(-3, 2, 6, 1, ml); PP(1, 1, 1, 1, teeth); PP(1, 0, 1, 1, teeth) } else if (m === 6) { P(-2, 2, 4, 1, ml); P(-2, 3, 4, 1, lp); P(-2, 0, 4, 2, lp2); P(-1, 3, 2, 1, mix(lp, '#fff', .1)) } else if (m === 7) { P(-3, 2, 6, 1, teeth); P(-2, 1, 4, 1, teeth); PP(3, 3, 1, 1, ml); P(-3, 3, 6, 1, lp); PP(2, 1, 1, 1, lp); P(-2, 0, 4, 1, lp) }
  else if (m === 8) { P(-3, 2, 6, 1, ml); PP(3, 3, 1, 1, ml) } else if (m === 9) P(-1, 2, 2, 1, ml); else if (m === 10) { P(-3, 2, 6, 1, ml); PP(2, 3, 1, 1, teeth); PP(2, 4, 1, 1, teeth) } else if (m === 11) { lips(4); PP(2, 2, 1, 1, sk); P(-1, 1, 2, 1, '#e06a78'); P(-1, 0, 2, 1, '#e88a94') }
  // родинки
  if (L.ml) { const q = vs('#2a1410', sk, .22); for (const [x, y] of [[], [[5, 5]], [[3, 4]], [[6, 3]], [[2, 0]], [[5, 5], [-4, 1]]][L.ml]) P(x, y, 1, 1, q) }
  marks(b, M, L, c, P, PP)
}
// ─── Шрамы и рисунки: тонкие линии, глаз остаётся целым ───
function marks(b, M, L, c, P0, PP) {
  const { sk } = c, dark = lum(sk) < .32
  if (L.sc) { const fl = L.sx ? -1 : 1, q = dark ? mix(sk, '#ffd8c8', .42) : mix(sk, '#fff0ea', .62), e = mix(sk, '#a03038', dark ? .4 : .42), P = (x, y, w, h, z) => P0(fl > 0 ? x : -x - w, y, w, h, z), ln = pts => { for (const [x, y] of pts) P(x + 1, y, 1, 1, e); for (const [x, y] of pts) P(x, y, 1, 1, q) }
    if (L.sc === 1) ln([[6, 5], [5, 4], [4, 3], [3, 2]]); else if (L.sc === 2) { ln([[4, 13], [4, 12], [4, 11], [4, 10]]); ln([[4, 5], [4, 4], [5, 3], [5, 2]]) } else if (L.sc === 3) ln([[2, 5], [2, 4], [1, 3], [1, 2], [1, 1]]); else if (L.sc === 4) ln([[1, 13], [2, 13], [3, 12], [4, 12], [5, 11]])
    else if (L.sc === 5) for (const k of [0, 2, 4]) { const X = 2 + k; P(X, 5 - (k >> 2), 1, 1, q); P(X, 4, 1, 1, q); P(X - 1, 3, 1, 1, q); P(X - 1, 2, 1, 1, e) } else if (L.sc === 6) for (let x = 3; x < 8; x++) for (let y = 1; y < 14; y++) { const d = abs(x - 7) * .9 + abs(y - 7) * .55; if (d > 5 || (x < 6 && y > 5 && y < 10)) continue; P(x, y, 1, 1, h3(x, y, 5) > .55 ? mix(sk, '#c85a4e', .55) : h3(x, y, 9) > .5 ? mix(sk, '#f0b0a0', .5) : mix(sk, '#8a3a38', .45)) }
    else if (L.sc === 7) { b(-1, 7, 9, 2, 1, 1, q); PP(1, 7, 1, 1, q); PP(1, 6, 1, 1, e) } else if (L.sc === 8) { for (let i = 0; i < 5; i++) P(2 + i, 2 + (i >> 1), 1, 1, e); for (const i of [0, 2, 4]) { P(2 + i, 3 + (i >> 1), 1, 1, '#1c1216'); P(2 + i, 1 + (i >> 1), 1, 1, '#1c1216') } } else if (L.sc === 9) ln([[2, 1], [1, 0], [3, 2]]) }
  if (L.tt) { const q = L.pcol || '#8a1a1e', k = vs(q, sk, .1), g = L.tt === 3 || L.tt === 11 || L.tt === 12 ? 1 : 0, X = L.tt
    if (X === 1) { PP(3, 5, 4, 1, k); PP(4, 3, 3, 1, k) } else if (X === 2) { P0(-8, 9, 16, 1, k); P0(-8, 6, 2, 3, k); P0(6, 6, 2, 3, k); P0(-2, 6, 4, 3, k); P0(-8, 5, 16, 1, k) } else if (X === 3) { P0(-1, 11, 2, 3, q, g); PP(1, 13, 1, 1, q, g); PP(1, 11, 1, 1, q, g) } else if (X === 4) { for (const [x, y] of [[6, 6], [5, 5], [4, 4], [5, 3], [6, 3], [7, 4], [3, 3], [4, 2]]) P0(x, y, 1, 1, k) }
    else if (X === 5) { P0(4, 5, 1, 1, k); P0(3, 3, 2, 2, k) } else if (X === 6) { for (let y = 0; y < 14; y++) for (let x = 0; x < 8; x++) if (!(x > 1 && x < 6 && y > 5 && y < 9) && !(x < 3 && y > 0 && y < 7)) P0(x, y, 1, 1, h3(x, y, 2) > .8 ? mix(k, sk, .3) : k) } else if (X === 7) { for (const x of [1, 3, 5]) PP(x, 13, 1, 1, k) } else if (X === 8) { P0(-1, 0, 2, 1, k); PP(2, 0, 1, 1, k); PP(2, 1, 1, 1, k); P0(-1, 13, 2, 1, k) }
    else if (X === 9) { PP(7, 2, 1, 9, k); PP(6, 3, 1, 1, k); PP(5, 4, 1, 1, k); PP(6, 10, 1, 1, k); PP(5, 12, 2, 1, k); PP(1, 13, 1, 1, k) } else if (X === 10) { PP(3, 5, 3, 1, k); PP(5, 4, 2, 1, k); PP(6, 6, 2, 1, k); PP(7, 7, 1, 2, k) } else if (X === 11) { P0(-1, 11, 2, 2, q, g); PP(1, 11, 1, 1, '#1a1014'); PP(1, 12, 1, 1, '#1a1014'); P0(-1, 13, 2, 1, '#1a1014') } else if (X === 12) for (const [x, y] of [[7, 12], [6, 11], [6, 10], [7, 5], [6, 4], [5, 4], [4, 3], [5, 2], [6, 1], [-6, 13], [-5, 12], [-7, 4], [-6, 3], [-6, 2]]) P0(x, y, 1, 1, q, g) }
}
// ─── Волосы ───
function hairKit(b, c, L) {
  const { hr, hl, hd } = c, k = L.hl ? .3 : .13, tone = (i, j) => { const q = h3(i, 7, j); return q < k ? hl : q > .8 ? hd : hr }
  // S — пряди сверху вниз, T — пряди вдоль головы: по цвету видно, куда лежит волос
  const S = (x, y, z, w, h, d, s = 0) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) b(x + i, y, z + j, 1, h, 1, tone(x + i + s, d > w ? (z + j) : 0)) }
  const T = (x, y, z, w, h, d) => { for (let i = 0; i < w; i++) b(x + i, y, z, 1, h, d, tone(x + i, 3)) }
  const MS = (x, y, z, w, h, d) => { S(x, y, z, w, h, d); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) b(-x - 1 - i, y, z + j, 1, h, 1, tone(x + i, d > w ? (z + j) : 0)) }
  const ball = (cx, cy, cz, r, ry = r, rz = r) => { for (let x = -Math.ceil(r); x <= r; x++) for (let y = -Math.ceil(ry); y <= ry; y++) for (let z = -Math.ceil(rz); z <= rz; z++) { const q = (x / r) ** 2 + (y / ry) ** 2 + (z / rz) ** 2; if (q <= 1.05 && q > .3) b(round(cx + x), round(cy + y), round(cz + z), 1, 1, 1, h3(x, y + 40, z) < k ? hl : (x + y) % 3 === 0 ? hd : hr) } }
  // коса: звенья ёлочкой
  const braid = (x, y, z, n, w = 3, dx = 0, dz = 0) => { for (let i = 0; i < n; i++) { const X = round(x + dx * i), Z = round(z + dz * i), Y = y - i * 2; b(X, Y, Z, w, 2, w, i % 2 ? hr : hl); b(X + (i % 2), Y, Z, 1, 1, w, hd) } return [round(x + dx * n), y - n * 2, round(z + dz * n)] }
  // шапка волос: верх, бока до y0, затылок до y1, лоб до y2
  const cap = (y0 = 8, y1 = 3, y2 = 13, zf = 3) => { T(-8, 16, -8, 16, 2, 17); T(-7, 18, -6, 14, 1, 12); MS(8, y0, -8, 2, 17 - y0, zf + 8); S(-8, y1, -10, 16, 17 - y1, 2); MS(8, max(y0, 12), zf, 1, 17 - max(y0, 12), 8 - zf); S(-8, y2, 8, 16, 17 - y2, 1); T(-8, 16, 8, 16, 1, 2) }
  return { S, T, MS, ball, braid, cap, tone }
}
const shaved = (b, M, c, y0 = 6) => { const q = mix(c.sk, c.hr, .5), p = mix(c.sk, c.hr, .36); for (let y = y0; y < 16; y++) { M(7, y, -8, 1, 1, 11, (y + 1) % 2 ? q : p); b(-7, y, -8, 14, 1, 1, y % 2 ? q : p) } }
const HAIRS = {
  // мужские
  messy: (b, M, K) => { K.cap(8, 4); for (const [x, y, z, w, h, d] of [[-9, 18, -5, 3, 3, 3], [-4, 19, -8, 4, 3, 3], [2, 19, -6, 3, 4, 3], [6, 18, -1, 4, 2, 3], [-6, 19, 0, 3, 3, 4], [0, 19, 1, 4, 2, 4], [-11, 11, -6, 1, 5, 3], [10, 13, -3, 1, 5, 3], [-11, 14, 1, 1, 3, 3], [-3, 5, -11, 4, 6, 1], [3, 9, -11, 3, 5, 1]]) K.S(x, y, z, w, h, d); for (const [x, y, h] of [[-8, 10, 4], [-6, 11, 3], [-3, 12, 2], [-1, 10, 4], [1, 12, 2], [4, 11, 3], [6, 9, 5]]) K.S(x, y, 8, 2, h, 2) },
  short: (b, M, K, c) => { shaved(b, M, c, 7); K.T(-8, 15, -8, 16, 2, 16); K.T(-7, 17, -7, 14, 1, 14); K.S(-7, 14, 8, 14, 3, 1); K.MS(8, 12, -7, 1, 4, 10); K.S(-7, 8, -9, 14, 8, 1) },
  undercut: (b, M, K, c) => { shaved(b, M, c, 5); K.T(-7, 16, -8, 14, 3, 16); K.T(-9, 18, -6, 14, 2, 15); K.T(-10, 16, -4, 3, 3, 13); K.S(-10, 9, 8, 5, 10, 2); K.S(-5, 13, 8, 6, 5, 2); K.S(1, 15, 8, 6, 3, 2) },
  spiky: (b, M, K, c) => { shaved(b, M, c, 8); K.T(-8, 15, -8, 16, 2, 16); K.S(-8, 14, 8, 16, 3, 1); for (const [x, z, h] of [[-8, -7, 4], [-3, -8, 6], [2, -7, 5], [6, -6, 4], [-6, -3, 7], [-1, -4, 9], [4, -2, 7], [-8, 1, 5], [-3, 2, 8], [2, 3, 7], [6, 2, 5], [-5, 6, 5], [0, 7, 6], [4, 6, 4]]) { K.S(x, 17, z, 3, h >> 1, 3); K.S(x, 17 + (h >> 1), z, 2, h - (h >> 1), 2) } },
  topknot: (b, M, K, c) => { shaved(b, M, c, 5); K.T(-7, 15, -8, 14, 2, 16); K.S(-6, 14, 8, 12, 2, 1); K.S(-2, 17, -4, 4, 3, 4); b(-3, 19, -5, 6, 1, 6, c.t); K.ball(0, 23, -2, 3.4, 3, 3.4); K.S(-1, 24, -7, 2, 2, 3) },
  dreads: (b, M, K, c) => { K.cap(9, 7, 14); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, x = round(cos(a) * 10) - 1, z = round(sin(a) * 9.6) - 1; if (z > 4 && abs(x) < 8) continue; const n = 9 + (h3(i, 1, 3) * 9 | 0); for (let j = 0; j < n; j += 2) b(x, 13 - j, z, 2, 2, 2, (j >> 1) % 2 ? c.hr : i % 3 ? c.hd : c.hl); if (i % 3 === 0) b(x, 15 - n, z, 2, 1, 2, '#e0b44c') } },
  side: (b, M, K, c) => { K.cap(8, 5, 14); b(5, 17, -7, 1, 2, 15, sh(c.sk, .8)); K.T(-9, 18, -7, 13, 2, 16); K.S(-10, 9, 6, 2, 10, 4); for (let i = 0; i < 7; i++) K.S(-8 + i * 2, 10 + (i >> 1), 8, 2, 8 - (i >> 1), 2) },
  buzz: (b, M, K, c) => { const q = mix(c.sk, c.hr, .66), p = mix(c.sk, c.hr, .52); for (let x = -8; x < 8; x++) for (let z = -8; z < 8; z++) b(x, 16, z, 1, 1, 1, (x + z) & 1 ? q : p); for (let y = 7; y < 16; y++) { M(8, y, -7, 1, 1, 10, y & 1 ? q : p); b(-7, y, -9, 14, 1, 1, y & 1 ? q : p) } b(-7, 14, 8, 14, 2, 1, q) },
  mullet: (b, M, K, c) => { shaved(b, M, c, 9); K.T(-8, 16, -8, 16, 2, 16); K.T(-6, 18, -6, 12, 1, 13); K.S(-8, 13, 8, 16, 4, 1); for (const x of [-7, -3, 1, 5]) K.S(x, 11, 8, 2, 3, 1); K.S(-8, -8, -10, 16, 25, 2); K.S(-6, -10, -11, 12, 13, 1); K.MS(8, -6, -9, 1, 15, 4) },
  wild: (b, M, K, c) => { K.cap(2, -6, 14, 2); for (let i = 0; i < 95; i++) { const a = h3(i, 4, 8) * PI + PI, x = round(cos(a) * 12.5) - 1, z = round(sin(a) * 11) + 1, y = -8 + (h3(i, 5, 8) * 27 | 0); b(x, y, z, 3, 4, 3, h3(i, 9, 9) < .25 ? c.hl : i % 3 ? c.hr : c.hd) } for (let i = 0; i < 24; i++) b(-9 + (h3(i, 6, 1) * 16 | 0), 17 + (h3(i, 7, 1) * 3 | 0), -9 + (h3(i, 8, 1) * 15 | 0), 3, 2, 3, i % 3 ? c.hr : c.hl); for (const x of [-8, -4, 3, 6]) K.S(x, 11, 8, 2, 5, 2) },
  mohawk: (b, M, K, c) => { shaved(b, M, c, 6); for (let z = -10; z < 9; z++) { const h = 5 + round(4 * sin((z + 11) / 20 * PI)); b(-2, 15, z, 4, h, 1, z % 3 ? c.hr : c.hd); b(-1, 15 + h, z, 2, 2, 1, c.hl) } K.S(-2, 4, -10, 4, 13, 2) },
  slick: (b, M, K, c) => { K.cap(9, 3, 16, 2); b(-8, 13, 8, 16, 4, 2, null); K.T(-7, 15, 8, 14, 2, 1); K.T(-8, 17, -8, 16, 2, 15); K.S(-7, 1, -11, 14, 13, 1); b(-8, 16, 4, 16, 1, 1, c.hl) },
  quiff: (b, M, K, c) => { shaved(b, M, c, 6); K.T(-7, 16, -8, 14, 2, 16); K.T(-6, 18, -2, 12, 2, 11); K.T(-6, 20, 2, 12, 2, 8); K.S(-6, 15, 8, 12, 7, 2); K.T(-5, 22, 5, 10, 1, 5); b(-5, 19, 10, 10, 2, 1, c.hl) },
  curtain: (b, M, K, c) => { K.cap(4, 0, 15); b(-1, 18, -6, 2, 1, 14, null); M(0, 13, 8, 2, 3, 1, null); for (let i = 0; i < 5; i++) K.MS(2 + i, 13 - i * 2, 8, 2, 4 + i * 2, 2); K.MS(8, 2, 3, 2, 14, 6) },
  warbraid: (b, M, K, c) => { shaved(b, M, c, 3); K.T(-4, 16, -9, 8, 3, 17); K.T(-3, 19, -7, 6, 1, 13); K.S(-3, 15, 8, 6, 3, 1); for (let z = -8; z < 8; z += 3) b(-4, 19, z, 8, 1, 1, c.hd); const e = K.braid(-2, 14, -12, 12, 4); b(-2, e[1], -12, 4, 2, 4, '#c8ccd6'); K.S(-1, e[1] - 4, -11, 2, 4, 2) },
  longback: (b, M, K, c) => { K.cap(6, -13, 16, 0); b(-8, 13, 8, 16, 3, 2, null); K.T(-7, 15, 8, 14, 2, 1); K.S(-9, -15, -11, 18, 28, 2); K.MS(9, -11, -9, 1, 24, 6); b(-4, 8, -13, 8, 2, 2, c.t); K.S(-3, 2, -13, 6, 6, 1) },
  cornrows: (b, M, K, c) => { shaved(b, M, c, 8); for (let x = -7; x < 7; x += 3) { for (let z = -9; z < 9; z++) b(x, 16, z, 2, z % 2 ? 2 : 1, 1, z % 4 ? c.hr : c.hl); b(x, 14, 8, 2, 2, 1, c.hr); const e = K.braid(x, 13, -11, 8, 2); b(x, e[1], -11, 2, 1, 2, c.t) } },
  flat: (b, M, K, c) => { shaved(b, M, c, 6); K.S(-8, 15, -8, 16, 6, 16); K.S(-8, 14, 8, 16, 7, 1); b(-8, 21, -8, 16, 1, 17, c.hl) },
  tonsure: (b, M, K, c) => { K.MS(8, 7, -8, 2, 8, 13); K.S(-8, 5, -10, 16, 10, 2); K.S(-8, 13, 8, 16, 2, 1); b(-8, 14, -9, 16, 2, 1, c.hr) },
  wolf: (b, M, K, c) => { K.cap(6, -3, 13); for (const [x, h] of [[-8, 6], [-5, 4], [-2, 6], [1, 3], [3, 5], [6, 7]]) { K.S(x, 17 - h - 2, 8, 2, h + 2, 2) } for (const [x, z, h] of [[-7, -6, 4], [-2, -7, 5], [4, -6, 4], [-5, -1, 3], [2, 0, 4], [6, -1, 3]]) K.S(x, 18, z, 3, h, 3); for (const z of [-8, -4, 0]) { K.MS(10, 0 + z / -2, z, 1, 10, 3) } for (const x of [-7, -2, 3]) K.S(x, -7, -11, 4, 12, 2) },
  temple: (b, M, K, c) => { K.cap(9, 4, 14); for (const x of [7, -9]) { const e = K.braid(x, 13, 7, 9, 2); b(x, e[1], 7, 2, 2, 2, '#c8ccd6') } K.S(-6, 12, 8, 4, 3, 1); K.S(2, 12, 8, 4, 3, 1) },
  // женские
  long: (b, M, K, c) => { K.cap(-12, -14, 14, 5); K.MS(9, -10, 0, 1, 22, 6); for (let i = 0; i < 6; i++) K.MS(1 + i, 14 - (i * i >> 2), 8, 2, 3 + (i * i >> 2), 2); K.S(-7, -16, -10, 14, 3, 2) },
  bob: (b, M, K, c) => { K.cap(1, 1, 11, 6); K.MS(8, 0, 4, 2, 14, 6); K.S(-8, 11, 8, 16, 6, 2); b(-8, 16, 10, 16, 1, 1, c.hd); M(9, 0, -8, 2, 3, 15, c.hr); b(-8, 14, 10, 16, 1, 1, c.hl) },
  pony: (b, M, K, c) => { K.cap(9, 7, 14, 2); for (let i = 0; i < 5; i++) K.S(-8 + i * 2, 12 + (i >> 1), 8, 2, 5 - (i >> 1), 2); b(-3, 11, -13, 6, 3, 4, c.t); K.S(-3, -2, -15, 6, 14, 4); K.S(-4, 0, -16, 8, 8, 4); K.S(-2, -8, -15, 4, 6, 3); K.MS(8, 4, 5, 1, 9, 2) },
  braids: (b, M, K, c) => { K.cap(9, 5, 13); b(-1, 18, -8, 2, 1, 16, sh(c.sk, .85)); for (const s of [1, -1]) { const x = s > 0 ? 8 : -11, e = K.braid(x, 7, 2, 10, 3); b(x, e[1] + 1, 2, 3, 2, 3, c.t); K.S(x, e[1] - 3, 2, 3, 4, 2) } K.MS(2, 12, 8, 6, 3, 1) },
  bun: (b, M, K, c) => { K.cap(9, 6, 14, 1); K.ball(0, 21, -7, 5.4, 4.6, 5); b(-4, 17, -10, 8, 1, 8, c.t); K.MS(7, 4, 7, 1, 10, 2); b(-7, 23, -7, 14, 1, 1, '#e0b44c'); b(6, 22, -7, 2, 3, 1, '#e8484a') },
  curls: (b, M, K, c) => { K.cap(6, 2, 14); for (let i = 0; i < 88; i++) { const a = h3(i, 5, 2) * PI * 1.36 + PI * .82, y = -5 + (h3(i, 7, 2) * 23 | 0), r = 10 + (y < 5 ? 1.5 : 0); b(round(cos(a) * r) - 1, y, round(sin(a) * r), 3, 3, 3, i % 4 === 0 ? c.hl : i % 4 === 1 ? c.hd : c.hr) } for (const [x, y] of [[-9, 13], [-6, 14], [-3, 13], [1, 14], [4, 13], [7, 13]]) b(x, y, 8, 3, 3, 2, x % 2 ? c.hl : c.hr) },
  twintails: (b, M, K, c) => { K.cap(9, 7, 12); K.S(-7, 11, 8, 14, 5, 2); for (const s of [1, -1]) { const x = s > 0 ? 9 : -13; b(x, 12, -4, 4, 4, 5, c.t); for (let i = 0; i < 13; i++) { const X = x + s * round(3 * sin(i / 13 * PI)); K.S(X, 11 - i * 2, -4 + (i >> 3), i > 9 ? 3 : 5, 2, i > 9 ? 3 : 5) } } K.MS(7, 5, 7, 1, 8, 2) },
  pixie: (b, M, K, c) => { K.cap(10, 6, 14, 1); for (let i = 0; i < 8; i++) K.S(-9 + i * 2, 8 + i, 8, 2, 9 - i, 2); K.S(-10, 7, 4, 2, 9, 5); K.MS(8, 7, 0, 1, 5, 3); K.S(-6, 19, -5, 8, 1, 10); K.S(-6, 4, -10, 12, 3, 1) },
  wavy: (b, M, K, c) => { K.cap(6, 2, 14, 5); for (let y = 14; y > -19; y--) { const q = round(1.4 * sin(y * .62)); M(9 + q, y, -8, 2, 1, 13, y % 5 === 0 ? c.hl : y % 5 === 3 ? c.hd : c.hr); b(-10, y, -11 + (q >> 1), 20, 1, 3, y % 5 === 0 ? c.hl : y % 5 === 3 ? c.hd : c.hr) } for (let i = 0; i < 7; i++) K.S(-8 + i, 15 - i, 8, 2, 2 + i, 2); K.S(1, 13, 8, 7, 4, 2) },
  halfup: (b, M, K, c) => { K.cap(-8, -10, 14, 2); K.ball(0, 17, -11, 4, 3.6, 3); b(-3, 13, -12, 6, 2, 3, c.t); M(8, 11, -4, 2, 2, 10, c.hl); K.MS(5, 11, 8, 3, 5, 2); K.MS(7, 2, 8, 1, 9, 1) },
  crown: (b, M, K, c) => { K.cap(7, 4, 14); for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2; b(round(cos(a) * 9.6) - 2, 15 + (i % 2), round(sin(a) * 9.4) - 1, 3, 3, 3, i % 3 === 0 ? c.hl : i % 3 === 1 ? c.hd : c.hr) } for (const [x, z] of [[-6, 9], [5, 9], [-10, 3], [9, 3]]) b(x, 18, z, 2, 1, 1, '#fff0f4') },
  bangs: (b, M, K, c) => { K.cap(-4, -6, 10, 6); K.S(-8, 10, 8, 16, 7, 2); K.MS(8, -5, 5, 2, 20, 4); b(-8, 15, 10, 16, 1, 1, c.hl); for (const x of [-7, -3, 2, 6]) b(x, 9, 8, 1, 1, 1, c.hd) },
  plait: (b, M, K, c) => { K.cap(9, 7, 14, 2); for (let i = 0; i < 5; i++) K.MS(3 + i, 14 - i, 8, 1, 2 + i, 2); const e = K.braid(-3, 11, -14, 16, 5); b(-3, e[1] + 1, -14, 5, 2, 5, c.t); K.S(-2, e[1] - 4, -13, 4, 5, 3) },
  afro: (b, M, K, c) => { for (let x = -15; x < 15; x++) for (let y = 3; y < 30; y++) for (let z = -15; z < 11; z++) { const q = (x + .5) ** 2 / 210 + (y - 15) ** 2 / 175 + (z + 2) ** 2 / 165; if (q > 1 || q < .72 || (z > 5 && y < 15 && abs(x + .5) < 9)) continue; b(x, y, z, 1, 1, 1, h3(x >> 1, y >> 1, z >> 1) < .2 ? c.hl : h3(x >> 1, y >> 1, z >> 1) > .72 ? c.hd : c.hr) } K.T(-8, 15, -8, 16, 2, 17) },
  hime: (b, M, K, c) => { K.cap(-14, -18, 10, 0); K.S(-7, 10, 8, 14, 7, 2); K.MS(7, 1, 3, 3, 15, 7); b(-8, 17, 9, 16, 1, 1, c.hl); K.S(-9, -20, -11, 18, 34, 2); M(9, -14, -8, 1, 26, 6, c.hd) },
  highpony: (b, M, K, c) => { K.cap(10, 7, 15, 0); K.T(-7, 15, 8, 14, 2, 1); K.S(-3, 18, -9, 6, 3, 5); b(-4, 20, -10, 8, 2, 7, c.t); for (let i = 0; i < 17; i++) { const z = -10 - round(7 * sin(min(1, i / 7) * PI / 2)), w = i > 13 ? 4 : i > 3 ? 8 : 6; K.S(-w / 2, 23 - i * 2, z, w, 2, i > 13 ? 3 : 4) } K.S(-4, 21, -14, 8, 3, 6); K.MS(7, 3, 7, 1, 11, 2) },
  sidepony: (b, M, K, c) => { K.cap(9, 5, 14, 3); for (let i = 0; i < 7; i++) K.S(6 - i * 2, 13 - (i >> 1), 8, 2, 4 + (i >> 1), 2); b(8, 6, 1, 5, 3, 5, c.t); for (let i = 0; i < 11; i++) K.S(8 - (i > 6 ? 1 : 0), 4 - i * 2, 2 + (i > 2 ? 2 : 0), i > 8 ? 3 : 5, 2, i > 8 ? 3 : 5) },
  drills: (b, M, K, c) => { K.cap(9, 4, 12); K.S(-7, 11, 8, 14, 5, 2); M(8, 11, -2, 3, 3, 5, c.t); for (const s of [1, -1]) for (const z of [-7, -1]) for (let i = 0; i < 20; i++) { const w = i > 15 ? 2 : i > 10 ? 3 : 4, q = i % 4; b(s > 0 ? 9 : -9 - w, 9 - i, z, w, 1, w + 1, q === 0 ? c.hl : q === 3 ? c.hd : c.hr); if (q > 1 && w > 2) b(s > 0 ? 9 + w : -10 - w, 9 - i, z + 1, 1, 1, 3, c.hr) } },
  spacebuns: (b, M, K, c) => { K.cap(8, 5, 13); for (const s of [-1, 1]) { K.ball(s * 8 - .5, 21, -2, 4.8, 4.6, 4.8); b(s > 0 ? 5 : -10, 16, -5, 5, 1, 6, c.t) } K.MS(3, 11, 8, 5, 5, 2); K.MS(8, 0, 3, 1, 12, 3) },
  sideplait: (b, M, K, c) => { K.cap(8, 3, 14); for (let i = 0; i < 8; i++) K.S(-9 + i * 2, 11 + (i >> 1), 8, 2, 6 - (i >> 1), 2); K.S(-6, 2, -12, 12, 5, 2); const e = K.braid(7, 5, 3, 12, 5, 0, .12); b(e[0], e[1] + 1, e[2], 5, 2, 5, c.t); K.S(e[0] + 1, e[1] - 4, e[2] + 1, 3, 5, 3) },
  waterfall: (b, M, K, c) => { K.cap(-10, -13, 14, 1); for (let i = 0; i < 13; i++) { const z = 7 - i, y = 13 - (i >> 1); for (const x of [9, -11]) b(x, y, z, 2, 3, 2, i % 2 ? c.hl : c.hd) } K.S(-9, -16, -11, 18, 23, 2); for (const x of [-7, -3, 1, 5]) { K.S(x, -14, -12, 2, 18, 1) } for (const [x, y] of [[-6, 5], [-1, 4], [4, 5]]) b(x, y, -12, 2, 2, 1, '#ffd8ec'); K.MS(2, 13, 8, 6, 4, 2) },
  shag: (b, M, K, c) => { K.cap(2, 0, 14, 5); for (const [y, r, n] of [[9, 10, 6], [3, 11, 7], [-4, 11, 6]]) for (let i = 0; i < 18; i++) { const a = PI * .94 + i / 17 * PI * 1.12; b(round(cos(a) * r) - 1, y - (i % 2) * 2, round(sin(a) * r), 3, n, 2, i % 4 ? c.hr : c.hl) } for (const [x, y] of [[-8, 9], [-6, 11], [-4, 12], [2, 12], [4, 11], [6, 9]]) K.S(x, y, 8, 2, 17 - y, 2) },
  ribbon: (b, M, K, c) => { K.cap(-6, -11, 12, 5); K.S(-8, 11, 8, 7, 6, 2); K.S(1, 12, 8, 7, 5, 2); M(8, -8, 3, 2, 10, 4, c.hr); b(-9, 17, -2, 18, 2, 3, c.t); b(-1, 19, -2, 2, 3, 3, sh(c.t, .7)); M(1, 19, -2, 6, 5, 3, c.t); M(2, 20, -1, 4, 3, 3, sh(c.t, 1.25)); M(6, 18, -2, 2, 2, 3, c.t) },
  curlybob: (b, M, K, c) => { K.cap(4, 3, 14); for (let i = 0; i < 70; i++) { const a = PI * .86 + h3(i, 3, 6) * PI * 1.28, y = 1 + (h3(i, 4, 6) * 14 | 0); b(round(cos(a) * 11) - 1, y, round(sin(a) * 10.4), 3, 3, 3, i % 5 === 0 ? c.hl : i % 5 === 1 ? c.hd : c.hr) } K.S(-8, 14, 8, 5, 3, 2); K.S(-3, 12, 8, 11, 5, 2); for (const x of [3, 6]) b(x, 11, 9, 3, 3, 2, c.hl); b(-9, 12, 8, 3, 3, 2, '#e8c050') },
}
// ─── Бороды: симметричные, доступны всем ───
function beard(b, M, L, c, d) {
  const { hr, hl, hd, sk } = c, F = (x, y, w, h, z = 8, t = 1, q = hr) => b(x, y, z, w, h, t, q), st = (y0, y1, x0, z = 8, t = 2) => { for (let x = -x0; x < x0; x++) b(x, y0, z, 1, y1 - y0, t, h3(x, 5, 1) < .18 ? hl : h3(x, 5, 1) > .75 ? hd : hr) }, mus = () => { F(-3, 3, 6, 1, 8, 2); M(3, 2, 8, 1, 2, 2, hr); b(-1, 3, 9, 2, 1, 1, hd) }
  if (d === 1) { F(-4, 3, 8, 1, 8, 2); M(3, 2, 8, 2, 1, 2, hr) }
  else if (d === 2) { st(-3, 1, 3, 7, 3); F(-1, -5, 2, 2, 8, 2, hl) } else if (d === 3) { M(6, 0, 1, 3, 6, 6, hr); st(-7, 1, 6, 6, 4); st(-10, -7, 4, 6, 3); M(4, 1, 8, 4, 3, 1, hr); mus(); F(-1, -9, 2, 6, 10, 1, hl) }
  else if (d === 4) { const a = mix(sk, hr, .5), e = mix(sk, hr, .3); for (let x = -8; x < 8; x++) for (let y = 0; y < 5; y++) { if (y > 1 && abs(x + .5) < 4 && y < 3) continue; if (y > 2 && abs(x + .5) < 6 && y !== 4) continue; if (y === 4 && (abs(x + .5) > 4 || abs(x + .5) < 1)) { if (abs(x + .5) < 6) continue } b(x, y, 7, 1, 1, 1, (x + y) & 1 ? a : e) } M(7, 0, -2, 1, 6, 9, e) }
  else if (d === 5) { M(8, 2, 0, 1, 11, 4, hr); M(6, 1, 7, 2, 6, 2, hr); M(8, 1, 3, 1, 5, 4, hd) } else if (d === 6) { F(-1, 0, 2, 2, 8, 1); st(-6, 0, 2, 7, 3); F(-1, -8, 2, 2, 8, 2, hl) }
  else if (d === 7) { M(6, 0, 1, 3, 6, 6, hr); st(-8, 1, 7, 6, 4); st(-17, -8, 5, 6, 4); st(-22, -17, 3, 6, 3); mus(); F(-1, -20, 2, 16, 10, 1, hl); b(-4, -15, 6, 8, 1, 5, '#b08d4a') } else if (d === 8) { M(6, 0, 1, 3, 5, 6, hr); st(-4, 1, 6, 6, 4); mus(); M(2, -13, 6, 4, 10, 3, hr); M(3, -15, 7, 2, 3, 2, hl) }
  else if (d === 9) { F(-4, 3, 8, 1, 8, 2); M(3, -3, 8, 2, 7, 2, hr); M(4, -4, 8, 1, 2, 2, hl) } else if (d === 10) { mus(); M(3, 0, 8, 1, 3, 1, hr); st(-3, 1, 3, 8, 2) } else if (d === 11) { F(-3, 3, 6, 1, 8, 2); M(3, 3, 8, 3, 1, 2, hr); M(6, 4, 8, 1, 2, 1, hr); M(5, 6, 8, 1, 1, 1, hl) }
  else if (d === 12) { M(6, 0, 1, 3, 6, 6, hr); st(-5, 1, 6, 6, 4); mus(); for (const x of [-5, 2]) { for (let i = 0; i < 6; i++) b(x, -7 - i * 2, 7, 3, 2, 3, i % 2 ? hr : hl); b(x, -13, 7, 3, 1, 3, '#d8b04a'); b(x, -19, 7, 3, 2, 3, '#d8b04a') } } else if (d === 13) { M(6, 0, 0, 3, 7, 7, hr); st(-9, 1, 8, 6, 5); st(-12, -9, 7, 6, 4); mus() } else if (d === 14) { M(7, 0, 0, 2, 8, 6, hr); st(-3, 1, 7, 6, 3); M(5, 1, 7, 3, 2, 2, hr) }
}
// ─── Уши: рисуются последними, поэтому эльфа всегда видно ───
function ears(b, M, L, c) {
  const { sk } = c, inn = mix(sk, '#d85a5a', lum(sk) < .3 ? .22 : .3)
  if (!L.ears) { M(8, 5, -2, 1, 5, 3, sk); M(8, 6, 0, 1, 3, 1, inn); return }
  if (L.tusks) { for (let i = 0; i < 6; i++) { M(8 + i, 5 + i, -2, 1, max(1, 5 - i), 2, sk) } M(9, 6, -1, 2, 2, 1, inn); return }
  const e = [[13, .55, 7], [15, .1, 6], [11, 1.05, 7], [13, -.45, 6], [11, .7, 8], [18, .7, 7]][L.er | 0] || [13, .55, 7], [n, up, h] = e
  for (let i = 0; i < n; i++) { const t = i / n, H = max(1, round(h * (1 - t) ** .8)), y = round(5 + i * up); M(8 + i, y, -3 - (i > 6 ? 1 : 0), 1, H, 2, i > n - 3 ? mix(sk, '#e07060', .16) : sk); if (H > 2 && i > 1) M(8 + i, y + 1, -2 - (i > 6 ? 1 : 0), 1, H - 2, 1, inn) }
}
const NAME = L => L.bald ? null : L.mohawk ? 'mohawk' : L.hs || (L.long ? L.fem ? 'long' : 'longback' : L.messy ? 'messy' : L.fem ? 'bob' : 'side')
// b — мелкие кубики, big — обычные (для вещей, нарисованных раньше)
export function head(b, big, L, c, extra) {
  const M = (x, y, z, w, h, d, q, g) => { b(x, y, z, w, h, d, q, g); b(-x - w, y, z, w, h, d, q, g) }, { sk } = c, fem = L.fem, low = mix(sk, '#2a1018', .16)
  b(-8, 0, -8, 16, 16, 16, sk); b(-8, 0, -8, 16, 1, 15, low)
  // овал лица: у девушек подбородок уже, у мужчин челюсть шире
  const cut = [fem ? [4, 2, 1] : [1], fem ? [5, 3, 2, 1] : [3, 2, 1], fem ? [2, 1] : [0], fem ? [3, 1] : [2, 1], fem ? [6, 4, 3, 2, 1] : [5, 3, 2, 1]][L.fs | 0] || [1]; cut.forEach((n, y) => { for (let i = 0; i < n; i++) M(7 - i, y, -2, 1, 1, 10, null) }); if (!fem && !L.fs) M(6, 0, 6, 1, 1, 2, low)
  if (L.fs === 2 && !fem) M(8, 0, 0, 1, 4, 6, sk); if (L.fs === 3) M(8, 2, 2, 1, 4, 4, sk); if (L.fs === 1 || L.fs === 4) M(6, 3, 7, 1, 2, 1, low)
  visage(b, M, L, c)
  const open = !L.hood, K = hairKit(b, c, L), st = open && NAME(L); if (st && HAIRS[st]) HAIRS[st](b, M, K, c)
  if (L.ep) { const x = L.ep === 1 ? 1 : -7; b(x, 5, 8, 6, 5, 1, '#17111a'); b(-9, 11, 8, 18, 1, 1, '#17111a'); M(8, 11, -8, 2, 1, 17, '#17111a'); b(x + (L.ep === 1 ? 5 : 0), 9, 8, 1, 3, 1, '#17111a') }
  const bd = L.bd || (L.beard ? 3 : 0); if (bd && open) beard(b, M, L, c, bd)
  extra(big)
  if (open && !L.cap && L.hat !== 2 || L.ears) ears(b, M, L, c)
}
export const HAIR_IDS = Object.keys(HAIRS)
