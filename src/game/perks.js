import { mods } from './stars.js'
import { shell } from './beasts.js'
// Перки: у каждого класса свои четыре. Один берут при создании, ещё по одному на 4-м и 8-м уровне.
const P = (id, name, ico, text) => ({ id, name, ico, text })
export const PERKS = {
  warrior: [P('wall', 'Каменная кожа', 'shield', 'Броня +2 всегда.'), P('fury', 'Ярость', 'str', 'Здоровья меньше половины: урон +35%.'), P('second', 'Второе дыхание', 'con', 'Раз за бой смертельный удар оставляет 1 здоровья.'), P('riposte', 'Ответный удар', 'sword', 'Враг промахнулся и сразу получает сдачи.')],
  rogue: [P('shadow', 'Удар из тени', 'dagger', 'Первое попадание в бою наносит +60% урона.'), P('venom', 'Отравленный клинок', 'mpot', 'Попадания часто травят врага на 3 хода.'), P('evade', 'Скользкий', 'boot', 'Враги бросают кубик с −2 против вас.'), P('lucky', 'Счастливая монета', 'cha', 'Золота с врагов вдвое больше, замки легче на 3.')],
  mage: [P('pyro', 'Повелитель огня', 'star', 'Поджог жжёт вдвое сильнее и на ход дольше.'), P('spring', 'Источник маны', 'mpot', 'Мана +10 и ещё +3 каждый ход.'), P('ward', 'Чародейский щит', 'shield', 'Бой начинается с щитом, который поглощает урон.'), P('echo', 'Лёгкие чары', 'int', 'Приёмы дешевле на 2 и 4 маны, сильный легче попадает.')],
  priest: [P('bless', 'Благословение', 'star', 'Попадание +2 всегда.'), P('mend', 'Живая вода', 'hpot', 'Зелья и светлые удары лечат в полтора раза лучше.'), P('aura', 'Аура света', 'wis', 'Каждый ход возвращает немного здоровья.'), P('smite', 'Гнев на сильных', 'mace', 'Боссам и вожакам +25% урона.')],
  ranger: [P('eagle', 'Орлиный глаз', 'bow', 'Любая атака критует на 18, 19 и 20.'), P('swift', 'Быстрые ноги', 'boot', 'Бегаете быстрее, побег легче на 5.'), P('trap', 'Капкан', 'key', 'Враг начинает бой раненым на пятую часть, его первый удар слабее.'), P('beast', 'Знаток зверей', 'dex', 'Зверям, паукам и слизням +35% урона.')],
}
export const TRAIT = { human: ['Упрямство', 'Опыта на 10% больше'], elf: ['Острый глаз', 'Попадание +1'], dwarf: ['Крепкая порода', 'Каждый удар по вам слабее на 1'], orc: ['Первая кровь', 'Урон +25% по врагу с полным здоровьем'], ash: ['Рождён в пепле', 'Не горит'] }
const BEASTS = new Set(['slime', 'bigslime', 'wolf', 'alpha', 'spider', 'spinner', 'bat', 'weaver', 'venom', 'grub', 'hound', 'frostwolf', 'crab', 'medusa', 'deepslime', 'moldslime', 'broodqueen'])
export const has = (h, id) => !!h.perks?.includes(id)
export const slots = lvl => 1 + (lvl >= 4) + (lvl >= 8)
export const free = h => Math.max(0, Math.min(4, slots(h.lvl)) - (h.perks?.length || 0))
export function learn(h, id) { if (!free(h) || has(h, id) || !PERKS[h.cls].some(p => p.id === id)) return false; (h.perks ||= []).push(id); return true }
export const opening = (h, mob) => { if (mob && has(h, 'trap') && mob.hp === mob.max) mob.hp -= Math.round(mob.max * .2); const w = (has(h, 'ward') ? 6 + h.lvl * 3 : 0) + (mods(h).ward || 0) + (mob && !mob.dummy && !mob.soft ? shell(h, h.hp) : 0); return { guard: 0, cd: {}, ...(w && { ward: w }), ...(has(h, 'trap') && { weak: 1 }) } }
// во сколько раз сильнее удар
export function boost(h, mob, st, maxHp) { let k = 1; if (has(h, 'fury') && h.hp < maxHp / 2) k += .35; if (has(h, 'shadow') && !st.struck) k += .6; if (has(h, 'smite') && (mob.boss || mob.elite)) k += .25; if (has(h, 'beast') && BEASTS.has(mob.kind)) k += .35; if (h.race === 'orc' && mob.hp === mob.max) k += .25; return k }
