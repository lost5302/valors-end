// Облако: один интерфейс, три реализации.
//  claude   — база и комната, встроенные в страницу-артефакт
//  supabase — свой сайт + Telegram Mini App, единый аккаунт
//  local    — только localStorage, если облака нет
import { S, set, toast } from '../store.js'
import { RACES, CLASSES, MOBS, validHero, newer, uid } from '../game/rules.js'
import { DELVES } from '../game/delve.js'
import { clean as cleanCoop } from '../game/coop.js'
import { clean as cleanSea, cleanDeck } from '../sea/fleet.js'
import { cleanLook } from '../game/looks.js'
import { titleOf, stat } from '../game/journal.js'
import { CLOAK } from '../game/loot.js'
import { share } from '../game/village.js'
import { setPeers, adopt, start, commit, G } from '../game/engine.js'
import { WEAPS } from '../game/arms.js'
import { WEAR, wearOf } from '../game/wear.js'
const BODIES = ['armor', 'robe', ...wearOf('armor')]

const RK = 'ashbones:alts', GK = 'ashbones:gone'; export const MAXH = 6
const KEY = 'ashbones:hero', CK = 'ashbones:clans', DEV = uid()
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { } } }
// На аккаунте несколько героев: активный лежит как раньше, остальные в alts рядом с ним. gone — удалённые, чтобы не вернулись с другого устройства
const bare = h => { if (!h) return h; const { alts, gone, ...x } = h; return x }, alts = () => (ls.get(RK) || []).filter(validHero), gone = () => ls.get(GK) || []
const keepAlts = (list, act) => ls.set(RK, list.filter(h => h.id !== act?.id).slice(0, MAXH - 1)), pack = h => ({ ...bare(h), alts: alts().filter(x => x.id !== h.id), gone: gone() })
const merge = lists => { const m = new Map(), g = new Set(gone()); for (const h of lists.flat()) { if (!validHero(h) || g.has(h.id)) continue; const o = m.get(h.id), b = bare(h); m.set(h.id, o ? newer(o, b) : b) } return [...m.values()].sort((a, b) => b.savedAt - a.savedAt).slice(0, MAXH) }
const takeGone = rem => { if (Array.isArray(rem?.gone)) ls.set(GK, [...new Set([...gone(), ...rem.gone.map(x => str(x, 40))])].slice(-60)) }
const st = (state, extra) => set({ cloud: { ...S.cloud, state, ...extra } })
const member = h => ({ n: h.name, lvl: h.lvl, cls: h.cls, race: h.race, bosses: h.bosses, clan: h.clan?.id || null })
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, n)
export const cleanName = v => str(v, 16).trim()

// ─── Игроки рядом: всё, что пришло по сети, проверяем ───
const seen = new Map(), said = new Map()
function cleanPeer(id, p) {
  if (!p || typeof p !== 'object' || !Number.isFinite(p.x) || !Number.isFinite(p.z) || !Object.hasOwn(RACES, p.r) || !Object.hasOwn(CLASSES, p.c)) return null
  const o = { id, t0: p, n: str(p.n, 16) || 'Без имени', g: str(p.g, 5), r: p.r, c: p.c, v: Math.max(1, Math.min(99, p.v | 0)), l: p.l, x: Math.max(-120, Math.min(120, p.x)), z: Math.max(-120, Math.min(120, p.z)), d: [0, 1, 2, 3].includes(p.d) ? p.d : 0, b: p.b ? 1 : 0 }
  const gi = (v, ok) => (Array.isArray(v) && ok.includes(v[0]) ? [v[0], Math.max(0, Math.min(4, v[1] | 0))] : null); if (p.e && typeof p.e === 'object') o.e = { w: gi(p.e.w, WEAPS), a: gi(p.e.a, BODIES), m: Number.isInteger(p.e.m) ? Math.max(0, Math.min(4, p.e.m)) : null }
  if (Array.isArray(p.lb) && typeof p.lb[0] === 'string') o.lb = [str(p.lb[0], 12), p.lb[1] ? 1 : 0, Number.isInteger(p.lb[2]) ? p.lb[2] : 0, Array.isArray(p.lb[3]) ? p.lb[3].slice(0, 6).map(x => str(x, 16)) : null]; if (typeof p.rn === 'string') { o.rn = str(p.rn, 20); o.dk = p.dk ? 1 : 0 }
  if (p.sh) { const q = cleanSea(p.sh); if (q) o.sh = q } if (typeof p.bk === 'string') o.bk = str(p.bk, 24); if (p.bd) { const q = cleanDeck(p.bd); if (q) o.bd = q } if (Array.isArray(p.sg) && Number.isInteger(p.sg[0])) o.sg = [p.sg[0], str(p.sg[1], 20)]
  if (typeof p.hid === 'string' && /^[a-z0-9]{4,24}$/.test(p.hid)) o.hid = p.hid
  if (typeof p.di === 'string') o.di = str(p.di, 200)
  if (Array.isArray(p.pe)) o.pe = [str(p.pe[0], 16), p.pe[1] | 0]; if (typeof p.pb === 'string') o.pb = str(p.pb, 20) // змейка и зверь: вид проверяют PET.clean и BS.clean
  if (typeof p.ac === 'string') o.ac = str(p.ac, 12)
  o.a = cleanLook(p.a); o.i = str(p.i, 16); o.f = p.f ? 1 : 0; if (typeof p.tt === 'string' && titleOf(p.tt)) o.tt = p.tt; if (p.du && typeof p.du === 'object' && !Array.isArray(p.du)) o.du = p.du; if (p.tr && typeof p.tr === 'object' && !Array.isArray(p.tr)) o.tr = p.tr; if (o.e && typeof p.e.c === 'string' && (Object.hasOwn(CLOAK, p.e.c) || WEAR[p.e.c]?.slot === 'cloak')) o.e.c = p.e.c; if (o.e && Array.isArray(p.e.t)) o.e.t = ['head', 'hands', 'legs', 'amulet'].map((s, i) => typeof p.e.t[i] === 'string' && Object.hasOwn(WEAR, p.e.t[i]) && WEAR[p.e.t[i]].slot === s ? p.e.t[i] : 0); if (Number.isFinite(p.vr)) o.vr = p.vr
  const m = p.m; if (Array.isArray(m) && Number.isFinite(m[0]) && m[1]) { const last = said.get(id); if (last?.ts !== m[0]) { said.set(id, { ts: m[0], text: str(m[1], 120), at: Date.now() }); if (last || Date.now() - m[0] < 30000) chat(o.n, str(m[1], 120)) } }
  const id9 = v => (typeof v === 'string' && /^[a-z0-9]{6,24}$/.test(v) ? v : null), int = (v, a, b) => Math.max(a, Math.min(b, v | 0))
  if (p.pi && typeof p.pi === 'object' && id9(p.pi.id)) o.pi = { to: str(p.pi.to, 16), id: p.pi.id }
  if (p.pt && typeof p.pt === 'object' && id9(p.pt.id)) { const t = p.pt, q = t.q; o.pt = { id: t.id, mh: int(t.mh, 1, 99999), hp: int(t.hp, 0, 99999) }; if (typeof t.ge === 'string') o.pt.ge = ['kill', 'spare', 'throne'].includes(t.ge) ? t.ge : ''; if (Array.isArray(q) && ['forest', ...Object.keys(DELVES)].includes(q[0])) { o.pt.q = [q[0], int(q[1], 1, 1e9), int(q[2], 1, DELVES[q[0]]?.floors.length || 1)]; o.pt.kd = (Array.isArray(t.kd) ? t.kd : []).slice(0, 80).map(x => int(x, 0, 99)) } if (Array.isArray(t.ev)) o.pt.ev = t.ev.slice(-6).filter(e => Array.isArray(e) && Number.isInteger(e[0]) && typeof e[1] === 'string' && Object.hasOwn(MOBS, e[1])).map(e => [e[0], e[1], int(e[2], 1, 99), int(e[3], -200, 200), int(e[4], -200, 200), int(e[5] ?? -1, -1, 999), str(e[6], 24)]) }
  if (o.pt) for (const k of ['cb', 'ce']) if (p[k]) { const c = cleanCoop(p[k]); if (c) o[k] = c }
  const q = said.get(id); if (q && Date.now() - q.at < 7000) o.say = q.text
  return o
}
const chat = (n, t, me) => set(s => ({ chat: [...s.chat.slice(-39), { id: uid(), n, t, me }] }))
const emitPeers = () => setPeers([...seen].map(([id, p]) => cleanPeer(id, p)).filter(Boolean))

// ─── Реализации ───
const local = {
  mode: 'local', async pull() { return null }, async push() { }, async wipe() { },
  async clans() { const c = ls.get(CK) || [], h = G.hero; return { clans: c, members: h ? [{ uid: 'me', ...member(h) }] : [] } },
  async createClan(c) { ls.set(CK, [...(ls.get(CK) || []), c]) }, async setMember() { }, send() { }, uid: 'me', async saveVillage() { }, async villages() { return [] }, async village() { return null },
}
const card = v => ({ n: v.n, o: str(G.hero.name, 16), clan: G.hero.clan?.id || null, open: !!v.clan, inv: v.inv || [], d: share(v) })
if (import.meta.env.DEV && /lan/.test(location.search)) { // проверка сети на одном компьютере: две вкладки видят друг друга
  const bc = new BroadcastChannel('lan'), me = uid(), vs = new Map(); local.uid = me; let last
  bc.onmessage = ({ data: [k, id, p] }) => { if (k === 's') { seen.set(id, p); emitPeers() } if (k === 'v') vs.set(id, p) }
  local.send = s => { last = s; bc.postMessage(['s', me, s]) }; local.saveVillage = async c => bc.postMessage(['v', me, c]); local.villages = async () => [...vs].map(([i, v]) => ({ uid: i, ...v })); local.village = async i => vs.get(i); window.__lan = { seen, vs, me }
}
async function claudeAdapter() {
  const [db, user, room] = await Promise.all(['db', 'user', 'room'].map(n => window.claude.use(n).catch(() => null))), id = await user?.id()
  if (!db || !id) return room ? { ...local, send: sender(room) } : null
  const doc = db.doc(`data/users/${id}/save`); let mine = 0, chain = Promise.resolve()
  const q = f => (chain = chain.then(f, f))
  const A = {
    mode: 'claude', uid: id,
    saveVillage: c => q(() => db.doc('villages/' + id).set(c)), async villages() { return (await db.collection('villages').limit(300).get()).docs.map(d => ({ uid: d.id, ...d.data() })) }, async village(u) { const s = await db.doc('villages/' + u).get(); return s.exists ? s.data() : null },
    async pull() { const s = await doc.get(); const h = s.exists ? s.data().hero : null; return h ? structuredClone(h) : null },
    push: h => q(async () => { const body = structuredClone(h); mine = body.rev; await doc.set({ hero: body, dev: DEV }); await db.doc('members/' + id).set(member(body)) }),
    wipe: () => q(async () => { await doc.set({ hero: null, dev: DEV }); await db.doc('members/' + id).delete(); await db.doc('villages/' + id).delete().catch(() => { }) }),
    async clans() { const [c, m] = await Promise.all([db.collection('clans').limit(200).get(), db.collection('members').orderBy('lvl', 'desc').limit(500).get()]); return { clans: c.docs.map(d => ({ id: d.id, ...d.data() })), members: m.docs.map(d => ({ uid: d.id, ...d.data() })) } },
    createClan: c => db.doc('clans/' + c.id).set({ name: c.name, tag: c.tag, by: id }), setMember: h => db.doc('members/' + id).set(member(h)),
    send: sender(room),
    watch() { doc.onSnapshot(s => { const d = s.exists && !s.metadata.fromCache && !s.metadata.hasPendingWrites ? s.data() : null; if (d && d.dev !== DEV) fromElsewhere(d.hero && structuredClone(d.hero)) }, () => { }) },
  }
  return A
}
function sender(room) {
  if (!room) return () => { }
  room.onPeers(({ peers }) => { seen.clear(); for (const p of peers) if (!p.isMe && p.kind === 'viewer') seen.set(p.peer, p.presence); emitPeers() }, () => { seen.clear(); emitPeers() })
  return s => { room.presence(s).catch(() => { }) }
}
async function supabaseAdapter() {
  const { makeSupabase } = await import('./supabase.js')
  const a = await makeSupabase({ seen, emitPeers, member, fromElsewhere }); if (a && typeof a === 'object') { a.onOnline = n => set({ online: n }); a.onKick = kicked } return a
}
// аккаунт открыли на другом устройстве: здесь всё замирает и больше не сохраняется
let out = false
function kicked() { if (out) return; out = true; set({ screen: 'kicked', panel: null, trade: null, battle: null, duel: null, loot: null }); seen.clear(); emitPeers() }
function fromElsewhere(h) { // прогресс с другого устройства
  if (!validHero(h) || !G.hero || S.screen !== 'game') return
  takeGone(h); const all = merge([h, h.alts || [], alts()]); keepAlts(all, G.hero); h = all.find(x => x.id === G.hero.id); if (!h) return
  if (h.id === G.hero.id && newer(h, G.hero) === h && h.rev !== G.hero.rev) { adopt(h); ls.set(KEY, h); toast('Прогресс обновлён с другого устройства') }
}

// ─── Интерфейс для игры ───
const DK = 'ashbones:draft'
let A = local, auth = null, lastS = '', lastT = 0, mine = null
export const cloud = {
  get api() { return A }, get uid() { return A.uid || A.user?.id || 'me' }, async saveVillage(v) { await A.saveVillage(structuredClone(card(v))) }, villages: () => A.villages(), village: u => A.village(String(u).slice(0, 60)), get auth() { return auth }, get draft() { return ls.get(DK) }, keepDraft: h => ls.set(DK, h),
  loadLocal: () => { const h = ls.get(KEY); return validHero(h) ? h : null }, saveLocal: h => { if (!out) ls.set(KEY, h) }, get acct() { return A.acct || '' }, get out() { return out },
  async push(h) { if (A.mode === 'local' || !h || out) return; st('saving'); try { const r = await A.push(pack(h)); if (r) { fromElsewhere(r) } st('ok') } catch (e) { st('offline'); console.warn('cloud', e?.code || e?.message) } },
  async boot() {
    if (window.claude?.use) {
      const p = claudeAdapter(), a = await Promise.race([p, new Promise(r => setTimeout(r, 5000, 'late'))])
      if (a === 'late') p.then(async x => { if (x) { A = x; st('ok', { mode: A.mode }); await cloud.reconcile(true) } }); else if (a) A = a
    } else if (import.meta.env.VITE_SUPABASE_URL) { try { auth = await supabaseAdapter(); if (auth.user) { A = auth; await A.claim().catch(e => console.warn('claim', e)) } } catch (e) { console.warn(e) } }
    st(A.mode === 'local' ? 'idle' : 'ok', { mode: A.mode }); await cloud.reconcile()
  },
  // вошли по почте или через Telegram: подтягиваем героя из облака или отправляем туда нового
  async signedIn() { A = auth; await A.claim?.().catch(e => console.warn('claim', e)); st('ok', { mode: 'supabase' }); await cloud.reconcile(false, true) },
  async signOut() { // сначала дописываем героя на сервер, потом чистим браузер: чужие герои не должны достаться следующему
    if (A.mode === 'supabase' && G.hero) await Promise.race([cloud.push(G.hero), new Promise(r => setTimeout(r, 4000))])
    try { await auth?.signOut() } catch { } G.hero = null; for (const k of [KEY, RK, GK, DK]) ls.set(k, null); location.reload()
  },
  async reconcile(late, enter) {
    const playing = G.hero; let rem = null
    // связь на телефоне часто рвётся в первую секунду: пробуем трижды и не говорим «героев нет», пока сервер не ответил
    for (let i = 0; ; i++) try { rem = await A.pull(); if (!validHero(rem)) rem = null; break } catch (e) { if (i < 2) { await new Promise(r => setTimeout(r, 700 * (i + 1))); continue } st('offline'); if (enter) throw new Error('heroes-offline'); break }
    takeGone(rem); const list = merge([playing || cloud.loadLocal(), alts(), rem, rem?.alts || []])
    if (playing) { const h = list.find(x => x.id === playing.id) || playing; keepAlts(list, h); if (h !== playing && h.rev !== playing.rev) { ls.set(KEY, h); start(h) } else cloud.push(G.hero) }
    else if (!list.length) { const d = enter && ls.get(DK); if (validHero(d)) cloud.created(d); else if (!late) set({ roster: [], saved: null, screen: 'create' }) }
    else { const d = enter && ls.get(DK), top = list[0]; ls.set(KEY, top); keepAlts(list, top); if (validHero(d) && list.length < MAXH) cloud.created(d); else if (enter && list.length === 1) { start(top); cloud.push(top) } else { set({ roster: list, saved: top, screen: 'create' }); if (A.mode !== 'local') cloud.push(top) } }
    A.watch?.()
  },
  resolve(h) { const other = S.conflict; set({ conflict: null }); ls.set(KEY, h); start(h); if (h === other.loc) { h.rev = Math.max(h.rev, other.rem.rev) + 1; cloud.push(h) } },
  enter(h) { keepAlts(S.roster || [], h); ls.set(KEY, h); set({ roster: null, saved: null }); start(h); cloud.push(h) },
  // вернуться к выбору героя
  leave() { const h = G.hero; if (!h) return; ls.set(KEY, h); cloud.push(h); const list = merge([h, alts()]); G.hero = null; set({ panel: null, hero: null, roster: list, saved: list.find(x => x.id === h.id) || list[0], screen: 'create' }) },
  // удалить героя по номеру; остальные остаются
  async remove(id) { ls.set(GK, [...gone(), id].slice(-60)); const list = merge([cloud.loadLocal(), alts()]), next = list[0] || null; G.hero = null; ls.set(KEY, next); keepAlts(list, next); set({ hero: null, panel: null, roster: list, saved: next, screen: 'create' }); if (next) await cloud.push(next); else try { await A.wipe() } catch { } },
  async refresh() { if (A.mode === 'local' || !G.hero || S.battle) return; try { fromElsewhere(await A.pull()) } catch { } },
  created(h) { ls.set(DK, null); keepAlts(merge([S.roster || [], cloud.loadLocal(), alts()]), h); set({ roster: null, saved: null }); ls.set(KEY, h); start(h); commit(true) },
  wipe: () => cloud.remove(G.hero.id),
  clans: () => A.clans(), async createClan(c) { await A.createClan(c) }, setMember: h => A.setMember(h), setLoc: l => { A.setLoc?.(l); emitPeers() },
  sendState(s) { if (mine) s.m = mine; const j = JSON.stringify(s), t = Date.now(); if (j === lastS && t - lastT < 2500) return; lastS = j; lastT = t; A.send(s) },
  say(text) { const t = str(text, 120).trim(); if (!t) return; mine = [Date.now(), t]; stat(G.hero, 'say'); chat(G.hero.name, t, true); set({ mySay: t }); const m = mine; setTimeout(() => { if (mine === m) set({ mySay: null }) }, 7000) },
}
