// Реликвии второй земли и почерк каждого оружия: каким движением бьёт, что вспыхивает при ударе,
// какой коронный приём на крите и как оружие живёт в руке (частицы и свечение).
// Реликвии выпадают только на Поле Тысячи Знамён: у своих хозяев чаще, у прочих врагов изредка.

import { SNAKE_RELICS, SNAKE_SIG } from './serpents.js'
import { ARMS3 } from './arms3_list.js'
import { ARMS4 } from './arms4_list.js'
import { ARMS_ART } from './arms_art.js'
import { SNAKE_ART } from './serpents_art.js'
import { tintOf } from './relicstyle.js'
// ─── Реликвии ───  kind — вид (кто носит и как считается урон), die — кубик, proc — [что вешает, шанс], from — у кого чаще
export const RELICS = {
  u_emberbow: { name: 'Лук Тлеющей Зари', kind: 'bow', die: [2, 6], proc: ['burn', .3], from: ['charred'], lore: 'Тетива из жилы погорельца. Стрела ещё горит, когда долетает.' },
  u_voideye: { name: 'Око Бессонных', kind: 'staff', die: [2, 6], proc: ['weak', .35], from: ['dreameater', 'elflord'], lore: 'Глаз на посохе не моргает. Тёмные эльфы говорят, он смотрит чужие сны.' },
  u_verdant: { name: 'Терновый Завет', kind: 'sword', die: [1, 12], proc: ['venom', .35], from: ['belladonna'], lore: 'Клинок вырос, а не выкован. Каждую весну на гарде распускаются новые листья.' },
  u_icespear: { name: 'Копьё Белой Госпожи', kind: 'axe', die: [1, 12], proc: ['chill', .35], from: ['tollman'], lore: 'Им Белая Госпожа заморозила реку вместе с лодками. Наконечник до сих пор не тает.' },
  u_cinderorb: { name: 'Жезл Пепельного Сердца', kind: 'staff', die: [2, 6], proc: ['burn', .4], from: ['rockgnawer'], lore: 'Внутри шара бьётся что-то тёплое. Раз в минуту. Как то, что спит под Провалом.' },
  u_bloodhammer: { name: 'Молот Рунной Крови', kind: 'mace', die: [2, 8], proc: ['sunder', .35], from: ['undertaker'], lore: 'Руны на бойке пишутся сами. Гробовщик говорил, это имена тех, кого им забили.' },
  u_dawn: { name: 'Рассветный Клинок', kind: 'sword', die: [1, 12], proc: ['mark', .4], from: ['headless', 'captain'], lore: 'Солнце над полем застыло на рассвете. Говорят, кусок того рассвета остался в этой стали.' },
  u_fallen: { name: 'Клинок Павших', kind: 'sword', die: [1, 12], proc: ['drain', .3], from: ['spearghost'], lore: 'Сорок тысяч разжали пальцы. Этот клинок не выпустили. Его держат до сих пор, только невидимо.' },
  u_storm: { name: 'Посох Грозового Кургана', kind: 'staff', die: [2, 6], proc: ['stun45', .25], from: ['ravenmother', 'quartermaster'], lore: 'Над полем гроза не идёт уже сто лет. Вся она здесь.' },
  u_pyre: { name: 'Меч Ольховского Пожара', kind: 'sword', die: [1, 12], proc: ['burn', .35], from: ['ataman', 'smuggler'], lore: 'Выкован из углей сожжённой Ольховки. Пахнет хлебом. Только чуть-чуть.' },
  u_bloodfang: { name: 'Клык Графини', kind: 'sword', die: [1, 12], proc: ['bleed', .4], from: ['countess', 'millwife'], lore: 'Графиня лечила этим ножом людей, пока Царь не предложил ей не стареть.' },
  u_frost: { name: 'Ледяная Присяга', kind: 'sword', die: [1, 12], proc: ['chill', .35], from: ['houndking', 'baron'], lore: 'Рыцари Севера клялись на этом мече. Клятву он помнит лучше их.' },
}
Object.assign(RELICS, SNAKE_RELICS)
export const PROC_NAME = { burn: 'поджог', weak: 'слабость', venom: 'яд', chill: 'холод', sunder: 'раскол брони', mark: 'метка', drain: 'выпивает жизнь', stun45: 'оглушение', bleed: 'кровотечение' }

// ─── Почерк оружия ───  anim — движение героя, hit — что вспыхивает у врага при обычном ударе,
// shot — цвет снаряда для луков и посохов, crit — коронный приём, aura — жизнь в руке
const R = (anim, hit, crit, aura, shot) => ({ anim, hit, crit, aura, shot })
export const SIG = {
  // реликвии
  u_emberbow: R('bow', ['embers #ff8a2e #ffd65a #fff0b0', 'ring #ff7a2e x.8'], ['volley', 'rain #ff8a2e #ffd65a #fff0b0 x1.2', 'embers #ff5a1e #ffb04a #fff0b0 @.2 x1.6', 'pillar #ff5a1e #ff9a3a #ffe08a @.3 x.8'], { c: ['#ff8a2e', '#ffd65a', '#fff0b0'], mode: 'rise', rate: 14 }, ['#ff8a2e', '#fff0b0']),
  u_voideye: R('zapcast', ['voideye #b06af0 #ff4a6a #e8d0ff', 'drain #b06af0 #d8b0ff'], ['summon', 'voideye #8a3af0 #ff3a5a #ffffff x1.7', 'swarm #2a1440 #b06af0 #e8d0ff @.1 x1.3', 'ring #b06af0 @.3 x1.8'], { c: ['#b06af0', '#e8d0ff', '#ff4a6a'], mode: 'orbit', rate: 10 }, ['#b06af0', '#e8d0ff']),
  u_verdant: R('doubleslash', ['cut #9fff5a x1.1', 'leaves #7fe04a #c8ff5a #e8ffb0'], ['whirl', 'arc #9fff5a x1.7', 'leaves #5fc03a #c8ff5a #ffffff @.1 x1.6', 'spikes #4a7a2c #7fe04a #c8ff5a @.25 x1.3'], { c: ['#9fff5a', '#c8ff5a', '#e8ffb0'], mode: 'rings', rate: 7 }),
  u_icespear: R('thrust', ['cut #bfe8ff x1.2', 'frost #8fd8ff #e8f8ff #ffffff'], ['leapchop', 'spikes #8fd8ff #bfe8ff #ffffff x1.6', 'frost #5ab8f0 #e8f8ff #ffffff @.1 x1.6', 'ring #e8f8ff @.2 x1.7'], { c: ['#ffffff', '#bfe8ff'], mode: 'twinkle', rate: 9 }),
  u_cinderorb: R('cast', ['embers #ff7a2e #ffb04a #ffe08a', 'ring #ff5a1e x.9'], ['meteor', 'pillar #ff4a1e #ff9a3a #ffe08a x1.5', 'embers #ff5a1e #ffb04a #fff0b0 @.1 x1.8', 'rocks #3a2226 #ff8a2e @.15', 'ring #ff7a2e @.2 x2'], { c: ['#ff7a2e', '#ffd65a'], mode: 'rise', rate: 12 }, ['#ff7a2e', '#ffe08a']),
  u_bloodhammer: R('slam', ['runes #ff2a3a #ff8a9a #ffd0d8', 'ring #e2304a x1.1', 'splash #8a1424 #e2304a'], ['leapchop', 'runes #ff1a2a #ff6a7a #ffffff x1.7', 'pillar #8a1424 #e2304a #ffb0b8 @.1 x1', 'ring #ff3a4a @.15 x2', 'rocks #3a1418 #e2304a @.1'], { c: ['#ff3a4a', '#ff8a9a'], mode: 'drip', rate: 8 }),
  u_dawn: R('leapchop', ['cut #fff0a0 x1.2', 'stars #ffe08a #fff6d0 #ffffff'], ['iai', 'cut #ffffff @.3 x1.8', 'cut #ffe08a @.36 m x1.8', 'pillar #ffe08a #fff6d0 #ffffff @.4 x1.2', 'stars #ffd04a #fff6d0 #ffffff @.45 x1.7'], { c: ['#ffe08a', '#ffffff'], mode: 'twinkle', rate: 10 }),
  u_fallen: R('slash', ['cut #8affe0 x1.1', 'souls #5affd0 #b8fff0 #ffffff'], ['doubleslash', 'arc #8affe0 x1.6', 'souls #3ad8b0 #b8fff0 #ffffff @.1 x1.8', 'drain #5affd0 #ffffff @.25'], { c: ['#5affd0', '#b8fff0'], mode: 'wisp', rate: 9 }),
  u_storm: R('zapcast', ['chain #ffe85a #ffffff #fff6b0', 'ring #ffe85a x.8'], ['volleycast', 'chain #ffe85a #ffffff #fff6b0 x1.6', 'bolt #ffe85a #ffffff @.1 x1.4', 'chain #fff6b0 #ffffff #ffe85a @.2 x1.3', 'ring #ffe85a @.25 x1.9'], { c: ['#ffe85a', '#ffffff'], mode: 'zap', rate: 6 }, ['#ffe85a', '#ffffff']),
  u_pyre: R('chop', ['cut #ffb04a x1.2', 'embers #ff7a2e #ffb04a #ffe08a'], ['leapchop', 'arc #ff9a3a x1.7', 'pillar #ff4a1e #ff9a3a #ffe08a @.1 x1.2', 'embers #ff5a1e #ffb04a #fff0b0 @.15 x1.8', 'ring #ff7a2e @.2 x1.8'], { c: ['#ff8a2e', '#ffd65a'], mode: 'rise', rate: 13 }),
  u_bloodfang: R('stab', ['cut #ff5a6a x1.1', 'splash #8a1424 #e2304a #ff8a9a'], ['ambush', 'cut #ff3a4a x1', 'cut #ff8a9a @.12 m x1.1', 'cut #ffffff @.24 x1.3', 'drain #e2304a #ff8a9a @.3', 'splash #8a1424 #e2304a #ff8a9a @.3 x1.4'], { c: ['#ff3a4a', '#ff8a9a'], mode: 'drip', rate: 8 }),
  u_frost: R('slash', ['cut #bfe8ff x1.1', 'frost #8fd8ff #e8f8ff #ffffff'], ['spin', 'arc #bfe8ff x1.7', 'frost #5ab8f0 #e8f8ff #ffffff @.1 x1.7', 'spikes #8fd8ff #bfe8ff #ffffff @.2 x1.2'], { c: ['#bfe8ff', '#ffffff'], mode: 'snow', rate: 9 }),
  katana: R('iai', ['cut #ffd0e0 x1.1', 'petals #ff9ac0 #ffd0e0 #f06a9a x.6'], null, { c: ['#ff9ac0', '#ffd0e0'], mode: 'petal', rate: 3 }),
  // оружие первой земли: у каждого свой след
  w_branch: R('slash', ['splinters #6a4c38 #8a6a4a']), w_wood: R('slash', ['splinters #8a6a4a #c8a478', 'ring #e8d8b0 x.6']), w_rust: R('chop', ['cut #c8703a', 'sparks #ffb04a #c8703a #ffe08a']),
  w_knife: R('stab', ['cut #e8f0ff x.8']), w_stone: R('stab', ['rocks #8a8494 #a8a0b0 x.5']), w_short: R('slash', ['cut #ffffff', 'sparks #ffffff #ffe9a0']), w_sickle: R('slash', ['arc #d8ffe8 x.8', 'leaves #9fc06a #c8e08a x.5']),
  w_axe: R('chop', ['cut #ffd08a x1.1', 'splinters #8a6a4a #c8a478']), w_hammer: R('slam', ['ring #ffe9a0 x1.1', 'rocks #8a8494 #c8c0d0 x.7']), w_fork: R('thrust', ['cut #e8dcc0', 'rocks #6a5440 #8a7a5a x.5']),
  w_club: R('bash', ['ring #e8d8b0 x.9', 'splinters #6a4a34 #8a6a4a']), w_sling: R('throw', ['rocks #8a8494 #c8c0d0 x.4']), w_bow: R('bow', ['cut #e8dcc0 x.7']), w_spear: R('thrust', ['cut #ffffff x1.1', 'sparks #ffffff #e8f0ff']),
  w_shovel: R('chop', ['rocks #6a5440 #8a7a5a x.7']), w_hoe: R('chop', ['rocks #6a5440 #8a7a5a x.6', 'leaves #6a8a3c #8aa84a x.4']), w_pick: R('chop', ['sparks #ffffff #c8c0d0', 'rocks #8a8494 #c8c0d0 x.6']), w_pin: R('bash', ['ring #ffffff x.7', 'cloud #f0e8d8 #ffffff x.5']),
  w_pan: R('bash', ['ring #ffffff x1', 'stars #ffe08a #ffffff x.5']), w_torch: R('chop', ['embers #ff7a2e #ffb04a #ffe08a', 'ring #ff7a2e x.6'], null, { c: ['#ff8a2e', '#ffd65a'], mode: 'rise', rate: 9 }), w_bone: R('chop', ['splinters #d8cfc0 #f0e8d8']),
  w_broom: R('spin', ['cloud #c8b89a #e8dcc0 x.6']), w_oar: R('bash', ['splash #4a8aa8 #9fd0dc x.8']), w_orb: R('bash', ['ring #8fe0ff x.9', 'sparks #8fe0ff #ffffff']), w_rod: R('slash', ['splash #4a8aa8 #9fd0dc x.6']), w_poker: R('stab', ['embers #ff7a2e #ffb04a x.6']),
  w_cleaver: R('chop', ['cut #ff9a9a x1', 'splash #8a1424 #e2304a x.5']), w_flail: R('whirl', ['ring #e8f0ff x1', 'rocks #8a8494 #c8c0d0 x.5']), w_saw: R('flurry', ['cut #ffffff x.7', 'splinters #8a6a4a #c8a478']), w_warmer: R('bash', ['embers #ff7a2e #ffd65a x.6', 'ring #ffb04a x.6']),
  w_crook: R('cast', ['leaves #5fc03a #9fff5a x.6'], null, null, ['#9fff5a', '#e8ffb0']), w_quartz: R('cast', ['sparks #e8f8ff #ffffff', 'ring #bfe8ff x.7'], null, null, ['#bfe8ff', '#ffffff']), w_root: R('cast', ['spikes #6a4f34 #8a6a44 x.5'], null, null, ['#9fc06a', '#e8ffb0']),
  w_candles: R('cast', ['embers #ffcf6a #fff0b0 x.7'], null, { c: ['#ffcf6a'], mode: 'rise', rate: 4 }, ['#ffcf6a', '#fff0b0']), w_lantern: R('cast', ['embers #ffcf6a #fff0b0 x.7'], null, { c: ['#ffcf6a'], mode: 'rise', rate: 3 }, ['#ffcf6a', '#fff0b0']),
  w_skull: R('cast', ['drain #8aff6a #c8ffb0', 'souls #6ad08a #c8ffd0 x.6'], null, null, ['#8aff6a', '#c8ffb0']), w_slime: R('cast', ['splash #4fb97c #9fe8b8 x.8'], null, { c: ['#4fb97c', '#9fe8b8'], mode: 'drip', rate: 3 }, ['#4fb97c', '#9fe8b8']),
  w_web: R('cast', ['web #e8e0f4 x.7'], null, null, ['#e8e0f4', '#ffffff']), w_shroom: R('cast', ['cloud #c8a0ff #e8d0ff x.6'], null, { c: ['#c8a0ff'], mode: 'rise', rate: 3 }, ['#c8a0ff', '#e8d0ff']), w_bells: R('cast', ['ring #ffe08a x.9', 'stars #ffe08a #ffffff x.5'], null, null, ['#ffe08a', '#ffffff']),
  w_feathers: R('cast', ['petals #e8e0d0 #c8c0b0 #ffffff x.6'], null, null, ['#e8e0d0', '#ffffff']), w_antler: R('cast', ['spikes #d8cfc0 #a89a80 x.5'], null, null, ['#e8dcc0', '#ffffff']), w_rings: R('cast', ['ring #ffd04a x.7', 'ring #ffffff @.1 x.5'], null, null, ['#ffd04a', '#ffffff']),
  w_geode: R('cast', ['sparks #c890ff #ffffff', 'ring #b06af0 x.7'], null, { c: ['#c890ff'], mode: 'twinkle', rate: 3 }, ['#c890ff', '#ffffff']), w_twig: R('cast', ['stars #ffe08a #ffffff x.5'], null, null, ['#ffe08a', '#ffffff']), w_hand: R('cast', ['claw #d8cfc0 #ffffff x.6'], null, null, ['#d8cfc0', '#ffffff']),
  w_quill: R('cast', ['cut #1a1020 x.6', 'splash #1a1020 #4a3a5a x.4'], null, null, ['#4a3a5a', '#ffffff']), w_coil: R('zapcast', ['chain #8fe0ff #ffffff x.7'], null, null, ['#8fe0ff', '#ffffff']), w_tuner: R('cast', ['ring #ffffff x1', 'ring #bfe8ff @.1 x.7'], null, null, ['#bfe8ff', '#ffffff']),
  w_thorn: R('cast', ['spikes #4a7a2c #7fe04a x.5', 'leaves #5fc03a #9fff5a x.4'], null, null, ['#7fe04a', '#c8ff5a']), w_book: R('cast', ['petals #efe6d0 #d8cfc0 #a82a3a x.6'], null, null, ['#ffd04a', '#ffffff']), w_scroll: R('cast', ['petals #efe6d0 #d8cfc0 x.5'], null, null, ['#efe6d0', '#ffffff']),
  w_ball: R('cast', ['voideye #8fe0ff #e8f8ff #ffffff x.6'], null, { c: ['#8fe0ff'], mode: 'orbit', rate: 3 }, ['#8fe0ff', '#ffffff']), w_candle: R('cast', ['embers #ffcf6a #fff0b0 x.5'], null, { c: ['#ffcf6a'], mode: 'rise', rate: 3 }, ['#ffcf6a', '#fff0b0']),
  w_rune: R('cast', ['runes #8fe0ff #ffffff #bfe8ff x.7'], null, null, ['#8fe0ff', '#ffffff']), w_flask: R('cast', ['splash #8aff6a #e8ffb0 x.6', 'cloud #8aff6a #c8ffb0 x.5'], null, null, ['#8aff6a', '#e8ffb0']), w_doll: R('cast', ['drain #e2304a #ff8a9a x.6'], null, null, ['#ff8a9a', '#ffffff']),
  w_mirror: R('cast', ['sparks #ffffff #e8f0ff', 'cut #ffffff x.6'], null, null, ['#e8f0ff', '#ffffff']), w_censer: R('spin', ['cloud #e8dcc0 #ffffff x.7', 'embers #ffcf6a #fff0b0 x.5'], null, { c: ['#d8d0c0'], mode: 'rise', rate: 3 }, ['#ffcf6a', '#ffffff']), w_kris: R('stab', ['cut #c890ff x.9', 'swarm #2a1440 #b06af0 x.5'], null, null, ['#c890ff', '#ffffff']),
}
Object.assign(SIG, SNAKE_SIG)
// оружие первых земель и змеиное тоже живёт в руке, как реликвия: искры своего цвета
for (const [id, A] of Object.entries({ ...ARMS_ART, ...SNAKE_ART })) { const g = SIG[id]; if (!g || g.aura) continue; const t = tintOf(A).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); g.aura = { c: ['#' + t, '#ffffff'], mode: 'twinkle', rate: 3 } }
// почерк оружия Сада: движение по роду, вспышка по стихии, свечение и частицы в руке
{ const ANIM = { sword: 'slash', axe: 'chop', dagger: 'stab', staff: 'cast', mace: 'bash', bow: 'bow' }, CRIT = { sword: 'leapchop', axe: 'spin', dagger: 'ambush', staff: 'summon', mace: 'slam', bow: 'volley' }
  for (const [id, a] of Object.entries({ ...ARMS3, ...ARMS4 })) { const c = a.gc, x = a.q === 2 ? 1.25 : a.q ? 1.05 : .9; SIG[id] = R(ANIM[a.kind], [`${a.hit} x${(.8 * x).toFixed(2)}`, `ring ${c} x${(.7 * x).toFixed(2)}`], [CRIT[a.kind], `${a.hit} x${(1.6 * x).toFixed(2)}`, `ring ${c} @.15 x${(1.8 * x).toFixed(2)}`, `sparks ${c} #ffffff @.2 x${(1.3 * x).toFixed(2)}`], { c: [c, '#ffffff'], mode: a.mode, rate: 4 + a.q * 3 }, a.kind === 'bow' || a.kind === 'staff' ? [c, '#ffffff'] : undefined) } }

export const relic = id => RELICS[id]
export const sigOf = id => SIG[id]
// у какого врага может выпасть реликвия: у своих хозяев 18%, у любого врага второй земли 0,6%
export function relicDrop(kind, land, rnd = Math.random) {
  if (land < 2) return null; const all = Object.entries(RELICS).filter(x => (x[1].land || 2) === land); for (const [id, r] of all) if (r.from.includes(kind) && rnd() < .18) return id
  if (rnd() < .006) { return all[(rnd() * all.length) | 0][0] } return null
}
