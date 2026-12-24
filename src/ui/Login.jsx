import React, { useEffect, useRef, useState } from 'react'
import { cloud } from '../net/cloud.js'
import { use, toast } from '../store.js'
import { Panel } from './bits.jsx'
// Вход по почте или через Telegram. Нужен сервер Supabase; без него честно говорим, где хранится герой.
export const saveNote = mode => mode === 'claude' ? 'Герой сам сохраняется в облаке этой страницы, под вашим аккаунтом Claude.' : mode === 'supabase' ? 'Вы вошли. Герой сохраняется в облаке.' : 'Без входа герой хранится только в этом браузере.'
const code = e => { const m = `${e?.code || ''} ${e?.message || ''}`; return /invalid_credentials|invalid login/i.test(m) ? 'no' : /user_already_exists|email_exists|already|registered/i.test(m) ? 'taken' : /not_confirmed|not confirmed/i.test(m) ? 'confirm' : /rate_limit|rate limit|seconds|429/i.test(m) ? 'rate' : /weak_password|same_password|password/i.test(m) ? 'weak' : /email_address_invalid|validate email|invalid format/i.test(m) ? 'mail' : /heroes-offline/.test(m) ? 'heroes' : 'net' }
const TEXT = { confirm: 'Сначала подтвердите почту по ссылке в письме.', rate: 'Слишком много попыток. Подождите минуту и попробуйте снова.', weak: 'Пароль слишком простой. Нужно хотя бы 8 символов.', mail: 'Проверьте адрес почты, в нём опечатка.', net: 'Сервер не ответил. Проверьте интернет и попробуйте ещё раз.', heroes: 'Вы вошли, но герои не загрузились из-за связи. Нажмите ещё раз.' }
// частые опечатки в адресе: gmail.con, gmial.com, mail.ry
const OOPS = [[/@(gmial|gmai|gmal|gnail|gamil)\./i, '@gmail.'], [/\.(con|cmo|vom|cim)$/i, '.com'], [/@gmail\.(ru|co|cm|om)$/i, '@gmail.com'], [/@(mail|yandex|bk|inbox)\.(ry|tu)$/i, (_, d) => `@${d}.ru`]]
const better = m => { let x = m.trim(); for (const [a, b] of OOPS) x = x.replace(a, b); return x !== m.trim() ? x : null }
const Password = ({ v, on, fresh, label }) => { const [see, set] = useState(false); return <label className="field" htmlFor="pw">{label}<div className="pwrow"><input id="pw" type={see ? 'text' : 'password'} minLength={fresh ? 8 : undefined} autoComplete={fresh ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={v} onChange={e => on(e.target.value)} /><button type="button" aria-pressed={see} onClick={() => set(!see)}>{see ? 'Скрыть' : 'Показать'}</button></div></label> }
export default function Auth({ way, onClose }) {
  const A = cloud.auth, mode = use(s => s.cloud.mode), rec = A?.recovery, [tab, setTab] = useState(way === 'new' ? 'up' : way), [email, setE] = useState(''), [pw, setP] = useState(''), [msg, setM] = useState(null), [busy, setB] = useState(''), [forgot, setF] = useState(false), w = useRef()
  // войти, загрузить героев и только потом закрыть окно: если что-то сорвётся, игрок увидит причину здесь же
  const run = async (f, name = 'Входим…') => { setB(name); setM(null); try { const r = await f(); if (typeof r === 'string') setM({ ok: 1, t: r }); else { setB('Загружаем героев…'); await cloud.signedIn(); onClose(); return } } catch (e) { const c = code(e); console.warn('auth', c); setM({ c, t: TEXT[c] }) } setB('') }
  const signUp = () => run(async () => { try { if (await A.signUp(email, pw) === 'confirm') return 'Мы отправили письмо. Откройте ссылку из него, и игра продолжится с вашим героем.' } catch (e) {
    if (code(e) !== 'taken') throw e; try { await A.signIn(email, pw) } catch (x) { if (code(x) === 'no') throw Object.assign(new Error('taken'), { code: 'user_already_exists' }); throw x } } }, 'Создаём аккаунт…') // почта уже есть, а пароль верный — просто впускаем
  const signIn = () => run(() => A.signIn(email, pw))
  useEffect(() => { if (tab !== 'tg' || !A?.bot || !w.current) return; window.onTgAuth = u => run(() => A.telegramWidget(u)); const s = document.createElement('script'); s.src = 'https://telegram.org/js/telegram-widget.js?22'; s.async = true; Object.entries({ 'telegram-login': A.bot, size: 'large', radius: '0', onauth: 'onTgAuth(user)' }).forEach(([k, v]) => s.setAttribute('data-' + k, v)); w.current.replaceChildren(s) }, [tab])
  const up = tab === 'up', fix = better(email), go = t => { setTab(t); setM(null); setF(false) }
  const bad = msg && (msg.c === 'no' ? <div className="err choice" role="alert"><p>Такого аккаунта нет или пароль другой.</p><p>Играете первый раз? Создайте аккаунт с этой почтой и паролем.</p><button type="button" onClick={signUp}>Создать аккаунт</button></div>
    : msg.c === 'taken' ? <div className="err choice" role="alert"><p>Эта почта уже зарегистрирована, но пароль другой. Проверьте пароль и войдите.</p><button type="button" onClick={() => go('in')}>Перейти ко входу</button></div> : <p className={msg.ok ? 'fine' : 'err'} role="alert">{msg.t}</p>)
  if (!A) return <Panel title={way === 'tg' ? 'Вход через Telegram' : 'Вход по почте'} onClose={onClose}><p>{saveNote(mode)}</p><p>Сервер игры сейчас не отвечает. Проверьте интернет и обновите страницу. Герой в этом браузере никуда не денется.</p><button className="cta" onClick={() => location.reload()}>Обновить</button></Panel>
  if (rec) return <Panel title="Новый пароль" onClose={onClose}><form className="auth" onSubmit={e => { e.preventDefault(); run(() => A.newPassword(pw), 'Сохраняем…') }}><Password label="Новый пароль, от 8 символов" fresh v={pw} on={setP} />{bad}<button className="cta" disabled={!!busy}>{busy || 'Сохранить и войти'}</button></form></Panel>
  return <Panel title={tab === 'tg' ? 'Вход через Telegram' : up ? 'Новый аккаунт' : 'Вход по почте'} onClose={busy ? undefined : onClose}><p className="hint">Один аккаунт для сайта и Telegram. Герой, вещи и задания будут на всех ваших устройствах.</p>
    {tab === 'tg' ? <div className="auth">{A.bot ? <div ref={w} /> : <p>Бот Telegram ещё не подключён к сайту.</p>}{busy && <p>{busy}</p>}{bad}<button type="button" className="ghost" onClick={() => go('in')}>Лучше по почте</button></div>
      : <form className="auth" onSubmit={e => { e.preventDefault(); if (!busy) up ? signUp() : signIn() }}>
        <div className="seg"><button type="button" aria-pressed={!up} onClick={() => go('in')}>Вход</button><button type="button" aria-pressed={up} onClick={() => go('up')}>Регистрация</button></div>
        <label className="field" htmlFor="em">Почта<input id="em" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={email} onChange={e => { setE(e.target.value); setM(null) }} /></label>
        {fix && <button type="button" className="ghost fixm" onClick={() => setE(fix)}>Возможно, вы имели в виду {fix}</button>}
        <Password label={up ? 'Придумайте пароль, от 8 символов' : 'Пароль'} fresh={up} v={pw} on={v => { setP(v); setM(null) }} />
        {bad}<button className="cta" disabled={!!busy}>{busy || (up ? 'Создать аккаунт' : 'Войти')}</button>
        {!up && (forgot ? <p className="hint">Письма для смены пароля игра пока не отправляет. Если вы вошли на другом устройстве, откройте там «Герой» и нажмите «Сменить пароль». Иначе напишите автору игры.</p> : <button type="button" className="ghost" onClick={() => setF(true)}>Забыли пароль?</button>)}</form>}</Panel>
}
// смена пароля в окне героя: работает без писем, пока вы вошли
export function ChangePassword() {
  const [open, set] = useState(false), [pw, setP] = useState(''), [err, setErr] = useState(''), [busy, setB] = useState(false), A = cloud.auth
  if (!A?.user?.email || /telegram|@tg\./i.test(A.user.email)) return null
  if (!open) return <button type="button" onClick={() => set(true)}>Сменить пароль</button>
  return <form className="auth" onSubmit={async e => { e.preventDefault(); setB(true); setErr(''); try { await A.changePassword(pw); toast('Пароль изменён', 'good'); set(false); setP('') } catch (x) { setErr(/same_password|different/i.test(`${x?.code} ${x?.message}`) ? 'Это ваш прежний пароль' : TEXT[code(x)] || TEXT.net) } setB(false) }}><p className="hint">Аккаунт: {A.user.email}</p><Password label="Новый пароль, от 8 символов" fresh v={pw} on={setP} />{err && <p className="err" role="alert">{err}</p>}<button className="cta" disabled={busy}>Сохранить пароль</button></form>
}
