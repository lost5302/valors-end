// Жизнь порта: верфь растёт на глазах, прилив выносит на берег, ночью поднимаются спящие, спуск на воду.
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from '../game/engine.js'
import * as X from '../game/expedition.js'
import * as TL from '../game/tales.js'
import * as SKY from '../game/sky.js'
import * as V from './voyage.js'
import * as SN from './sound.js'
import { DEF } from './ship.js'
import { stage, PORT_SAY } from './porttales.js'
import { SLIP, SHORE } from './port.js'
import * as L from '../game/loot.js'
const s = (say, who = '', o = {}) => ({ say, who, ...o }), p = (x, z) => ({ x, z }), seen = k => { const q = (G.hero.seen ||= []); if (q.includes(k)) return true; q.push(k); return false }
export const inPort = l => l === 'port' || !!l?.startsWith?.('in_p_')
export const look = h => ({ ...DEF, ...h?.sea?.ship, up: { ...h?.sea?.ship?.up } })
export const shipName = h => look(h).name || DEF.name
// ─── Улучшения корабля ───
export const UPS = { hull: ['Корпус', 'Крепче борта', '+20 прочности', { iron: 4, shell: 3 }], guns: ['Пушки', 'Тяжелее залп', '+15% урона', { iron: 5, oldcoin: 4 }], sails: ['Паруса', 'Быстрее ход', '+7% скорости', { silk: 5, oldcoin: 3 }] }
// что появится на корабле с каждым уровнем
export const UPLOOK = { hull: ['светлый пояс досок с нагелями', 'железные обручи с заклёпками', 'стальные листы и золочёный планширь'], guns: ['медные ободы портов и красные крышки', 'вертлюжные пушки на бортах и ядра в стойках', 'погонные пушки на носу и порох с фитилём'], sails: ['вымпелы на верхушках мачт', 'лисели на выстрелах по бокам', 'верхние паруса и большой флаг с золотым марсом'] }
export const upCost = (k, lv) => ({ gold: 350 * (lv + 1) * (lv + 1) + 150, mats: Object.fromEntries(Object.entries(UPS[k][3]).map(([m, n]) => [m, n * (lv + 1)])) })
export function upgrade(k) { const h = G.hero, q = look(h), lv = q.up[k] || 0; if (lv >= 3) return; const c = upCost(k, lv); if (h.gold < c.gold || Object.entries(c.mats).some(([m, n]) => L.count(h, m) < n)) return toast('Не хватает золота или материалов', 'warn'); h.gold -= c.gold; for (const [m, n] of Object.entries(c.mats)) L.add(h, m, -n); q.up[k] = lv + 1; paint(q); sfx('level'); toast(`${UPS[k][0]}: уровень ${lv + 1}`, 'good', 'star') }
export function paint(o) { const h = G.hero; (h.sea ||= {}).ship = { ...look(h), ...o }; E.commit() }
export const figOpen = (h, f) => ({ whale: !!h.sea?.whale, maid: !!h.tales?.p_vesta?.done, wolf: !!h.slain?.alpha, serpent: !!h.garden?.end }[f] ?? true)
export const FIG_HOW = { whale: 'Увидьте в море того, кто не остров', maid: 'Верните Марфе дочь', wolf: 'Победите вожака волков в лесу' }
// ─── Что в порту нарисовано сейчас: изменилось, значит пора перестроить ───
const sig = h => [stage(h), TL.state(h, 'p_ragna') === 'done', TL.chose(h, 'p_ragna') || '', h.tales?.p_fire?.done ? h.tales.p_fire.c : '', !!h.sea?.v1, JSON.stringify(h.sea?.ship || 0)].join('|')
const GROW = [null, ['Обшивка', 'Доска к доске. На каждой чужое имя, а вместе они уже одно целое.'], ['Паруса', 'Злата развернула парус, и все на верфи замолчали.'], ['Готов', 'Якорь на цепи, пушки в портах. Он смотрит на воду.']]
let made = null, busy = 0, night = 0
export async function watch() {
  const h = G.hero; if (!h) return; const wantN = S.loc === 'port' && TL.wants(h, 'p_fire', 'find:sleeper'); if (!!wantN !== !!night) { night = wantN ? 1 : 0; SKY.pin(wantN ? 1 : null); if (wantN) toast('Стемнело. В порту погасли все окна разом', 'warn') }
  if (S.loc !== 'port' || !G.W || G.W.name !== 'port') return; const W = G.W; if (made?.W !== W) made = { W, k: sig(h), st: stage(h) }
  const v = W.tideNow(); W.zones.flats.sub = v < .7 ? (v < .2 ? 'Вода ушла. Дно ещё блестит' : 'Песок мокрый, вода рядом') : 'Прилив. Подождите, вода уйдёт'
  for (const m of G.mobs) if (m.kind === 'crab') { if (v > .7) m.calm = 2; if (!S.battle) m.g.position.y = v > .7 ? -1.6 : -.1 }
  if (busy || S.panel || S.battle || S.loot || S.cine || S.fade || S.dead || S.fish || !E.free()) return
  if (v > .7 && W.isFlat(G.pos.x, G.pos.z)) { busy = 1; sfx('miss'); buzz('heavy'); set({ fade: true }); await E.wait(420); E.place(Math.max(-46, Math.min(-22, G.pos.x)), SHORE + 1.4); await E.wait(200); set({ fade: false }); busy = 0; toast('Прилив подхватил вас и вынес на причал', 'warn'); return }
  if (h.sea?.port && !seen('port')) { busy = 1; await arrive(); E.commit(); busy = 0; return }
  const k = sig(h); if (k === made.k) return; busy = 1; const up = stage(h) > made.st && stage(h) < 4 ? stage(h) : 0, at = [G.pos.x, G.pos.z]
  try { await E.travel('port', { at }); if (up) { SN.fx?.('wood'); await X.scene([{ at: p(SLIP[0], 2), d: 40, p: 30, h: 4, t: 0, title: GROW[up][0], sub: 'Верфь Ефрема' }, s(GROW[up][1], '', { at: p(SLIP[0], -4), d: 30, p: 26, h: 5, t: 2600 })]) } } finally { busy = 0 }
}
async function arrive() {
  await X.scene([{ at: p(-46, -16), d: 30, p: 30, t: 0, title: 'Порт Последний Гвоздь', sub: 'Глава четвёртая. Море Утонувших Корон' }, s('Дома здесь стоят вверх дном. Это корабли. Сгорело всё, кроме днищ.', '', { at: p(-27, -2), d: 30, p: 34, t: 3000 }), s('Кто-то развесил фонари. Кто-то поёт и сбивается. Никто не говорит, что здесь случилось.', '', { at: p(0, 16), d: 30, p: 34, t: 3400 }), s('На востоке, на стапеле, лежат рёбра. Чей это корабль, ещё не решили.', '', { at: p(SLIP[0], 0), d: 36, p: 30, h: 3, t: 3600 }), s('Не стой, ветер сдует! Гвозди с собой? Нет? Всё равно иди сюда.', 'Марфа', { at: p(-8.6, 9), d: 18, p: 36, t: 2800 })])
}
// ─── Спуск ───
export async function launch() {
  const h = G.hero, W = G.W; if (S.loc !== 'port' || stage(h) !== 3 || !TL.wants(h, 'p_launch', 'launch') || busy) return; busy = 1; set({ panel: null }); const n = shipName(h), [x] = SLIP
  SN.wake?.(); SN.fx?.('bell'); const run = new Promise(r => { W.launch(k => { if (k === 'splash') { SN.fx?.('crash'); buzz('heavy') } if (k === 'end') r() }); if (G.fast) r() })
  await X.scene([{ at: p(x, 6), d: 34, p: 26, h: 4, t: 0, title: `«${n}»`, sub: 'Спуск на воду', hold: 2600 }, s('Канат лопается с одного удара. Кто-то ахает. Кажется, вы.', '', { at: p(x, -6), d: 34, p: 24, h: 3, t: 2400, hold: 3000 }), s('Плывёт. Он плывёт.', 'Ефрем', { at: p(x, -22), d: 44, p: 28, h: 2, t: 3200, hold: 3600 }), s('Весь порт стоит на берегу. Впервые никто не держит ведро с водой.', '', { at: p(20, -12), d: 44, p: 36, t: 2600 })])
  await run; (h.sea ||= {}).launched = Date.now(); for (const q of TL.bump(h, 'launch', 'launch')) toast(q.msg || `«${q.q?.name}»`, 'good'); sfx('level'); E.commit(true); busy = 0; await watch()
}
export function found(f, n) { const l = PORT_SAY[f.ev.slice(5)]; if (l?.[n]) toast(l[n]); if (f.ev === 'find:sleeper') { sfx('miss'); E.shake(.25) } }
// поступки в море, которые помнит порт
export function deed(k) { const h = G.hero, q = (h.sea ||= {}); if (k === 'rescue') q.v1 = 1; if (k === 'sunk') q.sunk = (q.sunk || 0) + 1; if (k === 'whale') q.whale = 1; const l = k === 'whale' ? [] : TL.bump(h, k, k); E.commit(true); return l }
export const ready = h => V.allowed(h)
