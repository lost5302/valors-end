// Сад Сброшенных Кож: вход, запертая земля, пробуждение в комнате, встреча с Матерью и три концовки.
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from './engine.js'
import * as X from './expedition.js'
import * as TL from './tales.js'
import * as R from './rules.js'
import * as L from './loot.js'
import * as J from './journal.js'
import * as SK from './skinwatch.js'
import * as PT from './party.js'
import { ME } from './arena.js'
import { isNight } from './sky.js'
import { LATER_SAY } from './epilogue.js'
import { TABLETS, EGG_WORDS, FRESCO, STONES, GARDEN_EGGS, OILS, OIL_USES } from './serpents.js'
const s = (say, who = '', o = {}) => ({ say, who, ...o }), wait = ms => E.wait(ms), seen = k => { const h = G.hero, q = (h.seen ||= []); if (q.includes(k)) return true; q.push(k); return false }
// пока история Сада не закончена, выйти нельзя
export const locked = h => !!h?.garden && !h.garden.end
// Сад и его дома: внутри лавок вы всё ещё в Саду
export const inGarden = l => l === 'garden' || l === 'in_wake' || !!l?.startsWith?.('in_g_')
export const homeOf = h => (locked(h) ? 'garden' : 'town')
export function gate(t) {
  const h = G.hero; if (t.garden === 'in') return set({ panel: { id: 'gardenin', door: true } })
  if (locked(h)) { sfx('miss'); buzz('bad'); return set({ panel: { id: 'look', title: 'Кожа сомкнулась', text: 'Там, где был вход, теперь гладкая тёплая чешуя. Она поднимается и опускается, будто дышит. Сад не отпустит вас, пока вы не дойдёте до Матери Кож.', note: 'Рынок, лавка и мастерская ждут вас внутри Сада', door: true } }) }
  return E.travel('field', { at: [64, 93.4] })
}
export async function enter() { const h = G.hero; set({ panel: null }); if (h.garden) return E.travel('garden'); h.garden = { at: Date.now() }; await E.travel('garden'); await intro() }
async function intro() {
  const p = (x, z) => ({ x, z }); E.place(-62, 95.6); await wait(350)
  await X.scene([{ at: p(-68, 98), d: 26, p: 34, t: 0, title: 'Сад Сброшенных Кож', sub: 'Кто-то вырос и ушёл. Далеко ли?' }, s('Вы идёте внутри чужой кожи. Она тёплая. Сквозь чешую пробивается зелёный свет.', '', { at: p(-56, 92), d: 22, p: 36, t: 2200 }), s('За спиной что-то мягко сомкнулось.', '', { at: p(-78, 102), d: 20, p: 34, t: 1500, quake: 1 }), s('Вы закрыли глаза всего на миг.', '', { at: p(-54, 84), d: 18, p: 40, t: 1500 })])
  G.hero.garden.wake = 1; await E.travel('in_wake', { at: [-3.1, -2.4] }); await wait(400)
  await X.scene([s('…и проснулись в своей комнате. То же лоскутное одеяло. Та же свеча на тумбочке. Вы помните Царя Еревана, пыльную улицу и дальше ничего.', '', { at: p(-4.4, -3), d: 9, p: 46, t: 0 }), s('Только сквозь щели в полу проросли лианы. А за окном вместо улицы светится что-то бирюзовое.', '', { at: p(0, -4.4), d: 9, p: 30, t: 1800 }), s('Проснулся? Хорошо. В прошлый раз ты спал дольше. Выходи, я жду за дверью.', 'Голос за дверью', { at: p(0, 4.4), d: 10, p: 40, t: 1600 })])
  toast('Осмотрите комнату: кровать, дневник, сундук и зеркало. Потом выходите за дверь', 'good', 'star'); E.commit()
}
// первый выход из комнаты: что стало за дверью
async function outside() {
  const p = (x, z) => ({ x, z }); await X.scene([s('Там, где должна быть улица Старого Бора, светится вода.', '', { at: p(-6, 60), d: 40, p: 24, h: 2, t: 2800 }), s('А далеко на севере холм медленно поднимается и опускается. Это не холм.', '', { at: p(0, -82), d: 40, p: 21, h: 2.5, t: 3200 }), s('На мостках сидит рыжий мальчишка и болтает ногами в светящейся воде. Рядом лежит деревянный меч.', '', { at: p(-48, 78), d: 12, p: 34, t: 1600, boy: 1 }), s('Он оборачивается, смотрит на вас и улыбается так, будто вы давно знакомы. Моргнёте, и мостки пусты.', '', { at: p(-48, 78), d: 10, p: 36, t: 1400, gone: 1 }), s('Ну наконец. Я Ирша. Ты тоже его видел? Он тут часто сидит. Сад не отпустит тебя, пока ты не дойдёшь до его Матери. Пойдём.', 'Ирша', { at: p(-45, 84), d: 15, p: 36, t: 1600 })])
  toast('Сад не отпустит вас, пока вы не дойдёте до его Матери. Поговорите с Иршей у дома', 'good', 'star'); E.commit()
}
// ─── Каждые полсекунды ───
let warned = 0
// в группе Сад один на всех: если кто-то ещё не закончил историю, все ходят по его Саду; иначе по Саду того, чей номер меньше
export function worldEnd() { const h = G.hero, l = PT.gardens(); if (!l.length) return h.garden?.end || ''; const all = [[ME, h.garden?.end || '', h.name], ...l]; return (all.find(q => !q[1]) || all.sort((a, b) => (a[0] < b[0] ? -1 : 1))[0])[1] }
let shift = 0
function together() { const w = worldEnd(); if (w === G.W.end) { shift = 0; return } if (++shift < 5) return; shift = 0; const own = w === (G.hero.garden?.end || ''); toast(own ? 'Сад снова такой, каким вы его оставили' : w ? 'Вы в Саду друга: здесь всё решено иначе' : 'Друг ещё не дошёл до Матери. Сад вернулся к началу его истории', 'good', 'hands'); void E.travel('garden', { at: [G.pos.x, G.pos.z] }) }
// ночные змеи днём спят
function nights() { if (isNight()) return; for (const m of G.mobs) if (m.home?.night && S.battle?.ref !== m) { m.g.visible = false; m.gone = 1; m.dead = 4 } }
// терновник сам говорит, кого искать
const CH = [['g_door', 'Ирша у вашей комнаты'], ['g_face', 'Сефа у статуй на востоке'], ['g_flute', 'Наас в Роще Шёпота на западе'], ['g_king', 'капитан Хара у фонтана на Рынке'], ['g_shell2', 'Миро в Инкубаторе на северо-западе'], ['g_wall', 'Заал у Затонувшего храма на востоке'], ['g_mother', 'Старая Шисса, она стоит чуть южнее']]
export function who() { const h = G.hero, l = CH.filter(([id]) => !h.tales?.[id]?.done && TL.state(h, id) !== 'lock'); return l.map(([id, w]) => ({ id, w, st: TL.state(h, id), g: TL.state(h, id) === 'on' ? TL.goal(h, TL.byId[id]).text : '' })) }
let thorn = 0
function thorns() { const { x, z } = G.pos; if (Math.abs(x) > 4.5 || Math.abs(z + 67) > 3 || G.W.gateOpen() || Date.now() < thorn) return; thorn = Date.now() + 25000; const l = who(), q = l[0]; sfx('miss'); buzz('bad'); set({ panel: { id: 'look', title: 'Терновник не пускает', text: 'Шипы поворачиваются к вам и шепчут, перебивая друг друга: «Рано. Рано. Сперва дослушай».', note: q ? l.map(q => `${q.w[0].toUpperCase() + q.w.slice(1)}: ${q.st === 'new' ? 'поговорите, там есть дело' : q.st === 'full' ? 'всё сделано, вернитесь за наградой' : q.g.toLowerCase()}`).join('. ') : 'Поговорите со Старой Шиссой' } }) }
export function watch() {
  SK.watch(); if (S.loc === 'garden') nights(); if (S.loc !== 'garden' || !E.free()) return; const h = G.hero, { x, z } = G.pos; together(); thorns()
  if (h.garden?.wake && !h.garden.end && !h.seen?.includes('wakeout') && Math.hypot(x + 55, z - 80) < 6) { seen('wakeout'); return void outside() }
  if (TL.wants(h, 'g_mother', 'fate') && Math.hypot(x, z + 80) < 13) return void fate()
  const m = G.mobs.find(q => q.kind === 'ssaera' && !q.dead); if (m && Math.hypot(x - m.g.position.x, z - m.g.position.z) < 12.5 && z < -68 && !h.seen?.includes('meet:ssaera')) { seen('meet:ssaera'); m.calm = 4; const at = { x: 0, z: -82 }; void X.scene([s('Холм поворачивает голову.', '', { at, d: 30, p: 26, t: 1600, quake: 1 }), s('Детка. Опять ты. Сорок один раз ты засыпал в моих кольцах и ни разу не дошёл.', 'Ссаэра, Мать Кож', { at, d: 24, p: 24, h: 1.6 }), s('Ко мне приходил мальчик. Ерёма. Уже Царь, а дрожал, как щенок. Просил больше никогда не бояться. Я сняла с него храбрость, как старую кожу. Я всегда даю то, о чём просят.', 'Ссаэра, Мать Кож', { at, d: 20, p: 24, h: 1.8 }), s('Ты не украден, детка. Ты сброшен. Это разные вещи. Украденное ищут. Сброшенное растёт.', 'Ссаэра, Мать Кож', { at, d: 19, p: 24, h: 1.8 }), s('Я не могу отпустить пустое. Покажи, что внутри кто-то есть.', 'Ссаэра, Мать Кож', { at, d: 17, p: 26, h: 2, roar: 1 })], { mob: null }).then(() => { m.rig.play('roar'); m.calm = 1 }) }
  const wb = G.mobs.find(q => q.home?.world); if (wb && !wb.dead && Date.now() > warned && Math.hypot(x - wb.g.position.x, z - wb.g.position.z) < 15) { warned = Date.now() + 9e5; toast('Старая Кожа перед вами. Она бьёт сильно, но рана на ней останется для всех', 'warn') }
}
// Мать уже побеждена, но судьба не решена: лежит и ждёт
export function laid(m) { m.dead = 1e9; m.gone = 0; m.rig.gold?.(1); m.rig.yaw = m.rig.yawT = 0; const a = m.rig.play('ana_die'); for (let i = 0; i < 200; i++) m.rig.update(.05, 0); void a }
// ─── Победа над большими ───
export function felled(m) { if (m.kind === 'oldskin') return void SK.wound(); if (m.kind === 'ssaera') { m.gone = 0; m.dead = 1e9; m.g.visible = true } const q = { cobraking: 'g_king', blindgorgon: 'g_wall', piper: 'g_flute' }[m.kind]; if (q && ['full', 'done'].includes(TL.state(G.hero, q))) m.dead = 1e9 }
export function lootClosed(l) { if (S.loc === 'garden' && l?.boss) setTimeout(() => E.free() && TL.wants(G.hero, 'g_mother', 'fate') && fate(), G.fast ? 20 : 500) }
let deciding = 0
async function fate() {
  if (deciding || S.panel) return; deciding = 1; const at = { x: 0, z: -81 }; await X.scene([s('Золотая чешуя гаснет и загорается снова. Она дышит. Она смотрит на вас без злости.', '', { at, d: 20, p: 28, t: 1400 }), s('Есть. Внутри кто-то есть. Я рада. Я так давно ждала, что одна из моих кож проснётся.', 'Ссаэра, Мать Кож', { at, d: 16, p: 30, h: .6 }), s('Вот его осколок. Ерёма оставил мне его в залог сделки. Сделка кончилась в то утро, когда ты проснулся. Бери.', 'Ссаэра, Мать Кож', { at, d: 15, p: 30, h: .5 }), s('Теперь выбирай ты. Он выбрал за всех. А ты выбери за себя.', 'Ссаэра, Мать Кож', { at, d: 14, p: 32, h: .5 })]); deciding = 0; X.giveShard('garden'); set({ panel: { id: 'gfate' } })
}
const END = {
  kill: ['Тихая земля', at => [s('Вы подняли клинок. Она кивнула, как кивают тому, кто наконец вырос.', '', { at, d: 16 }), s('Хорошо. Тогда и мне пора сменить кожу. Насовсем.', 'Ссаэра, Мать Кож', { at, d: 14 }), s('Свет ушёл из цветов медленно, как вода из ладоней. А в Инкубаторе разом треснула скорлупа.', '', { at: { x: -55, z: -36 }, d: 28, p: 30, t: 2600 })]],
  spare: ['Сад поёт', at => [s('Вы опустили оружие. Она долго молчала.', '', { at, d: 16 }), s('Никто не опускал. Ни один из вас. За сорок один раз. Он тоже не опустил бы. Он боялся. А ты нет.', 'Ссаэра, Мать Кож', { at, d: 14 }), s('Тогда иди. Кожу оставь себе, она твоя. А если на троне тебе станет тесно, ты знаешь, где переодеваются.', 'Ссаэра, Мать Кож', { at, d: 13 }), s('Над заводями зажглись все лотосы сразу.', '', { at: { x: -6, z: 62 }, d: 40, p: 26, h: 2, t: 2800 })]],
  throne: ['Новая Мать', at => [s('Вы шагнули в самый центр колец и сели.', '', { at, d: 16 }), s('Вот как. Не сверг, не простил, а сменил. Этого не выбирал никто.', 'Ссаэра, Мать Кож', { at, d: 14 }), s('Чешуя будет чесаться первую неделю. И не верь тому, кто назовёт тебя Величеством.', 'Ссаэра, Мать Кож', { at, d: 13 }), s('Тысячи змей по всему Саду подняли головы. И поклонились.', '', { at: { x: 0, z: 10 }, d: 40, p: 26, h: 2, t: 2800 })]],
}
export async function choose(k) {
  const h = G.hero; if (!END[k] || h.garden?.end) return; set({ panel: null }); await X.scene(END[k][1]({ x: 0, z: -81 })); h.garden = { ...h.garden, end: k, done: Date.now() }; E.note(TL.bump(h, 'fate'), 1)
  const it = R.makeUnique({ warrior: 's_fang', rogue: 's_twin', mage: 's_lotus', priest: 's_lotus', ranger: 's_bow' }[h.cls] || 's_fang', h.lvl + 1, h.cls), items = []; if (h.inv.length < R.BAG) { h.inv.push(it); items.push(it) } else h.gold += R.sellPrice(it); const mats = k === 'kill' ? [['motherscale', 6], ['goldskin', 2]] : k === 'spare' ? [['lotus', 6], ['goldskin', 1]] : [['goldskin', 3]]; for (const [id, n] of mats) L.add(h, id, n); const gold = k === 'kill' ? 2500 : 1500; h.gold += gold; J.stat(h, 'gend'); E.commit(); sfx('level'); buzz('good')
  await E.travel('garden', { at: [0, -70] }); await X.scene([{ at: { x: 0, z: -78 }, d: 30, p: 28, t: 0, title: END[k][0], sub: 'Теперь этот Сад такой, каким вы его сделали' }]); set({ loot: { title: 'Сад запомнил ваш выбор', gold, items, mats, rare: 1 } }); toast('Тоннель на Поле снова открыт. Город для всех один, а Сад у каждого свой', 'good', 'star')
}
// ─── Находки и странности ───
export function found(f, n) { const t = { ...LATER_SAY, tablet: TABLETS, egg: EGG_WORDS, fresco: FRESCO, singstone: STONES }[f.ev.slice(5)]; if (t?.[n]) toast(t[n]) ; if (f.ev === 'find:goldlotus') toast('Лотос раскрылся у вас под ладонью. С берега кто-то свистнул от восторга', 'good') }
export const egg = id => GARDEN_EGGS[id]
// ─── Масла ───
export function applyOil(id) { const h = G.hero; if (!(h.oils?.[id] > 0)) return; if (h.oil?.id === id && h.oil.n >= OIL_USES * 2) return toast('Клинок и так блестит', 'warn'); h.oils[id]--; if (!h.oils[id]) delete h.oils[id]; h.oil = { id, n: (h.oil?.id === id ? h.oil.n : 0) + OIL_USES }; const c = OILS[id].c, w = E.hero()?.weapon; sfx('heal'); E.hero().play('cheer'); if (w) G.W.emit?.(G.pos.x, 1.2, G.pos.z, [c, '#ffffff'], 24, { v: 1.2, up: 1.6, g: 1, size: .09, life: .9 }); toast(`${OILS[id].name}: хватит на ${h.oil.n} боёв`, 'good'); E.commit() }
export function oilUsed() { const h = G.hero; if (!h.oil?.n) return; h.oil.n--; if (h.oil.n <= 0) { toast(`${OILS[h.oil.id].name} стёрлось с клинка`, 'warn'); delete h.oil } }
export function brewed(id) { J.stat(G.hero, 'oil'); E.note(TL.bump(G.hero, 'oil'), 1); toast(`${OILS[id].name} готово. Нанести можно в рюкзаке`, 'good') }
