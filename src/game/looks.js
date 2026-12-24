// Внешность героя. Хранится номерами, поэтому её легко проверить, когда она приходит по сети.
// Новые варианты всегда дописываются в конец списков: номер 0 — как было раньше, старые герои выглядят как прежде.
import { RACE_LOOK } from './sprites.js'
const sh = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('')
// волосы: первые 12 прежние, дальше природные оттенки и яркие краски
export const HAIR = ['#2b2029', '#5a3a26', '#8a4b2a', '#b5502c', '#d8a75a', '#efe0b4', '#8d8790', '#f2eff5', '#4a6fb0', '#8a4fa8', '#3f8f6a', '#d8608a',
  '#14111a', '#1c2433', '#3a2a22', '#4a2e1e', '#6b4226', '#7a3a1e', '#9a5a2e', '#a8401e', '#c86a3a', '#c89a5a', '#e0c080', '#f0d8a0', '#d8c8a8', '#b8b0a8', '#5a5458', '#e8e4ea',
  '#ff8ab8', '#f05a8a', '#c8a0e8', '#7a4ad0', '#4ad0d8', '#2a9ad8', '#2a4ab0', '#8affc8', '#3fc870', '#c8f05a', '#ffd04a', '#ff8a3a', '#d8303a', '#7a1a2a', '#e8b0a0', '#a0e8f0']
export const EYES = ['#39505c', '#4a3a2a', '#3f8f6d', '#3f7fd0', '#8a5ac0', '#c9432f', '#ff9a3c', '#1a1620',
  '#6a4a2a', '#8a6a3a', '#b08a3a', '#5a7a3a', '#2a6a5a', '#5aa0c8', '#8ac0e8', '#7a8a9a', '#b8c0c8', '#e0c040', '#ff5a8a', '#d040d0', '#40e0c0', '#e83a2a', '#f0f0f8', '#3a1a5a']
export const CLOTH = ['#2c2536', '#234239', '#6a2a30', '#2f4a78', '#6a4a2c', '#5a3a70', '#55604a', '#b09a78', '#8a5a1c', '#3a7a80',
  '#141018', '#3a3a42', '#6a6a72', '#c8c0b4', '#ece4d4', '#4a1a1e', '#8a2a2a', '#c8403a', '#e07a4a', '#c8902a', '#e0c05a', '#7a7a2a', '#4a6a2a', '#2a5a3a', '#3a8a5a', '#1a3a4a',
  '#2a6a8a', '#4a9ac8', '#1a2a5a', '#3a3a8a', '#6a4aa8', '#3a1a4a', '#8a3a7a', '#c85a9a', '#e8a0b8', '#5a3a2a', '#8a6a4a', '#a8805a', '#3a4a3a', '#7a8a7a']
// кожа: 5 прежних тонов расы, ещё 7 своих оттенков и 8 сказочных
const FAIRY = ['#8ab0d8', '#6a8ac8', '#9ad0b0', '#6aa07a', '#b8a0d8', '#8a6ab0', '#c8c8d0', '#d89a9a']
const BASE = { human: ['#e0ad8a', '#f2cdb0', '#c98a62', '#9a6240', '#6a4230'], elf: ['#ecc9a6', '#f7e2cc', '#c99a74', '#8f6a5a', '#b8b0cc'], dwarf: ['#d79a73', '#ecbc98', '#b8784e', '#8a5638', '#9a8f8c'], orc: ['#7d9a55', '#5f8050', '#9aa860', '#6f8a86', '#8a6a50'], ash: ['#8e8490', '#6a6070', '#b0a4ae', '#7a5a5a', '#5a6478'] }
const MORE = { human: ['#fbe0cc', '#e8bc98', '#d49a70', '#b07448', '#80502e', '#583222', '#3e2418'] }
export const SKIN = Object.fromEntries(Object.entries(BASE).map(([r, b]) => [r, [...b, ...(MORE[r] || [sh(b[1], 1.06), sh(b[0], .9), sh(b[2], .9), sh(b[3], .85), sh(b[0], 1.1), sh(b[2], 1.1), sh(b[4], .8)]), ...FAIRY]]))
// дописано 24.12.2026: ещё 20 живых тонов с разным подтоном и 24 сказочных, все хорошо различимы
const LIVE = ['#fff0e4', '#fbd9c8', '#f6d2b0', '#f0c0a8', '#eec494', '#e4b07c', '#dca084', '#d08e5c', '#c47c52', '#b86c4c', '#a8643a', '#96543a', '#84482c', '#743c2c', '#623222', '#50281e', '#402018', '#30180f', '#241210', '#c8a890']
const MYTH = ['#f4f4fa', '#a4a8b4', '#5a5e6c', '#26262e', '#f0a0c0', '#e85a9a', '#c82a4a', '#e0503a', '#f08a3a', '#f0c44a', '#c8d84a', '#7ac04a', '#2a8a4a', '#1f5a44', '#4ac8a8', '#3ab8d8', '#3a7ad8', '#2a3f9a', '#6a4ac8', '#a45ad8', '#d08ae8', '#5a2a5a', '#d8b04a', '#8a5a3a']
const SK0 = SKIN.human.length; for (const r in SKIN) SKIN[r].push(...LIVE, ...MYTH)
const dist = (a, b) => { let d = 0; for (const i of [1, 3, 5]) d += (parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) ** 2; return Math.sqrt(d) }
// что показать в редакторе: сначала тона расы, потом живые и сказочные, без похожих друг на друга
export const skinSets = race => { const seen = [], pickOut = l => l.filter(i => { const c = SKIN[race][i]; if (seen.some(q => dist(q, c) < 17)) return false; seen.push(c); return true }), n = (a, b) => Array.from({ length: b - a }, (_, i) => a + i), li = i => { const c = SKIN[race][i]; return parseInt(c.slice(1, 3), 16) * .3 + parseInt(c.slice(3, 5), 16) * .59 + parseInt(c.slice(5), 16) * .11 }
  const own = pickOut(n(0, 5)), live = pickOut(n(race === 'human' ? 5 : 12 + 8, SK0).filter(i => i < 12).concat(n(SK0, SK0 + LIVE.length))).sort((a, b) => li(b) - li(a)); return race === 'human' ? [['Кожа', [...own, ...live].sort((a, b) => li(b) - li(a))], ['Сказочная', pickOut([...n(SK0 + LIVE.length, SKIN[race].length), ...n(12, SK0)])]] : [['Своя', pickOut(n(5, 12)).concat(own).sort((a, b) => li(b) - li(a))], ['Людская', live], ['Сказочная', pickOut([...n(SK0 + LIVE.length, SKIN[race].length), ...n(12, SK0)])]] }
export const STYLES = [['messy', 'Растрёпанные'], ['short', 'Короткие'], ['long', 'Длинные'], ['bob', 'Каре'], ['pony', 'Хвост'], ['braids', 'Две косы'], ['bun', 'Пучок'], ['curls', 'Кудри'], ['mohawk', 'Ирокез'], ['bald', 'Без волос'],
  ['undercut', 'Андеркат'], ['spiky', 'Шипы'], ['topknot', 'Узел самурая'], ['twintails', 'Два хвоста'], ['pixie', 'Пикси'], ['dreads', 'Дреды'], ['wavy', 'Длинные волны'], ['side', 'Косой пробор'], ['buzz', 'Ёжик'], ['halfup', 'Полупучок'],
  ['crown', 'Коса-корона'], ['afro', 'Афро'], ['bangs', 'Чёлка'], ['mullet', 'Маллет'], ['plait', 'Одна коса'], ['wild', 'Грива'],
  ['slick', 'Зачёс назад'], ['quiff', 'Высокий кок'], ['curtain', 'Пробор до скул'], ['warbraid', 'Боевая коса'], ['longback', 'Длинные назад'], ['cornrows', 'Косички по голове'], ['flat', 'Площадка'], ['tonsure', 'Монах'], ['wolf', 'Волчья'], ['temple', 'Косицы у висков'],
  ['hime', 'Принцесса'], ['highpony', 'Высокий хвост'], ['sidepony', 'Хвост на плечо'], ['drills', 'Локоны'], ['spacebuns', 'Два пучка'], ['sideplait', 'Коса на плечо'], ['waterfall', 'Коса-водопад'], ['shag', 'Каскад'], ['ribbon', 'С бантом'], ['curlybob', 'Кудрявое каре']]
// у мужчин и девушек свои причёски, общих нет
const ids = t => t.split(' ').map(k => STYLES.findIndex(s => s[0] === k))
export const HAIRS = [ids('messy short side slick quiff curtain undercut spiky flat buzz bald tonsure topknot temple cornrows warbraid mohawk mullet wolf longback dreads wild'), ids('long wavy hime waterfall ribbon bangs bob curlybob pixie shag pony highpony sidepony twintails halfup bun spacebuns braids plait sideplait crown drills curls afro')]
export const WEAR = ['Плащ', 'Куртка', 'Кафтан', 'Мантия', 'Туника']
export const BEARD = ['Нет', 'Усы', 'Бородка', 'Борода', 'Щетина', 'Бакенбарды', 'Козлиная', 'До пояса', 'Раздвоенная', 'Усы-подкова', 'Эспаньолка', 'Закрученные усы', 'Две косы', 'Лопатой', 'Без усов']
export const MARK = ['Нет', 'Шрам', 'Веснушки', 'Раскраска', 'Повязка', 'Родинка', 'Румянец', 'Шрам через глаз', 'Руна на лбу', 'Боевые полосы', 'Тени у глаз', 'Узор на щеке', 'Ожог', 'Веснушки и румянец']
export const EYESHAPE = ['Обычные', 'Узкие', 'Большие', 'Хитрые', 'Сияющие', 'Сонные', 'Миндалевидные', 'Круглые', 'Грустные', 'Кошачьи', 'Без зрачков', 'Чёрные']
export const BROW = ['Обычные', 'Густые', 'Тонкие', 'Хмурые', 'Удивлённые', 'Со шрамом', 'Домиком', 'Прямые', 'Вразлёт', 'Сросшиеся', 'Короткие', 'Кустистые', 'Без бровей']
export const NOSE = ['Обычный', 'Крупный', 'Маленький', 'С горбинкой', 'Курносый', 'Длинный', 'Широкий', 'Острый', 'Плоский', 'Прямой', 'Картошкой', 'Тонкий']
export const MOUTH = ['Спокойный', 'Улыбка', 'Ухмылка', 'Грустный', 'Удивлённый', 'Клыки', 'Пухлые губы', 'Широкая улыбка', 'Довольный', 'Маленький', 'Клыки вверх', 'Язык наружу']
export const ACC = ['Нет', 'Повязка на лоб', 'Цветок', 'Перо', 'Серьги', 'Золотой обруч', 'Очки', 'Рожки', 'Венок', 'Серебряная диадема', 'Бандана']
// отметины: каждая настраивается отдельно, поэтому их можно сочетать
export const FACE = ['Обычное', 'Узкое', 'Квадратное', 'Круглое', 'Острый подбородок']
export const EARS = ['Обычные', 'Вразлёт', 'Высокие', 'Опущенные', 'Короткие', 'Очень длинные']
export const FRECK = ['Нет', 'Редкие', 'Густые', 'На носу', 'По всему лицу']
export const BLUSH = ['Нет', 'Лёгкий', 'Яркий', 'Холодный', 'Щёки и нос']
export const SCAR = ['Нет', 'На щеке', 'Через глаз', 'На губе', 'На лбу', 'Следы когтей', 'Ожог', 'На переносице', 'Швы', 'На подбородке']
export const PAINTS = ['Нет', 'Полосы на щеках', 'Маска на глазах', 'Руна на лбу', 'Узор на щеке', 'Слеза', 'Пол-лица', 'Точки на лбу', 'Линия по центру', 'Племенная', 'Крылья', 'Третий глаз', 'Трещины']
export const MOLE = ['Нет', 'Под глазом', 'Над губой', 'На щеке', 'На подбородке', 'Две']
export const MAKEUP = ['Нет', 'Лёгкие тени', 'Яркие тени', 'Дымчатые', 'Стрелки']
export const PATCH = ['Нет', 'Справа', 'Слева']
export const LIPS = ['#c0303e', '#8a1a2a', '#e0607a', '#f08aa0', '#c8603a', '#7a2a5a', '#5a1a3a', '#2a141e', '#3a5aa0', '#3a8a7a', '#d8a060', '#a8504a']
export const PAINT = ['#8a1a1e', '#d8303a', '#e8843a', '#f0c040', '#5aa04a', '#2a7a6a', '#3ac0c8', '#2a4a9a', '#6a3ab0', '#c050c0', '#f080b0', '#f4ecdc', '#8a8a92', '#141016', '#7affe0', '#e0b44c']
export const HEIGHT = ['Средний', 'Высокий', 'Очень высокий', 'Низкий', 'Совсем низкий']
export const BUILD = ['Обычное', 'Крепкое', 'Худое', 'Могучее']
const HT = [1, 1.05, 1.1, .95, .9], BU = [1, 1.09, .92, 1.18]
const D = { human: [0, 0, 0, 0, 0, 0], elf: [2, 5, 2, 0, 1, 0], dwarf: [1, 3, 1, 0, 4, 3], orc: [8, 0, 5, 0, 2, 0], ash: [2, 7, 6, 0, 5, 0] }
export function defLook(race, g = 0) { const [hs, hc, ey, sk, cc, bd] = D[race]; return g ? { g, hs: { human: 16, elf: 5, dwarf: 24, orc: 4, ash: 2 }[race], hc, ey, sk, cl: { human: 2, elf: 4, dwarf: 1, orc: 1, ash: 3 }[race], cc, bd: 0, mk: 0 } : { g, hs, hc, ey, sk, cl: 0, cc, bd, mk: 0 } }
// hh — цвет прядей (0 нет), tc — цвет отделки (0 по классу)
const LIM = { g: 2, hs: STYLES.length, hc: HAIR.length, ey: EYES.length, sk: SKIN.human.length, cl: WEAR.length, cc: CLOTH.length, bd: BEARD.length, mk: MARK.length, es: EYESHAPE.length, br: BROW.length, no: NOSE.length, mo: MOUTH.length, ac: ACC.length, hh: HAIR.length + 1, tc: CLOTH.length + 1, ht: HEIGHT.length, bu: BUILD.length,
  fs: FACE.length, er: EARS.length, fr: FRECK.length, bl: BLUSH.length, sc: SCAR.length, sx: 2, tt: PAINTS.length, pc: PAINT.length, ml: MOLE.length, mp: MAKEUP.length, mc: PAINT.length, lc: LIPS.length + 1, ep: PATCH.length, e2: EYES.length + 1 }
const rnd = n => Math.floor(Math.random() * n), often = (p, v, n) => (Math.random() < p ? v : rnd(n))
const some = (p, n) => (Math.random() < p ? 1 + rnd(n - 1) : 0)
export const randLook = (race, g = rnd(2)) => {
  const o = {}; for (const k in LIM) o[k] = 0
  const S = skinSets(race), set = Math.random() < .82 ? S[race === 'human' ? 0 : Math.random() < .8 ? 0 : 1][1] : S.at(-1)[1]
  o.g = g; o.hs = HAIRS[g][rnd(HAIRS[g].length)]; o.hc = Math.random() < .75 ? rnd(28) : 28 + rnd(HAIR.length - 28); o.sk = set[rnd(set.length)]; o.ey = often(.3, 0, EYES.length); o.cl = rnd(WEAR.length); o.cc = rnd(CLOTH.length)
  if (!g) o.bd = some(.55, BEARD.length); o.hh = some(.2, LIM.hh); o.tc = some(.4, LIM.tc); o.ac = some(.25, ACC.length)
  o.es = Math.random() < .5 ? 0 : rnd(10); o.br = rnd(BROW.length - 1); o.no = rnd(NOSE.length); o.mo = often(.5, 0, 10); o.fs = rnd(FACE.length); o.er = rnd(EARS.length); o.ht = often(.4, 0, HEIGHT.length); o.bu = often(.5, 0, BUILD.length)
  o.fr = some(.22, FRECK.length); o.bl = some(g ? .4 : .12, BLUSH.length); o.sc = some(g ? .12 : .25, SCAR.length); o.sx = rnd(2); o.tt = some(.15, PAINTS.length); o.pc = rnd(PAINT.length); o.ml = some(.2, MOLE.length); o.ep = some(.03, PATCH.length); o.e2 = some(.06, LIM.e2)
  if (g) { o.mp = some(.45, MAKEUP.length); o.mc = rnd(PAINT.length); o.lc = some(.5, LIM.lc) }
  return o
}
// раньше отметина была одна на всё лицо; старые герои переезжают на новые настройки сами
const OLD_MK = [{}, { sc: 1 }, { fr: 1 }, { tt: 1, pc: 0 }, { ep: 1 }, { ml: 1 }, { bl: 1 }, { sc: 2, sx: 1 }, { tt: 3, pc: 14 }, { tt: 9, pc: 0 }, { mp: 2, mc: 8 }, { tt: 4, pc: 7 }, { sc: 6 }, { fr: 1, bl: 1 }]
export const modernLook = v => { const o = cleanLook(v); if (!o || !o.mk) return o; for (const [k, x] of Object.entries(OLD_MK[o.mk] || {})) if (!o[k] || k === 'sx') o[k] = x; o.mk = 0; return o }
export const cleanLook = v => { if (!v || typeof v !== 'object') return null; const o = {}; for (const k in LIM) o[k] = Number.isInteger(v[k]) && v[k] >= 0 && v[k] < LIM[k] ? v[k] : 0; return o }
// номера → цвета и детали модели; герои из старых сохранений выглядят как раньше
export function appear(race, v) {
  const a = modernLook(v); if (!a || !RACE_LOOK[race]) return null
  const s = STYLES[a.hs][0], o = { skin: SKIN[race][a.sk], hair: HAIR[a.hc], eye: EYES[a.ey], cloak: CLOTH[a.cc], fem: a.g, hs: s, messy: 0, long: 0, mohawk: a.hs === 8 ? 1 : 0, bald: a.hs === 9 ? 1 : 0, beard: 0, bd: a.bd, wear: a.cl, nocape: a.cl ? 1 : 0, mk: 0 }
  if (a.es) { o.es = a.es; if (a.es === 4) o.glowEyes = 1 } if (a.br) o.br = a.br; if (a.no) o.no = a.no; if (a.mo) o.mo = a.mo; if (a.ac) o.ac = a.ac
  if (a.hh) o.hl = HAIR[a.hh - 1]; if (a.tc) o.tint = CLOTH[a.tc - 1]; if (a.ht) o.ht = HT[a.ht]; if (a.bu) o.bu = BU[a.bu]
  for (const k of ['fs', 'er', 'fr', 'bl', 'sc', 'sx', 'tt', 'ml', 'mp', 'ep']) if (a[k]) o[k] = a[k]; if (a.tt) o.pcol = PAINT[a.pc]; if (a.mp) o.mcol = PAINT[a.mc]; if (a.lc) o.lip = LIPS[a.lc - 1]; if (a.e2) o.eye2 = EYES[a.e2 - 1]
  return o
}
