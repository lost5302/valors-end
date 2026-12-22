// Доска заданий. Раз в EVERY минут на неё прикалывают ОДНУ новую листовку, а у несорванных меняется количество.
import { stat } from './journal.js'
import { dutyKill } from './market.js'
export const EVERY = 10 * 60e3, SLOTS = 6, MAX_ON = 3
// ev — что засчитывается; n — от и до; g/x — золото и опыт за единицу; mob/ico — картинка; lvl — с какого уровня
const Q = (id, name, ev, n, g, x, o) => ({ id, name, ev, n, g, x, lvl: 1, ...o })
export const POOL = [
  Q('slime', 'Липкая дорога', 'kill:slime', [2, 6], 11, 9, { mob: 'slime', goal: 'Победить слизней', text: ['Тракт залеплен так, что телега Гора приклеилась. Вместе с Гором.', 'Слизень съел вывеску. Она была про слизней.', 'Гонцы Царя требуют чистой дороги. Нам бы и самим не помешало.'] }),
  Q('wolf', 'Вой у частокола', 'kill:wolf', [2, 6], 17, 14, { mob: 'wolf', goal: 'Победить волков', text: ['Подходят к воротам каждую ночь и стучат. Вежливо, но страшно.', 'Пастух считает овец и каждый раз засыпает раньше, чем плачет.', 'Старики говорят, волки злее с тех пор, как тут проходил Царь.'] }),
  Q('goblin', 'Карманники из чащи', 'kill:goblin', [3, 7], 18, 15, { mob: 'goblin', goal: 'Победить гоблинов', text: ['Стащили казну пекаря. Вернули рецепт с поправками.', 'Украли носки всей улицы. Холодает.', 'Объясните им, что чужое брать нельзя. Можно мечом.'] }),
  Q('spider', 'Шёлк для ткача', 'kill:spider', [2, 6], 26, 22, { mob: 'spider', lvl: 2, goal: 'Победить пауков', text: ['Весне нужны нитки. Паукам нужна Весна. Решите спор.', 'Плетут сети у старого портала. Кто-то уже попался, слышно, как ругается.'] }),
  Q('orc', 'Железный Клык', 'kill:orc', [3, 7], 36, 30, { mob: 'orc', lvl: 3, goal: 'Победить орков из лагеря', text: ['Орки Царя встали лагерем посреди леса и берут пошлину за воздух.', 'Бром просил передать: это не наши орки. Наши суп едят.'] }),
  Q('dungeon', 'Чистка подвалов', 'dungeon', [5, 12], 19, 17, { mob: 'skeleton', lvl: 2, goal: 'Победить обитателей подземелий', text: ['Под городом шумно. Жильцы сверху жалуются на жильцов снизу.', 'Любое подземелье сойдёт. Они всё равно каждый раз разные.'] }),
  Q('boss', 'Хозяин подземелья', 'boss', [1, 2], 230, 190, { mob: 'kingbone', goal: 'Победить боссов', text: ['Найти ключ, открыть дверь, победить того, кто за ней. Вернуться.', 'Писарь просит описать его внешность. По возможности живым почерком.'] }),
  Q('t_crypt', 'Тише, покойники', 'theme:crypt', [1, 1], 290, 230, { mob: 'ghoul', lvl: 2, theme: 'crypt', goal: 'Победить босса Забытого склепа', text: ['Мёртвые поют хором. Фальшивят. Прекратите это.'] }),
  Q('t_nest', 'Восемь ног беды', 'theme:nest', [1, 1], 290, 230, { mob: 'venom', lvl: 2, theme: 'nest', goal: 'Победить босса Паучьего логова', text: ['Матка отложила кладку. Если не успеть, шёлка будет слишком много.'] }),
  Q('t_forge', 'Погасить горн', 'theme:forge', [1, 1], 300, 240, { mob: 'imp', lvl: 3, theme: 'forge', goal: 'Победить босса Пепельной кузни', text: ['Внизу куют мечи. Не для нас. Харда слышит и не спит.'] }),
  Q('t_ice', 'Холод из-под земли', 'theme:ice', [1, 1], 300, 240, { mob: 'frostwolf', lvl: 3, theme: 'ice', goal: 'Победить босса Ледяных чертогов', text: ['В погребе таверны замёрз эль. Это уже не шутки.'] }),
  Q('t_temple', 'Солёная вода в колодце', 'theme:temple', [1, 1], 300, 240, { mob: 'crab', lvl: 3, theme: 'temple', goal: 'Победить босса Затопленного храма', text: ['До моря месяц пути, а в колодце краб. Разберитесь.'] }),
  Q('t_fungal', 'Грибная лихорадка', 'theme:fungal', [1, 1], 290, 230, { mob: 'sporeling', lvl: 2, theme: 'fungal', goal: 'Победить босса Грибных пещер', text: ['Мирон съел светящийся гриб и теперь читает в темноте. Без свечи.'] }),
  Q('bandit', 'Дорожный налог', 'kill:bandit', [3, 7], 46, 40, { mob: 'bandit', lvl: 6, goal: 'Победить разбойников на Поле битвы', text: ['На тракте берут пошлину. Квитанций не дают, зато дают по шее.', 'Обоз с мукой дошёл до беженцев пустым. Даже мешки сняли.'] }),
  Q('knight', 'Чужие гербы', 'kill:knight', [3, 6], 58, 50, { mob: 'knight', lvl: 7, goal: 'Победить рыцарей Царя', text: ['Рыцари Еревана считают, что война ещё идёт. Переубедите их.', 'Писарь видел царский приказ: «Живых не оставлять, мёртвых пересчитать».'] }),
  Q('vampire', 'Чеснок не помогает', 'kill:vampire', [3, 6], 56, 48, { mob: 'vampire', lvl: 7, goal: 'Победить вампиров', text: ['Они пришли на поле за чужой кровью и остались: крови было много.', 'Лекарь Вея просит осину, серебро и кого-нибудь смелого.'] }),
  Q('darkelf', 'Бессонный лес', 'kill:darkelf', [3, 6], 56, 48, { mob: 'darkelf', lvl: 7, goal: 'Победить тёмных эльфов', text: ['Стреляют раньше, чем здороваются. Весна говорит, это не её родня.', 'В Чернолесье пропал дозор. Нашли только сапоги, аккуратно в ряд.'] }),
  Q('t_castle', 'Незваный гость', 'theme:castle', [1, 1], 620, 520, { mob: 'baron', lvl: 8, theme: 'castle', own: 1, goal: 'Победить хозяина Вороньего замка', text: ['Барон приглашает на ужин весь город. Список блюд совпал со списком гостей.'] }),
  Q('t_deep', 'Спуститься и вернуться', 'theme:dragon', [1, 1], 900, 760, { mob: 'dragon', lvl: 9, theme: 'dragon', own: 1, goal: 'Победить того, кто спит под Провалом', text: ['Земля дышит. Гномы говорят, земля так не умеет. Значит, дышит кто-то другой.'] }),
  Q('crit', 'Любимец костей', 'crit', [2, 5], 34, 24, { ico: 'd20', goal: 'Выбросить 20 на кубике', text: ['Агата нагадала, что сегодня чей-то день. Проверим, ваш ли.', 'Спорили в таверне, бывает ли двадцатка подряд. Нужен свидетель.'] }),
  Q('chest', 'Ловкие пальцы', 'chest', [2, 6], 24, 18, { ico: 'key', lvl: 2, goal: 'Открыть сундуки в подземельях', text: ['Гильдии интересно, что хранят мертвецы. Чисто научно.', 'Сломанный замок тоже считается. Мы не гордые.'] }),
  Q('dodge', 'Танец под ударами', 'dodge', [5, 14], 8, 7, { ico: 'boot', goal: 'Увернуться от ударов врага', text: ['Лир пишет балладу о том, в кого не попали. Нужен герой.', 'Хольгер учит: лучший шрам тот, которого нет.'] }),
  Q('guard', 'Стена щитов', 'guard', [3, 8], 12, 10, { ico: 'shield', goal: 'Удачно уйти в оборону', text: ['Страже показали бой, где никто не умер. Страже понравилось. Ещё!', 'Торвин спорит, что щит важнее меча. Докажите.'] }),
  Q('skill', 'Показательный бой', 'skill', [4, 10], 12, 10, { ico: 'star', goal: 'Попасть умением класса', text: ['Новички хотят увидеть, как это делается. Издалека.', 'Гильдия ведёт учёт красивых ударов. Красивых пока мало.'] }),
  Q('power', 'Чтобы земля дрогнула', 'power', [2, 6], 28, 22, { ico: 'axe', lvl: 2, goal: 'Попасть сильнейшим приёмом', text: ['В прошлый раз с башни упала черепица. Хотим повторить.', 'Пусть Царь услышит. Хотя нет, пусть лучше не слышит.'] }),
  Q('flawless', 'Ни царапины', 'flawless', [1, 4], 46, 36, { ico: 'shield', lvl: 2, goal: 'Победить, не получив урона', text: ['Весна устала латать плащи. Вернитесь целыми, она доплатит.', 'Лекарь заключил пари, что так не бывает.'] }),
  Q('keyq', 'Связка ключей', 'key', [1, 3], 60, 46, { ico: 'key', lvl: 2, goal: 'Найти ключи от комнат боссов', text: ['Дубликаты делать некому, приходится искать оригиналы.', 'Хольгер просит передать: сначала проверьте карманы.'] }),
  Q('talk', 'Голос города', 'talk', [4, 9], 9, 8, { ico: 'chat', goal: 'Поговорить с разными жителями', text: ['Люди боятся говорить громко. Поговорите с ними тихо.', 'Писарь собирает слухи. Правду не предлагать, её не берут.'] }),
  Q('sell', 'Лавке нужен товар', 'sell', [4, 10], 9, 7, { ico: 'sword', goal: 'Продать вещи оружейнице', text: ['Харда переплавляет трофеи. Ржавое тоже берёт, ворчит, но берёт.', 'Царские сборщики вывезли всё железо. Помогите наполнить полки.'] }),
  Q('drinkq', 'Проверка на вкус', 'potion', [2, 5], 16, 12, { ico: 'hpot', goal: 'Выпить зелье в бою', text: ['Селена добавила вишню. Нужны отзывы. Можно на бегу.'] }),
  Q('run', 'Мудрое отступление', 'run', [1, 3], 26, 20, { ico: 'boot', goal: 'Сбежать из боя', text: ['Никто не хочет об этом говорить, но кто-то должен уметь.'] }),
]
const byId = Object.fromEntries(POOL.map(q => [q.id, q]))
export const quest = s => { const q = byId[s.id]; return { ...q, name: q.name, n: s.n } }

// ─── Доска общая: листовки пронумерованы и одинаковы у всех героев. Каждую можно выполнить один раз,
// поэтому у того, кто её закрыл, она пропадает, а у друга и у новичков остаётся.
const mix = (a, b = 0) => { let t = (Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b)) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const order = {} // порядок заданий в круге: каждое встречается ровно один раз
const round = c => (order[c] ||= POOL.map((q, i) => [q.id, (q.lvl - 1) * (c ? .02 : .16) + mix(c * 97 + 13, i * 31)]).sort((x, y) => x[1] - y[1]).map(x => x[0]))
// листовка под номером no (с единицы); tick — который раз меняли количество
export function sheet(no, tick = 0) {
  const c = Math.floor((no - 1) / POOL.length), id = round(c)[(no - 1) % POOL.length], q = byId[id], [a, b] = q.n, top = b > a ? b + Math.min(6, c) : b
  return { no, id, n: a + Math.floor(mix(no, tick * 17 + 3) * (top - a + 1)), t: Math.floor(mix(no, 1) * q.text.length), tilt: Math.floor(mix(no, 2) * 7) - 3, skin: Math.floor(mix(no, 5) * 3) }
}
const pay = (h, s) => { const q = byId[s.id], a = q.n[0], k = (1 + (h.lvl - 1) * .13) * (1 + (s.n - a) * .04); return { ...s, gold: Math.round(q.g * s.n * k), xp: Math.round(q.x * s.n * k) } } // награда растёт с уровнем героя, само задание у всех одно
const flyer = (h, no, tick) => ({ u: 'n' + no, k: 0, on: false, ...pay(h, sheet(no, tick)) })
// выполненные номера: все до to включительно и отдельные в x
export const isDone = (B, no) => no <= (B.did?.to || 0) || !!B.did?.x.includes(no)
function mark(B, no) { const d = (B.did ||= { to: 0, x: [] }); if (isDone(B, no)) return; d.x.push(no); while (d.x.includes(d.to + 1)) { d.to++; d.x = d.x.filter(n => n !== d.to) } }
function next(h) { const B = h.board; for (let no = (B.did?.to || 0) + 1; no < 1e5; no++) if (!isDone(B, no) && !B.list.some(s => s.no === no || s.id === sheet(no).id) && byId[sheet(no).id].lvl <= h.lvl + 1) return no }
// Обновить доску. Часы тоже общие: новая листовка появляется у всех в одну и ту же минуту
export function tickBoard(h, now = Date.now()) {
  let ch = false; const T = Math.floor(now / EVERY)
  if (!h.board?.list) { h.board = { list: [], hist: [], last: {}, done: 0 }; ch = true; h.quests = {} }
  const B = h.board; B.list = B.list.filter(s => byId[s.id])
  if (!B.did) { // прежняя доска: взятые задания остаются вместе с прогрессом, остальное заменяют общие листовки
    ch = true; B.did = { to: 0, x: [] }; B.tick = T; const keep = B.list.filter(s => s.on); B.list = []
    for (const s of keep) { let no = 1; while (sheet(no).id !== s.id) no++; B.list.push({ ...s, no, u: 'n' + no }) }
    while (B.list.length < 4) { const no = next(h); B.list.push(flyer(h, no, T)) }
  }
  if (T < B.tick) B.tick = T // часы перевели назад
  if (T > B.tick) {
    ch = true; const add = Math.min(SLOTS, T - B.tick); B.tick = T
    B.list = B.list.map(s => (s.on ? s : { ...s, ...pay(h, sheet(s.no, T)) })) // у висящих меняется количество, у всех одинаково
    for (let i = 0; i < add && B.list.length < SLOTS; i++) B.list.push({ ...flyer(h, next(h), T), isNew: true })
  }
  B.next = (T + 1) * EVERY; return ch
}
export const active = h => (h.board?.list || []).filter(s => s.on)
export const full = s => s.k >= s.n
export function take(h, u) { const s = h.board.list.find(x => x.u === u); if (!s || s.on || active(h).length >= MAX_ON) return false; s.on = true; s.k = 0; s.seen = []; delete s.isNew; return true }
export function drop(h, u) { const s = h.board.list.find(x => x.u === u); if (s) { s.on = false; s.k = 0; s.seen = [] } }
export function claim(h, u) { const i = h.board.list.findIndex(x => x.u === u), s = h.board.list[i]; if (!s?.on || !full(s)) return null; h.board.list.splice(i, 1); mark(h.board, s.no); h.board.done++; h.gold += s.gold; return s }
// Засчитать событие. key — для заданий, где важны разные цели
export function bump(h, ev, n = 1, key) {
  stat(h, ev, n)
  const out = []
  for (const s of active(h)) { if (byId[s.id].ev !== ev || full(s)) continue; if (key) { s.seen ||= []; if (s.seen.includes(key)) continue; s.seen.push(key) } s.k = Math.min(s.n, s.k + n); out.push({ q: { name: byId[s.id].name, n: s.n }, n: s.k, full: full(s) }) }
  return out
}
export function onKill(h, mob, flawless, theme) { h.kills++; if (mob.boss) h.bosses++; return [...dutyKill(h, mob.kind), ...bump(h, 'kill:' + mob.kind), ...(mob.as && mob.as !== mob.kind ? bump(h, 'kill:' + mob.as) : []), ...(mob.dungeon ? bump(h, 'dungeon') : []), ...(mob.boss ? [...bump(h, 'boss'), ...bump(h, 'theme:' + theme)] : []), ...(flawless ? bump(h, 'flawless') : [])] }
// если взято задание на логово, портал чаще ведёт именно туда
export const wantTheme = h => { const t = active(h).find(s => byId[s.id].theme && !byId[s.id].own && !full(s)); return t && Math.random() < .7 ? byId[t.id].theme : undefined }
