// Мировой босс: Старая Кожа. Приползает каждые два часа на полчаса. Раны общие для всех игроков и копятся на сервере.
import { S, set, toast } from '../store.js'
import { sfx, buzz } from '../sfx.js'
import { G, E } from './engine.js'
import * as L from './loot.js'
import * as R from './rules.js'
import { cloud } from '../net/cloud.js'
import { SNAKE_RELICS } from './serpents.js'
import { canUse } from './skills.js'
export const PERIOD = 72e5, STAY = 18e5, WOUNDS = 8
export const epoch = (t = Date.now()) => Math.floor(t / PERIOD), here = (t = Date.now()) => t % PERIOD < STAY || !!G.skinNow
export const next = (t = Date.now()) => PERIOD - (t % PERIOD), left = (t = Date.now()) => Math.max(0, STAY - (t % PERIOD))
const mm = ms => { const m = Math.max(1, Math.round(ms / 6e4)); return m < 60 ? `${m} мин` : `${(m / 60) | 0} ч ${m % 60} мин` }
let got = 0, at = 0, ep = 0, on = null
const sb = () => (cloud.api?.mode === 'supabase' && cloud.api.user ? cloud.api.sb : null)
async function pull() { at = Date.now(); const e = epoch(), q = sb(); if (e !== ep) { ep = e; got = 0 } if (q) try { const { data } = await q.from('world_boss').select('wounds').eq('epoch', e).maybeSingle(); got = Math.max(got, data?.wounds || 0) } catch { } else got = Math.max(got, G.hero?.skin?.e === e ? G.hero.skin.n : 0); show() }
export const clock = () => new Date((epoch() + 1) * PERIOD).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
export const alive = () => here() && got < WOUNDS
const show = () => { const v = S.loc === 'garden' && G.W.zoneAt(G.pos.x, G.pos.z) === 'bed' ? { n: got, of: WOUNDS, left: Math.ceil(left() / 6e4) * 6e4, here: here(), next: clock(), mine: G.hero?.skin?.e === epoch() ? G.hero.skin.n : 0 } : null; if (JSON.stringify(v) !== JSON.stringify(S.skin)) set({ skin: v }) }
// дважды в секунду, пока герой в Саду
export function watch() {
  if (S.loc !== 'garden') { if (S.skin) set({ skin: null }); on = null; return } const m = G.mobs.find(q => q.home?.world); if (!m) return; const a = here() && got < WOUNDS; if (Date.now() - at > 15000) void pull(); else show(); if (got >= WOUNDS && E.free()) claim()
  if (!a) { if (!m.dead || m.dead < 1e6) { m.dead = 1e9; m.gone = 1; m.g.visible = false } if (on) toast(got >= WOUNDS ? 'Старая Кожа рассыпалась до следующего раза' : 'Старая Кожа уползла', 'warn') } else if (m.dead > 1e6) { m.dead = .01; m.gone = 1; if (on === false || on === null) { E.shake(.8); sfx('door'); buzz('heavy'); toast('Земля дрожит: Старая Кожа ползёт по руслу!', 'warn', 'star') } } on = a
}
export async function wound() {
  const h = G.hero, e = epoch(); h.skin = h.skin?.e === e ? { ...h.skin, n: h.skin.n + 1 } : { e, n: 1 }; const q = sb(); got++; if (q) try { const { data } = await q.rpc('wound_boss', { p_epoch: e }); if (Number.isFinite(data)) got = data } catch { } show(); toast(`Рана на Старой Коже: ${Math.min(got, WOUNDS)} из ${WOUNDS}. Считаются удары всех игроков`, 'good', 'star')
}
// рассыпалась: награда каждому, кто ранил
export function claim() {
  const h = G.hero; if (!h?.skin || h.skin.e !== epoch() || h.skin.done || got < WOUNDS || !h.skin.n) return; h.skin.done = 1; const g = 600 + h.lvl * 60; h.gold += g; L.add(h, 'goldskin', 2); L.add(h, 'snakeskin', 8); const items = []; if (Math.random() < .3 + h.skin.n * .05) { const l = Object.keys(SNAKE_RELICS).filter(k => canUse(h.cls, k)), it = R.makeUnique(l[(Math.random() * l.length) | 0], h.lvl + 1, h.cls); if (h.inv.length < R.BAG) { h.inv.push(it); items.push(it) } else h.gold += R.sellPrice(it) } E.commit(); sfx('level'); set({ loot: { title: 'Старая Кожа рассыпалась', gold: g, items, mats: [['goldskin', 2], ['snakeskin', 8]], rare: items.length ? 1 : 0 } })
}
export const talkWhen = () => (here() ? `Она уже в русле! Уползёт через ${mm(left())}. Ран на ней ${Math.min(got, WOUNDS)} из ${WOUNDS}. Беги!` : `Приползёт в ${clock()}, через ${mm(next())}. Точи топор.`)
