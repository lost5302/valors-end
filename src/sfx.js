// Короткие звуки из осцилляторов, без файлов.
import { S } from './store.js'
let ctx
const tone = (f, t, d, type = 'square', v = .05, to) => { const o = ctx.createOscillator(), g = ctx.createGain(), n = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(ctx.destination); o.start(n); o.stop(n + d) }
const N = {
  dice: () => { for (let i = 0; i < 7; i++) tone(240 + Math.random() * 260, i * .1 + i * i * .006, .04, 'triangle', .09) },
  hit: () => tone(190, 0, .16, 'sawtooth', .08, 55), hurt: () => tone(130, 0, .22, 'square', .07, 45), miss: () => tone(520, 0, .12, 'sine', .04, 240),
  crit: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .06, .18, 'square', .05)), fumble: () => [300, 240, 170].forEach((f, i) => tone(f, i * .12, .2, 'sawtooth', .05)),
  coin: () => { tone(988, 0, .07); tone(1319, .07, .16) }, heal: () => [392, 494, 587].forEach((f, i) => tone(f, i * .07, .2, 'sine', .07)),
  splash: () => { tone(900, 0, .14, 'sine', .05, 200); tone(1400, .04, .1, 'triangle', .03, 300) }, nib: () => tone(620, 0, .07, 'sine', .05, 480), bite: () => { tone(880, 0, .09, 'square', .06); tone(1180, .1, .14, 'square', .06) }, reel: () => tone(320 + Math.random() * 60, 0, .03, 'triangle', .02),
  level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .28, 'square', .05)), door: () => tone(70, 0, 1, 'sawtooth', .09, 38), key: () => [784, 988, 1319].forEach((f, i) => tone(f, i * .09, .22, 'triangle', .09)), swing: () => tone(420, 0, .13, 'triangle', .06, 120), warp: () => tone(160, 0, .6, 'sine', .07, 640),
}
export function sfx(n) { if (S.muted) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); N[n]?.() } catch { } }
export function buzz(kind) { try { const h = window.Telegram?.WebApp?.HapticFeedback; if (h && window.Telegram.WebApp.initData) kind === 'good' ? h.notificationOccurred('success') : kind === 'bad' ? h.notificationOccurred('error') : h.impactOccurred(kind || 'medium'); else navigator.vibrate?.(kind === 'bad' ? [40, 40, 60] : 25) } catch { } }
