// Рынок людей-змей: дома, жители лавок, прилавки. Рынок у всех один, поэтому редкости, запасы и поручения
// выбираются по дню: у всех игроков в один день одинаковые.
import * as R from './rules.js'
import * as L from './loot.js'
import { WEAR, pickWear } from './wear.js'
import { ARMS } from './skills.js'
import { RELICS } from './relics.js'
import { SNAKE_RELICS, SNAKE_MATS, OILS } from './serpents.js'
export const day = () => Math.floor(Date.now() / 864e5)
export const seeded = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const deck = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
// ─── Дома ───  x,z — середина, w,d,h — размер, dx — где дверь, roof — крыша, c — её цвет, s — свет, ic — вывеска
const D = (id, name, x, z, roof, c, s, ic, o = {}) => ({ id: 'in_g_' + id, name, x, z, w: 4.8, d: 3.8, h: 2.5, dx: 0, roof, c, s, ic, wall: '#7d6a54', ...o })
export const DENS = [
  D('blade', 'Оружейная «Клык»', -13.2, 2.8, 'scale', '#8a2f3a', '#ff7a4a', 's_fang', { wall: '#5e5058' }), D('scale', 'Бронник «Чешуя и шёлк»', -20.8, 2.8, 'coil', '#2f7a6a', '#3ff0d8', 'gs_nagaplate', { wall: '#4f6a62' }), D('craft', 'Мастерская «Старая кожа»', -28.4, 2.8, 'shell', '#c8b88a', '#ffb04a', 'gs_shedcoat', { wall: '#7a6248' }),
  D('oils', 'Масловарня Оши', -16, 11.4, 'shroom', '#b8455a', '#8be05a', 'oil_viper', { wall: '#6a7450' }), D('swap', 'Меняльная «Вес и мера»', -23.8, 11.4, 'scale', '#4a7a34', '#c8ff5a', 'nagabead', { wall: '#6e6a4c' }),
  D('gems', 'Ювелир «Змеиный глаз»', 22, 5.2, 'eye', '#6a3a8a', '#b088ff', 'gs_eyecharm', { wall: '#5a4a6e' }), D('rare', 'Лавка диковин', 14, -6.6, 'crystal', '#4aa8c8', '#8ad8ff', 's_glass', { wall: '#48607a' }),
  D('guild', 'Дозор Рынка', 14.6, 17.2, 'pagoda', '#a84a2a', '#ffb04a', 's_spear', { wall: '#7a5a40' }), D('race', 'Змеиные бега', 22.2, 17.6, 'tent', '#d8a03a', '#ff8ac8', 'gs_ouroboros', { wall: '#8a4a5a' }),
  D('bath', 'Лотосовые купели', -3.6, 23.6, 'lotus', '#e86ab0', '#ff8ac8', 'lotus', { wall: '#5a7a80' }), D('brew', 'Зельевар «Третий глоток»', -12, 28, 'flask', '#3a8a7a', '#5affe0', 'hpot', { wall: '#6a5a48' }),
]
export const TREE = { id: 'in_g_tree', name: 'Таверна «Дупло»' }
export const DEN_NAME = { in_g_tree: TREE.name, ...Object.fromEntries(DENS.map(d => [d.id, d.name])) }
// мощёные дворики и улочки: x0,x1,z0,z1
export const PAVED = [[-31.4, -9, 4.4, 8.6], [-27, -10, 13, 16.2], [18, 26, 7, 9.6], [10.6, 26, 19, 22], [10.8, 17, -5, -2.4], [-7, 1, 25.4, 27.6], [-15, -8, 29.8, 32.2]]
export const paved = (x, z) => Math.hypot(x, z - 11) < 15.2 || PAVED.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)

// ─── Кто внутри ───
const nag = (skin, o = {}) => ({ skin, eye: '#ffe04a', glowEyes: 1, ...o })
const P = (id, n, job, race, look, says, topics, tail) => ({ id, n, job, race, look, about: says, says, topics, ...(tail && { naga: 1, tail }) })
export const DEN_FOLK = {
  tree: [[P('dora', 'Дорра', 'хозяйка «Дупла»', 'human', nag('#7aa870', { fem: 1, long: 1, hair: '#2a5a3a', cloak: '#6a3a2a', tint: '#ffb04a' }), ['Садись. Дерево не против, я спрашивала.', 'Пей, пока тёплое. Остывшее оно начинает петь.'], [['Кто построил таверну?', 'Никто. Дерево устало стоять пустым и открыло дверь. Я просто принесла кружки.'], ['Что в кружке?', 'Лотос, мёд и то, о чём лучше спрашивать после второй.'], ['Есть новости?', 'Старая Кожа опять ползала по руслу. Стража считает раны. Говорят, их ставят все, даже те, кого я в глаза не видела.']], '#5a8a50'), 0, -4.35, 0],
    [P('dud', 'Дуд', 'играет за ужин', 'elf', { hair: '#d8c8a0', cloak: '#3a5a7a', tint: '#ff8ac8' }, ['Я играл королям. Один даже слушал.', 'Эта песня про тебя. Прости, конец пока плохой.'], [['Сыграй что-нибудь', 'Сыграю про мальчика, который боялся темноты и потому зажёг её.', 'song'], ['Давно ты здесь?', 'С прошлого припева.']]), -5.4, .2, 2], [P('moh', 'Мохк', 'пьёт с корнями', 'dwarf', { beard: 1, hair: '#5a7a3a', cloak: '#4a4a3a', tint: '#8be05a' }, ['Корни пьют. Я пью. Мы понимаем друг друга.', 'Не наступи на Гришу. Гриша гриб.'], [['Кто такой Гриша?', 'Гриб. Очень воспитанный.'], ['Ты в порядке?', 'Нет. Но с видом на люстру.']]), 5.2, 1.6, 3]],
  blade: [[P('zherr', 'Жерр', 'точит клыки', 'orc', nag('#a85a4a', { hair: '#1a1014', beard: 1, cloak: '#4a2028', tint: '#ff7a4a' }), ['Меч без хозяина скучает. Возьми, не мучай.', 'Держи за тупую сторону. Да, люди путают.'], [['Из чего клинки?', 'Клыки, стекло, упрямство. Железо здесь ржавеет за ночь, потому что ему снится море.'], ['Какой лучший?', 'Тот, который ты успел достать.']], '#8a4030'), 0, -4.1, 0], [P('kri', 'Крия', 'подмастерье', 'human', nag('#c08a70', { fem: 1, hs: 'pony', hair: '#c84a2a', cloak: '#5a3a2a', tint: '#ffd04a' }), ['Мастер говорит бить ровно. Я бью громко.', 'Этот нож я сделала сама! Он кривой нарочно.'], [['Покажи работу', 'Вон та сабля. Нет, левее. Нет, это крючок для плаща.']], '#a05a3a'), -4.9, -1.2, 0]],
  scale: [[P('shelle', 'Шелле', 'шьёт из старых кож', 'human', nag('#5aa8a0', { fem: 1, hs: 'bun', hair: '#e8e0c8', cloak: '#1f5a60', tint: '#3ff0d8' }), ['Повернись. Ещё. Плечи у тебя человеческие, исправим.', 'Чужая кожа греет, пока помнит хозяина.'], [['Чья это кожа?', 'Своя! Мы меняем её каждую весну. Выбрасывать жалко, носить второй раз стыдно, а продать прилично.'], ['Подбери мне что-нибудь', 'Всё, что на виду, сшито под твою руку. Я видела, как ты вошёл.']], '#2f8a80'), 0, -4.1, 0]],
  craft: [[P('orrek', 'Оррек', 'мастер на все хвосты', 'dwarf', { beard: 1, hair: '#e8e4dc', cloak: '#6a4a2a', tint: '#ffb04a' }, ['Верстак свободен. Пальцы береги, новых не продаю.', 'Скорлупа крепче доски, если уговорить.'], [['Открой верстак', 'Всё на месте. Клей живой, не дразни.', 'craft'], ['Как ты сюда попал?', 'Чинил королю сапог. Сапог сказал: пойдём отсюда. Я пошёл.']]), 0, -4.1, 0]],
  oils: [[P('oshka', 'Ошка', 'сестра Оши', 'human', nag('#b0a050', { fem: 1, messy: 1, hair: '#4a3a1a', cloak: '#6a5a1c', tint: '#8be05a' }), ['Оши варит. Я продаю. Поэтому у нас есть крыша.', 'Не лизать. Табличка висит не для красоты.'], [['Какое масло взять?', 'На змей чешуерезное, на змеелюдов изгнанника. Не знаешь, на кого идёшь? Бери кровавое, крови не бывает мало.'], ['Кто вы с Оши?', 'Из одного яйца. Он вылез первым и до сих пор гордится.']], '#8a7a30'), 0, -4.1, 0]],
  swap: [[P('vess', 'Весс', 'меняла', 'human', nag('#8ab05a', { bald: 1, bd: 1, hair: '#e8e0c0', robe: '#3a5a2a', trim: '#ffd04a', cloak: '#2a4a20', tint: '#c8ff5a' }), ['Вес не врёт. Врут те, кто кладёт палец на чашу.', 'Сегодня чешуя в цене. Завтра в супе.'], [['Почему цены меняются?', 'Потому что меняется Сад. Утром он хочет клыков, вечером жемчуга. Я только записываю.'], ['Тебя грабили?', 'Один раз. Вон он, стоит у входа, держит дверь.']], '#6a8a3a'), 0, -4.1, 0]],
  gems: [[P('iol', 'Иоль', 'ювелир, один глаз свой', 'ash', nag('#9a80c0', { fem: 1, long: 1, hair: '#e8d8ff', cloak: '#4a2a6a', tint: '#ffd04a' }), ['Не моргай. Камень тоже смотрит.', 'Этот амулет выбирал тебя всё утро. Капризный.'], [['Камни живые?', 'Они помнят. Это почти то же самое, только молча.'], ['Куда делся второй глаз?', 'В кольце у Ашшура. Я всё ещё вижу через него. Скучный у него потолок.']], '#7a5aa8'), 0, -4.1, 0]],
  rare: [[P('oni', 'Господин Никто', 'продаёт редкое', 'elf', { hair: '#d8f0ff', cloak: '#1c2a4a', tint: '#8ad8ff', eye: '#8ad8ff', glowEyes: 1 }, ['Шесть вещей. На рассвете их не будет, и меня тоже.', 'Я не торгую. Я помогаю вещам переехать.'], [['Откуда вещи?', 'Их хозяева больше не возражают.'], ['Почему такие цены?', 'Дешёвое не запоминают. А эти клинки хотят, чтобы их запомнили.'], ['Как тебя зовут?', 'Я уже ответил.']]), 0, -4.1, 0]],
  guild: [[P('harr', 'Харр', 'писарь дозора', 'human', nag('#9a6a50', { hair: '#3a2a20', beard: 1, plate: '#8a6a3a', trim: '#ffd04a', cloak: '#7a2f2c', tint: '#ffb04a' }), ['Три дела в день. Больше не выдерживает бумага.', 'Имя впиши разборчиво. Если что, так и высечем.'], [['Что за дела?', 'Змеи кусают путников, путники кусают змей. Мы за то, чтобы первых было поменьше.'], ['Кто платит?', 'Рынок. Мёртвые покупатели плохо покупают.']], '#7a4a34'), 0, -4.1, 0], [P('ruza', 'Руза', 'ветеран дозора', 'orc', { fem: 1, hs: 'braids', hair: '#8a8a8a', cloak: '#5a2a24', tint: '#c8c0b0', plate: '#6a6a72', trim: '#ffb04a' }, ['Горгона? Смотри ей в сапоги. У неё нет сапог, вот и думай.', 'Я билась с Ашшуром. Он помнит, а я записала.'], [['Дай совет', 'Против горгон держи масло изгнанника. Против страха ничего не держи, пусть идёт рядом.'], ['Как потерять руку?', 'Быстро. Не советую повторять.']]), 4.9, .6, 3]],
  race: [[P('zuzu', 'Зузу', 'держит бега', 'human', { hair: '#ffd04a', mohawk: 0, cloak: '#8a2a5a', tint: '#ffd04a' }, ['Ставки, ставки! Змеи не лгут, врут только коэффициенты!', 'Полосатый сегодня злой. Злые бегут прямо.'], [['Змеям не больно?', 'Им? Они требуют второй забег! Это я выдохся.'], ['Как выбрать?', 'Любимчик приходит чаще и платит меньше. Старая честная жадность.']]), -5.6, .75, 0]],
  bath: [[P('lian', 'Лиан', 'смотрит за водой', 'human', nag('#80c0c0', { fem: 1, long: 1, hair: '#ff9ad0', cloak: '#e8dce8', tint: '#ff8ac8' }), ['Обувь здесь, тревоги тоже здесь. Обувь потом вернём.', 'Вода помнит всех, но никому не рассказывает.'], [['Почему вода светится?', 'Лотосы спят на дне и видят сны. Сны тёплые, вода от них тоже.'], ['Змеям можно?', 'Змеям по вторникам. Сад не знает, что такое вторник, поэтому всегда.']], '#4aa0a0'), 0, -4.1, 0]],
  brew: [[P('glot', 'Глотт', 'зельевар', 'dwarf', nag('#70a890', { beard: 1, hair: '#2a4a4a', cloak: '#2a5a52', tint: '#5affe0' }), ['Первый глоток горький, второй смелый, третий бесплатный. Шучу.', 'Если пузырится синим, отойди. Если зелёным, беги.'], [['Из чего зелья?', 'Из честных трав. И одной нечестной, для вкуса.'], ['Ты сам их пьёшь?', 'Я? Я же вижу, что туда кладу.']]), 0, -4.1, 0]],
}
// ещё пятеро ходят по улицам
export const MORE_WALKERS = [
  P('tissa', 'Тисса', 'разносит письма', 'human', nag('#8ac090', { fem: 1, hs: 'pony', hair: '#e86a3a', cloak: '#3a6a8a', tint: '#8ad8ff' }), ['Письмо для тебя? Нет. Но я проверю ещё раз завтра.', 'Самый длинный адрес: «Матери Кож, в собственные руки». Рук у неё нет.'], [['Кому письма?', 'Тем, кто наверху. Их не забирают. Я всё равно ношу.']], '#5a9a6a'),
  P('bur', 'Бурр', 'грузчик', 'orc', { hair: '#2a2a2a', cloak: '#6a5a3a', tint: '#ffb04a' }, ['Посторонись, несу! Что несу, не помню.', 'Ящик шипит. Мне за это не доплачивают.'], [['Что в ящиках?', 'Скорлупа, чешуя, один раз был поэт.']]),
  P('ama', 'Бабушка Ама', 'выгуливает хвост', 'human', nag('#c0b080', { fem: 1, hs: 'bun', hair: '#f0ece0', cloak: '#6a3a5a', tint: '#ff8ac8' }), ['В моё время кожу меняли молча!', 'Ты ел? Не отвечай, я вижу.'], [['Как молодёжь?', 'Ползают боком. Говорят, модно.'], ['Угостите чем-нибудь?', 'На, держи. Не спрашивай, что это. Полезное.', 'meal']], '#9a8a50'),
  P('riko', 'Рико', 'ищет вход обратно', 'human', { messy: 1, hair: '#4a3a2a', cloak: '#4a5a3a', tint: '#c8ff5a' }, ['Вход был где-то тут. Он просто стесняется.', 'Я тут на минутку. Какой сейчас год?'], [['Ты заблудился?', 'Нет! Я осматриваюсь. Четвёртый год.']]),
  P('nim', 'Ним', 'продаёт сны в банках', 'ash', nag('#a090d0', { fem: 1, long: 1, hair: '#3a2a6a', cloak: '#2a1c4a', tint: '#b088ff' }), ['Сон про море, почти не ношеный!', 'Кошмары со скидкой. Берут подарить.'], [['Чьи это сны?', 'Тех, кто забыл их утром. Значит, ничьи.']], '#6a5aa0'),
]
// ─── Товары ───
const own = cls => R.CLASSES[cls].weapon
// первый взгляд решает: у прилавков лежит то, что подходит герою, а запас меняется раз в десять минут
const shelves = {}
export function stock(kind, h, land = 3) {
  const key = kind; const s = shelves[kind]; if (s && s.lvl === h.lvl && s.id === h.id && s.land === h.land && Date.now() - s.t < 6e5) return s.items; const top = Math.max(land, h.land || 1), rq = () => R.shopRars(h.lvl, 1)[0]; const was = R.where.land; R.where.land = land; let items
  const wear = (gen, n) => { const l = []; for (let i = 0; i < 200 && l.length < n; i++) { const rar = rq(), id = pickWear(gen, h.cls, rar, Math.random, land); if (!l.some(x => x.icon === id)) l.push(R.tune(R.makeItem(h.lvl + (Math.random() < .3 ? 1 : 0), rar, id), top)) } return l }
  kind = { psail: 'scale', panchor: 'blade', plost: 'gems' }[kind] || kind; try { items = kind === 'hunt' ? wear('armor', 8) : kind === 'sut' ? [...wear('armor', 5), ...[own(h.cls), ...ARMS[h.cls], ...ARMS[h.cls]].slice(0, 7).map(b => R.tune(R.makeItem(h.lvl, rq(), b), top))] : kind === 'blade' ? [own(h.cls), own(h.cls), own(h.cls), ...ARMS[h.cls], ...ARMS[h.cls], ...ARMS[h.cls]].slice(0, 10).map(b => R.tune(R.makeItem(h.lvl + (Math.random() < .3 ? 1 : 0), rq(), b), top)) : kind === 'scale' ? wear('armor', 12) : wear('amulet', 6) } finally { R.where.land = was }
  items.sort((a, b) => a.price - b.price); shelves[key] = { lvl: h.lvl, id: h.id, land: h.land, t: Date.now(), items }; return items
}
export const taken = (kind, it) => { const s = shelves[kind]; if (s) s.items = s.items.filter(x => x !== it) }
// шесть клинков на день, по одному каждого рода, чтобы нашлось любому классу
const KIN = [['sword'], ['dagger'], ['axe', 'mace', 'spear', 'hammer', 'scythe', 'glaive'], ['bow', 'crossbow'], ['staff', 'wand']]
export function rarities(d = day()) { const r = seeded(d * 7919 + 13), ids = deck(Object.keys(SNAKE_RELICS), r), o = KIN.map(k => ids.find(i => k.includes(RELICS[i].kind))).filter(Boolean); return [...o, ...ids.filter(i => !o.includes(i))].slice(0, 6) }
export const rarePrice = (h, id) => R.buyPrice(h, Math.round((12 + h.lvl * 7) * 70 * R.landPower(3)))
// масла: чем хитрее, тем дороже
const DEAR = { gold: 2.2, king: 2, leech: 1.6, eel: 1.6, dream: 1.5 }
export const oilPrice = (h, k) => R.buyPrice(h, Math.round((46 + h.lvl * 6) * (DEAR[k] || 1)))
export const OIL_IDS = Object.keys(OILS)
// меняла: цена на материал гуляет от 0.7 до 1.6 обычной, продаёт втрое дороже, покупает по дневной цене
const PLAIN = Object.entries(SNAKE_MATS).filter(([, m]) => m.lvl <= 10).map(([k]) => k)
export const rate = (id, d = day()) => { let n = 0; for (const c of id) n = (n * 31 + c.charCodeAt(0)) | 0; return Math.round((.7 + seeded(n + d * 101)() * .9) * 20) / 20 }
export const mats = (d = day()) => deck(PLAIN, seeded(d * 31 + 7)).slice(0, 7).map((id, i) => ({ id, n: 4 + (i * 3 + d) % 5 }))
export const matBuy = (h, id) => R.buyPrice(h, Math.ceil(L.matPrice(id) * rate(id) * 3)), matSell = id => Math.max(1, Math.round(L.matPrice(id) * rate(id) * .5))
export const bought = (h, key) => (h.mkt?.d === day() && h.mkt.b?.[key]) || 0
export const note = (h, key, n = 1) => { if (h.mkt?.d !== day()) h.mkt = { d: day(), b: {} }; h.mkt.b[key] = (h.mkt.b[key] || 0) + n }
// ─── Торг ───  один раз в день с каждым продавцом: кость и обаяние против упрямства
export const HAG = { tries: 1, dc: 13 }
export const deal = (h, shop) => (h.mkt?.d === day() && h.mkt.t?.[shop]) || 0
export function haggle(h, shop, roll) { if (deal(h, shop)) return 0; note(h, 'talk'); const b = R.mod(h.st.cha), n = roll === 20 ? .75 : roll === 1 ? 1.1 : roll + b >= HAG.dc ? .85 : 1; (h.mkt.t ||= {})[shop] = n; return n }
export const priced = (h, shop, p) => Math.max(1, Math.round(p * (deal(h, shop) || 1)))
// ─── Поручения дозора ───
const JOBS = [['viper', 6, 'Гадюки у колодца'], ['spitcobra', 5, 'Плюются в прохожих'], ['glasssnake', 5, 'Осколки на тропе'], ['twinhead', 4, 'Спор на две головы'], ['nagaspear', 5, 'Копейщики Ашшура'], ['nagasinger', 4, 'Тише, песня'], ['venompriest', 3, 'Жрецы без храма'], ['gorgon', 3, 'Каменный взгляд'], ['husk', 6, 'Пустые ходят']]
export const jobs = (d = day()) => deck(JOBS.filter(j => R.MOBS[j[0]]), seeded(d * 53 + 5)).slice(0, 3)
const page = h => (h.duty?.d === day() ? h.duty : (h.duty = { d: day(), k: [0, 0, 0], got: [0, 0, 0] }))
export const duty = h => (h.duty?.d === day() ? h.duty : { k: [0, 0, 0], got: [0, 0, 0] })
export function dutyKill(h, kind) { if (!h.garden) return []; const l = jobs(), i = l.findIndex(j => j[0] === kind); if (i < 0) return []; const p = page(h); if (p.k[i] >= l[i][1]) return []; p.k[i]++; return [{ q: { name: 'Дозор: ' + l[i][2].toLowerCase(), n: l[i][1] }, n: p.k[i], full: p.k[i] === l[i][1] }] }
export const dutyPay = (h, i) => { const l = jobs()[i]; return { gold: Math.round((60 + h.lvl * 14) * (1 + l[1] % 3 * .2)), xp: 40 + h.lvl * 16, oil: OIL_IDS[(day() * 3 + i * 5) % OIL_IDS.length] } }
export function dutyDone(h, i) { const p = page(h), l = jobs(); if (p.got[i] || p.k[i] < l[i][1]) return null; p.got[i] = 1; const w = dutyPay(h, i); h.gold += w.gold; h.oils ||= {}; h.oils[w.oil] = (h.oils[w.oil] || 0) + 1; return { ...w, up: R.gainXp(h, w.xp), all: p.got.every(Boolean) } }
// ─── Бега ───
export const RUNNERS = [['Полосатый', '#ff9a4a', '#ffe08a'], ['Лунная', '#a8b8ff', '#ffffff'], ['Крапива', '#6ad05a', '#d8ff8a'], ['Розовый Шнур', '#ff7ab8', '#ffe0f0']]
export const RACES = 12
// сила змей меняется каждый забег; выплата = 0.92 / шанс, поэтому долго обыгрывать дом нельзя
export function card(rand = Math.random, own = 0) { const w = RUNNERS.map((_, i) => (own && !i ? own * (.8 + rand() * .4) : .6 + rand() * 1.4)), s = w.reduce((a, b) => a + b, 0); return w.map(x => ({ p: x / s, odds: Math.max(1.3, Math.round(.92 / (x / s) * 10) / 10) })) }
export const winner = (c, rand = Math.random) => { let r = rand(); for (let i = 0; i < c.length; i++) if ((r -= c[i].p) < 0) return i; return c.length - 1 }
export const maxBet = h => Math.min(500, 40 + h.lvl * 15)
export const BATHS = [['Чаша лотоса', 'Мягкая вода затягивает раны', { hp: 22 }, 1, '#ff8ac8'], ['Лунная чаша', 'Мысли становятся прозрачными', { mp: 18 }, 1, '#a8b8ff'], ['Чешуйчатая чаша', 'Кожа грубеет, как у местных', { ac: 1, hp: 8 }, 1.5, '#3ff0d8'], ['Чаша охотника', 'Каждый шорох слышен', { hit: 1, crit: 3 }, 1.7, '#ffcf3a']]
export const TREATS = [['Лепёшка с мышью', 'Без мыши вчерашние', { hp: 14 }, 1], ['Суп из лунного гриба', 'Светится и внутри тоже', { mp: 12 }, 1], ['Острый хвостик', 'Рука сама тянется к мечу', { hit: 1, hp: 6 }, 1.4], ['Медовый скорпион', 'Хрустит удачей', { gold: 18 }, 1.7]]
void WEAR
