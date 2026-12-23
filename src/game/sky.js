// Время суток: одно на всех игроков, идёт по часам. Круг 24 минуты: 14 день, 2 сумерки, 6 ночь, 2 рассвет.
const CYCLE = 24 * 6e4, DUSK = 14 * 6e4, NIGHT = 16 * 6e4, DAWN = 22 * 6e4
let force = null // для проверок: sky.pin(1) ночь, sky.pin(0) день, sky.pin(null) как обычно
export const pin = v => { force = v }
export const phase = (t = Date.now()) => t % CYCLE
// 0 — день, 1 — глубокая ночь
export function night(t = Date.now()) { if (force !== null) return force; const p = phase(t), s = k => k * k * (3 - 2 * k); return p < DUSK ? 0 : p < NIGHT ? s((p - DUSK) / (NIGHT - DUSK)) : p < DAWN ? 1 : 1 - s((p - DAWN) / (CYCLE - DAWN)) }
export const isNight = t => night(t) > .6
// сколько минут до следующей ночи (или до рассвета, если уже ночь)
export function left(t = Date.now()) { const p = phase(t); return Math.max(1, Math.ceil(((isNight(t) ? DAWN : p < NIGHT ? NIGHT : CYCLE + NIGHT) - p) / 6e4)) }
export const nightNo = (t = Date.now()) => Math.floor(t / CYCLE)
