// Чат с ботом: приветствие с картинкой и кнопкой «Играть», кнопка у поля ввода, описание и команды.
// Настройка: открыть /functions/v1/telegram-bot. Повторный вызов ничего не меняет, пока не вырос номер V.
const V = 1
const BOT = (Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '').trim()
const SITE = 'https://lost5302.github.io/valors-end/', SELF = `${Deno.env.get('SUPABASE_URL')}/functions/v1/telegram-bot?v=${V}`
const enc = new TextEncoder()
const secret = async () => { const k = await crypto.subtle.importKey('raw', enc.encode(BOT), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode('valors-end webhook')))].map((x) => x.toString(16).padStart(2, '0')).join('') }
const api = async (m: string, body: unknown = {}) => { const r = await (await fetch(`https://api.telegram.org/bot${BOT}/${m}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json(); if (!r.ok) throw new Error(`${m}: ${r.description}`); return r.result }

const HELLO = '<b>Valor’s End</b>\n\nВы просыпаетесь в деревне Старый Бор. Безумный старик в палатке твердит о древнем мече, а на троне сидит Царь Ереван.\n\n⚔️ Бои на кубике d20\n🏰 Леса, подземелья и Вороний замок\n🎣 Рыбалка, ремесло, своя деревня\n👥 Друзья в одном мире с вами\n\nГерой сохраняется сам.'
const HELP = '<b>Как играть</b>\n\n• Ходите стрелками на экране, на компьютере клавишами WASD.\n• Подойдите к человеку или двери, и появится кнопка действия.\n• Задания дают на доске в гильдии.\n• Чтобы играть с другом, отправьте ему игру кнопкой ниже и встретьтесь в городе.'

async function setup() {
  const name = (await api('getMe')).username
  if ((await api('getWebhookInfo')).url === SELF) return { ok: true, name, changed: false }
  await api('setMyShortDescription', { short_description: 'Мрачная пиксельная онлайн-RPG. Проснись. Найди меч. Займи трон.' })
  await api('setMyDescription', { description: 'Мрачная пиксельная онлайн-RPG прямо в Telegram.\n\nСоздайте героя, исследуйте лес и подземелья, деритесь на кубике d20 и играйте вместе с друзьями.\n\nНажмите «Запустить», чтобы начать.' })
  await api('setMyCommands', { commands: [{ command: 'play', description: 'Играть' }, { command: 'invite', description: 'Позвать друга' }, { command: 'help', description: 'Как играть' }] })
  await api('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Играть', web_app: { url: SITE } } })
  await api('setWebhook', { url: SELF, secret_token: await secret(), allowed_updates: ['message'], drop_pending_updates: true }) // последним: он же отметка, что всё настроено
  return { ok: true, name, changed: true }
}

Deno.serve(async (req) => {
  if (!/^\d+:[\w-]{30,}$/.test(BOT)) return Response.json({ error: 'bot is not connected' }, { status: 503 })
  if (req.method === 'GET') { try { return Response.json(await setup()) } catch (e) { console.error(String(e)); return Response.json({ ok: false }, { status: 502 }) } }
  if (req.headers.get('x-telegram-bot-api-secret-token') !== await secret()) return new Response('no', { status: 401 })
  try {
    const m = (await req.json()).message, text = String(m?.text ?? ''), one = m?.chat?.type === 'private'
    if (!m?.chat?.id || m.from?.is_bot || (!one && !/^\/(start|play|invite|help)(@valors_end_bot)?\b/i.test(text))) return Response.json({})
    const link = 'https://t.me/valors_end_bot?startapp', share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('Пойдём в Valor’s End! Встретимся в городе у фонтана.')}`
    const play = one ? { text: '⚔️ Играть', web_app: { url: SITE } } : { text: '⚔️ Играть', url: link } // запуск прямо из кнопки Telegram разрешает только в личном чате
    const reply_markup = { inline_keyboard: [[play], [{ text: 'Позвать друга', url: share }]] }
    if (/^\/help/i.test(text)) return Response.json({ method: 'sendMessage', chat_id: m.chat.id, text: HELP, parse_mode: 'HTML', reply_markup })
    if (/^\/invite/i.test(text)) return Response.json({ method: 'sendMessage', chat_id: m.chat.id, text: `Отправьте другу эту ссылку:\n${link}\n\nОна открывает игру сразу в Telegram.`, reply_markup })
    return Response.json({ method: 'sendPhoto', chat_id: m.chat.id, photo: `${SITE}bot.jpg?v=${V}`, caption: HELLO, parse_mode: 'HTML', reply_markup })
  } catch (e) { console.error(String(e)); return Response.json({}) }
})
