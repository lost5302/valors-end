// Корабли из цветных брусков: корпус по шпангоутам, паруса с ветром, флаг, пушки. Нос смотрит в −z.
import * as THREE from 'three'
import { sharedMat, shade } from '../game/voxel.js'
import { foam } from './water.js'
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math
const C = new THREE.Color(), O = new THREE.Object3D(), V = new THREE.Vector3(), N = new THREE.Vector3(), M3 = new THREE.Matrix3(), CUBE = (() => { const g = new THREE.BoxGeometry(1, 1, 1); return { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index.array } })()
export const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
// b(x,y,z,w,h,d,цвет,rx,ry,rz,светится): середина бруска
export function bricks(seed = 1) {
  const pos = [], nor = [], col = [], em = [], idx = [], r = rng(seed)
  const b = (x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0, gl = 0) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.set(w, h, d); O.updateMatrix(); M3.getNormalMatrix(O.matrix); const s = pos.length / 3, k = gl ? 1 : .9 + r() * .2; C.set(c); for (let i = 0; i < 24; i++) { V.fromArray(CUBE.p, i * 3).applyMatrix4(O.matrix); N.fromArray(CUBE.n, i * 3).applyMatrix3(M3).normalize(); pos.push(V.x, V.y, V.z); nor.push(N.x, N.y, N.z); col.push(C.r * k, C.g * k, C.b * k); em.push(gl) } for (const i of CUBE.i) idx.push(s + i) }
  // брус между двумя точками
  const line = (a, q, t, c, gl) => { const dx = q[0] - a[0], dy = q[1] - a[1], dz = q[2] - a[2], L = hypot(dx, dy, dz), h = hypot(dx, dz); b((a[0] + q[0]) / 2, (a[1] + q[1]) / 2, (a[2] + q[2]) / 2, t, t, L, c, -atan2(dy, h), atan2(dx, dz), 0, gl) }
  return { b, line, r, pick: a => a[(r() * a.length) | 0], geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(em, 1)); g.setIndex(idx); return g }, mesh() { const m = new THREE.Mesh(this.geo(), sharedMat); m.castShadow = m.receiveShadow = true; return m } }
}
export const BOW = 14, STERN = 12, HALF = 3.6
export const halfAt = (z, z0 = -BOW) => { const u = max(0, min(1, (z - z0) / (STERN - z0))); return HALF * min(1, (u / .42) ** .62) * (1 - .24 * max(0, min(1, (u - .6) / .4))) }
const ST = [4.1, 5.5], FC = [-8.9, -7.7] // трапы на корму и на бак
export const deckY = (x, z) => z > ST[1] ? 3.7 : z > ST[0] ? 2.2 + 1.5 * (z - ST[0]) / (ST[1] - ST[0]) : z < FC[0] ? 3.1 : z < FC[1] ? 2.2 + .9 * (FC[1] - z) / (FC[1] - FC[0]) : 2.2
const gun = z => deckY(0, z > ST[0] && z < ST[1] ? ST[1] + 1 : z) + .95 + .9 * (z / 13) ** 2
export const GUNS = [-4.7, -2.3, .1, 2.5]
const MASTS = [[-.9, .34], [-6.5, .3], [7.9, .24]]
// по палубе ходят ногами: борта, мачты, люк, пушки
export function solid(x, z) {
  if (z < -12.2 || z > 11.3 || abs(x) > halfAt(z) - .62) return true; if (z > ST[0] - .15 && z < ST[1] + .1 && (abs(x) < 1.35 || abs(x) > 2.75)) return true; if (z > FC[0] - .1 && z < FC[1] + .1 && abs(x) > .95) return true
  for (const [m, r] of MASTS) if (hypot(x, z - m) < r + .4) return true; if (abs(x) < 1.2 && z > .35 && z < 3.25) return true; if (abs(x) < .75 && z > 9.1 && z < 9.75) return true
  for (const g of GUNS) if (abs(z - g) < .62 && abs(x) > halfAt(g) - 1.4) return true; return false
}
export const PAINT = {
  mine: { hull: ['#7a5232', '#6c4629', '#85603a'], tar: ['#2c241f', '#332a24'], band: '#2f7f86', trim: '#b07c2c', deck: ['#a37a4c', '#96703f', '#ae8656', '#8c673a'], mast: '#6e4a2c', sail: ['#eadfc4', '#dccfb0'], ink: '#2f7f86', lamp: '#ffc46a' },
  tsar: { hull: ['#2c2528', '#352c2f', '#251f23'], tar: ['#17131a', '#1d1820'], band: '#8a1f28', trim: '#a87c2a', deck: ['#6a5140', '#5d4738', '#745a47', '#533f32'], mast: '#3a2c28', sail: ['#8a2430', '#741c28'], ink: '#e8c25a', lamp: '#ff6a4a' },
}
Object.assign(PAINT, {
  rat: { ...PAINT.mine, hull: ['#6a5a3a', '#5c4e32', '#786642'], band: '#8a7a2a', trim: '#8a7a4a', sail: ['#a89a70', '#988a62'], ink: '#3a2a1a', flag: '#4a4a2a', mark: 'skull' }, goose: { ...PAINT.mine, hull: ['#c8a878', '#b89868', '#d8b888'], band: '#c8623a', trim: '#e8c05a', sail: ['#fff4dc', '#f4e4c4'], ink: '#d88a3a', flag: '#c8623a', mark: 'sun' },
  widow: { ...PAINT.tsar, hull: ['#241c2c', '#2c2234', '#1e1726'], band: '#6a4a9a', trim: '#8a6ab0', sail: ['#1e1826', '#2a2234'], ink: '#b08af0', lamp: '#b08aff', flag: '#1a1420', mark: 'star' }, silent: { ...PAINT.tsar, hull: ['#5a5a64', '#50505a', '#66666f'], band: '#3a3a44', trim: '#7a7a86', sail: ['#8a8a94', '#7c7c86'], ink: '#3a3a44', lamp: '#d8e8f0', flag: '#4a4a54', mark: 'wave' },
  law: { ...PAINT.tsar, hull: ['#4a1820', '#561e28', '#3e141a'], band: '#e8c25a', trim: '#e8c25a', sail: ['#e8dcc0', '#d8ccb0'], ink: '#a82a3a', lamp: '#ffd86a' }, ghost: { hull: ['#4a7a74', '#406c66', '#548a82'], tar: ['#24403e', '#1e3634'], band: '#8affe8', trim: '#8ac8bc', deck: ['#5a8a82', '#4e7c74', '#66968e', '#46706a'], mast: '#3a625c', sail: ['#9adcd0', '#84c8bc'], ink: '#2a5a54', lamp: '#8affe8', flag: '#2a5a54', mark: 'crown' },
  trade: { ...PAINT.mine, hull: ['#8a5a3a', '#7c5034', '#986444'], band: '#3a8a5a', trim: '#d8b45a', sail: ['#f4e0b0', '#e4d0a0'], ink: '#3a8a5a', flag: '#3a8a5a', mark: 'anchor' }, corsair: { ...PAINT.mine, hull: ['#3a2c28', '#443430', '#30241f'], band: '#a83a34', trim: '#8a6a3a', sail: ['#2a2428', '#221d21'], ink: '#d8c8a8', flag: '#141014', mark: 'skull', lamp: '#ff8a4a' },
})
const tex = c => { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t }
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c }
const CROWN = ['..#...#...#..', '..##..#..##..', '..###.#.###..', '..#########..', '.............', '..####.####..', '..####..###..'], EYE = ['....#.#.#....', '...#######...', '.............', '...#######...', '.##.......##.', '#...#####...#', '.##.......##.', '...#######...']
function cloth(P, mark, seed) { const r = rng(seed); return tex(cv(64, 56, (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = x % 13 === 0 ? .86 : 1, k = s * (.93 + r() * .1) * (.93 + .09 * sin(x * .5) * sin(y * .13)); g.fillStyle = shade(P.sail[((x / 13) | 0) % 2], k); g.fillRect(x, y, 1, 1) } for (let y = 9; y < h; y += 15) { g.fillStyle = '#00000022'; g.fillRect(0, y, w, 1); for (let x = 3; x < w; x += 6) { g.fillStyle = '#00000044'; g.fillRect(x, y, 1, 4) } }
  for (let i = 0; i < 4; i++) { const x = 4 + r() * 50, y = 6 + r() * 40; g.fillStyle = shade(P.sail[1], .8 + r() * .1); g.fillRect(x | 0, y | 0, 7, 6); g.strokeStyle = '#0003'; g.strokeRect((x | 0) + .5, (y | 0) + .5, 6, 5) } if (mark) { g.fillStyle = P.ink; const s = 3, mw = mark[0].length * s; mark.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') { g.globalAlpha = .75 + r() * .25; g.fillRect((w - mw) / 2 + x * s, 14 + y * s, s, s) } })); g.globalAlpha = 1 } })) }
export const MARKS = { crown: CROWN, wave: ['.............', '...##....##..', '..#..#..#..#.', '.#....##....#', '...##....##..', '..#..#..#..#.', '.#....##....#'], anchor: ['.....###.....', '.....#.#.....', '....#####....', '......#......', '.#....#....#.', '.##...#...##.', '..#########..', '....#####....'], star: ['......#......', '.....###.....', '.###########.', '...#######...', '....#####....', '...###.###...', '..##.....##..'], skull: ['...#######...', '..#########..', '..#..###..#..', '..#..###..#..', '..#########..', '....#.#.#....', '....#.#.#....'], nail: ['....#####....', '....#####....', '......#......', '......#......', '......#......', '......#......', '......#......'], wolf: ['..#.......#..', '..##.....##..', '..#########..', '..#.#####.#..', '...#######...', '....#####....', '.....###.....'], sun: ['..#...#...#..', '....#####....', '...#######...', '.#.#######.#.', '...#######...', '....#####....', '..#...#...#..'] }
export const MARK_N = { crown: 'Расколотая корона', wave: 'Волны', anchor: 'Якорь', star: 'Звезда', skull: 'Череп', nail: 'Гвоздь', wolf: 'Волк', sun: 'Рассвет' }
const lum = c => { const q = new THREE.Color(c); return q.getHSL({}).l }
const WIND = { uT: { value: 0 } }
function sailMat(map, mode) { // mode 0: прямой парус, 1: косой, 2: флаг
  const u = { uO: { value: 1 }, uFill: { value: .6 }, uSee: { value: 0 }, uHole: { value: 0 }, uF: { value: foam() }, uT: WIND.uT }, m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }); m.userData.u = u; m.userData.noDetail = 1
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform float uO,uFill,uT;varying vec2 vU2;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal=normalize(vec3(cos(uv.x*3.1416)*${mode ? '.2' : '.75'}*uFill,(uv.y-.5)*${mode ? '.2' : '-.7'}*uFill,1.));`).replace('#include <begin_vertex>', `vec3 transformed=vec3(position);vU2=uv;float t1=1.-uv.y;
   ${mode === 2 ? 'float w2=uv.x;transformed.z+=(sin(uT*7.-uv.x*7.)*.24+sin(uT*4.3-uv.x*4.+uv.y)*.2)*w2;transformed.y-=w2*w2*.3;' : `transformed.y*=mix(.09,1.,uO);float b=sin(uv.x*3.1416)*sin(3.1416*min(1.,.1+t1*.8));transformed.z-=b*uFill*uO*${mode ? '1.1' : '1.75'}+sin(uT*2.6+uv.x*5.+uv.y*4.)*.07*uO+sin(uT*11.+uv.y*20.)*.05*(1.-uFill)*uO;`}`)
    s.fragmentShader = 'uniform float uSee,uHole;uniform sampler2D uF;varying vec2 vU2;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n if(uSee>.01){vec2 q=floor(gl_FragCoord.xy);if(fract(dot(q,vec2(.5,.25)))<uSee)discard;}if(uHole>.01&&texture2D(uF,vU2*.42+.1).g<uHole*.62)discard;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.2;') }
  m.customProgramCacheKey = () => 'sail' + mode; return m
}
export const windTime = t => { WIND.uT.value = t }
// Своя раскраска: имя, флаг, паруса, корпус и фигура на носу выбираются на верфи
export const HULLS = { oak: ['Дуб', ['#7a5232', '#6c4629', '#85603a']], ash: ['Гарь', ['#3a3234', '#443a3a', '#322a2e']], wine: ['Вишня', ['#6a2f2c', '#7a3832', '#5c2826']], moss: ['Мох', ['#4a5a3a', '#54663f', '#40503a']], sea: ['Морская', ['#2f5a66', '#386874', '#284e5a']], bone: ['Кость', ['#b8a888', '#c4b494', '#a8987a']] }
export const SAILS = { linen: ['Лён', ['#eadfc4', '#dccfb0']], night: ['Ночь', ['#2c3a5a', '#25324e']], blood: ['Закат', ['#b8483a', '#a23c32']], sea: ['Бирюза', ['#4fa8a0', '#44968e']], gold: ['Пшеница', ['#dcb45a', '#ccA24a']], black: ['Уголь', ['#2a262c', '#221f25']], rose: ['Рассвет', ['#e0a0a0', '#d08e90']], moss: ['Хвоя', ['#5a7a4a', '#4e6c40']] }
export const INKS = ['#2f7f86', '#e8dcc0', '#1c2028', '#c8a83a', '#a83a34', '#7affe8', '#d8a0e0', '#5a8a3a'], FLAGS = ['#1c2a38', '#a83a34', '#e8dcc0', '#2f7f86', '#3a2a4a', '#c8a83a', '#2f5a3a', '#0f0d12']
export const FIGS = { horse: 'Деревянный конь', whale: 'Кит', serpent: 'Змея Сада', maid: 'Женщина с фонарём', wolf: 'Седой волк', nail: 'Последний Гвоздь' }
export const DEF = { name: 'Второе Утро', hull: 'oak', sail: 'linen', ink: 0, flag: 0, mark: 'crown', fig: 'horse', up: {} }
export const lookOf = (o, save) => { const q = { ...DEF, ...o }; return { kit: save?.kit || {}, tro: save?.tro || [], up: q.up || {}, paint: { hull: (HULLS[q.hull] || HULLS.oak)[1], sail: (SAILS[q.sail] || SAILS.linen)[1], ink: INKS[q.ink] || INKS[0], band: INKS[q.ink] || INKS[0], flag: FLAGS[q.flag] || FLAGS[0] }, mark: MARKS[q.mark] ? q.mark : 'crown', fig: FIGS[q.fig] ? q.fig : 'horse' } }
const FIG = {
  horse(b, P) { b(0, 3.9, -14.3, .62, 1.4, .8, '#b8854a', .5); b(0, 4.7, -14.9, .56, .7, .8, '#c49254', .2); b(0, 4.5, -15.5, .46, .46, .8, '#c49254', .35); for (const s of [-1, 1]) { b(s * .2, 5.2, -14.7, .14, .36, .14, '#b8854a'); b(s * .29, 4.8, -15.1, .06, .13, .15, '#7affe8', 0, 0, 0, 1) } for (let i = 0; i < 5; i++) b(0, 5 - i * .34, -14.35 + i * .13, .16, .36, .34, P.band) },
  whale(b, P) { b(0, 4.2, -14.9, 1.3, 1.1, 1.9, '#37606f', .25); b(0, 3.75, -15.1, 1.1, .4, 1.7, '#c8d8d8', .25); for (const s of [-1, 1]) { b(s * .67, 4.3, -15.4, .06, .18, .22, '#ffc85a', 0, 0, 0, 1); b(s * .9, 3.7, -14.6, .7, .12, .5, '#2f5260', 0, 0, -s * .5) } b(0, 5, -14.6, .2, .6, .2, '#8affe8', 0, 0, 0, 1); void P },
  serpent(b, P) { for (let i = 0; i < 9; i++) b(Math.sin(i * .9) * .3, 3.3 + i * .27, -14.2 - Math.sin(i * .35) * 1.1, .56, .4, .56, i % 2 ? '#2f7a5a' : '#3f8f6a', 0, i * .2); b(0, 5.8, -14.9, .8, .46, 1.1, '#3f8f6a', .2); for (const s of [-1, 1]) b(s * .3, 5.95, -15.4, .12, .16, .1, '#ffd84a', 0, 0, 0, 1); b(0, 5.6, -15.7, .08, .06, .6, '#ff5a6a'); void P },
  maid(b, P) { b(0, 4, -14.4, .8, 1.5, .7, P.band, .35); b(0, 5, -14.9, .5, .5, .5, '#e0b898'); b(0, 5.25, -14.75, .6, .4, .6, '#8a3a2a'); b(0, 4.8, -14.6, .5, .9, .2, '#8a3a2a', .2); b(.45, 4.5, -15.2, .16, .16, .9, '#e0b898', -.3); b(.45, 4.45, -15.75, .3, .42, .3, '#ffc46a', 0, 0, 0, 1); b(.45, 4.72, -15.75, .4, .08, .4, '#3a2a20') },
  wolf(b, P) { b(0, 4, -14.4, .8, 1.2, 1, '#8a8a94', .45); b(0, 4.8, -14.9, .72, .7, .8, '#a0a0aa'); b(0, 4.62, -15.45, .4, .34, .6, '#c8c8d0'); b(0, 4.7, -15.77, .18, .14, .1, '#1a1a20'); for (const s of [-1, 1]) { b(s * .24, 5.3, -14.75, .18, .36, .14, '#8a8a94'); b(s * .2, 4.95, -15.28, .12, .1, .08, '#ffe08a', 0, 0, 0, 1) } void P },
  nail(b, P) { b(0, 4.4, -15.3, .34, .34, 3.2, '#c8d0d8', .3); b(0, 3.95, -13.8, .9, .9, .26, '#9aa4b0', .3); b(0, 4.92, -17, .18, .18, .7, '#e8f0f8', .3); void P },
}
// Снаряжение и трофеи: каждая вещь видна на корабле
function KITS(b, line, r, P, o) {
  const K = o.kit || {}, U = o.up || {}, Tr = o.tro || []
  if (K.ram) { for (let i = 0; i < 6; i++) b(0, .5 + i * .12, -13.6 - i * .55, 1.1 - i * .17, .9 - i * .12, .62, i % 2 ? '#8a94a0' : '#6a7480', -.1); b(0, 1.24, -17, .2, .24, .6, '#e8f0f8') }
  if (K.copper) for (let z = -10; z < 11; z += 1.3) for (const s of [-1, 1]) { const w = halfAt(z) * .86; for (let y = 0; y < 3; y++) b(s * (w + .08 + y * .12), .3 + y * .5, z, .1, .46, 1.24, ['#c87a4a', '#b86a3e', '#d88a58'][(y + (z | 0) + 20) % 3]) }
  if (K.mortar) { b(0, 3.35, -11.2, 1.5, .5, 1.3, P.mast); b(0, 3.95, -11.2, 1, 1, 1, '#33333c', -.6); b(0, 4.4, -11.55, 1.1, .3, 1.1, '#4a4a56', -.6); b(0, 4.5, -11.62, .6, .2, .6, '#0c0c10', -.6) }
  if (K.lamp) { b(0, 8.4, -7.4, .9, .16, .9, P.trim); b(0, 7.9, -7.4, .7, .9, .7, '#8affe8', 0, 0, 0, 1); b(0, 7.35, -7.4, .9, .16, .9, P.trim) }
  if (K.hold) for (const [x, z] of [[-1.9, -4.9], [2, -5.4], [-2.4, 6.9], [2.3, 7.2]]) { const y = z > 5 ? 3.7 : 2.2; b(x, y + .42, z, .84, .84, .84, '#8a6240'); b(x, y + .42, z, .9, .14, .9, '#5a3e28') }
  if (K.fire) for (const z of GUNS) for (const s of [-1, 1]) b(s * (halfAt(z) - 1.6), 2.4, z + .7, .4, .4, .4, '#ff7a2e', 0, 0, 0, 1)
  if (K.harpoon) { b(-.9, 3.6, -11.6, .3, 1, .3, P.mast); b(-.9, 4.2, -11.9, .3, .3, 2.2, '#5a6470'); b(-.9, 4.3, -13.4, .12, .12, 1.6, '#c8d8e4'); b(-.9, 3.3, -10.6, .8, .6, .8, '#c8b088') }
  if ((U.hull || 0) >= 3) for (let z = -8.6; z < 10; z += 2.4) for (const s of [-1, 1]) b(s * (halfAt(z) + .16), 2, z, .16, .8, 1.5, '#5a626e'); if ((U.hull || 0) >= 5) for (let z = -8.6; z < 10; z += 2.4) for (const s of [-1, 1]) b(s * (halfAt(z) + .26), 2, z, .1, .26, .5, P.trim)
  if ((U.guns || 0) >= 4) for (const s of [-1, 1]) for (const z of [6.4, 10.2]) { b(s * (halfAt(z) - .3), 5.3, z, 1.3, .3, .3, '#3a3a44'); b(s * (halfAt(z) - .1), 4.9, z, .2, .6, .2, '#4a4a52') }
  if ((U.sails || 0) >= 4) { for (const s of [-1, 1]) line([s * 4.3, 9.4, -1.2], [s * 6, 8.6, -.9], .14, P.mast) ; for (let i = 0; i < 8; i++) b(-1.4 + i * .4, 15.7, -.9, .3, .24, .06, i % 2 ? P.trim : P.ink) }
  if (Tr.includes('kraken')) for (let i = 0; i < 26; i++) { const a = i * .62, R = .56 - i * .008; b(sin(a) * R, 3 + i * .27, -.9 + cos(a) * R, .44 - i * .011, .34, .44 - i * .011, i % 3 ? '#8a3a6a' : '#a84a80', 0, a); if (i % 2) b(sin(a) * (R + .24), 3 + i * .27, -.9 + cos(a) * (R + .24), .12, .14, .12, '#f0c8dc') }
  if (Tr.includes('serpent')) { for (const s of [-1, 1]) { line([s * 1.4, 2.6, -12.4], [s * .9, 2.2, -16.4], .34, '#e8e0c8'); for (let i = 0; i < 5; i++) b(s * (1.34 - i * .1), 2.9, -12.9 - i * .8, .14, .5, .2, '#ffffff', 0, 0, s * .2) } line([.9, 2.2, -16.4], [-.9, 2.2, -16.4], .34, '#e8e0c8') }
  if (Tr.includes('crabking')) for (const s of [-1, 1]) { b(s * 2.6, 6, 12.6, .5, 1.6, .5, '#b8402c', 0, 0, s * .4); b(s * 3, 7.2, 12.6, 1, 1, .6, '#d8583c'); b(s * 3.3, 7.9, 12.6, .3, .8, .5, '#d8583c') }
  if (Tr.includes('siren')) { b(-2.4, 4.4, 9.2, .5, .5, 1, '#ffd0d8', .4, .4); b(-2.4, 4.6, 8.6, .8, .8, .4, '#ff9ab8', .4, .4) }
  if (Tr.includes('nobody')) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; b(cos(a) * .8, 5 + sin(a) * .8, 4.12, .46, .14, .14, '#7a9a90', 0, 0, a + PI / 2); if (i % 2) b(cos(a) * .4, 5 + sin(a) * .4, 4.12, .8, .08, .08, '#8affe8', 0, 0, a) }
  if (Tr.includes('ferapont')) { b(2.4, 7.6, 11.9, .12, 3.4, .12, P.mast); for (let i = 0; i < 5; i++) b(2.4, 8.4 - i * .3, 12.4 + i * .1, .06, .3, 1.1 - i * .2, '#a82a3a') }
}
// Первый шаг стройки: киль и рёбра на стапеле
export function makeKeel() { const B = bricks(6), { b, line } = B, g = new THREE.Group(); b(0, -1.5, -1, .5, .6, 25, '#6a4a30'); line([0, -1.6, -12.5], [0, 4, -14.6], .45, '#6a4a30'); line([0, -1.6, 11.5], [0, 4.4, 12.2], .45, '#5a3e28'); for (let z = -11.5; z < 11.6; z += 1.55) for (const s of [-1, 1]) { const w = halfAt(z), P = [[.1, -1.3], [w * .55, -1], [w * .82, 0], [w * .97, 1.4], [w, 3 + .5 * (z / 13) ** 2]]; for (let i = 0; i < 4; i++) line([s * P[i][0], P[i][1], z], [s * P[i + 1][0], P[i + 1][1], z], .24, ['#a37a4c', '#8a6440', '#96703f'][(i + (z | 0)) & 1 ? 1 : 0]) } for (const s of [-1, 1]) for (let z = -9; z < 9; z += 2.2) if ((z | 0) % 3) line([s * halfAt(z), 1.6, z], [s * halfAt(z + 2.2), 1.6, z + 2.2], .16, '#c09060'); g.add(B.mesh()); return { g, sails: [], guns: { L: [], R: [] }, update() { }, set sail(v) { }, set see(v) { }, hole() { } } }
// o.st: 1 корпус, 2 ещё мачты, 3 готов
export function makeShip(kind = 'mine', o = {}) {
  const P = { ...PAINT[kind], ...o.paint }, st = o.st || 3, B = bricks(kind === 'mine' ? 5 : 8), { b, line, r, pick } = B, g = new THREE.Group(), T = P.trim, tsar = kind === 'tsar' || kind === 'law'; if (P.mark && !o.mark) o = { ...o, mark: P.mark }
  // ── корпус ──
  for (let y = -1.5, j = 0; y < 5.8; y += .33, j++) {
    const z0 = -BOW + max(0, 2.2 - y) * .95, fl = y < 2 ? .56 + .44 * min(1, (y + 1.6) / 3.2) ** .7 : 1 - (y - 2) * .018
    for (let z = z0; z < STERN - .05; z += .92) { const z2 = min(STERN, z + .92); if (y > gun((z + z2) / 2)) continue; const w1 = halfAt(z, z0) * fl, w2 = halfAt(z2, z0) * fl, port = y > 2.55 && y < 3 && GUNS.some(q => abs(q - (z + z2) / 2) < .5); if (port) continue; const top = y + .33 > gun((z + z2) / 2), c = top ? T : y < .1 ? pick(P.tar) : j === 13 ? P.band : j === 10 ? shade(T, .8) : pick(P.hull)
      for (const s of [-1, 1]) b(s * (w1 + w2) / 2, y, (z + z2) / 2, top ? .42 : .24, .335, hypot(z2 - z, w2 - w1) + .05, c, 0, s * atan2(w2 - w1, z2 - z)) }
    const wS = halfAt(STERN) * fl; if (y < gun(STERN) + .6) b(0, y, STERN, wS * 2, .335, .26, y < .1 ? pick(P.tar) : j === 13 ? P.band : pick(P.hull))
  }
  line([0, -1.6, -11], [0, 4.4, -14.2], .4, P.tar[0]); b(0, -1.6, 0, .4, .5, 23, P.tar[0]); b(0, .2, STERN + .35, .22, 3.6, .8, P.tar[1])
  // ── кормовые окна и фонари ──
  b(0, 4.35, STERN + .14, 5.2, 1.5, .1, shade(T, .75)); for (let i = -2; i <= 2; i++) { b(i * .96, 4.35, STERN + .2, .74, 1.12, .08, P.lamp, 0, 0, 0, 1); b(i * .96, 4.35, STERN + .26, .07, 1.12, .05, P.tar[0]); b(i * .96, 4.4, STERN + .26, .74, .07, .05, P.tar[0]) } b(0, 5.3, STERN + .1, 5.7, .22, .5, T); b(0, 3.5, STERN + .1, 5.7, .22, .5, T); if (tsar) { b(0, 6, STERN, 1.7, .5, .2, T); for (const q of [-.7, 0, .7]) b(q, 6.45, STERN, .24, .5, .2, T) }
  for (const s of [-1, 1]) { line([s * 2.3, 5.2, STERN], [s * 2.3, 6.5, STERN + .25], .12, P.tar[0]); b(s * 2.3, 6.8, STERN + .25, .44, .56, .44, P.lamp, 0, 0, 0, 1); b(s * 2.3, 7.14, STERN + .25, .56, .12, .56, T); b(s * 2.3, 6.47, STERN + .25, .52, .1, .52, T) }
  // ── палубы ──
  const plank = (z1, z2, y) => { for (let z = z1; z < z2; z += 1.9) for (let x = -3.45; x < 3.5; x += .46) { const e = min(z2, z + 1.9), m = (z + e) / 2, w = min(halfAt(z + .1), halfAt(e)) - .1; if (abs(x) > w) continue; b(x, y - .06, m, .44, .12, e - z - .03, pick(P.deck)) } }
  plank(-7.7, 4.1, 2.2); plank(4.1, 11.9, 3.7); plank(-12.9, -7.7, 3.1); for (const [z, y, h] of [[4.15, 2.95, 1.4], [-7.75, 2.6, .8]]) for (let x = -3.1; x < 3.2; x += .42) if (abs(x) < halfAt(z) - .15) b(x, y, z, .4, h, .12, pick(P.hull))
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b(s * 2.05, 2.35 + i * .3, 4.15 + i * .3 - .1, 1.35, .3, .34, pick(P.deck)); for (let i = 0; i < 4; i++) b(0, 2.3 + i * .23, -7.75 - i * .3 + .1, 1.7, .24, .34, pick(P.deck))
  for (const s of [-1, 1]) for (const [x1, x2] of [[0, 1.3]]) { line([s * x1, 4.6, 5.5], [s * x2, 4.6, 5.5], .12, T); for (let x = .2; x < 1.4; x += .38) b(s * x, 4.15, 5.5, .09, .9, .09, P.mast) }
  // ── люк, бочки, шлюпка, кабестан, якорь ──
  b(0, 2.38, 1.8, 2.3, .36, 2.6, P.mast); for (let i = -3; i <= 3; i++) { b(i * .32, 2.58, 1.8, .08, .07, 2.5, P.tar[0]); b(0, 2.58, 1.8 + i * .36, 2.2, .07, .08, P.tar[0]) } for (const [x, z, y] of [[-1.7, -7, 2.2], [1.9, -6.9, 2.2], [2.2, 3.4, 2.2], [-2.1, 10.4, 3.7], [1.2, -11, 3.1]]) { b(x, y + .4, z, .6, .8, .6, '#7a5236'); b(x, y + .4, z, .5, .8, .7, '#6a4630'); b(x, y + .22, z, .72, .08, .72, '#3a3a40'); b(x, y + .6, z, .72, .08, .72, '#3a3a40') }
  b(0, 3.5, -10.1, .5, .8, .5, P.mast); for (let i = 0; i < 3; i++) b(0, 3.8, -10.1, 1.7, .1, .12, T, 0, i * 1.05); line([-2.2, 2.4, -12.4], [-2.6, .4, -12.8], .16, '#3a3a40'); b(-2.62, .2, -12.8, 1, .16, .2, '#4a4a52')
  // ── штурвал ──
  b(0, 4.2, 9.4, .3, 1, .3, P.mast)
  // ── мачты и такелаж ──
  if (st >= 2) {
  const mast = (z, h, y0, t) => { for (let y = y0; y < h; y += 1.4) { const k = 1 - (y / h) * .42; b(0, y + .7, z, t * k * 2, 1.42, t * k * 2, shade(P.mast, .92 + r() * .16)); if (((y / 1.4) | 0) % 2) b(0, y + .2, z, t * k * 2.3, .16, t * k * 2.3, P.tar[0]) } b(0, h + .2, z, .4, .4, .4, T) }
  mast(-.9, 15.6, 2.1, .34); mast(-6.5, 13.6, 2.1, .3); mast(7.9, 11.4, 3.6, .24)
  const yard = (y, z, w) => { b(0, y, z - .36, w, .24, .24, P.mast); for (const s of [-1, 1]) { b(s * w / 2, y, z - .36, .3, .3, .3, T); line([s * w / 2, y, z - .36], [0, y + 1.7, z], .05, P.tar[0]) } }
  yard(9.4, -.9, 8.6); yard(14, -.9, 6.4); yard(8.4, -6.5, 7.2); yard(12.3, -6.5, 5.4); b(0, 11, -.9, 1.7, .16, 1.7, P.mast); for (const s of [-1, 1]) { b(s * .82, 11.4, -.9, .1, .7, 1.7, pick(P.hull)); b(0, 11.4, -.9 + s * .82, 1.7, .7, .1, pick(P.hull)) }
  for (const [z, h] of [[-.9, 10.7], [-6.5, 9.4], [7.9, 8.6]]) for (const s of [-1, 1]) { const X = s * (halfAt(z + 1) + .05), Y = gun(z); for (let i = 0; i < 3; i++) line([X, Y, z + .5 + i * .8], [s * .2, h, z + .1], .055, P.tar[0]); for (let k = 1; k < 9; k++) { const q = k / 10, yy = Y + (h - Y) * q, xx = X + (s * .2 - X) * q; b(xx, yy, z + (1.3) * (1 - q) + .1 * q, .05, .05, 1.7 * (1 - q) + .1, P.tar[0]) } }
  line([0, 4.2, -12.6], [0, 6.6, -19.6], .3, P.mast); line([0, 6.4, -19.2], [0, 12.6, -6.5], .05, P.tar[0]); line([0, 5.6, -16.6], [0, 9.6, -6.5], .05, P.tar[0]); line([0, 13, -6.5], [0, 15.4, -.9], .05, P.tar[0]); line([0, 15, -.9], [0, 5, 11.5], .05, P.tar[0])
  }
  // ── фигура на носу ──
  if (tsar) { b(0, 4.1, -14.6, 1.1, 1.3, .9, '#c8b8a0'); b(-.27, 4.2, -15.06, .24, .16, .08, '#120c10'); b(.27, 4.2, -15.06, .24, .16, .08, '#120c10'); b(0, 3.72, -15.06, .5, .07, .08, '#120c10'); b(0, 4.9, -14.6, 1.3, .3, 1.1, T); for (const q of [-.5, 0, .5]) b(q, 5.25, -14.8, .22, .5, .3, T) }
  else if (st >= 3) { FIG[o.fig || 'horse'](b, P); KITS(b, line, r, P, o) }
  g.add(B.mesh())
  // ── пушки отдельно: они откатываются ──
  const guns = { L: [], R: [] }; if (st >= 3) for (const s of [-1, 1]) for (const z of GUNS) { const Q = bricks(3), X = halfAt(z), G2 = new THREE.Group(); Q.b(0, .28, 0, .95, .26, .62, P.mast); for (const a of [-.32, .32]) for (const c of [-.3, .3]) Q.b(a, .12, c, .26, .26, .12, P.tar[0]); Q.b(.35, .58, 0, 1.7, .32, .32, '#3a3a44'); Q.b(1.15, .58, 0, .2, .42, .42, '#55555f'); Q.b(-.45, .58, 0, .22, .4, .4, T); G2.add(Q.mesh()); G2.position.set(s * (X - .75), 2.2, z); G2.rotation.y = s > 0 ? 0 : PI; g.add(G2); guns[s > 0 ? 'R' : 'L'].push({ g: G2, x0: s * (X - .75), z, k: 0, s }) }
  const wheel = new THREE.Group(); { const Q = bricks(4); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; Q.b(cos(a) * .56, sin(a) * .56, 0, .32, .11, .13, P.mast, 0, 0, a + PI / 2) } for (let i = 0; i < 4; i++) Q.b(0, 0, 0, 1.62, .08, .08, T, 0, 0, i * PI / 4); Q.b(0, 0, 0, .22, .22, .3, T); wheel.add(Q.mesh()); wheel.position.set(0, 4.75, 9.18); g.add(wheel) }
  // ── паруса ──
  const sails = [], add = (w, h, y, z, mark, mode = 0, geo) => { let q = geo; if (!q) { q = new THREE.PlaneGeometry(w, h, 10, 8); q.translate(0, -h / 2, 0) } const m = new THREE.Mesh(q, sailMat(cloth(P, mark, sails.length + 11), mode)); m.position.set(0, y, z); m.castShadow = true; m.receiveShadow = false; g.add(m); sails.push(m); return m }
  const EM = MARKS[o.mark] || CROWN; if (st >= 2) {
  add(8.2, 4.5, 9.3, -1.35, tsar ? EYE : EM); add(6.1, 4.3, 13.9, -1.35); add(6.8, 3.9, 8.3, -6.95); add(5.1, 3.6, 12.2, -6.95)
  const tri = (a, c, d) => { const q = new THREE.PlaneGeometry(1, 1, 8, 8), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const U = u.getX(i), W = 1 - u.getY(i); const e = [0, 1, 2].map(k => a[k] + (c[k] - a[k]) * W * (1 - U) + (d[k] - a[k]) * W * U); p.setXYZ(i, ...e) } return q }
  { // косые паруса строятся в своей плоскости и поворачиваются вдоль корабля
    const j = tri([0, 0, 0], [-7.2, -5.8, 0], [-1.2, -6, 0]), m = add(0, 0, 12, -6.9, null, 1, j); m.rotation.y = -PI / 2; const j2 = tri([0, 0, 0], [-5.4, -4.6, 0], [-.6, -4.7, 0]), m2 = add(0, 0, 9.6, -6.9, null, 1, j2); m2.rotation.y = -PI / 2
    const sp = new THREE.PlaneGeometry(1, 1, 8, 8), p = sp.attributes.position, u = sp.attributes.uv; for (let i = 0; i < p.count; i++) { const U = u.getX(i), W = 1 - u.getY(i), hh = 4.4 + 1.2 * U; p.setXYZ(i, U * (3 + W * 1.1), U * 1.2 - W * hh, 0) } const m3 = add(0, 0, 10, 8.1, null, 1, sp); m3.rotation.y = -PI / 2 }
  }
  const fm = sailMat(tex(cv(26, 16, (c, w, h) => { c.fillStyle = tsar ? '#8a1f28' : P.flag || '#1c2a38'; c.fillRect(0, 0, w, h); c.fillStyle = tsar ? '#e8c25a' : lum(P.flag || '#1c2a38') > .5 ? '#1c2028' : '#e8dcc0'; (tsar ? EYE : EM).forEach((q, y) => [...q].forEach((k, x) => k === '#' && c.fillRect(6 + x, 4 + y, 1, 1))) })), 2), fg = new THREE.PlaneGeometry(2.8, 1.7, 10, 4); fg.translate(1.4, 0, 0); const flag = new THREE.Mesh(fg, fm); flag.position.set(0, 16.4, -.9); flag.rotation.y = PI / 2 + .3; if (st >= 3) { g.add(flag); const Q = bricks(2); Q.b(0, 16.5, -.9, .1, 1.9, .1, P.mast); g.add(Q.mesh()) }
  let open = 1, want = 1, fill = .6, see = 0, seeW = 0
  return { g, guns, wheel, kind, sails, set sail(v) { want = v }, get sail() { return want }, set see(v) { seeW = v }, hole(v) { for (const s of sails) s.material.userData.u.uHole.value = v },
    recoil(side) { for (const q of guns[side]) q.k = 1 }, muzzle(q, o = V) { return o.set(q.s * (halfAt(q.z) + 1), 2.82, q.z) },
    update(dt, wind = .6, turn = 0) { open += (want - open) * min(1, dt * 1.5); fill += ((.25 + wind * .75) * (want > 0 ? 1 : 0) - fill) * min(1, dt * 1.2); see += (seeW - see) * min(1, dt * 5); for (const s of sails) { const u = s.material.userData.u; u.uO.value = open; u.uFill.value = fill; u.uSee.value = see; s.castShadow = open > .5 } for (const l of [guns.L, guns.R]) for (const q of l) { q.k = max(0, q.k - dt * .9); const k = q.k > .85 ? (1 - q.k) / .15 : q.k / .85; q.g.position.x = q.x0 - q.s * k * .85 } wheel.rotation.z += (-turn * 2.4 - wheel.rotation.z) * min(1, dt * 4) } }
}
// Речная лодка с вёслами и фонарём
export function makeBoat() {
  const B = bricks(21), { b, line, pick } = B, g = new THREE.Group(), H = ['#7a5636', '#6c4b2e', '#84603e']; const w = z => 1.05 * min(1, ((z + 2.7) / 2) ** .6) * (z > 1.6 ? .9 : 1)
  for (let y = -.15; y < .72; y += .2) for (let z = -2.6; z < 2.3; z += .5) { const f = .7 + .3 * min(1, (y + .3) / .8), a = w(z) * f, c = w(z + .5) * f; for (const s of [-1, 1]) b(s * (a + c) / 2, y, z + .25, y > .6 ? .2 : .13, .21, hypot(.5, c - a) + .03, y > .6 ? '#a8794a' : pick(H), 0, s * atan2(c - a, .5)) } for (let y = -.1; y < .75; y += .2) b(0, y, 2.35, 1.7, .21, .13, pick(H)); for (let x = -.7; x < .8; x += .24) b(x, 0, 0, .22, .08, 4.2, pick(H)); for (const z of [-.3, 1.5]) b(0, .42, z, 1.8, .1, .42, '#8a6440')
  line([0, .7, -2.5], [0, 2.1, -2.9], .09, '#3a2a20'); b(0, 1.86, -3.1, .3, .4, .3, '#ffc46a', 0, 0, 0, 1); b(0, 2.1, -3.1, .4, .08, .4, '#3a2a20'); g.add(B.mesh())
  const oars = [-1, 1].map(s => { const Q = bricks(2), o = new THREE.Group(); Q.b(s * 1, 0, 0, 2.7, .08, .08, '#a8845a'); Q.b(s * 2.4, 0, 0, .7, .06, .3, '#8a6a44'); o.add(Q.mesh()); o.position.set(s * .95, .78, .2); g.add(o); return { o, s } })
  return { g, update(t, k) { for (const { o, s } of oars) { o.rotation.y = s * sin(t * 2.6) * .5 * k; o.rotation.z = -s * (.22 - max(0, cos(t * 2.6)) * .26 * k) } } }
}
