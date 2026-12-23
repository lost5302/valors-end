// Море Утонувших Корон: где какой остров, кто там живёт, что в трюме и на что это менять. Только данные и счёт, без картинок.
const { hypot, sin, cos, PI, min, max, round, floor } = Math
export const HARBOR = [0, -338]
// ─── Острова ─── x, z на карте моря, r: размер силуэта, rx/rz: полуоси острова пешком, th: облик, lv: опасность 0..3
export const ISLES = {
  mayak: { n: 'Сгоревший маяк', sub: 'Свет погас, а смотритель осталась', x: -34, z: -700, r: 20, rx: 30, rz: 23, th: 'rock', lv: 1, near: 'К северу от порта' },
  market: { n: 'Рынок Качка', sub: 'Сто плотов и ни одного якоря', x: 270, z: -560, r: 26, rx: 30, rz: 21, th: 'raft', lv: 0, safe: 1, near: 'К востоку от порта, на закат не похож' },
  echo: { n: 'Остров Эха', sub: 'Всё, что здесь сказано, останется', x: -330, z: -580, r: 30, rx: 36, rz: 27, th: 'jungle', lv: 1, near: 'К западу от порта, весь зелёный' },
  clock: { n: 'Часовой остров', sub: 'Приходит и уходит вместе с водой', x: 150, z: -880, r: 22, rx: 27, rz: 20, th: 'sand', lv: 1, tide: 1, near: 'Между рынком и вулканом. Виден, пока вода низкая' },
  horn: { n: 'Горн', sub: 'Гора, которая не спит', x: 470, z: -930, r: 40, rx: 37, rz: 28, th: 'lava', lv: 2, near: 'На востоке, над ним всегда дым' },
  jail: { n: 'Тихая Гавань', sub: 'Плавучая тюрьма Царя. Здесь не кричат: запрещено', x: -470, z: -930, r: 28, rx: 31, rz: 21, th: 'jail', lv: 2, near: 'На западе, под красными флагами' },
  grave: { n: 'Отмель Первых', sub: 'Корабли тех, кто плыл до вас', x: -180, z: -1190, r: 32, rx: 37, rz: 27, th: 'wreck', lv: 2, near: 'К северо-западу от маяка, в тумане' },
  reef: { n: 'Сладкий риф', sub: 'Отсюда не хочется уплывать. В этом и дело', x: 330, z: -1290, r: 28, rx: 34, rz: 25, th: 'coral', lv: 2, near: 'На северо-востоке. Слышно раньше, чем видно' },
  fort: { n: 'Царский Палец', sub: 'Форт показывает, куда плыть нельзя', x: 640, z: -1420, r: 32, rx: 35, rz: 25, th: 'fort', lv: 3, near: 'На краю карты, на востоке' },
  omut: { n: 'Омут', sub: 'Деревья стоят по колено в воде и ждут', x: -600, z: -1590, r: 28, rx: 33, rz: 25, th: 'swamp', lv: 2, near: 'На дальнем западе, где вода зелёная' },
  frost: { n: 'Белая Тётка', sub: 'Льдина, на которой выросли сугробы', x: -120, z: -1740, r: 34, rx: 36, rz: 27, th: 'ice', lv: 3, near: 'На самом севере' },
  turtle: { n: 'Дедушка Мох', sub: 'Остров моргнул. Вам не показалось', x: -560, z: -1240, r: 26, rx: 31, rz: 24, th: 'turtle', lv: 0, safe: 1, swim: 1, near: 'Он плавает. Ищите дым из трубы, который едет' },
  // безымянные: немного припасов, пара сундуков и чья-то история в одну строчку
  s1: { n: 'Сухарь', sub: 'Плоский и твёрдый', x: 130, z: -470, r: 10, rx: 17, rz: 13, th: 'sand', lv: 0, small: 'camp' },
  s2: { n: 'Три пальмы', sub: 'Их четыре. Одна пришла позже', x: -170, z: -480, r: 10, rx: 18, rz: 13, th: 'sand', lv: 1, small: 'boat' },
  s3: { n: 'Пуговица', sub: 'Круглый, с двумя прудами', x: -200, z: -850, r: 11, rx: 18, rz: 14, th: 'jungle', lv: 1, small: 'well' },
  s4: { n: 'Бабкин Зуб', sub: 'Один остался, зато крепкий', x: 330, z: -780, r: 11, rx: 17, rz: 13, th: 'rock', lv: 1, small: 'throne' },
  s5: { n: 'Косточка', sub: 'Кто-то большой не доплыл', x: 90, z: -1130, r: 12, rx: 19, rz: 14, th: 'wreck', lv: 2, small: 'bones' },
  s6: { n: 'Розовая Мель', sub: 'Раковины размером с дом', x: 560, z: -1130, r: 11, rx: 18, rz: 14, th: 'coral', lv: 2, small: 'shell' },
  s7: { n: 'Тихий Угол', sub: 'Два кресла и вид на море', x: -350, z: -1430, r: 11, rx: 18, rz: 13, th: 'jungle', lv: 2, small: 'chairs' },
  s8: { n: 'Осколок', sub: 'Откололся от Белой Тётки и не жалеет', x: 170, z: -1690, r: 12, rx: 18, rz: 14, th: 'ice', lv: 3, small: 'frozen' },
}
export const VENEC = [130, -1480] // водоворот над затонувшим городом
export const KRAKEN = [-300, -1050], SERPENT = [330, -1640], EDGE = [-790, 860, -1900, -330]
export const isleLoc = id => 'isle_' + id, idOf = l => l?.startsWith?.('isle_') ? l.slice(5) : null, onIsle = l => !!l?.startsWith?.('isle_')
// Черепаха плывёт по кругу, Часовой остров всплывает по часам: место одно и то же у всех
export const SWIM = 26 * 60e3, TIDE = 8 * 60e3
export function whereIs(id, t = Date.now()) { const q = ISLES[id]; if (!q.swim) return [q.x, q.z, 0]; const a = (t % SWIM) / SWIM * 2 * PI; return [-560 + cos(a) * 130, -1210 + sin(a) * 170, -a] }
export const risen = (t = Date.now()) => sin(t / TIDE * 2 * PI) < .25
export const untilRise = (t = Date.now()) => { for (let i = 0; i < 480; i++) if (risen(t + i * 1e3)) return i; return 0 }

// ─── Трюм ───
export const HOLD = { wood: ['Доски', '#a8794a'], cloth: ['Парусина', '#eadfc4'], iron: ['Железо', '#9aa4b0'], powder: ['Порох', '#4a4450'] }
export const RANKS = [[0, 'Никто', 'За вас не дают и медяка'], [120, 'Мелкая неприятность', 'Стражники записали имя с ошибкой'], [450, 'Беспокойство', 'За вами ходит один корабль'], [1100, 'Беспорядок', 'Портрет висит в каждой таможне'], [2400, 'Гроза', 'Охотники выходят по двое'], [5000, 'Позор короны', 'Царь выучил ваше имя наизусть']]
export const sea = h => { const s = (h.sea ||= {}); s.hold ||= { wood: 12, cloth: 8, iron: 6, powder: 6 }; s.bounty ||= 0; s.crew ||= {}; s.isles ||= {}; s.prong ||= []; s.heads ||= []; s.kit ||= {}; s.tro ||= []; s.maps ||= []; s.log ||= []; s.sup ||= {}; s.n ||= {}; return s }
export const cap = h => 60 + 30 * (h.sea?.ship?.up?.hull || 0) + (h.sea?.kit?.hold ? 60 : 0)
export const full = h => Object.values(sea(h).hold).reduce((a, b) => a + b, 0)
export function stow(h, o) { const s = sea(h), out = []; for (const [k, n] of Object.entries(o)) { if (!HOLD[k] || !n) continue; const put = max(0, min(n, cap(h) - full(h))); s.hold[k] += put; if (put) out.push(`${HOLD[k][0].toLowerCase()} +${put}`) } return out }
export const enough = (h, o) => Object.entries(o).every(([k, n]) => k === 'gold' ? h.gold >= n : (sea(h).hold[k] || 0) >= n)
export function spend(h, o) { if (!enough(h, o)) return false; for (const [k, n] of Object.entries(o)) k === 'gold' ? (h.gold -= n) : (sea(h).hold[k] -= n); return true }
export const rank = h => { let r = 0; const b = h.sea?.bounty || 0; RANKS.forEach((q, i) => { if (b >= q[0]) r = i }); return r }
export function blame(h, n) { const s = sea(h), a = rank(h); if (h.sea.crew.soika) n = round(n * .75); s.bounty = max(0, s.bounty + n); return rank(h) - a }
export function note(h, t) { const s = sea(h); s.log.unshift([Date.now(), t]); if (s.log.length > 40) s.log.length = 40 }
export const count = (h, k, n = 1) => { const s = sea(h); return (s.n[k] = (s.n[k] || 0) + n) }

// ─── Снаряжение корабля ─── каждая вещь видна на палубе
export const KIT = {
  ram: ['Железный таран', 'Удар носом втрое сильнее, а своему борту почти ничего', { gold: 900, iron: 20, wood: 10 }],
  mortar: ['Мортира «Бабушка»', 'Ещё одна кнопка в бою: навесной снаряд, сам находит врага. Раз в 14 секунд', { gold: 1400, iron: 26, powder: 14 }],
  fire: ['Калёные ядра', 'Третий вид ядер: поджигают паруса и палубу', { gold: 1100, iron: 12, powder: 22 }],
  copper: ['Медная обшивка', 'Скалы, лёд и волны бьют вдвое слабее', { gold: 1200, iron: 24, cloth: 6 }],
  hold: ['Второй трюм', 'Влезает на 60 больше. Пахнет яблоками', { gold: 700, wood: 26, cloth: 8 }],
  lamp: ['Фонарь глубин', 'Светит сквозь туман. Плавучие находки видно издалека', { gold: 800, iron: 8, cloth: 10 }],
}
export const TIERS = [[0, 'Шхуна'], [4, 'Бриг'], [9, 'Корвет'], [15, 'Фрегат']]
export const power = h => { const u = h.sea?.ship?.up || {}; return (u.hull || 0) + (u.guns || 0) + (u.sails || 0) + Object.keys(h.sea?.kit || {}).length }
export const tier = h => TIERS.filter(t => power(h) >= t[0]).at(-1)[1]
export const UPMAX = 5
export const TROPHY = { kraken: ['Щупальце на мачте', 'Кракен'], serpent: ['Челюсть на носу', 'Морской Полоз'], crabking: ['Клешня на корме', 'Краб-Король'], siren: ['Раковина-рог', 'Сирена Аглая'], nobody: ['Чужой штурвал', 'Капитан Никто'], ferapont: ['Царский вымпел вверх ногами', 'Адмирал Ферапонт'] }

// ─── Кого ищут на доске голов ───
export const HEADS = {
  shmyg: { ship: 'Крысиный Хвост', cap: 'Капитан Шмыг', at: [160, -640], hp: 130, dmg: .75, rl: 6.6, sp: 1.05, pay: 500, paint: 'rat', trait: 'keg', text: 'Ворует якоря. У стоящих кораблей', yell: 'Якорь отдашь, и разойдёмся!', talk: 'Шмыг украл якорь и у себя. С тех пор не может остановиться' },
  puzan: { ship: 'Сытый Гусь', cap: 'Капитан Пузан', at: [-420, -760], hp: 230, dmg: .9, rl: 7.6, sp: .7, pay: 800, paint: 'goose', trait: 'mortar', text: 'Потопил три корабля с провизией. Съел все три', yell: 'А что у вас на обед?', talk: 'Кока он берёт в плен первым. Пахом обиделся, что его не взяли' },
  marena: { ship: 'Вдова', cap: 'Марена Вдова', at: [560, -760], hp: 240, dmg: 1.05, rl: 5.2, sp: 1.05, pay: 1200, paint: 'widow', trait: 'ram', text: 'Девять мужей. Все капитаны. Все утонули в хорошую погоду', yell: 'Ты женат? Жаль. Хотя неважно.', talk: 'На корме у неё девять фонарей. Восемь горят' },
  silent: { ship: 'Тишина', cap: 'Немой Гаврила', at: [-700, -1330], hp: 280, dmg: 1.15, rl: 5.4, sp: 1.1, pay: 1600, paint: 'silent', trait: 'fog', text: 'Нападает без единого звука. Свидетели тоже молчат', yell: '…', talk: 'Он не немой. Просто никто ни разу не спросил' },
  ferapont: { ship: 'Закон', cap: 'Адмирал Ферапонт', at: [680, -1180], hp: 420, dmg: 1.3, rl: 4.6, sp: .95, pay: 3000, paint: 'law', trait: 'mortar', big: 1, need: 3, text: 'Объявление о нём висит вверх ногами. Он сам его повесил, чтобы никто не читал', yell: 'Именем короны! Которой именно, уточню позже!', talk: 'Флагман Царя. Уйдёт на дно, и списки розыска сгорят вместе с ним' },
}
export const headOpen = (h, k) => !HEADS[k].need || sea(h).heads.length >= HEADS[k].need

// ─── Прозвище ─── море даёт его само, по делам
export function nickOf(h) {
  const s = h.sea; if (!s) return ''; const n = s.n || {}, L = [[s.end ? 99 : 0, { wear: 'Венценосный', break: 'Дробитель Короны', free: 'Отпустивший Море' }[s.end]], [s.tro?.includes('serpent') ? 40 : 0, 'Гроза Полоза'], [s.tro?.includes('kraken') ? 38 : 0, 'Восемь Из Восьми'], [(n.rob || 0) * 5, 'Чёрный Флаг'], [(n.spare || 0) * 6, 'Добрый Пират'], [(n.dig || 0) * 5, 'Землекоп'], [(n.sunk || 0) * 2.5, 'Топи-Не-Спрашивай'], [(n.save || 0) * 6, 'Рука За Борт'], [Object.keys(s.isles || {}).length * 1.2, 'Везде Побывавший'], [(n.swept || 0) * 7, 'Смытый Дважды']]
  const b = L.filter(q => q[0] >= 6 && q[1]).sort((a, c) => c[0] - a[0])[0]; return b ? b[1] : ''
}

// ─── Припасы на берегу ───
export const RESPAWN = 45 * 60e3
export const supReady = (h, id) => Date.now() >= (h.sea?.sup?.[id] || 0)
// ─── Карты кладов: каждая ведёт на один остров ───
export const CLUES = { s1: 'Там, где спал кто-то худой. Копать у ног', s2: 'Четвёртая пальма знает. Она пришла позже', s3: 'Между двумя прудами, ближе к правому', s4: 'За троном. Короли прячут за спиной', s5: 'Под последним ребром', s6: 'Где раковина смотрит на север', s7: 'Не под креслами. Рядом. Они заметили бы', s8: 'Лёд тоньше там, где он темнее', echo: 'Позади каменной головы. Она не расскажет', clock: 'В тени часов, когда их видно', horn: 'Там, где камень ещё тёплый', reef: 'У сломанной арфы' }
export const freshMap = (h, r = Math.random) => { const s = sea(h), l = Object.keys(CLUES).filter(k => !s.maps.includes(k) && !(s.dug || []).includes(k)); return l.length ? l[floor(r() * l.length)] : null }
export function nearest(x, z, t = Date.now()) { let b = null, d = 1e9; for (const id in ISLES) { if (ISLES[id].tide && !risen(t)) continue; const [a, c] = whereIs(id, t), k = hypot(a - x, c - z) - ISLES[id].r; if (k < d) { d = k; b = id } } return [b, d] }
