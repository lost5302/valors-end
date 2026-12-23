// Глубинная рыбалка вживую: своя сцена, крючок с фонарём идёт ко дну, рыба цепляется на рыбу. Кадр движок отдаёт через G.sea, как плаванию.
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from '../game/engine.js'
import * as R from '../game/rules.js'
import * as L from '../game/loot.js'
import * as J from '../game/journal.js'
import * as TL from '../game/tales.js'
import * as SKY from '../game/sky.js'
import { FISH } from '../game/fish.js'
import { fishArt } from '../game/fishart.js'
import { glow, cv, tex, px } from '../game/world.js'
import { day } from '../game/market.js'
import { bricks, makeShip, lookOf } from './ship.js'
import * as SN from './sound.js'
import * as D from './deep.js'
const { sin, cos, min, max, abs, hypot, PI, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), C1 = new THREE.Color(), C2 = new THREE.Color(), O = new THREE.Object3D(), lerp = (a, b, k) => a + (b - a) * k
// цвет воды и сила света по глубине
const TONE = [[0, '#4fc0c8', 2.3], [22, '#1f8a9c', 1.55], [48, '#125a78', .85], [76, '#0b2f52', .42], [104, '#061528', .17], [132, '#02060e', .06]]
const tone = (d, out) => { let i = 0; while (i < TONE.length - 2 && d > TONE[i + 1][0]) i++; const a = TONE[i], b = TONE[i + 1], k = clamp((d - a[0]) / (b[0] - a[0]), 0, 1); out.set(a[1]).lerp(C2.set(b[1]), k); return lerp(a[2], b[2], k) }
let V = null
export const dive = () => V
const ui = p => { const s = S.dive; if (!s) return; for (const k in p) if (s[k] !== p[k]) { set({ dive: { ...s, ...p } }); return } }
const tip = (k, t) => { const q = ((G.hero.sea ||= {}).tips ||= []); if (q.includes(k)) return; q.push(k); say(t, 5) }
const say = (t, s = 2.6, c = '') => { V.msgT = s; ui({ msg: t, mc: c }) }
const tx = {}, texOf = id => (tx[id] ||= (() => { const t = new THREE.CanvasTexture(fishArt(id)); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; return t })())
const plane = new THREE.PlaneGeometry(1, 26 / 44); plane.userData.keep = 1
const fishMesh = (id, w) => { const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: texOf(id), transparent: true, alphaTest: .35, side: THREE.DoubleSide, fog: false })); m.scale.set(w, w, 1); m.renderOrder = 2; return m }

export function open(at) {
  if (V || S.sea) return; const h = G.hero, scene = new THREE.Scene(), low = E.gfx?.() === 'low'; scene.background = new THREE.Color('#4fc0c8'); scene.fog = new THREE.Fog('#4fc0c8', 14, 58); SN.wake()
  const amb = new THREE.HemisphereLight('#d8fff8', '#1a4a5a', 2), lamp = new THREE.PointLight('#ffd08a', 60, 20, 1.5), hook = new THREE.Group(); scene.add(amb, lamp, hook)
  V = { scene, amb, lamp, hook, cam: new THREE.PerspectiveCamera(46, 1, .5, 120), T: 0, x: 0, y: -.4, vx: 0, vy: -4, st: 'dive', tier: 0, bait: '', chain: [], bites: 0, hp: D.val(h, 'line'), hpM: D.val(h, 'line'), fuel: D.val(h, 'lamp'), fuelM: D.val(h, 'lamp'), depthM: D.val(h, 'reel'), fish: [], jelly: [], anim: [], ob: [], low, deep: 0, inv: 0, sharkCd: 1.5, rise: 0, msgT: 0, zone: -1, loot: [], at, cx: 0, cy: -2, shake: 0, press: 0, tw: 0 }
  build(low); makeHook(); stock(); const st = { st: 'dive', m: 0, max: V.depthM, hp: V.hp, hpM: V.hpM, fuel: 100, zone: 0, zn: 0, bait: '', chain: [], msg: '', mc: '', bite: 0, tug: null, warn: 0, rise: false, bites: 0, come: false }
  G.keys.clear(); G.pad.x = G.pad.z = 0; set({ dive: st, panel: null, near: null, water: null }); G.sea = run; SN.fx('splash'); E.mood?.(true); tip('go', 'Стрелками ведите крючок вниз. Мелкая рыба клюёт первой')
}
export function close() { if (!V) return; const v = V; V = null; G.sea = null; SN.hush(); E.mood?.(false); v.scene.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.material && !o.material.userData?.shared && o.material.isMeshBasicMaterial) o.material.dispose() }); set({ dive: null }); G.keys.clear(); G.pad.x = G.pad.z = 0 }

// ─── Крючок ───
function makeHook() {
  const B = bricks(4), { b } = B, g = V.hook; b(0, .62, 0, .5, .1, .5, '#3a2a20'); b(0, .38, 0, .3, .36, .3, '#ffd88a', 0, 0, 0, 1); for (const s of [-1, 1]) for (const q of [-1, 1]) b(s * .2, .38, q * .2, .06, .46, .06, '#4a3426'); b(0, .12, 0, .44, .1, .44, '#3a2a20'); b(0, -.16, 0, .08, .5, .08, '#c8d0dc'); b(.12, -.42, 0, .3, .08, .08, '#c8d0dc'); b(.26, -.3, 0, .08, .26, .08, '#e8f0f8'); g.add(B.mesh())
  const w = bricks(2); for (let i = 0; i < 5; i++) w.b(.26 + sin(i * 1.4) * .08, -.36 - i * .11, 0, .13, .13, .13, i % 2 ? '#e07a8a' : '#f09aa8'); V.worm = w.mesh(); g.add(V.worm); V.halo = glow('#ffd08a', 6, .5); V.halo.position.y = .38; V.halo.renderOrder = 1; g.add(V.halo)
  const l = new THREE.Mesh(new THREE.BoxGeometry(.05, 160, .05), new THREE.MeshBasicMaterial({ color: '#e8f4f4', transparent: true, opacity: .6, fog: false })); l.position.y = 80.6; V.line = l; g.add(l); V.scene.add(g)
}
// ─── Мир: пять этажей глубины ───
function build(low) {
  const { scene, anim } = V, r = bricks(77).r, pick = a => a[(r() * a.length) | 0], part = (y0, y1, f) => { const B = bricks((y1 | 0) + 5), g = new THREE.Group(); f(B, g); g.add(B.mesh()); g.traverse(o => { o.castShadow = false }); scene.add(g); V.anim.push(() => { g.visible = V.y - 19 < -y0 && V.y + 19 > -y1 }) }
  const box = (x, y, w, h) => V.ob.push([x, y, w / 2, h / 2])
  // стены обрыва по бокам
  const PAL = [['#8a8468', '#7a7658', '#9a946e'], ['#4a7a6a', '#3e6a5e', '#5a8a74'], ['#5a6478', '#4c5668', '#6a748a'], ['#5a5470', '#4c4660', '#6a6484'], ['#3a3a4c', '#30303f', '#46465a']]
  for (let z = 0; z < 5; z++) part(z ? D.ZONES[z - 1].to : 0, D.ZONES[z].to, B => { for (let y = z ? D.ZONES[z - 1].to : 0; y < D.ZONES[z].to; y += 1.7) for (const s of [-1, 1]) { const inn = z === 0 && s > 0 ? 3 : 0; B.b(s * (12 + inn + r() * 1.4), -y, -1 - r() * 2, 3.4 + r() * 2, 1.9, 4 + r() * 2, pick(PAL[z]), 0, r() * .3); B.b(s * (15.5 + inn), -y, -5 - r() * 3, 6, 2, 5, pick(PAL[z])); if (r() < .3) B.b(s * (10.2 + inn + r() * .5), -y + .9, -.6, 1 + r(), .4, 1.6, pick(z === 1 ? ['#e06a7a', '#e0a04a', '#a86ac8'] : z === 0 ? ['#6a9a4a', '#88b45a'] : z === 3 ? ['#3fd8cc'] : ['#5a6a5a', '#7a6a8a']), 0, 0, 0, z === 3 && r() < .5 ? 1 : 0) } })
  // пузыри и морской снег
  const N = low ? 90 : 190, im = (V.snow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#d8f4f0', transparent: true, opacity: .5, fog: false }), N)); im.frustumCulled = false; V.dust = Array.from({ length: N }, () => [rnd(-15, 15), rnd(-14, 14), rnd(-12, 5), rnd(.02, .07), rnd(0, 6)]); scene.add(im)
  V.bub = Array.from({ length: 46 }, () => ({ l: 0 })); V.bubM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#e8ffff', transparent: true, opacity: .75, fog: false }), 46); V.bubM.frustumCulled = false; scene.add(V.bubM)
  // ── поверхность, лучи, сваи, днище своего корабля ──
  part(0, 24, (B, g) => {
    const sf = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshBasicMaterial({ map: tex(cv(128, 96, c => { px(c, '#8ae0e0', 0, 0, 128, 96); for (let i = 0; i < 420; i++) px(c, ['#c8fff8', '#ffffff', '#5cc4cc', '#6ad0d4'][i % 4], (i * 37) % 128, (i * 53) % 96, 3 + i % 9, 1 + i % 2) })), side: THREE.DoubleSide, fog: true })); sf.rotation.x = PI / 2; sf.position.set(0, 0, -20); g.add(sf); anim.push(t => { sf.material.map.offset.set(sin(t * .3) * .02, t * .006) }); sf.material.map.wrapS = sf.material.map.wrapT = THREE.RepeatWrapping
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + i % 3, 30), new THREE.MeshBasicMaterial({ color: '#e0fff4', transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); m.position.set(-12 + i * 4, -12, -4 - i % 3 * 3); m.rotation.z = .28; g.add(m); anim.push(t => { m.material.opacity = (.07 + sin(t * .7 + i * 1.7) * .05) * clamp(1 + V.y / 30, 0, 1) }) }
    for (const [x, z] of [[-8.6, -3], [-8.6, -8], [-3, -8], [-14, -3]]) { for (let y = 0; y < 23; y += 1.3) B.b(x, -y, z, .9, 1.32, .9, pick(['#6a4a34', '#5c402c', '#74543c'])); for (let i = 0; i < 26; i++) { const a = r() * 6.28; B.b(x + cos(a) * .5, -1 - r() * 14, z + sin(a) * .5, .26, .2, .26, pick(['#2a3040', '#3a4458', '#d8d0c0', '#5a8a4a'])) } } B.line([-8.6, -5, -2.6], [-3, -11, -7.6], .5, '#5c402c'); B.line([-14, -3, -3], [-8.6, -9, -3], .4, '#5c402c')
    box(-8.6, -11, 1, 23); for (let i = 0; i < 40; i++) { const x = rnd(-9, 14); B.b(x, -22 - r(), -3 - r() * 9, 1 + r() * 2, 1, 2, pick(['#c8b48a', '#b8a47a', '#d4c096'])) }
    // затопленная шлюпка, сапог, якорная цепь
    B.b(5.4, -20.8, -4, 5, .4, 2.2, '#7a5236', 0, .3, .2); for (const s of [-1, 1]) B.b(5.4, -20.2, -4 + s * 1.1, 5, 1, .24, '#8f6240', 0, .3, .2); for (let i = 0; i < 22; i++) B.b(10.4 + sin(i * .5) * .2, -1 - i, -3, .5, .8, .24, '#5a5a66', 0, i % 2 ? 1.57 : 0)
    if (G.hero.sea?.launched) { const s = makeShip('mine', lookOf(G.hero.sea.ship)); s.sail = 0; s.g.position.set(4.5, .1, -9); s.g.rotation.y = 1.35; g.add(s.g); anim.push(t => { s.g.position.y = .1 + sin(t * .8) * .16; s.g.rotation.z = sin(t * .7) * .03 }) }
  })
  // ── ламинария ──
  part(20, 50, (B, g) => {
    for (let i = 0; i < (low ? 14 : 24); i++) { const K = bricks(i + 40), q = new THREE.Group(), x = i % 2 ? rnd(-10, -3.4) : rnd(3, 11), h = 12 + r() * 14, c = pick(['#4a8a3a', '#6a9a3a', '#3a7a44', '#88a840']); for (let k = 0; k < h; k++) { K.b(sin(k * .5) * .3, k, 0, .26, 1.04, .16, c); K.b(sin(k * .5) * .3 + (k % 2 ? .5 : -.5), k + .3, .05, .9, .26, .08, k % 3 ? c : '#a8c050', 0, 0, k % 2 ? .5 : -.5) } q.add(K.mesh()); q.position.set(x, -49.5, i < 5 ? 2.4 : -1.6 - r() * 8); g.add(q); anim.push(t => { q.rotation.z = sin(t * .6 + i) * .09; q.rotation.x = cos(t * .5 + i) * .04 }) }
    for (let i = 0; i < 46; i++) { const s = r() < .5 ? -1 : 1, x = s * (9.4 + r() * 1.6), y = -24 - r() * 24, c = pick(['#ff7a8a', '#ffb04a', '#b07ae0', '#ff9ad0', '#5ae0c8']); for (let k = 0; k < 4; k++) B.b(x - s * k * .26, y + k * .3, -.8 + r() * .8, .34, .5 - k * .07, .34, c, 0, 0, s * .4, k === 3 && i % 3 === 0 ? 1 : 0) }
    // старая сеть поперёк прохода и коралловая арка
    for (const [x, y, w] of [[-7.6, -31, 4.6], [7.4, -41, 5]]) { B.b(x, y, 0, w, 1.1, 2.4, '#4a7a6a'); B.b(x, y + .7, 0, w * .8, .5, 2, '#6a9a74'); box(x, y, w, 1.6) }
  })
  // ── кладбище парусов ──
  part(46, 78, (B, g) => {
    const s = makeShip('tsar'); s.sail = .3; s.hole(.8); for (let i = 0; i < 20; i++) s.update(.1, 0); s.g.position.set(-5, -71, -14); s.g.rotation.set(.22, 1.1, .42); g.add(s.g)
    B.line([-11, -55, .2], [-1.4, -58.6, -.2], .62, '#6a5040'); box(-6.2, -56.8, 9, 1.2); for (let i = 0; i < 6; i++) B.b(-9 + i * 1.3, -57.2 - i * .44, .1, .9, 1.4 + r() * 1.6, .07, pick(['#c8bc9c', '#a89c80']), 0, 0, .1); B.line([11, -64, .2], [2.6, -67, -.2], .62, '#5a4436'); box(6.8, -65.5, 8, 1.2)
    for (let i = 0; i < 30; i++) B.b(rnd(-12, 12), -76 - r() * .8, -2 - r() * 10, 1 + r() * 3, .5, .6, pick(['#4a3a30', '#5a4638', '#3a2e28']), 0, r() * 3); for (const [x, y] of [[4, -75.2], [-3, -75], [8, -75.4]]) { B.b(x, y, -2.4, 2.2, .7, .7, '#4a4a54', 0, .4); B.b(x - 1, y - .1, -2.4, .7, .9, .9, '#3a3a44', 0, .4) } for (let i = 0; i < 9; i++) { const a = i * .5 - 2; B.b(9 + cos(a) * 1.6, -53 + sin(a) * 1.6, -3, .4, .4, .4, '#6a6a76') } B.b(9, -52, -3, .4, 4.6, .4, '#6a6a76')
  })
  // ── улица под водой: дома, в которых горит свет ──
  part(74, 108, (B, g) => {
    const house = (x, y, z, w, c, o = {}) => { B.b(x, y + 1.6, z, w, 3.2, 3, c); B.b(x, y + 3.3, z, w + .7, .3, 3.6, '#2a3444'); for (let i = 0; i < 5; i++) B.b(x, y + 3.6 + i * .42, z, w + .4 - i * (w / 5.2), .44, 3.3 - i * .1, i % 2 ? '#3a5a6a' : '#32505f'); B.b(x - w * .3, y + 5, z - .4, .5, 1.6, .5, '#4a4a58'); for (const s of [-1, 1]) { B.b(x + s * w * .27, y + 1.9, z + 1.52, 1.12, 1.3, .1, '#c8a860'); B.b(x + s * w * .27, y + 1.9, z + 1.58, .86, 1.04, .06, o.off ? '#1a2434' : '#ffc870', 0, 0, 0, o.off ? 0 : 1); B.b(x + s * w * .27, y + 1.9, z + 1.62, .08, 1.04, .05, '#3a2a20'); B.b(x + s * w * .27, y + 1.9, z + 1.62, .86, .08, .05, '#3a2a20'); B.b(x + s * w * .27, y + 1.16, z + 1.7, 1.2, .2, .36, '#5a4030'); for (let k = 0; k < 4; k++) B.b(x + s * w * .27 - .4 + k * .26, y + 1.36, z + 1.74, .16, .26, .16, pick(['#ff8a9a', '#8affe8', '#c89af0'])) } B.b(x, y + 1.1, z + 1.54, .9, 2.1, .1, '#4a3024'); B.b(x + .28, y + 1.1, z + 1.62, .1, .1, .08, '#ffe08a', 0, 0, 0, 1); const gl = glow('#ffb860', 7, .28); gl.position.set(x, y + 1.9, z + 2.4); if (!o.off) { g.add(gl); anim.push(t => { gl.material.opacity = .24 + sin(t * 1.3 + x) * .05 }) }
      if (o.who) { const m = new THREE.Group(), P = (w2, h2, X, Y) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, .02), new THREE.MeshBasicMaterial({ color: '#2a1810', fog: false })); q.position.set(X, Y, 0); m.add(q); return q }; P(.42, .4, 0, -.3); P(.24, .24, 0, .02); const arm = P(.1, .36, .22, .02); m.position.set(x + w * .27, y + 1.8, z + 1.63); g.add(m); anim.push(t => { const near = V && abs(V.y - y - 2) < 8; arm.rotation.z = near ? -.5 + sin(t * 7) * .5 : -2.4; arm.position.y = near ? .02 : -.3; m.position.x = x + w * .27 + sin(t * .4) * .08 }) } }
    // три террасы, на каждой своя улица
    for (const [y, l] of [[-84, [[-8, 4.4, '#8a5a4a', { who: 1 }], [-2, 4.6, '#5a7a8a'], [4.4, 4.2, '#a08a5a', { off: 1 }], [10, 4.6, '#7a5a7a']]], [-95, [[-9.6, 4.6, '#5a6a8a'], [-3.6, 4.2, '#8a7a5a', { who: 1 }], [2.6, 5, '#8a4a4a'], [9.4, 4.4, '#4a7a6a', { who: 1 }]]], [-106.4, [[-9, 4.6, '#6a5a8a', { off: 1 }], [-2.4, 5, '#5a7a7a', { who: 1 }], [5, 4.4, '#8a6a4a']]]]) { B.b(0, y - .5, -6.4, 30, 1, 6.4, '#4a5264'); for (let i = 0; i < 26; i++) B.b(-14 + i * 1.12, y + .04, -3.6, 1.04, .16, 1.1, pick(['#5e6880', '#525c72', '#6a7490'])); for (const [x, w, c, o] of l) house(x, y, -6.6, w, c, o); for (const x of [-5.6, 1, 7.4]) { B.b(x, y + 1.3, -3.6, .16, 2.6, .16, '#2a3444'); B.b(x, y + 2.7, -3.6, .44, .5, .44, '#8affe8', 0, 0, 0, 1); B.b(x, y + 3, -3.6, .6, .12, .6, '#2a3444'); const q = glow('#5affe0', 4.4, .4); q.position.set(x, y + 2.7, -3.3); g.add(q) } }
    // колокольня входит в проход, под ней плавает звонарь; скамейка, качели
    B.b(-8.4, -90.4, -.4, 2.4, 4.6, 2.4, '#5a6478'); B.b(-8.4, -87.8, -.4, 3, .5, 3, '#3a5a6a'); B.b(-8.4, -87, -.4, 1.8, 1.2, 1.8, '#32505f'); B.b(-8.4, -89.4, .84, 1, 1.4, .1, '#0a1420'); B.b(-8.4, -89.3, .9, .7, .7, .1, '#c89a3a'); box(-8.4, -89.4, 3, 6); B.b(8.8, -100, -.2, 4.4, .7, 2.4, '#4a5264'); box(8.8, -100, 4.6, 1)
    const sw = new THREE.Group(), sb = bricks(3); sb.line([-.6, 0, 0], [-.6, -2.2, 0], .06, '#c8bca0'); sb.line([.6, 0, 0], [.6, -2.2, 0], .06, '#c8bca0'); sb.b(0, -2.2, 0, 1.5, .12, .5, '#8a6440'); sw.add(sb.mesh()); sw.position.set(-6, -91.6, -3.4); g.add(sw); B.b(-6, -91.5, -3.4, 2.2, .2, .2, '#5a4030'); anim.push(t => { sw.rotation.x = sin(t * 1.1) * .5 })
  })
  // ── тишина: кости, корона, глаз ──
  part(102, 134, (B, g) => {
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const a = k / 6 * 1.7; B.b(s * (sin(a) * 6.4) + 1, -127 + (1 - cos(a)) * 5.4, -5 - i * 2.2, .6, 1.4, .6, k % 2 ? '#a8a498' : '#989488', 0, 0, s * (1.5 - a)) } for (let i = 0; i < 90; i++) B.b(rnd(-16, 16), -130 - r(), rnd(-20, 3), 2 + r() * 2, 1.4, 2, pick(['#3a3a4c', '#30303f', '#46465a'])); for (let i = 0; i < 40; i++) B.b(rnd(-12, 12), -129.2, rnd(-7, 1), .16, .3 + r() * .7, .16, pick(['#3fd8cc', '#8a6ae0']), 0, 0, r() - .5, r() < .6 ? 1 : 0)
    const K = bricks(8), cr = new THREE.Group(); for (let i = 0; i < 10; i++) { const a = i * .628; K.b(cos(a) * .9, 0, sin(a) * .9, .6, .4, .2, '#d8a83a', 0, -a + 1.57); if (i % 2) { K.b(cos(a) * .9, .5, sin(a) * .9, .2, .8, .2, '#e8c050'); K.b(cos(a) * .9, .95, sin(a) * .9, .24, .24, .24, '#ff5a5a', 0, 0, 0, 1) } } cr.add(K.mesh()); cr.position.set(-7.4, -128.6, -3.4); cr.rotation.z = .4; g.add(cr); const cg = glow('#ffcf5a', 5, .3); cg.position.copy(cr.position); g.add(cg); anim.push(t => { cg.material.opacity = .2 + sin(t * .8) * .12 })
    // глаз: больше дома. Открывается, когда на него светят
    const eye = (V.eye = new THREE.Group()), P = (w, h, c, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .3), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.z = z; eye.add(m); return m }; for (const [W2, H2, c, z] of [[13, 6.4, '#3a2410', -.2], [11.6, 5.6, '#a86a1c', 0], [8, 5, '#d8982c', .1], [5, 4.2, '#ffd25a', .2]]) for (let i = 0; i < 11; i++) { const u = (i - 5) / 5.5, m = P(max(.4, W2 * (1 - u * u) ** .75), H2 / 11 + .03, c, z); m.position.y = u * H2 / 2 } const pu = new THREE.Group(); for (let i = 0; i < 7; i++) { const u = (i - 3) / 3.6, m = P(1.1 * (1 - u * u) ** .6, .56, '#08060a', .35); m.position.y = u * 1.9; pu.add(m) } { const m = P(.4, .4, '#fffbe8', .5); m.position.set(.5, .9, .5); pu.add(m) } eye.add(pu); const li = [P(14.5, 5, '#0c0d18', .7), P(14.5, 5, '#0c0d18', .7)]; eye.position.set(3, -118, -17); g.add(eye); V.eyeO = 0; anim.push((t, dt) => { const near = -V.y > 111 && V.st !== 'done'; V.eyeO += ((near ? 1 : 0) - V.eyeO) * min(1, dt * .5); const o = V.eyeO < .05 ? 0 : V.eyeO * (sin(t * .9) > .985 ? .1 : 1); li[0].position.y = 2.5 + o * 3.4; li[1].position.y = -2.5 - o * 3.4; eye.visible = V.eyeO > .04; pu.position.x = clamp((V.x - 3) * .32, -3, 3); pu.position.y = clamp((V.y + 118) * .2, -1.2, 1.2); if (V.eyeO > .6 && !V.saw) { V.saw = 1; SN.fx('whale', .6); V.shake = .6; buzz('heavy'); say('Оно посмотрело', 3.4, 'bad'); (G.hero.sea ||= {}).eye = 1 } })
  })
  // ── медузы, планктон, сундуки, записки ──
  for (const [x, y, c] of [[-4, 27, 0], [5, 35, 1], [0, 44, 0], [-6, 48, 1], [6, 59, 0], [-2, 66, 1], [4, 77, 0], [-3, 84, 1], [2, 91, 0], [-6, 98, 1], [6, 108, 1], [-3, 115, 0], [4, 122, 1]]) { const B = bricks(6), g = new THREE.Group(), k = c ? '#ff8ac8' : '#a88aff'; B.b(0, .3, 0, 1, .3, 1, k, 0, 0, 0, 1); B.b(0, .06, 0, 1.3, .3, 1.3, k); for (let i = 0; i < 6; i++) for (let q = 0; q < 4; q++) B.b(cos(i) * .4 + sin(q + i) * .08, -.3 - q * .34, sin(i) * .4, .09, .34, .09, q % 2 ? '#ffffff' : k); g.add(B.mesh(), glow(k, 3.4, .34)); scene.add(g); V.jelly.push({ g, x, y: -y, p: r() * 6 }) }
  const day0 = day(), h = G.hero, dc = h.sea?.dc?.d === day0 ? h.sea.dc.l : [], got = h.sea?.notes || [], want = TL.wants(h, 's_deep', 'note'), sn = h.tales?.s_deep?.seen || []
  D.PLANK.forEach(([x, y], i) => { const g = glow('#8affe8', 2.6, .8), c = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), new THREE.MeshBasicMaterial({ color: '#d8fff8', fog: false })), q = new THREE.Group(); q.add(g, c); scene.add(q); V.loot.push({ k: 'oil', i, x, y: -y, g: q }) })
  D.CHESTS.forEach(([x, y], i) => { if (dc.includes(i)) return; const B = bricks(5), q = new THREE.Group(); B.b(0, 0, 0, 1.3, .7, .9, '#6a4a30'); B.b(0, .46, 0, 1.34, .3, .94, '#7a5838'); for (const s of [-.4, .4]) B.b(s, .2, 0, .14, 1.1, 1, '#c8a860'); B.b(0, .3, .5, .24, .3, .08, '#ffe08a', 0, 0, 0, 1); B.b(0, -.6, 0, 2.2, .5, 1.6, '#5a5a6a'); q.add(B.mesh(), glow('#ffd86a', 3, .3)); scene.add(q); V.loot.push({ k: 'chest', i, x, y: -y, g: q }) })
  D.NOTES.forEach(([x, y], i) => { if (want ? sn.includes('n' + i) : got.includes(i)) return; const B = bricks(5), q = new THREE.Group(); B.b(0, 0, 0, .34, .8, .34, '#5ac08a'); B.b(0, .52, 0, .16, .3, .16, '#5ac08a'); B.b(0, .7, 0, .18, .14, .18, '#a87a4a'); B.b(0, -.04, .02, .2, .5, .36, '#fff4d8', 0, 0, 0, 1); q.add(B.mesh(), glow('#fff0c0', 2.6, .4)); q.rotation.z = .3; scene.add(q); V.loot.push({ k: 'note', i, x, y: -y, g: q }) })
}
// ─── Рыба ───
function spawn(id, y) { const t = D.tier(id), w = D.SIZE[t] * rnd(.9, 1.1), m = fishMesh(id, w), dir = Math.random() < .5 ? -1 : 1; V.scene.add(m); const f = { id, t, w, m, x: rnd(-9, 9), y: y ?? -rnd(D.SEA[id][1], D.SEA[id][2]), z: rnd(-.5, .1), dir, v: rnd(.8, 1.7), p: rnd(0, 6), st: 'swim', cd: rnd(0, 2), mode: D.SEA[id][3], c: new THREE.Color() }; f.hy = f.y; V.fish.push(f); return f }
function stock() { const n = [0, 4, 3, 2, 1.2, 1, 1], night = SKY.isNight(); for (const id in D.SEA) { const [t, a, b] = D.SEA[id]; if (id === 'mr_utro' && !night) continue; if (a > V.depthM) continue; const k = Math.round(n[t] * clamp((b - a) / 26, .8, 1.6)) + (night && t > 2 ? 1 : 0); for (let i = 0; i < k; i++) spawn(id, -(a + (b - a) * (i + rnd(.1, .9)) / k)) }
  // рядом с началом всегда есть кому клюнуть
  spawn('mr_kilka', -7); spawn('mr_bych', -11) }
const facing = f => { f.m.position.set(f.x, f.y, f.z); f.m.scale.set(-f.dir * f.w * (f.flat ?? 1), f.w, 1) }
const scare = (f, s = 5) => { f.st = 'flee'; f.cd = s; f.t0 = 0; f.dir = f.x > V.x ? 1 : -1 }
const spit = (x, y, n = 6) => { for (let i = 0; i < n; i++) { const b = V.bub.find(b => b.l <= 0); if (b) Object.assign(b, { x: x + rnd(-.4, .4), y: y + rnd(-.3, .3), z: rnd(-.3, .6), l: rnd(.8, 2), s: rnd(.08, .22), p: rnd(0, 6) }) } }

// ─── Действия ───
export function act(k) {
  if (!V || V.st === 'done') return
  if (k === 'rise') { if (V.st !== 'dive') return; V.rise = V.rise ? 0 : 1; sfx('reel'); ui({ rise: !!V.rise }); return }
  if (k !== 'hit') return
  if (V.st === 'bite') { const f = V.fsh; V.st = 'tug'; sfx('crit'); buzz('good'); V.tug = { p: .42, dir: Math.random() < .5 ? -1 : 1, t: rnd(.8, 1.4), n: 0 }; f.st = 'tug'; V.rise = 0; ui({ bite: 0, tug: { p: 42, d: V.tug.dir }, rise: false }); tip('tug', 'Рыба тянет в сторону. Держите стрелку в другую!'); return }
  if (V.st === 'dive') { const f = V.fish.find(f => f.st === 'come' && hypot(f.x - V.x, f.y - V.y) < 4); if (f) { scare(f); sfx('miss'); say('Рано! Ждите знак', 1.6, 'bad') } }
}
function hurt(why) { V.hp--; V.inv = 1.5; V.shake = .8; sfx('hurt'); buzz('bad'); ui({ hp: V.hp }); if (V.hp <= 0) { SN.fx('wood'); return done('snap') } say(why, 2, 'bad') }
function hooked(f) {
  V.st = 'dive'; V.tug = null; V.chain.push(f.id); V.tier = f.t; V.bait = f.id; V.bites = 0; V.fish = V.fish.filter(q => q !== f); if (V.pet) V.scene.remove(V.pet.m); V.pet = f; f.st = 'bait'; V.worm.visible = false; const r = J.caught(G.hero, f.id, D.sizeOf(f.id, 1, 0, () => .1)); if (r.first) V.fresh = (V.fresh || []).concat(f.id); spit(V.x, V.y, 14); SN.fx('splash', .6); sfx(f.t > 3 ? 'level' : 'coin'); buzz('good'); V.inv = 1.2; V.punch = 1
  ui({ tug: null, bite: 0, bait: f.id, chain: [...V.chain], bites: 0 }); const nx = D.nextFor(f.t, V.depthM).length; say(`${FISH[f.id].name}!`, 2.4, 'good'); if (V.chain.length === 1) setTimeout(() => V && tip('chain', 'Теперь она сама наживка. На неё клюнет рыба крупнее'), G.fast ? 10 : 2500); if (V.chain.length === 2) setTimeout(() => V && tip('up', 'Можно рискнуть глубже или жать «Наверх»'), G.fast ? 10 : 2500)
  if (V.chain.length >= 3) for (const q of TL.bump(G.hero, 'chain', 'c' + Date.now())) toast(q.msg, 'good'); if (V.chain.length > (G.hero.sea?.chain || 0)) (G.hero.sea ||= {}).chain = V.chain.length; void nx
}
function pick(l) {
  l.gone = 1; V.scene.remove(l.g); const h = G.hero, q = (h.sea ||= {}); spit(l.x, l.y, 8)
  if (l.k === 'oil') { V.fuel = min(V.fuelM, V.fuel + 14); sfx('heal'); say('Фонарь горит ярче', 1.4, 'good') }
  if (l.k === 'chest') { if (q.dc?.d !== day()) q.dc = { d: day(), l: [] }; q.dc.l.push(l.i); const n = 60 + l.i * 70 + h.lvl * 10; h.gold += n; const id = l.i > 2 ? 'pearl' : 'oldcoin'; L.add(h, id, l.i > 2 ? 1 : 3); V.gold = (V.gold || 0) + n; sfx('key'); say(`Сундук! ${n} золота, ${L.MATS[id].name.toLowerCase()}`, 2.6, 'good') }
  if (l.k === 'note') { (q.notes ||= []).includes(l.i) || q.notes.push(l.i); sfx('star'); const [, , t, s] = D.NOTES[l.i]; V.msgT = 6.5; ui({ msg: s, mc: 'note', mt: t }); for (const m of TL.bump(h, 'note', 'n' + l.i)) toast(m.msg, 'good') }
  E.commit()
}
function done(how) {
  if (V.st === 'done') return; V.st = 'done'; const h = G.hero; V.rise = 0; let got = null, id = V.bait
  if (how !== 'snap' && id) {
    if (V.bites >= 3) { J.caught(h, 'bones', 0); const g = 15 + h.lvl; h.gold += g; got = { id: 'bones', gold: g, chain: V.chain } }
    else { const n = V.chain.length, f = FISH[id], cm = D.sizeOf(id, n, V.bites), was = h.log.fish[id]?.[1] || 0; h.log.fish[id][1] = max(was, cm); L.add(h, 'f_' + id, 1); got = { id, cm, record: cm > was && !V.fresh?.includes(id), first: V.fresh?.includes(id), chain: V.chain, bites: V.bites, xp: Math.round((18 + f.rar * f.rar * 14 + D.tier(id) * 16) * D.bonus(n)) }; if (n > 2 || f.boon === 'gold') { got.gold = Math.round(D.tier(id) * 22 * D.bonus(n)); h.gold += got.gold } const up = R.gainXp(h, got.xp); if (up) got.level = h.lvl; const o = D.order(day()); if (o.id === id && cm >= o.cm && h.sea?.ord !== day()) got.order = o }
  } else if (how !== 'snap' && V.saw && !V.chain.length) { J.caught(h, 'bow', 0); got = { id: 'bow', chain: [] } }
  sfx(got?.cm ? FISH[id].rar > 2 ? 'level' : 'coin' : how === 'snap' ? 'fumble' : 'miss'); if (got?.cm) buzz('good'); G.pad.x = G.pad.z = 0; ui({ st: 'done', got, snap: how === 'snap', lost: how === 'snap' ? id : '', deep: Math.round(V.deep), gold: V.gold || 0, msg: '', tug: null, bite: 0, warn: 0 }); E.commit(true)
}
export function again() { const a = V?.at; close(); open(a) }

// ─── Кадр ───
const run = { tick, draw, get v() { return V } }
export function steer() { const k = G.keys; let x = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0) + G.pad.x, y = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0) - G.pad.z; const l = hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y] }
function tick(dt) {
  const v = V; if (!v) return; v.T += dt; const T = v.T, d0 = -v.y; let [ix, iy] = steer(); const live = v.st !== 'done'
  if (live) {
    if (iy < -.3) v.rise = 0; let tx2 = ix * 7, ty = iy > 0 ? iy * 6.5 : iy < 0 ? iy * 8 : -.7; if (v.rise) ty = 8.4 + min(4, d0 * .04); if (v.T < 1.2 && !v.rise) ty = min(ty, -4)
    if (v.st === 'bite') { tx2 *= .1; ty = 0 } if (v.st === 'tug') { tx2 = v.tug.dir * 1.8 + ix * 1.2; ty = -.6 } v.vx += (tx2 - v.vx) * min(1, dt * 5); v.vy += (ty - v.vy) * min(1, dt * 4.4); let nx = clamp(v.x + v.vx * dt, -WIDE(), WIDE()), ny = v.y + v.vy * dt; if (ny < -v.depthM) { ny = -v.depthM; if (iy < 0 && !v.endT) { v.endT = 1; say(v.depthM < 128 ? 'Леска вся. Глубже нужна другая катушка' : 'Дно', 3) } }
    for (const [x, y, w, h] of v.ob) { const q = .5, dx = nx - x, dy = ny - y; if (abs(dx) < w + q && abs(dy) < h + q) { const px2 = w + q - abs(dx), py = h + q - abs(dy); if (px2 < py) nx += (dx > 0 ? 1 : -1) * px2; else { ny += (dy > 0 ? 1 : -1) * py; if (v.rise && dy < 0) nx += (x > 0 ? -1 : 1) * dt * 5 } } }
    v.x = nx; v.y = ny; v.deep = max(v.deep, -ny); if (v.y > -.8 && v.T > 2.2) return done('up')
    v.inv = max(0, v.inv - dt); v.fuel = max(0, v.fuel - dt * (v.st === 'dive' ? 1 : .4)); if (v.fuel < 12 && !v.low1) { v.low1 = 1; say('Фонарь гаснет. Пора наверх', 3, 'bad'); SN.fx('whisper', .5) }
    const z = D.zoneAt(-v.y); if (z !== v.zone) { if (z > v.zone && z > (v.zMax ?? -1)) { v.zMax = z; ui({ zone: z, zn: T }); if (z === 3) for (const q of TL.bump(G.hero, 'street', 'street')) toast(q.msg, 'good'); if (z > 2) SN.fx(z === 3 ? 'bell' : 'whisper', .6) } v.zone = z }
    for (const l of v.loot) if (!l.gone && hypot(l.x - v.x, l.y - v.y) < 1.5) pick(l)
    if (v.inv <= 0) for (const j of v.jelly) if (hypot(j.g.position.x - v.x, j.g.position.y - v.y) < 1.15) { v.vx = (v.x > j.x ? 1 : -1) * 7; hurt('Медуза! Леска зашипела'); break } if (!V || v.st === 'done') return
    bite(dt, ix); if (!V || v.st === 'done') return; shark(dt)
  }
  // рыба думает только рядом с крючком
  const near = 4.6 + v.R * .34, sp = hypot(v.vx, v.vy); let come = false
  for (const f of v.fish) { if (abs(f.y - v.y) > 17) { f.m.visible = false; continue } f.m.visible = true; const dx = v.x - f.x, dy = v.y - .5 - f.y, d = hypot(dx, dy), want = D.takes(v.tier, f.t); f.cd -= dt
    if (f.st === 'swim') { f.x += f.dir * f.v * dt; f.y += (f.hy + sin(T * .6 + f.p) * .7 - f.y) * min(1, dt); if (abs(f.x) > 10) f.dir = f.x > 0 ? -1 : 1; if (live && v.st === 'dive' && !v.rise && f.cd < 0 && d < near + (f.mode === 'bold' ? 1.6 : 0)) { if (want && (f.mode !== 'shy' || sp < 6.5)) { f.st = 'come'; f.w8 = f.mode === 'hunt' ? 0 : f.mode === 'shy' ? rnd(.9, 1.7) : rnd(.3, .8) } else if (!want && f.t <= v.tier && d < 3.6) scare(f, 3) } }
    else if (f.st === 'come') { come = true; const stop = f.w8 > 0 ? 2.1 : 0, k = f.mode === 'hunt' ? 7 : f.w8 > 0 ? 2.6 : 5; f.dir = dx > 0 ? 1 : -1; if (d > stop + .1) { f.x += dx / d * k * dt; f.y += dy / d * k * dt } else f.w8 -= dt; if (!live || v.rise || d > near + 5 || v.st !== 'dive') { f.st = 'swim'; f.hy = f.y; f.cd = 1.5 } else if (f.mode === 'shy' && sp > 6.8) { scare(f); say('Спугнули. Она любит тишину', 1.8, 'bad') } else if (d < .75 && v.st === 'dive') { v.st = 'bite'; v.fsh = f; f.st = 'bite'; v.bt = v.bt0 = (1.15 - f.t * .07) * (G.fast ? 3 : 1); sfx('bite'); buzz('heavy'); ui({ bite: 1 }); tip('hit', 'Клюёт! Жмите «Подсечь»') } }
    else if (f.st === 'flee') { f.t0 = (f.t0 || 0) + dt; f.x += f.dir * 7 * dt; if (abs(f.x) > 12.5 || f.t0 > 1.6) { f.st = 'swim'; f.hy = f.y; f.x = clamp(f.x, -10, 10) } }
    else if (f.st === 'bite' || f.st === 'tug') { f.dir = f.st === 'tug' ? v.tug?.dir || f.dir : f.dir; const o = f.dir * -.0; f.x = v.x + .2 + f.dir * f.w * -.42 * -1 * (f.st === 'bite' ? -1 : 1) + o; f.y = v.y - .55 + sin(T * 20) * .06 }
    f.flat = .82 + .18 * cos(T * (f.st === 'swim' ? 6 : 13) + f.p); facing(f); f.m.rotation.z = f.st === 'swim' ? sin(T + f.p) * .06 : sin(T * 9 + f.p) * .1; shine(f, d) }
  if (live) ui({ come })
  if (v.pet) { const p = v.pet, k = v.bites ? 1 - v.bites * .14 : 1; p.flat = (.8 + .2 * cos(T * (v.rise ? 16 : 9))) * k; p.dir = abs(v.vx) > .8 ? (v.vx > 0 ? 1 : -1) : p.dir; p.x = v.x + .25 - p.dir * p.w * .4; p.y = v.y - .5 - p.w * .1; facing(p); p.m.rotation.z = p.dir * (v.rise ? .55 : .16) + sin(T * 7) * .09; p.m.visible = true; p.c.setScalar(1); p.m.material.color.lerp(p.c, .2); if (v.st === 'tug') p.m.visible = false }
  world(dt); SN.ambient?.(.25, 0, 0)
  // счётчики на экране
  v.uiT = (v.uiT || 0) - dt; if (v.uiT < 0 && live) { v.uiT = .12; ui({ m: Math.round(-v.y), fuel: Math.round(v.fuel / v.fuelM * 100), rise: !!v.rise }) } if (v.msgT > 0 && (v.msgT -= dt) <= 0) ui({ msg: '', mt: '' })
}
const WIDE = () => D.WIDE
function bite(dt, ix) {
  const v = V, f = v.fsh; if (v.st === 'bite') { if ((v.bt -= dt) <= 0) { v.st = 'dive'; scare(f); sfx('miss'); ui({ bite: 0 }); if (f.mode === 'hunt') hurt('Дёрнула и ушла. Леска трещит'); else say('Ушла. Придёт другая', 1.6) } }
  else if (v.st === 'tug') { const t = v.tug, w = f.t, good = ix * t.dir < -.3, bad = ix * t.dir > .3; if ((t.t -= dt) < 0) { t.dir *= -1; t.t = rnd(.75, 1.7) - w * .07; t.n++; spit(v.x, v.y, 3) } t.p += dt * (good ? .46 - w * .032 : bad ? -.42 - w * .03 : -.13 - w * .015); if (good && (v.reelT = (v.reelT || 0) - dt) < 0) { v.reelT = .15; sfx('reel') } v.shake = max(v.shake, .12); ui({ tug: { p: Math.round(clamp(t.p, 0, 1) * 50) * 2, d: t.dir } }); if (S.dive.tug?.d !== t.dir || abs(S.dive.tug.p - t.p * 100) > 2) set({ dive: { ...S.dive, tug: { p: Math.round(clamp(t.p, 0, 1) * 100), d: t.dir } } })
    if (t.p >= 1) hooked(f); else if (t.p <= 0) { v.st = 'dive'; v.tug = null; scare(f, 9); ui({ tug: null }); if (v.pet && Math.random() < .5) { v.scene.remove(v.pet.m); v.pet = null; v.tier = 0; v.bait = ''; v.chain = []; v.worm.visible = true; ui({ bait: '', chain: [] }); hurt('Сорвалась и утащила наживку') } else hurt('Сорвалась') } }
}
// чужая пасть: пока тащите добычу наверх, на неё охотятся
function shark(dt) {
  const v = V; if (!v.sh) { if (v.tier >= 3 && v.rise && v.y < -14 && (v.sharkCd -= dt * (v.fuel <= 0 ? 1.7 : 1)) < 0) { const s = Math.random() < .5 ? -1 : 1, m = fishMesh('mr_akula', 6.4); v.scene.add(m); v.sh = { m, s, t: -1.15, x: s * 16, y: v.y + 9, w: 6.4, id: 'mr_akula', c: new THREE.Color(), dir: -s, z: .1 }; ui({ warn: s }); sfx('warp'); SN.fx('whale', .25); tip('shark', 'Кто-то хочет вашу рыбу! Уходите в сторону') } return }
  const q = v.sh; q.t += dt; if (q.t < 0) { q.y = v.y + 7 + v.vy * .5; q.x = q.s * 15; q.ty = null } else { q.ty ??= v.y - .6 + v.vy * .42; q.x += q.dir * 21 * dt; q.y += (q.ty - q.y) * min(1, dt * 7); if (q.t > .12) ui({ warn: 0 }); if (!q.hit && hypot(q.x + q.dir * 2 - v.x, (q.y - v.y + .6) * 1.3) < 1.7) { q.hit = 1; v.bites++; v.shake = 1; buzz('heavy'); sfx('hurt'); spit(v.x, v.y, 16); ui({ bites: v.bites }); say(v.bites >= 3 ? 'Осталась только голова и достоинство' : v.bites === 2 ? 'Опять! Рыба стала короче' : 'Хвать! Откусила кусок', 2.4, 'bad') } } q.flat = .9 + sin(v.T * 12) * .1; facing(q); shine(q, hypot(q.x - v.x, q.y - v.y)); if (abs(q.x) > 17 && q.t > .3) { v.scene.remove(q.m); v.sh = null; v.sharkCd = rnd(3.4, 6) - v.tier * .25; ui({ warn: 0 }) }
}
// у фонаря рыба цветная, дальше только тень
function shine(f, d) { const v = V, k = clamp(1.3 - d / (v.R * .82), 0, 1), day1 = clamp(1.05 - -f.y / 60, .0, 1), g = FISH[f.id]?.ex === 'glow' || FISH[f.id]?.ex === 'lamp' ? .75 : 0; f.c.copy(v.scene.fog.color).multiplyScalar(.42).lerp(C1.set('#ffffff'), max(k, day1 * .9, g)); f.m.material.color.lerp(f.c, .25) }
function world(dt) {
  const v = V, T = v.T, d = -v.y, k = tone(max(0, d), v.scene.fog.color), fu = clamp(v.fuel / 14, .3, 1), flick = v.fuel < 12 ? .75 + Math.random() * .25 : 1; v.scene.background.copy(v.scene.fog.color); v.amb.intensity = k; v.amb.color.set('#d8fff8').lerp(C1.set('#5a8ad8'), clamp(d / 70, 0, 1)); v.scene.fog.far = lerp(58, 34, clamp(d / 110, 0, 1)); v.R = (5.4 + (D.lvOf(G.hero, 'lamp')) * .9) * fu; v.lamp.intensity = (26 + d * .75) * fu * flick; v.lamp.distance = v.R * 3.2; v.halo.material.opacity = (.2 + clamp(d / 420, 0, .2)) * fu * flick; v.halo.scale.setScalar(4 + v.R * .7)
  v.hook.position.set(v.x, v.y, 0); v.hook.rotation.z = clamp(-v.vx * .05, -.4, .4); v.line.rotation.z = -v.hook.rotation.z + v.x * .004; v.lamp.position.set(v.x, v.y + .5, 2.4); for (const f of v.anim) f(T, dt)
  for (const j of v.jelly) { j.g.visible = abs(j.y - v.y) < 18; j.g.position.set(j.x + sin(T * .35 + j.p) * 1.6, j.y + sin(T * .8 + j.p) * 1.3, 0); const q = 1 + sin(T * 2.4 + j.p) * .12; j.g.scale.set(q, 2 - q, q) }
  for (const l of v.loot) if (!l.gone) { l.g.visible = abs(l.y - v.y) < 18; l.g.position.set(l.x, l.y + (l.k === 'chest' ? 0 : sin(T * 1.6 + l.i) * .25), 0); if (l.k !== 'chest') l.g.rotation.y = T + l.i }
  v.dust.forEach((q, i) => { let y = q[1] - (T * .35 + v.y * .82) % 28; y = ((y + 14) % 28 + 28) % 28 - 14; O.position.set(q[0] + sin(T * .4 + q[4]) * .5, v.cy + y, q[2]); O.rotation.set(q[4], q[4], 0); O.scale.setScalar(q[3]); O.updateMatrix(); v.snow.setMatrixAt(i, O.matrix) }); v.snow.instanceMatrix.needsUpdate = true; v.snow.material.opacity = lerp(.55, .22, clamp(d / 100, 0, 1))
  if (Math.random() < dt * (v.rise ? 9 : 1.4)) spit(v.x, v.y, 1); v.bub.forEach((b, i) => { if (b.l > 0) { b.l -= dt; b.y += dt * 3.2 } O.position.set((b.x || 0) + sin(T * 5 + (b.p || 0)) * .12, b.y || 0, b.z || 0); O.rotation.set(0, 0, 0); O.scale.setScalar(b.l > 0 ? b.s : 0); O.updateMatrix(); v.bubM.setMatrixAt(i, O.matrix) }); v.bubM.instanceMatrix.needsUpdate = true; v.shake = max(0, v.shake - dt * 2); v.punch = max(0, (v.punch || 0) - dt * 1.6)
}
function draw(ren, post, T) {
  const v = V; if (!v) return; const c = v.cam, w = ren.domElement.clientWidth || innerWidth, h = ren.domElement.clientHeight || innerHeight, por = w / h < .8; c.aspect = w / h; c.fov = por ? 52 : 44; const Dz = (por ? 23 : 17) - v.punch * 3, hw = Math.tan(c.fov * PI / 360) * Dz * c.aspect, lim = max(0, 11 - hw); v.cx = clamp(lerp(v.cx, v.x, .12), -lim, lim); v.cy += (v.y - (v.rise ? -2.4 : por ? 3.2 : 1.4) - v.cy) * .12; v.cy = min(v.cy, -3.4); const q = v.shake * .4; c.position.set(v.cx + rnd(-q, q), v.cy + rnd(-q, q), Dz); c.rotation.set(0, 0, sin(v.T * .4) * .008); c.updateProjectionMatrix(); post.m.uniforms.mood.value = .55; post.m.uniforms.dof.value = 0; post.render(ren, v.scene, c, T)
}
