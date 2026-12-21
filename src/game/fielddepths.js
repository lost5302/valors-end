// Пещеры поля: входы в скалах на самом поле и подземные пещеры под ним.
// Каждая пещера вырезана в цельной скале: план из залов и ходов, стены до самого пола,
// сверху каменная толща, сквозь которую видно только сам ход. У каждой свой план и своё убранство.
import * as THREE from 'three'
import { cv, tex, lam, glow } from './world.js'
import { shade } from './voxel.js'
import { DECO } from './wilds.js'
import { CAVES } from './sidequests.js'
import './minibosses.js'

export const CAVE_Y = 112 // всё, что южнее, уже под землёй
// середина участка пещеры i; участок 40 на 34, рядом другие пещеры, между ними сплошная скала
export const hall = i => [-80 + (i % 5) * 40, 128 + Math.floor(i / 5) * 34]
export const caveAt = (x, z) => { let b = 0, d = 1e9; CAVES.forEach((c, i) => { const [hx, hz] = hall(i), q = Math.hypot(x - hx, z - hz); if (q < d) { d = q; b = i } }); return 'cv_' + CAVES[b].id }
export const caveZones = () => Object.fromEntries(CAVES.map(c => ['cv_' + c.id, { n: c.n, sub: c.sub, pal: [], sky: '#0c0a10', hemi: shade(c.c, .7), sun: ['#a89ab8', .45] }]))

const HW = 20, HD = 17, ROOF = 3.3 // половина участка и высота каменной толщи
// ─── Планы ───  e — эллипс [x,z,rx,rz], b — прямоугольник [x,z,hx,hz], t — ход [x1,z1,x2,z2,ширина]
// boss/chest/mins — где хозяин, сундук и свита; lit — фонари; rough — насколько неровные стены
const IN = ['t', 0, 16, 0, 0, 1.6] // ход от выхода наверх
export const PLANS = {
  wolfden: { rough: .35, s: [IN, ['t', 0, 10, -8, 6, 1.7], ['t', -8, 6, -4, -2, 1.9], ['e', 3, -7, 8, 6], ['t', -4, -2, -12, -6, 1.4], ['e', -12, -6, 3.6, 3]], boss: [3, -8], chest: [-12.5, -7], mins: [[-6, 2], [7, -3]], lit: [[3, -7], [-12, -6]] },
  cellar: { rough: 0, s: [['b', 0, 11.5, 1.6, 5], ['b', 0, 2, 7, 5], ['t', -4, -1, -11, -5, 1.4], ['b', -11, -6, 4, 4], ['t', 5, -2, 10, -7, 1.4], ['b', 11, -8, 4, 3]], boss: [0, 0], chest: [12, -9], mins: [[-11, -6], [5, 3]], lit: [[0, 2], [-11, -6], [11, -8]] },
  burnt: { rough: .5, s: [IN, ['e', 0, -1, 11.5, 8], ['e', -13, -9, 3.4, 3], ['e', 12, 6, 3, 2.6]], boss: [0, -4], chest: [-13.5, -10], mins: [[-6, 2], [7, -2]], lit: [[0, -2], [-13, -9]], rocks: [[-5, -5, 1.3], [6, 3, 1.1], [3, -9, 1.2], [-8, 4, 1]] },
  cradle: { rough: .2, s: [IN, ['e', 0, -3, 6.2, 6.2], ...[0, 1, 2, 3, 4].map(k => { const a = Math.PI * (1.1 + k * .2); return ['e', Math.cos(a) * 9.5, -3 + Math.sin(a) * 9.5 * .95, 2.8, 2.8] }), ...[0, 1, 2, 3, 4].map(k => { const a = Math.PI * (1.1 + k * .2); return ['t', 0, -3, Math.cos(a) * 9.5, -3 + Math.sin(a) * 9.5 * .95, 1.3] })], boss: [0, -3], chest: [0, -12.4], mins: [[-9, -6], [9, -6]], lit: [[0, -3], [0, -12]] },
  hollow: { rough: .55, s: [['t', 0, 16, 0, 11, 1.6], ['t', 0, 11, -6, 7, 1.6], ['t', -6, 7, -2, 1, 1.6], ['t', -2, 1, -9, -4, 1.5], ['t', -2, 1, 6, -1, 1.5], ['t', 6, -1, 4, -8, 1.5], ['t', 6, -1, 9, 4, 1.3], ['e', -10, -5, 3.6, 3], ['e', 4, -10, 5.2, 4], ['e', 9, 5, 3, 2.6]], boss: [4, -10.5], chest: [-11, -6], mins: [[-2, 1], [9, 5]], lit: [[4, -10], [-10, -5], [9, 5]] },
  nest: { rough: .3, s: [IN, ['e', 0, -2, 9.5, 9]], boss: [0, -3], chest: [-6.5, -8], mins: [[6, 2], [-6, 2]], lit: [[0, -2]], ring: [0, -3, 3.4] },
  pit2: { rough: .25, s: [['t', 0, 16, 0, 6, 1.6], ['e', 0, 3, 14.5, 3.4], ['e', -12, -5, 3.2, 7.2], ['e', 12, -5, 3.2, 7.2]], boss: [12, -9], chest: [-12, -11], mins: [[-6, 3], [5, 3]], lit: [[0, 3], [12, -8], [-12, -8]] },
  arsenal: { rough: 0, s: [['b', 0, 11.5, 1.8, 5], ['b', 0, 3, 9.5, 4.5], ['b', -8, -7, 3, 5.6], ['b', 0, -7, 3, 5.6], ['b', 8, -7, 3, 5.6]], boss: [0, -9], chest: [8, -10.5], mins: [[-8, -7], [5, 3]], lit: [[0, 3], [-8, -8], [8, -8]] },
  crypt: { rough: .05, s: [['b', 0, 2, 2.4, 13.5], ['b', 0, -3, 12, 2.4], ['b', -12, -3, 3, 3.2], ['b', 12, -3, 3, 3.2], ['b', 0, -12.5, 3.6, 3]], boss: [0, -12], chest: [13, -4], mins: [[-12, -3], [0, 5]], lit: [[0, -3], [0, -12], [-12, -3], [12, -3]] },
  weir: { rough: .3, s: [IN, ['e', 0, -2, 15, 6.5]], boss: [-6, -6.5], chest: [12.5, -6], mins: [[8, 1.5], [-8, 1.5]], lit: [[-8, -2], [8, -2]], water: [-3.2, -1] },
  vault: { rough: 0, s: [['b', 0, 10.5, 1.8, 6], ['b', 0, -1, 11, 6.5], ['t', -10, -2, -14, -2, 1.4], ['b', -15, -2, 2.6, 3.2]], boss: [0, -5.5], chest: [-15.5, -3], mins: [[6, 2.5], [-6, 2.5]], lit: [[0, -1], [-15, -2]], rows: 1 },
  crack: { rough: .25, s: [['t', 0, 16, 0, 11.5, 1.2], ['t', 0, 11.5, -6, 8, 1.15], ['t', -6, 8, 4, 3, 1.15], ['t', 4, 3, -5, -2, 1.15], ['t', -5, -2, 3, -6, 1.3], ['e', 6, -10, 6.5, 4.2]], boss: [5, -11], chest: [11, -9.5], mins: [[4, 3], [-5, -2]], lit: [[6, -10], [-1, 1]] },
  toll: { rough: 0, s: [['b', 0, 11, 3.2, 5], ['b', 0, 3.5, 1.1, 2.6], ['b', 0, -4, 7.5, 5], ['t', -6, -7, -10, -8, 1.3], ['b', -11.5, -8, 3, 3]], boss: [0, -6], chest: [-12, -9], mins: [[-4, -1], [4, -1]], lit: [[0, 10], [0, -4], [-11.5, -8]] },
}

// клетки участка: 1 — пол, 0 — скала; шум делает стены неровными
function carve(P, r) {
  const NX = HW * 2, NZ = HD * 2, g = new Uint8Array(NX * NZ), ph = r() * 9, n = (x, z) => Math.sin(x * 1.3 + ph) * Math.cos(z * 1.1 - ph) * .6 + Math.sin(x * .45 - z * .6 + ph * 2) * .4
  const inside = (x, z) => P.s.some(([k, a, b, c, d, w]) => {
    if (k === 'b') return Math.abs(x - a) < c && Math.abs(z - b) < d
    if (k === 'e') return ((x - a) / c) ** 2 + ((z - b) / d) ** 2 < 1 + P.rough * n(x, z)
    const vx = c - a, vz = d - b, L = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a) * vx + (z - b) * vz) / L)), q = Math.hypot(x - a - vx * t, z - b - vz * t); return q < w * (1 + P.rough * .45 * n(x, z))
  })
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i - HW + .5, z = j - HD + .5; if (inside(x, z)) g[j * NX + i] = 1 }
  // одинокие столбики посреди хода не нужны, одинокие ямки тоже
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i, s = g[k - 1] + g[k + 1] + g[k - NX] + g[k + NX]; if (!g[k] && s >= 3) g[k] = 1; else if (g[k] && s === 0) g[k] = 0 }
  return { g, NX, NZ, at: (x, z) => { const i = Math.floor(x + HW), j = Math.floor(z + HD); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : g[j * NX + i] } }
}

export function depths(W, ctx) {
  const { at, add, clear, circ, label, r } = ctx, chests = [], maps = []
  const voidM = new THREE.Mesh(new THREE.PlaneGeometry(260, 110), new THREE.MeshBasicMaterial({ color: '#070609' })); voidM.rotation.x = -Math.PI / 2; W.add(voidM, 0, -.04, 162)
  const floorTex = col => tex(cv(160, 136, g => { g.fillStyle = col; g.fillRect(0, 0, 160, 136); for (let i = 0; i < 2600; i++) { const v = .7 + r() * .55; g.fillStyle = shade(col, v); g.fillRect(r() * 160 | 0, r() * 136 | 0, 1 + (r() * 3 | 0), 1 + (r() * 2 | 0)) } for (let i = 0; i < 120; i++) { g.fillStyle = shade(col, .5); g.fillRect(r() * 160 | 0, r() * 136 | 0, 2 + (r() * 6 | 0), 1) } }))

  CAVES.forEach((c, i) => {
    const [mx, mz] = c.m, [hx, hz] = hall(i), P = PLANS[c.id], M = carve(P, r), wallC = shade(c.floor, 2.3), roofC = shade(c.floor, .8)
    maps.push([hx, hz, M])
    // ── вход на поле: скальный холм, каждая глыба стоит на земле, над пастью перемычка на двух столбах ──
    clear(mx, mz - 1, 5.5); const a = at(mx, mz - 2.4, 0, 1)
    for (let k = 0; k < 16; k++) { const q = k / 16 * Math.PI * 2, R = 1.7 + r() * 1.2, x = Math.cos(q) * R * 1.35, z = Math.sin(q) * R * .95 - .3, h = (z > .6 ? 1.2 : 2.6) + r() * 1.4; a(r() < .5 ? 'slab' : 'rock2', x, h / 2, z, 1.4 + r() * .7, h, 1.3 + r() * .6, shade('#625c68', .8 + r() * .35), 0, r() * 6) }
    a('rock', 0, 1.9, -.9, 3.4, 3.8, 2.6, shade('#5a5462', .9)); a('pad', 0, 3.86, -.9, 2.6, .24, 2, '#3f5a38', 0, r() * 6)
    for (const s of [-1, 1]) a('slab', s * 1.25, 1.1, 1.45, .6, 2.2, .6, '#57515f'); a('slab', 0, 2.38, 1.45, 3.2, .4, .75, '#4e4856')
    a('solid', 0, 1.05, 1.15, 1.9, 2.1, .1, '#050407'); a('solid', 0, .02, .6, 1.9, .04, 1.3, '#0a080c')
    circ(mx, mz - 2.6, 2.4); circ(mx - 2.5, mz - 1.6, 1.1); circ(mx + 2.5, mz - 1.6, 1.1)
    const gl = glow(c.c, 3, .25); gl.position.set(mx, 1, mz - .5); W.group.add(gl); W.anim.push((t, dt, h) => { gl.visible = !!h && Math.abs(h.x - mx) < 26 && Math.abs(h.z - mz) < 26; gl.material.opacity = .18 + Math.sin(t * 1.3 + i) * .08 })
    W.triggers.push({ x: mx, z: mz - .2, r: 1, warp: [hx, hz + 12], force: 1, cave: c.id }); if (!c.hidden) label(mx, 4.6, mz - 1, c.n, 'gate')
    else for (const s of [-1, 1]) { const b = at(mx + s * 1.9, mz + .6, r() * 3, .9, false); b('pad', 0, .45, 0, 1.6, 1, 1.4, shade('#3f5a38', .8 + r() * .3), 0, r() * 6); b('fringe', 0, .5, 0, 1.6, .9, 1.6, '#3f5a38') }

    // ── пол ──
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HD * 2), lam({ map: floorTex(shade(c.floor, 1.6)) })); fm.rotation.x = -Math.PI / 2; fm.receiveShadow = true; W.add(fm, hx, .01, hz)
    // ── стены: каждая клетка скалы у хода — глыба до самого пола. С южной стороны (к камере) скала спускается уступами ──
    const floorAt = (x, z) => M.at(x, z) === 1, hole = new Uint8Array(M.NX * M.NZ)
    for (let j = 0; j < M.NZ; j++) for (let k = 0; k < M.NX; k++) {
      const x = k - HW + .5, z = j - HD + .5; if (floorAt(x, z)) { hole[j * M.NX + k] = 1; continue }
      let near = false; for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) if (floorAt(x + dx, z + dz)) { near = true; break }
      const south = floorAt(x, z - 1) ? 1 : floorAt(x, z - 2) ? 2 : floorAt(x, z - 3) ? 3 : 0
      if (!near && !south) continue
      hole[j * M.NX + k] = 1
      const h = south ? [0, .7, 1.6, 2.5][south] + r() * .35 : ROOF + r() * .45, X = hx + x, Z = hz + z, col = shade(wallC, .65 + r() * .4 - (south ? 0 : .08))
      add(r() < .5 ? 'slab' : 'rock2', X + (r() - .5) * .2, h / 2, Z + (r() - .5) * .2, 1.25 + r() * .2, h, 1.25 + r() * .2, col, 0, (r() | 0) * 1.57 + (r() - .5) * .3)
      if (!south && r() < .25) add('rock', X + (r() - .5) * .3, h + .1, Z + (r() - .5) * .3, .8 + r() * .5, .5 + r() * .3, .8 + r() * .5, shade(wallC, .55 + r() * .3), 0, r() * 6)
      if (!south && r() < .12) add('pad', X, h + .02, Z, 1.1, .12, 1.1, shade('#3f5a38', .55 + r() * .3), 0, r() * 6)
    }
    // ── каменная толща сверху: вся скала, кроме самого хода, закрыта; сквозь неё никакой пустоты не видно ──
    const PX = 8, roof = cv(M.NX * PX, M.NZ * PX, g => {
      g.fillStyle = roofC; g.fillRect(0, 0, M.NX * PX, M.NZ * PX)
      for (let q = 0; q < 5200; q++) { g.fillStyle = shade(roofC, .55 + r() * .7); g.fillRect(r() * M.NX * PX | 0, r() * M.NZ * PX | 0, 1 + (r() * 4 | 0), 1 + (r() * 3 | 0)) }
      for (let q = 0; q < 60; q++) { g.fillStyle = shade(roofC, .4); let x = r() * M.NX * PX, y = r() * M.NZ * PX; for (let s = 0; s < 12; s++) { x += (r() - .5) * 6; y += r() * 4; g.fillRect(x | 0, y | 0, 2, 2) } }
      for (let q = 0; q < 160; q++) { g.fillStyle = shade('#3f5a38', .5 + r() * .5); g.fillRect(r() * M.NX * PX | 0, r() * M.NZ * PX | 0, 2 + (r() * 5 | 0), 2 + (r() * 3 | 0)) }
      for (let j = 0; j < M.NZ; j++) for (let k = 0; k < M.NX; k++) if (hole[j * M.NX + k]) g.clearRect(k * PX, j * PX, PX, PX)
    })
    const rm = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, HD * 2), lam({ map: tex(roof), alphaTest: .5 })); rm.rotation.x = -Math.PI / 2; W.add(rm, hx, ROOF, hz)
    // ── убранство ──
    const L = (x, z) => [hx + x, hz + z], put = (x, z, yaw = r() * 6, s = 1) => at(hx + x, hz + z, yaw, s, false)
    // тропа от входа к хозяину, свите и сундуку остаётся свободной: убранство ставится только в стороне
    const keep = new Uint8Array(M.NX * M.NZ); { const ci = (x, z) => Math.floor(z + HD) * M.NX + Math.floor(x + HW), from = new Int32Array(M.NX * M.NZ).fill(-1), st = ci(0, 12), Q = [st]; from[st] = st
      for (let h = 0; h < Q.length; h++) { const k = Q[h]; for (const d of [1, -1, M.NX, -M.NX]) { const n = k + d; if (n < 0 || n >= M.g.length || from[n] >= 0 || !M.g[n] || (Math.abs(d) === 1 && Math.floor(n / M.NX) !== Math.floor(k / M.NX))) continue; from[n] = k; Q.push(n) } }
      for (const [x, z] of [P.boss, P.chest, ...P.mins, [0, 14]]) { let k = ci(x, z); if (from[k] < 0) continue; while (k !== st) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const n = k + a + b * M.NX; if (n >= 0 && n < keep.length) keep[n] = 1 } k = from[k] } } }
    const kept = (x, z) => keep[Math.floor(z + HD) * M.NX + Math.floor(x + HW)]
    const fl = (x, z) => floorAt(x, z) && !kept(x, z) && Math.hypot(x, z - 12) > 3 && Math.hypot(x - P.boss[0], z - P.boss[1]) > 2.4 && Math.hypot(x - P.chest[0], z - P.chest[1]) > 1.6
    const spots = (n, test = fl) => { const o = []; for (let q = 0; q < n * 40 && o.length < n; q++) { const x = (r() - .5) * HW * 2, z = (r() - .5) * HD * 2; if (test(x, z) && !o.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.6)) o.push([x, z]) } return o }
    const D4 = [[1, 0], [-1, 0], [0, -1], [0, 1]]
    // у стены, но только там, где за спиной просторно: узкие ходы никогда не загораживаются
    const nearWall = (x, z) => fl(x, z) && D4.some(([a, b]) => !floorAt(x + a * 1.4, z + b * 1.4) && [1, 2, 3, 3.8].every(k => floorAt(x - a * k, z - b * k)) && [-1.6, 1.6].every(k => floorAt(x + b * k, z + a * k)))
    const open = (x, z) => fl(x, z) && D4.every(([a, b]) => floorAt(x + a * 2.6, z + b * 2.6) && floorAt(x + a * 1.3, z + b * 1.3))
    for (const [x, z] of spots(10, nearWall)) { const h = .6 + r() * 1.5, b = put(x, z); b('rock2', 0, h / 2, 0, .5 + r() * .4, h, .5 + r() * .4, shade(wallC, .75 + r() * .3), 0, r() * 6); circ(...L(x, z), .35) }
    for (const [x, z] of spots(6, nearWall)) { const b = put(x, z, r() * 3, .8 + r() * .5); for (let j = 0; j < 3; j++) b('glow', (r() - .5) * .5, .3 + j * .2, (r() - .5) * .5, .16, .5 + r() * .5, .16, shade(c.c, .55), (r() - .5) * .6, r() * 3, (r() - .5) * .6) }
    for (const [x, z] of spots(5)) DECO.mush(put(x, z, r() * 3, .9), r, true)
    THEME[c.id]?.({ put, spots, fl, nearWall, open, circ: (x, z, q) => circ(...L(x, z), q), M, P, r, c, wallC, add: (l, x, y, z, ...o) => add(l, hx + x, y, hz + z, ...o), W, hx, hz })
    for (const [x, z] of P.lit) W.lights.push({ x: hx + x, y: 2.6, z: hz + z, color: c.c, power: 34, dist: 18 })
    W.lights.push({ x: hx, y: 2, z: hz + 12, color: '#d8c8b0', power: 14, dist: 10 })
    // выход наверх: ступени уходят к югу
    W.triggers.push({ x: hx, z: hz + 13.8, r: 1.1, warp: [mx, mz + 1.8], force: 1 }); label(hx, 2.4, hz + 13.6, 'Наверх', 'gate'); { const b = put(0, 14.6, 0); for (let k = 0; k < 5; k++) b('leaf', 0, .08 + k * .2, .4 * k - .8, 2.6, .18, .5, shade('#5a5462', .85 + k * .06)) }
    chests.push([hx + P.chest[0], hz + P.chest[1], 'C' + i])
  })
  const spawns = () => CAVES.flatMap((c, i) => { const [hx, hz] = hall(i), P = PLANS[c.id]; return [{ x: hx + P.boss[0], z: hz + P.boss[1], kind: c.k, lvl: c.lvl, elite: 1 }, ...c.minions.map((k, j) => ({ x: hx + P.mins[j][0], z: hz + P.mins[j][1], kind: k, lvl: c.lvl - 1 }))] })
  // стена пещеры: всё, что не пол хода, твёрдое
  const solid = (x, z, q) => { const i = Math.max(0, Math.min(4, Math.round((x + 80) / 40))), j = Math.max(0, Math.min(2, Math.round((z - 128) / 34))), m = maps[j * 5 + i]; if (!m) return true; const [hx, hz, M] = m, u = x - hx, v = z - hz; return !(M.at(u - q, v - q) && M.at(u + q, v - q) && M.at(u - q, v + q) && M.at(u + q, v + q)) }
  return { chests, spawns, solid }
}

// ─── Убранство каждой пещеры ───
const crate = (b, col = '#7a5a3a') => { b('leaf', 0, .35, 0, .7, .7, .7, shade(col, .85 + Math.random() * .3)); b('solid', 0, .35, .36, .72, .1, .02, shade(col, .6)); b('solid', 0, .7, 0, .72, .03, .72, shade(col, .65)) }
const barrel = (b, col = '#8a6040') => { b('leaf', 0, .42, 0, .7, .84, .7, col); for (const y of [.15, .7]) b('solid', 0, y, 0, .74, .08, .74, '#3a3640') }
const candle = (b, x = 0, z = 0, h = .3) => { b('solid', x, h / 2, z, .08, h, .08, '#e8dcc0'); b('glow', x, h + .06, z, .06, .12, .06, '#ffcf6a') }
const THEME = {
  // волчье логово: лежанки из соломы, кости, клочья шерсти, корни сверху свисают
  wolfden({ put, spots, circ, r }) {
    for (const [x, z] of spots(5)) { const b = put(x, z); b('pad', 0, .08, 0, 1.6, .16, 1.2, shade('#8a7a4a', .7 + r() * .3), 0, r() * 6); b('tuft', .3, .2, .2, .6, .3, .6, '#a8905a') }
    for (const [x, z] of spots(9)) DECO.bones(put(x, z), r)
    for (const [x, z] of spots(7)) { const b = put(x, z); b('solid', 0, .05, 0, .5, .08, .3, shade('#5a4a40', .8 + r() * .4)) }
    { const b = put(3, -8, 0); for (let k = 0; k < 12; k++) { const q = k / 12 * 6.28; b('solid', Math.cos(q) * 1.6, .08, Math.sin(q) * 1.2, .7, .12, .2, '#d8cfc0', 0, -q) } }
  },
  // погреб контрабандиста: ящики штабелями, бочки, стол с монетами, фонари
  cellar({ put, spots, open, nearWall, circ, r }) {
    for (const [x, z] of spots(14, nearWall)) { const b = put(x, z, (r() * 4 | 0) * 1.57); crate(b); if (r() < .5) b('leaf', .05, 1.05, 0, .62, .62, .62, shade('#6a4a30', .9)); circ(x, z, .5) }
    for (const [x, z] of spots(6, nearWall)) { barrel(put(x, z)); circ(x, z, .45) }
    { const b = put(-2, 4, .2); b('leaf', 0, .7, 0, 2, .12, 1.1, '#6a4a30'); for (const [p, q] of [[-.85, -.45], [.85, -.45], [-.85, .45], [.85, .45]]) b('solid', p, .35, q, .12, .7, .12, '#4a3020'); for (let k = 0; k < 9; k++) b('solid', (r() - .5) * 1.4, .78, (r() - .5) * .7, .12, .04, .12, '#e0b44c'); candle(b, .6, .2); circ(-2, 4, 1.1) }
  },
  // обгоревший погреб: рухнувшие балки, тлеющие угли, пепел, каменные глыбы
  burnt({ put, spots, circ, P, r, wallC }) {
    for (const [x, z, s] of P.rocks) { const b = put(x, z); b('rock', 0, s * .8, 0, s * 2, s * 1.6, s * 1.7, shade(wallC, .7), 0, r() * 6); circ(x, z, s) }
    for (const [x, z] of spots(9)) { const b = put(x, z), q = r() * .5; b('leaf', 0, .2 + q * .8, 0, 3 + r() * 1.5, .26, .3, '#1e1614', 0, r() * 6, q); b('glow', .6, .3, 0, .2, .08, .12, '#ff6a2e') }
    for (const [x, z] of spots(24)) { const b = put(x, z); b('glow', 0, .03, 0, .1 + r() * .14, .04, .1 + r() * .1, r() < .5 ? '#ff6a2e' : '#ffb04a') }
    for (const [x, z] of spots(10)) { const b = put(x, z); b('solid', 0, .02, 0, 1 + r(), .03, .8 + r(), '#2a2626', 0, r() * 6) }
  },
  // колыбель снов: в середине детская колыбель, вокруг светящиеся ветви и коконы снов
  cradle({ put, spots, open, nearWall, circ, r, c }) {
    { const b = put(0, -3, .3); b('leaf', 0, .45, 0, 1.4, .5, .8, '#5a4a6a'); for (const s of [-1, 1]) b('leaf', 0, .25, s * .25, 1.6, .1, .12, '#3a2a4a', s * .4); b('glow', 0, .75, 0, 1, .1, .5, '#c8a0ff'); circ(0, -3, 1) }
    for (const [x, z] of spots(10, nearWall)) { const b = put(x, z); for (let k = 0; k < 4; k++) b('glow', (r() - .5) * .6, .5 + k * .45, (r() - .5) * .6, .08, .5, .08, shade(c.c, .5 + r() * .3), (r() - .5), r() * 6, (r() - .5)) }
    for (const [x, z] of spots(8)) { const b = put(x, z); b('leaf', 0, 1.6, 0, .4, .8, .4, '#d8c8e8'); b('solid', 0, 2.4, 0, .03, .8, .03, '#d8c8e8'); b('glow', 0, 1.6, .21, .14, .3, .02, '#e8d0ff') }
  },
  // дупло Белладонны: корни прорастают сквозь пол, светящиеся ягоды, папоротник
  hollow({ put, spots, nearWall, circ, r }) {
    for (const [x, z] of spots(12, nearWall)) { const b = put(x, z), t = r() - .5; b('trunk', 0, 1.6, 0, .34 + r() * .2, 3.4, .34 + r() * .2, '#4a3628', t * .5, 0, t * .4); b('trunk', .4, .12, 0, .9, .2, .2, '#4a3628', 0, r() * 6); circ(x, z, .4) }
    for (const [x, z] of spots(14)) { const b = put(x, z); b('fern', 0, .3, 0, .9, .5, .9, shade('#3a6a44', .8 + r() * .3)); for (let k = 0; k < 3; k++) b('glow', (r() - .5) * .6, .45 + r() * .2, (r() - .5) * .6, .1, .1, .1, '#8affd0') }
  },
  // воронье гнездо: огромное кольцо из прутьев, яйца, перья повсюду
  nest({ put, spots, circ, P, r }) {
    const [x0, z0, R] = P.ring, b = put(x0, z0, 0); for (let k = 0; k < 44; k++) { const q = k / 44 * 6.28, d = R + (r() - .5) * .5; b('leaf', Math.cos(q) * d, .3 + (k % 3) * .22, Math.sin(q) * d, 1.6, .14, .14, shade('#5a4430', .7 + r() * .4), (r() - .5) * .5, -q + 1.57 + (r() - .5) * .6) }
    for (let k = 0; k < 5; k++) b('leaf', (r() - .5) * 1.4, .25, (r() - .5) * 1.4, .4, .5, .35, '#c8c0a8')
    for (const [x, z] of spots(30)) { const e = put(x, z); e('solid', 0, .02, 0, .45, .02, .1, r() < .2 ? '#e8e0d0' : '#1a1820', 0, r() * 6) }
    for (const [x, z] of spots(8)) DECO.bones(put(x, z), r)
  },
  // братская яма: копья, вбитые в землю, шлемы, холмики
  pit2({ put, spots, open, circ, r }) {
    for (const [x, z] of spots(26)) { const b = put(x, z), t = (r() - .5) * .6; b('solid', 0, .9, 0, .08, 1.9, .08, '#5a4a3a', t, 0, (r() - .5) * .6); b('solid', 0, 1.9, 0, .12, .3, .04, '#b8c0c8', t) }
    for (const [x, z] of spots(8, open)) { const b = put(x, z); b('leaf', 0, .2, 0, 1.6, .4, .9, shade('#3a3630', .9), 0, r() * 6); circ(x, z, .6) }
    for (const [x, z] of spots(9)) { const b = put(x, z); b('solid', 0, .14, 0, .34, .26, .34, '#8a8e98'); b('solid', 0, .3, 0, .38, .06, .38, '#6a6e78') }
  },
  // арсенал: стойки с копьями, доспехи на крестовинах, стол с книгой учёта
  arsenal({ put, spots, open, nearWall, circ, r }) {
    for (const [x, z] of spots(10, nearWall)) { const b = put(x, z, (r() * 4 | 0) * 1.57); b('leaf', 0, .9, 0, 1.6, .1, .2, '#5a3a24'); for (let k = 0; k < 5; k++) { b('solid', -.6 + k * .3, 1, 0, .06, 2, .06, '#6a5040'); b('solid', -.6 + k * .3, 2.05, 0, .1, .2, .03, '#c8d0d8') } circ(x, z, .7) }
    for (const [x, z] of spots(6, open)) { const b = put(x, z, 0); b('solid', 0, .7, 0, .1, 1.4, .1, '#5a3a24'); b('leaf', 0, 1.15, 0, .7, .7, .35, '#8a8e98'); b('leaf', 0, 1.65, 0, .36, .36, .36, '#9aa0aa'); circ(x, z, .4) }
    { const b = put(6, 5.5, 0); b('leaf', 0, .7, 0, 1.6, .1, .8, '#6a4a30'); b('leaf', 0, .8, 0, .7, .1, .5, '#efe6d0'); candle(b, .6, 0); circ(6, 5.5, .9) }
  },
  // склеп: гробы рядами, свечи, стена с вырезанными именами
  crypt({ put, spots, nearWall, circ, r, M }) {
    for (let z = 10; z >= -8; z -= 3) for (const s of [-1, 1]) { if (!M.at(s * 1.5, z)) continue; const b = put(s * 1.5, z, 0); b('leaf', 0, .3, 0, .7, .6, 1.8, '#4a3a34'); b('leaf', 0, .62, 0, .76, .06, 1.86, '#3a2c28'); candle(b, 0, -.95, .2); circ(s * 1.5, z, .7) }
    for (const [x, z] of spots(10, nearWall)) { const b = put(x, z); candle(b, 0, 0, .25 + r() * .2); candle(b, .2, .1, .15) }
    { const b = put(0, -15, 0); for (let j = 0; j < 4; j++) for (let k = 0; k < 7; k++) b('solid', -1.8 + k * .6, .6 + j * .5, .6, .4, .04, .02, '#c8c0b0') }
  },
  // мельничья запруда: высохшее русло с мостком, колесо, мешки муки
  weir({ put, spots, open, circ, P, r, add }) {
    const [z1, z2] = P.water; for (let x = -15; x <= 15; x += 1) { if (x > 2.5 && x < 5.5) continue; add('solid', x, .02, (z1 + z2) / 2, 1.05, .04, z2 - z1, shade('#2a3a4a', .8 + r() * .3)); for (let z = z1 + .5; z < z2; z += 1) circ(x, z, .5) }
    { const b = put(4, (z1 + z2) / 2, 0); for (let k = 0; k < 6; k++) b('leaf', -.9 + k * .36, .12, 0, .32, .1, z2 - z1 + .8, shade('#7a5a3a', .85 + r() * .2)) }
    { const b = put(-10, (z1 + z2) / 2, 0); for (let k = 0; k < 10; k++) { const q = k / 10 * 6.28; b('leaf', 0, 1.6 + Math.sin(q) * 1.4, Math.cos(q) * 1.4, .2, .2, .9, '#6a4a30', q) } b('solid', 0, 1.6, 0, .3, .3, .3, '#3a3036') }
    for (const [x, z] of spots(9, open)) { const b = put(x, z); b('leaf', 0, .3, 0, .6, .6, .5, '#d8cfb6'); b('solid', 0, .62, 0, .2, .08, .2, '#8a7a5a'); circ(x, z, .4) }
  },
  // подвал короля: ряды бочек с проходами, лужи вина, королевское знамя
  vault({ put, circ, M, r, spots }) {
    for (const z of [-5.5, -2.5, .5, 3.5]) for (let x = -10; x <= 10; x += 1.2) { if (Math.abs(x) < 1.6 || !M.at(x, z)) continue; barrel(put(x, z, 1.57)); circ(x, z, .45) }
    for (const [x, z] of spots(7)) { const b = put(x, z); b('solid', 0, .02, 0, .8 + r(), .02, .6 + r() * .6, '#5a1424', 0, r() * 6) }
    { const b = put(0, -7.2, 0); b('solid', 0, 1.6, 0, .08, 3.2, .08, '#3a2a24'); b('leaf', 0, 2.4, .06, 1.2, 1.4, .04, '#2e4a2a'); b('solid', 0, 2.4, .1, .4, .4, .02, '#e0b44c') }
  },
  // рудничная щель: рельсы, опрокинутая вагонетка, крепи, жилы руды
  crack({ put, spots, nearWall, circ, r }) {
    for (const [x, z] of spots(14)) { const b = put(x, z, r() * 3); for (const s of [-.3, .3]) b('solid', s, .04, 0, .06, .06, 1.2, '#6a6e78'); b('solid', 0, .02, 0, .9, .04, .14, '#4a3628') }
    { const b = put(9, -12, .6); b('leaf', 0, .4, 0, 1.4, .7, .9, '#5a5462', .4); for (let k = 0; k < 6; k++) b('glow', (r() - .5), .1, (r() - .5) + .9, .2, .16, .2, '#ff9a4a'); circ(9, -12, .9) }
    for (const [x, z] of spots(8, nearWall)) { const b = put(x, z, 0); for (const s of [-.8, .8]) b('trunk', s, 1.1, 0, .2, 2.2, .2, '#5a4030'); b('trunk', 0, 2.2, 0, 1.9, .2, .22, '#5a4030') }
    for (const [x, z] of spots(10, nearWall)) { const b = put(x, z); b('glow', 0, .4 + r() * 1.2, 0, .2, .14, .2, '#ffb04a') }
  },
  // мытарня: решётка у прохода, стол мытаря с весами, сундуки податей, свитки
  toll({ put, spots, nearWall, circ, r }) {
    for (const s of [-1, 1]) { const b = put(s * 1.25, 3.5, 0); for (let k = 0; k < 4; k++) b('solid', 0, 1.2, -1.2 + k * .8, .1, 2.4, .1, '#4a4650') }
    { const b = put(0, -7, 0); b('leaf', 0, .75, 0, 3, .14, 1, '#5a3a24'); for (const s of [-1.3, 1.3]) b('leaf', s, .36, 0, .2, .72, .9, '#4a3020'); b('solid', .8, 1, 0, .04, .4, .04, '#e0b44c'); b('solid', .8, 1.2, 0, .6, .03, .03, '#e0b44c'); for (const s of [.5, 1.1]) b('solid', s, 1.05, 0, .2, .03, .2, '#e0b44c'); b('leaf', -.6, .86, 0, .8, .08, .6, '#efe6d0'); candle(b, -1.2, .2); circ(0, -7, 1.6) }
    for (const [x, z] of spots(8, nearWall)) { const b = put(x, z); b('leaf', 0, .3, 0, .9, .6, .6, '#5a3a28'); b('solid', 0, .62, 0, .94, .06, .64, '#e0b44c'); circ(x, z, .5) }
    for (const [x, z] of spots(10)) { const b = put(x, z); b('solid', 0, .06, 0, .5, .12, .12, '#efe6d0', 0, r() * 6) }
  },
}
