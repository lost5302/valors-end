// Проверяет подпись Telegram (Mini App или Login Widget) и выдаёт одноразовый токен входа.
// Развернуть: supabase functions deploy telegram-auth --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2'

const BOT = (Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '').trim()
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const enc = new TextEncoder()
const hmac = async (key: ArrayBuffer | Uint8Array, msg: string) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(msg))
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 }

async function verify(fields: Record<string, string>, secret: ArrayBuffer) {
  const { hash = '', ...rest } = fields
  const check = Object.keys(rest).sort().map((k) => `${k}=${rest[k]}`).join('\n')
  if (!same(hex(await hmac(secret, check)), hash)) throw new Error('bad signature')
  if (Date.now() / 1000 - Number(rest.auth_date) > 86400) throw new Error('expired')
  return rest
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  // без токена подпись проверить нечем: никого не пускаем
  if (!/^\d+:[\w-]{30,}$/.test(BOT)) return Response.json({ error: 'bot is not connected' }, { status: 503, headers: cors })
  try {
    const body = await req.json()
    let tgId: number, start = ''
    if (body.initData) {
      const f = await verify(Object.fromEntries(new URLSearchParams(body.initData)), await hmac(enc.encode('WebAppData'), BOT))
      tgId = JSON.parse(f.user).id; start = f.start_param ?? ''
    } else {
      const w = Object.fromEntries(Object.entries(body.widget ?? {}).map(([k, v]) => [k, String(v)]))
      tgId = Number((await verify(w, await crypto.subtle.digest('SHA-256', enc.encode(BOT)))).id)
    }
    if (!Number.isSafeInteger(tgId)) throw new Error('no user')

    let { data: link } = await db.from('tg_links').select('user_id').eq('telegram_id', tgId).maybeSingle()
    let linked = false
    // Привязка по одноразовому коду. Telegram, где уже есть герой, не перепривязать; пустой аккаунт, созданный при первом запуске, можно
    if (start.startsWith('link_')) {
      const { count } = link ? await db.from('characters').select('user_id', { count: 'exact', head: true }).eq('user_id', link.user_id) : { count: 0 }
      if (count === 0) {
        const { data: c } = await db.from('link_codes').delete().eq('code', start.slice(5)).gt('expires_at', new Date().toISOString()).select('user_id').maybeSingle()
        if (c && c.user_id !== link?.user_id) { const { error } = await db.from('tg_links').upsert({ telegram_id: tgId, user_id: c.user_id }); if (!error) { link = c; linked = true } }
      }
    }
    let email: string
    if (link) {
      const { data, error } = await db.auth.admin.getUserById(link.user_id); if (error) throw error
      email = data.user.email!
    } else {
      email = `tg_${tgId}@telegram.invalid`
      const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { telegram_id: tgId } }); if (error) throw error
      const ins = await db.from('tg_links').insert({ telegram_id: tgId, user_id: data.user.id }); if (ins.error) throw ins.error
    }
    const { data, error } = await db.auth.admin.generateLink({ type: 'magiclink', email }); if (error) throw error
    return Response.json({ token_hash: data.properties.hashed_token, linked }, { headers: cors })
  } catch (e) {
    console.error(e)
    return Response.json({ error: 'auth failed' }, { status: 401, headers: cors })
  }
})
