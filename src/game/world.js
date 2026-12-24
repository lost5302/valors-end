// Построение трёх миров: город, лес, подземелье. Каждый возвращает группу, столкновения, триггеры и update().
import { shelf as trophyShelf } from './trophies.js'
import { foliage, noise } from './foliage.js'
import * as THREE from 'three'
import { heroRig, creature, iconMesh, shade, prop } from './voxel.js'
import * as TL from './tales.js'
import { S as ST } from '../store.js'
import { makeFolk } from './folk.js'
import { TOWNSFOLK, STANDING, INSIDE } from './talk.js'
import { icon } from './sprites.js'
import { building } from './kit.js'
import { soften, HDON } from './detail.js'

export const T = 2 // размер клетки подземелья в метрах
export const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c }
// Сброшенная змеиная кожа: чешуя рядами, тёмные сёдла с светлой каймой, просвечивает. Общая для тоннелей Поля и Сада.
let skinT; export function skinTex() { if (skinT) return skinT; const c = cv(64, 64, g => { g.clearRect(0, 0, 64, 64); g.fillStyle = 'rgba(190,200,146,.5)'; g.fillRect(0, 0, 64, 64)
    for (let y = 0, row = 0; y < 64; y += 5, row++) for (let x = (row % 2) * 4 - 4; x < 64; x += 8) { g.fillStyle = 'rgba(122,132,88,.95)'; g.fillRect(x, y + 1, 8, 4); g.fillStyle = 'rgba(206,212,160,.92)'; g.fillRect(x + 1, y, 6, 4); g.fillRect(x + 2, y + 4, 4, 1); g.fillStyle = 'rgba(240,240,210,.9)'; g.fillRect(x + 2, y, 2, 1); g.fillStyle = 'rgba(160,168,110,.9)'; g.fillRect(x + 6, y + 1, 1, 3) }
    const blot = (cx, cy, rx, ry) => { g.fillStyle = 'rgba(232,228,184,.95)'; g.beginPath(); g.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(70,74,34,.92)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(110,112,56,.9)'; g.beginPath(); g.ellipse(cx, cy, rx * .45, ry * .4, 0, 0, 7); g.fill() }
    blot(16, 14, 9, 6); blot(48, 44, 9, 6); blot(48, 12, 4, 3); blot(16, 46, 4, 3); blot(0, 30, 5, 4); blot(64, 30, 5, 4); blot(32, 30, 3, 2)
    for (let y = 0, row = 0; y < 64; y += 5, row++) for (let x = (row % 2) * 4 - 4; x < 64; x += 8) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 4, 8, 1) }
    for (let i = 0; i < 9; i++) { g.clearRect((i * 23) % 60, (i * 37) % 60, 2 + (i % 3), 1 + (i % 2)) } }); skinT = tex(c, [1, 1]); return skinT }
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
// под HD-фактуру: только цвет и крупные пятна, рисунок камней даёт шейдер
function paintFlat(g, r, x0, y0, w, h, pal, gap, mask) {
  const P = pal.map(c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]), img = g.getImageData(x0, y0, w, h), D = img.data
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (mask && !mask(x0 + x, y0 + y)) continue; const big = SN((x0 + x) * .012, (y0 + y) * .016), m = SN((x0 + x) * .03 + 60, (y0 + y) * .03) * (P.length - 1), i0 = Math.floor(m), f = m - i0, A = P[i0], B = P[Math.min(P.length - 1, i0 + 1)], k = .86 + big * .28, o = (y * w + x) * 4
    for (let c = 0; c < 3; c++) D[o + c] = Math.min(255, (A[c] + (B[c] - A[c]) * f) * k) }
  g.putImageData(img, x0, y0)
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
    _col: () => ({ boxes, circ }),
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
  const c = soften(cv(w * ppu, h * ppu, paint), Math.max(1, Math.round(ppu / 9))), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: tex(c) })); if (W.inside) m.material.userData.hdKind = 'floor'; m.rotation.x = -Math.PI / 2; m.receiveShadow = true; W.add(m); W.groundCanvas = c; return m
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
  const W = base('town', 'Старый Бор'), r = rng(11), SX = 52, SZ = 78, Z0 = 17
  W.bounds = [-21, 21, -18.6, 52.4]; W.sky = '#1d1a2b'; W.fog = [22, 52]; W.hemi = ['#8f86b8', '#3a2f38', 1.25]; W.sun = ['#a9b4e6', 1.15]; W.spawn = [0, 4.4]
  const road = (x, z) => { // каменная площадь и улицы
    const w = Math.sin(x * 1.7) * .2 + Math.cos(z * 2.1) * .2
    return Math.hypot(x, z) < 7.6 + w || (Math.abs(x) < 1.9 + w && z < 0) || (Math.abs(z + 3.9) < 1.3 + w && Math.abs(x) < 13) || (Math.abs(z - 9.1) < 1.3 + w && Math.abs(x) < 14) || (Math.abs(Math.abs(x) - 4.5) < 1.2 + w && z > 4 && z < 9) ||
      (Math.abs(x) < 2.7 + w && z > 9 && z < 53) || [24.9, 35].some(q => Math.abs(z - q) < 1.4 + w && Math.abs(x) < 18) || (Math.abs(z - 47.4) < 2.1 + w && Math.abs(x) < 18) || Math.hypot(x, z - 35) < 4.4 + w || (Math.hypot(x - 11.5, (z - 41.6) * 1.15) < 4.2 + w * .5) }
  const gr = ground(W, SX, SZ, 16, (g, w, h) => { paintGrass(g, r, w, h, P.grass); const toW = (x, y) => road(x / 16 - SX / 2, y / 16 - SZ / 2 + Z0); paintStones(g, r, 0, 0, w, h, P.stone, '#39323f', toW); if (HDON()) paintFlat(g, r, 0, 0, w, h, P.stone, '#39323f', toW)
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
  // дом героя: отсюда начинается каждое утро
  house(-15, 10.5, 4.4, 2.8, 3.2, { seed: 7, wall: '#7a6a58', trim: '#4a5a3a', roof: ['#5a4a3a', '#6a5644', '#4a3c30'], name: 'Ваш дом', panel: 'home', icon: cv(16, 16, g => { px(g, '#1b1218', 2, 6, 12, 9); px(g, '#1b1218', 4, 3, 8, 4); px(g, '#c8a070', 3, 7, 10, 7); px(g, '#8a3a30', 4, 4, 8, 3); px(g, '#8a3a30', 3, 6, 10, 1); px(g, '#4a2e1c', 7, 10, 2, 4); px(g, '#ffd080', 4, 9, 2, 2); px(g, '#ffd080', 10, 9, 2, 2) }) })
  // палатка старика в дальнем углу
  { const tc = lam({ color: '#6a5a6e', side: THREE.DoubleSide }), tp = new THREE.Mesh(new THREE.ConeGeometry(2, 2.6, 4, 1, true), tc); tp.rotation.y = Math.PI / 4; W.add(tp, -18.6, 1.3, 47.4); const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6), lam({ color: '#2a1e2c' })); W.add(fl2, -18.6, .8, 48.82); W.circle(-18.6, 47.4, 1.5)
    for (let i = 0; i < 5; i++) { const b = boxM(.3, .25, .3, lam({ color: ['#8a6a48', '#5a4a3a', '#a08a60'][i % 3] })); W.add(b, -16.6 + (i % 3) * .35, .12, 46.2 + (i >> 1) * .3) } W.lights.push({ x: -17.6, y: 1.6, z: 48.6, color: '#ff9a55', power: 8, dist: 6 }); const fl3 = flame(.26); W.add(fl3, -17.2, .5, 48.7); W.labels.push({ x: -18.6, y: 3.1, z: 47.4, text: 'Палатка старика', kind: 'door' }) }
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
  const st2 = [[-2.3, -14.4, 0], [2.3, -14.4, 0], [5.5, 11.4, 1], [-5.5, 11.4, 1], [8.4, 40.6, 2], [-4.4, 50.2, 2], [-17, 48, 3]]
  STANDING.forEach((p, i) => W.circle(st2[i][0], st2[i][1], .35))
  W.folk = makeFolk(W, TOWNSFOLK, STANDING.map((p, i) => ({ p: i < 2 ? { ...p, cls: 'warrior' } : p, x: st2[i][0], z: st2[i][1], dir: st2[i][2] })))
  marks(W, 'town')
  // Зимняя ярмарка: с середины декабря до середины января на площади ёлка, над аллеей гирлянды
  { const d = new Date(), m = d.getMonth(), dd = d.getDate(); if ((m === 11 && dd >= 15) || (m === 0 && dd <= 14) || /[?&]winter\b/.test(location.search)) winterFair(W) }
  // карта города: «!» над теми, у кого есть новая история, зелёная точка — к кому идти по начатой
  W.givers = h => W.folk.all.filter(x => { const T = TL.at('town')[x.p.id]; return T && TL.state(h, T.id) === 'new' }).map(x => [(x.g?.position || x.pos).x, (x.g?.position || x.pos).z, '#ffd04a'])
  W.goals = h => TL.running(h).flatMap(t => { const q = TL.step(h, t), who = id => W.folk.all.find(x => x.p.id === id), at_ = f => [(f.g?.position || f.pos).x, (f.g?.position || f.pos).z]
    if (q?.ev.startsWith('ask:')) { const f = who(q.ev.slice(4)); return f ? [[...at_(f), '#7ff0c0']] : [] }
    if (!q) { const f = who(t.who); return f ? [[...at_(f), '#7ff0c0', t.name]] : [] } return [] })
  // главная аллея: новые дома, арена, двор с манекеном, дорога к деревням
  const put = (id, x, z, hx, hz) => { const m = building(id); W.add(m, x, 0, z); if (hx) W.box(x, z, hx, hz); return m }
  ;[['a1', -7.8, 20.3], ['a2', 7.8, 20.3], ['a4', -15.4, 20.3], ['a3', 15.4, 20.3], ['a6', 7.8, 30.4], ['a5', -7.8, 30.4], ['a7', -15.4, 30.4], ['a8', 15.4, 30.4], ['a9', 12.4, 47.4]].forEach(([id, x, z]) => { put(id, x, z, 3, 2.4); const hs = HOUSES[id]; if (hs) { const dx = id === 'a5' ? 1 : 0; W.triggers.push({ x: x + dx, z: z + 3.2, r: .85, to: 'in_' + hs[0] }); W.doors['in_' + hs[0]] = [x + dx, z + 4.6] } W.labels.push({ x: x + (id === 'a5' ? 1 : 0), y: 3.1, z: z + 2.6, text: id === 'a2' ? 'Мастерская' : hs ? hs[1] : 'Дом ждёт хозяев', kind: id === 'a2' || hs ? 'door' : 'npc' }); W.lights.push({ x: x + 1, y: 2, z: z + 3.6, color: '#ff9c55', power: 13, dist: 7 }); const gl = glow('#ff9a4a', 2, .4); W.add(gl, x + 1 + (id === 'a2' ? -1 : id === 'a5' ? 1 : 0), 1.85, z + 2.8) })
  W.triggers.push({ x: 6.8, z: 23.5, r: .85, to: 'in_craft' }); W.doors.in_craft = [6.8, 24.9]; W.labels.find(l => l.text === 'Мастерская').x = 6.8; put('barrel', 10.4, 23.3); W.circle(10.4, 23.3, .45)
  put('arena', -11.4, 41.2, 6.9, 4); W.triggers.push({ x: -11.4, z: 46, r: 1.15, to: 'in_arena' }); W.doors.in_arena = [-11.4, 47.6]; W.labels.push({ x: -11.4, y: 6.2, z: 45.6, text: 'Арена', kind: 'door' })
  for (const s of [-1, 1]) { W.lights.push({ x: -11.4 + s * 3.6, y: 2.4, z: 46.4, color: '#ff8a3a', power: 20, dist: 8 }); put('torch', -11.4 + s * 3.9, 46.2); const gl = glow('#ff8a3a', 2.8, .5); W.add(gl, -11.4 + s * 3.9, 1.8, 46.3); W.circle(-11.4 + s * 3.9, 46.2, .25) }
  put('fountain', 0, 35); W.circle(0, 35, 1.7)
  for (const x of [8, 10, 12, 14]) { put('fence', x + .5, 38.2); W.box(x + .5, 38.2, 1, .15) } for (const z of [39.2, 41.2, 43.2]) { const m = put('fence', 15.9, z); m.rotation.y = Math.PI / 2; W.box(15.9, z, .15, 1) }
  W.circle(14.95, 50.4, .7); W.circle(13.6, 51, .3) // будка и миски у приюта
  for (const [k, x, z] of [['dog', 9.4, 50.6], ['cat', 15.8, 49.6]]) { const q = creature(k); W.add(q.g, x, 0, z); q.yaw = q.yawT = k === 'dog' ? .6 : -.9; W.circle(x, z, .35); W.anim.push((t, dt, hh) => { if (!q.g.visible) return; if (hh && Math.hypot(hh.x - x, hh.z - z) < 3) q.face(Math.atan2(hh.x - x, hh.z - z)); q.update(dt, 0) }) }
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
  // ═══ АРЕНА КАМЕННОГО БРОДА: песок, трибуны с трёх сторон, ложа знати, жаровни, клетка, распорядитель ═══
  const W = base('in_arena', 'Арена Старого Бора'), r = rng(77), hw = 12, hd = 8.5
  Object.assign(W, { inside: true, bounds: [-9.6, 9.6, -5.6, hd + .9], sky: '#120c14', fog: [40, 90], hemi: ['#d8b898', '#2a1a14', .95], sun: null, spawn: [0, 7] })
  const M_ = c => typeof c === 'string' ? lam({ color: c }) : c, em = (c, e) => lam({ color: c, emissive: e || c })
  const bx = (w, h, d, c, x, y, z, ry = 0) => { const m = boxM(w, h, d, M_(c)); m.rotation.y = ry; W.add(m, x, y, z); return m }
  const cyl = (rt, rb, h, c, x, y, z, seg = 8) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M_(c)); W.add(m, x, y, z); return m }
  const soft = (x, y, z, s = 4, o = .06, c = '#ff9e5a') => W.add(glow(c, s, o), x, y, z)
  ground(W, hw * 2 + 1, hd * 2 + 8, 16, (g, w, h) => { const cx = w / 2, cy = (0 + hd + 4) * 16
    // каменные плиты вокруг
    px(g, '#1e1a1c', 0, 0, w, h); for (let y = 0; y < h; y += 9) { const o = (y / 9 % 3) * 6; for (let x = -o; x < w; x += 0) { const L = 12 + ((r() * 3) | 0) * 4; px(g, ['#4a4246', '#544a4c', '#463e40', '#5a5052'][(r() * 4) | 0], x + 1, y + 1, L - 1, 8); px(g, '#ffffff0c', x + 2, y + 1, L - 3, 1); px(g, '#00000030', x + 2, y + 8, L - 3, 1); x += L } }
    const el = (R, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, R * 16, R * 14.2, 0, 0, 7); g.fill() }; el(6.4, '#2a2024'); el(6.1, '#3a3034'); el(5.85, '#2a2024'); el(5.6, '#a8834f')
    g.save(); g.beginPath(); g.ellipse(cx, cy, 5.6 * 16, 5.6 * 14.2, 0, 0, 7); g.clip(); for (let i = 0; i < 2200; i++) px(g, ['#b28d58', '#9c7847', '#bd9a66', '#8f6d40', '#c8a874'][(r() * 5) | 0], r() * w, r() * h, 2 + r() * 5, 1 + r())
      for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * 70, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .8; for (let k = 0; k < 40; k++) px(g, r() < .6 ? '#6a2a1a66' : '#4a1a1055', x + (r() - .5) * 14, y + (r() - .5) * 8, 2, 1) }
      for (let i = 0; i < 60; i++) { const a = i * .7, d = 20 + (i * 13) % 60; px(g, '#7a5a3466', cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, 3, 2); px(g, '#7a5a3466', cx + Math.cos(a) * d + 4, cy + Math.sin(a) * d * .8 + 1, 3, 2) }
      for (let i = 0; i < 120; i++) px(g, '#d8c07a', r() * w, r() * h, 3, 1)
      g.strokeStyle = '#e8dcc066'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, 30, 26, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(cx - 28, cy); g.lineTo(cx - 34, cy); g.moveTo(cx + 28, cy); g.lineTo(cx + 34, cy); g.stroke(); g.restore()
    // дорожка от ворот к рингу
    for (let y = cy + 5.6 * 14.2; y < h; y += 6) { px(g, '#3a2228', cx - 20, y, 40, 6); px(g, '#6a4a2a', cx - 18, y, 1, 6); px(g, '#6a4a2a', cx + 17, y, 1, 6) } })
  const st = wallMat(4, 1, ['#6d5f66', '#7a6b70', '#5f5259', '#87777a']), st2 = wallMat(12, 4, ['#5a4e56', '#665a60', '#4f444c', '#726468']), dark = lam({ color: '#3d2a25' }), red = lam({ color: '#8f2f2c', side: THREE.DoubleSide }), gold = lam({ color: '#e0b44c' })
  // ТРИБУНЫ: север, запад, восток
  for (let k = 0; k < 4; k++) { const y = .9 + k * .8; W.add(boxM(22, y, 1.3, st), 0, y / 2, -6.4 - k * 1.3); W.add(boxM(22, .12, .7, dark), 0, y + .05, -6.2 - k * 1.3) }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const y = .9 + k * .8; W.add(boxM(1.3, y, 11, st), s * (10.4 + k * 1.3), y / 2, -.6); W.add(boxM(.7, .12, 11, dark), s * (10.2 + k * 1.3), y + .05, -.6) }
  W.add(boxM(25, 6.6, .5, st2), 0, 3.3, -11.6); for (const s of [-1, 1]) W.add(boxM(.5, 5, 19, st2), s * 14.4, 2.5, -2)
  // зубцы и знамёна по верху задней стены
  for (let x = -12; x <= 12; x += 1.5) W.add(boxM(.8, .6, .6, st2), x, 6.9, -11.6)
  for (const x of [-9, -5.5, 5.5, 9]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.2), red); W.add(b, x, 4.6, -11.3); W.add(boxM(.55, .55, .06, gold), x, 4.8, -11.26); W.add(boxM(1.5, .08, .08, gold), x, 6.2, -11.28) }
  for (const s of [-1, 1]) for (const z of [-6, -1, 4]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), lam({ color: z === -1 ? '#2f4a7a' : '#5a2a2a', side: THREE.DoubleSide })); b.rotation.y = -s * Math.PI / 2; W.add(b, s * 14.12, 3.6, z); W.add(boxM(.05, .45, .45, gold), s * 14.1, 3.8, z) }
  // ЛОЖА ЗНАТИ: помост, балдахин, трон, двое знатных
  { const lz = -10.2, ly = 4.1; W.add(boxM(5, .3, 2.2, dark), 0, ly, lz); W.add(boxM(5.2, .7, .2, red), 0, ly + .5, lz + 1.1); for (const x of [-2.4, 2.4]) W.add(boxM(.2, 2.6, .2, gold), x, ly + 1.3, lz + 1); const can = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.4), red); can.rotation.x = -Math.PI / 2.4; W.add(can, 0, ly + 2.6, lz + .2); for (let i = 0; i < 11; i++) bx(.47, .3, .04, i % 2 ? '#e0b44c' : '#8f2f2c', -2.35 + i * .47, ly + 2.2, lz + 1.15)
    bx(.9, 1.4, .5, '#e0b44c', 0, ly + .85, lz - .4); bx(.7, .2, .6, '#8f2f2c', 0, ly + .4, lz - .2)
    for (const [x, c] of [[-1.3, '#4a2a5a'], [1.3, '#2f4a7a']]) { const q = heroRig('human', 'folk', { cloak: c, nowep: 1, hair: x < 0 ? '#c8a050' : '#2a2a2a', long: x < 0 ? 1 : 0 }); W.add(q.g, x, ly + .15, lz - .1); q.yaw = q.yawT = 0; q.seat = 1; W.anim.push((t, dt) => q.update(dt, 0)) } soft(0, ly + 1.2, lz + .6, 4, .1, '#ffd090') }
  // ВОРОТА ДЛЯ БОЙЦОВ под ложей: решётка, тёмный проход, факелы
  { W.add(boxM(3.2, 3.4, .6, st2), -6.2, 1.7, -5.9); const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.4), new THREE.MeshBasicMaterial({ color: '#0a0608' })); W.add(hole, -6.2, 1.2, -5.58); for (let i = 0; i < 7; i++) W.add(boxM(.07, 2.4, .07, lam({ color: '#3a3a40' })), -7 + i * .27, 1.2, -5.52); for (let i = 0; i < 4; i++) W.add(boxM(1.8, .07, .07, lam({ color: '#3a3a40' })), -6.2, .3 + i * .65, -5.52)
    W.add(boxM(3.2, 3.4, .6, st2), 6.2, 1.7, -5.9); const h2 = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.4), new THREE.MeshBasicMaterial({ color: '#0a0608' })); W.add(h2, 6.2, 1.2, -5.58); for (let i = 0; i < 7; i++) W.add(boxM(.07, 1.1, .07, lam({ color: '#3a3a40' })), 5.4 + i * .27, 1.85, -5.52); for (let i = 0; i < 2; i++) W.add(boxM(1.8, .07, .07, lam({ color: '#3a3a40' })), 6.2, 1.5 + i * .65, -5.52) }
  // ЖАРОВНИ на каменных столбах вокруг ринга
  for (const [x, z] of [[-7.6, -3.6], [7.6, -3.6], [-7.6, 3.2], [7.6, 3.2]]) { W.add(boxM(.6, 1.4, .6, st), x, .7, z); cyl(.5, .3, .35, '#2a2628', x, 1.55, z, 10); for (let i = 0; i < 6; i++) bx(.18, .1, .16, i % 2 ? '#2a2020' : em('#ff7a2a', '#c04a10'), x + Math.cos(i) * .25, 1.74, z + Math.sin(i) * .25, i); const f = flame(.7), gl = glow('#ff8a3a', 3.6, .3); W.add(f, x, 2.15, z + .1); W.add(gl, x, 2.2, z + .3); W.circle(x, z, .45); W.lights.push({ x, y: 2.6, z: z + .6, color: '#ff9c55', power: 20, dist: 11 }); const ph = r() * 6; W.anim.push(t => { const k = 1 + Math.sin(t * 9 + ph) * .14; f.scale.set(1 / k, k, 1); gl.material.opacity = .26 + Math.sin(t * 7 + ph) * .06 }) }
  // ограждение ринга: столбы и канат, проход с юга
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = Math.cos(a) * 5.7, z = Math.sin(a) * 5; if (Math.sin(a) < .9) { W.add(boxM(.22, .8, .22, dark), x, .4, z); W.add(boxM(.28, .08, .28, gold), x, .82, z); W.circle(x, z, .25) } if (Math.sin(a) < .86) { const b = a + Math.PI / 26, m = boxM(1.38, .08, .08, lam({ color: '#8a2a2a' })); m.rotation.y = Math.atan2(-(Math.sin(a + Math.PI / 13) * 5 - z), Math.cos(a + Math.PI / 13) * 5.7 - x); W.add(m, (x + Math.cos(a + Math.PI / 13) * 5.7) / 2, .62, (z + Math.sin(a + Math.PI / 13) * 5) / 2); W.circle(Math.cos(b) * 5.7, Math.sin(b) * 5, .3) } }
  // брошенное на песке: щит, сломанное копьё, шлем
  { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .06, 12), M_('#6a2a24')); sh.rotation.z = .2; W.add(sh, -3.4, .06, 2.6); cyl(.1, .1, .07, '#a08a5a', -3.4, .1, 2.6, 8); bx(1.4, .05, .05, '#7a5a3a', 3, .04, -2.8, .6); bx(.08, .1, .2, '#8a8a92', 3.6, .05, -3.2, .6); bx(.3, .22, .3, '#7a7a82', 2.2, .11, 3.1, .4) }
  // СТОЙКИ ОРУЖИЯ и щиты вдоль юга
  for (const s of [-1, 1]) { const x = s * 8.4, z = 6.4; bx(.1, 1.4, .1, '#4a3424', x - .9, .7, z); bx(.1, 1.4, .1, '#4a3424', x + .9, .7, z); bx(1.9, .08, .1, '#4a3424', x, 1.3, z); bx(1.9, .08, .1, '#4a3424', x, .6, z); ;[['w_short', 1], ['w_axe', 0], ['w_hammer', 1], ['w_club', 0]].forEach(([k, q], i) => W.add(iconMesh(k, q, .7), x - .7 + i * .46, 1, z + .05)); W.box(x, z, 1, .2) }
  // КЛЕТКА с волком на юго-западе
  { const cx = -8.6, cz = 2.2; bx(2.2, .15, 1.6, '#3a3034', cx, .07, cz); bx(2.2, .1, 1.6, '#3a3a40', cx, 1.75, cz); for (let i = 0; i < 9; i++) { bx(.05, 1.7, .05, '#3a3a40', cx - 1.05 + i * .26, .9, cz + .78); bx(.05, 1.7, .05, '#3a3a40', cx - 1.05 + i * .26, .9, cz - .78) } for (let i = 0; i < 6; i++) { bx(.05, 1.7, .05, '#3a3a40', cx - 1.08, .9, cz - .65 + i * .26); bx(.05, 1.7, .05, '#3a3a40', cx + 1.08, .9, cz - .65 + i * .26) } const q = creature('wolf'); W.add(q.g, cx, .15, cz); q.yaw = q.yawT = Math.PI / 2; let t0 = 0; W.anim.push((t, dt) => { t0 += dt; q.g.position.x = cx + Math.sin(t0 * .6) * .6; q.yaw = q.yawT = Math.cos(t0 * .6) > 0 ? Math.PI / 2 : -Math.PI / 2; q.update(dt, Math.abs(Math.cos(t0 * .6)) * .6) }); W.box(cx, cz, 1.15, .85) }
  // ТАБЛО «Песчаная лестница» на юго-востоке
  { const tx = 8.6, tz = 2.2; bx(.2, 2.4, .2, '#4a3424', tx - 1, 1.2, tz); bx(.2, 2.4, .2, '#4a3424', tx + 1, 1.2, tz); const bd = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.7), lam({ emissive: '#2a2018', map: tex(cv(42, 34, g => { px(g, '#3a2618', 0, 0, 42, 34); px(g, '#6a4a2a', 1, 1, 40, 32); px(g, '#e0b44c', 10, 2, 22, 3); for (let i = 0; i < 7; i++) { px(g, i === 6 ? '#e0b44c' : '#d8c8a0', 4, 7 + i * 3.7 | 0, 34, 3); px(g, '#4a3020', 6, 8 + i * 3.7 | 0, 12 + (i * 5) % 12, 1) } })) })); bd.position.set(tx, 1.75, tz + .12); W.group.add(bd); W.box(tx, tz, 1.15, .2); W.labels.push({ x: tx, y: 2.9, z: tz, text: 'Песчаная лестница', kind: 'npc', far: 1 }) }
  // РАСПОРЯДИТЕЛЬ ГРОМОБОЙ на помосте с рогом
  { const px_ = 6, pz = 5.4; cyl(.9, 1, .3, '#5a3e28', px_, .15, pz, 12); cyl(.95, .95, .05, '#e0b44c', px_, .31, pz, 12); const q = heroRig('dwarf', 'folk', { cloak: '#8f2f2c', hair: '#8a3a22', beard: 1, nowep: 1 }); W.add(q.g, px_, .32, pz - .1); q.yaw = q.yawT = -.4; let tt = 3; W.anim.push((t, dt) => { if ((tt -= dt) < 0) { tt = 5 + Math.random() * 6; q.talk = 1.6; if (Math.random() < .4) q.play('cheer') } q.update(dt, 0) }); W.circle(px_, pz, 1)
    const horn = new THREE.Mesh(new THREE.ConeGeometry(.12, .5, 8), M_('#d8c8a0')); horn.rotation.z = -1.2; W.add(horn, px_ + .7, .5, pz + .4); bx(.06, 1.8, .06, '#4a3424', px_ - .9, .9, pz - .3); const fl = new THREE.Mesh(new THREE.PlaneGeometry(.7, .45), red); W.add(fl, px_ - .55, 1.6, pz - .3)
    W.triggers.push({ x: px_ - .3, z: pz + 1.1, r: 1, panel: 'pit' }); W.labels.push({ x: px_, y: 2.6, z: pz, text: 'Распорядитель боёв', kind: 'door', far: 1 }); soft(px_, 1.3, pz + .4, 2.6, .1, '#ffd090') }
  // бочки с водой, корзины с яблоками для толпы, лавки у входа
  for (const [x, z] of [[-6.4, 6.8], [-5.6, 7.2]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.42, .38, .95, 8), lam({ color: '#6b4a35' })); W.add(b, x, .48, z); W.circle(x, z, .42) }
  W.lights.push({ x: 0, y: 5, z: 1, color: '#ffe0b0', power: 26, dist: 15 })
  // ЗРИТЕЛИ на трибунах: свистят, машут, вскакивают
  const R3 = ['human', 'elf', 'dwarf', 'orc', 'ash', 'human'], CL = ['#5a4632', '#2f5a4a', '#5a2346', '#33435e', '#7a5a48', '#5c5360', '#6a2a24', '#2f4a7a'], crowd = []
  const fan = (x, y, z, yaw) => { const race = R3[(r() * 6) | 0], q = heroRig(race, 'folk', { cloak: CL[(r() * 8) | 0], nowep: 1, nocape: r() < .5 ? 1 : 0 }); W.add(q.g, x, y, z); q.yaw = q.yawT = yaw; q.seat = r() < .6; crowd.push({ q, t: r() * 9 }) }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) if (r() < .85) fan(-9 + i * 3 + r() * .8 - (i > 2 ? -.4 : 0), .98 + k * .8, -6.15 - k * 1.3, 0)
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) fan(s * (10.2 + k * 1.3), .98 + k * .8, -4.4 + i * 3 + r() * .6, -s * Math.PI / 2)
  W.anim.push((t, dt) => { for (const c of crowd) { if ((c.t -= dt) < 0) { c.t = (W.hot ? 1.5 : 7) + Math.random() * (W.hot ? 4 : 12); if (Math.random() < (W.hot ? .8 : .3)) c.q.play('cheer'); else c.q.talk = 1.4 } c.q.update(dt, 0) } }); W.cheer = () => crowd.forEach(c => Math.random() < .7 && (c.t = Math.random() * .5))
  // песок в воздухе и искры жаровен
  { const a = Array.from({ length: 40 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .05), new THREE.MeshBasicMaterial({ color: i % 3 ? '#d8b880' : '#ffb060', transparent: true, opacity: .45, fog: false })); W.group.add(m); return { m, x: (Math.random() - .5) * 16, y: .3 + Math.random() * 3, z: (Math.random() - .5) * 11, p: Math.random() * 9 } }); W.anim.push(t => { for (const q of a) q.m.position.set(q.x + Math.sin(t * .25 + q.p) * .8, q.y + Math.sin(t * .4 + q.p * 2) * .3, q.z + Math.cos(t * .2 + q.p) * .5) }) }
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1), lam({ color: '#8a6a4a' })); mat.rotation.x = -Math.PI / 2; W.add(mat, 0, .03, hd + .3)
  for (const s of [-1, 1]) { W.add(boxM(9.4, .9, .5, st), s * 5.7, .45, hd + .75); W.box(s * 5.7, hd + .75, 4.7, .25) }
  W.triggers.push({ x: 0, z: hd + .55, r: .85, to: 'town', door: 'in_arena' }); W.labels.push({ x: 0, y: .9, z: hd + .9, text: 'На улицу', kind: 'gate' }); W.ring = [0, 0]
  return W
}

// ─── Внутри зданий ───
// Свободные дома аллеи: что внутри и как называется
const HOUSES = { a1: ['bakery', 'Пекарня «Тёплый каравай»'], a3: ['sky', 'Обсерватория'], a4: ['banya', 'Баня «Берёзовый пар»'], a5: ['fate', 'Шатёр гадалки'], a6: ['dice', 'Игорный дом'], a7: ['museum', 'Дом-музей'], a8: ['clock', 'Дом часовщика'], a9: ['shelter', 'Приют «Тёплый нос»'] }
// ёлка с огнями, шарами и звездой, подарки под ней, гирлянды поперёк главной аллеи; огни бегут волной
function winterFair(W) {
  // ёлку не заметает общий снег: у неё свои шапки
  const L = o => { const m = lam(o); m.userData.noDetail = 1; return m }, X = 5.8, Z = -1.6, T = new THREE.Group(), pine = [L({ color: '#1f5a3a' }), L({ color: '#2a6e44' }), L({ color: '#174a30' })], snowM = L({ color: '#e8eef8' })
  for (let i = 0; i < 6; i++) { const r = 2.1 - i * .32, h = 1.1, y = .7 + i * .78, c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), pine[i % 3]); c.position.y = y; c.rotation.y = i * .4; c.castShadow = true; T.add(c); const sn = new THREE.Mesh(new THREE.ConeGeometry(r * .55, h * .35, 8), snowM); sn.position.y = y + h * .34; sn.rotation.y = c.rotation.y; T.add(sn) }
  const trunk = boxM(.4, .8, .4, L({ color: '#5a3a24' })); trunk.position.y = .3; T.add(trunk)
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.32), L({ color: '#ffe08a', emissive: '#ffc840' })); star.position.y = 5.65; star.scale.y = 1.3; T.add(star)
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd86a', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.y = 5.65; T.add(glow)
  const bc = ['#d8343a', '#e8b030', '#3a7ad8', '#e8e8f0', '#b040c0'], balls = []
  for (let i = 0; i < 26; i++) { const k = i / 26, y = .9 + k * 4.2, r = (2 - k * 1.75) * .92, a = i * 2.4, b = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 5), L({ color: bc[i % 5], emissive: bc[i % 5], emissiveIntensity: .15 })); b.position.set(Math.cos(a) * r, y - .25, Math.sin(a) * r); T.add(b); balls.push(b) }
  const nb = 70, lightsM = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .09, .09), new THREE.MeshBasicMaterial({ color: '#fff' }), nb), o = new THREE.Object3D(), lc = ['#ffd86a', '#ff6a5a', '#7ad0ff', '#9aff8a', '#ff9ae8'].map(c => new THREE.Color(c)), tmp = new THREE.Color()
  for (let i = 0; i < nb; i++) { const k = i / nb, y = .8 + k * 4.4, r = (2.05 - k * 1.8), a = k * 6.283 * 4.5; o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.updateMatrix(); lightsM.setMatrixAt(i, o.matrix); lightsM.setColorAt(i, lc[i % 5]) } T.add(lightsM)
  // подарки
  for (const [x, z, w, h, c, rb] of [[-1.3, .9, .6, .5, '#c83a3a', '#ffd86a'], [1.1, 1.2, .5, .4, '#3a6ac8', '#ffffff'], [.2, 1.6, .7, .35, '#3a9a5a', '#e83a3a'], [-.6, -1.4, .5, .5, '#e8b030', '#c83a3a'], [1.5, -.7, .4, .6, '#9a4ac0', '#ffd86a']]) { const g = boxM(w, h, w, L({ color: c })); g.position.set(x, h / 2, z); T.add(g); const r1 = boxM(w + .02, h + .02, .1, L({ color: rb })); r1.position.copy(g.position); T.add(r1); const r2 = boxM(.1, h + .02, w + .02, L({ color: rb })); r2.position.copy(g.position); T.add(r2); const bw = boxM(.22, .12, .22, L({ color: rb })); bw.position.set(x, h + .06, z); T.add(bw) }
  W.add(T, X, 0, Z); W.circle(X, Z, 2.1); W.labels.push({ x: X, y: 6.4, z: Z, text: 'Ёлка Зимней ярмарки', kind: 'npc', far: 1 }); W.lights.push({ x: X, y: 3, z: Z, color: '#ffc870', power: 5, dist: 9 })
  // гирлянды над аллеей: провисают между домами
  const gl = [], gm = new THREE.InstancedMesh(new THREE.BoxGeometry(.11, .14, .11), new THREE.MeshBasicMaterial({ color: '#fff' }), 300), wire = L({ color: '#2a2024' }); let n = 0
  for (const z of [13, 19.5, 27.5, 33, 39.5, 45]) { const x0 = -4.6, x1 = 4.6, seg = 26; for (let i = 0; i <= seg; i++) { const t = i / seg, x = x0 + (x1 - x0) * t, y = 3.6 - Math.sin(t * Math.PI) * .7; if (i < seg) { const w2 = boxM((x1 - x0) / seg + .02, .025, .025, wire); w2.castShadow = false; W.add(w2, x + (x1 - x0) / seg / 2, y - .02, z) } if (n < 300) { o.position.set(x, y - .12, z); o.updateMatrix(); gm.setMatrixAt(n, o.matrix); gl.push(n); gm.setColorAt(n, lc[n % 5]); n++ } } }
  gm.count = n; W.add(gm, 0, 0, 0)
  W.anim.push(t => { for (let i = 0; i < nb; i++) { const on = .35 + .65 * (.5 + .5 * Math.sin(t * 3 - i * .45)); tmp.copy(lc[i % 5]).multiplyScalar(on); lightsM.setColorAt(i, tmp) } lightsM.instanceColor.needsUpdate = true
    for (let i = 0; i < n; i++) { const on = .3 + .7 * (Math.sin(t * 2.2 - i * .6) > 0 ? 1 : .25); tmp.copy(lc[(i + Math.floor(t * 1.5)) % 5]).multiplyScalar(on); gm.setColorAt(i, tmp) } gm.instanceColor.needsUpdate = true
    star.rotation.y = t * .8; glow.scale.setScalar(1 + .15 * Math.sin(t * 2.4)); balls.forEach((b, i) => { b.material.emissiveIntensity = .1 + .25 * (.5 + .5 * Math.sin(t * 1.7 + i)) }) })
}
// знаки над жителями: «!» — у него есть история, «?» — ждёт ответа или его надо расспросить
function marks(W, loc) {
  for (const s of W.folk.all) { const T = TL.at(loc)[s.p.id]; if (!T && !TL.ASKED.has(s.p.id)) continue; const a = prop('mark'), b = prop('markq'); W.add(a, s.pos.x, 2.6, s.pos.z); W.add(b, s.pos.x, 2.6, s.pos.z); a.visible = b.visible = false
    W.anim.push((t, dt, h) => { const H = ST.hero; if (!H) return; const p = s.g?.position || s.pos, q = T && TL.state(H, T.id), nr = h && Math.hypot(h.x - p.x, h.z - p.z) < 60 && W.folk.partner !== s; a.visible = nr && q === 'new'; b.visible = nr && (q === 'full' || !!TL.clue(H, s.p.id)); a.position.set(p.x, (s.p.look.kid ? 2.6 : 3.2) + Math.sin(t * 3) * .1, p.z); b.position.copy(a.position); a.rotation.y = b.rotation.y = Math.sin(t * 1.6) * .6; const d = h ? Math.hypot(h.x - p.x, h.z - p.z) : 0, k = 1 + Math.min(1, Math.max(0, d - 12) / 30) * .8; a.scale.setScalar(k); b.scale.setScalar(k) }) } // издалека знак крупнее, чтобы не терялся
}
const WH_IN = 3
export function buildInterior(name, hero) {
  if (name === 'in_arena') return buildArena()
  const kind = name.slice(3), titles = { tavern: 'Таверна «Хромой грифон»', smith: 'Оружейная лавка', alchemy: 'Лавка зельевара', guild: 'Гильдия', craft: 'Мастерская', bakery: 'Пекарня «Тёплый каравай»', banya: 'Баня «Берёзовый пар»', fate: 'Шатёр мадам Зарины', sky: 'Обсерватория Ильмара', dice: 'Игорный дом «Счастливая кость»', museum: 'Дом-музей Евсея', clock: 'Дом часовщика Тика', shelter: 'Приют «Тёплый нос»', home: 'Ваша комната', wake: 'Ваша комната' }, pal = { tavern: ['#4e3a2c', '#33231a'], smith: ['#6d5d5c', '#4a3a3a'], alchemy: ['#63705f', '#3f4a3c'], guild: ['#6b6474', '#463b35'], craft: ['#8a7358', '#5a4030'] }[kind]
  const big = kind === 'tavern', SZ = { tavern: [8.5, 6], guild: [8, 5.6], home: [4.6, 3.8] }[kind] || [7, 5.2], W = base(name, titles[kind]), hw = SZ[0], hd = SZ[1], r = rng(kind.length * 13)
  Object.assign(W, { inside: true, bounds: [-hw, hw, -hd, hd + .9], sky: '#120d14', fog: [30, 62], hemi: { tavern: ['#d0a27a', '#2a1810', .8], smith: ['#d49a78', '#22140e', .8], alchemy: ['#b4c4a4', '#1a2016', .74], guild: ['#c8ae90', '#1e1812', .8], craft: ['#d4aa82', '#2a1a10', .82], bakery: ['#e0b088', '#2a1a10', .84], banya: ['#d8c0a8', '#2a2018', .82], fate: ['#b090c0', '#1a1020', .7], sky: ['#98a8d8', '#141828', .74], dice: ['#a8c0a0', '#141a14', .7], museum: ['#d0c0a0', '#201a14', .82], clock: ['#d0b088', '#201810', .8], shelter: ['#e0b890', '#2a1a10', .86], home: ['#d8b890', '#1e1610', .86], wake: ['#c8b098', '#142a2a', .8] }[kind], sun: null, spawn: [0, hd - 1.3] })
  const wood = lam({ map: tex(cv(16, 16, g => { px(g, '#6b4a35', 0, 0, 16, 16); for (let i = 0; i < 16; i += 4) px(g, '#4d3325', i, 0, 1, 16); px(g, '#7d5a41', 1, 2, 2, 9) })) }), dark = lam({ color: '#3d2a25' }), stone = wallMat(2, 2), top = lam({ color: '#7d5a41' })
  // полы заведений: у каждого свой, с историей
  const fat = (x, z) => [(x + hw + .5) * 16, (z + hd + 1) * 16]
  const planks = (g, w, h, base, cols, ln = 10) => { px(g, base, 0, 0, w, h); for (let y = 0; y < h; y += ln) { const o = (y / ln % 4) * 23; for (let x = -o; x < w; x += 64 + ((r() * 3) | 0) * 16) { const L = 62 + ((r() * 3) | 0) * 16, c = cols[(r() * cols.length) | 0]; px(g, c, x, y, L, ln - 1); for (let i = 0; i < 5; i++) px(g, r() < .5 ? '#00000022' : '#ffffff08', x + r() * L, y + 1 + r() * (ln - 3), 6 + r() * 18, 1); px(g, '#ffffff0a', x, y, L, 1); px(g, '#120a07', x, y + ln - 1, L + 1, 1); px(g, '#120a07', x + L, y, 1, ln); px(g, '#00000044', x + 3, y + 4, 1, 1); px(g, '#00000044', x + L - 4, y + 4, 1, 1); if (r() < .35) { const kx = x + 8 + r() * (L - 16); px(g, '#00000033', kx, y + 3, 3, 3) } } } }
  const flags = (g, w, h, base, cols, S = 8) => { px(g, base, 0, 0, w, h); for (let y = 0; y < h; y += S) { const o = (y / S % 3) * 5; for (let x = -o; x < w; x += 0) { const L = S + 2 + ((r() * 3) | 0) * 3; x += L; const c = cols[(r() * cols.length) | 0]; x -= L; px(g, c, x + 1, y + 1, L - 1, S - 1); px(g, c, x, y + 2, L + 1, S - 3); px(g, '#ffffff10', x + 2, y + 1, L - 3, 1); px(g, '#00000038', x + 2, y + S - 1, L - 3, 1); px(g, '#00000020', x + L - 1, y + 2, 1, S - 3); for (let i = 0; i < 2; i++) px(g, r() < .5 ? '#00000026' : '#ffffff0a', x + 2 + r() * (L - 4), y + 2 + r() * (S - 4), 1 + r() * 2, 1); if (r() < .12) px(g, '#4a5a3a55', x + r() * L, y + S - 1, 3, 1); x += L } } }
  const splat = (g, x, y, R, c, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; px(g, c, x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d, 2, 1) } }
  const runner = (g, x, y0, y1, hw_, c, e) => { px(g, '#00000040', x - hw_ - 1, y0, hw_ * 2 + 2, y1 - y0); px(g, c, x - hw_, y0, hw_ * 2, y1 - y0); px(g, e, x - hw_ + 2, y0, 1, y1 - y0); px(g, e, x + hw_ - 3, y0, 1, y1 - y0); for (let y = y0 + 4; y < y1; y += 10) { px(g, e, x - 2, y, 4, 1); px(g, e, x - 1, y - 1, 2, 3) } for (let i = 0; i < 120; i++) px(g, '#ffffff08', x - hw_ + r() * hw_ * 2, y0 + r() * (y1 - y0), 2, 1) }
  const FLOOR = {
    bakery: (g, w, h) => { px(g, '#3a2018', 0, 0, w, h); for (let y = 0; y < h; y += 12) for (let x = (y / 12 % 2) * 6; x < w; x += 12) { px(g, ['#7a3e26', '#8a4a2e', '#6e3822', '#82442a'][(r() * 4) | 0], x + 1, y + 1, 10, 10); px(g, '#ffffff10', x + 1, y + 1, 10, 1); px(g, '#00000030', x + 1, y + 10, 10, 1) } const [cx, cy] = fat(0, -2.6); splat(g, cx, cy, 40, '#f4ecdcaa', 500); const [tx, ty] = fat(4.4, -1.4); splat(g, tx, ty, 26, '#f4ecdcaa', 300); const [ox, oy] = fat(-5.2, -3.2); splat(g, ox, oy, 30, '#08060633', 400); for (let i = 0; i < 60; i++) px(g, '#c8883a', r() * w, r() * h, 2, 1) },
    banya: (g, w, h) => { planks(g, w, h, '#2a1a10', ['#8a6a48', '#7e6040', '#94744e', '#86664a'], 12); for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h; g.fillStyle = '#3a5a7a33'; g.beginPath(); g.ellipse(x, y, 6 + r() * 12, 3 + r() * 6, 0, 0, 7); g.fill() } const [px0, py0] = fat(3.4, 2.6); splat(g, px0, py0, 36, '#3a5a7a33', 300); for (let i = 0; i < 40; i++) px(g, '#5a7a3a99', r() * w, r() * h, 2, 1) },
    fate: (g, w, h) => { planks(g, w, h, '#0e080c', ['#2a1e24', '#30222a', '#261a20', '#342630']); for (let i = 0; i < 80; i++) px(g, ['#d8b860aa', '#e06a9a88'][i % 2], r() * w, r() * h, 1, 1) },
    sky: (g, w, h) => { flags(g, w, h, '#14161e', ['#2e3444', '#363c4e', '#2a3040', '#3a4054']); const [cx, cy] = fat(0, 0); g.strokeStyle = '#c8a05088'; g.lineWidth = 1.5; for (const R of [44, 36]) { g.beginPath(); g.ellipse(cx, cy, R, R, 0, 0, 7); g.stroke() } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.beginPath(); g.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); g.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44); g.stroke(); px(g, '#e8d090', cx + Math.cos(a + .26) * 40, cy + Math.sin(a + .26) * 40, 2, 2) } g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * 6.28, R = i % 2 ? 8 : 26; g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R) } g.stroke(); for (let i = 0; i < 90; i++) px(g, '#c8d0ff55', r() * w, r() * h, 1, 1) },
    dice: (g, w, h) => { planks(g, w, h, '#0e0a08', ['#2a221c', '#30261e', '#261e18', '#342a20']); const [rx, ry] = fat(0, -1.6); runner(g, rx, ry, h, 18, '#1e3a26', '#c8a050'); for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h; px(g, '#e0b84a88', x, y, 2, 2) } for (let i = 0; i < 10; i++) px(g, '#e8e0d0', r() * w, r() * h, 3, 4) },
    museum: (g, w, h) => { for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const k = ((x + y) / 16) % 2; px(g, k ? '#b8b0a4' : '#3e363e', x, y, 16, 16); for (let i = 0; i < 3; i++) px(g, k ? '#9a928866' : '#5a525a66', x + r() * 14, y + r() * 14, 3 + r() * 6, 1); px(g, '#ffffff14', x, y, 16, 1) } const [rx, ry] = fat(0, -2.6); runner(g, rx, ry, h, 16, '#6a1a24', '#d8b860') },
    wake: (g, w, h) => { planks(g, w, h, '#160e0a', ['#4e3624', '#563c27', '#48311f', '#5a4029']); for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h; splat(g, x, y, 6 + r() * 8, '#2f6a4466', 90) } for (let i = 0; i < 40; i++) px(g, '#3ff0d877', r() * w, r() * h, 1, 1); for (let i = 0; i < 6; i++) { let x = r() * w, y = r() * h; for (let k = 0; k < 14; k++) { px(g, '#1a0e0a', x, y, 1, 1); x += r() * 2 - .5; y += r() * 2 - 1 } } },
    clock: (g, w, h) => { for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) { const k = ((x + y) / 12) % 2; px(g, k ? '#5a4a30' : '#2e2620', x, y, 12, 12); px(g, '#ffffff0c', x, y, 12, 1); px(g, '#00000030', x, y + 11, 12, 1) } const [cx, cy] = fat(0, .4); g.strokeStyle = '#c8a050aa'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, 30, 30, 0, 0, 7); g.stroke(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; px(g, '#c8a050', cx + Math.cos(a) * 33 - 2, cy + Math.sin(a) * 33 - 2, 5, 5) } g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 18, cy - 8); g.moveTo(cx, cy); g.lineTo(cx - 4, cy - 24); g.stroke() },
    smith: (g, w, h) => { flags(g, w, h, '#221c1c', ['#3a3436', '#433c3c', '#35302f', '#4a4242', '#3d3638']); const [fx, fy] = fat(-5.2, -4); splat(g, fx, fy, 56, '#08060633', 1500); splat(g, fx, fy, 40, '#2a1a1044', 300); for (let i = 0; i < 90; i++) px(g, r() < .3 ? '#ff7a2a55' : '#6a5a5a66', fx + (r() - .5) * 80, fy + r() * 40, 1, 1)
      for (const ax of [-3.6, -5.6]) { const [cx, cy] = fat(ax, -1.5); splat(g, cx, cy, 18, '#8a8a90aa', 90); splat(g, cx, cy, 22, '#c0602a77', 50) } const [tx, ty] = fat(-6.25, 1.1); splat(g, tx, ty, 22, '#1a242a44', 220)
      const [rx, ry] = fat(0, -2.4); runner(g, rx, ry, h, 16, '#4a2420', '#8a5a30'); for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h; px(g, '#08060622', x, y, 10 + r() * 14, 4 + r() * 6) } },
    alchemy: (g, w, h) => { planks(g, w, h, '#120f0c', ['#2e2a24', '#35302a', '#2a2620', '#38322a', '#28241e']); const [cx, cy] = fat(-4.4, -1.4); splat(g, cx, cy, 30, '#3a8a5a33', 400); splat(g, cx + 20, cy + 14, 10, '#5ad08a44', 60)
      for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, c = ['#3a8a5a2a', '#6a3a8a2a', '#8a3a3a22', '#3a6a8a2a'][i % 4]; splat(g, x, y, 4 + r() * 6, c, 50) } for (let i = 0; i < 200; i++) px(g, ['#5a7a3aaa', '#7a6a3aaa', '#6a4a5a99'][i % 3], r() * w, r() * h, 2, 1)
      const [ox, oy] = fat(3.6, 2.8); g.strokeStyle = '#d8d8c8aa'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(ox, oy, 19, 19, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(ox, oy, 14, 14, 0, 0, 7); g.stroke(); g.strokeRect(ox - 10, oy - 10, 20, 20); g.beginPath(); for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; g.lineTo(ox + Math.cos(a) * 9, oy + Math.sin(a) * 9) } g.stroke(); g.beginPath(); g.ellipse(ox, oy + 1, 3.5, 3.5, 0, 0, 7); g.stroke()
      const [rx, ry] = fat(0, -2.4); g.fillStyle = '#1e3a34'; g.beginPath(); g.ellipse(rx, ry + 34, 30, 22, 0, 0, 7); g.fill(); g.strokeStyle = '#8fd0c0'; g.lineWidth = 1; g.beginPath(); g.ellipse(rx, ry + 34, 26, 18, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(rx, ry + 34, 12, 8, 0, 0, 7); g.stroke() },
    craft: (g, w, h) => { planks(g, w, h, '#1c130c', ['#4e3624', '#563c27', '#48311f', '#5a4029', '#45301e']); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; px(g, r() < .5 ? '#c8a070aa' : '#e0c090aa', x, y, 2 + r() * 3, 1) } const [cx, cy] = fat(-.6, -2.6); splat(g, cx, cy, 34, '#e0c090aa', 260)
      for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; px(g, ['#7a6450', '#e8e4dc', '#5a4a3a', '#a02a3a', '#2a5a8a'][i % 5], x, y, 3 + r() * 4, 1 + (r() < .5)) } const [tx, ty] = fat(-5.8, -.9); splat(g, tx, ty, 16, '#2a1a0a55', 200)
      const [rx, ry] = fat(.2, 1.4); g.fillStyle = '#5a2a22'; g.fillRect(rx - 36, ry - 22, 72, 44); g.fillStyle = '#8a5a30'; g.fillRect(rx - 33, ry - 19, 66, 38); g.fillStyle = '#6a3026'; g.fillRect(rx - 30, ry - 16, 60, 32); for (let i = 0; i < 6; i++) { g.fillStyle = '#c8a050'; g.fillRect(rx - 26 + i * 10, ry - 2, 4, 4) } },
    guild: (g, w, h) => { flags(g, w, h, '#1e1a20', ['#3a3640', '#423e48', '#36323c', '#48444e', '#3c3842'], 10); const [rx, ry] = fat(0, -1); runner(g, rx, ry, h, 18, '#5a1e24', '#c8a050'); const [cx, cy] = fat(-3.4, 1.2); g.fillStyle = '#2a3048'; g.beginPath(); g.ellipse(cx, cy, 34, 26, 0, 0, 7); g.fill(); g.strokeStyle = '#c8a050'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy, 31, 23, 0, 0, 7); g.stroke()
      for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h; px(g, '#08060622', x, y, 10 + r() * 14, 4 + r() * 6) } const [fx, fy] = fat(-6.9, -4.5); splat(g, fx, fy, 22, '#08060633', 300) }
  }
  ground(W, hw * 2 + 1, hd * 2 + 2, 16, (g, w, h) => { if (FLOOR[kind]) return FLOOR[kind](g, w, h); if (big) { px(g, '#1c120d', 0, 0, w, h); for (let y = 0; y < h; y += 10) { const o = (y / 10 % 4) * 23; for (let x = -o; x < w; x += 64 + ((r() * 3) | 0) * 16) { const L = 62 + ((r() * 3) | 0) * 16, c = ['#3e2a1d', '#45301f', '#382619', '#4a3322', '#352418'][(r() * 5) | 0]; px(g, c, x, y, L, 9); for (let i = 0; i < 5; i++) px(g, r() < .5 ? '#00000022' : '#ffffff08', x + r() * L, y + 1 + r() * 7, 6 + r() * 18, 1); px(g, '#ffffff0a', x, y, L, 1); px(g, '#120a07', x, y + 9, L + 1, 1); px(g, '#120a07', x + L, y, 1, 10); px(g, '#2a1b12', x + 3, y + 4, 1, 1); px(g, '#2a1b12', x + L - 4, y + 4, 1, 1); if (r() < .35) { const kx = x + 8 + r() * (L - 16); px(g, '#2a1a10', kx, y + 3, 3, 3); px(g, '#4f3624', kx + 1, y + 4, 1, 1) } } }
      const cx = w / 2, cy = h / 2 + 10; for (let i = 0; i < 900; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 70; px(g, '#ffffff05', cx + Math.cos(a) * d * 1.4, cy + Math.sin(a) * d, 3, 1) }
      for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 6; px(g, '#1a0e0a33', x, y, s * 2, s); px(g, '#1a0e0a22', x + 2, y - 1, s, s + 2) }
      for (let i = 0; i < 160; i++) { const x = r() < .5 ? r() * 70 : w - r() * 70, y = r() * h; px(g, r() < .5 ? '#a08848aa' : '#7a6838aa', x, y, 2 + r() * 4, 1) }
      for (let y = 0; y < 56; y += 7) for (let x = (y / 7 % 2) * 6; x < 76; x += 12) { px(g, ['#4a4448', '#3e393d', '#55504f'][(r() * 3) | 0], x + 2, y + 2, 11, 6); px(g, '#ffffff10', x + 2, y + 2, 11, 1) }
      const fx = w / 2 + 6, fy = h / 2 + 8; for (let yy = -26; yy < 26; yy++) { const ww = 40 * Math.sqrt(1 - (yy / 26) ** 2) + (r() * 4 - 2); px(g, yy % 3 ? '#6a4a34' : '#5a3e2c', fx - ww, fy + yy, ww * 2, 1); px(g, '#8a6a4e', fx - ww, fy + yy, 3, 1); px(g, '#8a6a4e', fx + ww - 3, fy + yy, 3, 1) } for (let i = 0; i < 300; i++) { const a = r() * 6.28, d = Math.sqrt(r()); px(g, r() < .5 ? '#7a5a42' : '#4a3426', fx + Math.cos(a) * d * 36, fy + Math.sin(a) * d * 22, 2, 1) } px(g, '#4a3326', fx - 52, fy - 8, 14, 14); px(g, '#2a1a12', fx - 48, fy - 4, 2, 2); px(g, '#2a1a12', fx - 44, fy - 4, 2, 2); return }
    const c = kind === 'smith' ? P.stone : null; if (c) paintStones(g, r, 0, 0, w, h, c, '#39323f'); else for (let y = 0; y < h; y += 8) { const o = (y / 8 % 3) * 17; for (let x = -o; x < w; x += 48) { px(g, ['#6a4a36', '#735240', '#624331', '#7a5844'][(r() * 4) | 0], x, y, 47, 7); px(g, '#3a261d', x, y + 7, 48, 1); px(g, '#3a261d', x + 47, y, 1, 8); px(g, '#ffffff0d', x, y, 47, 1); if (r() < .3) px(g, '#4a3022', x + r() * 40, y + 2 + r() * 3, 3, 1) } }
    const rug = { guild: ['#2f3f5e', '#d9c48a'], alchemy: ['#2f5a50', '#8fd0c0'] }[kind]; if (rug) { const k = big ? 1.5 : 1; px(g, rug[1], w / 2 - 34 * k, h / 2 - 6 * k, 68 * k, 62 * k); px(g, rug[0], w / 2 - 31 * k, h / 2 - 3 * k, 62 * k, 56 * k); for (let i = 0; i < 6; i++) px(g, rug[1], w / 2 - 22 * k + i * 8 * k, h / 2 + 4 * k, 3 * k, 42 * k) } })
  const WS = { tavern: { pl: '#4a3e34', bm: '#2a1a12', bh: '#3a2618' }, alchemy: { pl: '#3a4034', bm: '#1e140c', bh: '#2e2016' }, craft: { pl: '#54463a', bm: '#2e1e14', bh: '#40291a' }, smith: { stone: ['#4a4446', '#524a4a', '#433d3f', '#5a5252', '#3e3839'] }, guild: { stone: ['#4a4652', '#544e5a', '#423e4a', '#5c5664', '#3e3a44'] }, bakery: { pl: '#6a5440', bm: '#3a2618', bh: '#4a3020' }, banya: { log: ['#7a5432', '#6a4a2c', '#82593a', '#5e4228'] }, fate: { pl: '#3a2430', bm: '#1e1218', bh: '#2a1a20' }, sky: { stone: ['#3e4458', '#464c62', '#383e50', '#4e546a', '#3a4054'] }, dice: { pl: '#2e3a2e', bm: '#1a1410', bh: '#2a2018' }, museum: { stone: ['#6a5a4a', '#74624f', '#5e5042', '#7a6a58', '#665646'] }, clock: { log: ['#5a4030', '#4e3828', '#62462f', '#4a3424'] }, shelter: { log: ['#8a5e3a', '#7a5232', '#946640', '#6e4a2c'] }, home: { log: ['#6a4c34', '#5e4430', '#74563a', '#56402c'] }, wake: { pl: '#5e5040', bm: '#33221a', bh: '#44301f' } }[kind]
  const wallT = (w, win) => lam({ map: tex(cv(w * 16, WH_IN * 16, (g, a, b) => { if (WS.log) { px(g, '#1a100a', 0, 0, a, b); for (let y = 2; y < b; y += 6) { px(g, WS.log[(y / 6 | 0) % 4], 0, y, a, 5); px(g, '#ffffff12', 0, y, a, 1); px(g, '#00000040', 0, y + 4, a, 1); for (let i = 0; i < a / 8; i++) px(g, r() < .5 ? '#00000020' : '#ffffff08', r() * a, y + 1 + r() * 3, 3 + r() * 9, 1) } for (let x = 0; x < a; x += 64) { px(g, '#1a100a', x, 0, 3, b); for (let y = 2; y < b; y += 6) { px(g, '#4a3020', x - 3, y + 1, 3, 3); px(g, '#2a1a10', x - 2, y + 2, 1, 1) } } px(g, '#120a06', 0, 0, a, 3); if (win) for (const x of win) { px(g, '#120a06', x - 3, 9, 22, 18); px(g, '#1c2840', x, 11, 16, 14); px(g, '#2c3c62', x + 1, 12, 6, 5); px(g, '#c8d0e8', x + 11, 13, 2, 2); px(g, '#4a3020', x + 7, 11, 2, 14); px(g, '#4a3020', x, 17, 16, 2); px(g, '#7a5432', x - 4, 25, 24, 3) } return } if (WS.stone) { px(g, '#1a1618', 0, 0, a, b); for (let y = 4; y < b; y += 8) { const o = ((y - 4) / 8 % 2) * 8; for (let x = -o; x < a; x += 16) { px(g, WS.stone[(r() * 5) | 0], x + 1, y + 1, 14 + ((r() * 2) | 0), 7); px(g, '#ffffff0a', x + 1, y + 1, 14, 1); px(g, '#00000030', x + 1, y + 7, 14, 1); if (r() < .3) px(g, '#00000022', x + 3 + r() * 8, y + 2 + r() * 4, 2 + r() * 3, 1) } }
      for (let y = 0; y < 18; y++) px(g, `rgba(10,6,4,${(18 - y) / 30})`, 0, y, a, 1); for (let i = 0; i < a / 6; i++) px(g, '#0a080822', r() * a, r() * 20, 2 + r() * 6, 1)
      px(g, '#2a1a12', 0, 0, a, 4); px(g, '#3a2618', 0, 3, a, 1); for (let x = 0; x < a; x += 64) px(g, '#2a1a12', x, 0, 4, 7); px(g, '#00000040', 0, b - 4, a, 4)
      if (win) for (const x of win) { px(g, '#0e0a0c', x - 3, 8, 22, 19); px(g, '#1c2840', x, 12, 16, 14); px(g, '#1c2840', x + 2, 10, 12, 2); px(g, '#2c3c62', x + 1, 13, 6, 5); px(g, '#c8d0e8', x + 11, 14, 2, 2); for (const d of [5, 10]) px(g, '#2a2628', x + d, 10, 1, 16); px(g, '#2a2628', x, 18, 16, 1); px(g, '#5a5458', x - 3, 26, 22, 2) } return } if (WS.pl) { px(g, WS.pl, 0, 0, a, b); for (let i = 0; i < a * 3; i++) px(g, r() < .5 ? '#00000018' : '#ffffff08', r() * a, r() * b, 2 + r() * 6, 1 + (r() < .2)); for (let i = 0; i < a / 10; i++) { let x = r() * a, y = 8 + r() * 20; for (let k = 0; k < 6; k++) { px(g, '#2a2018', x, y, 1, 2); x += r() * 3 - 1.5; y += 2 } }
      for (let x = 0; x < a; x += 48) { px(g, WS.bm, x, 0, 5, b); px(g, WS.bh, x + 1, 0, 1, b) } px(g, WS.bm, 0, 22, a, 4); px(g, WS.bh, 0, 22, a, 1)
      for (let x = 0; x + 48 <= a; x += 96) for (let k = 0; k < 22; k++) { px(g, WS.bm, x + 5 + k * 2, 22 - k, 3, 2); px(g, WS.bm, x + 91 - k * 2, 22 - k, 3, 2) }
      px(g, WS.bm, 0, b - 16, a, 16); for (let x = 0; x < a; x += 6) { px(g, ['#33221a', '#2e1e16', '#382519'][(r() * 3) | 0], x, b - 15, 5, 14); px(g, '#ffffff08', x, b - 15, 5, 1) } px(g, '#1a100b', 0, b - 18, a, 3); px(g, '#1a100b', 0, 0, a, 4)
      if (win) for (const x of win) { px(g, '#1a100b', x - 2, 8, 20, 18); px(g, '#1c2840', x, 10, 16, 14); px(g, '#2c3c62', x + 1, 11, 6, 5); px(g, '#c8d0e8', x + 11, 12, 2, 2); px(g, WS.bm, x + 7, 10, 2, 14); px(g, WS.bm, x, 16, 16, 2); px(g, WS.bh, x - 3, 25, 22, 2) } return }
    px(g, pal[0], 0, 0, a, b); for (let i = 0; i < a * 2; i++) px(g, r() < .5 ? '#00000014' : '#ffffff0d', r() * a, r() * b, 2 + r() * 4, 1); px(g, pal[1], 0, b - 16, a, 16); for (let x = 0; x < a; x += 8) px(g, '#00000030', x, b - 16, 1, 16); px(g, '#3d2a25', 0, b - 18, a, 3); px(g, '#3d2a25', 0, 0, a, 4); for (let x = 0; x <= a - 4; x += 48) px(g, '#3d2a25', x, 0, 4, b - 16); if (win) for (const x of win) { px(g, '#241820', x - 1, 11, 18, 16); px(g, '#2c3a5c', x, 12, 16, 14); px(g, '#46598a', x + 2, 14, 5, 3); px(g, '#d8d0e8', x + 11, 14, 2, 2); px(g, '#3d2a25', x + 7, 12, 2, 14); px(g, '#3d2a25', x, 18, 16, 2) } })) })
  const back = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, WH_IN), wallT(hw * 2, { tavern: [40, 216], guild: [], smith: [168], alchemy: [62, 146], craft: [46, 168], bakery: [62, 168], banya: [62, 146], sky: [24, 184], fate: [], dice: [], museum: [], clock: [], shelter: [46, 196], home: [], wake: [] }[kind])); W.add(back, 0, WH_IN / 2, -hd)
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(hd * 2 + .9, WH_IN), wallT(Math.round(hd * 2 + 1))); m.rotation.y = -s * Math.PI / 2; W.add(m, s * hw, WH_IN / 2, .45); W.add(boxM(.5, .3, hd * 2 + 1.4, dark), s * (hw + .25), WH_IN, .45); W.add(boxM(hw - 1.1, .55, .4, stone), s * (1.1 + (hw - 1.1) / 2), .27, hd + .75); W.box(s * (1.1 + (hw - 1.1) / 2), hd + .75, (hw - 1.1) / 2, .2) }
  W.add(boxM(hw * 2 + 1, .3, .5, dark), 0, WH_IN, -hd - .25)
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), lam({ color: '#8a6a4a' })); mat.rotation.x = -Math.PI / 2; W.add(mat, 0, .03, hd + .3)
  W.triggers.push({ x: 0, z: hd + .55, r: .85, to: kind === 'wake' ? 'garden' : 'town', door: name, ...(kind === 'wake' && { at: [-55, 80.2] }) }); W.labels.push({ x: 0, y: .9, z: hd + .9, text: kind === 'wake' ? 'В Сад' : 'На улицу', kind: 'gate' })
  const lamp = (x, y, z, p = 22) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.26, .34, .26), new THREE.MeshBasicMaterial({ color: '#ffcf85' })); W.add(l, x, y, z); W.add(glow('#ff9a4a', 2.6, .45), x, y, z); W.lights.push({ x, y, z: z + .4, color: '#ffb070', power: p, dist: 11 }) }
  const counter = (x, z, w, label, panel) => { W.add(boxM(w, .95, .8, wood), x, .47, z); W.add(boxM(w + .2, .12, 1, top), x, 1, z); W.box(x, z, w / 2, .45); W.triggers.push({ x, z: z + 1.05, r: .95, panel }); W.labels.push({ x, y: 1.5, z: z + .5, text: label, kind: 'door', far: 1 }) }
  const shelf = (x, z, w, items) => { for (const y of [1.15, 1.95]) W.add(boxM(w, .09, .4, dark), x, y, z); items.forEach((it, i) => { const n = Math.ceil(items.length / 2), s = iconSprite(it[0], it[1], .5); W.add(s, x - w / 2 + (i % n + .5) * (w / n), (i < n ? 1.2 : 2) + .34, z + .24) }) }
  const barrel = (x, z) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.42, .38, .95, 8), wood); W.add(b, x, .48, z); W.circle(x, z, .42) }, crate = (x, z, s = .8) => { const b = boxM(s, s, s, wood); b.rotation.y = x; W.add(b, x, s / 2, z); W.circle(x, z, s * .55) }
  const table = (x, z, mugs = 2) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .12, 8), top); W.add(t, x, .8, z); W.add(boxM(.2, .8, .2, dark), x, .4, z); W.circle(x, z, .7); for (let i = 0; i < mugs; i++) { const mx = x - .3 + i * .4, mz = z + (i % 2) * .25 - .1; W.add(boxM(.17, .24, .17, lam({ color: i % 2 ? '#c79a48' : '#8a5a34' })), mx, .98, mz); W.add(boxM(.19, .07, .19, lam({ color: '#f3ead6', emissive: '#3a3020' })), mx, 1.12, mz) } const c = flame(.16); W.add(c, x + .05, 1.05, z - .25); for (const [a, b] of [[-1.15, .35], [1.15, .35]]) W.add(boxM(.42, .45, .42, dark), x + a, .22, z + b) }
  const fireplace = (x, z, w = 1.8) => { W.add(boxM(w, 2.2, .7, stone), x, 1.1, z); const hole = new THREE.Mesh(new THREE.PlaneGeometry(w * .62, 1.1), new THREE.MeshBasicMaterial({ color: '#1a0c0a' })); W.add(hole, x, .62, z + .36); const f = flame(.75), gl = glow('#ff8a3a', 4.4, .5); W.add(f, x, .62, z + .42); W.add(gl, x, .8, z + .6); W.add(boxM(w + .3, .16, .9, top), x, 2.25, z); W.box(x, z, w / 2, .5); W.lights.push({ x, y: 1.2, z: z + 1, color: '#ff8a3a', power: 34, dist: 11 }); W.anim.push(t => { const k = 1 + Math.sin(t * 11) * .12; f.scale.set(1 / k, k, 1); gl.material.opacity = .45 + Math.sin(t * 9) * .08 }) }
  const spots = { tavern: [[2.2, -5.25, 0, 1], [-3.05, -.85, 3], [-7, -2.6, 0], [-5.35, -.85, 2], [4.15, .95, 3], [-1.6, -3.7, 0], [-3.35, 2.15, 2], [-1.05, 2.15, 3], [1.85, .95, 2], [5.4, -3.3, 1], [4.85, 3.35, 2], [6.5, -.6, 1]], smith: [[0, -4.2, 0, 1], [-3.6, -2.45, 0], [-5.6, -2.45, 0], [5.7, .2, 2]], alchemy: [[0, -4.2, 0, 1], [1.9, -1.7, 1], [-4.4, -2.45, 0], [4.3, -2.25, 0]], guild: [[3, -4.5, 0, 1], [-3.4, .05, 0], [3.25, 2.15, 2], [-5.9, -2.6, 2], [5.4, -.6, 2]], craft: [[-.6, -4.2, 0, 1], [-4.6, 1.5, 0], [-4.8, -.9, 3]], bakery: [[0, -4.2, 0, 1], [4.4, -2.25, 0], [2.05, 2.55, 2]], banya: [[0, -4.2, 0, 1], [5.9, -2.6, 3], [-4.4, 2.5, 1]], fate: [[0, -3.9, 0, 1], [2.4, -1.9, 3]], sky: [[1.3, -3.6, 3, 1], [4.2, .3, 1]], dice: [[0, -3.95, 0, 1], [-3.05, -.85, 3], [3.05, -.85, 2], [-2.45, 2.95, 3]], museum: [[0, -4.2, 0, 1], [-1.6, 2.5, 1]], clock: [[4.4, -2.75, 1, 1]], shelter: [[0, -4.2, 0, 1], [3.2, 2.4, 3]], wake: [] }[kind]
  // ─── общие уютные мелочи для всех заведений ───
  const soft = (x, y, z, s = 4, o = .06, c = '#ff9e5a') => W.add(glow(c, s, o), x, y, z)
  const sconce = (x, z, c = '#ff9a55', p = 7) => { W.add(boxM(.12, .5, .12, dark), x, 2.05, z); W.add(boxM(.1, .16, .1, lam({ color: '#e8dcc0' })), x, 2.38, z); W.add(flame(.16), x, 2.52, z); soft(x, 2.5, z, 2.2, .14); W.lights.push({ x: x - Math.sign(x) * (Math.abs(x) > hw - 1 ? .5 : 0), y: 2.4, z: z + (z < -hd + 1 ? .5 : 0), color: c, power: p, dist: 9 }) }
  const cand = (x, y, z) => { W.add(boxM(.08, .16, .08, lam({ color: '#e8dcc0' })), x, y + .08, z); W.add(flame(.11), x, y + .24, z); soft(x, y + .24, z, 1.2, .12) }
  const M_ = c => typeof c === 'string' ? lam({ color: c }) : c, em = (c, e) => lam({ color: c, emissive: e || c })
  const bx = (w, h, d, c, x, y, z, ry = 0) => { const m = boxM(w, h, d, M_(c)); m.rotation.y = ry; W.add(m, x, y, z); return m }
  const cyl = (rt, rb, h, c, x, y, z, seg = 8) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M_(c)); W.add(m, x, y, z); return m }
  const plate = (x, z, c, y = .88) => { cyl(.18, .18, .03, '#c8c0b0', x, y, z, 10); bx(.16, .08, .12, c, x, y + .05, z) }
  const herbs = (x0, z0, x1, z1, n, y = 2.75) => { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; bx(.03, .5, .03, '#3a2a1a', x, y, z); bx(.2, .36, .2, ['#5a6a3a', '#6a5a3a', '#4f5f34', '#6a4a5a', '#7a6a3a'][i % 5], x, y - .4, z, i) } }
  const stool = (x, z) => { bx(.42, .45, .42, dark, x, .22, z) }
  const dust = (n, cols, [x0, x1, y0, y1, z0, z1], rise = 0) => { const a = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .04), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: .5, fog: false })); W.group.add(m); return { m, x: x0 + Math.random() * (x1 - x0), y: y0 + Math.random() * (y1 - y0), z: z0 + Math.random() * (z1 - z0), p: Math.random() * 9 } })
    W.anim.push(t => { for (const q of a) { if (rise) { const k = (t * rise * .3 + q.p) % 1; q.m.position.set(q.x + Math.sin(t + q.p * 3) * .15, y0 + k * (y1 - y0), q.z + Math.cos(t * .7 + q.p) * .12); q.m.material.opacity = .85 * (1 - k) } else q.m.position.set(q.x + Math.sin(t * .2 + q.p) * .5, q.y + Math.sin(t * .3 + q.p * 2) * .25, q.z + Math.cos(t * .17 + q.p) * .4) } }) }
  const sideShield = (s, z, c, y = 1.9) => { const sh = new THREE.Mesh(new THREE.CircleGeometry(.48, 10), lam({ color: c, side: THREE.DoubleSide })); sh.rotation.y = -s * Math.PI / 2; W.add(sh, s * (hw - .05), y, z); const b = new THREE.Mesh(new THREE.CircleGeometry(.13, 8), lam({ color: '#a08a5a', side: THREE.DoubleSide })); b.rotation.y = -s * Math.PI / 2; W.add(b, s * (hw - .07), y, z) }
  const banner = (x, y, z, c, e, w = .9, h = 1.9, ry = 0) => { const g_ = new THREE.Group(); const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: tex(cv(18, 38, g => { px(g, c, 0, 0, 18, 34); for (let i = 0; i < 9; i++) px(g, c, i * 2, 34, 1, 4 - (i % 2) * 3); px(g, '#00000030', 0, 0, 1, 34); px(g, '#00000030', 17, 0, 1, 34); px(g, '#d8b860', 0, 2, 18, 1); px(g, '#d8b860', 0, 31, 18, 1); for (let y = 0; y < 12; y++) { const ww = y < 7 ? 10 : 10 - (y - 6) * 2; px(g, e, 9 - ww / 2, 9 + y, ww, 1) } px(g, c, 7, 11, 4, 5); px(g, e, 8, 12, 2, 3) })), transparent: true, alphaTest: .5, side: THREE.DoubleSide })); g_.add(b); const rod = boxM(w + .2, .06, .06, lam({ color: '#6a4a2a' })); rod.position.y = h / 2; g_.add(rod); g_.rotation.y = ry; W.add(g_, x, y, z); return g_ }
  const lantern = (x, z) => { bx(.22, .3, .22, '#2a2628', x, .15, z); bx(.16, .2, .16, '#ffd090', x, .16, z); soft(x, .3, z, 1.4, .14); W.lights.push({ x, y: .8, z: z - .3, color: '#ff9a55', power: 6, dist: 7 }) }
  const cat = (x, y, z, c = '#3a3a40', ry = 0) => { const g_ = new THREE.Group(), a = (w, h, d, cc, px_, py, pz) => { const m = boxM(w, h, d, M_(cc)); m.position.set(px_, py, pz); g_.add(m) }; a(.36, .18, .2, c, 0, .09, 0); a(.16, .15, .16, c, -.2, .2, 0); a(.05, .07, .04, c, -.23, .3, -.05); a(.05, .07, .04, c, -.23, .3, .05); a(.24, .05, .05, c, .26, .05, .06); a(.02, .02, .02, em('#e0c040', '#806010'), -.285, .22, -.04); a(.02, .02, .02, em('#e0c040', '#806010'), -.285, .22, .04); g_.rotation.y = ry; W.add(g_, x, y, z); return g_ }
  const flicker = () => { const fl = []; W.group.traverse(o => { if (o.material?.map === flameTex() && o.scale.x < 3) fl.push([o, Math.random() * 6]) }); W.anim.push(t => { for (const [o, p] of fl) { const k = 1 + Math.sin(t * 13 + p) * .1 + Math.sin(t * 7.3 + p * 2) * .06; o.scale.y = k; o.scale.x = 1 / k } }) }

  if (kind === 'tavern') {
    // мягкий тёплый свет: бра по стенам, люстра со свечами, большие слабые ореолы
    for (const [s, z] of [[-1, -3.2], [-1, 1.2], [1, -3.2], [1, .2]]) sconce(s * 8.2, z)
    for (const [x, z] of [[-3, .3], [3.4, .3]]) W.lights.push({ x, y: 2.6, z, color: '#ff9a55', power: 6, dist: 10 })
    // уют: травы под потолком, рога над очагом, щиты, сено, свечи
    for (let i = 0; i < 9; i++) { const x = -7 + i * 1.75; W.add(boxM(.03, .5, .03, dark), x, 2.75, -5.9); W.add(boxM(.22, .38, .12, lam({ color: ['#5a6a3a', '#6a5a3a', '#4f5f34'][i % 3] })), x, 2.35, -5.9) }
    for (const s of [-1, 1]) { W.add(boxM(.08, .5, .08, lam({ color: '#cfc2a2' })), -6 + s * .35, 3.05, -5.85); W.add(boxM(.5, .08, .08, lam({ color: '#cfc2a2' })), -6 + s * .7, 3.25, -5.85) } W.add(boxM(.5, .3, .1, dark), -6, 2.8, -5.88)
    for (const [s, z, c] of [[-1, -1, '#6a2a24'], [-1, 3, '#4a5a2a']]) { const sh = new THREE.Mesh(new THREE.CircleGeometry(.5, 10), lam({ color: c, side: THREE.DoubleSide })); sh.rotation.y = -s * Math.PI / 2; W.add(sh, s * 8.45, 1.9, z); const b = new THREE.Mesh(new THREE.CircleGeometry(.14, 8), lam({ color: '#a08a5a', side: THREE.DoubleSide })); b.rotation.y = -s * Math.PI / 2; W.add(b, s * 8.42, 1.9, z) }
    for (const [x, z] of [[-7.6, -.2], [-7.6, .8], [-7.2, 1.3]]) { W.add(boxM(.9, .5, .6, lam({ color: '#7a6234' })), x, .25, z); for (const dy of [.12, .3]) W.add(boxM(.92, .04, .62, lam({ color: '#5a4422' })), x, dy, z); W.circle(x, z, .5) }
    cand(7.5, 1.78, -4.95); cand(7.3, 1.78, -4.8); cand(-3.6, .52, -5.4)
    // пустая рамка над стойкой: тридцать лет здесь висел портрет, а теперь только светлое пятно на стене
    { const fr = lam({ color: '#6a4626' }), X = 2.62, y = 2.42, z = -5.86; W.add(boxM(1.1, .72, .02, lam({ color: '#9a8a70' })), X, y, z - .01); for (const [w, h, dx, dy] of [[1.24, .1, 0, .41], [1.24, .1, 0, -.41], [.1, .92, -.57, 0], [.1, .92, .57, 0]]) W.add(boxM(w, h, .08, fr), X + dx, y + dy, z); W.add(boxM(.05, .05, .1, dark), X, y + .55, z); W.labels.push({ x: X, y: y + .62, z: z + .3, text: 'Пустая рамка', kind: 'npc' }) }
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
    // ═══ ОРУЖЕЙНАЯ ЛАВКА: каменные стены в копоти, горн, две наковальни, стойки с оружием ═══
    counter(0, -3.3, 3.6, 'Прилавок', 'smith'); shelf(0, -4.95, 3.4, [['w_rust', 1], ['w_torch', 0], ['w_club', 2], ['w_sickle', 1], ['w_bow', 0], ['w_skull', 2], ['w_pan', 0], ['w_geode', 0], ['w_saw', 0], ['w_lantern', 0]])
    for (let i = 0; i < 7; i++) bx(.06, .7, .03, '#2e1e14', -1.5 + i * .5, .45, -2.89); bx(3.4, .05, .05, '#6a6a72', 0, .22, -2.84)
    // на прилавке: фартук, точильный брусок, миска гвоздей, молот, весы, свеча
    bx(.55, .04, .4, '#6a4a2a', -1.1, 1.08, -3.3, .2); bx(.3, .06, .08, '#8a8a90', -1.05, 1.13, -3.35, .5)
    { cyl(.15, .12, .07, '#6a4a30', .5, 1.1, -3.2, 10); for (let i = 0; i < 8; i++) bx(.02, .02, .12, '#a0a0a8', .42 + (i % 4) * .05, 1.15, -3.24 + (i > 3) * .07, i) }
    W.add(iconSprite('w_hammer', 0, .55), 1.3, 1.4, -3.4); cand(-1.6, 1.08, -3.05); cand(1.65, 1.08, -3.1)
    bx(.5, .03, .03, '#b08a40', -.3, 1.3, -3.45); cyl(.1, .1, .02, '#b08a40', -.55, 1.18, -3.45); cyl(.1, .1, .02, '#b08a40', -.05, 1.18, -3.45); bx(.03, .25, .03, '#b08a40', -.3, 1.16, -3.45)
    // ГОРН: каменная чаша с живыми углями, колпак и труба, мехи, уголь
    { const fx = -5.2, fz = -4.45; W.add(boxM(2.4, .9, 1.4, stone), fx, .45, fz); const coal = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .95), em('#ff6a1a', '#d84a0a')); coal.rotation.x = -Math.PI / 2; W.add(coal, fx, .91, fz + .05)
      for (let i = 0; i < 16; i++) bx(.15, .07, .13, i % 3 ? '#2a2020' : em('#d0602a', '#7a2a08'), fx - .75 + (i % 8) * .21, .94, fz - .25 + ((i / 8) | 0) * .45, i)
      W.add(flame(.55), fx - .3, 1.2, fz + .1); W.add(flame(.42), fx + .35, 1.12, fz - .1); W.add(flame(.3), fx + .05, 1.05, fz + .3); const gl = glow('#ff7a2a', 3.4, .3); W.add(gl, fx, 1.3, fz + .5)
      W.add(boxM(2.7, .22, 1.7, dark), fx, 2.15, fz); W.add(boxM(2.1, .5, 1.3, stone), fx, 2.5, fz - .1); W.add(boxM(1.1, .5, .9, stone), fx, 2.95, fz - .3)
      for (let i = 0; i < 5; i++) bx(.05, .05, .05, '#2a2628', fx - 1.2 + i * .6, 2.03, fz + .86)
      W.box(fx, fz, 1.2, .72); W.lights.push({ x: fx + .5, y: 1.5, z: fz + 1.5, color: '#ff7a33', power: 22, dist: 10 })
      W.anim.push(t => { gl.material.opacity = .26 + Math.sin(t * 7) * .05 + Math.sin(t * 19) * .02; coal.material.emissive.setRGB(.82 + Math.sin(t * 3) * .1, .27 + Math.sin(t * 2.3) * .05, .03) })
      // мехи качаются
      const bel = bx(.55, .25, .85, '#6a4a32', fx + 1.65, .85, fz); bx(.6, .06, .9, '#4a3020', fx + 1.65, .7, fz); bx(.06, .06, .6, '#3a2618', fx + 1.65, 1.05, fz + .6); W.box(fx + 1.65, fz, .35, .5)
      for (const s of [-1, 1]) bx(.08, .6, .08, '#3a2618', fx + 1.65 + s * .25, .35, fz)
      W.anim.push(t => { const k = .55 + Math.abs(Math.sin(t * 1.4)) * .45; bel.scale.y = k; bel.position.y = .74 + .125 * k }) }
    // уголь в ящике
    { bx(.75, .4, .95, '#3a2a20', -6.5, .2, -.4); for (let i = 0; i < 18; i++) bx(.12, .1, .12, i % 2 ? '#1a1616' : '#262222', -6.75 + (i % 3) * .2, .44 + (i > 11) * .06, -.75 + ((i / 3) | 0) * .14, i); W.box(-6.5, -.4, .4, .5); bx(.04, .7, .04, '#4a3a2a', -6, .4, -.1).rotation.z = .4 }
    // НАКОВАЛЬНИ на пнях, на первой лежит раскалённый клинок
    const anvil = (x, z) => { cyl(.32, .36, .55, '#4a3424', x, .28, z); bx(.42, .26, .3, '#3e3e46', x, .68, z); bx(.78, .12, .34, '#5a5a64', x, .87, z); bx(.26, .08, .16, '#5a5a64', x + .5, .87, z); bx(.78, .02, .34, '#7a7a84', x, .94, z); W.circle(x, z, .5) }
    anvil(-3.6, -1.5); anvil(-5.6, -1.5)
    { bx(.62, .03, .09, em('#ff7a2a', '#e05010'), -3.65, .965, -1.5); soft(-3.65, 1, -1.5, 1.3, .25, '#ff7a2a'); bx(.04, .03, .5, '#2a2628', -3.25, .97, -1.45, .3) }
    { bx(.4, .05, .1, '#9a9aa2', -5.6, .97, -1.45, .2); bx(.06, .5, .06, '#4a3424', -5.05, .25, -1.95).rotation.x = .3 }
    // цепи с потолка над наковальнями
    for (const [x, z] of [[-3.1, -2.2], [-4.6, -2.3]]) for (let i = 0; i < 7; i++) bx(i % 2 ? .04 : .07, .12, i % 2 ? .07 : .04, '#3a3a40', x, 2.95 - i * .1, z)
    // стена инструментов слева: клещи, молоты, подковы
    { bx(.06, 1, 2.2, '#4a3424', -6.95, 1.75, -.6); for (let i = 0; i < 6; i++) { const z = -1.5 + i * .36; bx(.04, .55, .04, '#3a3a40', -6.88, 1.7, z); bx(.07, .11, i % 2 ? .2 : .1, '#4a4a54', -6.86, 1.4, z) } bx(.05, .05, 2, '#2a1a12', -6.9, 2.15, -.6)
      for (const z of [.9, 1.35, 1.8]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.12, .03, 4, 10, Math.PI), M_('#5a5a64')); h.rotation.y = Math.PI / 2; W.add(h, -6.92, 2.1, z) } }
    // корыто для закалки с паром
    { bx(.75, .55, 1.4, '#4a3424', -6.25, .28, 1.1); for (const d of [-.5, .5]) bx(.8, .06, .06, '#3a3a40', -6.25, .4, 1.1 + d); const w_ = new THREE.Mesh(new THREE.PlaneGeometry(.62, 1.26), lam({ color: '#2a4a5a', emissive: '#0a1a22' })); w_.rotation.x = -Math.PI / 2; W.add(w_, -6.25, .56, 1.1); W.box(-6.25, 1.1, .4, .72) }
    dust(10, ['#c8d0d8', '#e0e4e8'], [-6.5, -6, .6, 1.8, .6, 1.6], .5)
    // точило с крутящимся кругом
    { const gx = -5.9, gz = 3.2; for (const s of [-1, 1]) bx(.08, .8, .08, '#4a3424', gx + s * .22, .4, gz); const wh = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .14, 12), M_('#7a7068')); wh.rotation.z = Math.PI / 2; W.add(wh, gx, .75, gz); bx(.6, .05, .05, '#3a3a40', gx, .75, gz); bx(.5, .2, .6, '#4a3424', gx, .1, gz); W.circle(gx, gz, .5); W.anim.push(t => wh.rotation.x = t * 1.6) }
    // ДОСПЕХИ на стойках и слиток железа
    for (const [x, k, q] of [[3.3, 'armor', 1], [4.4, 'armor', 2], [5.5, 'robe', 3]]) { W.add(boxM(.12, 1.2, .12, dark), x, .6, -4.5); bx(.5, .06, .5, '#3a2618', x, .03, -4.5); W.add(iconSprite(k, q, .95), x, 1.45, -4.4); W.circle(x, -4.5, .35) }
    { for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) bx(k % 2 ? .12 : .34, .08, k % 2 ? .34 : .12, k === 2 ? '#b08a4a' : '#8a8a92', 2.3 + (k % 2 ? (i - 1) * .13 : 0), .04 + k * .08, -4.4 + (k % 2 ? 0 : (i - 1) * .13)); W.circle(2.3, -4.4, .3) }
    // СТОЙКА ОРУЖИЯ на правой стене
    { bx(.1, .08, 4.2, '#4a3424', 6.88, 1.15, -.2); bx(.1, .08, 4.2, '#4a3424', 6.88, 2.25, -.2); for (const z of [-2.2, -.2, 1.8]) bx(.1, 1.3, .1, '#3a2618', 6.9, 1.7, z)
      ;[['w_short', 0], ['w_axe', 1], ['w_hammer', 0], ['w_rust', 1], ['w_club', 2], ['w_sickle', 1]].forEach(([k, q], i) => W.add(iconSprite(k, q, .72), 6.75, 1.7, -2 + i * .72)); W.box(6.8, -.2, .25, 2.1) }
    // бочка с мечами, щиты у двери
    { barrel(5.8, 3.1); [['w_short', 0], ['w_rust', 0], ['w_axe', 0]].forEach(([k, q], i) => W.add(iconSprite(k, q, .6), 5.65 + i * .15, 1.2, 3.1 + (i - 1) * .12)) }
    sideShield(-1, 4.2, '#6a2a24'); sideShield(1, 4.4, '#2f3f5e'); sideShield(-1, 3.1, '#4a5a2a', 2.1)
    // верстак с шлемом и напильником
    { bx(1.6, .1, .8, '#5a3e28', 3.4, .8, 3.2); for (const [dx, dz] of [[-.7, -.3], [.7, -.3], [-.7, .3], [.7, .3]]) bx(.1, .8, .1, '#3a2618', 3.4 + dx, .4, 3.2 + dz); W.add(iconSprite('shield', 1, .55), 3.1, 1.15, 3.2); bx(.3, .02, .04, '#8a8a92', 3.8, .87, 3.1, .5); bx(.25, .02, .2, '#c8b088', 3.7, .86, 3.35, -.3); cand(4, .86, 3.4); W.box(3.4, 3.2, .85, .45) }
    // кот греется у горна
    cat(-3.9, 0, -3.6, '#6a4a32', .6)
    // свет: бра и фонари, всё мягко
    sconce(4.4, -5.05); sconce(-2.7, -5.05); sconce(6.85, 3.6); sconce(-6.85, 2.3)
    lantern(-1.6, 4.8); lantern(4.8, 4.9); W.lights.push({ x: 0, y: 2.6, z: 0, color: '#ff9a55', power: 5, dist: 10 })
    dust(22, ['#ff8a3a', '#ffb060', '#ff5a1a'], [-6, -4.4, 1, 2.9, -4.8, -4.1], 1.1); dust(24, ['#c8a080', '#e0b890'], [-6, 6, .5, 2.6, -4, 4])
    flicker()
  }

  if (kind === 'alchemy') {
    // ═══ ЛАВКА ЗЕЛЬЕВАРА: зелёный полумрак, котёл, склянки, травы, меловой круг ═══
    counter(0, -3.3, 3.6, 'Прилавок', 'alchemy'); const b = Array.from({ length: 12 }, (_, i) => [i % 3 === 1 ? 'mpot' : 'hpot', 0]); shelf(0, -4.95, 4, b); shelf(-4.6, -4.95, 2.6, b.slice(0, 8)); shelf(4.6, -4.95, 2.6, b.slice(0, 8))
    for (let i = 0; i < 7; i++) bx(.06, .7, .03, '#22170f', -1.5 + i * .5, .45, -2.89)
    // светящиеся склянки на верхних полках
    { const C = [['#5fd08a', '#1f6a3a'], ['#9a7ae0', '#3a2a70'], ['#e06a5a', '#6a1a10'], ['#6ac0e0', '#1a4a6a'], ['#e0c05a', '#6a5010']]; for (const [sx, sw] of [[0, 4], [-4.6, 2.6], [4.6, 2.6]]) { bx(sw, .09, .4, dark, sx, 2.72, -4.95); const n = Math.round(sw / .36); for (let i = 0; i < n; i++) { const c = C[Math.abs((i * 7 + sx * 3) | 0) % 5], x = sx - sw / 2 + (i + .5) * sw / n, h = .2 + (i % 3) * .07; cyl(.07, .09, h, em(c[0], c[1]), x, 2.77 + h / 2, -4.9, 6); bx(.04, .07, .04, '#8a6a3a', x, 2.8 + h, -4.9) } soft(sx, 2.95, -4.7, sw * .9, .05, '#9ae0b0') } }
    // на прилавке: ступка, весы, раскрытая книга рецептов, штатив с пробирками, свечи
    { cyl(.14, .1, .16, '#7a7068', -1.2, 1.14, -3.25, 10); bx(.04, .22, .04, '#a8a098', -1.15, 1.26, -3.25, 0).rotation.z = .4
      bx(.5, .03, .03, '#b08a40', -.4, 1.3, -3.45); cyl(.1, .1, .02, '#b08a40', -.65, 1.18, -3.45); cyl(.1, .1, .02, '#b08a40', -.15, 1.18, -3.45); bx(.03, .25, .03, '#b08a40', -.4, 1.16, -3.45)
      bx(.5, .04, .34, '#4a2a3a', .55, 1.08, -3.2, -.2); bx(.46, .03, .3, '#e8dcc0', .55, 1.11, -3.2, -.2); bx(.01, .02, .3, '#3a2a1a', .55, 1.12, -3.2, -.2)
      bx(.4, .05, .12, '#5a3e28', 1.3, 1.1, -3.45); for (let i = 0; i < 4; i++) cyl(.03, .03, .2, em(['#5fd08a', '#9a7ae0', '#e06a5a', '#6ac0e0'][i], ['#1f6a3a', '#3a2a70', '#6a1a10', '#1a4a6a'][i]), 1.16 + i * .09, 1.22, -3.45, 6)
      cand(-1.65, 1.08, -3.05); cand(1.7, 1.08, -3.1) }
    // КОТЁЛ на огне в кольце камней
    { const cx = -4.4, cz = -1.4; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; bx(.28, .2, .22, ['#4a4448', '#55504f', '#3e393d'][i % 3], cx + Math.cos(a) * .82, .1, cz + Math.sin(a) * .82, a) }
      for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + .5; bx(.06, 1.3, .06, '#2a2628', cx + Math.cos(a) * .7, .62, cz + Math.sin(a) * .7, 0).rotation.z = Math.cos(a) * -.18 }
      W.add(flame(.42), cx - .15, .2, cz + .55); W.add(flame(.34), cx + .25, .17, cz + .5)
      cyl(.75, .52, .75, '#2b2730', cx, .65, cz, 12); cyl(.8, .8, .08, '#3a3640', cx, 1.02, cz, 12)
      const brew = new THREE.Mesh(new THREE.CircleGeometry(.68, 12), em('#5fd08a', '#2fa05a')); brew.rotation.x = -Math.PI / 2; W.add(brew, cx, .99, cz); W.circle(cx, cz, .9)
      const gl = glow('#62d38a', 3.4, .32); W.add(gl, cx, 1.3, cz + .3); W.lights.push({ x: cx, y: 1.6, z: cz + .9, color: '#62d38a', power: 14, dist: 8 })
      const bub = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial({ color: '#b7f5c8', transparent: true, opacity: .8 })); W.group.add(m); return m })
      W.anim.push(t => { bub.forEach((m, i) => { const q = (t * .55 + i / 9) % 1; m.position.set(cx + Math.sin(i * 2.4) * .4, 1.02 + q * 1.2, cz + Math.cos(i * 2.4) * .35); m.scale.setScalar(1 - q * .8); m.material.opacity = .8 * (1 - q) }); gl.material.opacity = .28 + Math.sin(t * 2.2) * .06; brew.material.emissive.setRGB(.18, .55 + Math.sin(t * 1.7) * .08, .3) })
      dust(14, ['#8fe0a8', '#c8ffd8'], [cx - .5, cx + .5, 1.1, 2.9, cz - .4, cz + .4], .7) }
    // ТРАВЫ под потолком вдоль стен, связки грибов и чеснока
    herbs(-6.75, -3.6, -6.75, 3.4, 9); herbs(6.75, -3.6, 6.75, -.4, 5)
    for (const z of [.6, 1.1]) for (let j = 0; j < 4; j++) { bx(.02, .3, .02, '#3a2a1a', 6.75, 2.95, z); bx(.1, .12, .1, j % 2 ? '#8a6a4a' : '#e8e0c8', 6.75, 2.72 - j * .16, z + (j % 2 ? .05 : -.05)) }
    // СТОЛ АЛХИМИКА: перегонный куб, череп со свечой, книга, банки
    { const tx = 4.3, tz = -1.3; bx(2.1, .1, 1, '#4a3424', tx, .8, tz); for (const [dx, dz] of [[-.95, -.4], [.95, -.4], [-.95, .4], [.95, .4]]) bx(.1, .8, .1, '#2a1a12', tx + dx, .4, tz + dz); W.box(tx, tz, 1.1, .55)
      cyl(.17, .22, .34, em('#9a7ae0', '#3a2a70'), tx - .6, 1.02, tz - .15, 8); cyl(.05, .05, .25, '#c8d0d8', tx - .6, 1.3, tz - .15, 6); bx(.5, .03, .03, '#c8d0d8', tx - .35, 1.42, tz - .15, 0).rotation.z = -.3; cyl(.12, .14, .26, em('#5fd08a', '#1f6a3a'), tx - .05, .98, tz - .15, 8); W.add(flame(.12), tx - .6, .87, tz + .1); soft(tx - .6, 1.1, tz - .1, 1.4, .18, '#a07ae0')
      bx(.22, .2, .24, '#e0d8c0', tx + .5, .95, tz - .2); bx(.05, .05, .02, '#1a1410', tx + .45, .97, tz - .07); bx(.05, .05, .02, '#1a1410', tx + .56, .97, tz - .07); bx(.14, .06, .16, '#d0c8b0', tx + .5, .85, tz - .12); cand(tx + .5, 1.05, tz - .2)
      bx(.5, .04, .34, '#2a3a4a', tx + .2, .87, tz + .25, .3); bx(.46, .03, .3, '#e8dcc0', tx + .2, .9, tz + .25, .3)
      for (let i = 0; i < 3; i++) cyl(.08, .08, .18, ['#6a5a3a', '#3a5a3a', '#5a3a4a'][i], tx + .75 + (i % 2) * .15, .94, tz + .2 - i * .12, 6) }
    stool(4.3, -2.25)
    // ПОЛКА С БАНКАМИ на левой стене: глаза, змеи, корни; чучело совы сверху
    { for (const y of [1.35, 1.95]) bx(.4, .06, 2.4, dark, -6.75, y, -.8); const J = ['#6a8a4a', '#8a6a4a', '#4a6a7a', '#7a4a5a', '#8a8a5a']; for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const z = -1.8 + i * .4, y = [1.38, 1.98][k]; cyl(.11, .11, .28, lam({ color: J[(i + k * 2) % 5], transparent: true, opacity: .8 }), -6.7, y + .15, z, 8); bx(.05, .05, .05, k ? '#e0e0c8' : '#3a5a2a', -6.7, y + .15, z); cyl(.12, .12, .04, '#6a4a2a', -6.7, y + .31, z, 8) }
      const ow = -6.7, oz = -.8; bx(.3, .4, .28, '#7a5a3a', ow, 2.25, oz); bx(.26, .2, .24, '#8a6a4a', ow, 2.55, oz); bx(.06, .06, .02, em('#f0b040', '#805010'), ow + .14, 2.58, oz - .06); bx(.06, .06, .02, em('#f0b040', '#805010'), ow + .14, 2.58, oz + .06); bx(.05, .08, .04, '#5a4a3a', ow, 2.7, oz - .08); bx(.05, .08, .04, '#5a4a3a', ow, 2.7, oz + .08) }
    // КРИСТАЛЛЫ на постаменте светятся фиолетовым
    { const kx = -6, kz = 3.4; bx(.6, .7, .6, '#3e393d', kx, .35, kz); for (let i = 0; i < 6; i++) { const m = bx(.12, .35 + (i % 3) * .15, .12, em('#b07ae0', '#5a2aa0'), kx + Math.cos(i) * .14, .85 + (i % 3) * .06, kz + Math.sin(i * 1.7) * .14, i); m.rotation.z = Math.cos(i * 2) * .3 } soft(kx, 1, kz, 2.2, .22, '#a06ae0'); W.lights.push({ x: kx + .6, y: 1.4, z: kz, color: '#a06ae0', power: 6, dist: 6 }); W.box(kx, kz, .32, .32) }
    // МЕЛОВОЙ КРУГ со свечами и чашей
    { const ox = 3.6, oz = 2.8; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - Math.PI / 2; cand(ox + Math.cos(a) * 1.05, 0, oz + Math.sin(a) * 1.05) } cyl(.2, .14, .14, '#5a5048', ox, .07, oz, 10); const bw = new THREE.Mesh(new THREE.CircleGeometry(.16, 10), em('#6ac0e0', '#2a6a9a')); bw.rotation.x = -Math.PI / 2; W.add(bw, ox, .15, oz); soft(ox, .5, oz, 1.6, .2, '#6ac0e0') }
    // цветы в горшках и мандрагора
    for (const [x, z, c] of [[-6.2, 4.7, '#4a7a3a'], [6.3, 4.7, '#5a8a3a'], [-2.4, -4.6, '#3a6a4a']]) { cyl(.22, .16, .34, '#7a4a2a', x, .17, z, 8); for (let i = 0; i < 5; i++) { const m = bx(.08, .4, .2, c, x + Math.cos(i * 1.3) * .08, .5, z + Math.sin(i * 1.3) * .08, i * 1.3); m.rotation.z = Math.cos(i * 1.3) * .4 } W.circle(x, z, .25) }
    { cyl(.2, .15, .3, '#6a4a3a', 2.4, .15, -4.6, 8); bx(.18, .2, .14, '#c8a878', 2.4, .38, -4.6); bx(.03, .03, .02, '#2a1a10', 2.36, .42, -4.53); bx(.03, .03, .02, '#2a1a10', 2.44, .42, -4.53); for (let i = 0; i < 3; i++) bx(.05, .25, .12, '#4a7a3a', 2.4 + (i - 1) * .06, .58, -4.6, i) }
    // бочка с водой, мешки трав, стопка книг
    barrel(-6.2, -3.7); bx(.5, .02, .5, '#2a3a4a', -6.2, .96, -3.7)
    for (const [x, z] of [[6.3, 2.2], [5.9, 1.7]]) { bx(.46, .5, .4, '#8a7a5a', x, .25, z, x); W.circle(x, z, .3) }
    { for (let i = 0; i < 5; i++) bx(.42 - i * .03, .08, .3, ['#4a2a3a', '#2a3a4a', '#5a4a2a', '#3a4a2a', '#5a2a2a'][i], -2.6, .04 + i * .08, 3.9, i * .3); W.circle(-2.6, 3.9, .3) }
    // скамья для больных
    { bx(1.4, .1, .4, '#4a3424', 5.6, .45, 3.6); for (const d of [-.6, .6]) bx(.1, .45, .35, '#2a1a12', 5.6 + d, .22, 3.6); W.box(5.6, 3.6, .7, .22) }
    // чёрный кот на краю прилавка
    cat(1.55, 1.07, -3.55, '#1e1e24', -.4)
    sconce(-6.85, -3.2, '#ffa060'); sconce(6.85, -3.4, '#ffa060'); sconce(-6.85, 2, '#ffa060'); sconce(6.85, 2.4, '#ffa060'); lantern(-1.6, 4.8); lantern(1.8, 4.8)
    W.lights.push({ x: 0, y: 2.6, z: .5, color: '#c8b080', power: 4, dist: 10 })
    dust(34, ['#9ae0b0', '#d0f0a0', '#b8a0f0'], [-6, 6, .4, 2.6, -4, 4])
    flicker()
  }

  if (kind === 'craft') {
    // ═══ МАСТЕРСКАЯ ФЁКЛЫ: тёплое дерево, шкуры на рамах, прялка, кожевенный чан ═══
    counter(-.6, -3.3, 4.2, 'Верстак', 'craft'); W.add(iconSprite('w_knife', 1, .5), -1.9, 1.3, -3.3); W.add(iconSprite('wolfhide', 0, .6), .6, 1.35, -3.3)
    shelf(-.6, -4.95, 4.4, [['silk', 0], ['iron', 0], ['feather', 0], ['gel', 0], ['bone', 0], ['amber', 0], ['wolfhide', 0], ['tusk', 0], ['iceshard', 0], ['coal', 0]])
    for (let i = 0; i < 8; i++) bx(.06, .7, .03, '#2e1e14', -2.5 + i * .55, .45, -2.89)
    // на верстаке: ножницы, катушки, мел, линейка, подушечка с иглами, свеча
    { bx(.2, .02, .05, '#a0a0a8', -1.2, 1.08, -3.1, .4); bx(.2, .02, .05, '#a0a0a8', -1.2, 1.08, -3.1, -.4); for (let i = 0; i < 4; i++) cyl(.06, .06, .12, ['#a02a2a', '#2a5a8a', '#d8b060', '#3a6a3a'][i], -.2 + i * .16, 1.13, -3.45, 8)
      bx(.6, .015, .06, '#c8b088', .2, 1.07, -3.05, .1); bx(.08, .03, .05, '#f0f0f0', 1.2, 1.08, -3.15); cyl(.09, .09, .07, '#8a2a3a', 1.5, 1.1, -3.4, 8); for (let i = 0; i < 4; i++) bx(.01, .1, .01, '#c8c8d0', 1.47 + (i % 2) * .06, 1.17, -3.42 + (i > 1) * .05); cand(-2.4, 1.08, -3.05); cand(1.3, 1.08, -3.5) }
    // очаг: греет клей и сушит кожу, рога над ним, чайник
    fireplace(-5.4, -4.85, 1.9); soft(-5.4, .9, -4, 4, .08)
    for (const s of [-1, 1]) { bx(.08, .5, .08, '#cfc2a2', -5.4 + s * .35, 2.75, -5.1); bx(.5, .08, .08, '#cfc2a2', -5.4 + s * .7, 2.95, -5.1) } bx(.5, .3, .1, dark, -5.4, 2.5, -5.12)
    { cyl(.18, .2, .26, '#3a3a40', -4.9, 2.47, -4.85, 8); bx(.12, .04, .04, '#3a3a40', -4.7, 2.52, -4.85) }
    // РАМЫ С РАСТЯНУТЫМИ ШКУРАМИ на левой стене
    for (const [z, c, w] of [[-2.2, '#7a6450', 1.1], [-.6, '#e8e4dc', .9], [1.1, '#5a4a3a', 1.2], [2.8, '#a07a50', 1]]) { const fr = '#4a3424'; bx(.08, 1.4, .07, fr, -6.9, 1.6, z - w / 2 - .1); bx(.08, 1.4, .07, fr, -6.9, 1.6, z + w / 2 + .1); bx(.08, .07, w + .3, fr, -6.9, 2.3, z); bx(.08, .07, w + .3, fr, -6.9, .9, z)
      const hd_ = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.2), lam({ map: tex(cv(16, 18, g => { px(g, c, 2, 1, 12, 16); px(g, c, 0, 3, 16, 4); px(g, c, 1, 12, 14, 4); px(g, '#00000022', 6, 2, 4, 14); for (let i = 0; i < 8; i++) px(g, '#ffffff10', 3 + (i * 5) % 10, 2 + (i * 7) % 14, 2, 1) })), transparent: true, alphaTest: .5, side: THREE.DoubleSide })); hd_.rotation.y = Math.PI / 2; W.add(hd_, -6.86, 1.6, z)
      for (const [dy, dz] of [[.6, -w / 2], [.6, w / 2], [-.6, -w / 2], [-.6, w / 2]]) bx(.02, .02, .14, '#c8b088', -6.86, 1.6 + dy * .95, z + dz * .95) }
    // КОЖЕВЕННЫЙ ЧАН с бурой водой и свисающей шкурой
    { barrel(-5.8, -.9); const lq = new THREE.Mesh(new THREE.CircleGeometry(.36, 10), lam({ color: '#4a3018', emissive: '#100800' })); lq.rotation.x = -Math.PI / 2; W.add(lq, -5.8, .97, -.9); bx(.5, .5, .04, '#7a6450', -5.5, .75, -.6, .4) }
    // ПРЯЛКА: колесо крутится
    { const px_ = -4.6, pz = 2.4; bx(1, .1, .3, '#5a3e28', px_, .35, pz); for (const [dx, h] of [[-.4, .45], [.4, .45]]) bx(.07, h, .07, '#3a2618', px_ + dx, h / 2, pz); bx(.06, .7, .06, '#3a2618', px_ - .25, .7, pz); const wh = new THREE.Mesh(new THREE.TorusGeometry(.38, .03, 4, 14), M_('#6a4a2a')); W.add(wh, px_ - .25, .95, pz + .02); wh.rotation.y = Math.PI / 2
      for (let i = 0; i < 4; i++) { const sp = boxM(.02, .74, .02, M_('#5a3e28')); sp.rotation.x = i * Math.PI / 4; wh.add(sp) } bx(.08, .25, .08, '#e8dcc0', px_ + .35, .55, pz); W.circle(px_, pz, .5); W.anim.push(t => wh.rotation.x = t * 2.2) }
    stool(-4.6, 1.5)
    // МАНЕКЕНЫ с плащами
    for (const [x, id] of [[2.6, 'cloak_wolf'], [3.7, 'cloak_silk'], [4.8, 'cloak_ash']]) { W.add(boxM(.12, 1.2, .12, dark), x, .6, -4.5); bx(.5, .06, .5, '#3a2618', x, .03, -4.5); bx(.4, .08, .12, '#3a2618', x, 1.22, -4.5); W.add(iconSprite(id, 2, .95), x, 1.45, -4.4); W.circle(x, -4.5, .35) }
    // верёвка с крашеными отрезами над манекенами
    { bx(4.6, .02, .02, '#c8b088', 3.9, 2.75, -3.6); for (let i = 0; i < 7; i++) { const cl = new THREE.Mesh(new THREE.PlaneGeometry(.42, .55 + (i % 3) * .15), lam({ color: ['#8a2a3a', '#2a5a7a', '#c8a040', '#3a6a3a', '#6a3a7a', '#a05a2a', '#e8e0d0'][i], side: THREE.DoubleSide })); W.add(cl, 1.95 + i * .62, 2.75 - (.55 + (i % 3) * .15) / 2, -3.6) } }
    // КНИГА ЗВЕРЕЙ на кафедре
    { const lx = 4.4, lz = .4; W.add(boxM(.35, 1, .35, dark), lx, .5, lz); bx(.9, .08, .7, '#5a3e28', lx, 1.02, lz); const bk = boxM(.85, .1, .62, lam({ color: '#7a2f2b' })), pg = boxM(.8, .05, .56, lam({ color: '#f3ead2' })); bk.rotation.x = pg.rotation.x = .25; W.add(bk, lx, 1.12, lz); W.add(pg, lx, 1.19, lz); bx(.02, .06, .5, '#7a2f2b', lx, 1.22, lz, 0).rotation.x = .25; cand(lx + .55, 1.06, lz - .25); bx(.06, .3, .06, '#c8b088', lx - .3, 1.32, lz - .2, 0).rotation.z = .5
      W.box(lx, lz, .5, .4); W.triggers.push({ x: lx, z: lz + 1.1, r: .8, panel: 'beasts' }); W.labels.push({ x: lx, y: 1.9, z: lz, text: 'Книга зверей', kind: 'door', far: 1 }) }
    // ШВЕЙНЫЙ СТОЛ с лампой и раскроем
    { const sx = 2.7, sz = 2.1; bx(1.5, .1, .8, '#6a4a32', sx, .8, sz); for (const [dx, dz] of [[-.65, -.3], [.65, -.3], [-.65, .3], [.65, .3]]) bx(.1, .8, .1, '#3a2618', sx + dx, .4, sz + dz); W.box(sx, sz, .8, .45)
      bx(.8, .02, .5, '#3a4a6a', sx - .1, .86, sz, .2); for (let i = 0; i < 5; i++) bx(.12, .005, .02, '#f0f0f0', sx - .3 + i * .1, .875, sz - .1); bx(.16, .2, .16, '#2a2628', sx + .55, .95, sz - .2); bx(.12, .14, .12, '#ffd090', sx + .55, .96, sz - .2); soft(sx + .55, 1, sz - .2, 1.3, .16); stool(sx, sz + .85) }
    // меха кучей, корзины шерсти, катушки на стене, кот в корзине
    { for (let i = 0; i < 6; i++) bx(.7 - i * .06, .14, .5, ['#7a6450', '#e8e4dc', '#5a4a3a', '#a07a50', '#8a8a8a', '#c8b898'][i], 5.5, .07 + i * .13, 3.4, i * .4); W.circle(5.5, 3.4, .45) }
    for (const [x, z, c] of [[6.2, 2.3, '#e8e0d0'], [6.3, 4.5, '#c8a878']]) { cyl(.3, .24, .36, '#8a6a3a', x, .18, z, 10); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 6, 4), M_(i % 2 ? c : '#a02a3a')); W.add(m, x + Math.cos(i * 1.6) * .12, .4, z + Math.sin(i * 1.6) * .12) } W.circle(x, z, .32) }
    cat(6.3, .42, 4.5, '#d08a4a', 2.2)
    { bx(.08, .06, 2.2, '#4a3424', 6.9, 1.6, -.6); for (let i = 0; i < 7; i++) { bx(.12, .04, .04, '#3a2618', 6.84, 1.6, -1.5 + i * .3); const sp = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .14, 8), M_(['#a02a2a', '#2a5a8a', '#d8b060', '#3a6a3a', '#6a3a7a', '#e8e0d0', '#a05a2a'][i])); sp.rotation.z = Math.PI / 2; W.add(sp, 6.75, 1.68, -1.5 + i * .3) } }
    // стружка, ящики, бочка
    crate(-6.2, 4.4); crate(-5.5, 4.6, .6); barrel(6.2, -2.4); bx(.6, .5, .4, '#a8946a', -3, .25, -4.6); W.circle(-3, -4.6, .35)
    sconce(-6.85, -3.6); sconce(6.85, -3.2); sconce(-6.85, 4); sconce(6.85, 1.6); lantern(-1.8, 4.8); lantern(1.4, 4.9); W.lights.push({ x: 0, y: 2.6, z: .3, color: '#ff9a55', power: 5, dist: 10 })
    herbs(-4.4, -4.85, -3.4, -4.85, 3)
    dust(36, ['#e0b080', '#ffd8a0', '#f0e8d8'], [-6, 6, .5, 2.6, -4, 4])
    flicker()
  }

  if (kind === 'guild') {
    // ═══ ГИЛЬДИЯ: каменный зал, знамёна кланов, череп дракона, военный стол, очаг ═══
    counter(3, -3.6, 3.2, 'Писарь: кланы', 'clan'); for (let i = 0; i < 6; i++) bx(.06, .7, .03, '#2e1e14', 1.6 + i * .56, .45, -3.19)
    { bx(.5, .04, .34, '#2a3a5a', 2.4, 1.08, -3.6, .2); bx(.46, .03, .3, '#e8dcc0', 2.4, 1.11, -3.6, .2); bx(.02, .2, .02, '#f0ece0', 2.7, 1.2, -3.45, .3); cyl(.06, .06, .08, '#1a1410', 2.75, 1.1, -3.4, 6); for (let i = 0; i < 4; i++) bx(.26, .04, .1, '#d8c49a', 3.6 + (i % 2) * .05, 1.08 + i * .04, -3.5, i * .2); cyl(.1, .1, .06, '#b08a40', 4.2, 1.09, -3.7, 10); cand(1.65, 1.08, -3.4); cand(4.35, 1.08, -3.45) }
    // шкаф со свитками за писарем
    { for (const y of [.9, 1.6, 2.3]) bx(3.2, .08, .45, dark, 3, y, -5.3); for (const x of [1.4, 4.6]) bx(.1, 2.5, .45, dark, x, 1.25, -5.3); for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const y = [.9, 1.6, 2.3][k]; if ((i + k) % 4 === 3) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .34, 6), M_('#e8dcc0')); s.rotation.z = Math.PI / 2; W.add(s, 1.75 + i * .32, y + .1, -5.25) } else bx(.12, .36 + (i % 3) * .06, .3, ['#5a2a2a', '#2a3a5a', '#3a4a2a', '#5a4a2a', '#4a2a4a'][(i + k) % 5], 1.7 + i * .32, y + .22 + (i % 3) * .03, -5.3) } }
    // ДОСКА ЗАДАНИЙ в раме со свечами
    { const bd = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.7), lam({ emissive: '#2a2420', map: tex(cv(48, 26, g => { px(g, '#3d2a25', 0, 0, 48, 26); px(g, '#8a6040', 2, 2, 44, 22); [[4, 4], [14, 5], [25, 3], [36, 5], [6, 14], [17, 15], [28, 13], [37, 15]].forEach(([x, y], i) => { px(g, i % 3 ? '#eee3cd' : '#d8c49a', x, y, 8, 8); px(g, '#7a6a5a', x + 1, y + 3, 6, 1); px(g, '#7a6a5a', x + 1, y + 5, 4, 1); px(g, '#cf3a3a', x + 3, y, 2, 2) }) })) })); W.add(bd, -3, 1.6, -5.5)
      bx(3.4, .1, .1, '#3a2618', -3, 2.5, -5.48); bx(3.4, .1, .1, '#3a2618', -3, .7, -5.48); for (const x of [-4.7, -1.3]) bx(.1, 1.9, .1, '#3a2618', x, 1.6, -5.48)
      W.triggers.push({ x: -3, z: -4.25, r: 1.05, panel: 'guild' }); W.labels.push({ x: -3, y: 2.9, z: -5.2, text: 'Доска заданий', kind: 'door', far: 1 }) }
    // ЧЕРЕП ДРАКОНА над залом
    { const sx = 0, sy = 2.2, sz = -5.35, B = '#d8d0b8', D = '#a8a088'; bx(.8, .5, .45, B, sx, sy, sz); bx(.46, .28, .8, B, sx, sy - .12, sz + .5); bx(.36, .1, .7, D, sx, sy - .34, sz + .5); for (let i = 0; i < 6; i++) { bx(.04, .13, .04, '#f0ece0', sx - .15 + (i % 2) * .3, sy - .3, sz + .25 + ((i / 2) | 0) * .2) } bx(.05, .05, .05, '#2a2018', sx - .1, sy - .03, sz + .9); bx(.05, .05, .05, '#2a2018', sx + .1, sy - .03, sz + .9); for (let i = 0; i < 4; i++) bx(.06, .14 - i * .02, .12, D, sx, sy + .3 - i * .02, sz - .1 + i * .18)
      for (const s of [-1, 1]) { bx(.14, .1, .05, em('#c03020', '#701008'), sx + s * .22, sy + .05, sz + .21); const h = bx(.1, .55, .1, D, sx + s * .42, sy + .38, sz); h.rotation.z = -s * .6; const h2 = bx(.08, .3, .08, D, sx + s * .62, sy + .64, sz); h2.rotation.z = -s * 1.1 } soft(sx, sy, sz + .4, 1.4, .1, '#c03020') }
    // ЗНАМЁНА кланов
    banner(-5.3, 2.1, -5.45, '#2f4a7a', '#d8b860'); banner(5.6, 2.1, -5.45, '#3a5a2a', '#d8b860'); banner(7.2, 2.1, -5.45, '#8f2f2c', '#e8dcc0')
    banner(-7.9, 2, -1.6, '#6a3a1a', '#e8dcc0', .9, 1.9, Math.PI / 2); banner(7.9, 2, -1.6, '#2a4a5a', '#d8b860', .9, 1.9, -Math.PI / 2); banner(-7.9, 2, 2.6, '#5a2a2a', '#d8b860', .9, 1.9, Math.PI / 2)
    // ОЧАГ с трофейными щитами
    fireplace(-6.9, -5.25, 1.8); soft(-6.9, .9, -4.4, 4, .08); { const m1 = new THREE.Mesh(new THREE.CircleGeometry(.36, 10), M_('#6a2a24')), m2 = new THREE.Mesh(new THREE.CircleGeometry(.36, 10), M_('#2f3f5e')); W.add(m1, -7.4, 2.75, -5.55); W.add(m2, -6.4, 2.75, -5.55); bx(.9, .06, .06, '#8a8a92', -6.9, 2.75, -5.5, 0).rotation.z = .7; bx(.9, .06, .06, '#8a8a92', -6.9, 2.75, -5.5, 0).rotation.z = -.7 }
    { for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .8, 6), M_(i % 2 ? '#6a4a30' : '#5a3e28')); l.rotation.z = Math.PI / 2; W.add(l, -7.6, .14 + Math.floor(i / 3) * .22, -4.2 + (i % 3) * .26) } W.box(-7.6, -3.95, .45, .45) }
    // ВОЕННЫЙ СТОЛ с картой и фигурками
    { const tx = -3.4, tz = 1.2; bx(2.6, .12, 1.5, '#5a3e28', tx, .8, tz); for (const [dx, dz] of [[-1.15, -.6], [1.15, -.6], [-1.15, .6], [1.15, .6]]) bx(.14, .8, .14, '#3a2618', tx + dx, .4, tz + dz); W.box(tx, tz, 1.35, .8)
      const mp = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.25), lam({ map: tex(cv(46, 25, g => { px(g, '#c8b088', 0, 0, 46, 25); px(g, '#a89068', 0, 0, 46, 1); px(g, '#a89068', 0, 24, 46, 1); for (let i = 0; i < 40; i++) px(g, '#5a7a4a', 4 + (i * 7) % 18, 3 + (i * 5) % 9, 2, 2); for (let i = 0; i < 12; i++) px(g, '#4a6a8a', 26 + (i * 3) % 14, 14 + (i % 4) * 2, 3, 1); for (let x = 6; x < 40; x += 2) px(g, '#8a3a2a', x, 12 + Math.round(Math.sin(x / 4) * 3), 1, 1); px(g, '#6a5a4a', 30, 4, 4, 4); px(g, '#6a5a4a', 10, 17, 3, 3) })) })); mp.rotation.x = -Math.PI / 2; W.add(mp, tx, .87, tz)
      for (let i = 0; i < 7; i++) { const c = ['#8f2f2c', '#2f4a7a', '#3a5a2a'][i % 3]; bx(.07, .14, .07, c, tx - .8 + (i * .37) % 1.7, .94, tz - .4 + (i * .29) % .8); bx(.09, .04, .09, c, tx - .8 + (i * .37) % 1.7, .89, tz - .4 + (i * .29) % .8) }
      cand(tx - 1.1, .86, tz - .55); cand(tx + 1.1, .86, tz + .5); bx(.04, .02, .5, '#3a2a1a', tx + .4, .89, tz + .2, .6); cyl(.08, .08, .04, '#b08a40', tx - .3, .89, tz + .45, 8) }
    table(4.4, 1.8, 2)
    // МАНЕКЕН для новобранцев
    { const q = creature('dummy'); W.add(q.g, 6.6, 0, -.6); q.yaw = q.yawT = -Math.PI / 2; W.circle(6.6, -.6, .5); W.anim.push((t, dt) => q.update(dt, 0)) }
    // доспех чемпиона, оружие на стене, сундук с золотом
    { W.add(boxM(.12, 1.2, .12, dark), -6.8, .6, 4.3); bx(.5, .06, .5, '#3a2618', -6.8, .03, 4.3); W.add(iconSprite('armor', 3, 1), -6.8, 1.5, 4.4); W.circle(-6.8, 4.3, .35) }
    { bx(.1, .08, 2.4, '#4a3424', -7.88, 1.3, .2); ;[['w_short', 2], ['w_axe', 2], ['w_hammer', 1]].forEach(([k, q], i) => W.add(iconSprite(k, q, .7), -7.75, 1.75, -.6 + i * .8)) }
    { const cx = 6.7, cz = 4.3; bx(.9, .5, .6, '#5a3a24', cx, .25, cz); bx(.94, .08, .64, '#b08a40', cx, .5, cz); const lid = bx(.9, .1, .6, '#5a3a24', cx, .62, cz - .25); lid.rotation.x = -.9; lid.position.z = cz - .4; lid.position.y = .8; for (let i = 0; i < 9; i++) cyl(.06, .06, .03, em('#e0b84a', '#6a5010'), cx - .3 + (i % 5) * .15, .55 + (i > 4) * .03, cz - .1 + (i % 3) * .1, 8); soft(cx, .7, cz, 1.2, .15, '#e0b84a'); W.box(cx, cz, .48, .35) }
    // книжные полки на правой стене
    { for (const y of [.9, 1.6]) bx(.45, .08, 2.6, dark, 7.75, y, 2.9); for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) bx(.3, .34 + (i % 3) * .05, .12, ['#5a2a2a', '#2a3a5a', '#3a4a2a', '#5a4a2a', '#4a2a4a'][(i + k) % 5], 7.7, [.9, 1.6][k] + .21, 1.8 + i * .3, 0); W.box(7.75, 2.9, .25, 1.35) }
    // высокие подсвечники и лавка у входа
    for (const x of [-1.15, 1.15]) { bx(.1, 1.5, .1, '#2a2628', x, .75, -5); bx(.3, .05, .3, '#2a2628', x, 1.5, -5); cand(x, 1.52, -5); bx(.4, .05, .4, '#2a2628', x, .03, -5) }
    { bx(2, .1, .4, '#4a3424', -4.8, .45, 4.8); for (const d of [-.85, .85]) bx(.1, .45, .35, '#2a1a12', -4.8 + d, .22, 4.8); W.box(-4.8, 4.8, 1, .22) }
    sconce(-7.85, -2.6); sconce(7.85, -3.4); sconce(-7.85, 3.6); sconce(7.85, .8); lantern(-1.8, 5.3); lantern(1.8, 5.3)
    W.lights.push({ x: -3.4, y: 2.4, z: 1.2, color: '#ffa060', power: 6, dist: 8 }); W.lights.push({ x: 3, y: 2.4, z: -2.6, color: '#ffa060', power: 6, dist: 8 })
    dust(30, ['#c8a080', '#e0b890'], [-7, 7, .5, 2.6, -4.5, 4.5])
    flicker()
  }
  // ═══════ СВОБОДНЫЕ ДОМА ГЛАВНОЙ АЛЛЕИ ═══════
  const desk = (x, z, w, label, panel, c = wood) => { W.add(boxM(w, .95, .8, c), x, .47, z); W.add(boxM(w + .2, .12, 1, top), x, 1, z); W.box(x, z, w / 2, .45); W.triggers.push({ x, z: z + 1.05, r: .95, panel }); W.labels.push({ x, y: 1.5, z: z + .5, text: label, kind: 'door', far: 1 }); for (let i = 0; i < Math.round(w / .5); i++) bx(.06, .7, .03, '#2e1e14', x - w / 2 + .25 + i * .5, .45, z + .41) }
  const legs = (x, z, w, d, h = .8, c = '#3a2618') => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(.1, h, .1, c, x + a * (w / 2 - .08), h / 2, z + b * (d / 2 - .08)) }
  const tbl = (x, z, w, d, c = '#5a3e28') => { bx(w, .1, d, c, x, .8, z); legs(x, z, w, d); W.box(x, z, w / 2 + .05, d / 2 + .05) }
  const loaf = (x, y, z, s = 1, c = '#b87a3a') => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13 * s, 7, 5), M_(c)); m.scale.set(1.5, .7, 1); W.add(m, x, y + .06 * s, z); bx(.2 * s, .01, .02, '#e8c890', x, y + .1 * s, z) }
  const gear = (x, y, z, R, c, sp, ry = 0) => { const g_ = new THREE.Group(), n = Math.max(6, Math.round(R * 14)); const d = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .08, n), M_(c)); d.rotation.x = Math.PI / 2; g_.add(d); for (let i = 0; i < n; i++) { const t = boxM(.1, R * .25, .08, M_(c)), a = i / n * 6.28; t.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); t.rotation.z = a - Math.PI / 2; g_.add(t) } const hub = new THREE.Mesh(new THREE.CylinderGeometry(R * .25, R * .25, .12, 8), M_('#2a2628')); hub.rotation.x = Math.PI / 2; g_.add(hub); g_.rotation.y = ry; W.add(g_, x, y, z); W.anim.push(t => { g_.rotation.z = t * sp }); return g_ }
  const drape = (x, z, w, h, c, ry = 0, y = 3) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: tex(cv(16, 24, g => { px(g, c, 0, 0, 16, 24); for (let x2 = 0; x2 < 16; x2 += 4) { px(g, '#00000030', x2, 0, 1, 24); px(g, '#ffffff12', x2 + 2, 0, 1, 24) } px(g, '#d8b860', 0, 22, 16, 1) })), side: THREE.DoubleSide })); m.rotation.y = ry; W.add(m, x, y - h / 2, z) }
  const frame = (x, y, z, w, h, paint, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: tex(cv(24, 18, paint)) })); m.rotation.y = ry; W.add(m, x, y, z); const f = new THREE.Mesh(new THREE.PlaneGeometry(w + .16, h + .16), M_('#6a4a1a')); f.rotation.y = ry; f.position.set(x - Math.sin(ry) * .01, y, z - Math.cos(ry) * .01); W.add(f) }

  if (kind === 'bakery') {
    // ═══ ПЕКАРНЯ «ТЁПЛЫЙ КАРАВАЙ»: печь, мука в воздухе, хлеб повсюду ═══
    desk(0, -3.3, 3.6, 'Прилавок', 'bakery'); for (let i = 0; i < 9; i++) loaf(-1.5 + i * .36, 1.06, -3.3 + (i % 2) * .2 - .1, 1, ['#b87a3a', '#c88a44', '#a86a30'][i % 3])
    { cyl(.3, .3, .03, '#e8e0d0', 1.25, 1.08, -3.25, 12); cyl(.24, .26, .2, '#f0d8e0', 1.25, 1.2, -3.25, 12); cyl(.2, .2, .04, '#c83a4a', 1.25, 1.32, -3.25, 12); for (let i = 0; i < 6; i++) bx(.04, .04, .04, '#c83a4a', 1.25 + Math.cos(i) * .17, 1.36, -3.25 + Math.sin(i) * .17); const dome = new THREE.Mesh(new THREE.SphereGeometry(.34, 10, 6, 0, 6.28, 0, Math.PI / 2), lam({ color: '#c8e0f0', transparent: true, opacity: .25 })); W.add(dome, 1.25, 1.08, -3.25) }
    cand(-1.7, 1.08, -3.05); cand(1.75, 1.08, -3.05)
    // полки с хлебом за прилавком
    for (const y of [1.15, 1.85, 2.55]) { bx(4.2, .08, .45, dark, 0, y, -4.95); for (let i = 0; i < 10; i++) loaf(-1.85 + i * .41, y + .04, -4.9, y > 2 ? .8 : 1.1, ['#b87a3a', '#c88a44', '#8a5a2a', '#d8a860'][(i + y * 3 | 0) % 4]) }
    // ПЕЧЬ из кирпича с жарким зевом, лопата, поленница
    { const ox = -5.2, oz = -4.3; W.add(boxM(2.4, 1.6, 1.8, stone), ox, .8, oz); const dm = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 6, 0, 6.28, 0, Math.PI / 2), stone); dm.scale.set(1.05, .7, .8); W.add(dm, ox, 1.6, oz); W.add(boxM(.6, .9, .6, stone), ox + .5, 2.5, oz - .4)
      const mouth = new THREE.Mesh(new THREE.PlaneGeometry(.9, .6), em('#ff7a2a', '#e05010')); W.add(mouth, ox, .85, oz + .91); W.add(boxM(1.1, .1, .1, dark), ox, 1.2, oz + .92); W.add(flame(.4), ox - .15, .8, oz + .93); W.add(flame(.3), ox + .2, .78, oz + .93); const gl = glow('#ff8a3a', 3, .3); W.add(gl, ox, 1, oz + 1.3); W.lights.push({ x: ox + .4, y: 1.3, z: oz + 1.8, color: '#ff8a40', power: 18, dist: 9 }); W.box(ox, oz, 1.25, .95); W.anim.push(t => { gl.material.opacity = .26 + Math.sin(t * 5) * .05 })
      bx(.08, .08, 1.8, '#7a5a3a', ox + 1.4, .9, oz + .6, -.4).rotation.x = .6; bx(.4, .03, .5, '#8a6a44', ox + 1.55, .2, oz + 1.25, -.4)
      for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .7, 6), M_(i % 2 ? '#6a4a30' : '#5a3e28')); l.rotation.x = Math.PI / 2; W.add(l, -6.5 + (i % 3) * .24, .12 + ((i / 3) | 0) * .21, -2.6) } W.box(-6.25, -2.6, .4, .4) }
    // СТОЛ ДЛЯ ТЕСТА: ком теста, скалка, мука, формы
    { tbl(4.4, -1.4, 2.2, 1); const dg = new THREE.Mesh(new THREE.SphereGeometry(.24, 8, 5), M_('#f0e0c0')); dg.scale.set(1.3, .6, 1); W.add(dg, 4.2, .92, -1.4); const rp = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .6, 6), M_('#c8a070')); rp.rotation.z = Math.PI / 2; W.add(rp, 4.9, .9, -1.2); for (let i = 0; i < 12; i++) bx(.12, .005, .12, '#f4ecdc', 3.6 + (i % 4) * .2, .86, -1.7 + ((i / 4) | 0) * .2, i); for (let i = 0; i < 3; i++) cyl(.14, .12, .08, '#8a8a92', 5.2, .89 + i * .08, -1.7, 10); cand(3.5, .85, -1.0) }
    // мешки муки, корзины с булками, крендели на шесте
    for (const [x, z] of [[6.3, -4.4], [6.3, -3.6], [5.7, -4.5]]) { bx(.5, .6, .45, '#e8dcc0', x, .3, z, x); bx(.3, .06, .3, '#e8dcc0', x, .62, z); W.circle(x, z, .3) }
    for (const [x, z] of [[-3, 3.9], [3.5, 4.4]]) { cyl(.34, .26, .3, '#8a6a3a', x, .15, z, 10); for (let i = 0; i < 5; i++) loaf(x + Math.cos(i * 1.3) * .14, .26 + (i > 2) * .08, z + Math.sin(i * 1.3) * .12, .8); W.circle(x, z, .35) }
    { bx(.06, 1.9, .06, '#4a3424', 6.6, .95, 1.6); for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(new THREE.TorusGeometry(.12, .04, 4, 10), M_('#a8642a')); k.rotation.y = Math.PI / 2; W.add(k, 6.6, 1.65 - i * .3, 1.6 + (i % 2 ? .12 : -.12)) } W.circle(6.6, 1.6, .2) }
    // столик для гостей с чаем и пирогом
    table(3.2, 2.2, 0); { cyl(.2, .2, .03, '#e8e0d0', 3.2, .88, 2.2, 10); bx(.16, .1, .12, '#c8782a', 3.2, .94, 2.2); cyl(.06, .05, .1, '#e8e0d0', 2.9, .92, 2.05, 8); cyl(.06, .05, .1, '#e8e0d0', 3.5, .92, 2.35, 8) }
    // мышь тащит крошку, кот следит
    { bx(.12, .07, .06, '#7a7470', -1.9, .04, 1.4); bx(.05, .05, .05, '#7a7470', -1.82, .05, 1.4); bx(.1, .015, .015, '#7a7470', -2, .03, 1.4); bx(.06, .04, .06, '#d8a860', -1.75, .03, 1.42) } cat(-3.4, 0, 1.6, '#c89050', .3)
    herbs(-6.75, -1.4, -6.75, 1.2, 5); for (const z of [-3.6, -.2, 2.6]) for (let j = 0; j < 4; j++) { bx(.02, .3, .02, '#3a2a1a', 6.8, 2.95, z); bx(.1, .2, .1, j % 2 ? '#e8e0c8' : '#a8642a', 6.8, 2.68 - j * .2, z + (j % 2 ? .05 : -.05)) }
    sconce(-6.85, 2.6); sconce(6.85, -1); sconce(3, -5.05); sconce(-3, -5.05, '#ffb070'); lantern(-1.8, 4.8); lantern(1.6, 4.9); W.lights.push({ x: 0, y: 2.6, z: .5, color: '#ffa860', power: 6, dist: 10 })
    dust(40, ['#f4ecdc', '#ffffff', '#e8d8b0'], [-6, 6, .4, 2.6, -4.5, 4]); dust(14, ['#ff9a4a', '#ffd08a'], [-5.6, -4.8, 1.2, 2.9, -3.5, -3.3], .9)
    flicker()
  }

  if (kind === 'banya') {
    // ═══ БАНЯ «БЕРЁЗОВЫЙ ПАР»: каменка, полки, веники, купель, пар до потолка ═══
    desk(0, -3.3, 3, 'Банщик', 'banya'); { cyl(.22, .18, .4, '#b08a40', -.9, 1.26, -3.3, 10); cyl(.06, .06, .14, '#b08a40', -.9, 1.52, -3.3, 6); bx(.08, .04, .2, '#3a2618', -.65, 1.3, -3.3); for (let i = 0; i < 4; i++) { bx(.32, .06, .22, ['#e8e0d0', '#c8d8e0', '#e8d0c0', '#e8e0d0'][i], .6, 1.09 + i * .06, -3.3, i * .1) } cand(1.35, 1.08, -3.1) }
    // КАМЕНКА: печь с горой раскалённых камней, ведро с ковшом
    { const kx = -5, kz = -4.3; W.add(boxM(1.8, 1.1, 1.4, stone), kx, .55, kz); W.add(boxM(.5, 1.9, .5, stone), kx - .5, 2.05, kz - .4); for (let i = 0; i < 22; i++) { const a = r() * 6.28, d = r() * .6; const s = bx(.22, .16, .2, i % 4 ? ['#5a5458', '#4a4448', '#6a6266'][i % 3] : em('#c85a2a', '#7a2a08'), kx + Math.cos(a) * d, 1.18 + (.6 - d) * .4, kz + Math.sin(a) * d * .8, a); s.rotation.z = a } const mouth = new THREE.Mesh(new THREE.PlaneGeometry(.6, .4), em('#ff7a2a', '#d84a0a')); W.add(mouth, kx, .4, kz + .71); W.add(flame(.3), kx, .4, kz + .72); W.lights.push({ x: kx + .5, y: 1.3, z: kz + 1.6, color: '#ff8a40', power: 16, dist: 9 }); soft(kx, 1.4, kz + .6, 3, .14); W.box(kx, kz, .95, .75)
      cyl(.24, .2, .36, '#6a4a2a', kx + 1.4, .18, kz + .6, 10); const wt = new THREE.Mesh(new THREE.CircleGeometry(.21, 10), lam({ color: '#4a7a9a', emissive: '#10202a' })); wt.rotation.x = -Math.PI / 2; W.add(wt, kx + 1.4, .35, kz + .6); bx(.05, .05, .5, '#7a5a3a', kx + 1.4, .42, kz + .6, .7).rotation.x = .5; W.circle(kx + 1.4, kz + .6, .28) }
    dust(34, ['#e8eef4', '#ffffff', '#d8e0e8'], [-6.2, -3.6, 1.2, 2.95, -5, -2.8], .45)
    // ПОЛКИ ступенями вдоль правой стены, на них простыни и веники
    for (let k = 0; k < 3; k++) { bx(1 - k * .25, .1, 6.4, ['#c8a878', '#b89868', '#a88858'][k], 6.45 - k * .3, .45 + k * .45, -.6); for (let i = 0; i < 6; i++) bx(.08, .45 + k * .45, .08, '#6a4a30', 6.1 - k * .3, (.45 + k * .45) / 2, -3.6 + i * 1.2) } W.box(6.3, -.6, .7, 3.2)
    for (const [z, c] of [[-2.6, '#e8e0d0'], [.4, '#c8d8e0']]) bx(.6, .04, .9, c, 6.5, .93, z, .2)
    // веники на стенах и в шайках
    const venik = (x, y, z, ry = 0) => { const g_ = new THREE.Group(); for (let i = 0; i < 9; i++) { const l = boxM(.07, .45, .03, M_(['#5a7a3a', '#6a8a42', '#4a6a30'][i % 3])); l.position.set((i % 3 - 1) * .06, -.2 - (i / 3 | 0) * .05, (i % 2 ? .02 : -.02)); l.rotation.z = (i % 3 - 1) * .25; g_.add(l) } const st = boxM(.05, .3, .05, M_('#8a6a44')); st.position.y = .12; g_.add(st); g_.rotation.y = ry; W.add(g_, x, y, z) }
    for (const z of [-3.6, -2.9, -2.2, -1.5]) venik(-6.88, 2.1, z, Math.PI / 2); for (const x of [-2.6, -1.8]) venik(x, 2.3, -5.08)
    for (const [x, z] of [[-2.4, 1.6], [-3.2, 1.2]]) { cyl(.3, .26, .3, '#8a6a44', x, .15, z, 10); for (const y of [.06, .26]) cyl(.31, .31, .03, '#3a3a40', x, y, z, 10); W.circle(x, z, .32) } venik(-2.4, .55, 1.6)
    // КУПЕЛЬ: ледяная вода, лесенка, пар над водой
    { const px_ = 3.4, pz = 2.6; for (const [w, d, x, z] of [[2.6, .14, 0, -.85], [2.6, .14, 0, .85], [.14, 1.84, -1.23, 0], [.14, 1.84, 1.23, 0]]) bx(w, .6, d, '#6a4a30', px_ + x, .3, pz + z); const wa = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.56), lam({ color: '#1e4a62', emissive: '#06141c', transparent: true, opacity: .85 })); wa.rotation.x = -Math.PI / 2; W.add(wa, px_, .5, pz); for (let i = 0; i < 4; i++) bx(.3, .04, .08, '#8a6a44', px_ - 1.4, .12 + i * .14, pz - .3 + i * .05); W.box(px_, pz, 1.3, .92); soft(px_, .6, pz, 2.4, .1, '#7ab8e0'); W.anim.push(t => { wa.material.emissive.setRGB(.01, .06 + Math.sin(t * 1.3) * .02, .1) }); dust(10, ['#e0f0ff', '#ffffff'], [px_ - 1, px_ + 1, .6, 1.6, pz - .6, pz + .6], .3) }
    // самовар с чаем и бубликами, полотенца на крючках, лавка
    { tbl(-4.4, 1.6, 1.4, .9, '#6a4a30'); cyl(.2, .26, .45, em('#c8902a', '#4a2a08'), -4.6, 1.08, 1.6, 10); cyl(.12, .2, .12, '#c8902a', -4.6, 1.37, 1.6, 10); bx(.04, .2, .04, '#2a2628', -4.6, 1.5, 1.6); bx(.16, .04, .04, '#c8902a', -4.36, .98, 1.6); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(.08, .03, 4, 8), M_('#c8883a')); b.rotation.x = Math.PI / 2; W.add(b, -4.1 + i * .05, .88 + i * .03, 1.8) } cyl(.06, .05, .1, '#e8e0d0', -4, .9, 1.4, 8); stool(-4.4, 2.5) }
    for (let i = 0; i < 4; i++) { bx(.06, .06, .14, '#3a2618', -6.9, 1.9, 3 + i * .5); bx(.04, .7, .3, ['#e8e0d0', '#c84a3a', '#e8e0d0', '#4a6a8a'][i], -6.86, 1.5, 3 + i * .5) }
    { bx(2, .1, .42, '#a88858', -3.8, .45, 4.4); for (const d of [-.85, .85]) bx(.1, .45, .38, '#6a4a30', -3.8 + d, .22, 4.4); W.box(-3.8, 4.4, 1, .22) }
    // мокрые следы на полу
    sconce(-6.85, -1.2); sconce(-6.85, 4.2, '#ffb070'); sconce(4.6, -5.05); lantern(-1.8, 5); lantern(1.8, 5); W.lights.push({ x: 0, y: 2.6, z: 0, color: '#ffb880', power: 5, dist: 10 })
    dust(30, ['#e8eef4', '#ffffff'], [-6, 6, .4, 2.8, -4, 4])
    flicker()
  }

  if (kind === 'fate') {
    // ═══ ШАТЁР МАДАМ ЗАРИНЫ: шёлк, свечи, хрустальный шар, ворон ═══
    // круглый стол с бархатом и шаром
    { const tx = 0, tz = -2.9; cyl(.85, .85, .1, '#3a1a3a', tx, .82, tz, 14); cyl(.9, .9, .5, lam({ color: '#5a1a4a', side: THREE.DoubleSide }), tx, .55, tz, 14); cyl(.12, .2, .5, '#2a1a20', tx, .3, tz, 8); W.circle(tx, tz, .9)
      cyl(.12, .16, .08, '#b08a40', tx, .92, tz, 10); const ball = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 9), lam({ color: '#b8a0f0', emissive: '#5a3aa0', transparent: true, opacity: .85 })); W.add(ball, tx, 1.18, tz); const bg = glow('#a080f0', 2.2, .3); W.add(bg, tx, 1.2, tz + .1); W.lights.push({ x: tx, y: 1.6, z: tz + .8, color: '#a080f0', power: 9, dist: 7 }); W.anim.push(t => { ball.material.emissive.setRGB(.3 + Math.sin(t * 1.7) * .1, .2, .6 + Math.sin(t * 2.3) * .1); bg.material.opacity = .25 + Math.sin(t * 1.7) * .08 })
      for (let i = 0; i < 5; i++) bx(.18, .01, .26, i === 2 ? '#e8dcc0' : '#4a2a5a', tx - .5 + i * .25, .88, tz + .45, (i - 2) * .2); cand(tx - .6, .87, tz - .3); cand(tx + .6, .87, tz - .3)
      W.triggers.push({ x: tx, z: tz + 1.15, r: .95, panel: 'fate' }); W.labels.push({ x: tx, y: 1.8, z: tz, text: 'Расклад судьбы', kind: 'door', far: 1 }) }
    stool(0, -3.9)
    // ткани по стенам и под потолком
    for (let i = 0; i < 7; i++) drape(-6 + i * 2, -5.12, 2.1, 2.6, ['#5a1a4a', '#3a1a5a', '#6a2a3a'][i % 3])
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) drape(s * 6.92, -4 + i * 2, 2.1, 2.4, ['#4a1a3a', '#2a1a4a', '#5a2a2a'][(i + (s > 0)) % 3], Math.PI / 2)
    { for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .05), M_(['#d8b860', '#a03a5a', '#6a3a9a'][i % 3])); m.rotation.x = Math.PI / 2; m.rotation.z = i / 9 * Math.PI; W.add(m, 0, 2.95, -.5) } }
    // хрустальные и цветные фонарики, бисерная занавесь
    for (const [x, z, c] of [[-3.5, -3.6, '#e06a9a'], [3.5, -3.6, '#6a9ae0'], [-4.4, 1.2, '#e0b05a'], [4.4, 1.6, '#9a6ae0'], [0, 2.6, '#e06a5a']]) { bx(.02, .6, .02, '#2a2628', x, 2.7, z); const l = bx(.2, .26, .2, em(c, c), x, 2.3, z); l.material.emissive.multiplyScalar(.5); soft(x, 2.3, z, 1.8, .16, c); W.lights.push({ x, y: 2.2, z, color: c, power: 4, dist: 6 }) }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) bx(.035, .035, .035, ['#e06a9a', '#d8b860', '#6a9ae0'][(i + j) % 3], -1.4 + i * .25, 2.7 - j * .22, 3.8)
    // ворон на жёрдочке, череп со свечой, полка с зельями и картами, звёздная карта
    { bx(.06, 1.6, .06, '#2a1a12', -4.8, .8, -3.4); bx(.6, .05, .05, '#2a1a12', -4.8, 1.6, -3.4); bx(.24, .3, .2, '#1a1a22', -4.75, 1.8, -3.4); bx(.16, .14, .16, '#22222a', -4.62, 2.02, -3.4); bx(.12, .04, .05, '#4a4a50', -4.48, 2, -3.4); bx(.03, .03, .02, em('#e0c040', '#806010'), -4.56, 2.05, -3.48); bx(.3, .06, .1, '#1a1a22', -4.98, 1.7, -3.4, 0).rotation.z = .5; W.circle(-4.8, -3.4, .25) }
    { tbl(4.6, -3.6, 1.6, .8, '#3a2230'); bx(.22, .2, .24, '#e0d8c0', 4.3, .95, -3.6); bx(.05, .05, .02, '#1a1410', 4.25, .97, -3.47); bx(.05, .05, .02, '#1a1410', 4.36, .97, -3.47); cand(4.3, 1.05, -3.6); for (let i = 0; i < 4; i++) cyl(.07, .08, .2, em(['#e06a9a', '#6ae0b0', '#d8b860', '#9a6ae0'][i], '#2a1a3a'), 4.7 + (i % 2) * .2, .95, -3.8 + (i > 1) * .3, 6); for (let i = 0; i < 6; i++) bx(.12, .01, .17, '#e8dcc0', 5 + Math.cos(i) * .2, .86, -3.4 + Math.sin(i) * .15, i * .5) }
    frame(-2.8, 2, -5.08, 1.4, 1, g => { px(g, '#0e0a1a', 0, 0, 24, 18); for (let i = 0; i < 30; i++) px(g, '#e8dcc0', (i * 7) % 24, (i * 5) % 18, 1, 1); px(g, '#d8b860', 4, 4, 2, 2); px(g, '#d8b860', 11, 7, 2, 2); px(g, '#d8b860', 18, 5, 2, 2); for (let x = 5; x < 11; x++) px(g, '#d8b86088', x, 5 + ((x - 5) / 3 | 0), 1, 1); for (let x = 12; x < 18; x++) px(g, '#d8b86088', x, 6, 1, 1); g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(19, 13, 3, 0, 7); g.fill(); g.fillStyle = '#0e0a1a'; g.beginPath(); g.arc(20, 12, 3, 0, 7); g.fill() })
    // ковры, подушки, курильница с дымком
    for (const [x, z, c] of [[-3.2, 1.4, '#6a2a3a'], [3, 2.6, '#3a2a5a']]) { const rg = new THREE.Mesh(new THREE.CircleGeometry(1, 14), M_(c)); rg.rotation.x = -Math.PI / 2; W.add(rg, x, .02, z); for (let i = 0; i < 3; i++) { const p = bx(.4, .14, .4, ['#a03a5a', '#d8b860', '#5a3a8a'][i], x - .4 + i * .4, .07, z + (i % 2 ? .3 : -.2), i); p.scale.y = 1 } }
    { cyl(.12, .16, .2, '#b08a40', 3, .1, 2.6, 8); dust(16, ['#c8b8d8', '#a898c0'], [2.8, 3.2, .3, 2.8, 2.4, 2.8], .35); soft(3, .3, 2.6, 1, .2, '#e0a060') }
    for (const [x, z] of [[-6, -1], [6, -1.4], [-1.6, 4.4], [1.8, 4.4], [5.8, 4]]) cand(x, 0, z)
    cat(-2.6, 0, -2, '#1e1e24', 1.2)
    sconce(-6.85, 3.6, '#e09a6a', 5); sconce(6.85, 3.6, '#e09a6a', 5)
    dust(30, ['#e0b0f0', '#f0d8a0', '#b0a0f0'], [-6, 6, .4, 2.6, -4, 4])
    flicker()
  }

  if (kind === 'sky') {
    // ═══ ОБСЕРВАТОРИЯ ИЛЬМАРА: латунный телескоп, вращающийся планетарий, звёздные карты ═══
    // ТЕЛЕСКОП на треноге смотрит в окно-купол
    { const tx = 0, tz = -3.7; for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + .5, l = bx(.06, 1.5, .06, '#5a3e28', tx + Math.cos(a) * .3, .72, tz + Math.sin(a) * .3); l.rotation.z = Math.cos(a) * -.2; l.rotation.x = Math.sin(a) * .2 } cyl(.12, .12, .1, '#b08a40', tx, 1.45, tz, 8)
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(.13, .2, 2, 10), em('#a8823a', '#1a1004')); tube.rotation.x = -1; W.add(tube, tx, 1.95, tz - .45); const rim = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .12, 10), M_('#8a6a2a')); rim.rotation.x = -1; W.add(rim, tx, 2.5, tz - .9); cyl(.05, .05, .2, '#2a2628', tx, 1.5, tz + .45, 6).rotation.x = -1; W.circle(tx, tz, .5)
      W.triggers.push({ x: 0, z: -2.25, r: .95, panel: 'sky' }); W.labels.push({ x: 0, y: 2.8, z: -3.4, text: 'Телескоп', kind: 'door', far: 1 }) }
    { const mw = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), lam({ map: tex(cv(48, 24, g => { px(g, '#0a0a1e', 0, 0, 48, 24); for (let i = 0; i < 60; i++) px(g, i % 7 ? '#c8c8e0' : '#fff0c0', (i * 13) % 48, (i * 7) % 24, 1, 1); px(g, '#e8e0c8', 36, 4, 4, 4); px(g, '#0a0a1e', 37, 3, 4, 4); for (let x = 0; x < 48; x += 8) px(g, '#5a4a2a', x, 0, 1, 24); px(g, '#5a4a2a', 0, 12, 48, 1) })), emissive: '#202040' })); W.add(mw, 0, 2.2, -5.12); soft(0, 2.2, -4.9, 4, .1, '#6a8ad0'); W.lights.push({ x: 0, y: 2.4, z: -4.2, color: '#7a9ae0', power: 8, dist: 9 }) }
    // ПЛАНЕТАРИЙ: солнце и планеты кружат
    { const ox = -4.4, oz = -1.4; tbl(ox, oz, 1.6, 1.6, '#4a3424'); cyl(.06, .06, .5, '#b08a40', ox, 1.1, oz, 6); const sun = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), em('#ffd070', '#e08a20')); W.add(sun, ox, 1.4, oz); soft(ox, 1.4, oz, 1.6, .3, '#ffb040'); W.lights.push({ x: ox, y: 1.8, z: oz + .6, color: '#ffb060', power: 6, dist: 6 })
      const P = [[.38, .06, '#a0a0b0', 1.6], [.55, .08, '#d8a060', 1.1], [.74, .09, '#4a8ad0', .8], [.92, .07, '#d05a3a', .55]].map(([R, s, c, sp]) => { const g_ = new THREE.Group(); const arm = boxM(R, .015, .015, M_('#b08a40')); arm.position.x = R / 2; g_.add(arm); const p = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), M_(c)); p.position.x = R; g_.add(p); W.add(g_, ox, 1.4, oz); return [g_, sp] }); W.anim.push(t => { for (const [g_, sp] of P) g_.rotation.y = t * sp }) }
    // АРМИЛЛЯРНАЯ СФЕРА на постаменте
    { const ax = 4.4, az = -3.6; cyl(.25, .35, .9, '#3e393d', ax, .45, az, 8); const g_ = new THREE.Group(); for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.4, .02, 4, 20), M_('#c8a050')); ring.rotation.set(i * .9, i * .6, 0); g_.add(ring) } const c = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), em('#6a9ae0', '#2a4a8a')); g_.add(c); W.add(g_, ax, 1.35, az); W.anim.push(t => { g_.rotation.y = t * .5; g_.rotation.x = Math.sin(t * .3) * .3 }); W.circle(ax, az, .4) }
    // СТОЛ звездочёта: карты, циркуль, книги, свеча; глобус
    { tbl(4.2, -.6, 2, 1, '#4a3424'); bx(1.2, .01, .8, '#d8c8a0', 4, .86, -.6, .1); for (let i = 0; i < 14; i++) bx(.03, .005, .03, '#2a3a6a', 3.6 + (i * .37) % .9, .87, -.9 + (i * .23) % .6); bx(.3, .015, .02, '#8a8a92', 4.6, .87, -.4, .5); bx(.3, .015, .02, '#8a8a92', 4.6, .87, -.4, -.3); for (let i = 0; i < 3; i++) bx(.36, .08, .26, ['#2a3a5a', '#4a2a3a', '#3a4a2a'][i], 5, .89 + i * .08, -.9, i * .2); cand(3.4, .85, -.3); stool(4.2, .3) }
    { cyl(.06, .1, .7, '#5a3e28', -5.6, .35, 2.6, 8); const gl = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 8), lam({ map: tex(cv(32, 16, g => { px(g, '#2a4a7a', 0, 0, 32, 16); for (let i = 0; i < 40; i++) px(g, '#5a8a4a', (i * 11) % 32, 3 + (i * 7) % 10, 3, 2) })) })); W.add(gl, -5.6, 1.05, 2.6); W.anim.push(t => { gl.rotation.y = t * .3 }); W.circle(-5.6, 2.6, .3) }
    // звёздные карты на стенах и в рамах, свитки в бочке, лестница к люку
    for (const [x, z, ry] of [[-6.9, -2.6, Math.PI / 2], [-6.9, .4, Math.PI / 2], [6.9, 1.8, -Math.PI / 2], [6.9, -1.6, -Math.PI / 2]]) frame(x, 1.9, z, 1.3, 1, g => { px(g, '#121232', 0, 0, 24, 18); for (let i = 0; i < 26; i++) px(g, '#e8dcc0', (i * 9 + x * 3 | 0) % 24, (i * 5) % 18, 1, 1); g.strokeStyle = '#d8b86088'; g.beginPath(); g.arc(12, 9, 7, 0, 7); g.stroke(); g.beginPath(); g.moveTo(5, 9); g.lineTo(19, 9); g.stroke() }, ry)
    { barrel(-6.2, -4.3); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .6, 6), M_('#e8dcc0')); s.rotation.z = (i - 3) * .15; W.add(s, -6.3 + (i % 3) * .12, 1.15, -4.3 + (i > 2) * .12) } }
    for (let i = 0; i < 8; i++) bx(.9, .06, .2, '#5a3e28', 6.2, .3 + i * .34, 3.4 - i * .05); for (const d of [-.45, .45]) bx(.06, 2.9, .06, '#4a3424', 6.2 + d, 1.45, 3.2); W.box(6.2, 3.2, .5, .3)
    // телескоп поменьше у окна и подзорная труба на подставке
    { bx(.06, .9, .06, '#5a3e28', -2.4, .45, -4.6); const t2 = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, .9, 8), M_('#b08a40')); t2.rotation.x = -1.2; W.add(t2, -2.4, 1.05, -4.85) }
    cat(-1.6, 0, 2.2, '#8a8a92', .8)
    sconce(-6.85, 3.6, '#c8b0ff', 5); sconce(6.85, -3.8, '#ffb070'); lantern(-1.8, 4.8); lantern(1.8, 4.8); W.lights.push({ x: 0, y: 2.6, z: 1, color: '#9ab0f0', power: 4, dist: 10 })
    dust(50, ['#e8e8ff', '#fff0c0', '#b8c8ff'], [-6, 6, .6, 2.9, -4.6, 4])
    flicker()
  }

  if (kind === 'dice') {
    // ═══ ИГОРНЫЙ ДОМ «СЧАСТЛИВАЯ КОСТЬ»: зелёное сукно, дым, колесо фортуны, карты ═══
    // главный стол для костей
    { const tx = 0, tz = -3.1; bx(2.4, .12, 1.4, '#2a5a3a', tx, .86, tz); for (const [w, d, x, z] of [[2.6, .14, 0, -.75], [2.6, .14, 0, .75], [.14, 1.6, -1.25, 0], [.14, 1.6, 1.25, 0]]) bx(w, .18, d, '#5a3a24', tx + x, .9, tz + z); legs(tx, tz, 2.2, 1.2, .82, '#3a2618'); W.box(tx, tz, 1.3, .8)
      for (const [x, z, c] of [[-.4, .1, '#e8e0d0'], [-.2, .25, '#e8e0d0'], [.45, -.1, '#c83a3a']]) { const d = bx(.14, .14, .14, c, tx + x, 1, tz + z, x * 3); for (let i = 0; i < 3; i++) bx(.03, .005, .03, '#1a1a1a', tx + x + (i - 1) * .04, 1.075, tz + z + (i - 1) * .04, x * 3) }
      for (let i = 0; i < 6; i++) cyl(.06, .06, .03 + (i % 3) * .03, em('#e0b84a', '#5a4010'), tx + .7 + (i % 2) * .14, .95 + (i % 3) * .015, tz - .3 + (i > 2) * .16, 8); bx(.36, .02, .26, '#d8c8a0', tx - .75, .94, tz - .3, .2)
      W.triggers.push({ x: tx, z: tz + 1.2, r: 1, panel: 'dice' }); W.labels.push({ x: tx, y: 1.6, z: tz, text: 'Стол костей', kind: 'door', far: 1 }); W.add(glow('#ffd090', 3.2, .08), tx, 1.6, tz); W.lights.push({ x: tx, y: 2.4, z: tz + .6, color: '#ffc880', power: 9, dist: 7 }) }
    // карточные столы с игроками
    const cardT = (x, z) => { cyl(.8, .8, .1, '#2a5a3a', x, .82, z, 12); cyl(.86, .86, .08, '#5a3a24', x, .8, z, 12); bx(.2, .8, .2, dark, x, .4, z); W.circle(x, z, .75); for (let i = 0; i < 7; i++) bx(.12, .01, .17, i % 3 ? '#e8e0d0' : '#c83a3a', x + Math.cos(i * .9) * .35, .88, z + Math.sin(i * .9) * .3, i); for (let i = 0; i < 4; i++) cyl(.05, .05, .03 + i * .02, em('#e0b84a', '#5a4010'), x + .2, .89 + i * .01, z - .25, 8); cand(x - .2, .87, z - .3); for (const [a, b] of [[-1.15, .35], [1.15, .35]]) bx(.42, .45, .42, dark, x + a, .22, z + b) }
    cardT(-4.2, -1.2); cardT(4.2, -1.2); cardT(-3.6, 2.6)
    // КОЛЕСО ФОРТУНЫ на стене крутится
    { const wx = 4.4, wy = 1.9, wz = -5.08, g_ = new THREE.Group(); for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(.75, 1, i / 12 * 6.28, 6.28 / 12), M_(['#c83a3a', '#e8dcc0', '#2a5a3a'][i % 3])); g_.add(s) } const hub = new THREE.Mesh(new THREE.CircleGeometry(.12, 8), M_('#d8b860')); hub.position.z = .01; g_.add(hub); W.add(g_, wx, wy, wz + .02); const rim = new THREE.Mesh(new THREE.TorusGeometry(.78, .05, 4, 24), M_('#d8b860')); W.add(rim, wx, wy, wz + .03); bx(.1, .2, .05, '#d8b860', wx, wy + .9, wz + .05); let sp = 0, ph = 0; W.anim.push((t, dt = .016) => { if (Math.random() < .002) sp = 6 + Math.random() * 4; sp *= .985; ph += sp * dt; g_.rotation.z = ph }); soft(wx, wy, wz + .4, 2.4, .1, '#ffd090') }
    // стойка с бутылками
    { bx(.4, 1, 3, '#4a3020', -6.6, .5, -3.3); bx(.5, .1, 3.2, '#5a3a24', -6.6, 1.02, -3.3); W.box(-6.6, -3.3, .25, 1.55); for (let i = 0; i < 8; i++) { bx(.1, .3, .1, ['#2f5a3a', '#4a2a1a', '#6a5a2a', '#2a3a5a'][i % 4], -6.85, 1.85, -4.6 + i * .36); bx(.04, .1, .04, '#8a6a3a', -6.85, 2.05, -4.6 + i * .36) } bx(.4, .06, 3, dark, -6.85, 1.68, -3.3); for (let i = 0; i < 3; i++) { cyl(.07, .06, .16, '#c8902a', -6.55, 1.16, -4 + i * .5, 8) } }
    // доска с должниками, подсвечник, сундук ставок, дым под потолком
    { bx(1.4, .9, .05, '#3a2a1a', -2.8, 1.9, -5.08); for (let i = 0; i < 6; i++) bx(.36, .22, .01, '#e8dcc0', -3.25 + (i % 3) * .45, 2.1 - ((i / 3) | 0) * .34, -5.05); bx(.02, .02, .01, '#c83a3a', -3.25, 2.18, -5.04) }
    { bx(.9, .55, .6, '#4a2a1a', 6.3, .28, 3.6); bx(.94, .08, .64, '#d8b860', 6.3, .55, 3.6); W.box(6.3, 3.6, .48, .35); for (let i = 0; i < 6; i++) cyl(.06, .06, .03, em('#e0b84a', '#5a4010'), 6.1 + (i % 3) * .15, .6, 3.5 + (i > 2) * .15, 8) }
    dust(36, ['#a8a0a8', '#c8b8a8', '#8a8090'], [-6, 6, 2, 2.9, -4, 4]); dust(18, ['#e8e0c0'], [-6, 6, .5, 2, -4, 4])
    // кот-талисман на сундуке
    cat(6.2, .6, 3.5, '#e8e0d0', -.6)
    sconce(-6.85, 1.2, '#ffb070', 6); sconce(6.85, 1, '#ffb070', 6); sconce(-1.4, -5.05); lantern(-1.8, 4.8); lantern(1.8, 4.8); W.lights.push({ x: -4, y: 2.2, z: -1, color: '#c8ffb0', power: 4, dist: 6 }); W.lights.push({ x: 4, y: 2.2, z: -1, color: '#c8ffb0', power: 4, dist: 6 })
    flicker()
  }

  if (kind === 'museum') {
    // ═══ ДОМ-МУЗЕЙ ЕВСЕЯ: витрины под стеклом, скелет виверны, бархатные канаты ═══
    desk(0, -3.3, 3, 'Коллекционер', 'museum'); { bx(.4, .04, .3, '#2a3a4a', -.8, 1.08, -3.3, .2); bx(.36, .03, .26, '#e8dcc0', -.8, 1.11, -3.3, .2); cyl(.1, .1, .06, '#c8c0b0', .7, 1.1, -3.25, 10); const lp = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .12, 8), lam({ color: '#c8e0f0', transparent: true, opacity: .6 })); W.add(lp, .9, 1.12, -3.4); cand(1.25, 1.08, -3.15) }
    // витрины с экспонатами вдоль стен
    const vit = (x, z, id, q, c) => { bx(.7, .9, .7, '#4a3424', x, .45, z); bx(.76, .06, .76, '#d8b860', x, .92, z); const gl_ = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, .6), lam({ color: '#c8e0f0', transparent: true, opacity: .18 })); W.add(gl_, x, 1.25, z); W.add(iconSprite(id, q, .45), x, 1.22, z); soft(x, 1.25, z, 1.2, .14, c || '#ffe0a0'); bx(.3, .12, .02, '#e8dcc0', x, .6, z + .36); W.box(x, z, .38, .38) }
    ;[['wolffang', 0, -6.2, -3.6], ['silk', 0, -6.2, -2], ['tusk', 0, -6.2, -.4], ['bone', 0, -6.2, 1.2, '#e0e0ff'], ['coal', 0, 6.2, -3.6, '#ff8a3a'], ['iceshard', 0, 6.2, -2, '#a0d8ff'], ['pearl', 0, 6.2, -.4, '#c8a0ff'], ['seal', 0, 6.2, 1.2], ['scale', 0, 6.2, 2.8, '#ff6a4a']].forEach(([id, q, x, z, c]) => vit(x, z, id, q, c))
    // СКЕЛЕТ ВИВЕРНЫ на постаменте посреди зала
    { const sx = -2.6, sz = .6, B = '#e0d8c0', D = '#b8b098'; bx(3.2, .3, 1.6, '#3e393d', sx, .15, sz); bx(3.3, .05, 1.7, '#d8b860', sx, .31, sz); W.box(sx, sz, 1.65, .85)
      for (let i = 0; i < 11; i++) { const x = sx - 1.2 + i * .24, y = .9 + Math.sin(i / 10 * Math.PI) * .25; bx(.16, .14, .14, B, x, y, sz); if (i > 2 && i < 8) for (const s of [-1, 1]) { const rb = bx(.04, .4, .04, D, x, y - .18, sz + s * .14); rb.rotation.x = s * .4 } }
      bx(.4, .24, .26, B, sx + 1.45, 1.05, sz); bx(.36, .1, .18, D, sx + 1.75, .95, sz); for (const s of [-1, 1]) { bx(.1, .3, .06, D, sx + 1.4, 1.3, sz + s * .1, 0).rotation.z = -.6; bx(.05, .05, .02, '#1a1410', sx + 1.55, 1.1, sz + s * .13) }
      for (const s of [-1, 1]) { const w1 = bx(.05, .05, 1, D, sx - .2, 1.4, sz + s * .6); w1.rotation.x = s * -.6; for (let k = 0; k < 4; k++) { const f = bx(.03, .03, .8, D, sx - .5 + k * .2, 1.55, sz + s * 1); f.rotation.y = (k - 1.5) * .3 } }
      for (const x of [-.6, .6]) { bx(.06, .5, .06, D, sx + x, .55, sz + .12); bx(.06, .5, .06, D, sx + x, .55, sz - .12) } for (let i = 0; i < 6; i++) bx(.1, .1, .1, B, sx - 1.3 - i * .14, .9 - i * .09, sz)
      bx(.5, .14, .03, '#e8dcc0', sx, .45, sz + .82); soft(sx, 1.2, sz, 3.6, .07, '#ffe0b0') }
    // бархатные канаты на столбиках вокруг скелета
    for (let i = 0; i < 6; i++) { const x = -4.6 + (i % 3) * 2, z = i < 3 ? -.7 : 1.9; bx(.08, .8, .08, '#d8b860', x, .4, z); cyl(.06, .06, .08, '#d8b860', x, .82, z, 8); W.circle(x, z, .12); if (i % 3 < 2) { const rp = bx(2, .05, .05, '#8a1a2a', x + 1, .65, z); rp.scale.y = 1 } }
    // картины в рамах, огромная рыба на стене, доспех древнего царя
    frame(-3.6, 2.1, -5.08, 1.6, 1.1, g => { px(g, '#3a4a5a', 0, 0, 24, 10); px(g, '#4a6a3a', 0, 10, 24, 8); px(g, '#e8c870', 17, 3, 3, 3); px(g, '#2a2a30', 6, 6, 5, 6); px(g, '#7a2a2a', 7, 4, 3, 3); for (let i = 0; i < 6; i++) px(g, '#3a5a2a', 2 + i * 4, 9, 2, 2) })
    frame(3.4, 2.1, -5.08, 1.6, 1.1, g => { px(g, '#1a1418', 0, 0, 24, 18); px(g, '#c8a070', 8, 3, 8, 9); px(g, '#2a1a12', 8, 3, 8, 3); px(g, '#e8dcc0', 10, 7, 1, 1); px(g, '#e8dcc0', 13, 7, 1, 1); px(g, '#7a2a3a', 6, 12, 12, 6); px(g, '#d8b860', 10, 1, 4, 2) })
    { const fx_ = 0, fy = 2.4, fz = -5.05; bx(1.8, .5, .05, '#5a3e28', fx_, fy, fz); bx(1.3, .32, .1, '#6a8aa0', fx_, fy, fz + .05); bx(.3, .4, .08, '#5a7a90', fx_ - .75, fy, fz + .06); bx(.04, .04, .02, '#1a1a1a', fx_ + .52, fy + .05, fz + .12); bx(.5, .08, .08, '#8aaabf', fx_, fy + .2, fz + .07) }
    { W.add(boxM(.12, 1.2, .12, dark), 4.4, .6, 3.6); bx(.6, .08, .6, '#d8b860', 4.4, .04, 3.6); W.add(iconSprite('armor', 4, 1.1), 4.4, 1.55, 3.7); soft(4.4, 1.5, 3.7, 1.8, .14, '#ffd070'); W.circle(4.4, 3.6, .38); bx(.4, .1, .02, '#e8dcc0', 4.4, .35, 3.92) }
    // глобус и касса с билетами у входа
    { cyl(.06, .1, .7, '#5a3e28', -5.6, .35, 3.6, 8); const gl = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 8), lam({ map: tex(cv(32, 16, g => { px(g, '#2a4a7a', 0, 0, 32, 16); for (let i = 0; i < 40; i++) px(g, '#8a7a4a', (i * 11) % 32, 3 + (i * 7) % 10, 3, 2) })) })); W.add(gl, -5.6, 1.02, 3.6); W.anim.push(t => { gl.rotation.y = t * .25 }); W.circle(-5.6, 3.6, .3) }
    { tbl(2.4, 4.2, 1, .6, '#4a3424'); for (let i = 0; i < 5; i++) bx(.12, .01, .2, '#e8c890', 2.2 + i * .08, .86 + i * .005, 4.2, i * .2) }
    sconce(-6.85, 4.2, '#ffc880'); sconce(6.85, 4.4, '#ffc880'); sconce(-1.7, -5.05); sconce(1.7, -5.05); lantern(-1.8, 5); lantern(1.2, 5.1); W.lights.push({ x: -2.6, y: 2.6, z: .6, color: '#ffe0b0', power: 7, dist: 8 })
    dust(30, ['#e8dcc0', '#f0e8d8'], [-6, 6, .4, 2.6, -4, 4])
    flicker()
  }

  if (kind === 'shelter') {
    // ═══ ПРИЮТ «ТЁПЛЫЙ НОС»: клетки и вольеры, хомячье колесо, кошачья башня, будки, волк за решёткой ═══
    desk(0, -3.3, 3.4, 'Хозяйка приюта', 'shelter'); { for (let i = 0; i < 3; i++) cyl(.16, .12, .08, '#c8c0b0', -1.1 + i * .3, 1.1, -3.25, 10); bx(.5, .3, .3, '#c8a060', 1.1, 1.2, -3.3); bx(.3, .02, .2, '#e8dcc0', .4, 1.07, -3.1, .3); cand(1.5, 1.08, -3.05) }
    const zoo = (k, x, z, R0, yaw = 0) => { const q = creature(k); W.add(q.g, x, 0, z); q.yaw = q.yawT = yaw; let tx = x, tz = z, w = Math.random() * 3; W.anim.push((t, dt) => { const p = q.g.position; let v = 0; if ((w -= dt) <= 0) { const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz); if (l < .08) { w = 1 + Math.random() * 4; const a = Math.random() * 6.28; tx = x + Math.cos(a) * R0 * Math.random(); tz = z + Math.sin(a) * R0 * Math.random() } else { v = .8; const s_ = Math.min(l, dt * v); p.x += dx / l * s_; p.z += dz / l * s_; q.face(Math.atan2(dx, dz)) } } q.update(dt, v) }); return q }
    const bars = (x, z, w, d, h = 1.1, c = '#4a4048') => { for (let i = 0; i <= Math.round(w / .22); i++) bx(.04, h, .04, c, x - w / 2 + i * .22, h / 2, z + d / 2); for (let i = 0; i <= Math.round(d / .22); i++) { bx(.04, h, .04, c, x - w / 2, h / 2, z - d / 2 + i * .22); bx(.04, h, .04, c, x + w / 2, h / 2, z - d / 2 + i * .22) } bx(w + .08, .06, .06, c, x, h, z + d / 2); bx(.06, .06, d, c, x - w / 2, h, z); bx(.06, .06, d, c, x + w / 2, h, z); W.box(x, z, w / 2 + .05, d / 2 + .05) }
    // ХОМЯКИ: стеклянный ящик на столе, опилки, колесо крутится
    { const x = -4.6, z = -4.2; tbl(x, z, 2, 1.1, '#6a4a30'); const gl_ = new THREE.Mesh(new THREE.BoxGeometry(1.8, .6, .9), lam({ color: '#c8e0f0', transparent: true, opacity: .22 })); W.add(gl_, x, 1.16, z); bx(1.78, .06, .88, '#e8d098', x, .89, z); for (let i = 0; i < 14; i++) bx(.06, .02, .06, '#d8b878', x - .8 + (i * .13) % 1.6, .93, z - .35 + (i * .29) % .7)
      const wh = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, m = boxM(.05, .05, .2, M_('#c8a040')); m.position.set(Math.cos(a) * .22, Math.sin(a) * .22, 0); wh.add(m) } W.add(wh, x + .55, 1.17, z); W.anim.push(t => { wh.rotation.z = -t * 4 }); bx(.04, .3, .04, '#8a6a2a', x + .55, 1.03, z - .14)
      for (const [dx, dz] of [[-.5, 0], [.1, .18], [-.2, -.2]]) { const q = zoo('hamster', x + dx, z + dz, .25); q.g.scale.multiplyScalar(.45); q.g.position.y = .92; const y0 = q.g.position; W.anim.push(() => { y0.y = .92 }) } }
    // КОШАЧЬЯ БАШНЯ: полки, обмотанный столб, кот на верхушке
    { const x = 5.6, z = -4; bx(.2, 2.2, .2, '#c8a878', x, 1.1, z); for (const [y, w] of [[.5, 1], [1.2, .8], [1.9, .9]]) { bx(w, .08, w, '#8a5a3a', x, y, z); bx(w - .1, .06, w - .1, '#b87a4a', x, y + .07, z) } for (let i = 0; i < 9; i++) bx(.24, .04, .24, '#d8c098', x, .6 + i * .12, z); W.box(x, z, .5, .5); const top = creature('cat'); W.add(top.g, x, 1.98, z); top.yaw = top.yawT = .4; W.anim.push((t, dt) => top.update(dt, 0)); zoo('cat', 4.4, -1.6, .9, -1); zoo('cat', 5.4, .8, .7, 2) }
    // СОБАКИ: две будки и миски
    for (const [x, z] of [[-5.4, .2], [-5.4, 2.4]]) { bx(1, .8, 1, '#a8703a', x, .4, z); const rf = boxM(1.2, .1, 1.2, M_('#7a3a2a')); rf.rotation.z = .12; W.add(rf, x, .86, z); bx(.04, .5, .5, '#2a1a12', x + .51, .3, z); W.box(x, z, .55, .55); cyl(.16, .12, .08, '#c8c0b0', x + .9, .04, z + .4, 10) }
    zoo('dog', -4, 1.2, 1); zoo('dog', -3.4, 3.2, .8, 2.4)
    // ВОЛК за решёткой: сено, кость, рычит, если подойти
    { const x = 4.6, z = 3.1; bars(x, z, 3, 2.2, 1.4); for (let i = 0; i < 10; i++) bx(.5, .08, .4, i % 2 ? '#c8a858' : '#b89848', x - 1 + (i % 4) * .6, .04, z - .8 + ((i / 4) | 0) * .6, i); bx(.5, .06, .08, '#efe6d2', x + .6, .05, z + .5, .4); const wf = zoo('wolf', x, z, .7, -2); W.anim.push((t, dt, hh) => { if (hh && Math.hypot(hh.x - x, hh.z - z) < 2.4 && Math.random() < dt * .25) wf.play?.('roar') }); W.labels.push({ x, y: 2, z, text: 'Волк. Пальцы не совать', kind: 'npc', far: 1 }) }
    // новые жильцы: мирные гуляют по залу, сова и ворон сидят на жёрдочках
    zoo('hedgehog', -2.9, -.9, .7, .6); zoo('raccoon', 2.6, -1.3, .7, 2); zoo('turtle', -1.6, .3, .6, -1); zoo('goat', 1.9, 1, .9, 1.4); zoo('fox', 2.2, 3.6, .7, -2.2)
    for (const [k, x, z] of [['owl', -6.1, -1.7], ['raven', 6.2, -2.3]]) { bx(.08, 1.5, .08, '#6a4a30', x, .75, z); bx(.8, .07, .07, '#8a5a3a', x, 1.5, z); const q = creature(k); q.hover = 0; W.add(q.g, x, 1.52, z); q.g.scale.setScalar(.8); q.yaw = q.yawT = 0; W.circle(x, z, .2); W.anim.push((t, dt) => q.update(dt, 0)) }
    // мешки корма, ведро воды, плакат «Возьми друга домой»
    for (const [x, z] of [[2.4, -4.6], [2.9, -4.4]]) { bx(.5, .6, .4, '#d8c8a0', x, .3, z, x); W.circle(x, z, .3) } cyl(.22, .2, .4, '#6a6a72', -2.6, .2, -4.4, 10); W.circle(-2.6, -4.4, .25)
    frame(-1.8, 2.1, -5.08, 1.1, .8, (g, w, h) => { px(g, '#e8d2a8', 0, 0, w, h); for (const [x, y] of [[9, 8], [12, 6], [15, 8], [8, 11], [16, 11]]) px(g, '#7a3a2a', x, y, 2, 2); px(g, '#7a3a2a', 10, 10, 5, 4); px(g, '#5a3a24', 3, 2, 18, 1); px(g, '#5a3a24', 3, 15, 18, 1) })
    sconce(-6.85, -1.4); sconce(6.85, -1.6); sconce(-3, -5.05); sconce(3, -5.05, '#ffb070'); lantern(-1.8, 4.8); lantern(1.8, 4.8); W.lights.push({ x: 0, y: 2.6, z: 0, color: '#ffb880', power: 6, dist: 10 })
    dust(22, ['#e8d8b0', '#ffffff'], [-6, 6, .3, 2.4, -4.5, 4])
    flicker()
  }

  if (kind === 'clock') {
    // ═══ ДОМ ЧАСОВЩИКА ТИКА: шестерни на стенах, маятник, кукушки, заводной страж, сундук с рунами ═══
    // СУНДУК С РУННЫМ ЗАМКОМ
    { const cx = 0, cz = -3.3; bx(1.6, .7, .9, '#4a2e1c', cx, .35, cz); bx(1.66, .08, .96, '#b08a40', cx, .7, cz); const lid = bx(1.6, .25, .9, '#5a3a24', cx, .86, cz); for (const d of [-.6, 0, .6]) bx(.08, .98, .96, '#8a6a2a', cx + d, .49, cz); W.box(cx, cz, .85, .5)
      const runes = []; for (let i = 0; i < 4; i++) { const m = bx(.18, .18, .02, em('#62d3b0', '#2a8a6a'), cx - .45 + i * .3, .45, cz + .47); runes.push(m) } W.anim.push(t => runes.forEach((m, i) => m.material.emissive.setRGB(.1, .4 + Math.sin(t * 2 + i) * .2, .3)))
      soft(cx, .6, cz + .6, 2, .14, '#62d3b0'); W.triggers.push({ x: cx, z: cz + 1.05, r: .95, panel: 'clock' }); W.labels.push({ x: cx, y: 1.5, z: cz + .3, text: 'Сундук с рунами', kind: 'door', far: 1 }) }
    // ШЕСТЕРНИ на задней стене, разные, крутятся навстречу
    gear(-2.6, 2, -5.08, .6, '#b08a40', .4); gear(-1.66, 1.5, -5.06, .38, '#8a6a2a', -.63); gear(-3.5, 1.1, -5.06, .42, '#9a7a3a', -.57); gear(2.4, 2.1, -5.08, .7, '#8a6a2a', -.3); gear(3.5, 1.4, -5.06, .4, '#b08a40', .52); gear(1.5, 1.2, -5.06, .3, '#a08040', .7)
    // НАПОЛЬНЫЕ ЧАСЫ с качающимся маятником
    { const x = -5.6, z = -4.6; bx(.9, 2.6, .5, '#4a2e1c', x, 1.3, z); const fc = new THREE.Mesh(new THREE.CircleGeometry(.3, 14), M_('#e8dcc0')); W.add(fc, x, 2.2, z + .26); const hd_ = bx(.03, .22, .01, '#1a1410', x, 2.28, z + .27), mn = bx(.02, .28, .01, '#1a1410', x, 2.2, z + .275); const pd = new THREE.Group(); const rod = boxM(.03, .9, .02, M_('#b08a40')); rod.position.y = -.45; pd.add(rod); const bob = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .04, 12), em('#d8b060', '#4a3010')); bob.rotation.x = Math.PI / 2; bob.position.y = -.9; pd.add(bob); W.add(pd, x, 1.75, z + .27); W.box(x, z, .5, .3); W.anim.push(t => { pd.rotation.z = Math.sin(t * 2.6) * .35; mn.rotation.z = -t * .5; hd_.rotation.z = -t * .04 }) }
    // КУКУШКИ на стенах
    for (const [x, z, ry] of [[-6.9, -2, Math.PI / 2], [-6.9, 0, Math.PI / 2], [6.9, -2.4, -Math.PI / 2], [6.9, -.2, -Math.PI / 2], [6.9, 2, -Math.PI / 2]]) { const g_ = new THREE.Group(), a = (w, h, d, c, px_, py, pz) => { const m = boxM(w, h, d, M_(c)); m.position.set(px_, py, pz); g_.add(m); return m }; a(.5, .5, .2, '#5a3a24', 0, 0, 0); a(.6, .08, .26, '#3a2618', 0, .3, 0); const f = new THREE.Mesh(new THREE.CircleGeometry(.16, 12), M_('#e8dcc0')); f.position.z = .11; g_.add(f); const bird = a(.08, .08, .1, '#c8a040', 0, .18, .1); for (const s of [-1, 1]) a(.03, .3, .03, '#b08a40', s * .08, -.4, .02); g_.rotation.y = ry; W.add(g_, x, 2, z); const ph = Math.random() * 20; W.anim.push(t => { const k = (t + ph) % 14; bird.position.z = k < .8 ? .1 + Math.sin(k / .8 * Math.PI) * .18 : .1 }) }
    // ВЕРСТАК часовщика: мелкие детали, лупа на штативе, лампа
    { tbl(4.4, -3.6, 2.2, 1, '#4a3424'); for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.03 + (i % 3) * .02, .03 + (i % 3) * .02, .01, 8), M_(i % 2 ? '#b08a40' : '#8a8a92')); W.add(c, 3.6 + (i * .37) % 1.5, .86, -3.9 + (i * .23) % .6) } bx(.04, .5, .04, '#2a2628', 5.2, 1.1, -3.9); const lens = new THREE.Mesh(new THREE.TorusGeometry(.12, .02, 4, 12), M_('#b08a40')); lens.rotation.x = -1; W.add(lens, 5.1, 1.32, -3.7); const gl_ = new THREE.Mesh(new THREE.CircleGeometry(.11, 12), lam({ color: '#c8e0f0', transparent: true, opacity: .35 })); gl_.rotation.x = -1; W.add(gl_, 5.1, 1.32, -3.7); bx(.16, .2, .16, '#2a2628', 3.5, .95, -3.9); bx(.12, .14, .12, '#ffd090', 3.5, .96, -3.9); soft(3.5, 1, -3.9, 1.3, .16); stool(4.4, -2.75) }
    // ЗАВОДНОЙ СТРАЖ: настоящий механизм, покачивается и скрипит
    { const q = creature('automat'); W.add(q.g, -4.6, 0, 1.4); q.yaw = q.yawT = .5; W.circle(-4.6, 1.4, .5); W.anim.push((t, dt) => q.update(dt, 0)); const key = new THREE.Group(); for (const s of [-1, 1]) { const w_ = boxM(.18, .1, .03, M_('#b08a40')); w_.position.x = s * .12; key.add(w_) } W.add(key, -4.6, 1.6, .95); W.anim.push(t => { key.rotation.z = t * 1.5 }) }
    // механическая птица в клетке, ящики с деталями, большие шестерни на полу
    { const cx = 3.6, cz = 2.6; cyl(.3, .3, .05, '#b08a40', cx, 1.5, cz, 10); cyl(.32, .32, .05, '#b08a40', cx, .9, cz, 10); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; bx(.015, .6, .015, '#b08a40', cx + Math.cos(a) * .3, 1.2, cz + Math.sin(a) * .3) } const bird = bx(.12, .1, .18, '#8ab0c0', cx, 1.15, cz); tbl(cx, cz, .8, .8, '#3a2618'); W.anim.push(t => { bird.rotation.y = Math.sin(t * 3) * .8; bird.position.y = 1.12 + Math.abs(Math.sin(t * 6)) * .04 }) }
    { crate(6.2, 4.2); crate(5.5, 4.5, .6); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .05, 10), M_(i % 2 ? '#b08a40' : '#8a8a92')); W.add(c, 6.2 + (i % 2) * .1, .83 + i * .05, 4.2) } }
    { const g_ = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .1, 18), M_('#6a5a3a')); W.add(g_, -2.4, .05, 3.6); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; bx(.12, .1, .16, '#6a5a3a', -2.4 + Math.cos(a) * .64, .05, 3.6 + Math.sin(a) * .64, -a) } W.circle(-2.4, 3.6, .7) }
    // тиканье: маленькие искорки у шестерней
    dust(20, ['#ffe0a0', '#c8a050'], [-3.8, 3.8, 1, 2.6, -4.9, -4.6])
    sconce(-6.85, 3.2, '#ffc880'); sconce(6.85, 3.6, '#ffc880'); sconce(-.8, -5.05); lantern(-1.8, 4.8); lantern(1.8, 4.8); W.lights.push({ x: 0, y: 2.6, z: .3, color: '#ffc880', power: 5, dist: 10 })
    dust(28, ['#e8dcc0', '#c8b890'], [-6, 6, .4, 2.6, -4, 4])
    flicker()
  }
  if (kind === 'home') {
    // ═══ КОМНАТА ГЕРОЯ: здесь он просыпается каждое утро ═══
    { const x = -2.6; bx(1.5, .4, 2.5, '#5a3e28', x, .2, -2.35); bx(1.36, .18, 2.3, '#d8ccb0', x, .49, -2.35); bx(1.4, .12, 1.4, '#6a3a3a', x, .62, -1.85); bx(1.42, .04, .12, '#8a4a44', x, .69, -1.2); bx(1, .16, .5, '#efe6d0', x, .66, -3.25); bx(1.56, 1.1, .14, '#4a3222', x, .7, -3.62); bx(.14, .9, .14, '#4a3222', x - .72, .45, -1.15); bx(.14, .9, .14, '#4a3222', x + .72, .45, -1.15); W.box(x, -2.35, .78, 1.3) }
    { bx(.95, .5, .55, '#4a2e1c', -2.6, .25, -.55); bx(.98, .06, .58, '#8a6a3a', -2.6, .5, -.55); bx(.98, .5, .06, '#8a6a3a', -2.6, .25, -.26); bx(.14, .16, .04, '#d8b050', -2.6, .4, -.22); W.box(-2.6, -.55, .5, .3); W.triggers.push({ x: -2.6, z: .45, r: .72, panel: 'chest' }); W.labels.push({ x: -2.6, y: 1.15, z: -.55, text: 'Сундук', kind: 'door', far: 1 }) }
    W.triggers.push({ x: -1.35, z: -2.3, r: .62, panel: 'homebed' }); W.labels.push({ x: -2.6, y: 1.5, z: -2.6, text: 'Ваша кровать', kind: 'door', far: 1 }); trophyShelf(W, hero, { x: -4.3, z0: -.1, z1: 2.3, side: -1, bx })
    tbl(2.3, -2.7, 1.3, .8, '#5a3e28'); cand(2.0, .85, -2.7); bx(.5, .06, .36, '#efe6d0', 2.6, .87, -2.6); bx(.36, .45, .36, '#4a3424', 2.3, .22, -1.8)
    { bx(1, 2.1, .7, '#4a3424', 3.9, 1.05, -.9); bx(.04, 1.9, .02, '#2a1a12', 3.9, 1.05, -.54); bx(.08, .08, .04, '#b08a40', 3.84, 1.1, -.53); bx(.08, .08, .04, '#b08a40', 3.96, 1.1, -.53); W.box(3.9, -.9, .55, .4) }
    { const wn = bx(1.1, .9, .05, em('#8ab0e0', '#2a4a7a'), .7, 1.75, -3.76); for (const d of [-.3, .3]) bx(.05, .9, .07, '#3a2618', .7 + d * .9, 1.75, -3.73); bx(1.1, .05, .07, '#3a2618', .7, 1.75, -3.73); bx(1.3, .1, .2, '#4a3222', .7, 1.25, -3.68); W.add(glow('#9ab8e8', 3, .16), .7, 1.3, -2.6); W.lights.push({ x: .7, y: 1.8, z: -2.9, color: '#9ab8e8', power: 6, dist: 7 }); void wn }
    bx(2.4, .02, 1.5, '#6a2a30', .3, .01, .3); bx(2.1, .021, 1.2, '#8a3a3a', .3, .012, .3)
    { bx(1.4, .06, .3, '#5a3e28', -3.6, 1.6, 1.6); for (let i = 0; i < 4; i++) cyl(.07, .08, .2 + i % 2 * .1, ['#5a8a6a', '#a8603a', '#c8b890', '#6a5a8a'][i], -4.1 + i * .3, 1.74, 1.6) }
    { bx(.5, .5, .5, '#6a5a44', 3.9, .25, 2.4); W.box(3.9, 2.4, .3, .3); bx(.9, .9, .05, '#3a2a20', 4.55, 1.5, 1.2, Math.PI / 2) }
    sconce(-4.55, 2.4, '#ffc880'); W.lights.push({ x: 1.6, y: 2, z: -2.2, color: '#ffb070', power: 5, dist: 7 })
    dust(22, ['#e8dcc0', '#c8b890'], [-3.6, 3.6, .3, 2.4, -3.4, 2.6]); flicker()
  }
  if (kind === 'wake') {
    // ═══ КОМНАТА ГЕРОЯ: родной дом из Старого Бора, который проснулся посреди Сада. Тёплая свеча против холодного бирюзового света из окон ═══
    // КРОВАТЬ с лоскутным одеялом и смятой подушкой
    { const bxx = -4.6, bz = -3.2; bx(1.7, .45, 2.6, '#5a3a24', bxx, .22, bz); bx(1.8, 1.1, .14, '#4a2e1c', bxx, .55, bz - 1.3); bx(1.8, .6, .12, '#4a2e1c', bxx, .3, bz + 1.3); for (const s of [-1, 1]) { bx(.12, 1.3, .12, '#3a2414', bxx + s * .86, .65, bz - 1.3); bx(.12, .8, .12, '#3a2414', bxx + s * .86, .4, bz + 1.3) }
      bx(1.56, .14, 2.4, '#e8dcc6', bxx, .52, bz); const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.66, .12, 1.7), lam({ map: tex(cv(20, 20, g => { const C = ['#8a3a44', '#3a5a7a', '#c8a050', '#4a6a3a', '#7a4a6a', '#a8642a']; for (let y = 0; y < 20; y += 5) for (let x = 0; x < 20; x += 5) { px(g, C[((x * 3 + y * 7) / 5 | 0) % 6], x, y, 5, 5); px(g, '#ffffff22', x, y, 5, 1); px(g, '#00000033', x + 4, y, 1, 5) } for (let i = 0; i < 20; i += 2) px(g, '#e8dcc6', i, 0, 1, 20) })) })); quilt.rotation.z = .02; W.add(quilt, bxx, .62, bz + .3); bx(1.6, .1, .3, '#8a3a44', bxx + .05, .64, bz + 1.12, .05)
      const pil = bx(.9, .2, .5, '#f0e8d8', bxx - .1, .7, bz - .9, .12); pil.rotation.z = .08; bx(.5, .02, .3, '#d8ccb4', bxx - .1, .81, bz - .9); W.box(bxx, bz, .9, 1.35)
      W.triggers.push({ x: bxx + 1.35, z: bz + .3, r: .85, panel: 'wake', d: 'bed' }); W.labels.push({ x: bxx, y: 1.6, z: bz, text: 'Ваша кровать', kind: 'door', far: 1 }) }
    // ТУМБОЧКА со свечой, кружкой и старым письмом
    { const tx = -3.1, tz = -4.3; bx(.6, .6, .5, '#5a3e28', tx, .3, tz); bx(.66, .05, .56, '#6a4a32', tx, .62, tz); bx(.4, .2, .02, '#4a2e1c', tx, .38, tz + .26); bx(.06, .03, .02, '#c8a050', tx, .38, tz + .28); cand(tx - .1, .64, tz - .05); cyl(.07, .06, .14, '#8a6a4a', tx + .16, .71, tz + .05, 8); bx(.22, .01, .16, '#e8dcc0', tx + .12, .65, tz - .12, .4); bx(.05, .02, .05, '#a02a2a', tx + .12, .66, tz - .12); W.box(tx, tz, .32, .27) }
    // ПИСЬМЕННЫЙ СТОЛ: дневник, перо, чернильница, карта Старого Бора, деревянный меч из детства
    { const dx = 1.6, dz = -4.3; bx(2.2, .1, .9, '#6a4a32', dx, .8, dz); legs(dx, dz, 2.2, .9); bx(2.1, .5, .06, '#4a2e1c', dx, .55, dz - .4)
      bx(.5, .05, .36, '#5a2a2a', dx - .3, .87, dz + .05, .15); bx(.46, .03, .32, '#e8dcc0', dx - .3, .9, dz + .05, .15); for (let i = 0; i < 5; i++) bx(.3 - (i % 2) * .08, .005, .015, '#4a3a2a', dx - .32, .915, dz - .05 + i * .05, .15); bx(.02, .24, .02, '#f0ece0', dx - .02, .98, dz + .12, 0).rotation.z = .5; cyl(.05, .05, .07, '#1a1410', dx + .1, .89, dz - .2, 8)
      bx(.8, .005, .55, '#c8b088', dx + .65, .86, dz + .05, -.12); for (let i = 0; i < 8; i++) bx(.05 + (i % 3) * .04, .006, .05, ['#4a6a3a', '#6a4a2a', '#3a5a7a'][i % 3], dx + .4 + (i * .13) % .5, .865, dz - .12 + (i * .11) % .35); bx(.03, .006, .03, '#a02a2a', dx + .7, .866, dz)
      W.add(iconSprite('w_wood', 0, .55), dx + 1.4, .95, dz - .35); cand(dx + .9, .85, dz - .3); stool(dx - .4, dz + .9); W.box(dx, dz, 1.12, .48)
      W.triggers.push({ x: dx - .3, z: dz + 1.25, r: .8, panel: 'wake', d: 'diary' }); W.labels.push({ x: dx - .3, y: 1.5, z: dz, text: 'Дневник', kind: 'door', far: 1 }) }
    // ШКАФ с приоткрытой дверцей, в нём старый плащ и шарф
    { const wx = 5.9, wz = -3.8; bx(1, 2.4, .7, '#5a3a24', wx, 1.2, wz); bx(1.06, .1, .76, '#4a2e1c', wx, 2.45, wz); const door = bx(.48, 2.1, .05, '#6a4a32', wx - .6, 1.15, wz + .55, -.9); bx(.48, 2.1, .05, '#6a4a32', wx + .24, 1.15, wz + .36); bx(.04, .1, .04, '#c8a050', wx + .05, 1.2, wz + .4); bx(.3, 1.1, .1, '#3a4a5a', wx - .2, 1.4, wz + .1); bx(.1, .6, .06, '#a02a2a', wx + .05, 1.5, wz + .15); W.box(wx, wz, .55, .4); door.scale.y = 1 }
    // СУНДУК у кровати с замочком
    { const cx = -4.6, cz = -.9; bx(1.1, .55, .6, '#6a4a32', cx, .28, cz); bx(1.14, .08, .64, '#8a6a2a', cx, .56, cz); bx(1.12, .2, .62, '#5a3a24', cx, .68, cz); for (const d of [-.35, .35]) bx(.08, .78, .64, '#8a6a2a', cx + d, .39, cz); bx(.12, .14, .04, '#c8a050', cx, .45, cz + .32); W.box(cx, cz, .58, .34)
      W.triggers.push({ x: cx + .2, z: cz + .95, r: .75, panel: 'wake', d: 'chest' }); W.labels.push({ x: cx, y: 1.3, z: cz, text: 'Сундук', kind: 'door', far: 1 }) }
    trophyShelf(W, hero, { x: 6.68, z0: .5, z1: 3.3, side: 1, bx })
    // ЗЕРКАЛО у шкафа: в отражении на миг мелькают змеиные глаза
    { const mx = 6.85, mz = -.8; bx(.08, 1.6, .9, '#6a4a1a', mx, 1.4, mz); const gl_ = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.4), lam({ color: '#8aa8b0', emissive: '#1a2a30' })); gl_.rotation.y = -Math.PI / 2; W.add(gl_, mx - .05, 1.4, mz); const eyes = []; for (const d of [-.1, .1]) { const e = bx(.01, .04, .08, em('#ffd04a', '#c09010'), mx - .06, 1.7, mz + d); e.visible = false; eyes.push(e) } W.anim.push(t => { const on = (t % 17) < .5; eyes.forEach(e => e.visible = on) })
      W.triggers.push({ x: mx - 1, z: mz, r: .75, panel: 'wake', d: 'mirror' }); W.labels.push({ x: mx - .2, y: 2.4, z: mz, text: 'Зеркало', kind: 'door', far: 1 }) }
    // МАЛЕНЬКИЙ ОЧАГ с чайником, полка с книгами и игрушками
    fireplace(-1.6, -4.85, 1.4); soft(-1.6, .9, -4.1, 3, .08); { cyl(.16, .2, .24, '#3a3a40', -1.2, 2.47, -4.9, 8); bx(.12, .04, .04, '#3a3a40', -1.02, 2.52, -4.9); bx(.2, .26, .08, '#c8b088', -2, 2.5, -4.95); bx(.16, .2, .01, '#7a5a3a', -2, 2.5, -4.9) }
    { for (const y of [1.5, 2.1]) bx(.4, .06, 1.8, dark, -6.75, y, 1.4); for (let i = 0; i < 9; i++) bx(.24, .3 + (i % 3) * .06, .12, ['#5a2a2a', '#2a3a5a', '#3a4a2a', '#5a4a2a'][i % 4], -6.72, 1.68 + (i % 3) * .03, .7 + i * .16); bx(.16, .16, .16, '#c8a050', -6.7, 2.22, 1); bx(.1, .2, .1, '#a03a3a', -6.7, 2.24, 1.4); bx(.18, .12, .12, '#6a8a4a', -6.7, 2.2, 1.85); const hs = bx(.06, .3, .22, '#8a5a2a', -6.7, 2.3, 2.1); hs.rotation.x = .2 }
    // КОВЁР и умывальник с полотенцем, вешалка у двери
    { const rg = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), lam({ map: tex(cv(34, 22, g => { px(g, '#6a2a2a', 0, 0, 34, 22); px(g, '#c8a050', 2, 2, 30, 18); px(g, '#7a3a2a', 3, 3, 28, 16); for (let i = 0; i < 6; i++) { px(g, '#c8a050', 6 + i * 4, 10, 2, 2); px(g, '#3a5a7a', 7 + i * 4, 7, 1, 1); px(g, '#3a5a7a', 7 + i * 4, 14, 1, 1) } })) })); rg.rotation.x = -Math.PI / 2; W.add(rg, -.6, .025, -1.4) }
    { bx(.6, .8, .45, '#5a3e28', 4.4, .4, 1.6); cyl(.26, .2, .12, '#c8c0b0', 4.4, .86, 1.6, 12); const wtr = new THREE.Mesh(new THREE.CircleGeometry(.22, 12), lam({ color: '#4a7a8a' })); wtr.rotation.x = -Math.PI / 2; W.add(wtr, 4.4, .9, 1.6); bx(.04, .5, .3, '#e8e0d0', 4.7, .55, 1.6); cyl(.08, .07, .2, '#c8c0b0', 4.15, .9, 1.4, 8); W.box(4.4, 1.6, .32, .25) }
    { bx(.08, 1.9, .08, '#3a2618', 2.2, .95, 4); bx(.5, .06, .5, '#3a2618', 2.2, .03, 4); bx(.5, .06, .06, '#3a2618', 2.2, 1.8, 4); bx(.34, .8, .16, '#5a3a24', 2, 1.35, 4.05); W.add(iconSprite('w_wood', 0, .5), 2.45, 1.2, 4.05); W.circle(2.2, 4, .25) }
    // ПРОРОСШИЙ САД: лианы сквозь щели, мох, светящиеся цветы — дом уже не совсем в Старом Бору
    const vine = (x0, y0, z0, x1, y1, z1, n = 9) => { for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k + Math.sin(k * 9) * .08, y = y0 + (y1 - y0) * k, z = z0 + (z1 - z0) * k + Math.cos(k * 7) * .08; bx(.07, .26, .07, ['#2f6a44', '#3a7a4c', '#2a5a3a'][i % 3], x, y, z, i); if (i % 3 === 1) { const lf = bx(.18, .03, .12, '#3f8a5c', x + .08, y, z, i); lf.rotation.z = .5 } if (i % 4 === 2) { bx(.05, .05, .05, em('#3ff0d8', '#1a8a7a'), x + .1, y + .05, z + .05) } } }
    vine(-6.9, 0, -4.9, -6.9, 2.9, -2.6); vine(-6.9, 2.9, -2.6, -3, 2.95, -5.05, 11); vine(6.9, 0, 2.4, 6.9, 2.6, -1.8, 10); vine(3.2, 0, -5.05, 4.4, 2.9, -5.05, 8); vine(-2.6, 0, 4.4, -6.9, 1.4, 4.4, 7)
    for (const [x, z, s] of [[-6.4, -4.6, 1.2], [6.4, 3, 1], [3.6, -4.7, .8], [-6.4, 4.2, 1.1], [.8, 2.6, .5]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.5 * s, 8), lam({ color: '#2f6a44', emissive: '#0a2a1a' })); m.rotation.x = -Math.PI / 2; W.add(m, x, .03, z); for (let i = 0; i < 4; i++) bx(.06, .06, .06, em(['#3ff0d8', '#ff8ac8', '#ffd04a'][i % 3], ['#1a8a7a', '#8a3a6a', '#8a6a10'][i % 3]), x + Math.cos(i * 1.6) * .3 * s, .06, z + Math.sin(i * 1.6) * .3 * s) }
    { for (let i = 0; i < 3; i++) { const f = bx(.5, .02, .3, '#3f8a5c', 3.2 + i * .2, .1 + i * .05, -4.6, i); f.rotation.z = .6 + i * .3 } soft(3.6, .4, -4.6, 1.4, .14, '#3ff0d8') }
    // сброшенная змеиная кожа на табурете и спящий у ковра бирюзовый змеёныш
    { const sk = new THREE.Mesh(new THREE.PlaneGeometry(.9, .26), lam({ map: tex(cv(24, 8, g => { px(g, '#c8d8a8', 0, 0, 24, 8); for (let y = 0; y < 8; y += 2) for (let x = (y / 2 % 2) * 2; x < 24; x += 4) { px(g, '#a8b888', x, y, 3, 2); px(g, '#e8f0c8', x, y, 1, 1) } for (let x = 3; x < 24; x += 7) px(g, '#7a8a5a', x, 2, 3, 3) })), transparent: true, opacity: .8, side: THREE.DoubleSide })); sk.rotation.set(-1.2, .4, 0); W.add(sk, 1.25, .62, -3.35) }
    { const g_ = new THREE.Group(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 * 1.4, R = .32 - i * .012, m = boxM(.09, .08, .09, lam({ color: i === 13 ? '#2fb8a8' : '#3ff0d8', emissive: '#0a5a50' })); m.position.set(Math.cos(a) * R, .05 + (i > 11) * .05, Math.sin(a) * R); g_.add(m) } W.add(g_, .9, 0, -.8); W.anim.push(t => { g_.scale.setScalar(1 + Math.sin(t * 1.2) * .03) }); soft(.9, .1, -.8, .9, .12, '#3ff0d8') }
    // ОКНА: снаружи вместо улицы светятся джунгли
    for (const x of [-3.9, 3.9]) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1), lam({ map: tex(cv(16, 14, g => { px(g, '#0a2a2a', 0, 0, 16, 14); for (let i = 0; i < 20; i++) px(g, ['#2f8a6a', '#3ff0d8', '#1f5a4a', '#ff8ac8'][i % 4], (i * 7) % 16, 4 + (i * 5) % 10, 2, 2); px(g, '#3a2618', 7, 0, 2, 14); px(g, '#3a2618', 0, 6, 16, 2) })), emissive: '#0a3a34' })); W.add(wn, x, 1.9, -5.12); soft(x, 1.9, -4.8, 2.4, .12, '#3ff0d8'); W.lights.push({ x, y: 1.9, z: -4.2, color: '#5af0d8', power: 6, dist: 7 }) }
    // ОБЕДЕННЫЙ СТОЛ: мамин хлеб, кувшин молока, миска яблок, две табуретки
    { tbl(1.6, 1.8, 1.8, 1, '#6a4a32'); bx(1.6, .01, .8, '#e8dcc6', 1.6, .86, 1.8); loaf(1.2, .86, 1.7, 1.2); cyl(.1, .12, .3, '#c8b8a0', 2, 1.01, 1.6, 8); cyl(.17, .13, .1, '#8a6a3a', 1.6, .91, 2.1, 10); for (let i = 0; i < 4; i++) { const ap = new THREE.Mesh(new THREE.SphereGeometry(.06, 6, 4), M_(i % 2 ? '#b02a1a' : '#7a9a2a')); W.add(ap, 1.55 + (i % 2) * .1, .98, 2.05 + (i > 1) * .1) } cand(2.2, .86, 2.05); stool(.4, 1.9); stool(2.8, 1.7) }
    // КРЕСЛО-КАЧАЛКА у очага с пледом и клубком
    { const cx = -2.8, cz = -2.6; bx(.6, .08, .6, '#5a3a24', cx, .45, cz, .4); bx(.6, .6, .08, '#5a3a24', cx + .12, .78, cz - .26, .4); for (const s2 of [-1, 1]) bx(.06, .06, .9, '#3a2618', cx + s2 * .22, .08, cz, .4); bx(.5, .05, .5, '#3a5a7a', cx, .5, cz, .4); bx(.08, .3, .5, '#3a5a7a', cx + .2, .35, cz, .4); const ball = new THREE.Mesh(new THREE.SphereGeometry(.1, 6, 5), M_('#c84a3a')); W.add(ball, cx - .5, .1, cz + .4); W.circle(cx, cz, .4) }
    // у двери: сапоги, корзина с бельём, метла, ведро; под окном лавка с горшками
    { bx(.14, .3, .26, '#3a2618', -1.2, .15, 4.4); bx(.14, .3, .26, '#3a2618', -.95, .15, 4.45, .2); cyl(.3, .24, .3, '#8a6a3a', -3.6, .15, 4.2, 10); for (let i = 0; i < 3; i++) bx(.3, .06, .3, ['#e8dcc6', '#3a5a7a', '#8a3a44'][i], -3.6, .32 + i * .05, 4.2, i); W.circle(-3.6, 4.2, .32); bx(.04, 1.1, .04, '#7a5a3a', 3.4, .55, 4.5, 0).rotation.z = .2; bx(.24, .2, .1, '#a08848', 3.3, .05, 4.5); cyl(.18, .15, .3, '#6a5a4a', 3.9, .15, 4.3, 8); W.circle(3.9, 4.3, .2) }
    { bx(2, .1, .4, '#5a3e28', -6.6, .5, -1.2); for (const d of [-.8, .8]) bx(.35, .5, .1, '#3a2618', -6.6, .25, -1.2 + d); for (let i = 0; i < 3; i++) { cyl(.14, .1, .2, '#7a4a2a', -6.6, .65, -1.8 + i * .55, 8); for (let k = 0; k < 3; k++) bx(.06, .2, .14, '#3f8a5c', -6.6 + (k - 1) * .05, .85, -1.8 + i * .55, k) } W.box(-6.6, -1.2, .25, 1) }
    // деревянная лошадка и солдатики на полу у сундука
    { bx(.3, .14, .1, '#a8642a', -3.2, .3, .4); bx(.1, .16, .1, '#a8642a', -3.05, .42, .4); for (const d of [-.1, .1]) for (const e of [-.03, .03]) bx(.03, .24, .03, '#8a4a20', -3.2 + d, .12, .4 + e); bx(.5, .03, .14, '#6a4a2a', -3.2, .02, .4); for (let i = 0; i < 4; i++) bx(.05, .14, .05, ['#a02a2a', '#2a4a8a'][i % 2], -2.6 + i * .12, .07, .9) }
    cand(-6.3, 0, 3.2); cand(5.8, 0, 4.3); sconce(-6.85, -.6); sconce(6.85, 3.8); lantern(-1.8, 4.6)
    W.lights.push({ x: -4, y: 1.8, z: -2.6, color: '#ffc070', power: 7, dist: 7 }); W.lights.push({ x: 0, y: 2.6, z: .5, color: '#7ad0c0', power: 4, dist: 10 })
    dust(34, ['#e0b080', '#ffd8a0', '#8affe0'], [-6, 6, .4, 2.6, -4.5, 4])
    flicker()
  }
  W.folk = makeFolk(W, [], (INSIDE[kind] || []).map((p, i) => ({ p, x: spots[i][0], z: spots[i][1], dir: spots[i][2], spot: spots[i][3] }))); marks(W, 'town'); (INSIDE[kind] || []).forEach((p, i) => { if (i) W.circle(spots[i][0], spots[i][1], .3) })
  return W
}
