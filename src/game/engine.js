import * as THREE from 'three'
import * as IN from './intro.js'
import { detailAll, DETAIL, loadHD, TEX_PX } from './detail.js'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import * as R from './rules.js'
import { buildTown, buildInterior } from './world.js'
import { buildForest } from './forest.js'
import * as TL from './tales.js'
import { THEME_IDS } from './themes.js'
import { buildField, GRAVES } from './field.js'
import { buildDungeon } from './dungeon3d.js'
import { buildDelve } from './delve3d.js'
import * as X from './expedition.js'
import { DELVES } from './delve.js'
import { THEMES } from './themes.js'
import { building } from './kit.js'
import { heroRig, gearOf, creature, Sparks, weaponMesh, ghost, dropHead } from './voxel.js'
import { appear } from './looks.js'
import * as PK from './perks.js'
import { DROPS } from './uniques.js'
import { canUse } from './skills.js'
import * as SM from './smithing.js'
import { left as starsLeft } from './stars.js'
import { MOVES, HERO_DODGE, parseFx } from './moves.js'
import { style } from '../style/index.js'
import { Trails } from '../style/trail.js'
import { shotMesh, shotAt, TIME, SPIN } from '../style/shots.js'
import { SIG, relicDrop } from './relics.js'
import { Effects } from './fx.js'
import * as QB from './quests.js'
import * as DL from './dicelook.js'
import { cloud } from '../net/cloud.js'
import { buildVillage } from './village3d.js'
import * as ST from './steward.js'
import * as AR from './arena.js'
import * as WB from './wantedboard.js'
import * as TR from './trade.js'
import * as PT from './party.js'
import * as CO from './coop.js'
import * as L from './loot.js'
import * as AN from './angler.js'
import * as J from './journal.js'
import { kindOf } from './arms.js'
import { Post } from './post.js'
import * as FUN from './fun.js'
import * as GUIDE from './guide.js'
import './snakerig.js'
import { WEAR } from './wear.js'
import { buildGardenHouse } from './gardenhouses.js'
import { buildGarden } from './garden.js'
import * as SW from './swim.js'
import * as ACT from './acts.js'
import * as ATM from './atmos.js'
import * as HIRES from '../sea/hires.js'
import * as SF from './serpfight.js'
import * as SKY from './sky.js'
import * as PET from './pet.js'
import * as BS from './beasts.js'
import { hutLand } from './kindle.js'
import * as SEA from '../sea/voyage.js'
import * as FL from '../sea/fleet.js'
import { buildPort, portSteps } from '../sea/port.js'
import * as HB from '../sea/portplay.js'
import * as IS from '../sea/isleplay.js'
import { buildIsle, isleSteps } from '../sea/islebuild.js'
import { buildDeck } from '../sea/deck.js'
import * as GP from './gardenplay.js'

const PITCH = 47 * Math.PI / 180, YAW = [0, Math.PI, Math.PI / 2, -Math.PI / 2], STYLE = { warrior: ['slash', 'slash', 'chop'], rogue: ['stab', 'stab', 'flurry'], mage: ['slash', 'cast', 'meteor'], priest: ['slash', 'cast', 'meteor'], ranger: ['bow', 'bow', 'bow'] }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms * (G.fast ? .02 : 1)))
export const G = { hero: null, pos: new THREE.Vector3(), dir: 0, move: { x: 0, z: 0 }, pad: { x: 0, z: 0 }, keys: new Set(), mobs: [], peers: new Map(), W: null, fast: false }
let post, frame = 0, lastF = 0, shot = false, fx, stop3 = 0, zoom = 0, sparks, shots = [], ren, scene, cam, root, labelRoot, hemi, sun, lightPool, d20, dScene, dCam, heroM, mini, clock = new THREE.Clock(), T = 0, stepT = 0, sendT = 0, miniT = 0, dist = 26, target = new THREE.Vector3(), armed = true, busy = false, raf, shake = 0, labelEls = new Map(), dieAnim = null, preview = null

// ─── Запуск ───
export function mount(canvas, labels) {
  root = canvas; labelRoot = labels
  ren = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; ren.autoClear = false; post = new Post(); soft = (() => { try { const g = ren.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|basic render|software/i.test(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '') } catch { return false } })(); const g0 = gfx; setGfx(soft && gfx === 'auto' && !/shot/.test(location.search) ? 'low' : gfx, true); gfx = g0; if (soft && g0 === 'auto' && !/shot/.test(location.search)) fast = true
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, 1, 120); cam.rotation.set(-PITCH, 0, 0)
  hemi = new THREE.HemisphereLight(); sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(innerWidth > 900 ? 2048 : 1536, innerWidth > 900 ? 2048 : 1536); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); sun.shadow.bias = -.002; sun.shadow.radius = 2.6; if ('intensity' in sun.shadow) sun.shadow.intensity = .8; sun.shadow.normalBias = .05
  lightPool = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#fff', 0, 10, 1.7); scene.add(l); return l }); scene.add(hemi, sun, sun.target); sparks = new Sparks(scene, 420); FUN.init({ G, sparks, travel, commit, scene, hemi, sun }); ACT.init({ E, G, sparks }); ATM.init(scene); GUIDE.init(G, scene); fx = new Effects(scene); trails = new Trails(scene)
  dScene = new THREE.Scene(); dCam = new THREE.PerspectiveCamera(30, 1, .1, 50); dCam.position.z = 12; const a = new THREE.DirectionalLight('#fff4e0', 2.6); a.position.set(-2, 4, 6); dScene.add(a, new THREE.AmbientLight('#cbbfe0', 1.1)); d20 = {}
  addEventListener('resize', resize); resize()
  if (!TEX_PX) loadHD(`${import.meta.env.BASE_URL}tex/hd.png`, ren.capabilities.getMaxAnisotropy()).then(t => { if (t && !TEX_PX) DETAIL.uHD.value = DETAIL.uLit.value })
  addEventListener('keydown', key(true)); addEventListener('keyup', key(false)); addEventListener('blur', () => G.keys.clear())
  // камера фиксирована: жесты и колесо ничего не вращают
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  raf = requestAnimationFrame(loop)
}
function resize() {
  const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; if (!w || !h) return
  // экран в полную чёткость, а мир рисуется в своём пиксельном размере и аккуратно увеличивается: мельче пиксель, больше деталей, без ряби
  const dpr = Math.min(devicePixelRatio || 1, 2), want = clamp(880 / Math.max(h, w * .55), .5, 1.5) * quality; ren.setPixelRatio(dpr); post.k = Math.min(1, want / dpr); ren.setSize(w, h, false); cam.aspect = dCam.aspect = w / h; cam.updateProjectionMatrix(); dCam.updateProjectionMatrix()
}
const CODES = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd' }, CHARS = { ц: 'w', ф: 'a', ы: 's', і: 's', в: 'd', w: 'w', a: 'a', s: 's', d: 'd' }
const key = down => e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return
  const k = CODES[e.code] || CHARS[e.key?.toLowerCase()]; if (!k) return
  down ? G.keys.add(k) : G.keys.delete(k); e.preventDefault()
}

// ─── Локации ───
// светящиеся вещи ярче белого: обработка кадра превращает излишек в мягкий ореол
function hot(m, k = 1.6) { if (!m?.isMeshBasicMaterial || m.transparent || m.userData.hot) return; const c = m.color; if (Math.max(c.r, c.g, c.b) < .25) return; m.userData.hot = 1; c.multiplyScalar(k) }
let given = null
const construct = name => name === 'town' ? buildTown() : name === 'sea_deck' ? buildDeck(G.hero) : name === 'port' ? buildPort(G.hero) : IS.onIsle(name) ? buildIsle(name, G.hero) : name.startsWith('in_g_') || name.startsWith('in_l_') || name.startsWith('in_p_') ? buildGardenHouse(name, G.hero) : name.startsWith('in_') ? buildInterior(name, G.hero) : name.startsWith('vil_') ? buildVillage(name, G.vil.data, G.vil.own) : name === 'forest' ? buildForest(G.hero) : name === 'field' ? buildField(G.hero) : name === 'garden' ? buildGarden(G.hero, GP.worldEnd()) : G.run && DELVES[G.run.id] ? buildDelve(G.run, G.hero.lvl) : buildDungeon(G.hero.lvl, G.theme || QB.wantTheme(G.hero), { seed: G.run?.party ? G.run.seed : 0 })
const polish = W => { W.group.traverse(o => hot(o.material)); detailAll(W.group, ren.capabilities.getMaxAnisotropy()) }
export function load(name) {
  if (G.W) { SW.reset(); scene.remove(G.W.group); G.W.dispose() }
  for (const m of G.mobs) scene.remove(m.g); G.mobs = []; clearLabels(); for (const e of G.peers.values()) scene.remove(e.g); G.peers.clear()
  R.where.have = G.hero ? [...(G.hero.inv || []), ...Object.values(G.hero.eq || {})].filter(Boolean).map(i => i.icon) : []
  R.where.land = HB.inPort(name) || name === 'sea_deck' || IS.onIsle(name) ? 4 : GP.inGarden(name) ? 3 : hutLand(name) === 'field' ? 2 : name === 'field' || (name === 'dungeon' && G.run && DELVES[G.run.id]) ? 2 : 1
  if (G.hero && R.where.land > (G.hero.land || 1)) G.hero.land = R.where.land // самая дальняя земля: по ней лавки подбирают силу вещей
  const pre = given?.name === name ? given : null, W = (G.W = pre || construct(name)); given = null; scene.add(W.group); W.emit = (...a) => sparks.emit(...a)
  WB.place(W, name); if (!pre) polish(W); DETAIL.uOrg.value.set(0, 0, 0); DETAIL.uMoss.value = 0; DETAIL.uCO.value = name === 'town' || name === 'forest' || name === 'field' || name === 'garden' || name === 'port' || IS.onIsle(name) && name !== 'isle_abyss' || name.startsWith('vil_') ? 1 : 0; DETAIL.uCZ.value = name === 'field' ? 112 : 1e9; { const hi = DETAIL.uLit.value > .5; DETAIL.uCau.value = hi && !W.inside && name !== 'dungeon' ? 1 : 0; DETAIL.uLeaf.value = hi ? (name === 'forest' ? .9 : name === 'garden' ? .6 : IS.onIsle(name) ? .45 : 0) : 0 } scene.background = new THREE.Color(W.sky); scene.fog = new THREE.Fog(W.sky, W.fog[0] + 13, W.fog[1] + 14); hemi.color.set(W.hemi[0]); hemi.groundColor.set(W.hemi[1]); hemi.intensity = W.hemi[2] * 1.62
  sun.visible = !!W.sun; if (W.sun) { sun.color.set(W.sun[0]); sun.intensity = W.sun[1] * 1.42 }
  if (W.wild) W.spawns.forEach((s, k) => { if (s.off) return; const m = spawn(s.kind, s.lvl, s.x, s.z, s); m.k = k; if (s.kind === 'ssaera' && TL.wants(G.hero, 'g_mother', 'fate')) GP.laid(m) })
  if (W.delve) {
    const L = Math.max(DELVES[G.run.id].min, G.hero.lvl); W.mobSpots.forEach((s, k) => { spawn(s.kind, Math.max(1, L + (s.guard ? 1 : R.rnd(-1, 0))), s.x, s.z).k = k })
    if (W.bossKind) { const m = spawn(W.bossKind, L + 1, ...W.bossPos); m.lord = 1; m.k = 99; m.yaw0 = 1; m.rig.yaw = m.rig.yawT = 0 } set({ dungeon: { key: false, boss: false, door: false, delve: G.run.id, floor: G.run.floor, last: W.last } })
  } else if (name === 'dungeon') {
    const L = Math.max(1, G.hero.lvl), kinds = THEMES[W.theme].mobs
    W.mobSpots.forEach((s, k) => { spawn(G.run?.party ? kinds[(G.run.seed + k * 7) % kinds.length] : R.pick(kinds), Math.max(1, L + (s.guard ? 1 : R.rnd(-1, 0))), s.x, s.z).k = k }) // в группе у всех одни и те же враги
    W.bossKind = THEMES[W.theme].boss; spawn(W.bossKind, L + 1, ...W.bossPos).k = 99; set({ dungeon: { key: false, boss: false, door: false } })
  } else set({ dungeon: null })
  W.foes?.forEach((f, k) => { const m = spawn(f.kind, f.lvl, f.x, f.z); m.k = k })
  ACT.end(); FUN.reset(); FUN.decorate(W, name); ACT.decorate(W, name); ATM.place(name, W); HIRES.setShore(name.startsWith('isle_') || name === 'sea')
  if (!W.inside && name !== 'dungeon' && name !== 'sea'&& !noSweep && S.screen === 'game') { sweep = 2.8; dist = 74; tiltC = 1.22 }
  TR.leave(); AN.stop(); zone = null; set({ zone: null, loc: name, build: null, cine: null, look: null }); look = null; if (name !== 'dungeon') { G.run = null; G.lb = null } cloud.setLoc?.(name === 'dungeon' && G.run?.party ? 'dg_' + X.runKey() : name); ST.paintRoad()
}
function spawn(kind, lvl, x, z, home) { const rig = creature(kind), g = rig.g; g.position.set(x, 0, z); rig.yaw = rig.yawT = Math.random() * 6; scene.add(g); const m = { id: R.uid(), kind, lvl, g, rig, stock: R.rnd(0, 1), hx: x, hz: z, home, t: Math.random() * 3, vx: 0, vz: 0, ph: Math.random() * 9, calm: 0, st: null, boss: !!R.MOBS[kind].boss }; G.mobs.push(m); return m }
export async function travel(to, opt = {}) {
  if (busy) return; if (GP.inGarden(S.loc) && !GP.inGarden(to) && to !== 'sea_deck' && GP.locked(G.hero)) { G.run = null; toast('Сад не отпускает. Сначала дойдите до Матери Кож', 'warn'); return } busy = true; if (to === 'village') { G.pad.x = G.pad.z = 0; to = await ST.prepare(); if (!to) { armed = false; busy = false; return } } const vill = to.startsWith('vil_') || S.loc.startsWith('vil_'), door = to.startsWith('in_') || S.loc.startsWith('in_'); set({ fade: true, panel: null, near: null }); sfx(door ? 'door' : 'warp'); await wait(door ? 300 : 420)
  const from = S.loc, out = G.run?.id; noSweep = !!opt.revive || from === to; load(to); noSweep = false
  let p = G.W.spawn; if (to === 'town' && from === 'forest') p = [0, -13.6]; if (to === 'town' && from.startsWith('vil_')) p = [0, 49.6]; if (to === 'forest' && from === 'dungeon') p = G.W.portalSpawn; if (to === 'forest' && from === 'field') p = G.W.fieldSpawn; if (to === 'field' && from === 'dungeon') p = out === 'castle' ? [-6, -77.6] : [82, -51.4]; if (['town', 'garden', 'forest', 'field', 'port'].includes(to) && G.W.doors?.[from]) p = G.W.doors[from]; if (opt.revive) p = [-2.6, -1.2]; if (opt.room) p = G.W.roomSpawn; if (opt.at) p = opt.at
  place(...p); G.dir = vill ? 1 : to === 'town' || from === 'dungeon' || opt.revive ? 0 : 1; armed = false
  commit(); await wait(120); set({ fade: false }); busy = false; IN.onLoad(to)
  if (to === 'vil_demo') toast('Пробный участок: всё можно строить, время идёт в 60 раз быстрее, но ничего не сохранится', 'warn'); else if (G.W.delve) void X.arrived(); else if (!G.W.wild && to !== 'sea_deck') toast(to === 'dungeon' ? `${G.W.title}. ${THEMES[G.W.theme].hint}` : G.W.title); if (to === 'field' && !G.hero.field) void X.fieldIntro(); if (to === 'dungeon') { toast('Найдите ключ от комнаты босса', 'warn') }
}
// место в лесу: название на экране, свой свет и туман
let zone = null, zoneT = 0; const mA = new THREE.Color(), mB = new THREE.Color()
function ambience(dt, eye) {
  const W = G.W; if (!W.zoneAt) return; if ((zoneT -= dt) < 0) { zoneT = .3; const z = W.zoneAt(eye.x, eye.z); if (z !== zone) { const first = !zone; zone = z; if (S.screen === 'game' && !S.cine) set({ zone: { ...W.zones[z], id: z, t: Date.now() } }); if (first) dt = 9 } }
  const Z = W.zones[zone], k = Math.min(1, dt * 1.3); if (!Z) return
  // ночь одна на всех: солнце гаснет, тени синеют, а всё светящееся становится главным
  const n = W.wild && !(S.loc === 'field' && eye.z > 112) ? SKY.night() : 0; W.dusk = n; mA.set(Z.sky).lerp(mB.set('#070b20'), n * .72); scene.background.lerp(mA, k); scene.fog.color.lerp(mA, k); hemi.color.lerp(mA.set(Z.hemi).lerp(mB.set('#6a88d8'), n * .5), k); hemi.intensity += (W.hemi[2] * 1.62 * (1 - n * .36) * FUN.wxl.h - hemi.intensity) * k; sun.color.lerp(mA.set(Z.sun[0]).lerp(mB.set('#9ab4ff'), n * .75), k); sun.intensity += (Z.sun[1] * 1.6 * (1 - n * .66) * FUN.wxl.s - sun.intensity) * k
}
// шаг между путевыми камнями
async function warp(t) {
  if (!G.hero.way && !t.force) { if (t.wake) { G.hero.way = 1; sfx('warp'); buzz('good'); sparks.emit(t.x, .4, t.z, ['#8fe0ff', '#ffffff'], 40, { v: 2, up: 4, g: 1, size: .12, life: 1.2 }); toast('Путевой камень проснулся. Теперь он связан с камнем у ворот', 'good', 'star'); commit() } else toast('Камень спит. Его пара стоит у портала, на севере', 'warn'); return }
  busy = true; set({ fade: true, panel: null, near: null }); sfx('warp'); await wait(420); place(...t.warp); armed = false; zone = null; zoneT = 0; await wait(160); set({ fade: false }); busy = false
}
// находки: цветы, бутылки, знамёна, светильники
function finds() {
  const W = G.W, h = G.hero, { x, z } = G.pos
  for (const f of W.finds) { if (f.night && !SKY.isNight()) continue; if (Math.hypot(f.x - x, f.z - z) > f.r || !TL.wants(h, f.tale, f.ev) || TL.got(h, f.tale, f.ev, f.id)) continue; const n = h.tales[f.tale].k; note(TL.bump(h, f.ev, f.id), 1); sfx(f.lamp ? 'heal' : f.tale === 'banner' ? 'door' : 'coin'); buzz('light'); heroM.play('cheer', 1.6); sparks.emit(f.x, 1, f.z, [f.c || '#9fffd0', '#ffffff'], 22, { v: 1.6, up: 3, g: 3, size: .1, life: .8 }); if (S.loc === 'garden') GP.found(f, n); if (S.loc === 'port') HB.found(f, n); if (f.tale === 'mail') toast(TL.LETTERS[n]); if (f.tale === 'hundred') toast(TL.TOKENS[n] || ''); if (f.tale === 'wolf') toast(['Задранная овца, мясо не тронуто. Рядом пучок травы, пахнет мёдом. Трава объедена', 'Ещё одна. Та же трава, с корнями. Тут такая не растёт: её принесли', 'Третья. В траве обрывок мешковины с клеймом: волчий клык'][n] || ''); if (f.tale === 'graves') toast(GRAVES[n] || `${h.name}. Дата завтрашняя`); if (f.dog) toast('Шарик облизал вам руку и пошёл следом', 'good'); commit() }
}
// если герой оказался внутри препятствия, сдвигаем на ближайшее свободное место
function unstick() { for (let r = .1; r < 4; r += .1) for (let a = 0; a < 16; a++) { const x = G.pos.x + Math.cos(a * .393) * r, z = G.pos.z + Math.sin(a * .393) * r; if (!G.W.blocked(x, z)) { G.pos.x = x; G.pos.z = z; return } } }
function place(x, z) { G.pos.set(x, 0, z); target.copy(G.pos); heroM?.g.position.copy(G.pos) }
export function showPreview(race, cls, look, weapon, wear) { // стартовый экран: герой стоит на площади
  const was = preview, yaw = heroM?.yaw ?? .45; preview = { race, cls, weapon, turn: was?.turn ?? .45, close: was?.close }; if (heroM) scene.remove(heroM.g); heroM = heroRig(race, cls, appear(race, look), { w: [weapon || R.startWeapons(race, cls)[0], 1], a: wear ? [wear[0], 0] : null, m: null, ...(wear && { t: [wear[1], 0, 0, 0] }) }); scene.add(heroM.g); if (G.W?.name !== 'town') load('town'); place(...STAND); heroM.yaw = yaw; heroM.yawT = preview.turn
  if (!was || was.cls !== cls || was.weapon !== weapon) heroM.play((kindOf(weapon) === 'bow' ? STYLE.ranger : STYLE[cls])[1] || 'cheer')
}
export const starCount = h => starsLeft(h)
export function showSaved(h) { if (preview?.id === h.id) return; showPreview(h.race, h.cls, h.look, h.eq.weapon?.icon); scene.remove(heroM.g); heroM = heroRig(h.race, h.cls, appear(h.race, h.look), gearOf(h)); scene.add(heroM.g); heroM.g.position.copy(G.pos); heroM.yaw = heroM.yawT = preview.turn; heroM.play('cheer'); preview.id = h.id }
let pzoom = 0, pfar = 0
// редактор внешности: 1 — камера у лица, 2 — отъезжает, чтобы было видно всю одежду, 0 — как обычно
export const closePreview = m => { if (preview) preview.close = +m }
export const turnPreview = d => { if (preview) heroM.yawT = preview.turn += d }
const STAND = [-1.2, 6.6]
const SPOT_OK = l => IS.onIsle(l) && l !== 'isle_abyss' || l === 'town' || l === 'port' || l === 'garden' || l === 'forest' || l === 'field' || (typeof l === 'string' && l.startsWith('in_'))
let spotT = 0
export function start(hero) {
  preview = null; G.hero = hero; if (heroM) scene.remove(heroM.g); QB.tickBoard(hero); heroM = null; dress()
  R.modernHero(hero); if (hero.eq.weapon && !canUse(hero, hero.eq.weapon.icon)) { const i = hero.inv.findIndex(x => x.slot === 'weapon' && canUse(hero, x.icon)), nw = i >= 0 ? hero.inv.splice(i, 1)[0] : R.makeItem(hero.lvl, 1, R.CLASSES[hero.cls].weapon); hero.inv.push(hero.eq.weapon); hero.eq.weapon = nw }
  const d = R.derive(hero); hero.hp = clamp(hero.hp || 1, 1, d.hp); hero.mp = clamp(hero.mp || 0, 0, d.mp)
  // герой возвращается туда, где вышел из игры: город, его дома, лес или поле (из подземелья — к последнему месту снаружи)
  if (GP.locked(hero) && !GP.inGarden(hero.spot?.loc)) hero.spot = null
  const sp = hero.spot, ok = sp && SPOT_OK(sp.loc) && Number.isFinite(sp.x) && Number.isFinite(sp.z) && (sp.loc !== 'field' && hutLand(sp.loc) !== 'field' || hero.field) && (!GP.inGarden(sp.loc) || hero.garden) && (!HB.inPort(sp.loc) && !IS.onIsle(sp.loc) || SEA.allowed(hero))
  let at = null; if (IN.wants(hero) && hero.intro === 0) { load('in_home'); at = [-1.2, -1.5] } else if (ok) { try { load(sp.loc); if (!G.W.blocked?.(sp.x, sp.z, .38)) at = [sp.x, sp.z] } catch { at = null } } if (!at) { if (GP.locked(hero)) { load('garden'); at = G.W.roomSpawn } else { load('town'); at = [0, 4.6] } }
  place(...at); G.dir = 0; armed = false; set({ screen: 'game', hero: { ...hero }, battle: null, dead: null, panel: null }); if (/[?&]sea\b/.test(location.search)) setTimeout(() => S.screen === 'game' && !S.cine && set({ panel: { id: 'seapier' } }), 600); if (IN.wants(hero)) { if (hero.intro === 0) setTimeout(() => void IN.wake(), 400); else IN.onLoad(S.loc) } beat = 0; if (hero.vil) ST.publish()
}
// сообщить о выполненном задании
const note = (list, all) => list.forEach(q => q.msg ? (all || q.full) && toast(q.msg, q.full ? 'good' : '', q.full ? 'star' : undefined) : q.full && toast(`«${q.q.name}»: готово, вернитесь к доске`, 'good', 'star'))
export const event = (ev, n, key) => { note(QB.bump(G.hero, ev, n, key)) }
// пересобрать фигуру героя, когда меняется снаряжение
const petKeys = new Set()
let worn = '', outfit = null
export const wornKey = h => h.race + h.cls + JSON.stringify(gearOf(h)) + JSON.stringify(h.look || 0)
function dress() { const h = G.hero, k = wornKey(h); if (heroM && k === worn) return; outfit = gearOf(h); const yaw = heroM?.yaw || 0; if (heroM) scene.remove(heroM.g); worn = k; heroM = heroRig(h.race, h.cls, appear(h.race, h.look), gearOf(h)).silhouette(); heroM.yaw = heroM.yawT = yaw; heroM.g.position.copy(G.pos); scene.add(heroM.g) }
// живая фигура героя в окнах «Герой» и «Рюкзак»: рисуется тем же рендером в угол кадра
let stage = null
export function setStage(canvas) { stage = canvas && { c: canvas, g: canvas.getContext('2d'), turn: .35, spin: .5, key: '' }; return stage }
function drawStage() {
  const h = G.hero; if (!stage || !h) return; const k = wornKey(h), s = stage
  if (s.key !== k) { s.key = k; s.sc = new THREE.Scene(); s.sc.background = new THREE.Color('#2b2133'); s.rig = heroRig(h.race, h.cls, appear(h.race, h.look), gearOf(h)); const L = new THREE.DirectionalLight('#ffe2b8', 2.6), B = new THREE.DirectionalLight('#7f9ad8', 1.5); L.position.set(-3, 4, 5); B.position.set(4, 3, -4); const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, .22, 12), new THREE.MeshLambertMaterial({ color: '#5a4b60', flatShading: true })); base.position.y = -.12; s.sc.add(s.rig.g, L, B, new THREE.HemisphereLight('#cfc4ea', '#4a3540', 1.3), base); s.cam = new THREE.PerspectiveCamera(24, 1, .1, 60) }
  const buf = ren.domElement, k2 = Math.min(1, buf.width / s.c.width, buf.height / s.c.height), w = Math.floor(s.c.width * k2), H = Math.floor(s.c.height * k2), pr = ren.getPixelRatio()
  if (!s.drag) s.turn += s.spin * .016; s.rig.yaw = s.rig.yawT = s.turn; s.rig.update(.016, 0); s.cam.aspect = w / H; const D = Math.max(7.4, 5.2 / s.cam.aspect); s.cam.position.set(0, 2, D); s.cam.lookAt(0, 1.18 * s.rig.size, 0); s.cam.updateProjectionMatrix()
  ren.setScissorTest(true); ren.setScissor(0, 0, w / pr, H / pr); ren.setViewport(0, 0, w / pr, H / pr); ren.clear(); ren.render(s.sc, s.cam); s.g.imageSmoothingEnabled = false; s.g.drawImage(buf, 0, buf.height - H, w, H, 0, 0, s.c.width, s.c.height); ren.setScissorTest(false); ren.setViewport(0, 0, root.clientWidth, root.clientHeight)
}
export const punch = () => stage?.rig?.play('cheer')
// Применить версию с другого устройства
export function adopt(hero) { if (!S.battle) { G.hero = hero; QB.tickBoard(hero); dress(); set({ hero: { ...hero } }) } }
let saveT
export function commit(now) { const h = G.hero; if (!h) return; if (S.screen === 'game' && !S.battle) { if (!S.fish) dress(); chronicle(h) } h.rev++; h.savedAt = Date.now(); set({ hero: { ...h } }); cloud.saveLocal(h); clearTimeout(saveT); saveT = setTimeout(() => cloud.push(G.hero), now ? 0 : 1600) }
// мелочи для летописи: шаги, ночные посиделки, задумчивость
let walked = 0, still = 0
function life(go) { const h = G.hero; if (!h) return; if (walked > 25) { J.stat(h, 'walk', Math.round(walked)); walked = 0 } still = go ? 0 : still + .5; if (still === 180) J.stat(h, 'idle'); const t = new Date().getHours(); if ((t === 3 || t === 4) && !J.ev(h, 'night')) J.stat(h, 'night') }
function chronicle(h) { J.scan(h); const l0 = J.check(h); if (!l0.length) return; const ch = l0.filter(x => x[0].chest), l = l0.filter(x => !x[0].chest); for (const [a] of ch) { const c = a.chest; toast(`${a.name}! +${c.gold} золота, ${c.hp + c.mp} зелий, +${c.xp} опыта`, 'good', 'star'); buzz('good') } if (!l.length) { sfx('level'); return } if (l.length > 3) toast(`Летопись: подвигов засчитано ${l.length}, +${l.reduce((a, x) => a + x[1], 0)} золота`, 'good', 'star'); else l.forEach(([a, g]) => toast(`Подвиг «${a.name}», +${g} золота${a.title ? `. Прозвище: ${a.title}` : ''}`, 'good', 'star')); sfx('level') }
export const flush = () => { clearTimeout(saveT); if (G.hero && S.screen === 'game') { cloud.saveLocal(G.hero); cloud.push(G.hero) } }

// ─── Кадр ───
function loop() {
  raf = requestAnimationFrame(loop); if (!G.W || document.hidden) return
  // звёздное небо закрывает весь экран: мир под ним не рисуем; на экранах 120 Гц держим 60 кадров
  if (S.panel?.id === 'stars') { clock.getDelta(); return } const now = performance.now(); if (now - lastF < 14.5) return; lastF = now
  const raw = clock.getDelta(), dt = Math.min(.05, raw); T += dt; if (G.sea) { G.sea.tick(dt); G.sea?.draw(ren, post, T) } else { tick(dt); draw() } adapt(raw)
}
// если устройство не успевает, снижаем чёткость, потом отключаем тени
let secT = 0, beat = 0, boardT = 5, slow = 0, frames = 0, quality = 1
// графика: auto сама снижает чёткость, high держит полную, low без обработки и теней
// видеокарта выключена в браузере: рисует процессор, поэтому сразу облегчаем картинку
export let soft = false; let fast = false
export let gfx = (() => { try { return localStorage.getItem('valor:gfx') || 'auto' } catch { return 'auto' } })()
export function setGfx(v, quiet) { gfx = v; fast = false; if (!quiet) try { localStorage.setItem('valor:gfx', v) } catch { } quality = v === 'low' ? .75 : 1; DETAIL.uLit.value = DETAIL.uRel.value = v === 'low' || /nofx/.test(location.search) ? 0 : 1; DETAIL.uHD.value = DETAIL.uHT.value && !TEX_PX ? DETAIL.uLit.value : 0; slow = frames = 0; shadows(v !== 'low'); post?.level(v !== 'low'); if (root && cam) resize() }
function shadows(on) { if (!ren || ren.shadowMap.enabled === on) return; ren.shadowMap.enabled = on; scene?.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true }) }
function adapt(dt) {
  if (gfx !== 'auto' || fast || S.fade) return
  if (dt > .3) return; slow += dt; if (++frames < 90 && slow < 2.2) return; const avg = slow / frames; slow = frames = 0
  if (avg > .026 && quality > .5) { quality -= .25; post.level(false); DETAIL.uLit.value = DETAIL.uRel.value = quality > .6 ? 1 : 0; DETAIL.uHD.value = DETAIL.uHT.value && !TEX_PX ? DETAIL.uLit.value : 0; if (quality <= .5) shadows(false); resize() }
}
// оружие живёт в руке: частицы поднимаются, капают или мерцают вокруг клинка
const AURA_MODE = { rise: { v: .25, up: 1.3, g: -1.2, size: .055, life: .9 }, drip: { v: .1, up: 0, g: 5, size: .05, life: .7 }, twinkle: { v: .12, up: .2, g: .3, size: .045, life: .6 }, snow: { v: .2, up: .1, g: .8, size: .045, life: 1 }, orbit: { v: .6, up: .5, g: -.4, size: .05, life: .8 }, wisp: { v: .35, up: 1, g: -.8, size: .06, life: 1.1 }, rings: { v: .5, up: .6, g: -.2, size: .05, life: .9 }, zap: { v: 2.4, up: .8, g: 0, size: .035, life: .14 }, petal: { v: .3, up: .3, g: 1.4, size: .05, life: 1.3 } }
const auraBox = new THREE.Box3()
function aura(rig, icon, dt) {
  const A = SIG[icon]?.aura, w = rig?.weapon; if (!A || !w || !w.visible || (w.__t = (w.__t || 0) - dt) > 0) return; w.__t = 1 / Math.max(A.rate, 7)
  auraBox.setFromObject(w); if (auraBox.isEmpty()) return; const { min: a, max: b } = auraBox, r = Math.random, o = AURA_MODE[A.mode] || AURA_MODE.rise
  sparks.emit(a.x + (b.x - a.x) * r(), a.y + (b.y - a.y) * (.3 + .7 * r()), a.z + (b.z - a.z) * r(), A.c, A.mode === 'zap' ? 2 : 1, { ...o, spread: .05 })
}
// волшебная одежда: редкие искры вокруг той части тела, где она надета
const CLAD = { head: [1.5, .4, .3], armor: [.5, .8, .42], cloak: [.4, .9, .45], hands: [.6, .4, .5], legs: [.05, .35, .35], amulet: [1, .25, .3] }
function clad(rig, e, dt) {
  if (!rig || !e || !rig.g.visible || (rig.__c = (rig.__c || 0) - dt) > 0) return; const l = [e.a?.[0], e.c, ...(e.t || [])].filter(i => WEAR[i]?.aura); rig.__c = l.length ? .3 / Math.sqrt(l.length) : 1; if (!l.length) return
  const w = WEAR[l[(Math.random() * l.length) | 0]], [y, h, r] = CLAD[w.slot], a = Math.random() * 6.28, p = rig.g.position; sparks.emit(p.x + Math.sin(a) * r, y + Math.random() * h, p.z + Math.cos(a) * r, w.aura, 1, { v: .15, up: .7, g: -.5, size: .055, life: 1.1, spread: .05 })
}
export function tick(dt) {
  // путь героя: сколько золота пришло и ушло за всё время и сколько времени в игре
  { const h = G.hero; if (h && S.screen === 'game') { if (G._gh !== h) { G._gh = h; G._g = h.gold } else if (h.gold !== G._g) { const d = h.gold - G._g; if (Math.abs(d) < 5e6) { J.stat(h, d > 0 ? 'goldIn' : 'goldOut', Math.abs(d)); if (d > 0) J.top(h, 'goldMax', d) } J.top(h, 'goldTop', h.gold); G._g = h.gold } J.stat(h, 'time', Math.min(dt, .25)); (h.log ||= {}).born ||= Date.now() } }
  let fdt = G.fast ? dt * 6 : dt; if (stop3 > 0) { stop3 -= dt; fdt *= .07 } zoom = Math.max(0, zoom - dt * .9)
  const W = G.W, eye = look || G.pos, free = S.screen === 'game' && !S.cine && !S.battle && !busy && !S.dead && !S.loot && !S.roll && !S.swim && !(S.trade && (S.trade.st === 'on' || S.trade.st === 'lock')) && !S.fish && !ACT.active()
  let mx = 0, mz = 0
  if (free) { const k = G.keys; mx = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0) + G.pad.x; mz = (k.has('s') ? 1 : 0) - (k.has('w') ? 1 : 0) + G.pad.z; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l } [mx, mz] = FUN.steer(G.hero, mx, mz, dt, T) }
  if (G.hero && S.screen === 'game') { FUN.sober(G.hero, dt); FUN.events(dt, T, free && !S.swim && !S.fade && !busy); post.m.uniforms.dr.value += (FUN.blur(G.hero) - post.m.uniforms.dr.value) * Math.min(1, dt * 1.5); FUN.weather(dt, T); GUIDE.tick(dt, T) } else GUIDE.tick(0, T)
  if (G.W) { const out = !G.W.inside && S.loc !== 'dungeon' && S.loc !== 'sea', n = G.W.dusk || 0, wet = FUN.wet(), u = post.m.uniforms; ATM.tick(dt, T, G.pos.x, G.pos.z, n, FUN.wxP, ren.getPixelRatio() * post.k, scene.fog?.color); DETAIL.uHP.value.set(G.pos.x, G.pos.y, G.pos.z); DETAIL.uWet.value = out ? wet : 0; DETAIL.uSnow.value = out ? FUN.snowy() : 0; DETAIL.uWind.value = out ? FUN.wxP.wind : 1; u.dof.value += ((quality > .45 && !S.build && S.act?.kind !== 'beam' ? .9 : 0) - u.dof.value) * Math.min(1, dt * 2); u.focus.value = dist
    const gb = GRADE[S.loc] || (IS.onIsle(S.loc) ? S.loc === 'isle_abyss' ? GRADE.abyss : GRADE.isle : G.W.inside ? GRADE.inside : S.loc === 'dungeon' ? GRADE.dungeon : GRADE.town), wk = FUN.wxP, gw = out ? (wk.snow > .4 ? GRADE.w_snow : wk.ash > .4 ? GRADE.w_ash : wk.rain > 1.1 ? GRADE.w_storm : wk.rain > .4 ? GRADE.w_rain : wk.mist > .5 ? GRADE.w_fog : wk.spores > .4 ? GRADE.w_bloom : null) : null, gt = Math.min(1, dt * .6)
    u.gLo.value.lerp(gA.set(gb[0]).lerp(gB.set(gw ? gw[0] : gb[0]), gw ? .7 : 0), gt); u.gHi.value.lerp(gA.set(gb[1]).lerp(gB.set(gw ? gw[1] : gb[1]), gw ? .7 : 0), gt); u.gSat.value += ((gw ? gw[2] : gb[2]) - u.gSat.value) * gt; u.gk.value += (.14 - u.gk.value) * gt; DETAIL.uShT.value.copy(u.gLo.value); DETAIL.uHiT.value.copy(u.gHi.value) }
  const swim = S.screen === 'game' && SW.tick(dt, free && !S.fade, mx, mz); if (swim) mx = mz = 0
  if (S.screen === 'game' && ACT.tick(dt)) mx = mz = 0
  if (free && !swim && W.blocked(G.pos.x, G.pos.z, .3)) unstick()
  if ((spotT -= dt) < 0 && G.hero && S.screen === 'game') { spotT = 1; const h = G.hero, o = h.spot; if (SPOT_OK(S.loc) && !S.battle && !S.dead && !S.fade && !busy && !S.cine && !swim && G.W && !(G.W.water?.(G.pos.x, G.pos.z) < .1 && S.loc === 'garden') && !G.W.blocked?.(G.pos.x, G.pos.z, .38)) { const moved = !o || o.loc !== S.loc || Math.hypot(o.x - G.pos.x, o.z - G.pos.z) > 1.5; h.spot = { loc: S.loc, x: +G.pos.x.toFixed(2), z: +G.pos.z.toFixed(2) }; if (moved && (h.spotN = (h.spotN || 0) + 1) % 4 === 0) cloud.saveLocal(h) } }
  DETAIL.uT.value = (DETAIL.uT.value + dt) % 10000
  IN.tick(dt)
  if (S.build) ST.update(dt); if ((secT -= dt) < 0) { secT = .5; if (S.screen === 'game') { AR.watch(); TR.watch(); PT.watch(); CO.watch(); if ((beat = (beat + 1) % 180) % 2 && !S.battle) ST.clock(); if (beat === 8 && cloud.api.mode !== 'local' && !S.battle) ST.invites(true); const q = AR.rival(); if (S.rival?.i !== q?.i) set({ rival: q }); const wt = free && !S.panel && !S.build ? AN.spot()?.w || null : null; if (S.water !== wt) set({ water: wt }); const lk = free && !S.panel ? X.lookNear() : null; if (S.look !== lk) set({ look: lk }); if (S.loc === 'dungeon') X.watch(); GP.watch(); void HB.watch(); void IS.watch(); FL.watch(); life(free && (G.keys.size || G.pad.x || G.pad.z)) } }
  if (mx || mz) {
    const sp = (PK.has(G.hero, 'swift') ? 6.1 : 5.4) * dt, nx = G.pos.x + mx * sp, nz = G.pos.z + mz * sp
    // герой обходит деревья, камни и углы сам: если прямо нельзя, пробует чуть левее или правее, а не встаёт как вкопанный
    const R0 = .3, go = (x, z) => { if (W.blocked(x, z, R0)) return false; G.pos.x = x; G.pos.z = z; return true }
    if (!go(nx, nz)) { let ok = false; const s0 = side || 1; for (const a of [.45, .9, 1.3]) { for (const sg of [s0, -s0]) { const c = Math.cos(a * sg), sn = Math.sin(a * sg), k = sp * (1 - a * .28), dx = (mx * c - mz * sn) * k, dz = (mx * sn + mz * c) * k; if (go(G.pos.x + dx, G.pos.z + dz)) { side = sg; ok = true; break } } if (ok) break }
      if (!ok) { if (!W.blocked(nx, G.pos.z, R0)) G.pos.x = nx; else if (!W.blocked(G.pos.x, nz, R0)) G.pos.z = nz } } else side = 0
    G.dir = Math.abs(mx) > Math.abs(mz) * 1.05 ? (mx > 0 ? 2 : 3) : mz > 0 ? 0 : 1; G.yaw = Math.atan2(mx, mz)
    if ((stepT -= dt) < 0) { stepT = .24; const Q = S.loc === 'dungeon' ? G.W.Q.floor[3] : W.wild ? '#6a5a4a' : '#8a7f8a'; sparks.emit(G.pos.x, .08, G.pos.z, [Q], 2, { v: .5, up: .7, g: 2, size: .09, life: .45 }) }
  } else if (!swim) { stepT = 0; G.yaw = YAW[G.dir] }
  if (heroM) { if (!S.battle) { if (!S.cine?.ride) heroM.g.position.copy(G.pos); heroM.face(preview ? preview.turn : G.yaw); walked += preview ? 0 : Math.hypot(mx, mz) * 5.4 * dt } heroM.update(fdt, S.battle ? (G.runH || 0) : mx || mz ? 5 : 0) }
  if (G.hero && S.screen === 'game' && heroM) PET.follow(scene, 'me', S.duelView ? null : PET.mine(G.hero), S.battle ? { x: G.bh[0], z: G.bh[1] } : G.pos, fdt, W, { yaw: heroM.yaw, hide: !!S.swim || !!S.cine || !!S.battle?.duel, tight: !!S.battle, gap: S.battle ? 1.35 : 1.25, ...(S.battle && { look: Math.atan2(G.bm[0] - G.bh[0], G.bm[1] - G.bh[1]) }) })
  if (G.hero && S.screen === 'game' && heroM) { const k = BS.cur(G.hero); PET.follow(scene, 'beast', S.duelView || !k ? null : [k, 0], S.battle ? { x: G.bh[0], z: G.bh[1] } : G.pos, fdt, W, { yaw: heroM.yaw, hide: !!S.swim || !!S.cine || !!S.battle?.duel, ang: -.75, gap: 1.4, size: BS.BEASTS[k]?.size }) }
  if (G.hero && S.screen === 'game' && heroM) IS.mate(scene, fdt, W, S.battle)
  for (const [id, e] of G.peers) PET.follow(scene, id, PET.clean(e.p?.pe), e.g.position, dt, W, { yaw: e.rig.yaw || 0, hide: !e.g.visible || !!S.battle }); for (const [id, e] of G.peers) { const k = BS.clean(e.p?.pb); PET.follow(scene, 'b' + id, k ? [k, 0] : null, e.g.position, dt, W, { yaw: e.rig.yaw || 0, hide: !e.g.visible || !!S.battle, ang: -.75, gap: 1.4, size: BS.BEASTS[k]?.size }) }
  for (const k of petKeys) if (k !== 'me' && !G.peers.has(k)) { PET.drop(k); PET.drop('b' + k); petKeys.delete(k) } for (const id of G.peers.keys()) petKeys.add(id)
  aura(heroM, G.hero?.eq?.weapon?.icon, dt); clad(heroM, outfit, dt); for (const e of G.peers.values()) { aura(e.rig, e.p?.e?.w?.[0], dt); clad(e.rig, e.p?.e, dt) }
  if (S.fish) AN.update(dt); sparks.update(dt); flyShots(fdt); fx.update(fdt); trails.update(fdt)
  if (S.screen === 'game') { mobs(dt, free && !swim, fdt); if (free && !swim && !S.battle) touch() }
  if (W.folk) { W.folk.partner = S.panel?.id === 'talk' ? S.panel.f : null; W.folk.update(dt, G.pos, S.screen === 'game' ? G.hero : null); const n = free && !swim && !S.panel ? W.folk.near(G.pos) : null; if (S.near !== n) set({ near: n }) }
  if ((boardT -= dt) < 0) { boardT = 5; if (S.screen === 'game' && G.hero && !S.battle && QB.tickBoard(G.hero)) commit() }
  ambience(dt, eye); W.update(T, dt, eye); if (S.loc === 'dungeon') W.reveal(G.pos.x, G.pos.z)
  peers(dt, fdt)
  // камера: только плавное следование, без поворота
  const portrait = cam.aspect < .8, b = S.battle, want = b ? (R.MOBS[b.ref.kind]?.size > 4.8 ? (portrait ? 41 : 30) : b.mob.boss ? (portrait ? 35 : 25) : portrait ? 24 : 19) + (CO.crowd() > 1 ? (portrait ? 4 : 2.5) : 0) : preview ? (portrait ? 20 : 16) : S.fish ? (portrait ? 24 : 19) : W.inside ? (portrait ? 30 : 25) : portrait ? 33 : 30
  sweep = Math.max(0, sweep - dt); dist += (want * (1 - .17 * Math.min(1, zoom * 2)) - dist) * Math.min(1, dt * (zoom > 0 ? 7 : sweep > 0 ? .95 : 3.2))
  { const v = W.vista, to = v && !b && !look && !preview && !S.fish && !S.act && S.screen === 'game' ? v.at(G.pos.x, G.pos.z) : 0; vk += (to - vk) * Math.min(1, dt * 1.7); if (vk < .002) vk = 0; v?.tick(dt, vk, scene.fog) }
  if (look) { look.k = Math.min(1, look.k + dt / Math.max(.01, look.t / 1000)); const e = look.k * look.k * (3 - 2 * look.k); look.x = look.x0 + (look.x1 - look.x0) * e; look.z = look.z0 + (look.z1 - look.z0) * e; dist = look.d0 + (look.d1 * (portrait ? 1.2 : 1) - look.d0) * e; target.x = look.x; target.z = look.z }
  const tx = look ? look.x : b ? b.cx : G.pos.x + (preview && !portrait ? -2.6 : 0), tz = look ? look.z : b ? b.cz + (portrait ? 2.3 : b.mob.boss ? .9 : 1.5) : G.pos.z + (S.fish ? (portrait ? 3.4 : 1.7) : 0) + (preview ? (portrait ? 2.8 : .2) : -.3)
  target.x += (tx - target.x) * Math.min(1, dt * 6); target.z += (tz - target.z) * Math.min(1, dt * 6); shake = Math.max(0, shake - dt * 2.4)
  const pw = look?.p ? look.p * Math.PI / 180 : PITCH; tiltC += (pw - tiltC) * Math.min(1, dt * (look ? 2.4 : sweep > 0 ? 1.05 : 6)); if (!look && Math.abs(tiltC - PITCH) < .002) tiltC = PITCH; if (scene.fog && G.W?.fog) { const W = G.W; const fk = look ? 18 + Math.max(0, dist - 30) : sweep > 0 ? Math.max(0, dist - 30) * 1.2 : 0; scene.fog.near += ((W.fog[0] + 13 + fk) * FUN.wxl.fn - scene.fog.near) * Math.min(1, dt * 3); scene.fog.far += ((W.fog[1] + 14 + fk * 1.6) * FUN.wxl.ff - scene.fog.far) * Math.min(1, dt * 3); if (vk && W.vista) { scene.fog.near += (W.vista.fog[0] - scene.fog.near) * vk; scene.fog.far += (W.vista.fog[1] - scene.fog.far) * vk } } liftC += ((look?.h || 0) - liftC) * Math.min(1, dt * 2.4); const vw = vk * vk * (3 - 2 * vk), VS = W.vista, tilt = VS ? tiltC + (VS.p - PITCH) * vw : tiltC, D = VS ? dist + (VS.d - 30) * vw : dist, F = VS ? 24 + (VS.f + (portrait ? 9 : 0) - 24) * vw : 24, far = vw > .01 ? 460 : 120; if (!preview && !shot) cam.rotation.x = -tilt; if (!preview && (cam.fov !== F || cam.far !== far)) { cam.fov = F; cam.far = far; cam.updateProjectionMatrix() }
  // сцена вплотную: всё, что оказалось между камерой и ней, срезаем
  if (!preview) { const n = look?.near && look.k > .5 ? Math.max(1, dist - look.near) : 1; if (cam.near !== n) { ghost(n === 1); cam.near = n; cam.updateProjectionMatrix() } }
  cam.position.set(target.x + (Math.random() - .5) * shake * .5, .9 + liftC + Math.sin(tilt) * D + (Math.random() - .5) * shake * .4, target.z + Math.cos(tilt) * D)
  // стартовый экран: низкая камера прямо перед героем; сдвигаем кадр, чтобы он стоял слева (на телефоне сверху)
  if (preview) { const w = root.clientWidth, h = root.clientHeight, p = w / h < .8; target.copy(G.pos); cam.rotation.x = -.1; pzoom += ((preview.close === 1 ? 1 : 0) - pzoom) * Math.min(1, dt * 5); pfar += ((preview.close === 2 ? 1 : 0) - pfar) * Math.min(1, dt * 5); const D = (p ? 21 : w / h < 1.4 ? 13 : 9.4) * (1 - pzoom * (p ? .5 : .45)) * (1 + pfar * (p ? .1 : .12)); cam.near = Math.max(.3, D - 2.4); cam.position.set(G.pos.x, (p ? 2.9 : 2.2) - pzoom * (p ? .6 : .2), G.pos.z + D); cam.setViewOffset(w, h, p ? 0 : w * (w > 1000 ? .3 : .26), p ? h * (.11 + pfar * .085) : w / h < 1.4 ? -h * .07 : -h * .02, w, h); shot = true; for (const f of W.folk?.all || []) if (f.pos.z > G.pos.z - .8 || Math.abs(f.pos.x - G.pos.x) < 1.6 && f.pos.z > 3.5) f.g.visible = false } else if (shot) { shot = false; cam.near = 1; cam.clearViewOffset(); cam.rotation.x = -PITCH }
  { // тень привязана к сетке своих пикселей: при ходьбе края теней не дрожат
    const q = W.sunPos || [-9, 22, 8], ts = 40 / sun.shadow.mapSize.x, Z = sv1.set(q[0], q[1], q[2]).normalize(), X = sv2.set(0, 1, 0).cross(Z).normalize(), Y = sv3.copy(Z).cross(X), tx = target.x, tz = target.z - 2, a = tx * X.x + tz * X.z, b = tx * Y.x + tz * Y.z, da = Math.round(a / ts) * ts - a, db = Math.round(b / ts) * ts - b, ox = X.x * da + Y.x * db, oy = X.y * da + Y.y * db, oz = X.z * da + Y.z * db
    sun.target.position.set(tx + ox, oy, tz + oz); sun.position.set(target.x + q[0] + ox, q[1] + oy, target.z + q[2] + oz) }
  // пять ближайших огней
  lampK = Math.min(1, lampK + dt * .7); if (post.m.uniforms.mood.value < 1) post.m.uniforms.mood.value = Math.min(1, post.m.uniforms.mood.value + dt * .5)
  const near = W.lights.map(l => [Math.hypot(l.x - target.x, (l.z - target.z) * .9), l]).sort((a, b2) => a[0] - b2[0])
  lightPool.forEach((p, i) => { const l = near[i]?.[1]; if (S.loc === 'dungeon' && i === 4) { p.position.set(G.pos.x, 2.6, G.pos.z + 1); p.color.set('#ffd2a0'); p.intensity = look?.near ? 6 : 27; p.distance = 13; return } if (!l) { p.intensity = 0; return } p.position.set(l.x, l.y, l.z); p.color.set(l.color); p.distance = l.dist; p.intensity = lampK * l.power * (.92 + Math.sin(T * 9 + i * 2) * .05) * clamp((24 - near[i][0]) / 8, 0, 1) })
  die(dt); if ((miniT -= dt) < 0) { miniT = .12; drawMini() }
  if (S.screen === 'game' && (sendT -= dt) < 0) { sendT = cloud.api?.rate || .16; cloud.sendState?.(myState()) }
}
// всё, что другие игроки должны знать обо мне
const myState = o => { const h = G.hero; return { n: h.name, hid: h.id, r: h.race, c: h.cls, v: h.lvl, g: h.clan?.tag || '', tt: h.title || '', l: S.loc, x: +(CO.pos()?.[0] ?? G.pos.x).toFixed(2), z: +(CO.pos()?.[1] ?? G.pos.z).toFixed(2), d: G.dir, b: S.battle ? 1 : 0, f: S.fish ? 1 : 0, e: gearOf(h), pe: PET.mine(h), pb: BS.cur(h), di: DL.pack(DL.look(h)), a: h.look || 0, i: AR.ME, ...(G.lb && { lb: G.lb }), ...(X.runKey() && { rn: X.runKey(), dk: S.dungeon?.key ? 1 : 0 }), du: G.du || null, tr: G.tr || null, ...PT.state(), ...CO.state(), ...(G.vil?.own && S.loc.startsWith('vil_') && { vr: G.vr || 0 }) , ...FL.extra(), ...o } }
// цвет каждого места: [тени, свет, насыщенность]; погода подмешивает своё
const GRADE = { town: ['#3a2a60', '#ffd9a0', 1.12], forest: ['#1a4a38', '#fff0a8', 1.18], field: ['#5a1a28', '#ffb878', 1.08], garden: ['#104858', '#ffc8ec', 1.25], port: ['#1a3060', '#fff0d0', 1.08], isle: ['#143a68', '#fff2cc', 1.16], abyss: ['#02303a', '#a8fff0', 1.1], inside: ['#4a2814', '#ffd090', 1.06], dungeon: ['#102040', '#ffa860', 1.02],
  w_snow: ['#4a5a88', '#e0e8f4', .95], w_ash: ['#4a0a0a', '#ff8848', 1.05], w_storm: ['#182848', '#c8d8ff', .9], w_rain: ['#2a3a58', '#d8e4f8', .96], w_fog: ['#506070', '#e8ecf0', .93], w_bloom: ['#3a1858', '#ffb0f0', 1.4] }
const gA = new THREE.Color(), gB = new THREE.Color()
let vk = 0, lampK = 1
// ─── Море и берег без перехода ─── остров собирают заранее по частям, а потом море и ходьба просто меняются местами
export const seam = {
  gen: name => name === 'port' ? portSteps(G.hero) : isleSteps(name, G.hero), polish: W => polish(W), T: () => T,
  // собрать шейдеры заранее, чтобы первый кадр не споткнулся
  warm: (o, sc) => { try { ren.setRenderTarget(post.rt); const q = ren.compileAsync(o, cam, sc || scene).catch(() => { }); ren.setRenderTarget(null); return q } catch { return Promise.resolve() } },
  // отдаёт место морю; движку остаётся пустая оболочка, пока герой плавает
  release() { const W = G.W; if (W.stub) return null; W.group.removeFromParent(); G.W = Object.assign(Object.create(W), { stub: 1, group: new THREE.Group(), update() { }, dispose() { } }); return W },
  stub: () => !!G.W?.stub, reload() { noSweep = true; load(S.loc); noSweep = false; armed = false },
  // герой уже стоит на причале: движок подхватывает кадр
  enter(name, W, x, z, yaw) { given = W; noSweep = true; W.group.position.set(0, 0, 0); W.group.rotation.y = 0; const mood = post.m.uniforms.mood.value; load(name); noSweep = false; place(x, z); look = null; tiltC = PITCH; liftC = 0; sweep = 0; shake = 0; vk = W.vista?.at(x, z) || 0; dist = want0(); target.z = z - .3; armed = false; lampK = 0; G.yaw = yaw; G.dir = Math.abs(Math.sin(yaw)) > .7 ? (Math.sin(yaw) > 0 ? 2 : 3) : Math.cos(yaw) > 0 ? 0 : 1; if (heroM) { heroM.yaw = heroM.yawT = yaw } const l = seam.lit(W, x, z); zone = null; zoneT = 0; scene.background.copy(l.hor); scene.fog.color.copy(l.hor); scene.fog.near = l.fd.x; scene.fog.far = l.fd.y; hemi.color.copy(l.hs); hemi.intensity = l.hI; sun.color.copy(l.sunC); sun.intensity = l.sI; post.m.uniforms.mood.value = mood; commit(); IN.onLoad(name) },
  // где встанет камера, если герой в этой точке
  cam(W, x, z) { const v = W.vista?.at(x, z) || 0, e = v * v * (3 - 2 * v), V = W.vista || { p: PITCH, d: 30, f: 24 }, t = PITCH + (V.p - PITCH) * e, d = want0() + (V.d - 30) * e; return { x, y: .9 + Math.sin(t) * d, z: z - .3 + Math.cos(t) * d, lx: x, ly: .9, lz: z - .3, f: 24 + (V.f + (cam.aspect < .8 ? 9 : 0) - 24) * e } },
  // свет, который будет на берегу в этой точке: море заранее подтягивает к нему свой
  lit(W, x, z) { const Z = W.zones[W.zoneAt(x, z)], n = W.wild ? SKY.night() : 0, C = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k), v = W.vista?.at(x, z) || 0, F = W.vista?.fog || W.fog, q = W.sunPos || [-9, 22, 8]; return { hor: C(Z.sky, '#070b20', n * .72), hs: C(Z.hemi, '#6a88d8', n * .5), hg: new THREE.Color(W.hemi[1]), hI: W.hemi[2] * 1.62 * (1 - n * .36) * FUN.wxl.h, sunC: C(Z.sun[0], '#9ab4ff', n * .75), sI: Z.sun[1] * 1.6 * (1 - n * .66) * FUN.wxl.s, sun: new THREE.Vector3(...q).normalize(), pos: q, fd: new THREE.Vector2((W.fog[0] + 13) * FUN.wxl.fn * (1 - v) + F[0] * v, (W.fog[1] + 14) * FUN.wxl.ff * (1 - v) + F[1] * v) } },
}
const want0 = () => cam.aspect < .8 ? 33 : 30
let side = 0, look = null, tiltC = PITCH, liftC = 0, sweep = 0, noSweep = false
function lookAt(o) { if (!o) { look = null; return } const a = look || { x: target.x, z: target.z }; look = { x: a.x, z: a.z, x0: a.x, z0: a.z, x1: o.x, z1: o.z, d0: dist, d1: o.d, t: o.t, p: o.p, h: o.h || 0, near: o.near, k: 0 }; if (!o.t) { liftC = o.h || 0; tiltC = (o.p || 47) * Math.PI / 180 } }
export function draw() {
  drawStage()
  frame++; if (quality > .6 ? frame % 2 : !(frame % 3)) ren.shadowMap.needsUpdate = true; { const f = FUN.flash(), a = hemi.intensity, b = sun.intensity; if (f) { hemi.intensity = a + f * .9; sun.intensity = b + f * .5 } post.render(ren, scene, cam, T); if (f) { hemi.intensity = a; sun.intensity = b } } if (d20.g?.visible) { ren.clearDepth(); ren.render(dScene, dCam) } drawLabels()
}

// ─── Мобы ───
function mobs(dt, free, fdt) {
  for (const m of G.mobs) {
    const g = m.g, far = Math.hypot((look || G.pos).x - g.position.x, (look || G.pos).z - g.position.z) > 24; g.visible = !far && !(m.dead && m.gone); if (m.dead) { if (m.home && (m.dead -= dt) <= 0) { m.dead = 0; m.gone = 0; m.st = null; const q = creature(m.kind); scene.remove(g); m.g = q.g; m.rig = q; q.g.position.set(m.hx, 0, m.hz); scene.add(q.g) } continue }
    if (far) continue; if (S.battle?.ref === m) { g.visible = true; m.rig.update(fdt, G.runM || 0); continue } m.rig.update(dt, m.v || 0); m.v = 0
    if (!free) continue
    m.calm = Math.max(0, m.calm - dt)
    const dx = G.pos.x - g.position.x, dz = G.pos.z - g.position.z, d = Math.hypot(dx, dz), sight = m.boss ? 5.5 : m.kind === 'slime' ? 3 : 5
    m.chase = !m.calm && !(S.loc === 'garden' && G.hero.garden?.end === 'throne') && d < sight && Math.hypot(G.pos.x - m.hx, G.pos.z - m.hz) < 11 && clearLine(g.position, G.pos)
    let sp = 1.1
    if (m.chase) { m.vx = dx / d; m.vz = dz / d; sp = m.boss ? 2.6 : 3.1 } else if ((m.t -= dt) < 0) { m.t = 1 + Math.random() * 2.6; const home = Math.hypot(m.hx - g.position.x, m.hz - g.position.z); if (home > 3) { m.vx = (m.hx - g.position.x) / home; m.vz = (m.hz - g.position.z) / home } else if (Math.random() < .5) m.vx = m.vz = 0; else { const a = Math.random() * 6.28; m.vx = Math.cos(a); m.vz = Math.sin(a) } }
    if (m.vx || m.vz) { m.v = sp; m.rig.face(Math.atan2(m.vx, m.vz)) }
    const nx = g.position.x + m.vx * sp * dt, nz = g.position.z + m.vz * sp * dt
    if (!G.W.blocked(nx, g.position.z, .4)) g.position.x = nx; else m.t = 0; if (!G.W.blocked(g.position.x, nz, .4)) g.position.z = nz; else m.t = 0
    if (d < (R.MOBS[m.kind].size > 4.8 ? 3 : m.boss ? 1.5 : 1) && !m.calm) { battle(m); return }
  }
}
function clearLine(a, b) { const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / .5); for (let i = 1; i < n; i++) if (G.W.blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, .1)) return false; return true }

// ─── Физические триггеры: двери зданий, ворота, порталы, ключ, сундуки ───
let doorHint = 0
function touch() {
  const W = G.W, { x, z } = G.pos, hit = W.triggers.find(t => Math.hypot(t.x - x, t.z - z) < t.r)
  if (!hit) { armed = true; if (S.panel?.door) set({ panel: null }) }
  else if (armed) { armed = false; if (hit.run) return void hit.run(); if (hit.garden) return void GP.gate(hit); if (hit.down) return void X.down(); if (hit.cart) return void X.ride(); if (hit.secret) return X.secret(hit); if (hit.stone) return X.stone(hit); if (hit.leave) return set({ panel: { id: 'leave', door: true } }); if (hit.to) return void travel(hit.to, hit.at ? { at: hit.at } : {}); if (hit.warp) return void warp(hit); set({ panel: { id: hit.panel, d: hit.d, door: true } }); sfx('coin') }
  if (W.wild) { finds(); const c = W.chests.find(c => !c.open && Math.hypot(c.x - x, c.z - z) < 1.25); if (c) lockUp(c, 1); for (const q of W.chests) if (q.wait && Math.hypot(q.x - x, q.z - z) > 2.2) q.wait = 0; return }
  if (S.loc !== 'dungeon') return
  const D = S.dungeon; if (W.delve) X.traps(T)
  if (!D.key && Math.hypot(W.keyPos[0] - x, W.keyPos[1] - z) < 1) { W.takeKey(); note(QB.bump(G.hero, 'key')); set({ dungeon: { ...D, key: true } }); sfx('key'); buzz('good'); toast(W.delve ? 'Ключ у вас. Осталось найти дверь' : 'Ключ от комнаты босса у вас', 'good', 'key'); void X.onKey() }
  if (!W.doorOpen && Math.hypot(W.doorPos[0] - x, W.doorPos[1] - z) < 1.3) { if (S.dungeon.key) { W.openDoor(); set({ dungeon: { ...S.dungeon, door: true } }); sfx('door'); shake = .5; buzz('heavy'); W.delve ? void X.onDoor() : toast('Дверь открыта. Назад пути нет', 'warn') } else if (T > doorHint) { doorHint = T + 5; sfx('miss'); toast('Заперто. Нужен ключ', 'warn', 'key') } }
  for (const q of W.chests) if (q.wait && Math.hypot(q.x - x, q.z - z) > 2.2) q.wait = 0
  const c = W.chests.find(c => !c.open && !c.wait && Math.hypot(c.x - x, c.z - z) < 1.25); if (c) { if (c.mimic) { c.open = true; c.g.visible = false; sfx('hurt'); shake = .7; toast('Сундук зевнул!', 'warn'); const m = spawn('mimic', Math.max(1, h0().lvl), c.x, c.z); return battle(m) } lockUp(c) }
}
const h0 = () => G.hero
// замок сундука: мини-игра со взломом; в автотестах по-старому, бросок d20
function lockUp(c, wild) {
  if (c.wait || ACT.active() || S.panel) return; if (navigator.webdriver && !location.search.includes('lock')) { c.open = true; return void chest(c, wild) }
  c.wait = 1; G.keys.clear(); G.pad.x = G.pad.z = 0; ACT.lock(c, wild ? (S.loc === 'forest' ? 0 : S.loc === 'field' ? 1 : 2) : W_LAND() >= 2 || G.W.delve ? 2 : 1, res => openChest(c, wild, res))
}
const W_LAND = () => (G.W?.delve || S.loc === 'field' || /^field/.test(S.loc) ? 2 : G.run?.land || 1)
// чем закончился взлом: clean — без единой сломанной отмычки, ok — открыт, fail — отмычки кончились, roll — сбить замок, leave — отойти
export function openChest(c, wild, res) {
  if (res === 'clean') J.stat(G.hero, 'lockclean')
  if (res !== 'leave') J.stat(G.hero, 'chests')
  if (res === 'leave') { toast('Сундук подождёт. Отойдите и подойдите снова', ''); return } c.open = true
  if (res === 'roll') return void chest(c, wild); return void chest(c, wild, res)
}
async function chest(c, wild, pick) {
  const h = G.hero, d = R.derive(h), bonus = R.mod(d.s.dex) + d.prof + (PK.has(h, 'lucky') ? 3 : 0), dc = 12, r = pick ? (pick === 'fail' ? 1 : pick === 'clean' ? 20 : 12) : await roll({ who: 'me', title: 'Замок сундука', bonus, dc }), ok = pick ? pick !== 'fail' : R.passes(r, bonus, dc); if (!c.lifted) c.lid(); c.lifted = 0; if (!wild) note(QB.bump(h, 'chest')); sfx(ok ? 'coin' : 'miss')
  const gold = R.rnd(8, 16) + h.lvl * 5; h.gold += gold; const got = { title: pick === 'clean' ? 'Взломано чисто: ни одной сломанной отмычки' : pick === 'ok' ? 'Замок поддался' : pick === 'fail' ? 'Отмычки сломаны, замок пришлось ломать' : ok ? 'Сундук открыт чисто' : 'Замок сломан, часть добычи пропала', gold, items: [] }
  if (ok) give(R.makeItem(h.lvl + R.rnd(0, 1), R.rollRarity(r === 20 ? 40 : 12), R.lootBase(h.cls)), got); if (Math.random() < .6) { h.pots.hp++; got.pot = 'hp' }
  commit(); set({ loot: got })
}
function give(it, got) { R.where.have?.push(it.icon); J.stat(G.hero, 'found'); J.stat(G.hero, 'r' + (it.rar || 0)); if (G.hero.inv.length >= R.BAG) { G.hero.gold += R.sellPrice(it); got.full = true } else { G.hero.inv.push(it); got.items.push(it) } }

// ─── Бросок d20 ───
export async function roll({ who, title, bonus, dc, crit = 20, vs = 'Сложность', look }) {
  const value = G.force?.length ? G.force.shift() : R.d20()
  set({ roll: { who, title, bonus, dc, value: null, vs } }); sfx('dice'); buzz('light')
  const D = dieFor(who === 'me' ? DL.look(G.hero) : look || DL.FOE); d20 = D; D.reset(); D.g.visible = true
  dieAnim = { t: 0, dur: 1.05, ax: new THREE.Vector3(Math.random() - .5, 1, Math.random() - .5).normalize(), to: D.target(value), side: who === 'me' ? -1 : 1, spin: 15 + Math.random() * 5 }
  await wait(1080); const isC = value >= crit, isF = value === 1
  set({ roll: { who, title, bonus, dc, value, vs, crit: isC, fumble: isF, ok: isC || R.passes(value, bonus, dc) } })
  D.land(isC, isF); if (isC) { sfx('crit'); buzz('good'); shake = .35 } else if (isF) { sfx('fumble'); buzz('bad') }
  await wait(isC || isF ? 1250 : 720); D.g.visible = false; dieAnim = null; set({ roll: null })
  return value
}
// свой кубик героя собирается по его виду и хранится, пока вид не поменяли; кубики соперников — по одному на вид
const dice = new Map()
function dieFor(l) { const k = DL.keyOf(l); let D = dice.get(k); if (!D) { if (dice.size > 4) { const [k0, d0] = dice.entries().next().value; d0.dispose(); dice.delete(k0) } D = DL.makeDie(l).attach(dScene); D.g.visible = false; dice.set(k, D) } return D }
function die(dt) {
  for (const D of dice.values()) if (D.g.visible || D === d20) D.update(dt, T)
  const a = dieAnim; if (!a || !d20.move) return
  a.t += dt; const q = Math.min(1, a.t / a.dur), portrait = dCam.aspect < .8; a.s = (portrait ? .52 : .66) * (S.roll?.crit ? 1.18 + Math.sin(T * 14) * .05 : 1)
  d20.move(a, q, dCam.aspect, portrait); if (a.slam) { a.slam = 0; shake = .3 }
}

// ─── Пошаговый бой: игрок бросает, потом бросает враг ───
function battle(m, joined) {
  if (!joined && !m.duel && (S.loc !== 'sea_deck' || G.deck?.key)) { const p = CO.taken(m); if (p && CO.enter(p)) return }
  const W = G.W, mob = (m.st ||= Object.assign(R.makeMob(m.kind, m.lvl), { dungeon: S.loc === 'dungeon' })), gp = m.g.position, off = R.MOBS[m.kind].size > 4.8 ? 3.1 : mob.boss ? 2.15 : 1.75, mid = [(G.pos.x + gp.x) / 2, (G.pos.z + gp.z) / 2]
  let spot = m.spot; if (!spot) for (const c of [mid, [G.pos.x, G.pos.z], [gp.x, gp.z]]) { for (const [dx, dz, dir] of [[off, 0, 2], [0, -off, 1]]) if (!W.blocked(c[0] - dx, c[1] - dz, .35) && !W.blocked(c[0] + dx, c[1] + dz, .35)) { spot = { c, dx, dz, dir }; break } if (spot) break }
  spot ||= { c: mid, dx: (gp.x - G.pos.x) / 2, dz: (gp.z - G.pos.z) / 2, dir: 2 }
  const hp = [spot.c[0] - spot.dx, spot.c[1] - spot.dz], mp = [spot.c[0] + spot.dx, spot.c[1] + spot.dz]; if (joined) G.pos.set(hp[0], 0, hp[1]); const ay = Math.atan2(mp[0] - hp[0], mp[1] - hp[1]); heroM.g.position.set(hp[0], 0, hp[1]); heroM.face(ay); m.rig.face(ay + Math.PI); m.rig.play('roar', 1.1); gp.set(mp[0], 0, mp[1])
  G.back = [G.pos.x, G.pos.z]; G.bs = PK.opening(G.hero, mob); G.hurt = false; G.bh = hp; G.bm = mp; G.keys.clear(); G.pad.x = G.pad.z = 0
  W.clearView?.(spot.c[0], spot.c[1]); set({ panel: null, battle: { ref: m, mob: { ...mob }, cx: spot.c[0], cz: spot.c[1], phase: 'player', log: [`${mob.name}, уровень ${mob.lvl}. Ваш ход`], st: { ...G.bs } } }); sfx('hurt'); buzz('medium'); if (!joined && !mob.dummy && PT.size() && (S.loc !== 'sea_deck' || G.deck?.key)) CO.open(m, spot)
}
const bset = p => set(s => ({ battle: s.battle && { ...s.battle, ...p, log: p.say ? [...s.battle.log.slice(-5), p.say] : s.battle.log }, hero: { ...G.hero } }))
// ─── Постановка боя ───
const tween = (ms, f) => new Promise(r => { tweens.push({ t: 0, d: ms / 1000, f, r }) }), tweens = []
function flyShots(dt) {
  for (let i = tweens.length - 1; i >= 0; i--) { const q = tweens[i]; q.t += dt; const k = Math.min(1, q.t / q.d); q.f(k); if (k >= 1) { tweens.splice(i, 1); q.r() } }
}
const smooth = k => k * k * (3 - 2 * k)
let trails // шлейфы клинков
// свой снаряд: форма от оружия, полёт от оружия или приёма; брошенный нож — само оружие из руки
function launch(a, b, S2, i, rig) {
  const own = S2.shape === 'self' && rig?.weapon, m = own ? weaponMesh(S2.icon) : shotMesh(S2.shape, S2.c), g = new THREE.Group(), y0 = S2.big ? 6.4 : 1.25, p0 = S2.big ? [b[0] - 2.2, b[1] - 1.4] : a, dx = b[0] - p0[0], dz = b[1] - p0[1], l = Math.hypot(dx, dz) || 1, big = S2.big ? 2.3 : 1.12, spin = own || SPIN.has(S2.shape); g.add(m); g.scale.setScalar(big); scene.add(g); if (own) rig.weapon.visible = false
  const yaw = Math.atan2(dx, dz); let px = p0[0], py = y0, pz = p0[1]
  return tween(S2.big ? 520 : TIME[S2.path] || 240, k => {
    const u = S2.big ? k * k : k, [sx, up] = S2.big ? [0, 0] : shotAt(S2.path, u, i), x = p0[0] + dx * u + dz / l * sx, z = p0[1] + dz * u - dx / l * sx, y = Math.max(.15, y0 + (1 - y0) * u + up); g.position.set(x, y, z)
    if (spin) { g.rotation.set(0, yaw, 0); m.rotation[own ? 'x' : 'z'] = k * (own ? 19 : 9) } else { const vx = x - px, vy = y - py, vz = z - pz, h = Math.hypot(vx, vz); if (h > .001) g.rotation.set(-Math.atan2(vy, h), Math.atan2(vx, vz), 0, 'YXZ') } px = x; py = y; pz = z
    sparks.emit(x, y, z, S2.c, S2.big ? 5 : 2, { v: .5, up: .4, g: .6, size: S2.big ? .16 : .085, life: .42, spread: .12 })
  }).then(() => { scene.remove(g); if (own) rig.weapon.visible = true; else m.dispose() })
}
// снаряд из светящихся кубиков: огонь, свет, стрела, осколок льда
function shoot(a, b, cols, big) {
  const m = new THREE.Mesh(big ? new THREE.BoxGeometry(.6, .6, .6) : ['#e8dcc0', '#d8cfb6'].includes(cols[0]) ? new THREE.BoxGeometry(.07, .07, .95) : new THREE.BoxGeometry(.26, .26, .42), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[0]).multiplyScalar(1.4) })), y0 = big ? 6 : 1.25, p0 = big ? [b[0] - 1.5, b[1] - 1] : a; scene.add(m)
  return tween(big ? 420 : 240, k => { m.position.set(p0[0] + (b[0] - p0[0]) * k, y0 + (1 - y0) * k + (big ? 0 : Math.sin(k * Math.PI) * .25), p0[1] + (b[1] - p0[1]) * k); m.rotation.set(big ? k * 9 : 0, Math.atan2(b[0] - a[0], b[1] - a[1]), big ? k * 7 : 0); sparks.emit(m.position.x, m.position.y, m.position.z, cols, big ? 4 : 2, { v: .6, up: .4, g: 1, size: .1, life: .4, spread: .3 }) }).then(() => scene.remove(m))
}
// один обмен ударами: подбегает, бьёт своим приёмом, цель уклоняется ДО удара, получает урон или блокирует
const any = a => a[Math.floor(Math.random() * a.length)]
async function strike({ run: runF, who, rig, from, foe, frig, to, move, dodges, ranged, big, shots = 1, far, speed = 1, outcome, fatal, onHit }) {
  const st = move.plan ? move : null // удар героя: движение собрано из приёма и оружия
  const big2 = rig.size > frig.size ? rig : frig, other = who === 'foe' ? rig : frig, gap0 = 1.4 + Math.max(0, big2.size - 1) * .85 + (other.human ? 0 : .32 * other.size), gap = gap0 + (st?.reach || 0), [anim, ...list] = st ? [st.plan.name, ...st.list] : move, dx = to[0] - from[0], dz = to[1] - from[1], l = Math.hypot(dx, dz), away = st ? st.away : ranged || far, reach = Math.max(0, l - gap), run = runF || (v => (who === 'me' ? (G.runH = v) : (G.runM = v))), crit = outcome === 'crit', miss = outcome === 'miss', ap = st ? st.ap : 'run'
  const at = (k, up = 0, sd = 0) => rig.g.position.set(from[0] + (dx / l) * reach * k + dz / l * sd, up, from[1] + (dz / l) * reach * k - dx / l * sd), puff = (c, n = 6) => sparks.emit(rig.g.position.x, .5, rig.g.position.z, c, n, { v: 1.2, up: 1, g: 1.5, size: .1, life: .45, spread: .3 }), tint = st ? [st.pal[0], '#ffffff'] : ['#ffffff'], turn = y => { rig.face(y); rig.yaw = rig.yawT }
  if (!away && (reach > .2 || ap === 'behind')) {
    if (ap === 'dash') { run(9); await tween(150, k => { at(k * (2 - k)); puff(tint, 2) }) } else if (ap === 'zig') { run(8); await tween(270, k => at(smooth(k), 0, Math.sin(k * Math.PI * 2) * .75)) } else if (ap === 'leap') { run(2); await tween(340, k => at(smooth(k), Math.sin(k * Math.PI) * 1.5)); puff(['#cfc4b0', '#a89db0'], 9) } else if (ap === 'slide') { run(3); await tween(230, k => { at(k * (2 - k)); puff(['#cfc4b0', '#8a8494'], 1) }) } else if (ap === 'walk') { run(3.4); await tween(400, k => at(smooth(k))) }
    else if (ap === 'behind') { puff([tint[0], '#4a4258', '#2c2536'], 18); rig.g.visible = false; await tween(170, () => { }); const q = l + gap0; rig.g.position.set(from[0] + dx / l * q, 0, from[1] + dz / l * q); turn(Math.atan2(-dx, -dz)); rig.g.visible = true; puff([tint[0], '#4a4258', '#2c2536'], 14) } else { run(7); await tween(230, k => at(smooth(k))) } run(0)
  }
  const back = ap === 'behind' ? -1 : 1, a = rig.play(st ? st.plan : anim, speed, .2), y = Math.min(1.3, .7 * frig.size + .4), show = () => { for (const s of list) { const q = typeof s === 'string' ? parseFx(s) : s, up = q.n === 'cut' || q.n === 'claw' || q.n === 'bite' || q.n === 'web' || q.n === 'arc' || q.mark; if (miss && st && !q.mark) continue; fx.play({ ...q, x: to[0] - back * (dx / l) * .12, z: to[1] - back * (dz / l) * .12, dx: back * dx * (away ? 1 : gap / l), dz: back * dz * (away ? 1 : gap / l), ang: Math.atan2(back * dx, back * dz), h: up || (st && frig.size > 1.6) ? Math.max(.8, Math.min(1.5, frig.size)) : 1 }) } }
  if (st) trails.start(rig, st.trail, [st.pal[0], st.pal[1]])
  let dz2 = null; const evade = () => { dz2 = frig.play(any(dodges)); sfx('miss'); sparks.emit(to[0], .1, to[1], ['#c9bfd0', '#a89db0'], 7, { v: 1.8, up: .8, g: 3, size: .1 }); if (dz2.name === 'blink' || dz2.name === 'phase') sparks.emit(to[0], .9, to[1], ['#bfe0ff', '#ffffff', '#c173e0'], 20, { v: 1.6, up: 1.4, g: 0, size: .1, life: .5 }) }
  // уклоняться начинают чуть раньше, чем долетит клинок
  if (miss && !ranged && !st?.shot) a.cue.then(evade); if (crit) zoom = .9
  if (!away) { sfx('swing') } await a.hit
  if (st?.shot) { const S2 = { ...st.shot, icon: st.icon }, fly = i => launch(from, to, S2, i, rig); if (miss) evade(); for (let i = 1; i < S2.n; i++) setTimeout(() => S.battle && fly(i), (st.gaps[i] ?? i * .17) * 1000 / (G.fast ? 50 : 1)); await fly(0) }
  else if (!st && ranged) { if (miss) evade(); for (let i = 1; i < shots; i++) setTimeout(() => S.battle && shoot(from, to, ranged), (i * 170) / (G.fast ? 50 : 1)); await shoot(from, to, ranged, big) }
  if (anim === 'iai') { const s0 = rig.g.position.clone(), q = l + 1.5 - reach; await tween(110, k => { rig.g.position.set(s0.x + (dx / l) * q * k, 0, s0.z + (dz / l) * q * k); sparks.emit(rig.g.position.x, .9, rig.g.position.z, ['#ff9ac0', '#ffffff'], 3, { v: .4, up: .3, g: 0, size: .1, life: .4 }) }) }
  if (!miss || crit) show(); if (crit && !G.fast) stop3 = .1; else if (st && !miss && !G.fast && st.w > 1.1) stop3 = .05
  // добивание: замедление, камера ближе, вспышка в цвет удара, своя для каждого класса
  if (fatal && who === 'me' && !miss) finisher(to, list, dx, dz, l)
  if (outcome === 'hit' || crit) { frig.play(crit && !fatal ? 'knock' : 'hit'); frig.flash(crit ? '#b8862a' : '#ffffff'); sparks.emit(to[0] - (dx / l) * .3, y, to[1] - (dz / l) * .3, st ? [st.pal[0], st.pal[1], '#ffffff'] : ranged || ['#ffffff', '#ffe9b0', '#ff8a6a'], crit ? 34 : 15, { v: crit ? 5 : 3.2, up: 3, size: crit ? .17 : .12 }); if (st && st.w > 1.2) shake = Math.max(shake, .22) }
  else if (outcome === 'block') { frig.play('block'); sparks.emit(to[0] - (dx / l) * .6, y, to[1] - (dz / l) * .6, ['#ffffff', '#9ad0ff'], 16, { v: 3, up: 1.8, size: .09 }) }
  onHit?.(); await a.done; if (crit) await wait(260); if (dz2) await dz2.done
  if (ap === 'behind' && !away) { puff([tint[0], '#4a4258'], 12); rig.g.visible = false; await tween(130, () => { }); rig.g.position.set(from[0], 0, from[1]); turn(Math.atan2(dx, dz)); rig.g.visible = true; puff([tint[0], '#4a4258'], 10); return }
  if (anim === 'iai') { rig.face(Math.atan2(-dx, -dz)); const p0 = rig.g.position.clone(); run(7); await tween(420, k => { const e = smooth(k), o = Math.sin(e * Math.PI) * .9; rig.g.position.set(p0.x + (from[0] - p0.x) * e - (dz / l) * o, 0, p0.z + (from[1] - p0.z) * e + (dx / l) * o) }); run(0); rig.face(Math.atan2(dx, dz)) }
  else if (!away && reach > .2) { run(-3); await tween(240, k => at(1 - smooth(k))); run(0) } rig.g.position.set(from[0], 0, from[1])
}
// приём на себя: щит, лечение, ярость
async function selfAct(rig, a, sty, at, me, speed = 1) {
  const q = rig.play(sty.plan, speed); trails.start(rig, sty.trail, [sty.pal[0], sty.pal[1]]); await q.hit; sfx(a.self.heal ? 'heal' : 'warp')
  for (const f of sty.list) { const p = f.me ? me : at; fx.play({ ...f, x: p[0], z: p[1], dx: 0, dz: 1, ang: 0 }) } rig.flash(sty.list[0]?.c[0] || '#ffffff'); return q
}

const FIN = {
  warrior: c => [`spikes ${c} #ffffff x1.6`, `ring ${c} x2.4`, `rocks #3a3038 ${c} @.1 x1.2`, 'ring #ffffff @.15 x1.8'],
  rogue: c => [`cut ${c} x1.8`, `cut #ffffff @.08 m x1.8`, `cut ${c} @.16 x2`, `sparks ${c} #ffffff @.2 x1.8`],
  ranger: c => [`rain ${c} #ffffff x1.3`, `ring ${c} @.1 x2`, `sparks ${c} #ffffff @.2 x1.6`],
  mage: c => [`pillar ${c} #ffffff x1.5`, `stars ${c} #ffffff @.1 x1.8`, `ring ${c} @.15 x2.4`, 'ring #ffffff @.25 x1.6'],
  priest: c => [`pillar #fff6d0 ${c} x1.4`, `petals ${c} #ffffff @.1 x1.6`, `ring #ffe08a @.15 x2.2`, `stars #ffffff ${c} @.2 x1.4`],
}
function finisher(to, list, dx, dz, l) {
  if (G.fast) return; const c = (list.map(f => (typeof f === 'string' ? parseFx(f) : f).c?.[0]).find(Boolean)) || '#ffe08a', cls = G.hero?.cls in FIN ? G.hero.cls : 'warrior'
  stop3 = .42; zoom = 1.25; shake = .55; sfx('crit'); buzz('heavy')
  for (const f of FIN[cls](c)) { const q = parseFx(f); fx.play({ ...q, x: to[0], z: to[1], dx: dx / l, dz: dz / l, ang: Math.atan2(dx, dz), h: 1.2 }) }
  sparks.emit(to[0], 1, to[1], [c, '#ffffff', '#fff0b0'], 46, { v: 5.5, up: 4, size: .16, life: 1.1 }); pop(to, 'Добивание!', 'crit')
}
export async function act(id) {
  const b = S.battle; if (!b || b.phase !== 'player') return
  if (b.duel) return AR.choose(id); if (b.dm && id === 'run') return AR.enough()
  const h = G.hero, m = b.ref, mob = m.st, a = R.actions(h, mob, G.bs).find(q => q.id === id); if (!a || a.off) return
  bset({ phase: 'roll' }); if (b.co && !(await CO.turn())) return
  const v = await roll({ who: 'me', title: a.name, bonus: a.bonus, dc: a.dc, crit: a.crit }), r = R.playerAct(h, mob, a, v, G.bs); G.hurt ||= false
  // путь героя: броски, попадания, урон, рекорды
  if (!mob.dummy) { J.stat(h, 'rolls'); if (v === 20) J.stat(h, 'nat20'); if (r.dmg > 0) { J.stat(h, 'hits'); J.stat(h, 'dmg', r.dmg); J.top(h, 'maxhit', r.dmg) } else if (a.mult) J.stat(h, 'miss'); if (r.crit) J.stat(h, 'crits'); if (r.heal) J.stat(h, 'healed', r.heal); if (id === 'potion') J.stat(h, 'potions'); if (r.fled) J.stat(h, 'fled'); if (a.cat === 'skill' || a.cat === 'power') J.stat(h, 'spells') }
  if (!mob.dummy) { const ev = []; if (v === 20) { ev.push('crit'); if (G.lastD === 20) J.stat(h, 'twins') } if (v === 1) { J.stat(h, 'fumble'); if (G.lastD === 1) J.stat(h, 'snake') } G.lastD = v; if (a.fish) J.stat(h, 'eat'); if (r.ok && ['guard', 'skill', 'power'].includes(a.cat)) ev.push(a.cat); if (id === 'potion') ev.push('potion'); if (r.fled) ev.push('run'); ev.forEach(e => note(QB.bump(h, e))) }
  if (a.mult) {
    // обычные удары на крите превращаются в коронный приём оружия, умения и чары просто становятся мощнее
    const sty = style(h.cls, a, h.eq.weapon?.icon, r.crit)
    await strike({ who: 'me', rig: heroM, from: G.bh, frig: m.rig, to: G.bm, move: sty, dodges: MOVES[m.kind].d, fatal: mob.hp <= 0, outcome: r.crit ? 'crit' : r.ok ? 'hit' : 'miss', onHit() { if (r.ok) { if (r.crit) shake = .6; r.parts.forEach((n, i) => setTimeout(() => { if (!S.battle) return; sfx('hit'); pop([G.bm[0] + (i - (r.parts.length - 1) / 2) * .5, G.bm[1]], '−' + n, r.crit ? 'crit' : 'dmg'); if (i) m.rig.flash() }, (sty.gaps[i] ?? i * .15) * (G.fast ? 6 : 1000))) } else { sfx('miss'); pop(G.bm, 'мимо', 'miss') } } })
    if (r.stun) { pop(G.bm, 'оглушён', 'crit'); sparks.emit(G.bm[0], 1.9 * m.rig.size, G.bm[1], ['#ffe27a', '#ffffff'], 14, { v: 1, up: .6, g: 0, size: .12, life: .9 }) }
  } else if (a.self) {
    const at = a.onFoe ? G.bm : G.bh, q = await selfAct(heroM, a, style(h.cls, a, h.eq.weapon?.icon), at, G.bh); if (a.self.rage || a.onFoe) shake = .3
    pop(at, a.self.ward ? 'щит ' + G.bs.ward : a.self.rage ? 'ярость' : a.self.stealth ? 'скрытность' : a.self.mark ? 'метка' : '', 'heal'); await q.done
  } else if (id === 'guard') { heroM.play('block'); if (r.ok) sparks.emit(G.bh[0], 1, G.bh[1], ['#7fc4e8', '#d8f0ff'], 16, { v: 1.4, up: 2, g: 1, size: .1 }); await wait(420) }
  else if (a.cat === 'potion') { const q = heroM.play('drink'); await q.hit; sparks.emit(G.bh[0], 1.2, G.bh[1], ['#ff6a6a', '#ffb0b0'], 18, { v: .9, up: 1.8, g: -1, size: .1, life: .9 }); await q.done }
  else if (id === 'run') { if (r.ok) { G.runH = 6; heroM.play('flee'); await wait(800); G.runH = 0 } else { heroM.play('hit'); await wait(300) } }
  const stone = R.MOBS[m.kind].size > 4.8 && mob.hp > 0 ? await SF.acted(a, r) : false
  if (r.bled) { sfx('hit'); sparks.emit(G.bm[0], 1, G.bm[1], ['#c8203a', '#e2304a', '#ff9ac0'], 26, { v: 2.6, up: 2.6, size: .1, life: .9 }); pop(G.bm, 'кровотечение', 'crit') }
  if (r.heal) { sfx('heal'); pop(G.bh, '+' + r.heal, 'heal') } if (id === 'guard' && r.ok) pop(G.bh, 'оборона', 'heal'); if (r.aura) { pop(G.bh, '+' + r.aura, 'heal'); sparks.emit(G.bh[0], .4, G.bh[1], ['#ffe9a0', '#ffffff'], 8, { v: .7, up: 1.6, g: -1, size: .08, life: .8 }) }
  bset({ mob: { ...mob }, st: { ...G.bs }, say: r.text }); await wait(420)
  if (r.fled) { toast('Вы сбежали'); m.calm = 4.5; return end() }
  const hot = G.bs.burn, red = G.bs.bleed, tick3 = hot ? ['#ff7a2e', '#ff8a2e', '#ffd65a', 'Огонь жжёт врага'] : red ? ['#e2304a', '#c8203a', '#ff6a8a', 'Враг истекает кровью'] : ['#8be05a', '#8be05a', '#c8ff9a', 'Яд точит врага']; const burn = mob.hp > 0 ? R.burnTick(h, mob, G.bs) : 0; if (burn) { pop(G.bm, '−' + burn, 'burn'); m.rig.flash(tick3[0]); sparks.emit(G.bm[0], .8, G.bm[1], [tick3[1], tick3[2]], 12, { v: .8, up: 2.2, g: -1 }); bset({ mob: { ...mob }, say: `${tick3[3]}: ${burn} урона` }); await wait(420) }
  const pet = a.mult && mob.hp > 0 && !b.duel && !b.dm ? PET.bite(h, R.avgHit(h), G.bs) : null; let bitten = 0
  if ((await palTurn(v, b, h, mob, m, n => { bitten += n }))?.stun) r.stun = 1
  if (pet) { const rig = PET.rigOf('me'), p0 = rig && [rig.g.position.x, rig.g.position.z]; if (rig) { const q = rig.play(pet.far ? 'zap' : 'bite'); await Promise.race([q.hit, wait(420)]) } for (let i = 0; i < pet.hits; i++) { const n = Math.min(mob.hp, pet.n); bitten += n; mob.hp -= n; sfx('hit'); pop([G.bm[0] + (i ? .5 : -.4), G.bm[1]], '−' + n, 'ally'); m.rig.flash(pet.c); if (p0) sparks.emit(G.bm[0], 1, G.bm[1], [pet.c, '#ffffff'], 12, { v: 1.6, up: 2, size: .09, life: .6 }); await wait(170) } bset({ mob: { ...mob }, st: { ...G.bs }, say: `${h.pet.n || PET.BREED[h.pet.k].name} ${pet.say}: ${bitten} урона` }); await wait(260) }
  const mt = a.mult && mob.hp > 0 && !b.duel && !b.dm && !mob.dummy && !mob.pit && (IS.onIsle(S.loc) || S.loc === 'sea_deck' || S.loc === 'port') ? IS.mateTurn(h, R.avgHit(h), G.bs) : null
  if (mt) { const rig = PET.rigOf('mate'), D = R.derive(h); if (rig) { const q = rig.play(mt.mv); await Promise.race([q.hit, wait(480)]) } if (mt.heal) { const n = Math.min(D.hp - h.hp, mt.heal); h.hp += n; if (mt.mp) h.mp = Math.min(D.mp, h.mp + mt.mp); if (n) pop(G.bh, '+' + n, 'heal'); sfx('heal'); sparks.emit(G.bh[0], .8, G.bh[1], [mt.c, '#ffffff'], 20, { v: .8, up: 1.8, g: -1, size: .09, life: 1 }) }
    for (let i = 0; i < (mt.dmg ? mt.hits || 1 : 0); i++) { const n = Math.min(mob.hp, mt.dmg); bitten += n; mob.hp -= n; sfx('hit'); pop([G.bm[0] + (i ? .5 : -.4), G.bm[1]], '−' + n, mt.big ? 'crit' : 'ally'); m.rig.flash(mt.c); if (mt.big) shake = .6; sparks.emit(G.bm[0], 1, G.bm[1], [mt.c, '#ffffff'], mt.big ? 34 : 14, { v: 2, up: 2.2, size: .1, life: .7 }); await wait(180) } bset({ mob: { ...mob }, st: { ...G.bs }, say: mt.say }); await wait(420) }
  if (mob.dummy) return AR.afterHit(m, r, burn + bitten, !!a.mult)
  if (b.co) return CO.acted(a, r, burn + bitten, stone)
  if (mob.hp <= 0) return win(m)
  if (R.skipTurn(G.bs)) { bset({ phase: 'enemy', say: `${mob.name} оглушён и пропускает ход` }); for (let i = 0; i < 3; i++) { sparks.emit(G.bm[0], 1.9 * m.rig.size, G.bm[1], ['#ffe27a', '#ffffff'], 5, { v: .9, up: .5, g: 0, size: .12, life: .6 }); await wait(230) } return tickHero(h, mob) }
  await foeTurn(m); if (mob.hp <= 0) return win(m); if (stone && h.hp > 0) { await dot(); if (h.hp > 0) { heroM.flash('#c8d4cc'); bset({ say: 'Вы каменный и пропускаете ход' }); await wait(450); await foeTurn(m); if (mob.hp <= 0) return win(m) } } return tickHero(h, mob)
}
// ход питомца из Приюта: сам решает, когда броситься, а на двадцатке показывает коронный номер
async function palTurn(v, b, h, mob, m, took) {
  if (b.duel || b.dm || mob.dummy || (mob.hp <= 0 && !(v === 20 && BS.cur(h) === 'cat'))) return
  const D = R.derive(h), p = BS.turn(h, v, R.avgHit(h), D.hp, G.bs, mob); if (!p) return
  const rig = PET.rigOf('beast'), at = p.dmg ? G.bm : G.bh
  if (rig) { if (p.dmg) PET.lunge('beast', G.bh, G.bm, m.rig.size, p.far); const q = rig.play(p.dmg ? 'bite' : 'roar'); await Promise.race([q.hit, wait(420)]) }
  if (p.dmg) { const n = Math.min(mob.hp, p.dmg); took(n); mob.hp -= n; sfx('hit'); shake = Math.max(shake, p.big ? .5 : .15); pop([at[0] + .4, at[1]], '−' + n, p.big ? 'crit' : 'ally'); m.rig.flash(p.c); m.rig.play('hit'); if (p.stun) pop(at, 'оглушён', 'crit') }
  if (p.heal) { const n = Math.min(D.hp - h.hp, p.heal); h.hp += n; sfx('heal'); pop(G.bh, '+' + n, 'heal') }
  if (p.ward) { sfx('warp'); pop(G.bh, 'щит ' + p.ward, 'heal') } if (p.gold) { h.gold += p.gold; sfx('coin'); pop([G.bh[0], G.bh[1] - .4], `+${p.gold} золота`, 'heal') }
  sparks.emit(at[0], 1, at[1], [p.c, '#ffffff'], p.big ? 34 : 14, { v: p.dmg ? 2.2 : .8, up: 2.2, g: p.dmg ? 5 : -1, size: .1, life: .8 })
  bset({ mob: { ...mob }, st: { ...G.bs }, say: `${p.dmg ? p.say : BS.BEASTS[p.k].name}${p.dmg ? `: ${p.dmg} урона` : ''}${p.heal ? ` мурлычет: +${p.heal} здоровья` : ''}${p.ward ? `${p.dmg ? ', ' : ' поднимает '}щит ${p.ward}` : ''}${p.gold ? `, стащил ${p.gold} золота` : ''}` }); await wait(p.big ? 480 : 320); return p
}
// честный ход врага: его d20 против вашей брони
async function foeTurn(m) {
  const h = G.hero, mob = m.st, co = !!S.battle?.co; bset({ phase: 'enemy' }); await SF.shed(m); const sp = SF.plan(m, G.bs, co); if (sp?.id === 'gaze') { await SF.gaze(m); return { ok: false, text: 'Взгляд Матери' } }
  G.guardUp = G.bs.guard; const ac = R.derive(h).ac + G.bs.guard, bonus = R.foeBonus(h, mob, G.bs)
  const wasHeavy = G.bs.heavy, ev = await roll({ who: 'foe', title: sp ? `${mob.name}: ${sp.title}` : G.bs.heavy ? `${mob.name}: сокрушительный удар` : mob.name, bonus, dc: ac, vs: 'Ваша броня' }), er = R.enemyAct(h, mob, ev, G.bs); if (sp?.hit && er.ok && h.hp > 0) er.text += (/[!?.]$/.test(er.text) ? ' ' : '. ') + sp.hit(G.bs); if (er.ok) G.hurt = true; else note(QB.bump(h, 'dodge')); if (!mob.dummy) { if (er.ok) { J.stat(h, 'hurt'); J.stat(h, 'taken', er.dmg || 0); J.top(h, 'maxtaken', er.dmg || 0) } else J.stat(h, 'dodged') }
  const info = R.MOBS[m.kind], mv = MOVES[m.kind], mega = er.ok && (er.crit || wasHeavy), wasGuard = er.ok ? 0 : G.guardUp
  await strike({ who: 'foe', rig: m.rig, from: G.bm, frig: heroM, to: G.bh, move: sp?.mv || (mega ? mv.c : mv.a), dodges: HERO_DODGE[h.cls], fatal: h.hp <= 0, far: !!info.ranged, shots: mega && mv.c[0] === 'volley' ? 3 : 1, speed: mob.boss ? .85 : 1, ranged: info.ranged && (!mega || mv.c[0] === 'volley') && [info.ranged, '#ffffff'], outcome: er.ok ? (mega ? 'crit' : 'hit') : wasGuard ? 'block' : 'miss', onHit() { if (er.ok) { sfx('hurt'); shake = er.crit ? .8 : .35; buzz('heavy'); pop(G.bh, er.dmg ? '−' + er.dmg : 'щит', er.dmg ? (er.crit ? 'crit' : 'hurt') : 'miss'); if (er.leech) pop(G.bm, '+' + er.leech, 'heal') } else { sfx('miss'); pop(G.bh, er.fumble ? 'споткнулся' : wasGuard ? 'блок' : 'уклонение', 'miss') } } })
  if (G.bs.heavy) { m.rig.play('roar'); shake = .4 }
  bset({ mob: { ...mob }, st: { ...G.bs }, say: er.text }); await wait(260)
  if (er.saved) { heroM.flash('#ffd24a'); sparks.emit(G.bh[0], 1, G.bh[1], ['#ffd65a', '#ffffff'], 26, { v: 1.6, up: 3, g: 1, size: .12, life: .9 }); pop(G.bh, 'второе дыхание', 'heal'); await wait(400) }
  if (er.rip) { if (er.thorn) PET.rigOf('beast')?.play('bite'); else heroM.play('slash', 1.5); m.rig.play('hit'); m.rig.flash(); pop(G.bm, '−' + er.rip, 'dmg'); sfx('hit'); await wait(380) }
  return { ...er, mega, guard: wasGuard }
}
async function dot() { // яд и огонь действуют в начале вашего хода
  const h = G.hero; if (h.hp > 0) { const t = R.heroTick(h, G.bs); if (t) { G.hurt = true; heroM.flash(G.bs.fire ? '#ff7a2e' : '#8be05a'); pop(G.bh, '−' + t, 'burn'); bset({ st: { ...G.bs }, say: `Яд и огонь: ${t} урона` }); await wait(380) } } await SF.squeeze()
}
async function tickHero(h, mob) {
  await dot(); if (h.hp <= 0) return lose(mob)
  bset({ phase: 'player' })
}
function end() { if (S.battle && !S.battle.dm && !S.battle.duel && !S.battle.mob?.dummy && !S.battle.mob?.pit) GP.oilUsed(); CO.closed(); G.W.clearView?.(); const [x, z] = G.back; if (!G.W.blocked(x, z)) place0(x, z); else place0(...G.bh); G.mobs.forEach(m => (m.calm = Math.max(m.calm, 1.6))); fx.clear(); trails.clear(); set({ battle: null }); commit() }
const place0 = (x, z) => { G.pos.set(x, 0, z); G.runH = G.runM = 0; G.yaw = YAW[G.dir] }
async function win(m, shared) {
  { const q = G.hero, mb = S.battle?.mob; if (q && mb && !mb.dummy && !S.battle?.duel) { J.stat(q, 'wins'); if (mb.boss) J.stat(q, 'bossWins'); else if (mb.elite) J.stat(q, 'eliteWins'); if (!G.hurt) J.stat(q, 'clean') } }
  const h = G.hero, mob = m.st; bset({ phase: 'end' }); const fall = m.rig.play(MOVES[m.kind].x, mob.boss ? .7 : 1); heroM.play('cheer'); await fall.done; if (G.W.delve && mob.boss) { set({ battle: null }); await X.farewell(m) } { const p = m.g.position, c = S.loc === 'dungeon' ? [...G.W.Q.dust, G.W.Q.torch] : ['#e8e0d0', '#a89db0']; sparks.emit(p.x, .5, p.z, c, mob.boss ? 70 : 24, { v: mob.boss ? 4 : 2, up: 3, size: .14, life: .9, spread: .8 }) }
  PT.won(m, shared); m.g.visible = false; m.gone = 1; m.dead = mob.elite ? 120 : 45; if (!m.home) { scene.remove(m.g); G.mobs = G.mobs.filter(q => q !== m) }
  if (PK.has(h, 'lucky')) mob.gold *= 2; mob.gold = Math.round(mob.gold * (1 + (R.derive(h).M.gold || 0) / 100) * BS.goldMul(h) * SM.goldK(h)); const got = { title: mob.boss ? m.kind === "ssaera" ? "Ссаэра признала вас" : `${mob.name} повержен` : `Победа: ${mob.name}`, xp: R.xpGain(h, mob.xp), gold: mob.gold, items: [], boss: mob.boss, kind: m.kind }, dg = S.loc === 'dungeon'
  h.gold += mob.gold
  // первый хозяин лесного подземелья — побратим Ерёмы: узнаёт героя и отдаёт осколок
  if (mob.boss && dg && !G.W.delve && THEME_IDS.includes(G.W.theme) && !h.shards?.includes('forest')) setTimeout(() => { toast(`${mob.name}, падая: «Ерёма? Нет. У тебя его глаза, но ты не боишься»`, 'warn'); X.giveShard('forest') }, 1200)
  if (mob.boss) { give(R.makeItem(h.lvl + 1, 4, R.lootBase(h.cls), R.MOBS[m.kind].of), got); give(R.makeItem(h.lvl + 1, R.rnd(2, 3), R.lootBase(h.cls)), got); h.pots.hp++; got.pot = 'hp' }
  else if (mob.elite) { give(R.makeItem(h.lvl + 1, R.rnd(2, 3), R.lootBase(h.cls)), got); h.pots.hp++; got.pot = 'hp' }
  // у каждого врага своя добыча и свой шанс
  const D = L.drop(m.kind, h.cls); got.mats = D.mats; for (const [id, n] of D.mats) L.add(h, id, n); (h.slain ||= {})[m.kind] = (h.slain[m.kind] || 0) + 1; { const sl = SM.felled(h, mob); if (sl) setTimeout(() => { toast(`Душа оружия «${SM.shown(h.eq.weapon)}» растёт: теперь она ${SM.SOUL_NAME[sl].toLowerCase()}. Урон +${sl * SM.SOUL_DMG}%${sl === SM.NAME_AT ? '. Оружию можно дать имя у кузнеца' : sl === 4 ? '. Открылось ещё одно место под клеймо' : ''}`, 'good', 'star'); sfx('level') }, 900) }
  if (!mob.boss && !mob.elite) { if (D.gear) give(R.makeItem(Math.max(mob.lvl, h.lvl), R.rollRarity(dg ? 10 : 0), R.garbFor(D.gear, h, L.LOOT[m.kind]?.gb)), got); if (D.pot) { const k = Math.random() < .7 ? 'hp' : 'mp'; h.pots[k]++; got.pot = k } }
  const wl = BS.wolfLoot(h); if (wl) { const E = L.drop(m.kind, h.cls, 1.5); for (const [id, n] of E.mats) { L.add(h, id, n); got.mats.push([id, n]) } if (wl.gear) give(R.makeItem(Math.max(mob.lvl, h.lvl), R.rollRarity(6), R.lootBase(h.cls)), got); got.wolf = 1 }
  if (BS.findPot(h) && !got.pot) { h.pots.hp++; got.pot = 'hp' }
  const dr = DROPS[m.kind]; if (dr && Math.random() < dr[1]) { give(R.makeUnique(dr[0], h.lvl + 1, h.cls), got); got.rare = 1; sfx('crit'); buzz('good') }
  const rl = relicDrop(m.kind, R.where.land); if (rl) { give(R.makeUnique(rl, h.lvl + 1, h.cls), got); got.rare = 1; sfx('crit'); buzz('good') }
  if ((mob.boss || mob.elite) && !mob.pit && !h.felled?.includes(m.kind)) { (h.felled ||= []).push(m.kind); got.star = 1 }
  if (h.pet) { const up = PET.feed(h, mob.boss ? 12 : R.MOBS[m.kind].elite ? 6 : 2); if (up) { toast(`${h.pet.n || 'Ваш змей'} вырос: теперь он ${PET.AGE[up][0].toLowerCase()}`, 'good', 'star'); sfx('level') } }
  got.quests = [...QB.onKill(h, mob, !G.hurt, G.W.theme), ...TL.bump(h, 'kill:' + m.kind), ...(mob.as && mob.as !== m.kind ? TL.bump(h, 'kill:' + mob.as) : []), ...IS.felled(m)]; const up = R.gainXp(h, mob.xp); if (up) { got.level = h.lvl; sfx('level'); buzz('good') } else sfx('coin')
  if (S.loc === 'garden') GP.felled(m); if (m.lord && !mob.boss) X.miniDown(m); if (mob.boss && S.loc === 'dungeon') { G.W.openExit(); set({ dungeon: { ...S.dungeon, boss: true } }) }
  if (mob.pit) AR.pitWon(m, got)
  end(); if (mob.boss) commit(true); set({ loot: got })
}
async function lose(mob) {
  if (G.hero && !S.battle?.duel) J.stat(G.hero, 'deaths')
  if (!mob.dummy && !mob.pit) GP.oilUsed();  CO.closed()
  const h = G.hero, atSea = S.loc === 'sea_deck' ? 1 : 0, rope = G.run?.kit === 'rope' && G.W.delve ? G.run.id : 0, lost = rope || atSea || mob.pit ? 0 : Math.floor(h.gold * .1); h.gold -= lost; h.deaths++; h.hp = Math.ceil(R.derive(h).hp / 2); sfx('fumble'); await heroM.play('kneel', .9).done; await wait(350); heroM.act = null; if (mob.pit && G.W) G.W.hot = 0; set({ battle: null, dead: { by: mob.name, sea: atSea, lost, rope, room: GP.locked(h) && S.loc === 'garden' ? 1 : 0, pit: mob.pit, port: S.loc === 'port' ? 1 : 0, isle: IS.onIsle(S.loc) ? 1 : 0 } }); commit(true)
}
export function revive() { const d = S.dead; set({ dead: null }); if (d?.sea) return void ashore(false); if (d?.isle) { const l = S.loc === 'isle_abyss' ? 'isle_abyss' : S.loc; return void travel(l).then(() => toast(['Вас вынесли к причалу. Мартын говорит, что вы опять легче, чем кажетесь', 'Очнулись у корабля. Пахом держит наготове суп'][Math.random() * 2 | 0])) } d?.room ? travel('garden', { room: 1 }) : d?.port ? travel('in_p_tavern', { at: [0, 1.6] }).then(() => toast('Вас принесли в «Кверху килем». Дарена говорит, что вы легче, чем кажетесь')) : d?.rope ? travel('field') : d?.pit ? travel('in_arena') : travel('in_home', { revive: true }).then(() => X.dream()) }
export function closeLoot() { const l = S.loot; set({ loot: null }); if (l?.kind === 'drownking') void IS.endKing(); if (S.loc === 'sea_deck' && l?.kind && l.kind === G.W.foes?.[0]?.kind) setTimeout(() => void ashore(true), G.fast ? 20 : 500); G.mobs.forEach(m => (m.calm = Math.max(m.calm, 1))); l?.quests?.forEach(q => q.msg ? toast(q.msg, q.full ? 'good' : '') : toast(q.full ? `«${q.q.name}»: готово, вернитесь к доске` : `«${q.q.name}»: ${q.n} из ${q.q.n}`, q.full ? 'good' : '')); GP.lootClosed(l); if (l?.boss && S.loc === 'dungeon') toast('Открылся портал наружу', 'good'); else if (S.dungeon?.delve && S.dungeon.boss && !S.dungeon.last) toast('Лестница вниз свободна', 'good') }

// ─── Море ───
let boarding = null
async function ashore(won) { const b = boarding; if (!b) return void travel('forest'); boarding = null; G.hero.hp = Math.max(G.hero.hp, Math.round(R.derive(G.hero).hp * (won ? .5 : 1))); await travel(b.loc, { at: b.at }); G.sea = b.sea; G.deck = null; set({ sea: { ...S.sea, board: false } }); b.r(won) }
SEA.link(G, { me: o => myState(o), loc: () => cloud.setLoc(S.loc), wait: ms => wait(ms), free: () => E.free(), kick: () => E.kick(), unboard: won => ashore(won), seam: () => seam, heroRig: () => heroM, deed: k => HB.deed(k).forEach(q => toast(q.msg, 'good')), port: async () => { const h = G.hero; (h.sea ||= {}).port = 1; commit(true); await travel('port') }, gfx: () => gfx, soft: () => soft, mood: () => { if (post) post.m.uniforms.mood.value = 1 },
  save: () => commit(), travel: (...a) => travel(...a), xp: n => { const h = G.hero, k = R.gainXp(h, n); if (k) toast(`Уровень ${h.lvl}!`, 'good', 'star'); commit() },
  board: spec => new Promise(async r => { G.deck = spec || null; boarding = { r, sea: G.sea, loc: S.loc, at: [G.pos.x, G.pos.z] }; G.sea = null; post.m.uniforms.mood.value = 1; const d = R.derive(G.hero); G.hero.hp = d.hp; G.hero.mp = d.mp; set({ sea: { ...S.sea, board: true } }); await travel('sea_deck') }),
  spoils: () => { const n = 60 + G.hero.lvl * 12; G.hero.gold += n; commit(); toast(`С воды подобрали ${n} золота`, 'good') } })

// ─── Другие игроки ───
export function setPeers(list) {
  if (!scene) return // игроки уже слышны, а мир ещё не открыт
  FL.hear(list); PT.hear(list)
  const seen = new Set()
  for (const p of list) {
    if (p.l !== S.loc || S.loc === 'sea_deck' && (!G.deck?.key || p.bk !== G.deck.key) || (p.l === 'dungeon' && (!X.runKey() || p.rn !== X.runKey())) || seen.size > 40) continue; seen.add(p.id); let e = G.peers.get(p.id)
    const ek = JSON.stringify([p.e, p.a]); if (e && (e.r !== p.r || e.c !== p.c || e.ek !== ek)) { scene.remove(e.g); G.peers.delete(p.id); e = null }
    if (!e) { const q = heroRig(p.r, p.c, appear(p.r, p.a), p.e); e = { g: q.g, rig: q, r: p.r, c: p.c, ek }; e.g.position.set(p.x, 0, p.z); scene.add(e.g); G.peers.set(p.id, e) }
    e.p = p; e.say = p.say
    if (p.vr && S.loc === 'vil_' + G.vil?.uid) ST.peek(p.vr)
  }
  for (const [id, e] of G.peers) if (!seen.has(id)) { scene.remove(e.g); G.peers.delete(id) }
  { const n = new Set(list.map(p => p.i)).size; if (S.peers !== n) set({ peers: n }) } AR.hear(); TR.hear()
}
function peers(dt, fdt) { for (const e of G.peers.values()) { e.g.visible = !S.battle?.duel; const cs = S.battle?.co && CO.spot(e.p.i); if (cs) { if (!e.busy) { e.g.position.set(cs[0], 0, cs[1]); e.rig.face(Math.atan2(G.bm[0] - cs[0], G.bm[1] - cs[1])) } e.rig.update(fdt, e.run || 0); continue } const q = e.g.position, dx = e.p.x - q.x, dz = e.p.z - q.z, d = Math.hypot(dx, dz); if (d > 7) q.set(e.p.x, 0, e.p.z); else { q.x += dx * Math.min(1, dt * 8); q.z += dz * Math.min(1, dt * 8) } if (d > .12) e.rig.face(Math.atan2(dx, dz)); else e.rig.dir(e.p.d); e.rig.update(dt, d > .06 ? 5 : 0) } }

// ─── Подписи над головами ───
const sv1 = new THREE.Vector3(), sv2 = new THREE.Vector3(), sv3 = new THREE.Vector3()
const v3 = new THREE.Vector3(), project = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x * .5 + .5) * root.clientWidth, (-v3.y * .5 + .5) * root.clientHeight, v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1] }
function clearLabels() { labelEls.forEach(e => e.remove()); labelEls.clear() }
function drawLabels() {
  const want = new Map(), b = S.battle
  if (S.screen === 'game' && !S.fade && !b && !S.cine) {
    G.W.labels.forEach((l, i) => { if (Math.hypot(l.x - G.pos.x, l.z - G.pos.z) < (l.kind === 'npc' ? 6 : l.far ? 9 : 13) && (!l.on || l.on()) && (!l.fogged || G.W.isSeen(l.x, l.z))) want.set('l' + (l.id || i), [l.x, l.y, l.z, l.text, l.kind]) })
    G.W.folk?.all.forEach(f => { const d = Math.hypot(f.pos.x - G.pos.x, f.pos.z - G.pos.z); if (!f.hidden && S.panel?.f !== f && (f.say ? d < 13 : d < 4.5)) want.set('f' + f.p.id, [f.pos.x, f.job.carry === 'carry' ? 3 : f.p.look.kid ? 1.9 : 2.45, f.pos.z, d < 4.5 ? `${f.p.n}, ${f.p.job}` : f.say ? f.p.n : '', 'npc', f.say, f.tone]) })
    G.mobs.forEach(m => { const p = m.g.position; if (!m.dead && Math.hypot(p.x - G.pos.x, p.z - G.pos.z) < 7.5) want.set(m.id, [p.x, R.MOBS[m.kind].size + .35, p.z, `${R.MOBS[m.kind].name} ${m.lvl}`, m.boss || R.MOBS[m.kind].elite ? 'boss' : m.chase ? 'mob hot' : 'mob']) })
    G.peers.forEach((e, id) => want.set('p' + id, [e.g.position.x, 2.5, e.g.position.z, `${e.p.g ? `[${e.p.g}] ` : ''}${e.p.n} ${e.p.v}${e.p.b ? ' (в бою)' : e.p.f ? ' (рыбачит)' : ''}${e.p.tt ? `, ${J.titleOf(e.p.tt)}` : ''}`, PT.isMate(e.p) ? 'peer mate' : 'peer', e.say]))
    if (S.mySay) want.set('me', [G.pos.x, 2.5, G.pos.z, '', 'peer', S.mySay])
  }
  if (b?.co && S.screen === 'game') G.peers.forEach((e, id) => { if (CO.spot(e.p.i)) want.set('p' + id, [e.g.position.x, 2.5, e.g.position.z, e.p.n, 'peer mate', e.say]) })
  labelEls.forEach((e, k) => { if (!want.has(k)) { e.remove(); labelEls.delete(k) } })
  want.forEach(([x, y, z, text, kind, say, tone], k) => {
    let e = labelEls.get(k); if (!e) { e = document.createElement('div'); e.append(document.createElement('q'), document.createElement('b')); labelRoot.append(e); labelEls.set(k, e) }
    const s = say || ''; if (e.t !== text) e.lastChild.textContent = e.t = text; if (e.s !== s) { e.firstChild.textContent = e.s = s; e.style.zIndex = s ? 2 : 1; e.firstChild.className = 't' + (tone || 0); if (s) { e.firstChild.style.animation = 'none'; void e.firstChild.offsetWidth; e.firstChild.style.animation = '' } } if (e.k !== kind) e.className = 'lb ' + (e.k = kind)
    let [sx, sy, on] = project(x, y, z); if (s && on) { const w = root.clientWidth; sx = clamp(sx, 108, w - 108); sy = Math.max(sy, w < 640 ? 215 : 105) } e.style.transform = `translate(${sx | 0}px,${sy | 0}px)`; e.style.visibility = on ? '' : 'hidden'
  })
}
function pop([x, z], text, kind) { const [sx, sy] = project(x, 2.2, z), e = document.createElement('div'); e.className = 'pop ' + kind; e.textContent = text; e.style.left = sx + 'px'; e.style.top = sy + 'px'; labelRoot.append(e); setTimeout(() => e.remove(), 1100) }

// ─── Мини-карта ───
export const setMini = c => { mini = c }
// карта города: один раз снимаем город сверху и подписываем дома
let townCanvas = null
function snapTown() {
  const W = G.W; if (!W || W.name !== 'town' || W.map) return; const b = W.bounds, PX = 8, w = Math.round((b[1] - b[0]) * PX), h = Math.round((b[3] - b[2]) * PX)
  if (!townCanvas) {
    const rt = new THREE.WebGLRenderTarget(w, h); rt.texture.colorSpace = THREE.SRGBColorSpace; const oc = new THREE.OrthographicCamera(-(b[1] - b[0]) / 2, (b[1] - b[0]) / 2, (b[3] - b[2]) / 2, -(b[3] - b[2]) / 2, 1, 200), cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2
    oc.position.set(cx, 120, cz); oc.up.set(0, 0, -1); oc.lookAt(cx, 0, cz); oc.updateProjectionMatrix(); const fog = scene.fog, hid = [heroM?.g, ...[...G.peers.values()].map(e => e.g)].filter(o => o?.visible); scene.fog = null; hid.forEach(o => o.visible = false)
    try { ren.setRenderTarget(rt); ren.clear(); ren.render(scene, oc); const px = new Uint8Array(w * h * 4); ren.readRenderTargetPixels(rt, 0, 0, w, h, px); townCanvas = document.createElement('canvas'); townCanvas.width = w; townCanvas.height = h; const g = townCanvas.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0) } finally { ren.setRenderTarget(null); scene.fog = fog; hid.forEach(o => o.visible = true); rt.dispose() }
  }
  const names = W.labels.filter(l => l.text && (l.kind === 'door' || l.kind === 'gate')).map(l => [(l.text.split('«')[0].trim() || l.text).replace(/«|»/g, ''), l.x, l.z + (l.kind === 'gate' ? 1.4 : -1.2)])
  W.map = { canvas: townCanvas, px: PX, ox: -b[0], oz: -b[2], names, marks: [[0, -16.4, '#7fd08a'], ...Object.values(W.doors || {}).map(d => [d[0], d[1] - 1.6, '#ffd04a'])], legend: [['#7fd08a', 'ворота в лес'], ['#ffd04a', 'двери, куда можно войти'], ['#ffd04a', '! — у жителя есть история'], ['#7ff0c0', 'к кому идти по начатой истории']] }
}
let goalMarks = []; const near1 = l => l.filter(m => !m[3]).reduce((a, b) => !a || Math.hypot(b[0] - G.pos.x, b[1] - G.pos.z) < Math.hypot(a[0] - G.pos.x, a[1] - G.pos.z) ? b : a, null)
function drawMini() {
  if (G.W?.name === 'town' && !G.W.map && (G.W.age = (G.W.age || 0) + .12) > .8) snapTown(); const M = G.W?.map; if (!mini || !M) return; const g = mini.getContext('2d'), s = mini.width, z = M.dungeon ? 1.7 : 1.35, kx = M.dungeon ? 1.5 : 2, sc = z, px = (G.pos.x + M.ox) * kx, pz = (G.pos.z + M.oz) * kx
  g.imageSmoothingEnabled = false; g.fillStyle = M.dungeon ? '#120d16' : '#101a17'; g.fillRect(0, 0, s, s); g.save(); g.translate(s / 2 - px * sc, s / 2 - pz * sc); g.scale(sc, sc); M.px ? g.drawImage(M.canvas, 0, 0, M.canvas.width * kx / M.px, M.canvas.height * kx / M.px) : g.drawImage(M.canvas, 0, 0)
  const dot = (x, z2, c, r) => { g.fillStyle = '#0c080e'; g.fillRect((x + M.ox) * kx - r - .8, (z2 + M.oz) * kx - r - .8, r * 2 + 1.6, r * 2 + 1.6); g.fillStyle = c; g.fillRect((x + M.ox) * kx - r, (z2 + M.oz) * kx - r, r * 2, r * 2) }
  const marks = M.dungeon ? [...(!S.dungeon?.key && G.W.isSeen(...G.W.keyPos) ? [[...G.W.keyPos, '#ffd04a']] : []), ...G.W.chests.filter(c => !c.open && G.W.isSeen(c.x, c.z)).map(c => [c.x, c.z, '#c98a4a']), ...(S.dungeon?.boss ? [[G.W.bossPos[0], G.W.bossPos[1] - 5, '#62d3b0']] : [])] : [...M.marks, ...(G.W.givers?.(G.hero) || []), ...(goalMarks = G.W.goals?.(G.hero) || [])]
  for (const m of marks) dot(m[0], m[1], m[2], 2)
  if (!M.dungeon && Math.floor(T * 2.5) % 2) for (const m of G.W.givers?.(G.hero) || []) dot(m[0], m[1], '#ffe68a', 3.2) // жители с историей мигают крупнее дверей
  for (const m of G.mobs) if (!m.dead && Math.hypot(m.g.position.x - G.pos.x, m.g.position.z - G.pos.z) < (M.dungeon ? 9 : 17) && (!M.dungeon || G.W.isSeen(m.g.position.x, m.g.position.z))) dot(m.g.position.x, m.g.position.z, m.boss ? '#ff3f5f' : '#e2603f', m.boss || m.home?.elite ? 2 : 1.2)
  G.peers.forEach(e => dot(e.g.position.x, e.g.position.z, PT.isMate(e.p) ? '#8fff9a' : '#7fc4e8', PT.isMate(e.p) ? 2.2 : 1.4)); g.restore()
  // воровка или беглянка: крупная мигающая точка, за краем карты прижата к рамке
  const run = FUN.spotNow(); if (run) { let dx = (run[0] - G.pos.x) * kx * sc, dz = (run[1] - G.pos.z) * kx * sc; const q = Math.max(1, Math.max(Math.abs(dx), Math.abs(dz)) / (s / 2 - 8)), r = Math.floor(T * 4) % 2 ? 7 : 5; dx = s / 2 + dx / q; dz = s / 2 + dz / q; g.fillStyle = '#0c080e'; g.fillRect(dx - r - 2, dz - r - 2, r * 2 + 4, r * 2 + 4); g.fillStyle = run[2]; g.fillRect(dx - r, dz - r, r * 2, r * 2) }
  // цель за краем карты — стрелка на рамке
  if (!M.dungeon) for (const m of [...M.marks, ...goalMarks.filter(m => m[3] || m[2] !== '#ffe08a' || m === near1(goalMarks))]) { const dx = (m[0] - G.pos.x) * kx * sc, dz = (m[1] - G.pos.z) * kx * sc, q = Math.max(Math.abs(dx), Math.abs(dz)) / (s / 2 - 5); if (q > 1) { g.fillStyle = '#0c080e'; g.fillRect(s / 2 + dx / q - 4, s / 2 + dz / q - 4, 8, 8); g.fillStyle = m[2]; g.fillRect(s / 2 + dx / q - 3, s / 2 + dz / q - 3, 6, 6) } }
  g.fillStyle = '#0c080e'; g.fillRect(s / 2 - 4, s / 2 - 4, 8, 8); g.fillStyle = '#fff6df'; g.fillRect(s / 2 - 3, s / 2 - 3, 6, 6)
}
// снимок модели для плашек и листовок: close — крупно лицо
function shoot3d(q, n, close, z = 1, min = 1.3) {
  const rt = new THREE.WebGLRenderTarget(n, n), sc = new THREE.Scene(), c2 = new THREE.PerspectiveCamera(22, 1, .1, 60), L = new THREE.DirectionalLight('#fff', 2.4); L.position.set(-3, 5, 6); sc.add(q.g, L, new THREE.HemisphereLight('#dfe0ff', '#5a4a5a', 1.8)); q.blob.visible = false; q.yaw = q.yawT = .45; for (let i = 0; i < 6; i++) q.update(.05)
  const h = Math.max(z, min); if (close === 2) { q.yaw = q.yawT = .12; q.update(.001); const s = q.size; c2.fov = 9.5; c2.updateProjectionMatrix(); c2.position.set(0, 1.78 * s, 4.1 * s); c2.lookAt(0, 1.7 * s, 0) } else if (close) { c2.position.set(0, 2.15 * q.size, 4.1); c2.lookAt(0, 1.62 * q.size, 0) } else { c2.position.set(0, h * .95 + (q.hover || 0) * .6, h * 4.1); c2.lookAt(0, h * .5 + (q.hover || 0) * .35, 0) } ren.setRenderTarget(rt); ren.setClearColor(0, 0); ren.clear(); ren.render(sc, c2); const d = new Uint8Array(n * n * 4); ren.readRenderTargetPixels(rt, 0, 0, n, n, d); ren.setRenderTarget(null); rt.dispose()
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (y * n + x) * 4, b = ((n - 1 - y) * n + x) * 4; for (let k = 0; k < 3; k++) im.data[a + k] = Math.round(255 * Math.pow(d[b + k] / 255, 1 / 2.2)); im.data[a + 3] = d[b + 3] } g.putImageData(im, 0, 0)
  return cv.toDataURL()
}
// снимок 3D-модели врага
const thumbs = {}
export function thumb(kind) {
  if (thumbs[kind]) return thumbs[kind]
  const pz = { hamster: .38, cat: .62, dog: .76, hen: .5, hedgehog: .5, owl: .62, raccoon: .68, turtle: .62, goat: .85, raven: .56, fox: .76, boar: .92, bear: 1.12, griffon: 1.4 }[kind], cr = creature(kind); if (pz) cr.hover = 0; return (thumbs[kind] = shoot3d(cr, 96, 0, R.MOBS[kind]?.size || pz || 1, R.MOBS[kind] ? 1.3 : pz || 1.3)) // питомцы мелкие: камера ближе
}
// снимок постройки для каталога
export function pic(id) { if (thumbs['#' + id]) return thumbs['#' + id]; const m = building(id), g = new THREE.Group(), s = m.geometry.boundingSphere; m.castShadow = false; g.add(m); m.position.y = 0; return (thumbs['#' + id] = shoot3d({ g, blob: {}, update() { m.rotation.y = -.45 }, size: 1 }, 128, 0, (s.center.y + s.radius) * .64)) }
const busts = {}, snaps = new Map(), snapQ = []; let snapOn = false
// снимок головы для кнопок редактора: по одному за кадр, чтобы телефон не подвисал. Модель сразу выбрасываем, остаётся картинка
export function snap(race, look, tight) {
  const k = race + tight + JSON.stringify(look); if (snaps.has(k)) return Promise.resolve(snaps.get(k)); return new Promise(done => { snapQ.push([k, race, look, tight, done]); if (!snapOn) { snapOn = true; requestAnimationFrame(snapStep) } })
}
function snapStep() {
  const q = snapQ.pop(); if (!q) { snapOn = false; return } const [k, race, look, tight, done] = q
  if (!snaps.has(k) && ren) { const r = heroRig(race, 'warrior', { ...appear(race, look), nowep: 1 }, { w: null, a: null, m: null }); if (snaps.size > 500) snaps.delete(snaps.keys().next().value); snaps.set(k, shoot3d(r, 96, tight ? 2 : 1)); dropHead(r) }
  done(snaps.get(k)); requestAnimationFrame(snapStep)
}
export function bust(h) { const k = wornKey(h); return (busts[k] ||= shoot3d(heroRig(h.race, h.cls, appear(h.race, h.look), gearOf(h)), 64, 1)) }
// то, чем пользуются арена и манекен
export const E = { gfx: () => gfx, disarm: () => { armed = false }, mood: on => { if (post && !on) post.m.uniforms.mood.value = 1 }, drop: m => { m.gone = 1; m.dead = 1e9; scene.remove(m.g); G.mobs = G.mobs.filter(q => q !== m) }, look: o => lookAt(o), place: (...a) => { place(...a); armed = false }, travel: (...a) => travel(...a), warp: t => warp(t), commit: () => commit(), roll: o => roll(o), note: (...a) => note(...a), scene: () => scene, hero: () => heroM, fx: () => fx, strike: o => strike(o), selfAct: (...a) => selfAct(...a), pop: (...a) => pop(...a), wait: ms => wait(ms), shake: v => { shake = v }, spawn: (...a) => spawn(...a), battle: (...a) => battle(...a), end: () => end(), bset: p => bset(p), foe: m => foeTurn(m), dot: () => dot(), win: (...a) => win(...a), lose: m => lose(m), kick: () => { sendT = Math.min(sendT, .04) },
  seaOut: from => SEA.open(from), free: () => S.screen === 'game' && !busy && !['battle', 'panel', 'loot', 'dead', 'cine', 'fish', 'swim', 'build', 'fade', 'roll', 'trade', 'duel', 'conflict', 'act'].some(k => S[k]) && !SW.active() && !ACT.active(),
  stars: m => { pop(G.bm, 'оглушён', 'crit'); sparks.emit(G.bm[0], 1.9 * m.rig.size, G.bm[1], ['#ffe27a', '#ffffff'], 12, { v: 1, up: .6, g: 0, size: .12, life: .9 }) } }
export const dbg = { post: () => post, seaDraw: () => G.sea?.draw(ren, post, T), info: () => ({ ...ren.info.render, prog: ren.info.programs.length }), spawn: (...a) => spawn(...a), battle: m => battle(m), strike: o => strike(o), self: (...a) => selfAct(...a), hero: () => heroM, fx: () => fx, setZoom: v => { zoom = v }, commit: () => commit(), full: rig => shoot3d(rig, 128, 0, 2.1), scene: () => scene, draw, tick, ren: () => ren, stop: () => cancelAnimationFrame(raf) }
