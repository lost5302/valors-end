// Поход: сборы у входа, переход между ярусами, ловушки, встречи, сцены. Движок вызывает отсюда всё, что касается второй земли.
import { S, set, toast, flushToasts } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from './engine.js'
import * as R from './rules.js'
import * as TL from './tales.js'
import * as J from './journal.js'
import * as L from './loot.js'
import { ME } from './arena.js'
import { DELVES, DEEP } from './delve.js'
import { EGGS } from './fieldtales.js'
import { heroRig } from './voxel.js'
import { haunt } from './folk.js'
import { THEME_IDS } from './themes.js'
import * as SC from './scenes.js'
import * as PT from './party.js'
import { GARDEN_EGGS } from './serpents.js'
import { SIGHT } from './kindle.js'
import { PORT_EGGS } from '../sea/porttales.js'
import { ISLE_EGGS } from '../sea/seatales.js'
const wait = ms => E.wait(ms), any = a => a[(Math.random() * a.length) | 0], seen = k => { const h = G.hero, q = (h.seen ||= []); if (q.includes(k)) return true; q.push(k); return false }
const s = (say, who = '', o = {}) => ({ say, who, ...o })

// ─── Сцены ───
let next = null, skip = false
export const cineTap = () => { next?.() }
export const cineSkip = () => { skip = true; next?.() }
export async function scene(list, o = {}) {
  if (S.cine || !list.length) return; skip = false; G.keys.clear(); G.pad.x = G.pad.z = 0; const keep = { x: G.pos.x, z: G.pos.z }; set({ cine: { n: list.length, i: 0 }, panel: null, near: null })
  let ghost = null
  for (let i = 0; i < list.length; i++) {
    const c = list[i], at = c.at || o.at || keep; E.look({ x: at.x, z: at.z, d: (c.d || 20) * (o.mob ? 1 + Math.max(0, o.mob.rig.size - 1) * .5 : 1), p: c.p || (o.mob ? 33 : 40), h: c.h ?? (o.mob ? o.mob.rig.size * 1.1 - .4 : .5), t: skip ? 0 : c.t ?? 800 })
    if ((c.tsar || c.boy) && !ghost && G.W) { const r = heroRig('human', 'folk', c.boy ? { kid: 1, messy: 1, hair: '#c8602a', cloak: '#7a6a4a', tint: '#e0a53c', nowep: 1 } : { hair: '#dcdce4', long: 1, cloak: '#34343e', robe: '#2a2a32', tint: '#c8c8d0', nowep: 1 }); haunt(r.g); r.g.scale.setScalar(c.boy ? 1 : 1.35); r.g.position.set(at.x, 0, at.z); r.yaw = r.yawT = Math.PI; G.W.group.add(r.g); ghost = r; sfx('warp') }
    if (c.gone && ghost) { ghost.g.parent?.remove(ghost.g); sfx('miss') }
    if (c.quake) { E.shake(1); sfx('door') } if (c.roar) { o.mob?.rig.play('roar', .8); E.shake(.5); sfx('hurt') } if (c.fly) o.fly?.()
    if (skip) continue
    set({ cine: { n: list.length, i, say: c.say, who: c.who, title: c.title, sub: c.sub } }); await new Promise(r => { const t = setTimeout(r, G.fast ? 5 : c.hold || (c.title ? 3000 : 1500 + (c.say || '').length * 62)); next = () => { clearTimeout(t); r() } }); next = null
  }
  if (ghost) ghost.g.parent?.remove(ghost.g)
  E.look(null); set({ cine: null }); flushToasts(); for (const m of G.mobs) m.calm = Math.max(m.calm, 1.2)
}

// ─── Сборы у входа: кто рядом и готов ───
export const lobby = d => [...G.peers.values()].map(e => e.p).filter(p => p.lb?.[0] === d)
export function openPrep(d) { G.lb = [d, 0]; sent = 0 }
export function closePrep() { if (!S.run) G.lb = null; sent = 0 }
export function ready(d, on) { G.lb = [d, on ? 1 : 0]; sfx(on ? 'key' : 'miss') }
let sent = 0
// вызывается дважды в секунду: если все у входа готовы, старший по номеру подаёт знак
export function watch(d, kit) {
  if (S.loc === 'dungeon') return mates(); if (!G.lb || S.panel?.id !== 'prep' || !G.lb[1] || sent) return
  const l = lobby(d), call = l.find(p => p.lb[2] && Array.isArray(p.lb[3]) && p.lb[3].includes(ME)); if (call) { sent = 1; return void enter(d, kit, { seed: call.lb[2], party: 1 }) }
  if (!l.length || l.some(p => !p.lb[1] || p.lb[2]) || l.some(p => p.i < ME)) return
  const seed = (Math.random() * 1e9) | 0 || 7; sent = 1; G.lb = [d, 1, seed, l.map(p => p.i).slice(0, 6)]; set({ panel: { ...S.panel, go: 1 } }); setTimeout(() => S.panel?.id === 'prep' && enter(d, kit, { seed, party: 1 }), G.fast ? 400 : 1600)
}
// в общем походе найденный другом ключ открывает дверь и вам
function mates() { if (!G.run?.party) return; for (const e of G.peers.values()) if (e.p.dk && S.dungeon && !S.dungeon.key) { G.W.takeKey(); set({ dungeon: { ...S.dungeon, key: true } }); sfx('key'); toast(`${e.p.n} нашёл ключ. Дверь откроется и вам`, 'good', 'key') } }
export async function enter(d, kit, o = {}) {
  const h = G.hero; const solo = !o.party; if (PT.on()) o.party = 1 // в группе поход всегда общий: друзья смогут войти следом
  G.run = { id: d, floor: o.floor || 1, seed: o.seed || (Math.random() * 1e9) | 0 || 5, kit, party: !!o.party, kd: [...(o.kd || [])] }; if (!solo) J.stat(h, 'party')
  G.theme = d === 'forest' && o.party ? THEME_IDS[G.run.seed % THEME_IDS.length] : undefined; set({ panel: null }); if (kit === 'ration') feed(0); await E.travel('dungeon'); for (const k of o.kd || []) { const m = G.mobs.find(q => q.k === k); if (m) E.drop(m) } if (o.kd?.includes(99)) { G.W.openDoor(); G.W.openExit(); set({ dungeon: { ...S.dungeon, key: true, door: true, boss: true } }) }
}
export const runKey = () => (S.loc === 'dungeon' && G.run?.party ? G.run.seed + '_' + G.run.floor : 0)
function feed(say = 1) { const h = G.hero, d = R.derive(h); h.hp = d.hp; h.mp = d.mp; if (say) toast('Привал: паёк вернул силы', 'good', 'meat') }
// ярус загружен
export async function arrived() {
  const r = G.run, W = G.W, h = G.hero, D = DELVES[r?.id]; if (!D) return; const t = W.theme; set({ zone: { n: W.Q.name, sub: W.Q.hint, id: t, t: Date.now() } })
  if (r.floor > 1) { if (r.kit === 'ration') feed(); E.note(TL.bump(h, 'floor:' + r.floor), 1) } if (r.floor === 3) J.stat(h, 'deep3')
  if (r.kit === 'torch' && r.floor === 1) toast('Факел следопыта показывает ловушки', 'good', 'w_torch')
  if (!seen('in:' + t)) { await wait(500); await scene(SC.ARRIVE[t]) } else if (D.floors.length > 1) toast(`Ярус ${r.floor} из ${D.floors.length}`)
  E.commit()
}
export async function down() { if (G.going) return; G.going = 1; G.run.floor++; G.run.kd = []; sfx('door'); await E.travel('dungeon'); G.going = 0 }
export const leave = () => { set({ panel: null }); E.travel(G.run?.id === 'forest' || !G.run ? 'forest' : 'field') }

// ─── События яруса ───
export async function onKey() {
  const K = SC.KEYED[G.W.theme]; if (!K || !G.W.delve) return; const L0 = G.W.lights.map(l => l.power); if (K.quake) { E.shake(1.2); sfx('door'); buzz('heavy') } if (K.dark) G.W.lights.forEach(l => (l.power *= .12)); if (!seen('key:' + G.W.theme)) await scene(K.list.map(x => ({ ...x, d: 19 }))); else toast(`${K.list[1].who}: ${K.list[1].say}`)
  if (K.dark) setTimeout(() => G.W.lights.forEach((l, i) => L0[i] && (l.power = L0[i])), 1800)
}
export async function onDoor() {
  const W = G.W; if (!W.delve) return; const m = G.mobs.find(q => q.lord), at = { x: W.bossPos[0], z: W.bossPos[1] + (m ? 0 : -2) }
  if (!m) { const c = W.bossPos; W.openExit(); set({ dungeon: { ...S.dungeon, boss: true } }); if (!seen('empty:' + W.theme)) await scene(SC.EMPTY[W.theme] || [], { at }); else toast('Путь вниз свободен', 'good'); feed(0); toast('Тихое место: вы перевели дух', 'good', 'heart'); E.commit(); void c; return }
  m.calm = 3; const l = SC.MEET[m.kind]; await scene(seen('meet:' + m.kind) ? l.slice(-1) : l, { at, mob: m })
  // Азарг: можно выслушать, а можно сразу драться. Выслушавший получает осколок из лап дракона
  if (m.kind === 'dragon' && !G.hero.azarg) { m.calm = 999; const c = await choose('Азарг, последний дракон', 'Цепи натянуты. Дракон ждёт вашего ответа и не двигается.', [['listen', 'Выслушать дракона'], ['fight', 'Драться']]); G.hero.azarg = c; if (c === 'listen') { await scene(SC.LISTEN, { at, mob: m }); giveShard('dragon') } m.calm = 3; E.commit() }
}
// ─── Сон после гибели: храбрость нельзя убить, её можно только напугать. Она возвращается в кровать Ерёмы ───
const DREAM = ['Не бойся. Я пришёл не за тобой. Я пришёл проверить, спишь ли ты.', 'Трон тёплый. Всегда тёплый. Как будто кто-то только что встал.', 'Спи. Тебе не обязательно просыпаться. Мне было бы спокойнее.', 'Я двадцать лет не видел своей тени. Скажи, она была красивая?', 'Ты упал. Я тоже когда-то падал. Потом перестал. Это хуже, мальчик. Поверь.', 'Сорок тысяч человек смотрели на меня и забыли. А ты смотришь и помнишь. Зачем?']
const DREAM2 = ['Ты думаешь, я украл у вас храбрость? Нет. Я её отпустил. Ты — то, что я отпустил.', 'Храбрость нельзя убить. Её можно только напугать. Видишь? Ты опять в моей кровати.', 'Она спросила тебя: кто внутри? А меня никто не спрашивал. Я сам ответил: никого.']
export async function dream() {
  const h = G.hero; if (!h || S.loc !== 'in_home') return; const late = !!h.garden?.end, L = late ? [...DREAM, ...DREAM2] : DREAM, line = L[(h.deaths || 1) % L.length], at = { x: G.pos.x, z: G.pos.z }
  await wait(300); await scene([s('Темнота. В ней кто-то стоит. Высокий, в дорожном плаще. Без тени.', '', { at, d: 9, p: 50, t: 0, tsar: 1 }), s(line, 'Голос без тени', { at, d: 8, p: 48, t: 900 }), s(`Вы просыпаетесь в своей кровати. Буква «Е» на спинке, тот же скрип половиц.${h.deaths > 1 ? ' Кто-то за окном считает вслух.' : ''}`, '', { at, d: 10, p: 46, t: 900, gone: 1 })])
}
// выбор посреди сцены: панель с вариантами, ответ приходит обещанием; закрыли крестиком — последний вариант
export const choose = (title, text, opts) => new Promise(res => { let done = false; const fin = k => { if (done) return; done = true; clearInterval(w); res(k) }, w = setInterval(() => { if (S.panel?.id !== 'choose') fin(opts.at(-1)[0]) }, 300); set({ panel: { id: 'choose', title, text, opts, res: fin } }) })
export function giveShard(k) { const n = TL.shard(G.hero, k); if (n) { sfx('level'); toast(`Осколок Последней Доблести: ${n} из 6. Его отдал ${TL.SHARDS[k]}`, 'good', 'star') } E.commit(); return n }
// старший яруса повержен, но не босс
export function miniDown(m) { G.W.openExit(); set({ dungeon: { ...S.dungeon, boss: true } }); void m }
// сцена после победы над хозяином; дракон не умирает, а улетает
export async function farewell(m) {
  const l = SC.FELL[m.kind]; if (!l || !G.W.delve) return; const p = m.g.position, at = { x: p.x, z: p.z }
  const fly = () => { const r = m.rig; r.act?.end?.(); r.act = null; r.play('roar', .7); r.up = 1; let y = 0, v = 0; const f = (t, dt) => { if (y > 22) { m.g.visible = false; return } v += dt * 5; y += v * dt; p.y = y; m.g.visible = true; r.update(dt, 3); G.W.emit?.(p.x + (Math.random() - .5) * 4, Math.max(.2, y - 1), p.z, ['#ffb04a', '#ffe08a', '#ff7a2e'], 3, { v: 1.4, up: -1, size: .16, life: 1 }) }; G.W.anim.push(f); sfx('warp'); E.shake(1.2) }
  m.g.visible = true; const first = !seen('fell:' + m.kind), had = G.hero.shards?.includes(m.kind), L = had ? l.filter(q => !/осколок/i.test(q.say)) : l; await scene(first ? L : L.slice(-1), { at, mob: m, fly }); if (m.kind === 'baron' || m.kind === 'dragon') giveShard(m.kind); if (m.kind === 'dragon') { if (skip) fly(); await wait(1500) } m.g.visible = false; p.y = 0
}
// ─── Ловушки ───
let hurtT = 0
export function traps(T) {
  const q = G.W.trapAt?.(G.pos.x, G.pos.z); if (!q || T < hurtT) return; hurtT = T + 1.1; const h = G.hero, d = R.derive(h), save = R.rnd(1, 20) + R.mod(d.s.dex) >= 15, n = Math.max(1, Math.round(d.hp * (save ? .05 : .11) * (G.run?.kit === 'torch' ? .5 : 1)))
  h.hp = Math.max(1, h.hp - n); J.stat(h, 'trap'); sfx('hurt'); buzz('heavy'); E.shake(.6); E.hero().flash('#ff5a4a'); E.hero().play('hit'); E.pop([G.pos.x, G.pos.z], '−' + n, 'hurt'); G.W.emit?.(G.pos.x, .8, G.pos.z, ['#ff8a6a', '#ffffff'], 14, { v: 2.4, up: 2.6, size: .1 }); if (save) E.pop([G.pos.x + .8, G.pos.z], 'увернулись', 'miss'); E.commit()
}
// ─── Вагонетка ───
export async function ride() {
  const W = G.W, C = W.cart; if (!C || S.cine) return; const P = C.at ? [...C.path].reverse() : C.path; set({ cine: { ride: 1 }, near: null }); sfx('door'); const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = len.at(-1); let s = 0, v = 1.5, last = 0
  await new Promise(done => W.anim.push(function f(t, dt) { if (s >= all) return; const D = G.fast ? dt * 8 : dt; v = Math.min(13, v + D * 5); if (all - s < 5) v = Math.max(3, v - D * 22); s = Math.min(all, s + v * D); let i = len.findIndex(q => q >= s); if (i < 1) i = 1; const k = (s - len[i - 1]) / (len[i] - len[i - 1] || 1), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k, a = Math.atan2(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); G.pos.set(x, 0, z); G.yaw = a; C.g.position.set(x, Math.abs(Math.sin(s * 3)) * .05, z); C.g.rotation.y = a + Math.PI / 2; E.hero().g.position.set(x, .35, z); E.hero().face(a); if (t - last > .09) { last = t; W.emit?.(x, .15, z, ['#ffd26a', '#ff8a2e', '#ffffff'], 4, { v: 2.4, up: 1.6, g: 5, size: .07, life: .4 }); sfx('reel'); E.shake(.12) } if (s >= all) { E.hero().g.position.y = 0; done() } }))
  C.move(C.at ? 0 : C.path.length - 1); set({ cine: null }); flushToasts(); sfx('crit'); toast(any(['Приехали! Колени дрожат, но весело', 'Вы кричали всю дорогу. Эхо ещё кричит', 'Тормозов и правда нет']), 'good'); for (const m of G.mobs) m.calm = Math.max(m.calm, 2)
}
export const secret = t => { sfx('door'); E.place(...t.secret); toast('Шкаф скрипнул и встал на место') }
// ─── Странные вещи: осмотреть ───
export const lookNear = () => { const l = G.W.looks; if (!l) return null; let b = null, d = 9; for (const q of l) { if (q.used) continue; const k = Math.hypot(q.x - G.pos.x, q.z - G.pos.z); if (k < q.r && k < d) { d = k; b = q } } return b }
const say = (title, text, o = {}) => set({ panel: { id: 'look', title, text, ...o } })
export async function inspect(q) {
  const h = G.hero, egg = id => { const l = (h.eggs ||= []); if (l.includes(id)) return ''; l.push(id); const x = 20 + h.lvl * 8; R.gainXp(h, x); sfx('star'); E.commit(); return `+${x} опыта за любопытство. Странностей найдено: ${l.length}` }
  if (q.id === 'altar') {
    const v = await E.roll({ who: 'me', title: 'Алтарь случая', bonus: 0, dc: 11, vs: 'Удача' }); q.used = 1; q.die && (q.die.visible = false); J.stat(h, 'altar'); const d = R.derive(h), g = 30 + h.lvl * 22
    if (v === 1) { h.hp = Math.max(1, Math.round(h.hp * .5)); E.commit(); return say('Алтарь случая', 'Единица. Кости рассмеялись, и вам стало больно от чужого смеха.', { note: 'Вы потеряли половину здоровья' }) }
    if (v <= 6) { const n = Math.min(h.gold, Math.round(g * .4)); h.gold -= n; E.commit(); return say('Алтарь случая', 'Алтарь вздохнул и проглотил несколько ваших монет. Кажется, он копит.', { note: `−${n} золота` }) }
    if (v <= 12) { h.hp = d.hp; h.mp = d.mp; E.commit(); return say('Алтарь случая', 'Кости легли ровно. По рукам прошло тепло, будто вас кто-то одобрил.', { note: 'Здоровье и мана восстановлены' }) }
    if (v < 20) { h.gold += g; const ks = Object.keys(L.MATS).filter(k => !L.MATS[k].fish && L.MATS[k].lvl >= 6 && L.MATS[k].lvl <= 8), k = any(ks); L.add(h, k, 2); E.commit(); return say('Алтарь случая', 'Удача! Камень раскрылся, а внутри лежали чьи-то ставки.', { note: `+${g} золота, ${L.MATS[k].name.toLowerCase()} ×2` }) }
    const it = R.makeItem(h.lvl + 1, 3, R.lootBase(h.cls)); h.inv.length < R.BAG ? h.inv.push(it) : (h.gold += R.sellPrice(it)); E.commit(); return say('Алтарь случая', 'ДВАДЦАТЬ! Алтарь встал, поклонился и сел обратно. На крышке лежит подарок.', { it })
  }
  if (q.id === 'tome') { const want = TL.wants(h, 'madman', 'find:tome') && !TL.got(h, 'madman', 'find:tome', 't'); if (want) { E.note(TL.bump(h, 'find:tome', 't'), 1); await scene(SC.TOME.map(x => ({ ...x }))); E.commit(); return } return say('Красная книга', TL.state(h, 'madman') === 'new' ? 'Красная, с цепью. Буквы расползаются, стоит прочесть строчку. Кто-то в лагере беженцев наверняка знает, что здесь написано.' : 'Последняя страница опять вырвана. Обрывок ещё тёплый.') }
  if (q.id === 'shelf') { const C = G.W; say('Скрипучий шкаф', 'Третий слева. «Сто рецептов из репы», том первый. Вы потянули корешок, и шкаф повернулся вместе с вами.'); sfx('door'); await wait(G.fast ? 10 : 1500); set({ panel: null }); E.place(C.X(15), C.Z(43)); return }
  if (q.id === 'dispenser') { if (h.gold < 5) return say('Автомат «ЭЛЬ»', 'Автомат посмотрел на ваш кошелёк и сочувственно щёлкнул.'); h.gold -= 5; const v = await E.roll({ who: 'me', title: 'Автомат «ЭЛЬ», 5 золотых', bonus: 0, dc: 8, vs: 'Исправность' }), x = egg('dispenser'); if (v < 8) { E.commit(); return say('Автомат «ЭЛЬ»', 'Монета упала внутрь. Автомат довольно заурчал и ничего не дал.', { note: x }) } h.pots[v > 15 ? 'mp' : 'hp']++; if (v === 20) h.pots.hp += 3; E.commit(); return say('Автомат «ЭЛЬ»', v === 20 ? 'ДЖЕКПОТ! Посыпалось стекло, заиграл гимн гномов. Четыре бутылки разом!' : 'Клац. Тёплая кружка двухсотлетней выдержки. На вкус как зелье, только с характером.', { note: x || '+1 зелье' }) }
  if (q.id === 'stone') {
    if (h.stone) return say(EGGS.stone[0], 'Камень стоит без меча и выглядит обиженным.'); if (q.t > Date.now()) return say(EGGS.stone[0], 'Руки ещё болят. Попробуйте через минуту.')
    q.t = Date.now() + 6e4; const b = R.mod(R.derive(h).s.str), v = await E.roll({ who: 'me', title: 'Вытащить меч', bonus: b, dc: 20 }), x = egg('stone'); if (v !== 20 && v + b < 20) return say(EGGS.stone[0], any(['Меч не шелохнулся. Табличка вздохнула.', 'Вы вытащили спину. Меч на месте.', 'Из-под камня кто-то сказал: «Занято».']), { note: x })
    h.stone = 1; const it = R.makeItem(h.lvl, 3, 'w_hammer'); it.name = 'Меч в камне'; it.made = 1; h.inv.length < R.BAG ? h.inv.push(it) : (h.gold += R.sellPrice(it)); E.commit(); return say(EGGS.stone[0], 'Он поддался! Вместе с камнем. Что ж, молотом это тоже можно назвать.', { it, note: x })
  }
  if (q.id === 'mygrave') return say(`Здесь лежит ${h.name}`, 'Камень свежий, а дата завтрашняя. Ниже приписано другой рукой: «Опять не сегодня».', { note: egg('mygrave') })
  const e = EGGS[q.id] || GARDEN_EGGS[q.id] || PORT_EGGS[q.id] || ISLE_EGGS[q.id] || SIGHT[q.id.slice(2)] || [q.name || 'Находка', q.text || 'Ничего особенного. Но вы запомнили это место.']; sfx('coin'); say(e[0], e[1], { note: egg(q.id) })
}
export { DELVES, DEEP }
// ─── Путевые камни трёх мест ───
const SPOT = { gate: ['forest', [8, 99.4]], portal: ['forest', [-27, -85.6]], camp: ['field', [-70.5, 65.4]], gin: ['garden', [-42.4, 88.6]], gmar: ['garden', [6.4, 28.6]] }
export function stone(t) {
  const h = G.hero; if (S.loc === 'garden') { if (!h.garden) return; const w = (h.garden.way ||= {}); if (!w[t.stone]) { w[t.stone] = 1; sfx('warp'); buzz('good'); G.W.emit?.(t.x, .4, t.z, ['#8fe0ff', '#ffffff'], 40, { v: 2, up: 4, g: 1, size: .12, life: 1.2 }); toast('Путевой камень Сада проснулся', 'good', 'star'); E.commit() } return set({ panel: { id: 'way', at: t.stone, door: true } }) } if (t.stone === 'camp') { if (!h.way2) { h.way2 = 1; sfx('warp'); buzz('good'); G.W.emit?.(t.x, .4, t.z, ['#8fe0ff', '#ffffff'], 40, { v: 2, up: 4, g: 1, size: .12, life: 1.2 }); toast('Путевой камень лагеря проснулся', 'good', 'star'); E.commit() } return set({ panel: { id: 'way', at: 'camp', door: true } }) }
  if (h.way2 || h.garden?.end) return set({ panel: { id: 'way', at: t.stone, door: true } }); return E.warp(t)
}
export async function hop(k) { const [loc, p] = SPOT[k]; set({ panel: null }); if (loc === S.loc) return E.warp({ warp: p, force: 1 }); await E.travel(loc, { at: p }) }
// первый выход на поле
export async function fieldIntro() { const h = G.hero; if (h.field) return; h.field = 1; E.commit(); await wait(500); const p = (x, z) => ({ x, z }); await scene(SC.FIELD_INTRO({ start: p(-92, 65), heart: p(-4, 10), heart2: p(6, -6), castle: p(-6, -80), gates: p(90, -17), camp: p(-50, 66) })) }
