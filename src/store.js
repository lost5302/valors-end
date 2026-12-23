import { useSyncExternalStore } from 'react'
// Крошечное хранилище: движок пишет, React читает.
export const S = { screen: 'load', hero: null, loc: 'town', panel: null, battle: null, roll: null, toasts: [], peers: 0, chat: [], cloud: { mode: 'local', state: 'idle' }, fade: false, dungeon: null, dead: null, conflict: null, loot: null, muted: false, near: null, zone: null, saved: null, roster: null, build: null, duel: null, rival: null, trade: null, fish: null, swim: null, skin: null, water: null, cine: null, look: null, party: null, partyAsk: null, partyGo: null, coop: null, sea: null, act: null }
const subs = new Set()
export const set = p => { Object.assign(S, typeof p === 'function' ? p(S) : p); subs.forEach(f => f()) }
const sub = f => (subs.add(f), () => subs.delete(f))
export const use = sel => useSyncExternalStore(sub, () => sel(S))
let tid = 0
const later = []
export const flushToasts = () => later.splice(0).slice(-4).forEach(a => toast(...a))
export function toast(text, kind = '', icon) {
  if (S.cine) return void later.push([text, kind, icon]) // во время сцены не закрываем лица, покажем после
  const t = { id: ++tid, text, kind, icon }
  set(s => ({ toasts: [...s.toasts.slice(-3), t] }))
  setTimeout(() => set(s => ({ toasts: s.toasts.filter(x => x.id !== t.id) })), 3400)
}
