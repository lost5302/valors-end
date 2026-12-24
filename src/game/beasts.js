// Питомцы из Приюта «Тёплый нос» на главной аллее. Ходят следом и дерутся рядом с героем.
//  h.beasts = ['hamster', 'cat']  — кто уже куплен;  h.beast = 'cat' — кто сейчас идёт с героем
//  Каждый ход героя питомец с шансом p кусает сам: k — доля обычного удара героя, fx/fp — чем ещё достаётся врагу.
//  На чистой двадцатке срабатывает его коронный номер (big). Силы подобраны расчётом: node test/balance_all.mjs
const B = (name, price, c, size, p, k, text, big, says, o = {}) => ({ name, price, c, size, p, k, text, big, says, ...o })
export const BEASTS = {
  hamster: B('Хомяк', 2000, '#e8b060', .55, .35, .25, 'Набивает щёки: с каждого врага на 40% больше золота', '', 'Хомяк кусает за палец'),
  hedgehog: B('Ёж', 3500, '#b89a7a', .6, .35, .3, 'Кто бьёт вас, колется об ежа', 'сворачивается и бьёт клубком', 'Ёж катится под ноги', { thorns: .3, on: { k: .8 } }),
  owl: B('Сова', 4500, '#d8c8a8', .7, .4, .3, 'Клюёт в глаза: враг промахивается и бьёт слабее', 'слепит врага на два хода', 'Сова бьёт крыльями', { fx: 'weak', fp: .45, far: 1, on: { k: .5, fx: 'chill' } }),
  cat: B('Кот', 5500, '#9fe8a0', .78, .45, .35, 'Царапается, а в удачный миг мурлычет и лечит', 'лечит четверть здоровья', 'Кот царапает', { on: { heal: .25 } }),
  raccoon: B('Енот', 6500, '#a8a8b8', .72, .45, .35, 'После боя обшаривает врага: каждый пятый раз находит зелье', 'крадёт у врага золото', 'Енот цапает врага', { pot: .2, on: { k: .6, gold: 1 } }),
  turtle: B('Черепаха', 7000, '#7ac08a', .7, .3, .4, 'Прикрывает панцирем: каждый бой начинается со щитом', 'снова поднимает щит', 'Черепаха щиплет врага', { shell: .1, on: { shell: .12 } }),
  goat: B('Коза', 8000, '#f0ece0', .82, .4, .45, 'Бодается, иногда враг теряет ход', 'оглушает врага', 'Коза бодает врага', { fx: 'stun', fp: .14, on: { k: .9, fx: 'stun' } }),
  raven: B('Ворон', 9000, '#8a90c8', .62, .45, .35, 'Метит врага: ваши удары по нему сильнее на треть', 'метит врага и бьёт в темя', 'Ворон клюёт', { fx: 'mark', fp: .25, far: 1, on: { k: 1, fx: 'mark' } }),
  dog: B('Собака', 10000, '#ffd86a', .8, .6, .5, 'Кусает чаще всех и не отстаёт', 'бросается следом с критическим укусом', 'Собака хватает врага', { on: { k: 1.3 } }),
  fox: B('Огненная лиса', 12000, '#ff8a3a', .78, .45, .4, 'Хвост искрит: враг загорается', 'поджигает и рвёт', 'Лиса обжигает врага', { fx: 'burn', fp: .4, on: { k: 1.2, fx: 'burn' } }),
  boar: B('Кабан', 14000, '#c07a5a', .95, .45, .6, 'Таранит и ломает броню врага', 'бьёт клыками и крошит броню', 'Кабан таранит врага', { fx: 'sunder', fp: .3, on: { k: 1.6, fx: 'sunder' } }),
  wolf: B('Волк', 18000, '#ff7a5a', .95, .5, .6, 'Рвёт до крови, а с победы приносит дополнительную добычу', 'рвёт огромным критом', 'Волк рвёт врага', { fx: 'bleed', fp: .3, on: { k: 2.2 } }),
  bear: B('Медведь', 26000, '#a8784a', 1.1, .35, 1.1, 'Бьёт редко, зато лапой в полную силу', 'бьёт вдвое сильнее и заслоняет вас щитом', 'Медведь бьёт лапой', { on: { k: 2, shell: .1 } }),
  griffon: B('Грифон', 40000, '#ffe08a', 1.05, .55, .8, 'Первым падает на врага в каждом бою', 'обрушивается с неба', 'Грифон пикирует', { first: 1, far: 1, on: { k: 2.6 } }),
}
export const ORDER = Object.keys(BEASTS)
export const has = (h, k) => !!h?.beasts?.includes(k)
export const cur = h => (h?.beast && Object.hasOwn(BEASTS, h.beast) && has(h, h.beast) ? h.beast : null)
export const clean = v => (typeof v === 'string' && Object.hasOwn(BEASTS, v) ? v : null)
// покупка: золото списывается, питомец сразу идёт с героем
export function buy(h, k) {
  const b = BEASTS[k]; if (!b || has(h, k) || h.gold < b.price) return false
  h.gold -= b.price; (h.beasts ||= []).push(k); h.beast = k; return true
}
export const take = (h, k) => { if (k === null || has(h, k)) h.beast = k }
export const goldMul = h => (cur(h) === 'hamster' ? 1.4 : 1)
// Ход питомца. roll — что выпало на кубике героя, avg — его обычный удар, max — запас здоровья, st — состояние боя.
// Возвращает null, если зверь зевнул, иначе { k, dmg, heal, ward, gold, stun, fx, big, say }
const FXN = { weak: 'враг ослаблен', chill: 'враг слепнет', mark: 'враг помечен', burn: 'враг горит', sunder: 'броня треснула', bleed: 'кровь', stun: 'враг оглушён' }
export function turn(h, roll, avg, max, st, foe = {}, rand = Math.random) {
  const k = cur(h); if (!k) return null
  const b = BEASTS[k], big = roll === 20 && !!b.on, first = b.first && !st.pounce; st.pounce = 1
  if (!big && !first && rand() >= b.p) return null
  const o = big ? b.on : b, v = .88 + rand() * .24, r = { k, big, c: b.c, far: !!b.far }
  if (o.k) r.dmg = Math.max(1, Math.round(avg * o.k * v))
  if (o.heal) r.heal = Math.max(1, Math.round(max * o.heal))
  if (big && o.shell) { r.ward = Math.round(max * o.shell); st.ward = Math.max(st.ward || 0, r.ward) }
  if (o.gold) r.gold = 5 + Math.round((h.lvl || 1) * 4)
  const fx = o.fx && (big || rand() < b.fp) ? o.fx : null
  if (fx === 'stun') { if (!st.dazed && !st.stun && (!(foe.boss || foe.elite) || rand() < .5)) { st.stun = 1; r.stun = 1; r.fx = fx } }
  else if (fx) { if (fx === 'weak') st.weak = 1; if (fx === 'chill') { st.slow = 2; st.weak = 1 } if (fx === 'mark') st.mark = Math.max(st.mark || 0, big ? 3 : 2); if (fx === 'burn') st.burn = Math.max(st.burn || 0, 2); if (fx === 'bleed') st.bleed = Math.max(st.bleed || 0, 2); if (fx === 'sunder') st.sunder = 1; r.fx = fx }
  r.say = b.says + (r.fx ? `, ${FXN[r.fx]}` : ''); return r
}
// щит черепахи в начале боя и иголки ежа, когда враг попал
export const shell = (h, max) => { const b = BEASTS[cur(h)]; return b?.shell ? Math.round(max * b.shell) : 0 }
export const thorns = (h, avg) => { const b = BEASTS[cur(h)]; return b?.thorns ? Math.max(1, Math.round(avg * b.thorns)) : 0 }
// добыча после победы: волк тащит горсть материалов и иногда вещь, енот — зелье
export const wolfLoot = (h, rand = Math.random) => (cur(h) === 'wolf' ? { mats: true, gear: rand() < .25 } : null)
export const findPot = (h, rand = Math.random) => { const b = BEASTS[cur(h)]; return !!b?.pot && rand() < b.pot }
// для карточки в приюте: как часто и насколько сильно бьёт (0..5)
export const pips = k => Math.max(1, Math.min(5, Math.round(BEASTS[k].p * BEASTS[k].k / .09)))
