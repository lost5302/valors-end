import { createClient } from '@supabase/supabase-js'
const { VITE_SUPABASE_URL: URL_, VITE_SUPABASE_ANON_KEY: KEY, VITE_TG_BOT: BOT } = import.meta.env
const must = ({ data, error }) => { if (error) throw error; return data }

// Один аккаунт для сайта и Telegram: сервер проверяет подпись Telegram и выдаёт сессию того же пользователя.
const RECOVERY = /type=recovery/.test(location.hash), back = () => location.origin + location.pathname
export async function makeSupabase({ seen, emitPeers, member }) {
  const sb = createClient(URL_, KEY, { auth: { storageKey: 'ashbones:auth' } }), tg = window.Telegram?.WebApp
  const viaTelegram = async body => { const r = must(await sb.functions.invoke('telegram-auth', { body })); must(await sb.auth.verifyOtp({ token_hash: r.token_hash, type: 'email' })); if (r.linked) A.note = 'Telegram привязан к аккаунту сайта' }
  let ch, loc, pch, ach, lastP = 0, pid = crypto.randomUUID(), stamp = new Map()
  const kick = () => { if (A.kicked) return; A.kicked = true; A.onKick?.() }
  const hear = p => { if (typeof p?.id !== 'string' || p.id === pid) return; const k = p.id.slice(0, 40); seen.set(k, p); stamp.set(k, Date.now()); emitPeers() }
  const A = {
    mode: 'supabase', rate: .22, bot: BOT, // реже шлём положение: у бесплатного Supabase 100 сообщений в секунду на всех
    user: null, sb, recovery: RECOVERY,
    async signIn(email, password) { email = email.trim().toLowerCase(); must(await sb.auth.signInWithPassword({ email, password })); await A.me() },
    async signUp(email, password) { email = email.trim().toLowerCase(); const d = must(await sb.auth.signUp({ email, password, options: { emailRedirectTo: back() } })); if (!d.session) return 'confirm'; await A.me() },
    async forgot(email) { must(await sb.auth.resetPasswordForEmail(email, { redirectTo: back() })) },
    async newPassword(password) { must(await sb.auth.updateUser({ password })); A.recovery = false; history.replaceState(null, '', back()); await A.me() },
    async telegramWidget(user) { await viaTelegram({ widget: user }); await A.me() },
    async changePassword(password) { must(await sb.auth.updateUser({ password })) },
    async signOut() { await sb.auth.signOut({ scope: 'local' }) },
    get acct() { return A.user?.id?.slice(0, 12) || '' },
    async linkUrl() { const code = must(await sb.rpc('create_link_code')); return `https://t.me/${BOT}?startapp=link_${code}` },
    async me() { A.user = (await sb.auth.getSession()).data.session?.user || null },
    async pull() { return must(await sb.from('characters').select('data').maybeSingle())?.data || null },
    // сервер сам сравнивает ревизии: старая копия не затрёт новую, а вернёт её
    async push(h) { if (A.kicked) return null; const r = must(await sb.rpc('save_character', { p_data: h, p_rev: Math.floor(h.savedAt / 1000), p_sess: pid })); if (r?.kicked) { kick(); return null } await A.setMember(h); return r?.id ? r : null },
    // один аккаунт играет только на одном устройстве: новое устройство занимает аккаунт, старое останавливается и больше не сохраняет
    async claim() { if (!A.user || A.kicked) return; must(await sb.rpc('claim_session', { p_sess: pid })); if (ach) sb.removeChannel(ach); ach = sb.channel('acct:' + A.user.id, { config: { broadcast: { self: false } } }).on('broadcast', { event: 'claim' }, ({ payload: p }) => { if (p?.s && p.s !== pid) kick() }); ach.subscribe(st => { if (st === 'SUBSCRIBED') ach.send({ type: 'broadcast', event: 'claim', payload: { s: pid } }) }) },
    async wipe() { must(await sb.from('characters').delete().eq('user_id', A.user.id)); must(await sb.from('members').delete().eq('user_id', A.user.id)); await sb.from('villages').delete().eq('user_id', A.user.id) },
    async clans() { const [c, m] = await Promise.all([sb.from('clans').select('id,name,tag').limit(200), sb.from('members').select('user_id,name,lvl,cls,race,bosses,clan_id').order('lvl', { ascending: false }).limit(500)]); return { clans: must(c), members: must(m).map(x => ({ uid: x.user_id, n: x.name, lvl: x.lvl, cls: x.cls, race: x.race, bosses: x.bosses, clan: x.clan_id })) } },
    async createClan(c) { must(await sb.from('clans').insert({ id: c.id, name: c.name, tag: c.tag, owner: A.user.id })) },
    async setMember(h) { const m = member(h); must(await sb.from('members').upsert({ user_id: A.user.id, name: m.n, lvl: m.lvl, cls: m.cls, race: m.race, bosses: m.bosses, clan_id: m.clan })) },
    async wanted() { return must(await sb.rpc('wanted_board')) || [] },
    async saveVillage(c) { must(await sb.from('villages').upsert({ user_id: A.user.id, name: c.n, owner_name: c.o, clan_id: c.clan, clan_open: c.open, invited: c.inv, data: c.d })) },
    async villages() { return must(await sb.from('villages').select('user_id,name,owner_name,clan_id,clan_open,invited').limit(200)).map(x => ({ uid: x.user_id, n: x.name, o: x.owner_name, clan: x.clan_id, open: x.clan_open, inv: x.invited })) },
    async village(u) { const x = must(await sb.from('villages').select('data,owner_name').eq('user_id', u).maybeSingle()); return x && { o: x.owner_name, d: x.data } },
    setLoc(l) { // у каждой локации свой канал
      if (l === loc || !A.user) return; loc = l; if (ch) sb.removeChannel(ch); ch = null; seen.clear(); stamp.clear(); emitPeers(); if (l === 'dungeon') return
      ch = sb.channel('world:' + l, { config: { broadcast: { self: false } } }).on('broadcast', { event: 's' }, ({ payload: p }) => hear(p)).subscribe()
    },
    // у группы свой канал: друзей слышно из любого места, но шлём туда реже
    party(id) { if (pch) sb.removeChannel(pch); pch = null; lastP = 0; if (id && A.user) pch = sb.channel('party:' + id, { config: { broadcast: { self: false } } }).on('broadcast', { event: 's' }, ({ payload: p }) => hear(p)).subscribe() },
    send(s) { if (A.kicked) return; const payload = { ...s, id: pid, ac: A.user?.id?.slice(0, 12) }, t = Date.now(); if (ch?.state === 'joined') ch.send({ type: 'broadcast', event: 's', payload }); if (pch?.state === 'joined' && t - lastP > 850) { lastP = t; pch.send({ type: 'broadcast', event: 's', payload }) } },
  }
  // кто сейчас в игре: общий канал присутствия, считаем уникальных игроков
  let och = null; const online = () => { if (och || !A.user) return; och = sb.channel('online:all', { config: { presence: { key: A.user.id } } }); och.on('presence', { event: 'sync' }, () => { try { const n = Object.keys(och.presenceState()).length; A.onOnline?.(n) } catch { } }).subscribe(st => { if (st === 'SUBSCRIBED') och.track({ t: Date.now() }).catch(() => { }) }) }
  setInterval(online, 4000)
  setInterval(() => { let ch2 = 0; for (const [id, t] of stamp) if (Date.now() - t > 7000) { stamp.delete(id); seen.delete(id); ch2 = 1 } if (ch2) emitPeers() }, 2000)
  await A.me()
  // Мини-приложение входит само; привязка по ссылке link_… всегда идёт через сервер
  if (tg?.initData && (!A.user || tg.initDataUnsafe?.start_param?.startsWith('link_'))) { try { await viaTelegram({ initData: tg.initData }); await A.me() } catch (e) { console.warn('telegram', e) } }
  online()
  return A
}
