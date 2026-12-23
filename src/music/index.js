// Дирижёр: дважды в секунду смотрит, где герой и что происходит, и меняет музыку под момент.
import { S, set } from '../store.js'
import { G } from '../game/engine.js'
import { derive, MOBS } from '../game/rules.js'
import { SNAKE_MOBS } from '../game/serpents.js'
import * as SKY from '../game/sky.js'
import * as V from '../sea/voyage.js'
import * as P from './player.js'
import * as K from './pick.js'
import { TRACKS } from './score.js'
const KEY = 've_sound', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }, o = { vol: .7, mute: false, ...load() }
export const LEVELS = [['Нет', 0], ['Тихо', .4], ['Обычно', .7], ['Громко', 1]]
export const vol = () => o.vol
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(o)) } catch { } }
const apply = () => P.volume(S.muted ? 0 : o.vol)
export function setVol(v) { o.vol = v; save(); P.wake(); apply(); set({ snd: (S.snd || 0) + 1 }) }
export function setMute(m) { o.mute = m; save(); set({ muted: m }); apply() }
export const now = () => TRACKS[P.state.key]?.n || ''
let cur = '', pend = '', pt = 0, wasB = null, warmed = ''
export function choose() {
  const h = S.hero, b = S.battle, W = G.W; if (S.screen === 'create' || S.screen === 'load') return ['title', { fade: 1.5 }]; if (S.screen !== 'game' || !h) return ['', {}]
  if (S.dead) return ['dead', { fade: .8, fresh: 1 }]; const theme = S.loc === 'dungeon' ? W?.theme : ''
  if (b && !b.mob?.dummy) { const m = b.mob || {}, kind = b.ref?.kind; return [K.battle({ loc: S.loc, kind, boss: m.boss || b.ref?.lord, elite: m.elite, duel: b.duel || m.pit, snake: !!SNAKE_MOBS[kind], theme }), { fade: .35, in: .05, fresh: 1, fight: 1, heat: m.max && m.hp / m.max < .45 ? 2 : 0 }] }
  if (S.dive) return [S.dive.st === 'done' ? 'fish' : 'deep' + S.dive.zone, { fade: 3 }]; if (S.sea && !S.sea.board) return [S.sea.card ? 'story' : K.voyage(V.voyage?.()?.ph), { fade: 2.2 }]
  if (S.fish) return ['fish', { fade: 1.2 }]; if (S.panel?.id === 'stars' || S.panel?.id === 'sky') return ['stars', { fade: 1.2 }]
  return [K.ambient({ loc: S.loc, zone: S.zone?.id, theme, night: SKY.isNight() }), { fade: 2.4, slow: 1 }]
}
function step() {
  if (!P.state.ctx) return; apply(); const [k, q] = choose(), h = S.hero, b = S.battle, n = performance.now()
  if (b && !wasB && q.fight) P.sting('start'); if (!b && wasB && !S.dead && S.loot && (!wasB.mob || true)) P.sting(wasB.boss ? 'boss' : 'win'); wasB = b ? { boss: b.mob?.boss || b.ref?.lord, mob: b.mob } : null
  P.muffle(!!(b && h && h.hp > 0 && h.hp / derive(h).hp < .22)); P.duck(S.cine && k !== 'story' ? .5 : S.panel?.id === 'talk' ? .7 : 1)
  if (k === cur) { pend = ''; P.play(k, q); return } if (q.slow && TRACKS[cur] && cur && S.loc === lastLoc && !lastFast) { if (pend !== k) { pend = k; pt = n; return } if (n - pt < 2600) return }
  if (S.panel?.id === 'hero') set({ snd: (S.snd || 0) + 1 }); lastLoc = S.loc; lastFast = !q.slow; pend = ''; cur = k; P.play(k, { ...q, wait: q.slow && wasLoot() ? .5 : 0 }); const w = S.loc + k; if (warmed !== w && !q.fight) { warmed = w; setTimeout(() => { P.warmStings(); if (S.screen === 'game') P.warm(K.battle({ loc: S.loc, kind: '', snake: S.loc === 'garden', theme: S.loc === 'dungeon' ? G.W?.theme : '' })) }, 2500) }
}
let lastLoc = '', lastFast = false; const wasLoot = () => !!S.loot
export const probe = () => ({ cur, ...P.state, vol: o.vol })
export function boot() {
  if (o.mute) set({ muted: true }); const go = () => { P.wake(); step() }; for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(e, go, { passive: true, capture: true }); setInterval(step, 400)
}
void MOBS
