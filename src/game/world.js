// Построение трёх миров: город, лес, подземелье. Каждый возвращает группу, столкновения, триггеры и update().
import { foliage, noise } from './foliage.js'
import * as THREE from 'three'
import { heroRig, creature, iconMesh, shade } from './voxel.js'
import { makeFolk } from './folk.js'
import { TOWNSFOLK, STANDING, INSIDE } from './talk.js'
import { icon } from './sprites.js'
import { building } from './kit.js'

export const T = 2 // размер клетки подземелья в метрах
export const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c }
export function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep) } return t }
export const lam = o => new THREE.MeshLambertMaterial(o)
export const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h) }

// ─── Пиксельные текстуры ───
export const P = {
  grass: ['#26382f', '#2b4034', '#31483a', '#22332c'], forest: ['#1f3229', '#24392d', '#2a4233', '#1b2c25'],
  stone: ['#5a525f', '#655c69', '#4e4754', '#706676'], dirt: ['#4b3a33', '#54423a', '#42332e', '#5e4b41'],
  crypt: ['#3d3644', '#463e4e', '#352f3c', '#4e4557'], blood: ['#4a2a33', '#54303a', '#3f242c', '#5f3641'],
}
const SN = noise(19), hx = (c, k, w = 0) => { const n = parseInt(c.slice(1), 16), f = (v, o) => Math.max(0, Math.min(255, Math.round(v * k + o))); return `rgb(${f(n >> 16, w)},${f((n >> 8) & 255, w * .4)},${f(n & 255, -w * .6)})` }
// кладка: у каждого камня свой тон, светлая верхняя грань, тень снизу, трещины, мох в швах
export function paintStones(g, r, x0, y0, w, h, pal, gap, mask) {
  for (let y = y0, row = 0; y < y0 + h; y += 6, row++) for (let x = x0 - (row % 2 ? 4 : 0); x < x0 + w; x += 8) {
    if (mask && !mask(x + 4, y + 3)) continue
    const big = SN(x * .021, y * .028), c = pal[(r() * pal.length) | 0], k = .8 + big * .34 + r() * .14, wr = (SN(x * .05 + 60, y * .05) - .5) * 16, W = 7 - (r() < .2 ? 1 : 0), H = 5 - (r() < .16 ? 1 : 0)
    px(g, hx(gap, .78), x, y, 8, 6); px(g, hx(c, k, wr), x, y, W, H); px(g, hx(c, k * 1.24, wr + 5), x, y, W - 1, 1); px(g, hx(c, k * 1.1, wr), x, y + 1, 1, H - 2); px(g, hx(c, k * .68, wr - 6), x + 1, y + H - 1, W - 1, 1); px(g, hx(c, k * .8, wr - 4), x + W - 1, y + 1, 1, H - 1)
    if (r() < .5) px(g, hx(c, k * (r() < .5 ? .86 : 1.1), wr), x + 1 + r() * 3, y + 1 + r() * 2, 2 + r() * 2, 1); if (r() < .13) { px(g, hx(c, k * .5), x + 2, y + 1); px(g, hx(c, k * .5), x + 3, y + 2); px(g, hx(c, k * .5), x + 3, y + 3) } if (r() < .12) px(g, hx(gap, .5), x + (r() < .5 ? 0 : W - 1), y + (r() < .5 ? 0 : H - 1)); if (big < .36 && r() < .5) { px(g, '#3f4c34', x + r() * 5, y + 5, 2 + r() * 3, 1); if (r() < .4) px(g, '#52603c', x + r() * 4, y + 4, 2, 1) }
  }
}
function paintGrass(g, r, w, h, pal) {
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const b = SN(x * .035, y * .035), m = SN(x * .16 + 30, y * .2), k = Math.max(0, Math.min(3, ((b * .6 + m * .5 + r() * .12 - .2) * 4.6) | 0)); px(g, hx(pal[k], .86 + b * .34, (b - .5) * 22), x, y, 2, 2) }
  for (let i = 0; i < (w * h) / 60; i++) { const x = r() * w, y = r() * h, q = r(); px(g, q < .4 ? '#00000030' : q < .7 ? '#ffffff10' : '#5f6a3c66', x, y, 1, 2 + r() * 2); if (q > .5) px(g, '#ffffff0c', x + 1, y - 1, 1, 2) }
}
export const brick = (pal, gap, w = 32, h = 32, s = 5) => cv(w, h, g => paintStones(g, rng(s), 0, 0, w, h, pal, gap))
const roofTex = col => cv(64, 64, g => { const r = rng(3); px(g, hx(col[2], .5), 0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 ? -5 : 0; x < 64; x += 10) { const c = col[(r() * 3) | 0], k = .78 + SN(x * .06, y * .06) * .4 + r() * .12, h = 7 - (r() < .18 ? 1 : 0); px(g, hx(c, k), x, y, 9, h); px(g, hx(c, k * 1.26, 4), x + 1, y, 7, 1); px(g, hx(c, k * .84), x + 8, y + 1, 1, h - 1); px(g, hx(c, k * .6), x, y + h - 1, 9, 1); for (let q = 0; q < 3; q++) px(g, hx(c, k * (r() < .5 ? .84 : 1.12)), x + 1 + r() * 6, y + 2 + r() * 3, 1, 2 + r() * 2); if (r() < .1) px(g, '#46523a', x + r() * 5, y + h - 2, 3 + r() * 3, 2) } })
function facade(w, h, o) { // фасад с балками, окнами, дверью и вывеской
  return cv(w * 16, h * 16, (g, W, H) => {
    const r = rng(w * 7 + o.seed); px(g, o.wall, 0, 0, W, H)
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const b = SN(x * .07 + o.seed * 9, y * .09); px(g, hx(o.wall, .78 + b * .42 + r() * .07, (b - .5) * 14), x, y, 2, 2) } for (let i = 0; i < 160; i++) px(g, r() < .5 ? '#00000022' : '#ffffff14', r() * W, r() * H, 2 + r() * 5, 1); for (let i = 0; i < 5; i++) { let x = r() * W, y = r() * H * .6; for (let k = 0; k < 9; k++) { px(g, '#00000050', x, y, 1, 1); y++; x += (r() * 3 | 0) - 1 } }
    paintStones(g, r, 0, H - 14, W, 14, P.stone, '#332c38')
    const b = '#3d2a25', bl = '#533a31'
    for (const x of [0, (W / 2 - 22) | 0, (W / 2 + 18) | 0, W - 4]) { px(g, b, x, 0, 4, H - 12); px(g, bl, x, 0, 1, H - 12) }
    px(g, b, 0, 0, W, 4); px(g, b, 0, (H * .45) | 0, W, 3)
    const win = (x, y) => { px(g, '#241820', x - 1, y - 1, 14, 14); px(g, '#f3a24c', x, y, 12, 12); px(g, '#ffd98a', x + 2, y + 2, 7, 6); px(g, '#4a3128', x + 5, y, 2, 12); px(g, '#4a3128', x, y + 5, 12, 2); px(g, o.trim, x - 2, y + 13, 16, 2) }
    for (let x = 12; x < W / 2 - 30; x += 22) win(x, H - 34); for (let x = W / 2 + 30; x < W - 18; x += 22) win(x, H - 34)
    win(W / 2 - 34 > 8 ? 12 : 6, 9); win(W - (W / 2 - 34 > 8 ? 24 : 18), 9)
    const dx = (W / 2 - 10) | 0; px(g, '#1d1319', dx - 2, H - 33, 24, 33); px(g, '#7a4b33', dx, H - 31, 20, 31); for (let x = 0; x < 20; x += 5) px(g, '#57331f', dx + x, H - 31, 1, 31); px(g, '#e0b44c', dx + 15, H - 16, 2, 3); px(g, '#2a1c1c', dx, H - 25, 20, 2); px(g, '#2a1c1c', dx, H - 8, 20, 2)
    // вывеска
    px(g, '#241820', W / 2 - 15, 6, 30, 22); px(g, o.trim, W / 2 - 14, 7, 28, 20); px(g, '#00000030', W / 2 - 14, 24, 28, 3); g.drawImage(o.icon, (W / 2 - 9) | 0, 8, 18, 18)
  })
}
const mugIcon = () => cv(16, 16, g => { px(g, '#1b1218', 3, 3, 9, 12); px(g, '#8a5a34', 4, 5, 7, 9); px(g, '#f6ead0', 4, 3, 7, 3); px(g, '#b57a45', 5, 6, 1, 7); px(g, '#1b1218', 12, 6, 3, 6); px(g, '#8a5a34', 12, 7, 2, 4); px(g, '#1b1218', 12, 8, 1, 2) })
const shieldIcon = () => cv(16, 16, g => { px(g, '#1b1218', 2, 1, 12, 9); px(g, '#1b1218', 3, 10, 10, 2); px(g, '#1b1218', 5, 12, 6, 2); px(g, '#1b1218', 7, 14, 2, 1); px(g, '#b5412f', 3, 2, 5, 8); px(g, '#d9d0c4', 8, 2, 5, 8); px(g, '#b5412f', 4, 10, 4, 1); px(g, '#d9d0c4', 8, 10, 4, 1); px(g, '#e0b44c', 7, 3, 2, 9) })

// ─── Спрайты ───
const STRETCH = 1.15 // компенсация наклона камеры
const iconSprite = iconMesh
const glowTex = (() => { let t; return () => t ||= new THREE.CanvasTexture(cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.35, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) })) })()
export function glow(color, s, o = .6) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.scale.set(s, s, 1); return m }
const flameTex = (() => { let t; return () => t ||= tex(cv(8, 12, g => { const r = ['...a....', '...a....', '..aab...', '..abb...', '.aabba..', '.abbba..', 'aabcbba.', 'abbccba.', 'abccccba', 'abccccba', '.abccba.', '..abba..'], p = { a: '#e8512a', b: '#ffa13d', c: '#fff0a8' }; r.forEach((s, y) => [...s].forEach((c, x) => p[c] && px(g, p[c], x, y))) })) })()
export function flame(s = .5) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 1.5 * STRETCH), new THREE.MeshBasicMaterial({ map: flameTex(), alphaTest: .5, fog: false })); return m }

export function portal(colA, colB, r = 1.5) {
  const g = new THREE.Group(), u = { t: { value: 0 }, a: { value: new THREE.Color(colA) }, b: { value: new THREE.Color(colB) }, on: { value: 1 } }
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2 * STRETCH), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,on;uniform vec3 a,b;void main(){vec2 p=(floor(v*40.)+.5)/40.-.5;float r=length(p)*2.,an=atan(p.y,p.x);if(r>1.)discard;float s=sin(an*3.+r*9.-t*3.)*.5+.5;s=floor((s*.75+(1.-r)*.45)*4.)/4.;gl_FragColor=vec4(mix(a,b,s),(r>.88?.95:.85)*on);}' }))
  disc.position.y = r * STRETCH
  const stoneM = lam({ map: tex(brick(P.stone, '#2b2530', 16, 16)) }), n = 11
  for (let i = 0; i < n; i++) { const a = -.35 + (i / (n - 1)) * (Math.PI + .7), b = new THREE.Mesh(new THREE.BoxGeometry(.6, .75, .6), stoneM); b.position.set(Math.cos(a) * (r + .25), r * STRETCH + Math.sin(a) * (r + .3) * STRETCH, 0); b.rotation.z = a; b.castShadow = true; g.add(b) }
  const gl = glow(colB, r * 5, .4); gl.position.set(0, r * STRETCH, .3); g.add(disc, gl)
  g.userData = { u, disc, gl }
  return g
}

// ─── Общий каркас мира ───
export function base(name, title) {
  const group = new THREE.Group(), boxes = [], circ = new Map(), anim = [], triggers = [], labels = [], cell = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4)
  const W = {
    name, title, group, triggers, labels, anim, lights: [],
    box(x, z, hx, hz) { boxes.push([x, z, hx, hz]) },
    circle(x, z, r) { const k = cell(x, z); circ.has(k) ? circ.get(k).push([x, z, r]) : circ.set(k, [[x, z, r]]) },
    blocked(x, z, r = .38) {
      if (W.bounds && (x < W.bounds[0] + r || x > W.bounds[1] - r || z < W.bounds[2] + r || z > W.bounds[3] - r)) return true
      for (const b of boxes) if (Math.abs(x - b[0]) < b[2] + r && Math.abs(z - b[1]) < b[3] + r) return true
      const cx = Math.floor(x / 4), cz = Math.floor(z / 4)
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of circ.get((cx + i) + ',' + (cz + j)) || []) if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < (c[2] + r) ** 2) return true
      return false
    },
    update(t, dt, hero) { for (const f of anim) f(t, dt, hero) },
    add(m, x = 0, y = 0, z = 0) { m.position.set(x, y, z); group.add(m); return m },
    dispose() { group.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose() }) },
  }
  return W
}
export function ground(W, w, h, ppu, paint) {
  const c = cv(w * ppu, h * ppu, paint), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: tex(c) })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; W.add(m); W.groundCanvas = c; return m
}
export const boxM = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m }
export function wallMat(w, h, pal = P.stone) { return lam({ map: tex(brick(pal, '#2b2530'), [Math.max(1, w / 2), Math.max(1, h / 2)]) }) }
export function lantern(W, x, z, light = true) {
  const g = new THREE.Group(), wood = lam({ color: '#3a2a2a' }), p = boxM(.16, 2.5, .16, wood); p.position.y = 1.25
  const l = new THREE.Mesh(new THREE.BoxGeometry(.4, .5, .4), new THREE.MeshBasicMaterial({ color: '#ffcf85', fog: false })); l.position.y = 2.65
  const cap = boxM(.56, .14, .56, wood); cap.position.y = 2.97; const gl = glow('#ff9a4a', 4.2, .5); gl.position.y = 2.65
  g.add(p, l, cap, gl); W.add(g, x, 0, z); W.circle(x, z, .2)
  if (light) W.lights.push({ x, y: 2.9, z, color: '#ff9c55', power: 22, dist: 11 })
}
// Деревья из пиксельных ярусов: хвойные ступенями и лиственные шапками
export const leafTex = () => foliage().tex.block
const oldLeaf = (() => { let t; return () => t ||= tex(cv(16, 16, g => { const q = rng(21); px(g, '#c8c8c8', 0, 0, 16, 16); for (let i = 0; i < 60; i++) px(g, ['#ffffff', '#a0a0a0', '#808080', '#e8e8e8'][i % 4], q() * 16, q() * 16, 1 + (q() * 2 | 0), 1) })) })()
export const TREES = {} // формы деревьев кладёт сюда forest.js
export function trees(W, list, r, pal) {
  const F = foliage(), L = {}, d = new THREE.Object3D(), c = new THREE.Color()
  list.forEach(([x, z, s], i) => {
    const col = pal[(r() * pal.length) | 0], round = r() < .3 || /^#[67]/.test(col)
    const a = (l, dx, y, dz, sx, sy, sz, c, rx = 0, ry = 0, rz = 0) => (L[l] ||= []).push([x + dx * s, y * s, z + dz * s, sx * s, sy * s, sz * s, c, ry, i, rx, rz]); TREES[round ? 'leafy' : 'spruce'](a, r, shade(col, round ? .95 : 1))
    W.circle(x, z, .42 * s)
  })
  d.rotation.order = 'YXZ'; const all = Object.entries(L).map(([m, l]) => { const im = new THREE.InstancedMesh(F.geo[m], F.mat[m], l.length); l.forEach((b, i) => { d.position.set(b[0], b[1], b[2]); d.scale.set(b[3], b[4], b[5]); d.rotation.set(b[9], b[7], b[10]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(b[6])) }); im.castShadow = m !== 'fringe'; im.receiveShadow = true; im.frustumCulled = false; W.group.add(im); return [im, l, im.instanceMatrix.array.slice()] }), zero = new THREE.Matrix4().makeScale(0, 0, 0)
  // на время боя прячем кроны, которые закрывают сцену
  W.clearView = (x, z) => all.forEach(([m, l, orig]) => { m.instanceMatrix.array.set(orig); if (x !== undefined) l.forEach((b, i) => { const [tx, tz] = list[b[8]]; if (Math.abs(tx - x) < 7 && tz > z - 1.5 && tz < z + 11) m.setMatrixAt(i, zero) }); m.instanceMatrix.needsUpdate = true })
}
// Трава, цветы, камушки
export function tufts(W, n, r, ok, cols) {
  const F = foliage(), im = new THREE.InstancedMesh(F.geo.tuft, F.mat.tuft, n), fl = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lam({}), n), d = new THREE.Object3D(), c = new THREE.Color(); let i = 0, k = 0
  for (let t = 0; t < n * 6 && i < n; t++) { const p = ok(); if (!p) continue; const h = .3 + r() * .34, s = .5 + r() * .4; d.position.set(p[0], 0, p[1]); d.rotation.set(0, r() * 3, 0); d.scale.set(s, h, s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i++, c.set(shade(cols[(r() * cols.length) | 0], .78 + r() * .26))); if (r() < .14) { d.position.y = h * .95; d.scale.set(.12, .1, .12); d.updateMatrix(); fl.setMatrixAt(k, d.matrix); fl.setColorAt(k++, c.set(['#b0605c', '#b8964c', '#84699f', '#b8b4a8'][(r() * 4) | 0])) } }
  im.count = i; fl.count = k; im.frustumCulled = fl.frustumCulled = false; im.receiveShadow = true; W.group.add(im, fl)
}

// ─── ГОРОД ───
export function buildTown() {
  const W = base('town', 'Город Каменный Брод'), r = rng(11), SX = 52, SZ = 78, Z0 = 17
  W.bounds = [-21, 21, -18.6, 52.4]; W.sky = '#1d1a2b'; W.fog = [22, 52]; W.hemi = ['#8f86b8', '#3a2f38', 1.25]; W.sun = ['#a9b4e6', 1.15]; W.spawn = [0, 4.4]
  const road = (x, z) => { // каменная площадь и улицы
    const w = Math.sin(x * 1.7) * .2 + Math.cos(z * 2.1) * .2
    return Math.hypot(x, z) < 7.6 + w || (Math.abs(x) < 1.9 + w && z < 0) || (Math.abs(z + 3.9) < 1.3 + w && Math.abs(x) < 13) || (Math.abs(z - 9.1) < 1.3 + w && Math.abs(x) < 14) || (Math.abs(Math.abs(x) - 4.5) < 1.2 + w && z > 4 && z < 9) ||
      (Math.abs(x) < 2.7 + w && z > 9 && z < 53) || [24.9, 35].some(q => Math.abs(z - q) < 1.4 + w && Math.abs(x) < 18) || (Math.abs(z - 47.4) < 2.1 + w && Math.abs(x) < 18) || Math.hypot(x, z - 35) < 4.4 + w || (Math.hypot(x - 11.5, (z - 41.6) * 1.15) < 4.2 + w * .5) }
  const gr = ground(W, SX, SZ, 16, (g, w, h) => { paintGrass(g, r, w, h, P.grass); const toW = (x, y) => road(x / 16 - SX / 2, y / 16 - SZ / 2 + Z0); paintStones(g, r, 0, 0, w, h, P.stone, '#39323f', toW)
    g.save(); g.beginPath(); g.ellipse((11.5 + SX / 2) * 16, (41.6 + SZ / 2 - Z0) * 16, 58, 50, 0, 0, 7); g.clip(); paintGrass(g, r, w, h, ['#8a704e', '#947a56', '#7e6646', '#9c825e']); g.restore() }); gr.position.z = Z0
  // фонтан
  const st = lam({ map: tex(brick(P.stone, '#2b2530'), [8, 1]) }), top = lam({ color: '#7c7284' }), F = new THREE.Group()
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, .8, 10, 1, true), st); ring.position.y = .4
  const rim = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.6, 10), top); rim.rotation.x = -Math.PI / 2; rim.position.y = .81
  const wt = tex(cv(32, 32, g => { px(g, '#2f6c86', 0, 0, 32, 32); const q = rng(4); for (let i = 0; i < 34; i++) px(g, ['#3f86a0', '#75bccb', '#275b76'][i % 3], q() * 32, q() * 32, 3 + q() * 6, 1) }), [2, 2])
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.2, 10), lam({ map: wt, emissive: '#1d4a5c' })); water.rotation.x = -Math.PI / 2; water.position.y = .66
  const col = boxM(.6, 2, .6, st); col.position.y = 1; const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, .45, .4, 8), top); bowl.position.y = 2; const w2 = new THREE.Mesh(new THREE.CircleGeometry(.85, 8), water.material); w2.rotation.x = -Math.PI / 2; w2.position.y = 2.21
  for (const m of [ring, rim, bowl]) m.castShadow = m.receiveShadow = true
  F.add(ring, rim, water, col, bowl, w2); W.add(F); W.circle(0, 0, 2.55)
  const DR = 70, dg = new THREE.BufferGeometry(), dp = new Float32Array(DR * 3), ds = Array.from({ length: DR }, () => [r() * 6.28, r(), .5 + r() * .7]); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3))
  const drops = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#b9ecf2', size: .13, transparent: true, opacity: .9 })); drops.frustumCulled = false; W.group.add(drops)
  W.anim.push((t, dt) => { wt.offset.set(t * .03, t * .05); ds.forEach((d, i) => { d[1] = (d[1] + dt * .9) % 1; const q = d[1], R = q * 1.75 * d[2]; dp[i * 3] = Math.cos(d[0]) * R; dp[i * 3 + 1] = 2.3 + 2.2 * q - 3.9 * q * q; dp[i * 3 + 2] = Math.sin(d[0]) * R }); dg.attributes.position.needsUpdate = true })
  W.lights.push({ x: 0, y: 2.6, z: 1.6, color: '#6fc3d8', power: 14, dist: 9 })
  // здания: вход — только ногами через дверь
  const house = (x, z, w, d, h, o) => {
    const side = lam({ map: tex(cv(32, 32, g => { const q = rng(8); px(g, o.wall, 0, 0, 32, 32); for (let i = 0; i < 40; i++) px(g, '#00000018', q() * 32, q() * 32, 4, 1); px(g, '#3d2a25', 0, 0, 3, 32); px(g, '#3d2a25', 0, 14, 32, 3) }), [d / 2, h / 2]) }), f = facade(w, h, o), front = lam({ map: tex(f), emissiveMap: tex(cv(f.width, f.height, (g, a, b) => { g.drawImage(f, 0, 0); const im = g.getImageData(0, 0, a, b), q = im.data; for (let i = 0; i < q.length; i += 4) if (!(q[i] > 225 && q[i + 1] > 140 && q[i + 2] < 160)) q[i] = q[i + 1] = q[i + 2] = 0; g.putImageData(im, 0, 0) })), emissive: '#ffffff' })
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, side]); b.castShadow = b.receiveShadow = true; W.add(b, x, h / 2, z)
    const rh = 2.1, hw = w / 2 + .5, hd = d / 2 + .45, rt = lam({ map: tex(roofTex(o.roof), [w / 2, 2]), side: THREE.DoubleSide }), sl = Math.hypot(hd, rh), an = Math.atan2(rh, hd)
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, .16, sl), rt); p.position.set(x, h + rh / 2, z + (s * hd) / 2); p.rotation.x = s * an; p.castShadow = p.receiveShadow = true; W.group.add(p) }
    const gs = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rh * .93)]), gm = lam({ color: o.wall, side: THREE.DoubleSide }); for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.ShapeGeometry(gs), gm); q.rotation.y = Math.PI / 2; q.position.set(x + (s * w) / 2, h, z); W.group.add(q) }
    const ch = boxM(.7, 1.8, .7, wallMat(1, 1)); W.add(ch, x + w * .28, h + 1.7, z - d * .15)
    const sm = Array.from({ length: 4 }, (_, i) => { const s = glow('#6a6270', 1, .25); s.material.blending = THREE.NormalBlending; W.group.add(s); return [s, i / 4] }); W.anim.push(t => sm.forEach(([s, o2]) => { const q = (t * .16 + o2) % 1; s.position.set(x + w * .28 + q * .9, h + 2.8 + q * 2.6, z - d * .15); s.scale.setScalar(.7 + q * 1.5); s.material.opacity = .3 * (1 - q) }))
    W.box(x, z, w / 2, d / 2)
    { const fz = z + d / 2, beam = lam({ color: '#4a332c' }), trim = lam({ color: o.trim }), px1 = v => x - w / 2 + v / 16, box = (bx, by, bz, a, b, c, m) => W.add(boxM(a, b, c, m), bx, by, bz)
      for (const s of [-1, 1]) { box(x + s * (w / 2 - .1), h / 2, fz - .02, .3, h, .3, beam); box(x + s * .78, 1.05, fz + .08, .2, 2.1, .24, beam) } box(x, h * .53, fz + .04, w + .16, .2, .2, beam); box(x, h - .04, fz + .04, w + .2, .22, .26, beam); box(x, 2.16, fz + .1, 1.8, .2, .28, beam)
      const cn = boxM(2.1, .1, .9, trim); cn.rotation.x = .3; W.add(cn, x, 2.42, fz + .48)
      const wins = []; for (let v = 12; v < w * 8 - 30; v += 22) wins.push(v); for (let v = w * 8 + 30; v < w * 16 - 18; v += 22) wins.push(v)
      for (const v of wins) { const cx = px1(v + 6); box(cx, 1.22, fz + .14, 1, .14, .3, beam); box(cx, 2.2, fz + .08, 1, .14, .18, beam); for (const s of [-1, 1]) box(cx + s * .56, 1.72, fz + .05, .22, .86, .1, trim); for (let k = 0; k < 5; k++) { const a = cx - .36 + k * .18; box(a, 1.4, fz + .2, .14, .2 + (k % 2) * .08, .16, lam({ color: k % 2 ? '#4f8a4a' : '#3f7a44' })); if (k % 2 === 0) box(a, 1.55, fz + .24, .12, .11, .12, lam({ color: ['#e2607f', '#f0c860', '#e8e4d8'][(k / 2 + o.seed) % 3] })) } }
    }
    const step = boxM(2, .16, .8, top); W.add(step, x, .08, z + d / 2 + .4)
    W.lights.push({ x: x + 1.9, y: 2.4, z: z + d / 2 + 1.2, color: '#ff9c55', power: 16, dist: 8 }); const gl = glow('#ff9a4a', 2.4, .5); W.add(gl, x + 1.7, 2.2, z + d / 2 + .25); const fl = flame(.32); W.add(fl, x + 1.7, 2.1, z + d / 2 + .2)
    W.triggers.push({ x, z: z + d / 2 + .55, r: .95, to: 'in_' + o.panel }); (W.doors ||= {})['in_' + o.panel] = [x, z + d / 2 + 2]; W.labels.push({ x, y: h + .5, z: z + d / 2 + .5, text: o.name, kind: 'door' })
  }
  house(-12, -8.6, 8, 5, 4, { seed: 1, wall: '#8a6f5a', trim: '#7a2f2b', roof: ['#7d3b33', '#8a443a', '#6c322d'], name: 'Таверна', panel: 'tavern', icon: mugIcon() })
  house(12, -8.6, 8, 5, 4, { seed: 2, wall: '#7c7482', trim: '#33435e', roof: ['#3b4c66', '#455876', '#324158'], name: 'Гильдия', panel: 'guild', icon: shieldIcon() })
  house(-13, 4.8, 6, 4.4, 3, { seed: 3, wall: '#7d6a62', trim: '#4a3a44', roof: ['#4d4150', '#594b5c', '#413645'], name: 'Оружейная лавка', panel: 'smith', icon: icon('sword') })
  house(13, 4.8, 6, 4.4, 3, { seed: 4, wall: '#6d7a68', trim: '#2f5a4a', roof: ['#2f5a50', '#38695d', '#274b43'], name: 'Зельевар', panel: 'alchemy', icon: icon('hpot') })
  // стена и ворота
  const wall = (x, z, w, d, h = 3) => { const m = boxM(w, h, d, wallMat(Math.max(w, d), h)); W.add(m, x, h / 2, z); W.box(x, z, w / 2, d / 2); const n = Math.floor(Math.max(w, d) / 1.6), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.8, .6, .8), top, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const k = -Math.max(w, d) / 2 + 1 + i * 1.6; o.position.set(x + (w > d ? k : 0), h + .3, z + (w > d ? 0 : k)); o.updateMatrix(); im.setMatrixAt(i, o.matrix) } im.castShadow = true; W.group.add(im) }
  wall(-12.5, -16, 19, 1.2); wall(12.5, -16, 19, 1.2); wall(-21.4, 18, 1.2, 69); wall(21.4, 18, 1.2, 69); wall(-12.6, 16, 17.6, 1, 1.2); wall(12.6, 16, 17.6, 1, 1.2); for (const s of [-1, 1]) wall(s * 12.4, 53, 19, 1.2, 1.4)
  for (const s of [-1, 1]) { const tw = boxM(2.2, 5.4, 2.2, wallMat(2, 5)); W.add(tw, s * 3.1, 2.7, -16); W.box(s * 3.1, -16, 1.1, 1.1); const cone = new THREE.Mesh(new THREE.ConeGeometry(2, 2.2, 4), lam({ map: tex(roofTex(['#7d3b33', '#8a443a', '#6c322d']), [4, 1]) })); cone.rotation.y = Math.PI / 4; cone.castShadow = true; W.add(cone, s * 3.1, 6.5, -16); const b = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.2), lam({ color: '#6d2426', side: THREE.DoubleSide })); W.add(b, s * 3.1, 3.3, -14.86); W.anim.push(t => { b.rotation.z = Math.sin(t * 1.5 + s) * .04 }) }
  const arch = boxM(4.2, 1.2, 1.4, wallMat(4, 1)); W.add(arch, 0, 4.4, -16)
  const bars = new THREE.Group(); for (let i = -4; i < 5; i++) { const b = boxM(.1, 1, .1, lam({ color: '#2b2730' })); b.position.x = i * .45; bars.add(b) } W.add(bars, 0, 3.4, -15.9)
  W.triggers.push({ x: 0, z: -16.4, r: 1.5, to: 'forest' }); W.labels.push({ x: 0, y: 5.4, z: -15.2, text: 'Ворота в лес', kind: 'gate' })
  for (const [x, z] of [[-5.6, -5.8], [5.6, -5.8], [-5.8, 5.8], [5.8, 5.8], [-2.4, -13.2], [2.4, -13.2]]) lantern(W, x, z)
  // мелочи: бочки, ящики, прилавки, деревья
  const wood = lam({ map: tex(cv(16, 16, g => { px(g, '#6b4a35', 0, 0, 16, 16); for (let i = 0; i < 16; i += 4) px(g, '#4d3325', i, 0, 1, 16); px(g, '#7d5a41', 1, 2, 2, 9) })) })
  for (const [x, z] of [[-7.2, -6.6], [-6.8, -7.4], [16.8, -5.4], [-17, 7.4], [-9.4, 7.3], [9.3, 7.2]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.42, .38, .95, 8), wood); b.castShadow = true; W.add(b, x, .48, z); W.circle(x, z, .42) }
  for (const [x, z, s] of [[7.3, -6.7, .9], [16.6, 7.2, .8], [-17, -5.3, 1], [-16.1, -5.1, .7]]) { const b = boxM(s, s, s, wood); b.rotation.y = x; W.add(b, x, s / 2, z); W.circle(x, z, s * .6) }
  const stall = (x, z, c) => { const t = boxM(2.4, .9, 1, wood); W.add(t, x, .45, z); W.box(x, z, 1.2, .5); const a = new THREE.Mesh(new THREE.BoxGeometry(2.8, .1, 1.7), lam({ map: tex(cv(16, 4, g => { for (let i = 0; i < 16; i += 4) px(g, i % 8 ? '#d8cdbb' : c, i, 0, 4, 4) }), [2, 1]) })); a.rotation.x = .25; a.castShadow = true; W.add(a, x, 2.2, z); for (const s of [-1, 1]) W.add(boxM(.1, 2.2, .1, wood), x + s * 1.25, 1.1, z - .5); for (let i = 0; i < 5; i++) W.add(boxM(.26, .22, .26, lam({ color: ['#c4483a', '#d89a3e', '#7fa04a'][i % 3] })), x - .9 + i * .45, 1, z + (i % 2) * .3 - .1) }
  stall(-5.5, 12.6, '#a33c34'); stall(5.5, 12.6, '#3d6a78')
  trees(W, [[-18.8, -2], [-19, 1], [18.8, -1], [19, 1.8], [-18.5, 12.6], [18.6, 12.8], [-10.8, 13], [11, 13.2], [-19, -13], [19, -13], [-6.6, -13], [6.8, -13.2], [-19.2, 20], [19.2, 21], [-4.6, 28], [4.7, 28.2], [-19, 31], [19.2, 31.5], [-19.2, 39.5], [5.6, 38.6], [17.6, 38], [19, 50.4], [-19, 50.6]].map(([x, z]) => [x, z, .95 + r() * .3]), r, ['#2f5a49', '#3a6a4e', '#7a4a33'])
  const back = []; for (let i = 0; i < 46; i++) { const x = -26 + i * 1.15, z = -20.5 - r() * 3; if (Math.abs(x) > 3) back.push([x, z, 1.1 + r() * .4]) }
  trees(W, back, r, ['#1f3a30', '#244437', '#1a332b'])
  tufts(W, 900, r, () => { const x = -20.5 + r() * 41, z = -15 + r() * 67; return road(x, z) || W.blocked(x, z, .2) ? null : [x, z] }, ['#4f7a52', '#3f6646', '#5f8a58'])
  const st2 = [[-2.3, -14.4, 0], [2.3, -14.4, 0], [5.5, 11.4, 1], [-5.5, 11.4, 1], [8.4, 40.6, 2], [-4.4, 50.2, 2]]
  STANDING.forEach((p, i) => W.circle(st2[i][0], st2[i][1], .35))
  W.folk = makeFolk(W, TOWNSFOLK, STANDING.map((p, i) => ({ p: i < 2 ? { ...p, cls: 'warrior' } : p, x: st2[i][0], z: st2[i][1], dir: st2[i][2] })))
  // главная аллея: новые дома, арена, двор с манекеном, дорога к деревням
  const put = (id, x, z, hx, hz) => { const m = building(id); W.add(m, x, 0, z); if (hx) W.box(x, z, hx, hz); return m }
  ;[['a1', -7.8, 20.3], ['a2', 7.8, 20.3], ['a4', -15.4, 20.3], ['a3', 15.4, 20.3], ['a6', 7.8, 30.4], ['a5', -7.8, 30.4], ['a7', -15.4, 30.4], ['a8', 15.4, 30.4]].forEach(([id, x, z]) => { put(id, x, z, 3, 2.4); W.labels.push({ x, y: 3.1, z: z + 2.6, text: id === 'a2' ? 'Мастерская' : 'Дом ждёт хозяев', kind: id === 'a2' ? 'door' : 'npc' }); W.lights.push({ x: x + 1, y: 2, z: z + 3.6, color: '#ff9c55', power: 13, dist: 7 }); const gl = glow('#ff9a4a', 2, .4); W.add(gl, x + 1 + (id === 'a2' ? -1 : id === 'a5' ? 1 : 0), 1.85, z + 2.8) })
  W.triggers.push({ x: 6.8, z: 23.5, r: .85, to: 'in_craft' }); W.doors.in_craft = [6.8, 24.9]; W.labels.find(l => l.text === 'Мастерская').x = 6.8; put('barrel', 10.4, 23.3); W.circle(10.4, 23.3, .45)
  put('arena', -11.4, 41.2, 6.9, 4); W.triggers.push({ x: -11.4, z: 46, r: 1.15, to: 'in_arena' }); W.doors.in_arena = [-11.4, 47.6]; W.labels.push({ x: -11.4, y: 6.2, z: 45.6, text: 'Арена', kind: 'door' })
  for (const s of [-1, 1]) { W.lights.push({ x: -11.4 + s * 3.6, y: 2.4, z: 46.4, color: '#ff8a3a', power: 20, dist: 8 }); put('torch', -11.4 + s * 3.9, 46.2); const gl = glow('#ff8a3a', 2.8, .5); W.add(gl, -11.4 + s * 3.9, 1.8, 46.3); W.circle(-11.4 + s * 3.9, 46.2, .25) }
  put('fountain', 0, 35); W.circle(0, 35, 1.7)
  for (const x of [8, 10, 12, 14]) { put('fence', x + .5, 38.2); W.box(x + .5, 38.2, 1, .15) } for (const z of [39.2, 41.2, 43.2]) { const m = put('fence', 15.9, z); m.rotation.y = Math.PI / 2; W.box(15.9, z, .15, 1) }
  put('hay', 14.4, 39.6); W.circle(14.4, 39.6, .8); put('barrel', 7.9, 43.4); W.circle(7.9, 43.4, .45)
  { const q = creature('dummy'); W.add(q.g, 11.8, 0, 41.2); q.yaw = q.yawT = 0; W.circle(11.8, 41.2, .5); W.dummy = q; W.anim.push((t, dt) => { if (q.g.visible) q.update(dt, 0) }); W.triggers.push({ x: 11.8, z: 42.5, r: .8, panel: 'dummy' }); W.labels.push({ x: 11.8, y: 2.6, z: 41.2, text: 'Бессмертный манекен', kind: 'door' }) }
  for (const s of [-1, 1]) { const tw = boxM(1.6, 3.2, 1.6, wallMat(2, 3)); W.add(tw, s * 2.9, 1.6, 52.9); W.box(s * 2.9, 52.9, .8, .8); put('lamp', s * 2.9, 52.9).position.y = 3.2; W.lights.push({ x: s * 2.9, y: 5, z: 53.5, color: '#ffb060', power: 18, dist: 9 }) }
  W.triggers.push({ x: 0, z: 52.3, r: 1.2, to: 'village' }); const lb = { x: 0, y: 3, z: 52.6, text: 'Дорога к деревням', kind: 'gate' }; W.labels.push(lb); W.roadLabel = lb
  put('post', 3.4, 49.6); W.circle(3.4, 49.6, .3); W.triggers.push({ x: 3.4, z: 50.6, r: .75, panel: 'post' }); W.labels.push({ x: 3.4, y: 3.2, z: 49.6, text: 'Указатель', kind: 'door' })
  for (const [x, z] of [[-3.5, 18.4], [3.5, 18.4], [-3.5, 22.4], [3.5, 28.9], [-3.5, 32], [3.6, 39.6], [-3.6, 39.6], [5, 49.6]]) lantern(W, x, z)
  for (const [x, z] of [[-4.2, 26.9], [4.2, 23]]) { put('bench', x, z); W.box(x, z, .85, .3) } for (const [id, x, z] of [['bedmix', -11.6, 21.8], ['bedred', 11.6, 21.8], ['bedblue', 11.6, 32], ['bedmix', -11.6, 32]]) { put(id, x, z); W.box(x, z, 1, .95) }
  // живность
  const pet = (...a) => roam(W, r, ...a)
  for (const [x, z] of [[15.6, 10.8], [16.4, 11.6], [15, 12], [-16.6, 11], [-15.6, 11.8]]) pet('hen', .62, x, z, 1.8, 1.1)
  pet('cat', .68, -8.2, 11.4, 2, 1.4); pet('cat', .68, 8.4, -1, 2, 1.4); pet('cat', .68, 4, 37, 2, 1.4); pet('hen', .62, -16, 25.5, 1.8, 1.1); pet('hen', .62, -15, 26, 1.8, 1.1)
  return W
}

// Зверёк: бродит вокруг своего места и убегает от героя
export function roam(W, r, kind, size, x0, z0, R0, sp, shy = 1.5) { const q = creature(kind); W.add(q.g, x0, 0, z0); let tx = x0, tz = z0, w = r() * 3; W.anim.push((t, dt, h) => { const p = q.g.position; if (h && (q.g.visible = Math.abs(h.x - p.x) < 26 && Math.abs(h.z - p.z) < 26) === false) return; const flee = h && Math.hypot(h.x - p.x, h.z - p.z) < shy; if (flee) { const a = Math.atan2(p.z - h.z, p.x - h.x) + Math.sin(t) * .5; tx = p.x + Math.cos(a) * 1.6; tz = p.z + Math.sin(a) * 1.6; w = 0 } let v = 0; if ((w -= dt) <= 0) { const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz); if (l < .1) { w = .6 + Math.random() * 3.5; const a = Math.random() * 6.28; tx = x0 + Math.cos(a) * R0 * Math.random(); tz = z0 + Math.sin(a) * R0 * Math.random() } else { v = sp * (flee ? 2.6 : 1); const s = Math.min(l, dt * v), nx = p.x + dx / l * s, nz = p.z + dz / l * s; if (W.blocked(nx, nz, .2)) { tx = x0; tz = z0; if (W.blocked(p.x, p.z, .2)) p.set(x0, 0, z0); else w = .3; v = 0 } else { p.x = nx; p.z = nz; q.face(Math.atan2(dx, dz)) } } } q.update(dt, v) }) }

// ─── Арена: круг с песком, трибуны и зрители ───
function buildArena() {
  const W = base('in_arena', 'Арена Каменного Брода'), r = rng(77), hw = 10, hd = 7.5
  Object.assign(W, { inside: true, bounds: [-hw, hw, -5.2, hd + .9], sky: '#171019', fog: [44, 90], hemi: ['#e0c8b0', '#54392c', 1.2], sun: null, spawn: [0, 6] })
  ground(W, 22, 20, 16, (g, w, h) => { paintStones(g, r, 0, 0, w, h, ['#5f5358', '#6b5d60', '#544a50', '#776869'], '#39303a'); const el = (R, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, R * 16, R * 14, 0, 0, 7); g.fill() }; el(5.6, '#2e2329'); el(5.3, '#a8834f'); g.save(); g.beginPath(); g.ellipse(w / 2, h / 2, 5.3 * 16, 5.3 * 14, 0, 0, 7); g.clip(); for (let i = 0; i < 900; i++) px(g, ['#b28d58', '#9c7847', '#bd9a66', '#8f6d40'][(r() * 4) | 0], r() * w, r() * h, 2 + r() * 5, 1 + r()); g.restore(); g.strokeStyle = '#e8dcc055'; g.lineWidth = 2; g.beginPath(); g.ellipse(w / 2, h / 2, 30, 26, 0, 0, 7); g.stroke() })
  const st = wallMat(4, 1, ['#6d5f66', '#7a6b70', '#5f5259', '#87777a']), dark = lam({ color: '#3d2a25' }), red = lam({ color: '#8f2f2c', side: THREE.DoubleSide }), gold = lam({ color: '#e0b44c' })
  // трибуны на севере
  for (let k = 0; k < 3; k++) { W.add(boxM(20, .9 + k * .8, 1.3, st), 0, (.9 + k * .8) / 2, -5.9 - k * 1.3); W.add(boxM(20, .12, .7, dark), 0, .95 + k * .8, -5.7 - k * 1.3) }
  W.add(boxM(21, 6.4, .5, wallMat(12, 4, ['#5a4e56', '#665a60', '#4f444c', '#726468'])), 0, 3.2, -9.9)
  for (const x of [-7.5, -2.5, 2.5, 7.5]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3), red); W.add(b, x, 4.6, -9.6); W.add(boxM(.5, .5, .06, gold), x, 4.7, -9.56) }
  for (const s of [-1, 1]) { W.add(boxM(.5, 3.4, 16, st), s * 10.3, 1.7, 0); for (const z of [-3, 2.5]) { const f = flame(.6), gl = glow('#ff8a3a', 4, .5); W.add(boxM(.5, 1.5, .5, dark), s * 8.7, .75, z); W.add(f, s * 8.7, 1.95, z); W.add(gl, s * 8.7, 2, z + .2); W.circle(s * 8.7, z, .4); W.lights.push({ x: s * 8.2, y: 2.6, z: z + .6, color: '#ff9c55', power: 34, dist: 13 }); W.anim.push(t => { const k = 1 + Math.sin(t * 11 + z) * .12; f.scale.set(1 / k, k, 1) }) } W.add(boxM(hw - 1.4, .7, .5, st), s * (1.4 + (hw - 1.4) / 2), .35, hd + .7); W.box(s * (1.4 + (hw - 1.4) / 2), hd + .7, (hw - 1.4) / 2, .25) }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = Math.cos(a) * 5.7, z = Math.sin(a) * 5; if (Math.sin(a) < .9) { W.add(boxM(.22, .7, .22, dark), x, .35, z); W.circle(x, z, .25) } if (Math.sin(a) < .86) { const b = a + Math.PI / 26, m = boxM(1.38, .12, .12, dark); m.rotation.y = -b + Math.PI / 2; m.rotation.y = Math.atan2(-(Math.sin(a + Math.PI / 13) * 5 - z), Math.cos(a + Math.PI / 13) * 5.7 - x); W.add(m, (x + Math.cos(a + Math.PI / 13) * 5.7) / 2, .58, (z + Math.sin(a + Math.PI / 13) * 5) / 2); W.circle(Math.cos(b) * 5.7, Math.sin(b) * 5, .3) } }
  W.lights.push({ x: 0, y: 5, z: 1, color: '#ffe0b0', power: 46, dist: 15 })
  // зрители
  const R3 = ['human', 'elf', 'dwarf', 'orc', 'ash', 'human'], crowd = []
  for (let i = 0; i < 13; i++) { const k = i % 3, race = R3[(r() * 6) | 0], q = heroRig(race, 'folk', { cloak: ['#5a4632', '#2f5a4a', '#5a2346', '#33435e', '#7a5a48', '#5c5360'][(r() * 6) | 0], nowep: 1, nocape: r() < .5 ? 1 : 0 }); W.add(q.g, -8.6 + i * 1.42 + r() * .4, .98 + k * .8, -5.75 - k * 1.3); q.yaw = q.yawT = 0; q.seat = r() < .6; crowd.push({ q, t: r() * 9 }) }
  W.anim.push((t, dt) => { for (const c of crowd) { if ((c.t -= dt) < 0) { c.t = (W.hot ? 1.5 : 7) + Math.random() * (W.hot ? 4 : 12); if (Math.random() < (W.hot ? .8 : .3)) c.q.play('cheer'); else c.q.talk = 1.4 } c.q.update(dt, 0) } }); W.cheer = () => crowd.forEach(c => Math.random() < .7 && (c.t = Math.random() * .5))
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1), lam({ color: '#8a6a4a' })); mat.rotation.x = -Math.PI / 2; W.add(mat, 0, .03, hd + .3)
  W.triggers.push({ x: 0, z: hd + .55, r: .85, to: 'town', door: 'in_arena' }); W.labels.push({ x: 0, y: .9, z: hd + .9, text: 'На улицу', kind: 'gate' }); W.ring = [0, 0]
  return W
}

// ─── Внутри зданий ───
const WH_IN = 3
export function buildInterior(name) {
  if (name === 'in_arena') return buildArena()
  const kind = name.slice(3), titles = { tavern: 'Таверна «Хромой грифон»', smith: 'Оружейная лавка', alchemy: 'Лавка зельевара', guild: 'Гильдия', craft: 'Мастерская' }, pal = { tavern: ['#4e3a2c', '#33231a'], smith: ['#6d5d5c', '#4a3a3a'], alchemy: ['#63705f', '#3f4a3c'], guild: ['#6b6474', '#463b35'], craft: ['#8a7358', '#5a4030'] }[kind]
  const big = kind === 'tavern', W = base(name, titles[kind]), hw = big ? 8.5 : 6, hd = big ? 6 : 4.5, r = rng(kind.length * 13)
  Object.assign(W, { inside: true, bounds: [-hw, hw, -hd, hd + .9], sky: '#120d14', fog: big ? [30, 62] : [40, 80], hemi: big ? ['#d0a27a', '#2a1810', .8] : ['#d8c0b0', '#4a3630', 1.15], sun: null, spawn: [0, hd - 1.3] })
  const wood = lam({ map: tex(cv(16, 16, g => { px(g, '#6b4a35', 0, 0, 16, 16); for (let i = 0; i < 16; i += 4) px(g, '#4d3325', i, 0, 1, 16); px(g, '#7d5a41', 1, 2, 2, 9) })) }), dark = lam({ color: '#3d2a25' }), stone = wallMat(2, 2), top = lam({ color: '#7d5a41' })
  ground(W, hw * 2 + 1, hd * 2 + 2, 16, (g, w, h) => { if (big) { px(g, '#1c120d', 0, 0, w, h); for (let y = 0; y < h; y += 10) { const o = (y / 10 % 4) * 23; for (let x = -o; x < w; x += 64 + ((r() * 3) | 0) * 16) { const L = 62 + ((r() * 3) | 0) * 16, c = ['#3e2a1d', '#45301f', '#382619', '#4a3322', '#352418'][(r() * 5) | 0]; px(g, c, x, y, L, 9); for (let i = 0; i < 5; i++) px(g, r() < .5 ? '#00000022' : '#ffffff08', x + r() * L, y + 1 + r() * 7, 6 + r() * 18, 1); px(g, '#ffffff0a', x, y, L, 1); px(g, '#120a07', x, y + 9, L + 1, 1); px(g, '#120a07', x + L, y, 1, 10); px(g, '#2a1b12', x + 3, y + 4, 1, 1); px(g, '#2a1b12', x + L - 4, y + 4, 1, 1); if (r() < .35) { const kx = x + 8 + r() * (L - 16); px(g, '#2a1a10', kx, y + 3, 3, 3); px(g, '#4f3624', kx + 1, y + 4, 1, 1) } } }
      const cx = w / 2, cy = h / 2 + 10; for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 70; px(g, '#ffffff05', cx + Math.cos(a) * d * 1.4, cy + Math.sin(a) * d, 3, 1) }
      for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 6; px(g, '#1a0e0a33', x, y, s * 2, s); px(g, '#1a0e0a22', x + 2, y - 1, s, s + 2) }
      for (let i = 0; i < 160; i++) { const x = r() < .5 ? r() * 70 : w - r() * 70, y = r() * h; px(g, r() < .5 ? '#a08848aa' : '#7a6838aa', x, y, 2 + r() * 4, 1) }
      for (let y = 0; y < 56; y += 7) for (let x = (y / 7 % 2) * 6; x < 76; x += 12) { px(g, ['#4a4448', '#3e393d', '#55504f'][(r() * 3) | 0], x + 2, y + 2, 11, 6); px(g, '#ffffff10', x + 2, y + 2, 11, 1) }
      const fx = w / 2 + 6, fy = h / 2 + 8; for (let yy = -26; yy < 26; yy++) { const ww = 40 * Math.sqrt(1 - (yy / 26) ** 2) + (r() * 4 - 2); px(g, yy % 3 ? '#6a4a34' : '#5a3e2c', fx - ww, fy + yy, ww * 2, 1); px(g, '#8a6a4e', fx - ww, fy + yy, 3, 1); px(g, '#8a6a4e', fx + ww - 3, fy + yy, 3, 1) } for (let i = 0; i < 300; i++) { const a = r() * 6.28, d = Math.sqrt(r()); px(g, r() < .5 ? '#7a5a42' : '#4a3426', fx + Math.cos(a) * d * 36, fy + Math.sin(a) * d * 22, 2, 1) } px(g, '#4a3326', fx - 52, fy - 8, 14, 14); px(g, '#2a1a12', fx - 48, fy - 4, 2, 2); px(g, '#2a1a12', fx - 44, fy - 4, 2, 2); return }
    const c = kind === 'smith' ? P.stone : null; if (c) paintStones(g, r, 0, 0, w, h, c, '#39323f'); else for (let y = 0; y < h; y += 8) { const o = (y / 8 % 3) * 17; for (let x = -o; x < w; x += 48) { px(g, ['#6a4a36', '#735240', '#624331', '#7a5844'][(r() * 4) | 0], x, y, 47, 7); px(g, '#3a261d', x, y + 7, 48, 1); px(g, '#3a261d', x + 47, y, 1, 8); px(g, '#ffffff0d', x, y, 47, 1); if (r() < .3) px(g, '#4a3022', x + r() * 40, y + 2 + r() * 3, 3, 1) } }
    const rug = { guild: ['#2f3f5e', '#d9c48a'], alchemy: ['#2f5a50', '#8fd0c0'] }[kind]; if (rug) { const k = big ? 1.5 : 1; px(g, rug[1], w / 2 - 34 * k, h / 2 - 6 * k, 68 * k, 62 * k); px(g, rug[0], w / 2 - 31 * k, h / 2 - 3 * k, 62 * k, 56 * k); for (let i = 0; i < 6; i++) px(g, rug[1], w / 2 - 22 * k + i * 8 * k, h / 2 + 4 * k, 3 * k, 42 * k) } })
  const wallT = (w, win) => lam({ map: tex(cv(w * 16, WH_IN * 16, (g, a, b) => { if (big) { px(g, '#4a3e34', 0, 0, a, b); for (let i = 0; i < a * 3; i++) px(g, r() < .5 ? '#00000018' : '#ffffff08', r() * a, r() * b, 2 + r() * 6, 1 + (r() < .2)); for (let i = 0; i < a / 10; i++) { let x = r() * a, y = 8 + r() * 20; for (let k = 0; k < 6; k++) { px(g, '#2a2018', x, y, 1, 2); x += r() * 3 - 1.5; y += 2 } }
      for (let x = 0; x < a; x += 48) { px(g, '#2a1a12', x, 0, 5, b); px(g, '#3a2618', x + 1, 0, 1, b) } px(g, '#2a1a12', 0, 22, a, 4); px(g, '#3a2618', 0, 22, a, 1)
      for (let x = 0; x + 48 <= a; x += 96) for (let k = 0; k < 22; k++) { px(g, '#2a1a12', x + 5 + k * 2, 22 - k, 3, 2); px(g, '#2a1a12', x + 91 - k * 2, 22 - k, 3, 2) }
      px(g, '#2a1a12', 0, b - 16, a, 16); for (let x = 0; x < a; x += 6) { px(g, ['#33221a', '#2e1e16', '#382519'][(r() * 3) | 0], x, b - 15, 5, 14); px(g, '#ffffff08', x, b - 15, 5, 1) } px(g, '#1a100b', 0, b - 18, a, 3); px(g, '#1a100b', 0, 0, a, 4)
      if (win) for (const x of win) { px(g, '#1a100b', x - 2, 8, 20, 18); px(g, '#1c2840', x, 10, 16, 14); px(g, '#2c3c62', x + 1, 11, 6, 5); px(g, '#c8d0e8', x + 11, 12, 2, 2); px(g, '#2a1a12', x + 7, 10, 2, 14); px(g, '#2a1a12', x, 16, 16, 2); px(g, '#3a2618', x - 3, 25, 22, 2) } return }
    px(g, pal[0], 0, 0, a, b); for (let i = 0; i < a * 2; i++) px(g, r() < .5 ? '#00000014' : '#ffffff0d', r() * a, r() * b, 2 + r() * 4, 1); px(g, pal[1], 0, b - 16, a, 16); for (let x = 0; x < a; x += 8) px(g, '#00000030', x, b - 16, 1, 16); px(g, '#3d2a25', 0, b - 18, a, 3); px(g, '#3d2a25', 0, 0, a, 4); for (let x = 0; x <= a - 4; x += 48) px(g, '#3d2a25', x, 0, 4, b - 16); if (win) for (const x of win) { px(g, '#241820', x - 1, 11, 18, 16); px(g, '#2c3a5c', x, 12, 16, 14); px(g, '#46598a', x + 2, 14, 5, 3); px(g, '#d8d0e8', x + 11, 14, 2, 2); px(g, '#3d2a25', x + 7, 12, 2, 14); px(g, '#3d2a25', x, 18, 16, 2) } })) })
  const back = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, WH_IN), wallT(hw * 2, kind === 'guild' ? [] : big ? [40, 216] : [8, 168])); W.add(back, 0, WH_IN / 2, -hd)
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(hd * 2 + .9, WH_IN), wallT(Math.round(hd * 2 + 1))); m.rotation.y = -s * Math.PI / 2; W.add(m, s * hw, WH_IN / 2, .45); W.add(boxM(.5, .3, hd * 2 + 1.4, dark), s * (hw + .25), WH_IN, .45); W.add(boxM(hw - 1.1, .55, .4, stone), s * (1.1 + (hw - 1.1) / 2), .27, hd + .75); W.box(s * (1.1 + (hw - 1.1) / 2), hd + .75, (hw - 1.1) / 2, .2) }
  W.add(boxM(hw * 2 + 1, .3, .5, dark), 0, WH_IN, -hd - .25)
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), lam({ color: '#8a6a4a' })); mat.rotation.x = -Math.PI / 2; W.add(mat, 0, .03, hd + .3)
  W.triggers.push({ x: 0, z: hd + .55, r: .85, to: 'town', door: name }); W.labels.push({ x: 0, y: .9, z: hd + .9, text: 'На улицу', kind: 'gate' })
  const lamp = (x, y, z, p = 22) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.26, .34, .26), new THREE.MeshBasicMaterial({ color: '#ffcf85' })); W.add(l, x, y, z); W.add(glow('#ff9a4a', 2.6, .45), x, y, z); W.lights.push({ x, y, z: z + .4, color: '#ffb070', power: p, dist: 11 }) }
  if (!big) { lamp(-5.6, 2.3, -1.6); lamp(5.6, 2.3, -1.6); lamp(0, 2.7, -4.1, 26) }
  const counter = (x, z, w, label, panel) => { W.add(boxM(w, .95, .8, wood), x, .47, z); W.add(boxM(w + .2, .12, 1, top), x, 1, z); W.box(x, z, w / 2, .45); W.triggers.push({ x, z: z + 1.05, r: .95, panel }); W.labels.push({ x, y: 1.5, z: z + .5, text: label, kind: 'door', far: 1 }) }
  const shelf = (x, z, w, items) => { for (const y of [1.15, 1.95]) W.add(boxM(w, .09, .4, dark), x, y, z); items.forEach((it, i) => { const n = Math.ceil(items.length / 2), s = iconSprite(it[0], it[1], .5); W.add(s, x - w / 2 + (i % n + .5) * (w / n), (i < n ? 1.2 : 2) + .34, z + .24) }) }
  const barrel = (x, z) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.42, .38, .95, 8), wood); W.add(b, x, .48, z); W.circle(x, z, .42) }, crate = (x, z, s = .8) => { const b = boxM(s, s, s, wood); b.rotation.y = x; W.add(b, x, s / 2, z); W.circle(x, z, s * .55) }
  const table = (x, z, mugs = 2) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .12, 8), top); W.add(t, x, .8, z); W.add(boxM(.2, .8, .2, dark), x, .4, z); W.circle(x, z, .7); for (let i = 0; i < mugs; i++) { const mx = x - .3 + i * .4, mz = z + (i % 2) * .25 - .1; W.add(boxM(.17, .24, .17, lam({ color: i % 2 ? '#c79a48' : '#8a5a34' })), mx, .98, mz); W.add(boxM(.19, .07, .19, lam({ color: '#f3ead6', emissive: '#3a3020' })), mx, 1.12, mz) } const c = flame(.16); W.add(c, x + .05, 1.05, z - .25); for (const [a, b] of [[-1.15, .35], [1.15, .35]]) W.add(boxM(.42, .45, .42, dark), x + a, .22, z + b) }
  const fireplace = (x, z, w = 1.8) => { W.add(boxM(w, 2.2, .7, stone), x, 1.1, z); const hole = new THREE.Mesh(new THREE.PlaneGeometry(w * .62, 1.1), new THREE.MeshBasicMaterial({ color: '#1a0c0a' })); W.add(hole, x, .62, z + .36); const f = flame(.75), gl = glow('#ff8a3a', 4.4, .5); W.add(f, x, .62, z + .42); W.add(gl, x, .8, z + .6); W.add(boxM(w + .3, .16, .9, top), x, 2.25, z); W.box(x, z, w / 2, .5); W.lights.push({ x, y: 1.2, z: z + 1, color: '#ff8a3a', power: 34, dist: 11 }); W.anim.push(t => { const k = 1 + Math.sin(t * 11) * .12; f.scale.set(1 / k, k, 1); gl.material.opacity = .45 + Math.sin(t * 9) * .08 }) }
  const spots = { tavern: [[2.2, -5.25, 0, 1], [-3.05, -.85, 3], [-7, -2.6, 0], [-5.35, -.85, 2], [4.15, .95, 3], [-1.6, -3.7, 0], [-3.35, 2.15, 2], [-1.05, 2.15, 3], [1.85, .95, 2], [5.4, -3.3, 1], [4.85, 3.35, 2], [6.5, -.6, 1]], smith: [[0, -3.75, 0, 1], [-3.9, .1, 1]], alchemy: [[0, -3.75, 0, 1], [3.9, 1.6, 3]], guild: [[2.9, -3.75, 0, 1], [-5, -1.7, 1], [-2.45, 1.85, 3]], craft: [[-.6, -3.75, 0, 1]] }[kind]
  if (kind === 'tavern') {
    // мягкий тёплый свет: бра по стенам, люстра со свечами, большие слабые ореолы
    const soft = (x, y, z, s = 4, o = .06) => W.add(glow('#ff9e5a', s, o), x, y, z)
    const sconce = (x, z) => { W.add(boxM(.12, .5, .12, dark), x, 2.05, z); W.add(boxM(.1, .16, .1, lam({ color: '#e8dcc0' })), x, 2.38, z); W.add(flame(.16), x, 2.52, z); soft(x, 2.5, z, 2.2, .14); W.lights.push({ x, y: 2.4, z: z + .4, color: '#ff9a55', power: 7, dist: 9 }) }
    for (const [s, z] of [[-1, -3.2], [-1, 1.2], [1, -3.2], [1, .2]]) sconce(s * 8.2, z)
    for (const [x, z] of [[-3, .3], [3.4, .3]]) W.lights.push({ x, y: 2.6, z, color: '#ff9a55', power: 6, dist: 10 })
    // уют: травы под потолком, рога над очагом, щиты, сено, свечи
    for (let i = 0; i < 9; i++) { const x = -7 + i * 1.75; W.add(boxM(.03, .5, .03, dark), x, 2.75, -5.9); W.add(boxM(.22, .38, .12, lam({ color: ['#5a6a3a', '#6a5a3a', '#4f5f34'][i % 3] })), x, 2.35, -5.9) }
    for (const s of [-1, 1]) { W.add(boxM(.08, .5, .08, lam({ color: '#cfc2a2' })), -6 + s * .35, 3.05, -5.85); W.add(boxM(.5, .08, .08, lam({ color: '#cfc2a2' })), -6 + s * .7, 3.25, -5.85) } W.add(boxM(.5, .3, .1, dark), -6, 2.8, -5.88)
    for (const [s, z, c] of [[-1, -1, '#6a2a24'], [-1, 3, '#4a5a2a']]) { const sh = new THREE.Mesh(new THREE.CircleGeometry(.5, 10), lam({ color: c, side: THREE.DoubleSide })); sh.rotation.y = -s * Math.PI / 2; W.add(sh, s * 8.45, 1.9, z); const b = new THREE.Mesh(new THREE.CircleGeometry(.14, 8), lam({ color: '#a08a5a', side: THREE.DoubleSide })); b.rotation.y = -s * Math.PI / 2; W.add(b, s * 8.42, 1.9, z) }
    for (const [x, z] of [[-7.6, -.2], [-7.6, .8], [-7.2, 1.3]]) { W.add(boxM(.9, .5, .6, lam({ color: '#7a6234' })), x, .25, z); for (const dy of [.12, .3]) W.add(boxM(.92, .04, .62, lam({ color: '#5a4422' })), x, dy, z); W.circle(x, z, .5) }
    const cand = (x, y, z) => { W.add(boxM(.08, .16, .08, lam({ color: '#e8dcc0' })), x, y + .08, z); W.add(flame(.11), x, y + .24, z); soft(x, y + .24, z, 1.2, .12) }
    cand(7.5, 1.78, -4.95); cand(7.3, 1.78, -4.8); cand(-3.6, .52, -5.4)
    counter(2.2, -4.4, 6.4, 'Стойка', 'tavern'); shelf(2.2, -5.75, 6.2, Array.from({ length: 14 }, (_, i) => [i % 3 === 1 ? 'mpot' : 'hpot', 0])); cand(-.6, 1.08, -4.2); cand(5, 1.08, -4.2); W.lights.push({ x: 2.2, y: 2, z: -3.8, color: '#ffa060', power: 7, dist: 9 })
    // пиво на стойке: два бочонка с краном и ряд кружек с пеной
    const keg = x => { const k = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .7, 10), wood); k.rotation.z = Math.PI / 2; W.add(k, x, 1.42, -4.55); for (const d of [-.25, .25]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .06, 10), dark); h.rotation.z = Math.PI / 2; W.add(h, x + d, 1.42, -4.55) } W.add(boxM(.08, .18, .08, lam({ color: '#c8a050' })), x, 1.35, -4.2); W.add(boxM(.6, .12, .3, dark), x, 1.12, -4.55) }
    keg(-.2); keg(4.7)
    for (let i = 0; i < 8; i++) { const x = .4 + i * .52, z = -4.15 + (i % 2) * .22; W.add(boxM(.18, .26, .18, lam({ color: i % 3 ? '#c98a2c' : '#a8691e' })), x, 1.19, z); W.add(boxM(.2, .07, .2, lam({ color: '#f5eddc', emissive: '#3a3020' })), x, 1.34, z); W.add(boxM(.05, .14, .1, lam({ color: '#c98a2c' })), x + .12, 1.2, z) }
    fireplace(-6, -5.55, 2.2); W.triggers.push({ x: -6, z: -4.1, r: .95, panel: 'hearth' }); W.labels.push({ x: -6, y: 2.7, z: -5.2, text: 'Очаг', kind: 'door', far: 1 }); soft(-6, .9, -4.6, 4.5, .1)
    W.add(boxM(1.6, .1, .5, top), -6, 2.36, -5.5); W.add(boxM(.5, .5, .5, lam({ color: '#5a4030' })), -3.6, .25, -5.4)
    table(-4.2, -1.2, 3); table(-2.2, 1.8, 2); table(3, .6, 3); table(6, 3, 2); table(-5.6, 3.6, 2); table(3.2, 4.8, 1)
    // длинный стол для компаний
    W.add(boxM(3.6, .12, 1.1, top), 5.6, .8, -1.6); for (const x of [4.1, 7.1]) W.add(boxM(.2, .8, .8, dark), x, .4, -1.6); for (const z of [-2.35, -.85]) W.add(boxM(3.4, .3, .35, dark), 5.6, .3, z); W.box(5.6, -1.6, 1.8, .55)
    for (let i = 0; i < 4; i++) { W.add(boxM(.17, .24, .17, lam({ color: '#c79a48' })), 4.4 + i * .8, .98, -1.6 + (i % 2) * .3 - .15); W.add(boxM(.19, .07, .19, lam({ color: '#f3ead6' })), 4.4 + i * .8, 1.12, -1.6 + (i % 2) * .3 - .15) }
    W.add(flame(.16), 5.6, 1.05, -1.4)

    // ── мелочи ──
    const M_ = c => lam({ color: c }), bx = (w, h, d, c, x, y, z, ry = 0) => { const m = boxM(w, h, d, M_(c)); m.rotation.y = ry; W.add(m, x, y, z); return m }
    // дрова и котелок у очага
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .8, 6), M_(i % 2 ? '#6a4a30' : '#5a3e28')); l.rotation.z = Math.PI / 2; W.add(l, -7.65, .14 + Math.floor(i / 3) * .22, -5.3 + (i % 3) * .26 - (i > 5 ? .1 : 0)) } W.box(-7.65, -5, .45, .45)
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.32, .24, .38, 10), M_('#2a2628')); W.add(pot, -6, .3, -5.15); const stew = new THREE.Mesh(new THREE.CircleGeometry(.28, 10), lam({ color: '#8a5a2a', emissive: '#3a1a08' })); stew.rotation.x = -Math.PI / 2; W.add(stew, -6, .5, -5.15)
    // собака спит у очага
    bx(.7, .32, .38, '#6a4a32', -6.2, .16, -4.45); bx(.32, .26, .3, '#7a5a3e', -5.75, .2, -4.3); bx(.12, .1, .14, '#4a3222', -5.68, .36, -4.17); bx(.08, .14, .06, '#4a3222', -5.8, .4, -4.2); bx(.34, .08, .08, '#5a3e2a', -6.65, .1, -4.6, .5); W.circle(-6.1, -4.45, .38)
    // кот на бочках
    bx(.36, .2, .2, '#3a3a40', 7.5, 1.85, -4.95); bx(.16, .16, .16, '#45454c', 7.36, 2, -4.95); bx(.05, .08, .05, '#3a3a40', 7.33, 2.11, -5); bx(.05, .08, .05, '#3a3a40', 7.33, 2.11, -4.9); bx(.24, .05, .05, '#3a3a40', 7.75, 1.9, -4.85, .6)
    // бутылки и тарелки на верхней полке, колбасы и чеснок над стойкой
    for (let i = 0; i < 14; i++) { const x = -.7 + i * .42; bx(.11, .32, .11, ['#2f5a3a', '#4a2a1a', '#6a5a2a', '#2a3a5a'][i % 4], x, 2.82, -5.72); bx(.05, .1, .05, '#8a6a3a', x, 3.03, -5.72) }
    for (const x of [-1, 0.2, 4.2, 5.4]) { bx(.36, .36, .04, '#b8b0a0', x, 1.55, -5.98); }
    for (let k = 0; k < 4; k++) { const x = [-1.55, -1.2, 5.65, 6]['0123'.indexOf(k)]; bx(.02, .3, .02, '#3a2a1a', x, 2.95, -5.6); for (let j = 0; j < 4; j++) bx(.1, .22, .1, k % 2 ? '#8a3a2a' : '#e8e0c8', x + (j % 2 ? .06 : -.06), 2.68 - j * .2, -5.6) }
    // кабанья голова на стене
    { const s = 8.4; bx(.2, .5, .6, '#4a3222', s, 2.3, -1.2); bx(.3, .36, .44, '#4e3a2a', s - .2, 2.3, -1.2); bx(.26, .18, .26, '#5a4432', s - .44, 2.2, -1.2); bx(.06, .05, .2, '#e8e0c8', s - .52, 2.15, -1.32); bx(.06, .05, .2, '#e8e0c8', s - .52, 2.15, -1.08); bx(.05, .05, .05, '#ff9040', s - .34, 2.4, -1.33); bx(.05, .05, .05, '#ff9040', s - .34, 2.4, -1.07) }
    // доска объявлений
    { bx(.06, .9, 1.3, '#5a4030', -8.42, 1.7, 4.4); [[1.95, 4.1], [1.6, 4.55], [1.85, 4.8], [1.45, 4.1]].forEach(([y, z], i) => bx(.03, .3, .26, i % 2 ? '#d8cca8' : '#e8dcc0', -8.37, y, z)) }
    // еда и игра на столах
    const plate = (x, z, c) => { const p_ = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .03, 10), M_('#c8c0b0')); W.add(p_, x, .88, z); bx(.16, .08, .12, c, x, .93, z) }
    plate(-4.5, -1.35, '#a8642a'); plate(-3.9, -.9, '#d8b060'); bx(.36, .14, .2, '#c08a40', -4.2, .93, -1.5)
    { const ch = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .14, 10), M_('#e0b84a')); W.add(ch, 3.3, .93, .35) } plate(2.7, .85, '#8a4a2a')
    for (let i = 0; i < 9; i++) bx(.12, .015, .17, i % 3 ? '#e8e0d0' : '#c84040', -2.2 + Math.cos(i) * .35, .875, 1.8 + Math.sin(i * 1.7) * .3, i * .7)
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .03 + i % 3 * .03, 8), M_('#e0b84a')); W.add(c, -1.85 + (i % 2) * .14, .88 + (i % 3) * .015, 1.55 + (i > 2 ? .14 : 0)) }
    bx(.08, .08, .08, '#f0ead8', -4.55, .9, -.95, .4); bx(.08, .08, .08, '#f0ead8', -4.4, .9, -.85, .9)
    plate(5, -1.5, '#a8642a'); plate(6.2, -1.7, '#d8b060'); bx(.5, .14, .22, '#b07a3a', 5.6, .93, -1.9)
    // опрокинутая кружка и лужа
    { const m = bx(.17, .17, .24, '#c79a48', -5.1, .1, 4.2); m.rotation.x = Math.PI / 2; const pd = new THREE.Mesh(new THREE.CircleGeometry(.35, 10), lam({ color: '#2a1608', transparent: true, opacity: .6 })); pd.rotation.x = -Math.PI / 2; W.add(pd, -4.85, .025, 4.35) }
    // лютня у Эллы, мешки, ящик яблок, ведро и метла, люк в погреб
    bx(.34, .5, .1, '#8a5a2a', -7.9, .4, -3.3, .3); bx(.07, .55, .06, '#5a3a1a', -7.85, .92, -3.32, .3)
    for (const [x, z] of [[-7.6, 2.4], [-7.1, 2.6], [-7.5, 2.95]]) { bx(.46, .5, .4, '#a8946a', x, .25, z, x); W.circle(x, z, .3) }
    bx(.7, .4, .5, '#6a4a30', -6.3, .2, 5.5); for (let i = 0; i < 8; i++) { const ap = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), M_(i % 3 ? '#b02a1a' : '#7a9a2a')); W.add(ap, -6.5 + (i % 4) * .14, .44, 5.4 + Math.floor(i / 4) * .16) } W.circle(-6.3, 5.5, .45)
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(.18, .15, .3, 8), M_('#6a5a4a')); W.add(b, -2.7, .15, 5.6); bx(.04, 1.1, .04, '#7a5a3a', -3.1, .55, 5.75, 0).rotation.z = .2; bx(.24, .2, .1, '#a08848', -3.2, .05, 5.75) }
    { const td = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9), M_('#3a2618')); td.rotation.x = -Math.PI / 2; W.add(td, 6.3, .03, -3.55); bx(.9, .02, .06, '#2a1a10', 6.3, .04, -3.55); bx(.1, .03, .1, '#6a5a3a', 6.75, .05, -3.55) }
    // лунный свет из окна и тёплая пыль в воздухе
    { const mn = glow('#6a8ad0', 3.2, .07); W.add(mn, 5.5, .2, -5) }
    { const motes = Array.from({ length: 46 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .04), new THREE.MeshBasicMaterial({ color: i % 4 ? '#e0b080' : '#ffd8a0', transparent: true, opacity: .45 })); W.group.add(m); return { m, x: (Math.random() - .5) * 15, y: .5 + Math.random() * 2.4, z: -5 + Math.random() * 10, p: Math.random() * 6 } }); const sp = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .05), new THREE.MeshBasicMaterial({ color: '#ffb050' })); W.group.add(m); return { m, p: Math.random() } })
      W.anim.push(t => { for (const q of motes) q.m.position.set(q.x + Math.sin(t * .2 + q.p) * .5, q.y + Math.sin(t * .3 + q.p * 2) * .25, q.z + Math.cos(t * .17 + q.p) * .4); for (const s of sp) { const k = (t * .35 + s.p) % 1; s.m.position.set(-6 + Math.sin(s.p * 9 + t) * .3, .7 + k * 1.6, -5.1 + Math.cos(s.p * 7) * .15); s.m.visible = k < .9 } }) }

    // ═══ ещё подробнее ═══
    // правый щит убираем ради лестницы: оставляем только левые
    // СТОЙКА: резные панели, медная подножка, высокие табуреты, книга с пером, миска монет, разделочная доска
    for (let i = 0; i < 11; i++) bx(.06, .7, .03, '#2e1e14', -.8 + i * .6, .45, -3.99)
    bx(6.2, .05, .05, '#b08a40', 2.2, .22, -3.88); for (const x of [-.8, 2.2, 5.2]) bx(.05, .2, .05, '#b08a40', x, .12, -3.92)
    for (const x of [-.1, 4.1, 4.9]) { W.add(new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .07, 8), M_('#5a3a24')), x, .78, -3.55); for (const [dx, dz] of [[-.14, -.14], [.14, -.14], [-.14, .14], [.14, .14]]) bx(.05, .74, .05, '#3a2618', x + dx, .37, -3.55 + dz); bx(.32, .03, .03, '#3a2618', x, .3, -3.55) }
    { bx(.42, .05, .3, '#7a2a1e', 4.55, 1.09, -4.45); bx(.38, .03, .26, '#e8dcc0', 4.55, 1.12, -4.45); bx(.01, .02, .28, '#3a2a1a', 4.55, 1.13, -4.45); bx(.02, .2, .02, '#f0ece0', 4.8, 1.2, -4.3, .3) }
    { const bw = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .08, 10), M_('#6a4a30')); W.add(bw, .1, 1.1, -4.5); for (let i = 0; i < 6; i++) W.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .02, 6), M_('#e0b84a')), .05 + (i % 3) * .05, 1.15, -4.52 + (i > 2) * .05) }
    bx(.5, .04, .3, '#8a6a44', 3.7, 1.08, -4.6); bx(.3, .08, .08, '#8a3a2a', 3.65, 1.14, -4.6, .3); bx(.16, .02, .04, '#c8c8d0', 3.95, 1.12, -4.52, -.4)
    // окорока и сыры на полках
    for (const x of [-2, 6.5]) { bx(.02, .3, .02, '#3a2a1a', x, 2.95, -5.6); bx(.26, .42, .2, '#8a4a2a', x, 2.6, -5.6); bx(.08, .12, .08, '#e8e0c8', x, 2.32, -5.6) }
    for (const x of [-.6, 4.9]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .12, 10), M_('#d8a83a')); c.rotation.x = Math.PI / 2; W.add(c, x, 2.15, -5.7) }
    // ОЧАГ: вертел с мясом, котелок, кочерга и мехи, коврик, кресло-качалка с пледом
    bx(1.3, .04, .04, '#2a2628', -6, .9, -5.1); for (const x of [-6.65, -5.35]) bx(.05, .9, .05, '#2a2628', x, .45, -5.1); const meat = bx(.4, .22, .22, '#8a4a20', -6, .9, -5.1); bx(.1, .08, .08, '#e8e0c8', -5.75, .9, -5.1)
    pot.position.set(-6.6, .22, -4.85); stew.position.set(-6.6, .42, -4.85); pot.scale.setScalar(.7); stew.scale.setScalar(.7)
    bx(.04, .9, .04, '#2a2628', -4.75, .45, -5.15, 0).rotation.z = .15; bx(.25, .1, .3, '#6a4a2a', -4.6, .1, -4.95, .4)
    { const rg = new THREE.Mesh(new THREE.CircleGeometry(.9, 12), M_('#4a3022')); rg.rotation.x = -Math.PI / 2; rg.scale.set(1.3, 1, 1); W.add(rg, -6, .02, -4.3); const rg2 = new THREE.Mesh(new THREE.RingGeometry(.6, .7, 12), M_('#3e2a1c')); rg2.rotation.x = -Math.PI / 2; rg2.scale.set(1.3, 1, 1); W.add(rg2, -6, .025, -4.3) }
    { const cx = -4.1, cz = -4.75; bx(.6, .08, .6, '#5a3a24', cx, .45, cz, .5); bx(.6, .6, .08, '#5a3a24', cx + .12, .78, cz + .22, .5); for (const s of [-1, 1]) bx(.06, .06, .9, '#3a2618', cx + s * .22, .08, cz, .5); bx(.5, .05, .5, '#6a2a2a', cx, .5, cz, .5); bx(.08, .3, .5, '#6a2a2a', cx - .2, .35, cz, .5); W.circle(cx, cz, .4) }
    // собака теперь на коврике
    // СЦЕНА для Эллы: низкий помост, свечи по краям, барабан, ноты
    bx(1.8, .08, 1.4, '#4a3020', -7.4, .04, -2.5); for (const [x, z] of [[-6.6, -1.9], [-6.6, -3.1], [-8.2, -1.9]]) cand(x, .08, z); { const dr = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .32, 10), M_('#8a5a3a')); W.add(dr, -8, .26, -1.9); const sk = new THREE.Mesh(new THREE.CircleGeometry(.22, 10), M_('#d8c8a0')); sk.rotation.x = -Math.PI / 2; W.add(sk, -8, .43, -1.9) } bx(.3, .02, .22, '#e8dcc0', -7.6, .09, -3, .5)
    // ЛЕСТНИЦА наверх к комнатам вдоль правой стены
    for (let i = 0; i < 9; i++) { const z = 5.5 - i * .45, y = .12 + i * .26; bx(1.1, .1, .42, i % 2 ? '#4e3424' : '#46301f', 7.75, y + .06, z); bx(1.1, y + .06, .04, '#2a1a12', 7.75, (y + .06) / 2, z + .2) } bx(.08, .9, .08, '#3a2618', 7.15, .45, 5.55); for (let i = 0; i < 5; i++) bx(.05, .7, .05, '#3a2618', 7.15, .45 + i * .5, 5.5 - i * .9); { const rl = bx(.06, .06, 4.4, '#5a3a24', 7.15, 1.85, 3.5); rl.rotation.x = -.52 } W.box(7.75, 3.6, .6, 2.1)
    // ВЕШАЛКА у двери с плащами, шляпой и мечом в ножнах
    { const x = 1.9, z = 5.55; bx(.08, 1.9, .08, '#3a2618', x, .95, z); bx(.5, .06, .5, '#3a2618', x, .03, z); bx(.5, .06, .06, '#3a2618', x, 1.8, z); bx(.34, .8, .16, '#3a4a5a', x - .2, 1.35, z + .05); bx(.3, .7, .16, '#6a3a2a', x + .2, 1.4, z + .05); bx(.36, .08, .36, '#2a2a30', x, 1.95, z); bx(.22, .16, .22, '#2a2a30', x, 2.05, z); bx(.06, .9, .06, '#5a4a3a', x + .3, .5, z - .12, 0).rotation.z = -.15; W.circle(x, z, .28) }
    // КАРТА земель и мишень для дротиков
    bx(1.1, .75, .03, '#c8b088', -3.2, 1.95, -5.97); for (let i = 0; i < 7; i++) bx(.18 + (i % 3) * .1, .03, .01, ['#4a6a3a', '#6a4a2a', '#3a5a7a'][i % 3], -3.55 + (i % 4) * .22, 1.75 + Math.floor(i / 2) * .14, -5.95); bx(.05, .05, .01, '#a02a1a', -3, 2.05, -5.94)
    { const db = new THREE.Mesh(new THREE.CircleGeometry(.36, 12), M_('#2a2018')); db.rotation.y = Math.PI / 2; W.add(db, -8.44, 1.95, -4.6); for (const [r_, c] of [[.28, '#c8b088'], [.18, '#2a2018'], [.08, '#a02a1a']]) { const q = new THREE.Mesh(new THREE.CircleGeometry(r_, 12), M_(c)); q.rotation.y = Math.PI / 2; W.add(q, -8.43 + (.36 - r_) * .01, 1.95, -4.6) } for (const [y, z] of [[2.02, -4.66], [1.88, -4.5]]) bx(.14, .02, .02, '#6a6a70', -8.36, y, z) }
    // скатерти и ещё по мелочи
    for (const [x, z, c] of [[3, .6, '#6a2a24'], [-5.6, 3.6, '#2f4a3a']]) { const tc = new THREE.Mesh(new THREE.CylinderGeometry(.82, .82, .02, 8), M_(c)); W.add(tc, x, .87, z) }
    { const m = bx(.12, .14, .12, '#6a6a70', -7.05, .07, 3.35); bx(.05, .03, .02, '#6a6a70', -7.13, .06, 3.35); bx(.09, .06, .07, '#e0b84a', -6.9, .03, 3.4) }
    { const lan = (x, z) => { bx(.22, .3, .22, '#2a2628', x, .15, z); bx(.16, .2, .16, '#ffd090', x, .16, z); soft(x, .3, z, 1.4, .14); W.lights.push({ x, y: .8, z: z - .3, color: '#ff9a55', power: 6, dist: 7 }) }; lan(-.9, 5.6); lan(6.6, 5.75) }
    sconce(8.2, 3.4); for (let i = 0; i < 9; i++) bx(1.1, .02, .05, '#6a4a32', 7.75, .23 + i * .26, 5.3 - i * .45)
    // свечи и огонь мерцают, мясо на вертеле крутится
    { const fl = []; W.group.traverse(o => { if (o.material?.map === flameTex() && o.scale.x < 3) fl.push([o, Math.random() * 6]) }); W.anim.push(t => { for (const [o, p] of fl) { const k = 1 + Math.sin(t * 13 + p) * .1 + Math.sin(t * 7.3 + p * 2) * .06; o.scale.y = k; o.scale.x = 1 / k } meat.rotation.x = t * .9 }) }
    barrel(7.5, -5.4); barrel(7.5, -4.5); barrel(6.6, -5.5); const tb = new THREE.Mesh(new THREE.CylinderGeometry(.38, .34, .8, 8), wood); W.add(tb, 7.5, 1.35, -4.95); crate(-7.4, 5); crate(-7.5, 4.1, .6)
  }
  if (kind === 'smith') {
    counter(0, -2.6, 3.4, 'Прилавок', 'smith'); shelf(0, -4.25, 3, [['w_rust', 1], ['w_torch', 0], ['w_club', 2], ['w_sickle', 1], ['w_bow', 0], ['w_skull', 2], ['w_pan', 0], ['w_geode', 0], ['w_saw', 0], ['w_lantern', 0]]); fireplace(-4.4, -4.05, 2.1)
    W.add(boxM(.5, .6, .5, dark), -3.9, .3, -.9); W.add(boxM(1.1, .35, .45, lam({ color: '#6a6672' })), -3.9, .78, -.9); W.circle(-3.9, -.9, .55)
    for (const [x, k, q] of [[3.1, 'armor', 1], [4.1, 'armor', 2], [5.1, 'robe', 3]]) { W.add(boxM(.12, 1.2, .12, dark), x, .6, -3.7); W.add(iconSprite(k, q, .95), x, 1.45, -3.6); W.circle(x, -3.7, .35) }
    crate(-5.3, 3.2); crate(-4.5, 3.6, .6); barrel(5.3, 3.2); const sw = [['w_short', 0], ['w_axe', 1], ['w_hammer', 0]]; sw.forEach(([k, q], i) => W.add(iconSprite(k, q, .7), 5.25 - i * .05, 1.4, -1.6 + i * 1.1))
  }
  if (kind === 'alchemy') {
    counter(0, -2.6, 3.4, 'Прилавок', 'alchemy'); const b = Array.from({ length: 12 }, (_, i) => [i % 3 === 1 ? 'mpot' : 'hpot', 0]); shelf(0, -4.25, 4, b); shelf(-4.2, -4.25, 2.6, b.slice(0, 8)); shelf(4.2, -4.25, 2.6, b.slice(0, 8))
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.75, .55, .8, 10), lam({ color: '#2b2730' })), brew = new THREE.Mesh(new THREE.CircleGeometry(.64, 10), new THREE.MeshBasicMaterial({ color: '#5fd08a' })); brew.rotation.x = -Math.PI / 2; W.add(pot, -3.7, .55, .4); W.add(brew, -3.7, .96, .4); W.circle(-3.7, .4, .75); const gl = glow('#62d38a', 3.6, .45); W.add(gl, -3.7, 1.2, .5); W.lights.push({ x: -3.7, y: 1.6, z: 1, color: '#62d38a', power: 24, dist: 8 })
    const bub = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .11), new THREE.MeshBasicMaterial({ color: '#b7f5c8' })); W.group.add(m); return m }); W.anim.push(t => bub.forEach((m, i) => { const q = (t * .6 + i / 7) % 1; m.position.set(-3.7 + Math.sin(i * 2.4) * .4, 1 + q * 1.1, .4 + Math.cos(i * 2.4) * .35); m.scale.setScalar(1 - q * .8) }))
    crate(5.2, 3.3); barrel(-5.4, 3.4); table(4.9, .1, 0)
  }
  if (kind === 'craft') {
    counter(-.6, -2.6, 4.2, 'Верстак', 'craft'); W.add(iconSprite('w_knife', 1, .5), -1.9, 1.3, -2.6); W.add(iconSprite('wolfhide', 0, .6), .6, 1.35, -2.6); shelf(-.6, -4.25, 4.4, [['silk', 0], ['iron', 0], ['feather', 0], ['gel', 0], ['bone', 0], ['amber', 0], ['wolfhide', 0], ['tusk', 0], ['iceshard', 0], ['coal', 0]]); fireplace(-4.6, -4.05, 1.9)
    // растянутые шкуры и манекены с плащами
    for (const [x, id] of [[2.6, 'cloak_wolf'], [3.6, 'cloak_silk'], [4.6, 'cloak_ash']]) { W.add(boxM(.12, 1.2, .12, dark), x, .6, -3.8); W.add(iconSprite(id, 2, .95), x, 1.45, -3.7); W.circle(x, -3.8, .35) }
    W.add(boxM(1.5, .1, 1, top), 4.2, 1.02, .4); W.add(boxM(.3, 1, .3, dark), 4.2, .5, .4); const bk = boxM(1, .12, .7, lam({ color: '#7a2f2b' })), pg = boxM(.9, .06, .6, lam({ color: '#f3ead2' })); W.add(bk, 4.2, 1.12, .4); W.add(pg, 4.2, 1.2, .4); W.box(4.2, .4, .75, .5); W.triggers.push({ x: 4.2, z: 1.5, r: .8, panel: 'beasts' }); W.labels.push({ x: 4.2, y: 1.9, z: .4, text: 'Книга зверей', kind: 'door', far: 1 })
    table(-3.6, 1.6, 0); W.add(iconSprite('snowhide', 0, .7), -3.6, 1.3, 1.6); crate(-5.3, 3.4); crate(5.3, 3.5, .6); barrel(5.4, -2.2); barrel(-5.4, -1.8)
  }
  if (kind === 'guild') {
    counter(2.9, -2.7, 3.2, 'Писарь: кланы', 'clan'); const bd = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.7), lam({ emissive: '#2a2420', map: tex(cv(48, 26, g => { px(g, '#3d2a25', 0, 0, 48, 26); px(g, '#8a6040', 2, 2, 44, 22); [[4, 4], [14, 5], [25, 3], [36, 5], [6, 14], [17, 15], [28, 13], [37, 15]].forEach(([x, y], i) => { px(g, i % 3 ? '#eee3cd' : '#d8c49a', x, y, 8, 8); px(g, '#7a6a5a', x + 1, y + 3, 6, 1); px(g, '#7a6a5a', x + 1, y + 5, 4, 1); px(g, '#cf3a3a', x + 3, y, 2, 2) }) })) })); W.add(bd, -3, 1.6, -4.4)
    W.triggers.push({ x: -3, z: -3.4, r: 1.05, panel: 'guild' }); W.labels.push({ x: -3, y: 2.9, z: -4.2, text: 'Доска заданий', kind: 'door', far: 1 }); for (const x of [.75, 5.3]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.9), lam({ color: x > 1 ? '#8f2f2c' : '#2f4a7a', side: THREE.DoubleSide })); W.add(b, x, 1.85, -4.4) }
    table(-3.6, 1.5, 3); table(3.4, 1.6, 2); crate(5.3, 3.5, .6)
  }
  W.folk = makeFolk(W, [], INSIDE[kind].map((p, i) => ({ p, x: spots[i][0], z: spots[i][1], dir: spots[i][2], spot: spots[i][3] }))); INSIDE[kind].forEach((p, i) => { if (i) W.circle(spots[i][0], spots[i][1], .3) })
  return W
}
