// Пещеры поля: входы в скалах на самом поле и подземные залы под ним.
// Залы стоят за южным краем карты, далеко друг от друга, во тьме. Вход и выход переносят героя.
import * as THREE from 'three'
import { cv, tex, lam, glow } from './world.js'
import { shade } from './voxel.js'
import { DECO } from './wilds.js'
import { CAVES } from './sidequests.js'
import './minibosses.js'

export const CAVE_Y = 112 // всё, что южнее, уже под землёй
// где стоит зал пещеры i
export const hall = i => [-80 + (i % 5) * 40, 128 + Math.floor(i / 5) * 34]
export const caveAt = (x, z) => { let b = 0, d = 1e9; CAVES.forEach((c, i) => { const [hx, hz] = hall(i), q = Math.hypot(x - hx, z - hz); if (q < d) { d = q; b = i } }); return 'cv_' + CAVES[b].id }
export const caveZones = () => Object.fromEntries(CAVES.map(c => ['cv_' + c.id, { n: c.n, sub: c.sub, pal: [], sky: '#0c0a10', hemi: shade(c.c, .55), sun: ['#8a8098', .3] }]))

export function depths(W, ctx) {
  const { at, add, clear, circ, label, r } = ctx, chests = []
  // общий тёмный пол под всеми залами, чтобы между ними была только тьма
  const voidM = new THREE.Mesh(new THREE.PlaneGeometry(260, 110), new THREE.MeshBasicMaterial({ color: '#070609' })); voidM.rotation.x = -Math.PI / 2; W.add(voidM, 0, -.04, 162)
  const floorTex = {}, floor = col => floorTex[col] ||= tex(cv(88, 72, g => { g.fillStyle = col; g.fillRect(0, 0, 88, 72); for (let i = 0; i < 900; i++) { const v = .7 + r() * .55; g.fillStyle = shade(col, v); g.fillRect(r() * 88 | 0, r() * 72 | 0, 1 + (r() * 3 | 0), 1 + (r() * 2 | 0)) } for (let i = 0; i < 40; i++) { g.fillStyle = shade(col, .5); g.fillRect(r() * 88 | 0, r() * 72 | 0, 2 + (r() * 6 | 0), 1) } }))
  CAVES.forEach((c, i) => {
    const [mx, mz] = c.m, [hx, hz] = hall(i), w = 10, d = 8
    // ── вход на поле: каменный холм с тёмной пастью, смотрит на юг ──
    clear(mx, mz - 1, 5.5); const a = at(mx, mz - 2.4, 0, 1)
    for (let k = 0; k < 14; k++) { const q = k / 14 * Math.PI * 2, R = 1.6 + r() * 1.3, x = Math.cos(q) * R * 1.3, z = Math.sin(q) * R * .9, h = 1.4 + r() * 2.4 - (z > .8 ? 1 : 0); a(r() < .5 ? 'slab' : 'rock2', x, h / 2 - .1, z, 1.3 + r() * .7, h, 1.2 + r() * .6, shade('#625c68', .8 + r() * .35), 0, r() * 6) }
    a('rock', 0, 2.6, -.2, 3.2, 1.6, 2.4, shade('#6a6474', .9)); a('pad', 0, 3.45, -.3, 2.4, .3, 1.8, '#3f5a38', 0, r() * 6)
    a('solid', 0, .9, 1.62, 1.7, 1.8, .1, '#050407'); a('solid', 0, 1.9, 1.62, 2.1, .3, .16, '#4a4452'); for (const s of [-1, 1]) a('slab', s * 1.25, 1, 1.5, .5, 2, .5, '#57515f')
    circ(mx, mz - 2.6, 2.3); circ(mx - 2.4, mz - 1.6, 1); circ(mx + 2.4, mz - 1.6, 1)
    const gl = glow(c.c, 3, .25); gl.position.set(mx, 1, mz - .7); W.group.add(gl); W.anim.push((t, dt, h) => { gl.visible = !!h && Math.abs(h.x - mx) < 26 && Math.abs(h.z - mz) < 26; gl.material.opacity = .18 + Math.sin(t * 1.3 + i) * .08 })
    W.triggers.push({ x: mx, z: mz - .2, r: 1, warp: [hx, hz + d - 2.2], force: 1, cave: c.id }); if (!c.hidden) label(mx, 4.3, mz - 1, c.n, 'gate')
    else for (const s of [-1, 1]) { const b = at(mx + s * 1.9, mz + .6, r() * 3, .9, false); b('pad', 0, .45, 0, 1.6, 1, 1.4, shade('#3f5a38', .8 + r() * .3), 0, r() * 6); b('fringe', 0, .5, 0, 1.6, .9, 1.6, '#3f5a38') }

    // ── зал под землёй ──
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 + 2, d * 2 + 2), lam({ map: floor(c.floor) })); fm.rotation.x = -Math.PI / 2; fm.receiveShadow = true; W.add(fm, hx, .01, hz)
    W.box(hx, hz - d - .6, w + .6, .6); W.box(hx, hz + d + .6, w + .6, .6); W.box(hx - w - .6, hz, .6, d + .6); W.box(hx + w + .6, hz, .6, d + .6)
    const wallC = shade(c.floor, 2.3)
    for (let x = -w - .5; x <= w + .5; x += 1.1) { const h = 2.6 + r() * 3.2; add(r() < .5 ? 'slab' : 'slab2', hx + x, h / 2 - .1, hz - d - .7, 1.3, h, 1.2, shade(wallC, .75 + r() * .4), 0, r() * 6); const lo = .5 + r() * .7; if (Math.abs(x) > 1.6) add('rock', hx + x, lo / 2, hz + d + .7, 1.2, lo, 1, shade(wallC, .7 + r() * .3), 0, r() * 6) }
    for (let z = -d; z <= d; z += 1.1) for (const s of [-1, 1]) { const h = 2 + r() * 3 - (z > d - 3 ? 1.2 : 0); add(r() < .5 ? 'slab' : 'rock2', hx + s * (w + .7), h / 2 - .1, hz + z, 1.2, Math.max(.6, h), 1.3, shade(wallC, .7 + r() * .4), 0, r() * 6) }
    // сталагмиты, кристаллы, светящиеся грибы, кости
    for (let k = 0; k < 9; k++) { const x = hx + (r() - .5) * w * 1.7, z = hz + (r() - .5) * d * 1.5; if (Math.abs(x - hx) < 2.2 && z > hz + 1) continue; const h = .8 + r() * 1.8; add('rock2', x, h / 2, z, .6 + r() * .4, h, .6 + r() * .4, shade(wallC, .8 + r() * .3), 0, r() * 6); circ(x, z, .35) }
    for (let k = 0; k < 7; k++) { const q = r() * 6.28, x = hx + Math.cos(q) * (w - 1.2), z = hz + Math.sin(q) * (d - 1.2), b = at(x, z, r() * 3, .8 + r() * .6, false); for (let j = 0; j < 3; j++) b('glow', (r() - .5) * .5, .3 + j * .2, (r() - .5) * .5, .16, .5 + r() * .5, .16, shade(c.c, .55), (r() - .5) * .6, r() * 3, (r() - .5) * .6) }
    for (let k = 0; k < 5; k++) DECO.mush(at(hx + (r() - .5) * w * 1.6, hz + (r() - .5) * d * 1.4, r() * 3, .9, false), r, true)
    for (let k = 0; k < 3; k++) DECO.bones(at(hx + (r() - .5) * w * 1.4, hz + (r() - .5) * d, r() * 6, 1, false), r)
    W.lights.push({ x: hx, y: 2.6, z: hz - 2, color: c.c, power: 26, dist: 18 }, { x: hx, y: 2, z: hz + d - 2, color: '#d8c8b0', power: 8, dist: 8 })
    // выход наверх
    W.triggers.push({ x: hx, z: hz + d - .2, r: 1.1, warp: [mx, mz + 1.8], force: 1 }); label(hx, 2.4, hz + d - .4, 'Наверх', 'gate'); { const b = at(hx, hz + d - .1, 0, 1, false); for (let k = 0; k < 4; k++) b('leaf', 0, .1 + k * .2, -k * .45 + .4, 2.2, .2, .5, shade('#5a5462', .9 + k * .05)) }
    chests.push([hx + (i % 2 ? 6.5 : -6.5), hz - d + 2, 'C' + i])
  })
  // хозяева пещер и их свита: ставятся вместе с остальными врагами
  const spawns = () => CAVES.flatMap((c, i) => { const [hx, hz] = hall(i); return [{ x: hx, z: hz - 3.4, kind: c.k, lvl: c.lvl, elite: 1 }, ...c.minions.map((k, j) => ({ x: hx + (j ? 5 : -5), z: hz + .5, kind: k, lvl: c.lvl - 1 }))] })
  return { chests, spawns }
}
