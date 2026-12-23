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
export const STYLES = [['messy', 'Растрёпанные'], ['short', 'Короткие'], ['long', 'Длинные'], ['bob', 'Каре'], ['pony', 'Хвост'], ['braids', 'Две косы'], ['bun', 'Пучок'], ['curls', 'Кудри'], ['mohawk', 'Ирокез'], ['bald', 'Без волос'],
  ['undercut', 'Андеркат'], ['spiky', 'Шипы'], ['topknot', 'Узел самурая'], ['twintails', 'Два хвоста'], ['pixie', 'Пикси'], ['dreads', 'Дреды'], ['wavy', 'Длинные волны'], ['side', 'Косой пробор'], ['buzz', 'Ёжик'], ['halfup', 'Полупучок'],
  ['crown', 'Коса-корона'], ['afro', 'Афро'], ['bangs', 'Чёлка'], ['mullet', 'Маллет'], ['plait', 'Одна коса'], ['wild', 'Грива']]
export const WEAR = ['Плащ', 'Куртка', 'Кафтан', 'Мантия', 'Туника']
export const BEARD = ['Нет', 'Усы', 'Бородка', 'Борода', 'Щетина', 'Бакенбарды', 'Козлиная', 'До пояса', 'Раздвоенная', 'Усы-подкова']
export const MARK = ['Нет', 'Шрам', 'Веснушки', 'Раскраска', 'Повязка', 'Родинка', 'Румянец', 'Шрам через глаз', 'Руна на лбу', 'Боевые полосы', 'Тени у глаз', 'Узор на щеке', 'Ожог', 'Веснушки и румянец']
export const EYESHAPE = ['Обычные', 'Узкие', 'Большие', 'Хитрые', 'Сияющие']
export const BROW = ['Обычные', 'Густые', 'Тонкие', 'Хмурые', 'Удивлённые', 'Со шрамом']
export const NOSE = ['Обычный', 'Крупный', 'Маленький', 'С горбинкой', 'Курносый']
export const MOUTH = ['Спокойный', 'Улыбка', 'Ухмылка', 'Грустный', 'Удивлённый', 'Клыки', 'Пухлые губы']
export const ACC = ['Нет', 'Повязка на лоб', 'Цветок', 'Перо', 'Серьги', 'Золотой обруч', 'Очки', 'Рожки', 'Венок', 'Серебряная диадема', 'Бандана']
export const HEIGHT = ['Средний', 'Высокий', 'Очень высокий', 'Низкий', 'Совсем низкий']
export const BUILD = ['Обычное', 'Крепкое', 'Худое', 'Могучее']
const HT = [1, 1.05, 1.1, .95, .9], BU = [1, 1.09, .92, 1.18]
const D = { human: [0, 0, 0, 0, 0, 0], elf: [2, 5, 2, 0, 1, 0], dwarf: [1, 3, 1, 0, 4, 3], orc: [8, 0, 5, 0, 2, 0], ash: [2, 7, 6, 0, 5, 0] }
export function defLook(race, g = 0) { const [hs, hc, ey, sk, cc, bd] = D[race]; return g ? { g, hs: { human: 2, elf: 5, dwarf: 5, orc: 4, ash: 2 }[race], hc, ey, sk, cl: { human: 2, elf: 4, dwarf: 1, orc: 1, ash: 3 }[race], cc, bd: 0, mk: 0 } : { g, hs, hc, ey, sk, cl: 0, cc, bd, mk: 0 } }
// hh — цвет прядей (0 нет), tc — цвет отделки (0 по классу)
const LIM = { g: 2, hs: STYLES.length, hc: HAIR.length, ey: EYES.length, sk: SKIN.human.length, cl: WEAR.length, cc: CLOTH.length, bd: BEARD.length, mk: MARK.length, es: EYESHAPE.length, br: BROW.length, no: NOSE.length, mo: MOUTH.length, ac: ACC.length, hh: HAIR.length + 1, tc: CLOTH.length + 1, ht: HEIGHT.length, bu: BUILD.length }
const rnd = n => Math.floor(Math.random() * n), often = (p, v, n) => (Math.random() < p ? v : rnd(n))
export const randLook = race => {
  const o = {}; for (const k in LIM) o[k] = rnd(LIM[k])
  o.hc = Math.random() < .75 ? rnd(28) : 28 + rnd(HAIR.length - 28); o.sk = Math.random() < .85 ? rnd(12) : o.sk; o.ey = often(.3, 0, EYES.length)
  if (o.g || Math.random() < .4) o.bd = 0; o.mk = often(.6, 0, MARK.length); o.ac = often(.6, 0, ACC.length); o.hh = often(.75, 0, LIM.hh); o.tc = often(.6, 0, LIM.tc); o.es = often(.5, 0, EYESHAPE.length - 1); o.br = often(.4, 0, BROW.length); o.no = often(.5, 0, NOSE.length); o.mo = often(.4, 0, MOUTH.length); o.ht = often(.4, 0, HEIGHT.length); o.bu = often(.5, 0, BUILD.length)
  return o
}
export const cleanLook = v => { if (!v || typeof v !== 'object') return null; const o = {}; for (const k in LIM) o[k] = Number.isInteger(v[k]) && v[k] >= 0 && v[k] < LIM[k] ? v[k] : 0; return o }
// номера → цвета и детали модели; герои из старых сохранений выглядят как раньше
export function appear(race, v) {
  const a = cleanLook(v); if (!a || !RACE_LOOK[race]) return null
  const s = STYLES[a.hs][0], o = { skin: SKIN[race][a.sk], hair: HAIR[a.hc], eye: EYES[a.ey], cloak: CLOTH[a.cc], fem: a.g, hs: s, messy: 0, long: 0, mohawk: a.hs === 8 ? 1 : 0, bald: a.hs === 9 ? 1 : 0, beard: 0, bd: a.g && race !== 'dwarf' ? 0 : a.bd, wear: a.cl, nocape: a.cl ? 1 : 0, mk: a.mk }
  if (a.es) { o.es = a.es; if (a.es === 4) o.glowEyes = 1 } if (a.br) o.br = a.br; if (a.no) o.no = a.no; if (a.mo) o.mo = a.mo; if (a.ac) o.ac = a.ac
  if (a.hh) o.hl = HAIR[a.hh - 1]; if (a.tc) o.tint = CLOTH[a.tc - 1]; if (a.ht) o.ht = HT[a.ht]; if (a.bu) o.bu = BU[a.bu]
  return o
}
