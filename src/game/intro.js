// Начало игры: пробуждение в своей комнате, старик из палатки, урок у Ратмира и первый настоящий бой с подсказками.
// h.intro: 0 — ещё не начато, 1 — проснулся, 2 — встретил старика, 3 — у Ратмира, 4 — первый бой, 9 — всё пройдено.
// У старых героев поля нет совсем: им обучение не показывается.
import { S, set, toast } from '../store.js'
import { sfx } from '../sfx.js'
import { G, E } from './engine.js'
import * as X from './expedition.js'
import { glow } from './world.js'
import * as R from './rules.js'

export const HOME_DOOR = [-15, 13.9], TENT = [-18.2, 47.6], RATMIR = [8.4, 40.6]
const OLD = 'Старик из палатки', RAT = 'Ратмир, наставник'
const off = () => typeof navigator !== 'undefined' && navigator.webdriver && !/[?&]intro/.test(location.search)
export const wants = h => !!h && h.intro !== undefined && h.intro < 9 && !off()
const s = (say, who = '', o = {}) => ({ say, who, ...o })
let step = null, beacon = null, seen = {}, turns = 0, lastPhase = null, slime = null, moved = 0, last = null

const coach = (face, who, text, o = {}) => set({ coach: { face, who, text, ...o } })
const quiet = () => set({ coach: null })
const save = v => { G.hero.intro = v; E.commit() }
function mark(x, z) { unmark(); if (!G.W) return; const g = glow('#ffe08a', 3.2, .55); g.position.set(x, 2.2, z); g.scale.set(1.2, 6, 1); G.W.group.add(g); beacon = g; G.W.anim.push(t => { if (beacon === g) g.material.opacity = .35 + Math.sin(t * 3) * .15 }) }
function unmark() { if (beacon) { beacon.parent?.remove(beacon); beacon = null } }

// выход из обучения: кнопка «Пропустить» или конец урока
export function skip() { if (!G.hero) return; step = null; unmark(); quiet(); save(9) }

// ─── 1. Пробуждение ───
export async function wake() {
  const h = G.hero; if (!wants(h) || h.intro > 0) return
  const bed = { x: -2.6, z: -1.4 }
  await X.scene([
    { at: bed, d: 13, p: 52, t: 0, title: "Valor's End", sub: 'Старый Бор. Утро после прихода Царя', hold: 3400 },
    s('Вы открываете глаза. Своя кровать, своя комната, тот же скрип половиц.', '', { at: bed, d: 11, p: 46, t: 1800 }),
    s('Последнее, что вы помните: в деревню пришёл Царь Ереван. Он шёл по улице молча и смотрел каждому в глаза.', '', { at: { x: 0, z: -2.2 }, d: 12, p: 44, t: 1600 }),
    s('Голова гудит, будто вы проспали сто лет. Или просыпались уже много раз.', '', { at: bed, d: 10, p: 50, t: 1400 }),
    s('За окном кто-то выкрикивает ваше имя. Громко, на всю улицу.', '', { at: { x: 0, z: 1.6 }, d: 12, p: 48, t: 1400 }),
  ])
  save(1); step = 'walk'; moved = 0; last = { x: G.pos.x, z: G.pos.z }
  coach('hero', 'Подсказка', 'Ходите клавишами W A S D (или Ц Ф Ы В). На телефоне — стрелки внизу экрана. Выйдите на улицу через дверь внизу комнаты.')
}

// ─── 2. Старик хватает за руки ───
async function oldMan() {
  const f = G.W.folk?.all?.find?.(q => q.p.id === 'starik'), at = { x: G.pos.x + .5, z: G.pos.z + .4 }
  if (f) { f.g.position.set(G.pos.x + 1.1, 0, G.pos.z + 1); f.rig.yaw = f.rig.yawT = Math.atan2(G.pos.x - f.g.position.x, G.pos.z - f.g.position.z) }
  quiet()
  await X.scene([
    s('Вот ты где! Проснулся! Опять проснулся!', OLD, { at, d: 10, p: 58, t: 900 }),
    s('Старик вцепляется вам в руки. Пальцы холодные и цепкие, как корни.', '', { at, d: 7, p: 58, t: 900 }),
    s('Слушай меня, слушай! Царь приходил не за зерном. Он смотрел, кто из нас проснётся.', OLD, { at, d: 7.5, p: 58, t: 700 }),
    s('Есть меч. Древний, старше любой короны. Последняя Доблесть. Корона его боится, понимаешь?', OLD, { at, d: 7, p: 58, t: 700 }),
    s('Драконы видели его последними. Найди меч, и тиран упадёт. Ты создан для большего, я же вижу!', OLD, { at, d: 6.5, p: 58, t: 700 }),
    s('Эй, дед! Опять за своё? Отпусти человека.', 'Стражник Вит', { at, d: 11, p: 58, t: 900 }),
    s('Стражник уводит старика к палатке в дальнем углу. Тот оборачивается и шепчет: «Сначала научись держать оружие. Иди к Ратмиру, к манекену».', '', { at, d: 12, p: 58, t: 1200 }),
  ])
  if (f) f.g.position.set(TENT[0] + 1.2, 0, TENT[1] + .4)
  save(2); step = 'ratmir'; mark(...RATMIR)
  coach('starik', OLD, 'Ратмир-наставник стоит у манекена на южной аллее. Идите к золотому столбу света.')
}

// ─── 3. Урок у манекена и первый бой ───
async function lesson() {
  unmark(); save(3); step = 'talk'
  coach('ratmir', RAT, 'Старик прислал? Значит, пора. Бой здесь идёт по очереди, как в настольной игре: ваш ход, потом ход врага.', { next: 1 })
}
const LESSON = [
  'Вы выбираете действие и бросаете d20 — кубик с двадцатью гранями. Выпало вместе с бонусом больше брони врага — попали. Двадцать — критический удар, единица — промах.',
  'Во двор как раз заполз слизень. Мелочь, но кусается. Подойдите к нему — бой начнётся сам. Я подскажу по ходу.',
]
let li = 0
export function next() {
  const c = S.coach; if (!c) return
  if (step === 'talk') { if (li < LESSON.length) { coach('ratmir', RAT, LESSON[li], { next: li < LESSON.length - 1 ? 1 : 0 }); if (li === LESSON.length - 1) fight(); li++; return } }
  if (step === 'won') return finish()
  if (step === 'last') return skip()
  quiet()
}
function fight() {
  step = 'fight'; turns = 0; lastPhase = null; seen = {}
  slime = E.spawn('slime', 1, RATMIR[0] - 4.2, RATMIR[1] + 2.6); slime.hx = slime.g.position.x; slime.hz = slime.g.position.z; slime.calm = 0
  mark(slime.g.position.x, slime.g.position.z)
}
function finish() {
  step = 'last'
  coach('ratmir', RAT, 'Добыча падает в рюкзак, опыт растит уровень, а с каждым уровнем на Звёздном небе зажигается новая звезда с приёмами. Дорога в лес — через северные ворота. Задания за золото дают в гильдии. Найди тот меч.', { next: 1, end: 1 })
}

// ─── Подсказки по ходу боя ───
const B = {
  b1: 'Ваш ход. Первая большая кнопка — удары вашим оружием. Нажмите её и выберите удар.',
  b2: 'Бросок d20. Цифра плюс ваш бонус против брони врага: больше — попали. Нажмите на кубик, чтобы бросить.',
  b3: 'Теперь ходит враг. Ваша броня мешает ему попасть, а иногда вы уклоняетесь сами.',
  b4: 'Вторая кнопка — приёмы класса. Они сильнее, тратят ману (синяя полоса) и потом несколько ходов отдыхают. Попробуйте.',
  b5: '«Оборона» закрывает вас до следующего хода. «Зелье» лечит. «Побег» — уйти из боя, если совсем плохо.',
  low: 'Здоровья мало. Выпейте зелье или закройтесь Обороной.',
}
const hint = k => { if (seen[k]) return; seen[k] = 1; coach('ratmir', RAT, B[k], { small: 1 }); sfx('coin') }

export function tick(dt) {
  const h = G.hero; if (!step || !h || S.screen !== 'game' || S.cine) return
  if (step === 'walk') { if (S.loc === 'town') { step = 'meet'; void oldMan(); return } if (last) { moved += Math.hypot(G.pos.x - last.x, G.pos.z - last.z); last = { x: G.pos.x, z: G.pos.z } } return }
  if (step === 'ratmir') { if (S.loc !== 'town') return; if (!beacon) mark(...RATMIR); if (Math.hypot(G.pos.x - RATMIR[0], G.pos.z - RATMIR[1]) < 3.4) void lesson(); return }
  if (step === 'fight') {
    if (S.loc !== 'town') return
    const b = S.battle
    if (b && b.ref === slime) {
      unmark(); const ph = b.phase
      if (ph !== lastPhase) { if (ph === 'player') turns++; lastPhase = ph }
      if (S.roll) hint('b2')
      else if (ph === 'player' && turns === 1) hint('b1')
      else if (ph === 'enemy') hint('b3')
      else if (ph === 'player' && turns === 2) hint('b4')
      else if (ph === 'player' && turns >= 3) hint('b5')
      if (h.hp < R.derive(h).hp * .45) hint('low')
      return
    }
    if (!b && slime && slime.dead && slime.st && slime.st.hp <= 0) { slime = null; step = 'won'; save(4); coach('ratmir', RAT, 'Неплохо для первого раза! Слизень больше не будет.', { next: 1 }); sfx('level'); return }
    if (!b && slime && !G.mobs.includes(slime)) slime = null
    if (!b && !slime && !S.dead && !S.loot) { if (!seen.again) { seen.again = 1; toast('Ратмир: давай ещё раз, слизень вернулся', 'warn') } seen = { again: 1 }; turns = 0; fight() }
  }
}
// новая земля или смерть сбивают обучение, но не ломают его: шаг продолжается при следующем входе в город
export function onLoad(name) { unmark(); if (!G.hero || !wants(G.hero)) return
  const v = G.hero.intro
  if (v === 1 && name === 'in_home') { step = 'walk'; last = { x: G.pos.x, z: G.pos.z }; coach('hero', 'Подсказка', 'Выйдите на улицу через дверь внизу комнаты.') }
  else if (v === 1 && name === 'town') step = 'walk'
  else if ((v === 2) && name === 'town') { step = 'ratmir'; coach('starik', OLD, 'Ратмир-наставник стоит у манекена на южной аллее. Идите к золотому столбу света.') }
  else if ((v === 3 || v === 4) && name === 'town') { step = v === 4 ? 'won' : 'talk'; li = 0; if (v === 3) { coach('ratmir', RAT, LESSON[1], { next: 0 }); fight() } else finish() }
  else step = null
}
