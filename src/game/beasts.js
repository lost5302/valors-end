// Питомцы из Приюта «Тёплый нос» на главной аллее. Ходят следом и помогают в бою.
//  h.beasts = ['hamster', 'cat']  — кто уже куплен;  h.beast = 'cat' — кто сейчас идёт с героем
//  Кот, собака и волк срабатывают на чистой двадцатке (на кубике выпало 20). Хомяк работает всегда.
export const BEASTS = {
  hamster: { name: 'Хомяк', price: 2000, c: '#e8b060', size: .55, text: 'Набивает щёки: с каждого побеждённого врага на 40% больше золота', short: '+40% золота с врагов', says: 'Хомяк набил щёки монетами' },
  cat: { name: 'Кот', price: 5500, c: '#9fe8a0', size: .78, text: 'Когда на кубике выпадает 20, кот мурлычет и лечит треть вашего здоровья', short: 'на 20 лечит треть здоровья', says: 'Кот мурлычет' },
  dog: { name: 'Собака', price: 10000, c: '#ffd86a', size: .8, text: 'Когда на кубике выпадает 20, собака бросается следом и бьёт своим критическим укусом', short: 'на 20 добавляет свой крит', says: 'Собака хватает врага' },
  wolf: { name: 'Волк', price: 18000, c: '#ff7a5a', size: .95, text: 'Когда на кубике выпадает 20, волк рвёт врага огромным критом. После каждой победы приносит дополнительную добычу', short: 'на 20 огромный крит, больше добычи', says: 'Волк рвёт врага' },
}
export const ORDER = ['hamster', 'cat', 'dog', 'wolf']
export const has = (h, k) => !!h?.beasts?.includes(k)
export const cur = h => (h?.beast && BEASTS[h.beast] && has(h, h.beast) ? h.beast : null)
export const clean = v => (typeof v === 'string' && Object.hasOwn(BEASTS, v) ? v : null)
// покупка: золото списывается, питомец сразу идёт с героем
export function buy(h, k) {
  const b = BEASTS[k]; if (!b || has(h, k) || h.gold < b.price) return false
  h.gold -= b.price; (h.beasts ||= []).push(k); h.beast = k; return true
}
export const take = (h, k) => { if (k === null || has(h, k)) h.beast = k }
// золото с врага: хомяк
export const goldMul = h => (cur(h) === 'hamster' ? 1.4 : 1)
// что делает питомец, когда на кубике героя выпало 20. avg — средний удар героя, max — запас здоровья
export function on20(h, avg, max, rand = Math.random) {
  const k = cur(h); if (!k) return null; const v = .9 + rand() * .2
  if (k === 'cat') return { k, heal: Math.max(1, Math.round(max / 3)) }
  if (k === 'dog') return { k, dmg: Math.max(2, Math.round(avg * 1.5 * v)) }
  if (k === 'wolf') return { k, dmg: Math.max(3, Math.round(avg * 2.8 * v)) }
  return null
}
// добыча волка после победы: ещё одна горсть материалов и иногда вещь
export const wolfLoot = (h, rand = Math.random) => (cur(h) === 'wolf' ? { mats: true, gear: rand() < .35 } : null)
