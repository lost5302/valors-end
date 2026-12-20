// Подземелье в 3D: одна и та же карта выглядит совсем по-разному в зависимости от темы.
import * as THREE from 'three'
import { generate, at, N } from './dungeon.js'
import { THEMES, THEME_IDS } from './themes.js'
import { iconMesh, shade, vox, sharedMat } from './voxel.js'
import { base, ground, boxM, glow, flame, brick, paintStones, px, cv, tex, lam, portal, rng, T } from './world.js'

let lastTheme = null
export function pickTheme() { let t; do t = THEME_IDS[(Math.random() * THEME_IDS.length) | 0]; while (t === lastTheme); return (lastTheme = t) }

// Сотни мелких деталей одним махом: обычные и светящиеся кубики
export function Bits(W) {
  const list = [[], []]
  return {
    add(x, y, z, sx, sy, sz, c, o = {}) { list[o.glow ? 1 : 0].push([x, y, z, sx, sy, sz, c, o.rx || 0, o.ry || 0, o.rz || 0]) },
    build() { const d = new THREE.Object3D(), c = new THREE.Color(); list.forEach((l, k) => { if (!l.length) return; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), k ? new THREE.MeshBasicMaterial() : lam({}), l.length); l.forEach((b, i) => { d.position.set(b[0], b[1], b[2]); d.scale.set(b[3], b[4], b[5]); d.rotation.set(b[7], b[8], b[9]); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(b[6])) }); m.frustumCulled = false; W.group.add(m) }) },
  }
}
// Крупный декор у стен. (B — детали, x, z — место, nx, nz — направление от стены, r — случайность)
const DECOR = {
  crypt: [
    (B, x, z, nx, nz, r) => { const ry = nx ? Math.PI / 2 : 0, q = (a, b) => (nx ? [x + b, z + a] : [x + a, z + b]); B.add(x, .28, z, 1.5, .5, .7, '#5a4a52', { ry }); B.add(x, .58, z, 1.6, .12, .8, '#6e5c66', { ry: ry + (r() < .4 ? .18 : 0) }); const [a, b] = q(0, 0); B.add(a, .67, b, .5, .06, .14, '#e0b44c', { ry }); return .5 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 5; i++) { const a = r() * 6, d = r() * .3, h = .12 + r() * .3; B.add(x + Math.cos(a) * d, h / 2, z + Math.sin(a) * d, .11, h, .11, '#efe6d0'); B.add(x + Math.cos(a) * d, h + .07, z + Math.sin(a) * d, .06, .13, .06, '#ffc04a', { glow: 1 }) } return .25 },
    (B, x, z, nx, nz, r) => { B.add(x, .45, z, .62, .9, .2, '#7a6f82', { ry: nx ? Math.PI / 2 : 0, rz: (r() - .5) * .2 }); B.add(x, .95, z, .42, .16, .2, '#7a6f82', { ry: nx ? Math.PI / 2 : 0 }); B.add(x + nx * .12, .55, z + nz * .12, nx ? .04 : .3, .05, nx ? .3 : .04, '#3a3342'); return .3 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 9; i++) B.add(x + (r() - .5) * .7, .06 + r() * .12, z + (r() - .5) * .6, .32, .08, .08, '#d8cfb6', { ry: r() * 3, rz: r() * .5 }); B.add(x, .26, z, .26, .24, .26, '#e8e0c8'); B.add(x + nx * .13 - .06, .26, z + nz * .13 + .0, .06, .07, .06, '#1a1018'); B.add(x + nx * .13 + .06, .26, z + nz * .13, .06, .07, .06, '#1a1018'); return .2 },
  ],
  nest: [
    (B, x, z, nx, nz, r) => { const h = 1.3 + r() * .5; for (let i = 0; i < 6; i++) { const k = Math.sin((i + .6) / 6.4 * Math.PI); B.add(x, .15 + i * h / 6, z, .25 + k * .5, h / 5.6, .25 + k * .5, i % 2 ? '#d8d2c4' : '#e8e4d8', { ry: i * .4 }) } B.add(x, h + .7, z, .05, 1.2, .05, '#e8e4d8'); return .32 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 7; i++) { const a = r() * 6, d = .1 + r() * .4, s = .18 + r() * .18; B.add(x + Math.cos(a) * d, s * .6, z + Math.sin(a) * d, s, s * 1.25, s, i % 3 ? '#a8c86a' : '#c8f07a', { glow: i % 3 === 0, ry: a }) } return .3 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 5; i++) { const a = -.9 + i * .45; B.add(x + (nz ? Math.sin(a) * .6 : -nx * .3), .95 + Math.cos(a) * .5, z + (nx ? Math.sin(a) * .6 : -nz * .3), .035, 1.5, .035, '#e8e8e0', { rz: nz ? -a : 0, rx: nx ? a : 0 }) } for (let k = 1; k < 4; k++) B.add(x - nx * .3, .5 + k * .35, z - nz * .3, nz ? .4 + k * .25 : .03, .03, nx ? .4 + k * .25 : .03, '#d8d8d0'); return 0 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 4; i++) B.add(x + (r() - .5) * .5, .3 + i * .1, z + (r() - .5) * .5, .4 - i * .05, .7 - i * .1, .4 - i * .05, '#5a5640', { ry: r() * 3, rz: (r() - .5) * .3 }); return .32 },
  ],
  forge: [
    (B, x, z) => { B.add(x, .25, z, .4, .5, .35, '#3a3036'); B.add(x, .6, z, .95, .28, .4, '#77727e'); B.add(x + .5, .62, z, .25, .16, .25, '#8a8592'); B.add(x - .2, .78, z, .35, .06, .12, '#ff9a3a', { glow: 1 }); return .4 },
    (B, x, z, nx, nz, r) => { B.add(x, .35, z, .16, .7, .16, '#2f2630'); B.add(x, .78, z, .62, .2, .62, '#43363c'); for (let i = 0; i < 6; i++) B.add(x + (r() - .5) * .4, .92 + r() * .08, z + (r() - .5) * .4, .16, .14 + r() * .2, .16, i % 2 ? '#ff7a1e' : '#ffc24a', { glow: 1, ry: r() * 3 }); return .32 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 5; i++) { const h = .5 + r() * 1.1; B.add(x + (r() - .5) * .7, h / 2, z + (r() - .5) * .5, .28, h, .28, i % 2 ? '#34262b' : '#45333a', { rz: (r() - .5) * .35, ry: r() * 3 }) } B.add(x, .12, z, .5, .08, .12, '#ff6a1e', { glow: 1, ry: r() * 3 }); return .35 },
    (B, x, z, nx, nz, r) => { for (const s of [-.3, .3]) for (let i = 0; i < 7; i++) B.add(x + (nz ? s : 0) - nx * .25, 2.1 - i * .2, z + (nx ? s : 0) - nz * .25, .09, .16, .09, i % 2 ? '#6a6672' : '#8a8592'); B.add(x - nx * .2, .62, z - nz * .2, .2, .22, .2, '#5a4a50'); return 0 },
  ],
  ice: [
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 6; i++) { const h = .5 + r() * 1.5, a = r() * 6; B.add(x + Math.cos(a) * .25, h * .42, z + Math.sin(a) * .25, .2 + r() * .14, h, .2 + r() * .14, i % 3 ? '#9fdcf5' : '#d8f6ff', { rz: (r() - .5) * .8, rx: (r() - .5) * .6, ry: a, glow: i % 3 === 0 }) } return .36 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 4; i++) B.add(x + (r() - .5) * .5, .1 + i * .08, z + (r() - .5) * .4, 1.1 - i * .22, .22, .9 - i * .18, i % 2 ? '#e8f4fa' : '#f6fcff', { ry: r() * .5 }); return 0 },
    (B, x, z) => { B.add(x, .8, z, .95, 1.6, .85, '#8fcce8'); B.add(x, .55, z, .4, .7, .3, '#2a4a66'); B.add(x, 1.08, z, .34, .34, .34, '#3a5a78'); B.add(x, 1.62, z, 1.05, .1, .95, '#f2fbff'); return .48 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 6; i++) { const h = .3 + r() * .7; B.add(x + (nz ? (i - 2.5) * .25 : 0) - nx * .3, 2 - h / 2, z + (nx ? (i - 2.5) * .25 : 0) - nz * .3, .1, h, .1, '#d8f6ff') } return 0 },
  ],
  temple: [
    (B, x, z, nx, nz, r) => { const h = r() < .5 ? 2.3 : .7 + r() * .8; B.add(x, .1, z, .95, .2, .95, '#8fb0a4'); for (let i = 0; i * .4 < h; i++) B.add(x, .4 + i * .4, z, .62, .4, .62, i % 2 ? '#7fa094' : '#93b4a8', { ry: i * .08 }); if (h > 2) B.add(x, 2.6, z, .9, .2, .9, '#9fc0b4'); return .42 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 6; i++) { const h = .5 + r() * 1; B.add(x + (r() - .5) * .7, h / 2, z + (r() - .5) * .5, .09, h, .09, i % 2 ? '#3f8a5a' : '#2f6a48', { rz: (r() - .5) * .5, rx: (r() - .5) * .4 }) } return 0 },
    (B, x, z) => { B.add(x, .25, z, .42, .5, .42, '#c98a5a'); B.add(x, .55, z, .56, .3, .56, '#d89a68'); B.add(x, .78, z, .34, .16, .34, '#b5764a'); B.add(x, .5, z, .58, .06, .58, '#2f6a78'); return .3 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 5; i++) { const h = .2 + r() * .6, c = ['#e27f9a', '#f0a86a', '#c86ad0'][i % 3]; B.add(x + (r() - .5) * .6, h / 2, z + (r() - .5) * .5, .16, h, .16, c, { rz: (r() - .5) * .6 }); B.add(x + (r() - .5) * .5, h * .9, z + (r() - .5) * .4, .22, .12, .22, shade(c, 1.3), { glow: i === 0 }) } return .25 },
  ],
  fungal: [
    (B, x, z, nx, nz, r) => { const h = 1 + r() * 1.1, c = ['#c0483c', '#5f8ac0', '#b06ad0', '#d8963a'][(r() * 4) | 0]; for (let i = 0; i < 4; i++) B.add(x + Math.sin(i) * .04, (i + .5) * h / 4, z, .26 - i * .02, h / 4 + .02, .26 - i * .02, '#e8dcc0'); B.add(x, h + .1, z, 1.25, .22, 1.25, c); B.add(x, h + .3, z, .95, .2, .95, shade(c, 1.2)); B.add(x, h + .46, z, .5, .14, .5, shade(c, 1.4)); B.add(x, h - .04, z, 1.05, .06, 1.05, '#f7e8b8', { glow: 1 }); for (let i = 0; i < 4; i++) B.add(x + (r() - .5) * .9, h + .24, z + (r() - .5) * .9, .18, .16, .18, '#f6ecd4'); return .26 },
    (B, x, z, nx, nz, r) => { const c = r() < .5 ? '#7fe0ff' : '#c8ff8a'; for (let i = 0; i < 7; i++) { const h = .12 + r() * .3, a = x + (r() - .5) * .8, b = z + (r() - .5) * .7; B.add(a, h / 2, b, .07, h, .07, '#e8e0cc'); B.add(a, h + .04, b, .2, .1, .2, c, { glow: 1 }) } return 0 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 6; i++) B.add(x + (nz ? (r() - .5) * 1.4 : -nx * .28), 1.1 + (r() - .5) * .4, z + (nx ? (r() - .5) * 1.4 : -nz * .28), .08, 1 + r() * 1.1, .08, i % 2 ? '#4f7a3c' : '#6a9a48'); return 0 },
    (B, x, z, nx, nz, r) => { for (let i = 0; i < 4; i++) B.add(x + (r() - .5) * .5, .14, z + (r() - .5) * .5, .18, .9 + r() * .6, .18, '#5a4430', { rz: 1.2 + r() * .5, ry: r() * 3 }); for (let i = 0; i < 3; i++) B.add(x + (r() - .5) * .6, .2, z + (r() - .5) * .5, .4, .25, .35, '#5f9a3c', { ry: r() * 3 }); return .28 },
  ],
}
// Вторая земля: Вороний замок и три яруса Провала
DECOR.castle = [
  (B, x, z, nx, nz, r) => { const ry = nx ? Math.PI / 2 : 0; B.add(x, .95, z, 1.5, 1.9, .5, '#4a3226', { ry }); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) B.add(x + (nz ? (i - 2.5) * .22 : nx * .2), .45 + k * .55, z + (nx ? (i - 2.5) * .22 : nz * .2), nz ? .16 : .2, .3 + r() * .1, nz ? .2 : .16, ['#8f2f2c', '#3f6a5a', '#c79a48', '#3a4a7a', '#6a3a5a'][(r() * 5) | 0]); return .5 },
  (B, x, z, nx, nz, r) => { B.add(x, .1, z, .6, .2, .6, '#2f2a36'); B.add(x, .9, z, .12, 1.6, .12, '#8a8494'); B.add(x, 1.7, z, .8, .1, .1, '#8a8494', { ry: nx ? Math.PI / 2 : 0 }); for (const s of [-.36, 0, .36]) { const a = nx ? 0 : s, b = nx ? s : 0; B.add(x + a, 1.85, z + b, .1, .26, .1, '#f0e8d8'); B.add(x + a, 2.04, z + b, .07, .14, .07, '#ffc04a', { glow: 1 }) } return .25 },
  (B, x, z, nx, nz, r) => { B.add(x, .12, z, .7, .24, .7, '#4a4656'); B.add(x, .75, z, .5, 1, .34, '#9aa4b8', { ry: nx ? Math.PI / 2 : 0 }); B.add(x, 1.45, z, .34, .36, .34, '#8a92a4'); B.add(x + nx * .16, 1.46, z + nz * .16, nx ? .04 : .26, .06, nx ? .26 : .04, '#14101a'); B.add(x + (nz ? .36 : 0), .95, z + (nx ? .36 : 0), .07, 1.8, .07, '#6b4a35'); return .34 },
  (B, x, z, nx, nz, r) => { B.add(x - nx * .34, 1.45, z - nz * .34, nz ? 1 : .08, 1.2, nx ? 1 : .08, '#c79a48'); B.add(x - nx * .3, 1.45, z - nz * .3, nz ? .82 : .08, 1, nx ? .82 : .08, ['#3a2a3a', '#2a3a4a', '#4a2a2a'][(r() * 3) | 0]); B.add(x - nx * .26, 1.55, z - nz * .26, nz ? .3 : .06, .34, nx ? .3 : .06, '#e0c8b8'); B.add(x - nx * .26, 1.2, z - nz * .26, nz ? .5 : .06, .4, nx ? .5 : .06, '#5a1a24'); return 0 },
]
DECOR.mine = [
  (B, x, z, nx, nz, r) => { for (const s of [-.55, .55]) B.add(x + (nz ? s : 0), 1, z + (nx ? s : 0), .2, 2, .2, '#6a4a34'); B.add(x, 2, z, nz ? 1.5 : .26, .24, nx ? 1.5 : .26, '#7a5640'); return .3 },
  (B, x, z, nx, nz, r) => { for (let i = 0; i < 6; i++) { const h = .35 + r() * .9, a = r() * 6; B.add(x + Math.cos(a) * .28, h * .42, z + Math.sin(a) * .28, .18 + r() * .12, h, .18 + r() * .12, i % 2 ? '#3f9ac8' : '#8fe0ff', { rz: (r() - .5) * .8, rx: (r() - .5) * .6, ry: a, glow: i % 2 === 0 }) } return .34 },
  (B, x, z, nx, nz, r) => { for (let i = 0; i < 2; i++) { B.add(x + i * .3 - .1, .38, z + i * .24 - .1, .62, .74, .62, i ? '#7a5640' : '#8a6248', { ry: r() }); B.add(x + i * .3 - .1, .38, z + i * .24 - .1, .66, .1, .66, '#4a4650', { ry: 0 }) } return .42 },
  (B, x, z, nx, nz, r) => { for (let i = 0; i < 8; i++) B.add(x + (r() - .5) * .8, .12 + r() * .3, z + (r() - .5) * .6, .3 + r() * .3, .26, .3, i % 4 ? '#5a4a3e' : '#4aa8d0', { ry: r() * 3, rz: r(), glow: i % 4 === 0 }); B.add(x, .7, z, .06, 1.1, .06, '#6a4a34', { rz: .5 }); B.add(x - .26, 1.16, z, .5, .08, .08, '#9aa4ae', { rz: .5 }); return .3 },
]
DECOR.clock = [
  (B, x, z, nx, nz, r) => { B.add(x, 1.1, z, nz ? .95 : .5, 2.2, nx ? .95 : .5, '#6a4a30'); B.add(x + nx * .26, 1.75, z + nz * .26, nz ? .7 : .05, .7, nx ? .7 : .05, '#ffe9b0', { glow: 1 }); B.add(x + nx * .3, 1.82, z + nz * .3, nz ? .05 : .04, .28, nx ? .05 : .04, '#2a1a14'); B.add(x + nx * .3, 1.74, z + nz * .3, nz ? .24 : .04, .05, nx ? .24 : .04, '#2a1a14'); B.add(x + nx * .27, .8, z + nz * .27, nz ? .2 : .05, .5, nx ? .2 : .05, '#e0b44c'); return .42 },
  (B, x, z, nx, nz, r) => { const R = .5 + r() * .25, y = 1.1 + r() * .4; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.add(x - nx * .3 + (nz ? Math.cos(a) * R : 0), y + Math.sin(a) * R, z - nz * .3 + (nx ? Math.cos(a) * R : 0), .24, .24, .24, '#c98a4a', { rz: nz ? a : 0, rx: nx ? a : 0 }) } B.add(x - nx * .3, y, z - nz * .3, nz ? R * 1.6 : .14, R * 1.6, nx ? R * 1.6 : .14, '#a8703a'); B.add(x - nx * .2, y, z - nz * .2, .24, .24, .24, '#8affd0', { glow: 1 }); return 0 },
  (B, x, z, nx, nz, r) => { for (const s of [-.3, .3]) { B.add(x + (nz ? s : 0), 1.1, z + (nx ? s : 0), .18, 2.2, .18, '#b5783c'); for (const y of [.5, 1.4]) B.add(x + (nz ? s : 0), y, z + (nx ? s : 0), .28, .12, .28, '#8a5a2e') } B.add(x, 1.2, z, nz ? .6 : .2, .18, nx ? .6 : .2, '#b5783c'); B.add(x, 1.35, z, .3, .3, .3, '#e8dcc0'); return .34 },
  (B, x, z, nx, nz, r) => { B.add(x, .35, z, .9, .7, .6, '#6a543c', { ry: nx ? Math.PI / 2 : 0 }); for (let i = 0; i < 5; i++) B.add(x + (r() - .5) * .6, .76 + r() * .08, z + (r() - .5) * .4, .16, .1, .16, i % 2 ? '#e0b44c' : '#a8a4b0', { ry: r() * 3 }); return .42 },
]
DECOR.dragon = [
  (B, x, z, nx, nz, r) => { for (let i = 0; i < 4; i++) { const h = 1.9 - i * .3; B.add(x + (nz ? (i - 1.5) * .42 : -nx * .1), h * .5, z + (nx ? (i - 1.5) * .42 : -nz * .1), .16, h, .16, '#e0d4b8', { rx: nx ? 0 : .3 * nz, rz: nx ? -.3 * nx : 0 }) } return .3 },
  (B, x, z, nx, nz, r) => { for (let i = 0; i < 9; i++) B.add(x + (r() - .5) * .8, .08 + r() * .16, z + (r() - .5) * .7, .2, .12, .2, ['#ffd04a', '#e0a83c', '#ffe08a'][(r() * 3) | 0], { ry: r() * 3, rz: r(), glow: i % 3 === 0 }); B.add(x, .3, z, .26, .3, .26, '#d8a054', { rz: .4 }); return .25 },
  (B, x, z, nx, nz, r) => { for (let i = 0; i < 6; i++) { const a = r() * 6, d = r() * .32, h = .16 + r() * .4; B.add(x + Math.cos(a) * d, h / 2, z + Math.sin(a) * d, .12, h, .12, '#e8d8b0'); B.add(x + Math.cos(a) * d, h + .08, z + Math.sin(a) * d, .07, .15, .07, '#ffb04a', { glow: 1 }) } return .25 },
  (B, x, z, nx, nz, r) => { for (let i = 0; i < 5; i++) { const h = .5 + r() * 1.2; B.add(x + (r() - .5) * .7, h / 2, z + (r() - .5) * .5, .28, h, .28, i % 2 ? '#34262b' : '#45333a', { rz: (r() - .5) * .35, ry: r() * 3 }) } B.add(x, .12, z, .5, .08, .12, '#ff6a1e', { glow: 1, ry: r() * 3 }); return .35 },
]
// Мелочь на полу
const LITTER = {
  crypt: (B, x, z, r) => B.add(x, .04, z, .3, .07, .07, '#cfc6ad', { ry: r() * 3 }), nest: (B, x, z, r) => B.add(x, .03, z, .9, .03, .035, '#dcd8cc', { ry: r() * 3 }),
  forge: (B, x, z, r) => r() < .5 ? B.add(x, .025, z, .7, .03, .06, '#ff6a1e', { ry: r() * 3, glow: 1 }) : B.add(x, .08, z, .22, .16, .2, '#2c2024', { ry: r() * 3 }), ice: (B, x, z, r) => [0, 1, 2].forEach(() => B.add(x + (r() - .5) * .6, .03, z + (r() - .5) * .6, .25 + r() * .4, .05 + r() * .08, .25 + r() * .4, '#eef8fc')),
  temple: (B, x, z, r) => r() < .6 ? [0, 1, 2].forEach(() => B.add(x + (r() - .5) * .5, .016, z + (r() - .5) * .5, .3 + r() * .5, .02, .25 + r() * .4, '#2f7480')) : B.add(x, .06, z, .16, .12, .16, '#f0c8a8', { ry: r() * 3 }), fungal: (B, x, z, r) => r() < .7 ? B.add(x, .06, z, .34, .12, .28, '#4f8a3c', { ry: r() * 3 }) : (B.add(x, .08, z, .05, .16, .05, '#e8e0cc'), B.add(x, .18, z, .15, .07, .15, '#ff9ad0', { glow: 1 })),
}
LITTER.castle = (B, x, z, r) => r() < .5 ? B.add(x, .03, z, .26, .03, .2, '#e8dcc0', { ry: r() * 3 }) : B.add(x, .03, z, .12, .03, .34, '#1a1620', { ry: r() * 3 }); LITTER.mine = (B, x, z, r) => r() < .8 ? B.add(x, .07, z, .2 + r() * .2, .14, .2, '#5a4a3e', { ry: r() * 3 }) : B.add(x, .07, z, .14, .14, .14, '#6ad0ff', { ry: r() * 3, glow: 1 })
LITTER.clock = (B, x, z, r) => B.add(x, .04, z, .18 + r() * .16, .06, .18 + r() * .16, r() < .6 ? '#c98a4a' : '#8a8592', { ry: r() * 3 }); LITTER.dragon = (B, x, z, r) => r() < .5 ? B.add(x, .025, z, .6, .03, .06, '#ff7a2e', { ry: r() * 3, glow: 1 }) : B.add(x, .04, z, .22, .06, .18, '#c8502e', { ry: r() * 3 })
const CAP = { ice: '#f2fbff', fungal: '#5f9a3c', nest: '#8a8668' }
const SIGIL = { crypt: [5, 2, 1], nest: [8, 1, 4], forge: [3, 1, 2], ice: [6, 3, 1], temple: [4, 1, 5], fungal: [7, 2, 2] }

// o — особые подземелья: готовый план D, вид Q, общее зерно seed и куда ведёт выход
export function buildDungeon(lvl, themeId = pickTheme(), o2 = {}) {
  const Q = o2.Q || THEMES[themeId], D = o2.D || generate(o2.seed ? rng(o2.seed) : Math.random, Q.style, !!Q.pool), W = base('dungeon', Q.name), { g } = D, S = N * T, X = x => (x + .5) * T - S / 2, Z = X, r = rng(o2.seed || (Math.random() * 1e9) | 0)
  Object.assign(W, { D, lvl, theme: themeId, Q, sky: Q.sky, fog: [15, 33], hemi: Q.hemi, sun: null, spawn: [X(D.start.x), Z(D.start.y) + .4], doorOpen: false })
  const cellAt = (x, z) => at(g, Math.floor((x + S / 2) / T), Math.floor((z + S / 2) / T)), own = W.blocked, cave = Q.style === 'cave'
  W.cellAt = cellAt
  W.blocked = (x, z, R = .38) => { for (const i of [-R, R]) for (const j of [-R, R]) { const v = cellAt(x + i, z + j); if (!v || v === 4 || (v === 2 && !W.doorOpen)) return true } return own(x, z, R) }
  // пол
  ground(W, S, S, 16, (c, w, h) => {
    px(c, Q.sky, 0, 0, w, h); const cell = (x, y) => at(g, (x / 32) | 0, (y / 32) | 0), is = (v, b) => (b ? v === 3 : v === 1 || v === 2 || v === 4)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = at(g, x, y); if (v) px(c, (v === 3 ? Q.bossFloor : Q.floor)[2], x * 32, y * 32, 32, 32) }
    if (cave || themeId === 'ice') { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 3) { const v = cell(x, y); if (!v) continue; const p = v === 3 ? Q.bossFloor : Q.floor, n = Math.sin(x * .05) + Math.cos(y * .06) + Math.sin((x + y) * .021) * 1.4 + r() * 1.5; px(c, p[((n + 4) | 0) % 4], x, y, 3, 2) } if (themeId === 'ice') for (let i = 0; i < 900; i++) { let x = r() * w, y = r() * h; for (let k = 0; k < 14; k++) { if (cell(x, y)) px(c, k % 3 ? '#d8f0fa' : '#5d8098', x, y, 2, 1); x += r() * 4 - 1; y += r() * 3 - 1 } } }
    else { paintStones(c, r, 0, 0, w, h, Q.floor, Q.gap, (x, y) => is(cell(x, y), 0)); paintStones(c, r, 0, 0, w, h, Q.bossFloor, Q.gap, (x, y) => is(cell(x, y), 1)) }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(g, x, y)) { if (r() < .18) px(c, '#00000030', x * 32 + r() * 20, y * 32 + r() * 20, 6 + r() * 10, 3 + r() * 6); if (!at(g, x, y - 1)) px(c, '#00000050', x * 32, y * 32, 32, 7); if (!at(g, x - 1, y)) px(c, '#00000030', x * 32, y * 32, 4, 32) }
    o2.paint?.(c, r)
    // знак в логове босса
    const bx = (D.boss.cx + .5) * 32, by = (D.boss.cy + .5) * 32, [n, step, rings] = SIGIL[themeId] || Q.sigil; c.strokeStyle = Q.torch; c.globalAlpha = .55; c.lineWidth = 3; for (let i = 0; i < rings; i++) { c.beginPath(); c.arc(bx, by, 78 - i * (70 / rings), 0, 7); c.stroke() } c.beginPath(); if (step > 1 && n % step) for (let i = 0; i <= n; i++) { const a = (i * step * Math.PI * 2) / n - Math.PI / 2; c.lineTo(bx + Math.cos(a) * 78, by + Math.sin(a) * 78) } else for (let i = 0; i < n; i++) { const a = (i * Math.PI * 2) / n - Math.PI / 2; c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * 78, by + Math.sin(a) * 78) } c.stroke(); c.globalAlpha = 1
  })
  // стены: ровная кладка или рваная скала
  const cells = []; for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) if (!at(g, x, y)) { let n = false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (at(g, x + i, y + j)) n = true; if (n) cells.push([x, y]) }
  const rock = () => cv(32, 32, c => { px(c, Q.wall[2], 0, 0, 32, 32); for (let i = 0; i < 70; i++) { const w = 3 + r() * 7, h = 2 + r() * 4, x = r() * 32, y = r() * 32; px(c, Q.wall[(r() * 4) | 0], x, y, w, h); px(c, '#ffffff18', x, y, w, 1); px(c, '#00000030', x, y + h, w, 1) } for (let i = 0; i < 9; i++) { let x = r() * 32, y = r() * 32; for (let k = 0; k < 9; k++) { px(c, Q.wallGap, x, y, 1, 1); x += r() * 2 - .7; y += r() * 2 } } })
  const WH = 2.1, sideM = lam({ map: tex(cave || themeId === 'ice' ? rock() : brick(Q.wall, Q.wallGap)), emissive: themeId === 'ice' ? '#16364c' : '#000' }), topM = lam({ map: tex(cv(32, 32, c => { const t = Q.top, q = rng(41); px(c, shade(t, .72), 0, 0, 32, 32); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const X = x * 13 + (y % 2) * 6, Y = y * 8, k = .95 + q() * .5; px(c, shade(t, k), X, Y, 12, 7); px(c, shade(t, k * 1.3), X, Y, 12, 1); px(c, shade(t, k * .8), X, Y + 6, 12, 1); for (let m = 0; m < 4; m++) px(c, shade(t, k * (q() < .5 ? .86 : 1.14)), X + q() * 9, Y + 1 + q() * 4, 2 + q() * 2, 1) } for (let i = 0; i < 20; i++) px(c, shade(t, .8 + r() * .5), r() * 16, r() * 16, 3, 1); px(c, shade(t, 1.35), 0, 0, 16, 1); px(c, shade(t, 1.35), 0, 0, 1, 16) })) })
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(T, 1, T), [sideM, sideM, topM, topM, sideM, sideM], cells.length), o = new THREE.Object3D(), col = new THREE.Color(), hs = cells.map(([x, y]) => { const south = at(g, x, y - 1) && !at(g, x, y + 1); return cave ? (south ? 1.25 + r() * .5 : 1.7 + r() * 1.3) : south ? 1.55 : WH + (themeId === 'temple' && r() < .15 ? -.5 : 0) })
  cells.forEach(([x, y], i) => { o.position.set(X(x), hs[i] / 2, Z(y)); o.scale.set(1, hs[i], 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.setScalar(cave ? .8 + r() * .35 : .94 + r() * .1)) }); im.frustumCulled = false; W.group.add(im)
  const B = Bits(W)
  cells.forEach(([x, y], i) => { // карнизы, уступы, шапки снега и мха
    const h = hs[i]; if (cave) { for (let k = 0; k < 3; k++) if (r() < .7) { const s = .5 + r() * .9; B.add(X(x) + (r() - .5) * 1.5, h * (.2 + r() * .7), Z(y) + (r() - .5) * 1.5, s, .35 + r() * .8, s, shade(Q.wall[(r() * 4) | 0], .8 + r() * .3)) } } else { const w = (T + .14) / 2, m = .34 + r() * .32; B.add(X(x), h + .04, Z(y), T + .12, .1, T + .12, shade(Q.top, .7)); for (const q of [-1, 1]) { const n = q < 0 ? m : 1 - m, L = (T + .14) * n, z0 = Z(y) + q * w / 2; B.add(X(x) - (T + .14) / 2 + L / 2, h + .07, z0, L - .07, .16 + r() * .05, w - .07, shade(Q.top, .95 + r() * .55)); B.add(X(x) + L / 2, h + .07, z0, T + .14 - L - .07, .16 + r() * .05, w - .07, shade(Q.top, .95 + r() * .55)) } }
    if (CAP[themeId]) for (let k = 0; k < 4; k++) if (r() < .55) B.add(X(x) + (r() - .5) * 1.5, h + (cave ? .04 : .18), Z(y) + (r() - .5) * 1.5, .35 + r() * .7, .1 + r() * .18, .35 + r() * .7, shade(CAP[themeId], .8 + r() * .35))
  })
  // светильники на северных стенах
  const lamps = [], fire = Q.fire || themeId === 'crypt' || themeId === 'forge', lamp = (x, y) => {
    if (lamps.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.5)) return; lamps.push([x, y]); const a = X(x), b = Z(y) + T / 2 + .16
    if (fire) { const f = flame(.42); W.add(f, a, 1.5, b); B.add(a, 1.1, b - .06, .1, .5, .14, '#3a2a2a'); const ph = r() * 9; W.anim.push(t => { const k = 1 + Math.sin(t * 12 + ph) * .13; f.scale.set(1 / k, k, 1) }) }
    else if (themeId === 'fungal') { B.add(a, 1.3, b - .1, .5, .14, .34, '#c8743a'); B.add(a, 1.22, b - .08, .4, .06, .28, Q.torch, { glow: 1 }); B.add(a + .3, 1.65, b - .12, .36, .12, .24, '#c8743a'); B.add(a + .3, 1.58, b - .1, .28, .05, .2, Q.torch, { glow: 1 }) }
    else if (themeId === 'nest') for (let i = 0; i < 3; i++) B.add(a + (i - 1) * .24, 1.3 + (i & 1) * .28, b - .06, .2, .3, .2, Q.torch, { glow: 1 })
    else { B.add(a, 1.5, b - .04, .24, .5, .2, Q.torch, { glow: 1, rz: .5 }); B.add(a + .12, 1.35, b - .04, .16, .36, .16, '#eaffff', { glow: 1, rz: -.3 }) }
    W.add(glow(Q.torch, 3, .4), a, 1.6, b + .1); W.lights.push({ x: a, y: 1.9, z: b + .7, color: Q.torch, power: themeId === 'ice' ? 17 : 27, dist: 11 })
  }
  for (const q of [...D.rooms, D.boss]) for (let x = q.x + 1; x < q.x + q.w - 1; x += q.boss ? 2 : 3) for (let y = q.y - 1; y < q.y + 3; y++) if (!at(g, x, y) && at(g, x, y + 1)) { lamp(x, y); break }
  cells.forEach(([x, y]) => { if (at(g, x, y + 1) === 1 && r() < .07 && !lamps.some(q => Math.hypot(q[0] - x, q[1] - y) < 5)) lamp(x, y) })
  // декор вдоль стен комнат
  const keep = [...D.mobs, ...D.chests, D.key, D.start, D.porch, ...(D.looks || []), ...(D.npcs || []).map(q => ({ x: q[1], y: q[2] })), ...(D.traps || []), ...(D.cart || [])], near = (x, y) => keep.some(m => Math.abs(m.x - x) < 2 && Math.abs(m.y - y) < 2)
  for (const q of D.rooms) if (!o2.bare?.has(q.kind)) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) {
    if (at(g, x, y) !== 1) continue; const walls = [[0, -1], [-1, 0], [1, 0]].filter(([a, b]) => !at(g, x + a, y + b)); if (!walls.length || near(x, y) || r() > .4) { if (r() < .22) LITTER[themeId](B, X(x) + (r() - .5) * 1.4, Z(y) + (r() - .5) * 1.4, r); continue }
    if ([[0, 1], [1, 0], [0, -1], [-1, 0]].filter(([a, b]) => at(g, x + a, y + b)).length < 3) continue // не загромождать углы и проходы
    const [a, b] = walls[(r() * walls.length) | 0], px0 = X(x) + a * .6, pz = Z(y) + b * .6, R = DECOR[themeId][(r() * 4) | 0](B, px0, pz, -a, -b, r); if (R) W.circle(px0, pz, Math.min(.36, R))
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(g, x, y) === 1 && r() < .05) LITTER[themeId](B, X(x) + (r() - .5), Z(y) + (r() - .5), r)
  for (const [a, b] of [[0, 0], [D.boss.w - 1, 0], [0, D.boss.h - 1], [D.boss.w - 1, D.boss.h - 1]]) { const x = X(D.boss.x + a), z = Z(D.boss.y + b); DECOR[themeId][0](B, x, z, 0, 1, r); W.circle(x, z, .5) }
  // озёра
  const ps = []; for (let i = 0; i < N * N; i++) if (g[i] === 4) ps.push([i % N, (i / N) | 0])
  if (ps.length) {
    const u = { t: { value: 0 }, a: { value: new THREE.Color(Q.pool[0]) }, b: { value: new THREE.Color(Q.pool[1]) }, c: { value: new THREE.Color(Q.pool[2]) } }, pg = new THREE.PlaneGeometry(T, T); pg.rotateX(-Math.PI / 2)
    const m = new THREE.InstancedMesh(pg, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);v=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec2 v;uniform float t;uniform vec3 a,b,c;void main(){vec2 p=floor(v*8.)/8.;float n=sin(p.x*2.1+t*.8)+sin(p.y*2.7-t*.6)+sin((p.x+p.y)*1.7+t*1.1)+sin(length(p)*3.-t);vec3 q=n>1.3?b:(n<-1.2?c:a);gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}' }), ps.length)
    ps.forEach(([x, y], i) => { o.position.set(X(x), .03, Z(y)); o.scale.set(1, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(g, x + a, y + b) !== 4) for (let k = -1; k < 2; k++) B.add(X(x) + a * .95 + (b ? k * .62 : 0), .07, Z(y) + b * .95 + (a ? k * .62 : 0), .5 + r() * .25, .16 + r() * .12, .5 + r() * .25, shade(Q.wall[(r() * 4) | 0], .9), { ry: r() * .5 }) }); m.frustumCulled = false; W.group.add(m); W.anim.push(t => (u.t.value = t))
    ps.forEach(([x, y], i) => { if (i % 4 === 0) W.lights.push({ x: X(x), y: .9, z: Z(y), color: Q.poolLight, power: 15, dist: 7 }) })
  }
  B.build()
  // запертая дверь
  const door = new THREE.Group(), leaf = { crypt: ['#5b3326', '#8f8894'], nest: ['#d8d2c4', '#a8c86a'], forge: ['#4a3a40', '#ff8a2e'], ice: ['#7ab8d8', '#e8fbff'], temple: ['#3f7a70', '#e0b44c'], fungal: ['#6a4f34', '#8fc05a'] }[themeId] || Q.leaf
  const dm = new THREE.Mesh(new THREE.BoxGeometry(T, WH + .3, .5), [sideM, sideM, topM, topM, lam({ emissive: '#2a1a1a', map: tex(cv(32, 36, c => { px(c, shade(leaf[0], .5), 0, 0, 32, 36); for (let i = 1; i < 32; i += 6) { px(c, leaf[0], i, 1, 5, 34); px(c, shade(leaf[0], 1.3), i, 1, 1, 34) } for (const y of [5, 26]) { px(c, leaf[1], 0, y, 32, 3); for (let x = 2; x < 32; x += 7) px(c, shade(leaf[1], 1.4), x, y + 1, 1, 1) } px(c, '#1a1014', 10, 12, 12, 12); px(c, '#e0b44c', 11, 13, 10, 10); px(c, '#1a1014', 15, 15, 2, 3); px(c, '#1a1014', 14, 17, 4, 3) })) }), sideM]); dm.position.y = (WH + .3) / 2; door.add(dm); W.add(door, X(D.door.x), 0, Z(D.door.y) + .6)
  const dgl = glow('#e0b44c', 2.6, .35); W.add(dgl, X(D.door.x), 1.2, Z(D.door.y) + 1); W.labels.push({ id: 'door', x: X(D.door.x), y: 2.9, z: Z(D.door.y) + 1, text: 'Запертая дверь', kind: 'gate', fogged: true })
  W.openDoor = () => { W.doorOpen = true; dgl.visible = false; W.labels = W.labels.filter(l => l.id !== 'door'); let y = 0; W.anim.push((t, dt) => { if (y > -2.6) { y -= dt * 1.6; door.position.y = y } }) }
  W.doorPos = [X(D.door.x), Z(D.door.y) + 1]
  // ключ
  const ks = iconMesh('key', 0, .9), kg = glow('#ffcf5a', 3.4, .55), ped = boxM(.8, .5, .8, sideM), kx = X(D.key.x), kz = Z(D.key.y); W.add(ped, kx, .25, kz); W.add(ks, kx, 1.3, kz); W.add(kg, kx, 1.3, kz); W.anim.push(t => { ks.position.y = 1.25 + Math.sin(t * 2.5) * .12; ks.rotation.y = t * 1.8 })
  W.keyPos = [kx, kz]; W.takeKey = () => { ks.visible = kg.visible = false }; W.lights.push({ x: kx, y: 1.8, z: kz + .6, color: '#ffcf5a', power: 12, dist: 7 })
  // сундуки
  const cBase = vox(b => { b(-6, 0, -4, 12, 6, 8, '#8a5633'); b(-6, 0, -4, 1, 6, 8, '#e0b44c'); b(5, 0, -4, 1, 6, 8, '#e0b44c'); b(-5, 2, -4, 10, 1, 8, '#6a3f24'); b(-1, 3, 4, 3, 3, 1, '#e0b44c'); b(0, 3, 5, 1, 1, 1, '#2a1a14') }, .085), cLid = vox(b => { b(-6, 0, 0, 12, 3, 8, '#9a6238'); b(-5, 3, 1, 10, 1, 6, '#a86c40'); b(-6, 0, 0, 1, 3, 8, '#e0b44c'); b(5, 0, 0, 1, 3, 8, '#e0b44c') }, .085), gold = vox(b => { for (let i = 0; i < 22; i++) b(-4 + (r() * 8 | 0), (r() * 2) | 0, -3 + (r() * 6 | 0), 1, 1, 1, r() < .8 ? '#ffd04a' : '#e2607f', 1) }, .085)
  W.chests = D.chests.map(c => { const q = new THREE.Group(), b = new THREE.Mesh(cBase, sharedMat), l = new THREE.Mesh(cLid, sharedMat), gd = new THREE.Mesh(gold, sharedMat); b.castShadow = true; l.position.set(0, .51, -.34); gd.position.y = .42; q.add(b, l, gd); W.add(q, X(c.x), 0, Z(c.y) - .35); W.box(X(c.x), Z(c.y) - .35, .5, .34); return { x: X(c.x), z: Z(c.y) - .2, open: false, mimic: c.mimic, g: q, lid: () => { let a = 0; W.anim.push((t, dt) => { if (a < 1.9) { a += dt * 5; l.rotation.x = -a } }) } } })
  // порталы
  const inn = portal('#1c1a22', '#4c4656', 1.15); W.add(inn, X(D.start.x), 0, Z(D.start.y) - .9); W.labels.push({ x: X(D.start.x), y: 3.4, z: Z(D.start.y) - .7, text: o2.entry || 'Портал погас', kind: 'npc' }); if (!o2.noIn) W.box(X(D.start.x), Z(D.start.y) - 1, 1.3, .2); else inn.visible = false
  const ex = portal('#12342f', '#62d3b0', 1.3), ep = [X(D.boss.cx), Z(D.boss.y) + .5]; ex.visible = false; W.add(ex, ep[0], 0, ep[1])
  W.openExit = () => { ex.visible = true; W.triggers.push({ x: ep[0], z: ep[1] + .9, r: 1, to: o2.out || 'forest', exit: true }); W.labels.push({ x: ep[0], y: 3.9, z: ep[1] + .2, text: o2.out ? 'Выход на поле' : 'Выход в лес', kind: 'gate' }); W.lights.push({ x: ep[0], y: 2, z: ep[1] + 1.2, color: '#62d3b0', power: 30, dist: 12 }) }; W.anim.push(t => { ex.userData.u.t.value = t; inn.userData.u.t.value = t * .1 })
  // воздух: пыль, искры, снег, споры вокруг героя
  const PN = 120, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), sd = Array.from({ length: PN }, () => [r() * 24, r() * 5, r() * 18, r() * 9]), pgeo = new THREE.BufferGeometry(); for (let i = 0; i < PN; i++) { col.set(Q.dust[(r() * Q.dust.length) | 0]); pc.set([col.r, col.g, col.b], i * 3) } pgeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(pc, 3))
  const pts = new THREE.Points(pgeo, new THREE.PointsMaterial({ size: themeId === 'ice' ? .13 : .1, vertexColors: true, transparent: true, opacity: themeId === 'crypt' ? .45 : .85 })); pts.frustumCulled = false; W.group.add(pts); const wrap = (v, c, n) => c - n / 2 + (((v - c + n / 2) % n) + n) % n
  W.anim.push((t, dt, h) => { sd.forEach((s, i) => { pp[i * 3] = wrap(s[0] + Math.sin(t * .6 + s[3]) * .8, h.x, 24); pp[i * 3 + 1] = (((s[1] + t * Q.drift * (1 + (s[3] % 1))) % 5) + 5) % 5; pp[i * 3 + 2] = wrap(s[2] + Math.cos(t * .4 + s[3]) * .6, h.z, 18) }); pgeo.attributes.position.needsUpdate = true })
  W.X = X; W.Z = Z; W.portals = { inn, ex, ep }; W.mobSpots = D.mobs.map(m => ({ x: X(m.x), z: Z(m.y), guard: m.guard, kind: m.kind })); W.bossPos = [X(D.boss.cx), Z(D.boss.cy)]
  // карта с туманом войны
  W.seen = new Uint8Array(N * N); const mc = cv(N * 3, N * 3, () => { }), mg = mc.getContext('2d')
  W.reveal = (x, z) => {
    const cx = Math.floor((x + S / 2) / T), cy = Math.floor((z + S / 2) / T), see = (i, j) => { const k = j * N + i; if (i < 0 || j < 0 || i >= N || j >= N || W.seen[k]) return; W.seen[k] = 1; const v = g[k]; if (!v) return; mg.fillStyle = v === 2 ? '#e0b44c' : v === 3 ? '#8a3f48' : v === 4 ? Q.pool[0] : Q.map; mg.fillRect(i * 3, j * 3, 3, 3) }
    for (const q of [...D.rooms, D.boss]) if (cx >= q.x && cx < q.x + q.w && cy >= q.y && cy < q.y + q.h) for (let j = q.y; j <= q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) if (g[j * N + i]) see(i, j)
    for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (g[(cy + j) * N + cx + i] !== 3 || W.doorOpen) see(cx + i, cy + j)
  }
  W.isSeen = (x, z) => !!W.seen[Math.floor((z + S / 2) / T) * N + Math.floor((x + S / 2) / T)]
  W.map = { canvas: mc, k: 1.5, ox: S / 2, oz: S / 2, marks: [], dungeon: true }
  return W
}
