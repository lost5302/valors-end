// Внешность героя. Хранится номерами, поэтому её легко проверить, когда она приходит по сети.
import { RACE_LOOK } from './sprites.js'
export const HAIR = ['#2b2029', '#5a3a26', '#8a4b2a', '#b5502c', '#d8a75a', '#efe0b4', '#8d8790', '#f2eff5', '#4a6fb0', '#8a4fa8', '#3f8f6a', '#d8608a']
export const EYES = ['#39505c', '#4a3a2a', '#3f8f6d', '#3f7fd0', '#8a5ac0', '#c9432f', '#ff9a3c', '#1a1620']
export const CLOTH = ['#2c2536', '#234239', '#6a2a30', '#2f4a78', '#6a4a2c', '#5a3a70', '#55604a', '#b09a78', '#8a5a1c', '#3a7a80']
export const SKIN = { human: ['#e0ad8a', '#f2cdb0', '#c98a62', '#9a6240', '#6a4230'], elf: ['#ecc9a6', '#f7e2cc', '#c99a74', '#8f6a5a', '#b8b0cc'], dwarf: ['#d79a73', '#ecbc98', '#b8784e', '#8a5638', '#9a8f8c'], orc: ['#7d9a55', '#5f8050', '#9aa860', '#6f8a86', '#8a6a50'], ash: ['#8e8490', '#6a6070', '#b0a4ae', '#7a5a5a', '#5a6478'] }
export const STYLES = [['messy', 'Растрёпанные'], ['short', 'Короткие'], ['long', 'Длинные'], ['bob', 'Каре'], ['pony', 'Хвост'], ['braids', 'Две косы'], ['bun', 'Пучок'], ['curls', 'Кудри'], ['mohawk', 'Ирокез'], ['bald', 'Без волос']]
export const WEAR = ['Плащ', 'Куртка', 'Кафтан', 'Мантия', 'Туника']
export const BEARD = ['Нет', 'Усы', 'Бородка', 'Борода']
export const MARK = ['Нет', 'Шрам', 'Веснушки', 'Раскраска', 'Повязка']
const D = { human: [0, 0, 0, 0, 0, 0], elf: [2, 5, 2, 0, 1, 0], dwarf: [1, 3, 1, 0, 4, 3], orc: [8, 0, 5, 0, 2, 0], ash: [2, 7, 6, 0, 5, 0] }
export function defLook(race, g = 0) { const [hs, hc, ey, sk, cc, bd] = D[race]; return g ? { g, hs: { human: 2, elf: 5, dwarf: 5, orc: 4, ash: 2 }[race], hc, ey, sk, cl: { human: 2, elf: 4, dwarf: 1, orc: 1, ash: 3 }[race], cc, bd: 0, mk: 0 } : { g, hs, hc, ey, sk, cl: 0, cc, bd, mk: 0 } }
const LIM = { g: 2, hs: STYLES.length, hc: HAIR.length, ey: EYES.length, sk: 5, cl: WEAR.length, cc: CLOTH.length, bd: BEARD.length, mk: MARK.length }
export const randLook = race => { const o = {}; for (const k in LIM) o[k] = Math.floor(Math.random() * LIM[k]); if (o.g || Math.random() < .4) o.bd = 0; if (Math.random() < .6) o.mk = 0; return o }
export const cleanLook = v => { if (!v || typeof v !== 'object') return null; const o = {}; for (const k in LIM) o[k] = Number.isInteger(v[k]) && v[k] >= 0 && v[k] < LIM[k] ? v[k] : 0; return o }
// номера → цвета и детали модели; герои из старых сохранений выглядят как раньше
export function appear(race, v) {
  const a = cleanLook(v); if (!a || !RACE_LOOK[race]) return null
  return { skin: SKIN[race][a.sk], hair: HAIR[a.hc], eye: EYES[a.ey], cloak: CLOTH[a.cc], fem: a.g, hs: STYLES[a.hs][0], messy: 0, long: 0, mohawk: a.hs === 8 ? 1 : 0, bald: a.hs === 9 ? 1 : 0, beard: 0, bd: a.g && race !== 'dwarf' ? 0 : a.bd, wear: a.cl, nocape: a.cl ? 1 : 0, mk: a.mk }
}
