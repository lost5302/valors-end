// Живые мелочи мира: хмель в таверне, случайные события (белка-воровка, сбежавшая курица, падающая звезда),
// вороньи стайки, которые взлетают от героя, и следы на земле. Всё считается только рядом с героем.
import * as THREE from 'three'
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { creature } from './voxel.js'
import * as SKY from './sky.js'
const bump = (h, k, n = 1) => { if (!h) return; const l = (h.log ||= {}); (l.ev ||= {})[k] = (l.ev[k] || 0) + n }


let E = null // { G, sparks, travel, commit, post }
export const init = o => { E = o }
const rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[(Math.random() * l.length) | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const OUT = loc => ['town', 'forest', 'field', 'garden'].includes(loc)

// ─── Хмель ───
export const DRINKS = [
  { id: 'ale', name: 'Кружка тёмного эля', cost: 4, v: 1, text: 'Борин наливает из левого бочонка. Пена держится, как стража у ворот.', after: 'Тепло пошло от живота к ушам.' },
  { id: 'mead', name: 'Медовуха со старой бортни', cost: 9, v: 1.6, text: 'Мёд, которому сорок лет. Пахнет летом, которого никто не помнит.', after: 'На языке мёд, а в голове чей-то смех. Не ваш.' },
  { id: 'kvass', name: 'Квас Малуши', cost: 2, v: 0, sober: 1.2, text: 'Кислый, холодный, честный. Голову проясняет.', after: 'В голове чуть посветлело.' },
  { id: 'bitter', name: '«Царская горькая»', cost: 22, v: 2.8, text: 'Борин достаёт бутыль из-под стойки и не смотрит вам в глаза. Говорят, её пьют, чтобы забыть. Тут и так все забыли.', after: 'Мир качнулся и решил остаться в таком положении.' },
]
const LV = v => v < .5 ? 0 : v < 1.6 ? 1 : v < 3 ? 2 : v < 4.6 ? 3 : 4
export const LEVEL = ['трезвы', 'навеселе', 'пьяны', 'очень пьяны', 'на ногах не держитесь']
// хмель: +сила, −ловкость и мудрость. До двух кружек ещё помогает в драке, дальше только мешает
export function buzzMods(h) { const b = h?.buzz; if (!b || b.v < .5) return null; const l = LV(b.v); return l === 1 ? { str: 1, wis: -1 } : l === 2 ? { str: 2, dex: -1, wis: -2 } : { str: 2, dex: -3, wis: -3 } }
export const level = h => LV(h?.buzz?.v || 0)
export function drink(h, id) {
  const d = DRINKS.find(x => x.id === id); if (!d) return 'Такого не наливают'; if (h.gold < d.cost) return 'Не хватает монет'; bump(h, 'drink'); bump(h, 'drink_' + id)
  h.gold -= d.cost; const b = (h.buzz ||= { v: 0, t: Date.now() }); b.v = Math.max(0, b.v + d.v - (d.sober || 0)); b.t = Date.now(); sfx(d.v ? 'coin' : 'key'); buzz('soft')
  const l = LV(b.v); toast(`${d.after}${l ? ` Вы ${LEVEL[l]}.` : ''}`, l >= 3 ? 'warn' : 'good'); if (l >= 4) setTimeout(passOut, 3500)
  return null
}
// перебрал: темнота, утро в своей кровати и чуть более лёгкий кошелёк
async function passOut() {
  const h = E?.G.hero; if (!h || LV(h.buzz?.v || 0) < 4 || S.battle) return; bump(h, 'passout'); const lost = Math.min(h.gold, 8 + ((h.lvl * 2) | 0)); h.gold -= lost; h.buzz = { v: 0, t: Date.now() }; h.hang = Date.now() + 120000
  set({ panel: null }); toast('Пол поднимается вам навстречу…', 'warn'); await new Promise(r => setTimeout(r, 900)); await E.travel('in_home', { revive: true })
  toast(`Вы просыпаетесь в своей кровати. Как сюда попали, не помните. В кошельке на ${lost} монет меньше, в голове колокол`, 'warn'); E.commit()
}
// хмель выветривается: одна ступень в полторы минуты
export function sober(h, dt) { const b = h?.buzz; if (!b || b.v <= 0) return; b.v = Math.max(0, b.v - dt / 90); if (b.v <= 0) { h.buzz = null; toast('Хмель выветрился. Голова ясная, ноги свои', 'good') } }
// куда на самом деле идёт пьяный герой: лёгкое кружение и редкий заплёт ногами
let sway = 0, hicT = 8, stumble = 0
export function steer(h, mx, mz, dt, t) {
  const v = h?.buzz?.v || 0; if (v < .5) return [mx, mz]
  const k = clamp(v / 4, .15, 1); if ((hicT -= dt) < 0) { hicT = rnd(6, 16) / (.5 + k); if (Math.random() < .55) { toast(pick(['Ик!', 'Ик…', 'Ик! Простите', 'Ик! Кто это сказал?', 'Ик. Это не я']), ''); sfx('miss') } if (Math.random() < .25 * k) stumble = .5 }
  if (!mx && !mz) return [0, 0]; sway += dt; let a = Math.sin(sway * 1.3) * .55 * k + Math.sin(sway * 3.1) * .18 * k
  if (stumble > 0) { stumble -= dt; a += Math.sin(stumble * 30) * 1.2 }
  const c = Math.cos(a), s = Math.sin(a); return [mx * c - mz * s, mx * s + mz * c]
}
// сколько «качать» картинку: шейдер двоит и плывёт
export const blur = h => clamp(((h?.buzz?.v || 0) - .3) / 3.2, 0, 1.25) + (h?.hang > Date.now() ? .12 : 0)

// ─── Случайные события ───
let next = 70, ev = null
export const reset = () => { if (ev) end(false, true); next = Math.max(next, 40) }
let last = ''
function hud(o) { const k = o ? [o.text, o.left, o.m, o.a].join() : ''; if (k === last) return; last = k; set({ event: o }) }
// сколько белка может унести: чем богаче герой, тем больше, но не дороже пары зелий
export const loot = h => Math.min(h.gold, Math.round(5 + h.gold * .03), 10 + h.lvl * 2)
// метка над беглецом: видна сквозь деревья и дома, на земле светлый круг
let mark = null
function pin(W, t) {
  if (!mark) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#140d10'; x.beginPath(); x.moveTo(6, 6); x.lineTo(58, 6); x.lineTo(58, 42); x.lineTo(42, 42); x.lineTo(32, 60); x.lineTo(22, 42); x.lineTo(6, 42); x.fill(); x.fillStyle = '#fff'; x.fillRect(11, 11, 42, 26); x.fillStyle = '#140d10'; x.fillRect(28, 14, 8, 12); x.fillRect(28, 29, 8, 5)
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, depthWrite: false, transparent: true, fog: false })), g = new THREE.RingGeometry(.6, .82, 28); g.rotateX(-Math.PI / 2); const r = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthTest: false, depthWrite: false, fog: false })); s.renderOrder = r.renderOrder = 50; s.scale.setScalar(1.15); mark = new THREE.Group(); mark.add(s, r); mark.userData = { s, r } }
  if (!ev?.pos) { mark.removeFromParent(); return } if (mark.parent !== W.group) W.group.add(mark); const { s, r } = mark.userData; s.material.color.set(ev.col); r.material.color.set(ev.col); mark.position.set(ev.pos.x, 0, ev.pos.z); s.position.y = 2.1 + Math.abs(Math.sin(t * 4)) * .3; r.scale.setScalar(1 + Math.sin(t * 5) * .12)
}
// точка на картах: [x, z, цвет]
export const spotNow = () => (ev?.pos ? [ev.pos.x, ev.pos.z, ev.col] : null)
function spot(W, x, z, r0, r1) { for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), r = rnd(r0, r1), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!W.blocked(px, pz, .5) && !(W.water?.(px, pz) < -.3)) return [px, pz] } return null }
function end(win, quiet, fight) {
  const o = ev; if (!o) return; ev = null; hud(null); mark?.removeFromParent(); o.cleanup?.(); if (quiet) return
  const h = E.G.hero; if (win) { o.win(h); bump(h, 'ev_' + o.k) } else o.lose(h, fight); E.commit()
}
const EVENTS = {
  // белка тащит кошель: монеты списываем, только если она ушла. Поймали, начался бой или сменилось место — всё цело
  squirrel: { where: ['forest', 'field', 'town', 'garden'], start(h, W) {
    if (h.gold < 12) return null; const p = spot(W, E.G.pos.x, E.G.pos.z, 3.2, 4.2); if (!p) return null; const took = loot(h)
    const q = creature('squirrel'); q.g.scale.setScalar(2.5); q.g.position.set(p[0], 0, p[1]); W.group.add(q.g); let pause = 0, age = 0, drop = 0, ang = Math.atan2(p[1] - E.G.pos.z, p[0] - E.G.pos.x)
    toast("Белка стащила кошелёк!", 'warn'); sfx('hurt')
    return { title: 'Белка-воровка', text: `Отнимите ${took} монет`, left: 45, took, q, pos: q.g.position, col: '#ff9a3a', cleanup: () => q.g.parent?.remove(q.g),
      tick(dt, hp) { const g = q.g.position, dx = g.x - hp.x, dz = g.z - hp.z, d = Math.hypot(dx, dz); age += dt; if (d < 1.3) return true; if (d < 3) pause = 0 // спугнули
        if (pause > 0 || d > 4.7) { pause -= dt; q.face(Math.atan2(-dx, -dz)); q.update(dt, 0); return } // передышка, а далеко не убегает: сидит и дразнит
        const flee = d < 5, sp = flee ? Math.max(3, 5.1 - age * .07) : 1.2; ang += Math.atan2(Math.sin(Math.atan2(dz, dx) - ang), Math.cos(Math.atan2(dz, dx) - ang)) * (flee ? .12 : .02) + Math.sin(age * 4) * .05
        let nx = g.x + Math.cos(ang) * sp * dt, nz = g.z + Math.sin(ang) * sp * dt; if (E.G.W.blocked(nx, nz, .25) || E.G.W.water?.(nx, nz) < -.3) { ang += rnd(1.2, 2.6) * (Math.random() < .5 ? -1 : 1); nx = g.x; nz = g.z }
        g.x = nx; g.z = nz; q.face(Math.atan2(Math.cos(ang), Math.sin(ang))); q.update(dt, sp)
        if (flee && (drop -= dt) < 0) { drop = .16; E.sparks.emit(g.x, .5, g.z, ['#ffd04a', '#fff0a0'], 1, { v: .5, up: 1.4, g: 4, size: .1, life: .9 }) } // из кошелька сыплется блеск
        if (Math.random() < dt * .3 && d > 3) pause = rnd(.6, 1.3) } }
  }, win(h) { h.gold += 6 + h.lvl; sfx('coin'); buzz('good'); E.sparks.emit(E.G.pos.x, .8, E.G.pos.z, ['#ffd04a', '#c8742f'], 26, { v: 2, up: 3, g: 6, size: .08, life: .9 }); toast(`Поймали! Кошелёк цел, а в орехе нашлось ещё ${6 + h.lvl} монет`, 'good') },
    lose(h, fight) { if (fight) { toast('Белка испугалась драки и бросила кошелёк. Все монеты у вас', 'good'); return } const n = Math.min(h.gold, this.took); h.gold -= n; toast(`Белка ушла по веткам и унесла ${n} монет`, 'warn') } },
  // курица Никсы снова сбежала: поймать и отдать
  hen: { where: ['town'], start(h, W) {
    const p = spot(W, E.G.pos.x, E.G.pos.z, 4, 7); if (!p) return null; const q = creature('hen'); q.g.position.set(p[0], 0, p[1]); W.group.add(q.g); let ang = Math.random() * 6.28, flap = 0
    toast('Курица Никсы опять вырвалась! Кто поймает, тому серебро', 'warn')
    return { title: 'Сбежавшая курица', text: 'Поймайте курицу Никсы', left: 50, q, pos: q.g.position, col: '#ffe08a', cleanup: () => q.g.parent?.remove(q.g),
      tick(dt, hp) { const g = q.g.position, dx = g.x - hp.x, dz = g.z - hp.z, d = Math.hypot(dx, dz); if (d < 1.1) return true
        const flee = d < 5, sp = flee ? 4.7 : .9; if (flee) ang += (Math.atan2(dz, dx) - ang) * .2; ang += Math.sin(performance.now() / 180) * .2
        if (flee && Math.random() < dt * .8) { flap = .35; sfx('miss') } g.y = flap > 0 ? Math.sin((flap -= dt) / .35 * Math.PI) * .7 : 0
        let nx = g.x + Math.cos(ang) * sp * dt, nz = g.z + Math.sin(ang) * sp * dt; if (E.G.W.blocked(nx, nz, .25)) { ang += 2.2; nx = g.x; nz = g.z } g.x = nx; g.z = nz; q.face(Math.atan2(Math.cos(ang), Math.sin(ang))); q.update(dt, sp)
        if (flap > 0 && Math.random() < .3) E.sparks.emit(g.x, .4, g.z, ['#efe6d2'], 1, { v: 1, up: 1, g: 2, size: .06, life: .8 }) } }
  }, win(h) { const g = 20 + h.lvl * 4; h.gold += g; h.pots.hp++; sfx('coin'); buzz('good'); toast(`Курица в руках! Никса кричит с крыльца: «Неси сюда, герой!» Держите ${g} монет и свежее яйцо (зелье здоровья)`, 'good') },
    lose() { toast('Курица забралась на крышу пекарни и смотрит оттуда с презрением', '') } },
  // падающая звезда: успеть к месту, пока не погасла
  star: { where: ['town', 'forest', 'field', 'garden'], night: 1, start(h, W) {
    const p = spot(W, E.G.pos.x, E.G.pos.z, 14, 26); if (!p) return null; const grp = new THREE.Group(), core = new THREE.Mesh(new THREE.OctahedronGeometry(.32), new THREE.MeshBasicMaterial({ color: '#fff6c8' })), beam = new THREE.Mesh(new THREE.CylinderGeometry(.12, .5, 30, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide }))
    beam.position.y = 15; grp.add(core, beam); grp.position.set(p[0], 0, p[1]); W.group.add(grp); let fall = 1.4; sfx('warp')
    toast('С неба сорвалась звезда и упала где-то рядом! Ищите столб света', 'good')
    return { title: 'Падающая звезда', text: 'Добегите до упавшей звезды', left: 40, cleanup: () => grp.parent?.remove(grp),
      tick(dt, hp, t) { if (fall > 0) { fall -= dt; core.position.y = fall * 22; core.position.x = -fall * 9; if (fall <= 0) { sfx('door'); E.sparks.emit(p[0], .4, p[1], ['#fff6c8', '#ffd04a', '#8fe0ff'], 60, { v: 4, up: 5, g: 4, size: .12, life: 1.3 }) } return }
        core.position.set(0, .5 + Math.sin(t * 3) * .12, 0); core.rotation.y += dt * 2; beam.material.opacity = .22 + Math.sin(t * 5) * .08; if (Math.random() < dt * 10) E.sparks.emit(p[0], .4, p[1], ['#fff6c8', '#ffe08a'], 1, { v: .6, up: 2, g: -.5, size: .06, life: 1.4 })
        if (Math.hypot(p[0] - hp.x, p[1] - hp.z) < 1.4) return true } }
  }, win(h) { const xp = 20 + h.lvl * 18, g = 10 + h.lvl * 3; h.xp = (h.xp || 0) + xp; h.gold += g; sfx('level'); buzz('good'); toast(`Звезда ещё тёплая. Вы держите в ладонях звёздную пыль: +${xp} опыта и ${g} монет. Ильмар бы обзавидовался`, 'good') },
    lose() { toast('Звезда погасла, не дождавшись вас. Остался только запах грозы', '') } },
  // светлячки: ночной рой, собрать восемь — фонарь-банка светит до рассвета героя (десять минут)
  fireflies: { where: ['forest', 'field', 'town', 'garden'], night: 1, start(h, W) {
    const p = spot(W, E.G.pos.x, E.G.pos.z, 3.5, 6); if (!p) return null; const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#d8ff6a', transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }), halo = new THREE.MeshBasicMaterial({ color: '#b8ff4a', transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false }), g1 = new THREE.SphereGeometry(.07, 6, 4), g2 = new THREE.SphereGeometry(.42, 8, 6)
    const flies = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Group(); m.add(new THREE.Mesh(g1, mat), new THREE.Mesh(g2, halo)); grp.add(m); return { m, a: Math.random() * 6.28, r: rnd(.6, 3.2), y: rnd(.5, 1.8), s: rnd(.4, 1.1), ph: Math.random() * 6, cx: p[0] + rnd(-1, 1), cz: p[1] + rnd(-1, 1), got: 0 } })
    W.group.add(grp); let n = 0; toast('В темноте зажглись светлячки. Соберите восемь в банку!', 'good')
    return { title: 'Светлячки', text: 'Соберите 8 светлячков: 0', left: 60, cleanup: () => grp.parent?.remove(grp),
      tick(dt, hp, t) { for (const f of flies) { if (f.got) { f.m.position.lerp(new THREE.Vector3(hp.x, 1.2, hp.z), .25); f.m.scale.multiplyScalar(.9); continue } f.a += f.s * dt; const d = Math.hypot(f.m.position.x - hp.x, f.m.position.z - hp.z); if (d < 2.4) { f.cx += (f.m.position.x - hp.x) * dt * .5; f.cz += (f.m.position.z - hp.z) * dt * .5 }
        f.m.position.set(f.cx + Math.cos(f.a) * f.r, f.y + Math.sin(t * 2 + f.ph) * .3, f.cz + Math.sin(f.a * 1.3) * f.r); const tw = .6 + Math.sin(t * 7 + f.ph) * .4; f.m.scale.setScalar(tw); if (d < 1.15) { f.got = 1; n++; this.text = `Соберите 8 светлячков: ${n}`; sfx('nib'); E.sparks.emit(f.m.position.x, f.m.position.y, f.m.position.z, ['#d8ff6a', '#ffffff'], 6, { v: 1, up: 1, g: -1, size: .05, life: .7 }) } }
        if (n >= 8) return true } }
  }, win(h) { h.lantern = Date.now() + 600000; const xp = 15 + h.lvl * 10; h.xp = (h.xp || 0) + xp; sfx('level'); buzz('good'); toast(`Банка светлячков у пояса! Десять минут она светит вам в темноте. +${xp} опыта`, 'good') },
    lose() { toast('Светлячки разлетелись. Ночь снова тёмная', '') } },
}
export function events(dt, t, free) {
  const G = E?.G, W = G?.W; if (!W || !G.hero) return
  if (ev) { if (!free && !S.battle) return; if (S.battle) { end(false, false, true); return } ev.left -= dt; { const p = ev.pos, x = p && p.x - G.pos.x, z = p && p.z - G.pos.z; hud({ title: ev.title, text: ev.text, left: Math.ceil(ev.left), m: p && Math.round(Math.hypot(x, z)), a: p && Math.round(Math.atan2(x, -z) * 57.3 / 10) * 10 }) } pin(W, t); const won = ev.tick(dt, G.pos, t); if (won) end(true); else if (ev.left <= 0) end(false); return }
  if (!free || !OUT(S.loc) || S.cine || S.panel) return; if ((next -= dt) > 0) return; next = rnd(150, 300)
  const night = SKY.isNight(), l = Object.entries(EVENTS).filter(([, e]) => e.where.includes(S.loc) && (!e.night || night)); if (!l.length) return
  const [k, e] = pick(l), o = e.start(G.hero, W); if (!o) { next = 20; return } ev = { ...o, k, win: e.win.bind(o), lose: e.lose.bind(o) }; E.commit()
}
export const debug = k => { const e = EVENTS[k], o = e?.start(E.G.hero, E.G.W); if (!o) return false; ev = { ...o, k, win: e.win.bind(o), lose: e.lose.bind(o) }; return true }
export const current = () => ev

// ─── Вороньи стайки: клюют на земле и разлетаются, когда герой подходит ───
const birdGeo = (() => { const b = new THREE.BoxGeometry(.22, .14, .32), h = new THREE.BoxGeometry(.12, .12, .12), w = new THREE.BoxGeometry(.3, .03, .16); return { b, h, w } })()
const birdMat = new THREE.MeshLambertMaterial({ color: '#1e1c24' }), beakMat = new THREE.MeshLambertMaterial({ color: '#3a3020' })
function bird() { const g = new THREE.Group(), body = new THREE.Mesh(birdGeo.b, birdMat), head = new THREE.Mesh(birdGeo.h, birdMat), beak = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .1), beakMat), L = new THREE.Mesh(birdGeo.w, birdMat), R = new THREE.Mesh(birdGeo.w, birdMat); body.position.y = .14; head.position.set(0, .26, .17); beak.position.set(0, .25, .27); L.position.set(-.16, .18, 0); R.position.set(.16, .18, 0); g.add(body, head, beak, L, R); g.scale.setScalar(1.15); return { g, L, R, head } }
export let murka = null
export function decorate(W, loc) {
  if (loc === 'town') { const cat = murka = creature('cat'); cat.g.position.set(2.7, 0, 32.6); cat.g.rotation.y = -.6; W.group.add(cat.g); W.anim.push((t, dt) => cat.update(dt, 0)); W.labels.push({ x: 2.7, y: 1.2, z: 32.6, text: 'Мурка', kind: 'npc' }); W.triggers.push({ x: 2.7, z: 33.4, r: .9, panel: 'cat' }, { x: 0, z: 37.6, r: .9, panel: 'wish' }); W.labels.push({ x: 0, y: 2.2, z: 35, text: 'Фонтан желаний', kind: 'npc' }) }
  if (!OUT(loc) || loc === 'garden') return; const G = E.G, flocks = []
  const n = loc === 'field' ? 4 : 3; for (let f = 0; f < n; f++) { let c = null; for (let i = 0; i < 30 && !c; i++) { const x = rnd(-50, 50), z = rnd(-40, 50); if (!W.blocked(x, z, 1.5) && !(W.water?.(x, z) < -.2)) c = [x, z] } if (!c) continue
    const birds = []; for (let i = 0; i < 5 + ((Math.random() * 4) | 0); i++) { const b = bird(), a = Math.random() * 6.28, r = Math.random() * 1.6; b.x = c[0] + Math.cos(a) * r; b.z = c[1] + Math.sin(a) * r; b.g.position.set(b.x, 0, b.z); b.g.rotation.y = Math.random() * 6.28; b.ph = Math.random() * 6; b.st = 0; W.add(b.g, b.x, 0, b.z); birds.push(b) }
    flocks.push({ c, birds, st: 'sit', t: 0 }) }
  W.anim.push((t, dt, h) => { if (!h) return; for (const F of flocks) { const near = Math.hypot(h.x - F.c[0], h.z - F.c[1])
    if (F.st === 'sit') { if (near > 30) continue; if (near < 4.5 && free()) { F.st = 'fly'; F.t = 0; F.dir = Math.atan2(F.c[1] - h.z, F.c[0] - h.x); sfx('miss'); for (const b of F.birds) { b.vy = rnd(4, 6.5); b.va = F.dir + rnd(-.7, .7); b.vs = rnd(5, 8) } }
      for (const b of F.birds) { b.ph += dt; const hop = Math.max(0, Math.sin(b.ph * 2.3)) > .97; b.head.rotation.x = Math.sin(b.ph * 7) > .6 ? .8 : 0; if (hop) { b.g.position.y = .08; b.g.rotation.y += rnd(-.5, .5) } else b.g.position.y = 0; b.L.rotation.z = b.R.rotation.z = 0 } }
    else if (F.st === 'fly') { F.t += dt; for (const b of F.birds) { const p = b.g.position; p.x += Math.cos(b.va) * b.vs * dt; p.z += Math.sin(b.va) * b.vs * dt; p.y += b.vy * dt; b.vy = Math.max(1.2, b.vy - dt * 2); b.g.rotation.y = Math.atan2(Math.cos(b.va), Math.sin(b.va)); const f = Math.sin(t * 22 + b.ph) * .9; b.L.rotation.z = f; b.R.rotation.z = -f; b.head.rotation.x = 0 }
      if (F.t > 6) { F.st = 'away'; F.t = 0; for (const b of F.birds) b.g.visible = false } }
    else if (F.st === 'away') { F.t += dt; if (F.t > 25 && near > 14) { F.st = 'sit'; for (const b of F.birds) { b.g.visible = true; b.g.position.set(b.x, 0, b.z) } } } } })
  // следы героя на мягкой земле: тают через десяток секунд
  const geo = new THREE.PlaneGeometry(.16, .26); geo.rotateX(-Math.PI / 2); const pool = []; for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: loc === 'town' ? '#b8a888' : '#1e1a10', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; W.group.add(m); pool.push({ m, life: 0 }) }
  let lx = G.pos.x, lz = G.pos.z, side = 1, k = 0
  W.anim.push((t, dt) => { const x = G.pos.x, z = G.pos.z, d = Math.hypot(x - lx, z - lz); if (d > 3) { lx = x; lz = z } else if (d > .62 && !S.battle && !(W.water?.(x, z) < .05)) { const a = Math.atan2(x - lx, z - lz), f = pool[k = (k + 1) % pool.length]; side = -side; f.m.position.set(x + Math.cos(a) * .11 * side, .03, z - Math.sin(a) * .11 * side); f.m.rotation.y = a; f.life = 1; f.m.visible = true; lx = x; lz = z }
    for (const f of pool) if (f.life > 0) { f.life -= dt / 11; f.m.material.opacity = Math.max(0, f.life) * (loc === 'town' ? .22 : .34); if (f.life <= 0) f.m.visible = false } })
}
const free = () => !S.battle && !S.cine

// ─── Погода: дождь с брызгами и громом, свет от фонаря героя ночью ───
export const wxl = { h: 1, s: 1, fn: 1, ff: 1 }
let rain = null, wx = { st: 'clear', t: rnd(150, 260), k: 0, flash: 0, next: 9, loc: null }, base = null, lamp = null
// Погода у каждого места своя. P — текущие значения, к которым плавно подтягиваемся
export const WX = {
  clear: { name: 'Ясно', rain: 0, snow: 0, mist: 0, light: 1, beams: 1, wind: 1, ash: 0, spores: 0 },
  cloudy: { name: 'Пасмурно', msg: 'Небо затянуло тучами', rain: 0, snow: 0, mist: .12, light: .78, beams: .15, wind: 1.4, ash: 0, spores: 0 },
  rain: { name: 'Дождь', msg: 'Пошёл дождь. Камни заблестели', rain: 1, snow: 0, mist: 0, light: .88, beams: 0, wind: 1.6, ash: 0, spores: 0 },
  storm: { name: 'Гроза', msg: 'Надвигается гроза', rain: 1.5, snow: 0, mist: 0, light: .72, beams: 0, wind: 2.8, ash: 0, spores: 0, thunder: 1 },
  snow: { name: 'Снегопад', msg: 'Пошёл снег. Всё вокруг белеет', rain: 0, snow: 1, mist: .2, light: .92, beams: .25, wind: 1.2, ash: 0, spores: 0 },
  fog: { name: 'Туман', msg: 'Опустился туман', rain: 0, snow: 0, mist: .7, light: .94, beams: .9, wind: .5, ash: 0, spores: 0 },
  wind: { name: 'Ветер', msg: 'Поднялся ветер, летят листья', rain: 0, snow: 0, mist: 0, light: .95, beams: .6, wind: 3.4, ash: 0, spores: 0, leaves: 1 },
  ash: { name: 'Пепельная буря', msg: 'С Поля несёт пепел и искры', rain: 0, snow: 0, mist: .35, light: .7, beams: .4, wind: 2.2, ash: 1, spores: 0 },
  bloom: { name: 'Цветение', msg: 'Сад зацвёл: в воздухе светится пыльца', rain: 0, snow: 0, mist: .1, light: 1.05, beams: 1, wind: .8, ash: 0, spores: 1 },
  seafog: { name: 'Морской туман', msg: 'С моря пришёл туман', rain: 0, snow: 0, mist: .6, light: .92, beams: .5, wind: 1, ash: 0, spores: 0 }
}
const BY = { town: [['clear', 4], ['cloudy', 2], ['rain', 2], ['snow', 3], ['fog', 1], ['storm', 1]], forest: [['clear', 3], ['rain', 2], ['storm', 1], ['fog', 2], ['snow', 2], ['wind', 2]], field: [['clear', 2], ['ash', 3], ['storm', 2], ['fog', 1], ['wind', 1]], garden: [['clear', 3], ['rain', 2], ['bloom', 3], ['fog', 2]], port: [['clear', 3], ['seafog', 2], ['storm', 2], ['rain', 2]] }
export const wxP = { ...WX.clear }
export const weatherNow = () => wx.st
export const wet = () => Math.min(1, wxP.rain)
let snowAcc = 0
export const snowy = () => snowAcc
function pickWx(loc) { const L = BY[loc] || BY.town, tot = L.reduce((a, q) => a + q[1], 0); let r = Math.random() * tot; for (const [k, w] of L) if ((r -= w) < 0) return k; return 'clear' }
export function setWx(k, quiet) { if (!WX[k]) return; const was = wx.st; wx.st = k; wx.t = k === 'clear' ? rnd(170, 300) : rnd(130, 240); if (!quiet && was !== k && WX[k].msg && OUT(S.loc)) toast(WX[k].msg, ''); if (OUT(S.loc) && k !== 'clear') bump(E?.G?.hero, 'wx_' + k) }
export function forceWx(k) { setWx(k, true); for (const q in WX[k]) if (typeof WX[k][q] === 'number') wxP[q] = WX[k][q]; for (const q in wxP) if (!(q in WX[k]) && typeof wxP[q] === 'number') wxP[q] = 0; snowAcc = k === 'snow' ? 1 : 0 }
export function setRain(on) { setWx(on ? 'rain' : 'clear', true) }
function makeRain() {
  const N = 900, geo = new THREE.BoxGeometry(.018, .55, .018), mat = new THREE.MeshBasicMaterial({ color: '#b8c8e0', transparent: true, opacity: .42, depthWrite: false }), im = new THREE.InstancedMesh(geo, mat, N); im.frustumCulled = false
  const P = Array.from({ length: N }, () => ({ x: rnd(-20, 20), y: rnd(0, 16), z: rnd(-20, 20), v: rnd(17, 23) }))
  const rg = new THREE.RingGeometry(.05, .1, 12); rg.rotateX(-Math.PI / 2); const rings = Array.from({ length: 70 }, () => { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; return { m, k: 1 } })
  return { im, P, rings, ri: 0, o: new THREE.Object3D() }
}
// Молния: яркость считается от времени удара и прибавляется только на время отрисовки (engine.draw).
// К самим источникам света её не прибавляем: иначе она копится с каждым кадром и остаётся насовсем.
export const strike = () => { wx.flash = performance.now() }
export function flash() { const t = (performance.now() - wx.flash) / 1000; return !wx.flash || t > .5 ? 0 : t < .09 ? 1 : t < .15 ? .3 : t < .22 ? .75 : .75 * (1 - (t - .22) / .28) }
export function weather(dt, t) {
  const G = E?.G, W = G?.W; if (!W || !E.hemi) return; const out = (OUT(S.loc) || S.loc === 'port') && !W.inside
  if (wx.loc !== S.loc) { const first = !wx.loc; wx.loc = S.loc; if (BY[S.loc] && !(BY[S.loc].some(q => q[0] === wx.st))) setWx(first ? 'clear' : pickWx(S.loc), true) }
  if ((wx.t -= dt) < 0) setWx(wx.st === 'clear' ? pickWx(S.loc) : Math.random() < .55 ? 'clear' : pickWx(S.loc))
  const tg = out ? WX[wx.st] : WX.clear, kk = Math.min(1, dt * .25); for (const q in wxP) if (typeof wxP[q] === 'number') wxP[q] += ((tg[q] || 0) - wxP[q]) * kk
  if (!out) { wxP.mist = 0 } snowAcc += ((out && wxP.snow > .3 ? 1 : 0) - snowAcc) * Math.min(1, dt * (wxP.snow > .3 ? .02 : .012))
  wx.k = Math.min(1.5, wxP.rain); const thunder = out ? (WX[wx.st].thunder || (wx.st === 'rain' ? .25 : 0)) : 0
  if (base?.W !== W) { base = { W, hemi: E.hemi.intensity, sun: E.sun.intensity, fog: W.fog ? [...W.fog] : null } }
  // свет: в дождь тускнеет, вспышка молнии
  if (thunder > 0 && wx.k > .3) { if ((wx.next -= dt) < 0) { wx.next = rnd(6, 26) / thunder; if (Math.random() < .5 + thunder * .4) { strike(); setTimeout(() => sfx('thunder'), rnd(300, 1400)) } } }
  wxl.h = .3 + .7 * wxP.light; wxl.s = Math.max(.25, wxP.light * 1.6 - .6) * (1 - wxP.mist * .25)
  wxl.fn = Math.max(.6, 1 - wx.k * .1 - wxP.mist * .22 - wxP.snow * .1 - wxP.ash * .12); wxl.ff = Math.max(.72, 1 - wx.k * .08 - wxP.mist * .16 - wxP.snow * .08 - wxP.ash * .1)
  if (wx.k > .02 && out) { if (!rain) rain = makeRain(); if (rain.im.parent !== E.scene) { E.scene.add(rain.im); for (const r of rain.rings) E.scene.add(r.m) } rain.im.visible = true; rain.im.material.opacity = .3 * Math.min(1, wx.k)
    const cx = G.pos.x, cz = G.pos.z, o = rain.o; let shown = Math.floor(rain.P.length * Math.min(1, wx.k / 1.5 + .2)); const slant = .08 + wxP.wind * .05
    for (let i = 0; i < rain.P.length; i++) { const p = rain.P[i]; p.y -= p.v * dt; if (p.y < 0) { if (i < shown && Math.random() < .25 && !W.inside) { const r = rain.rings[rain.ri = (rain.ri + 1) % rain.rings.length]; r.m.position.set(cx + p.x, .04, cz + p.z); r.k = 0; r.m.visible = true } p.y = 16 + Math.random() * 3; p.x = rnd(-20, 20); p.z = rnd(-20, 20) } o.position.set(cx + p.x, i < shown ? p.y : -50, cz + p.z); o.rotation.set(slant, 0, slant * .6); o.updateMatrix(); rain.im.setMatrixAt(i, o.matrix) } rain.im.instanceMatrix.needsUpdate = true
    for (const r of rain.rings) if (r.k < 1) { r.k += dt * 2.2; r.m.scale.setScalar(1 + r.k * 4); r.m.material.opacity = (1 - r.k) * .5 * wx.k; if (r.k >= 1) r.m.visible = false } }
  else if (rain) { rain.im.visible = false; for (const r of rain.rings) r.m.visible = false }
  // фонарь героя: ночью на улице тёплый круг света, банка светлячков — ярче и зеленее
  const h = G.hero, night = SKY.night(), jar = h?.lantern > Date.now()
  if (!lamp) { lamp = new THREE.PointLight('#ffc070', 0, 11, 1.6); E.scene.add(lamp) } if (lamp.parent !== E.scene) E.scene.add(lamp)
  const want2 = (out || W.wild) && !W.inside ? (jar ? 3.6 : night > .45 ? 1.5 * night : 0) : 0; lamp.intensity += (want2 - lamp.intensity) * Math.min(1, dt * 2) ; lamp.color.set(jar ? '#c8ff7a' : '#ffc070'); lamp.distance = jar ? 16 : 11
  lamp.position.set(G.pos.x + .4, 1.9 + Math.sin(t * 2.1) * .04, G.pos.z + .3); lamp.intensity *= 1 + Math.sin(t * 9) * .03
}
