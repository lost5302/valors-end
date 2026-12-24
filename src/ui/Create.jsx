import React, { useEffect, useMemo, useRef, useState } from 'react'
import { RACES, CLASSES, STATS, newHero, mod, derive, startWeapons, weaponName, HOME, validHero } from '../game/rules.js'
import { defLook, randLook } from '../game/looks.js'
import { START } from '../game/wear.js'
import { SKILLS } from '../game/skills.js'
import { PERKS, TRAIT } from '../game/perks.js'
import { showPreview, showSaved, turnPreview, closePreview } from '../game/engine.js'
import { cloud, cleanName, MAXH } from '../net/cloud.js'
import { use, set } from '../store.js'
import { Bust, Ico } from './bits.jsx'
import { logo } from './logo.js'
import Looks, { Sex, swapSex } from './Looks.jsx'
import { STORY, ORIGINS, giftText } from '../game/origins.js'
import { Skill } from './Skill.jsx'
import Auth, { saveNote } from './Login.jsx'
import { sfx } from '../sfx.js'
const any = a => a[Math.floor(Math.random() * a.length)], STEPS = ['Герой', 'Внешность', 'Умения', 'История']
// Стартовый экран: слева живой герой, в центре название, справа выбор, снизу кнопки
export default function Create() {
  const saved = use(s => s.saved), roster = use(s => s.roster) || [], [ask, setAsk] = useState(null), mode = use(s => s.cloud.mode), d0 = useMemo(() => { const d = cloud.draft; return validHero(d) ? d : null }, [])
  const [name, setName] = useState(() => d0?.name || window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name?.slice(0, 16) || ''), [race, setRace] = useState(d0?.race || 'human'), [cls, setCls] = useState(d0?.cls || 'warrior'), [own, setOwn] = useState(!!d0), [look, setLook] = useState(d0?.look || defLook('human')), [wp, setWp] = useState(d0?.eq.weapon?.icon || 'sword'), [perk, setPerk] = useState(d0?.perks?.[0] || 'wall'), [wr, setWr] = useState(() => Math.max(0, START[d0?.cls || 'warrior'].findIndex(w => w[0] === d0?.eq.armor?.icon))), [step, setStep] = useState(0), [err, setErr] = useState(''), [body, setBody] = useState(false), [org, setOrg] = useState(d0?.origin || null), form = useRef(), [auth, setAuth] = useState(() => cloud.auth?.recovery ? 'in' : null)
  const C = CLASSES[cls], arms = startWeapons(race, cls), weapon = arms.includes(wp) ? wp : arms[0], perks = PERKS[cls], pk = perks.find(p => p.id === perk) || perks[0]
  const wear = START[cls][wr] || START[cls][0], h = newHero('x', race, cls, { wear: wr, weapon, look, perk: pk.id }), d = derive(h), origin = ORIGINS[race].find(o => o.id === org) || ORIGINS[race][0], last = STEPS.length - 1
  useEffect(() => { saved ? showSaved(saved) : showPreview(race, cls, look, weapon, step === 1 ? null : wear) }, [saved, race, cls, look, weapon, wear, step === 1])
  useEffect(() => { closePreview(saved ? 0 : step === 1 ? (body ? 2 : 1) : step === 2 ? 2 : 0); return () => closePreview(0) }, [step, body, saved, race, cls, look, weapon, wear])
  useEffect(() => { form.current?.scrollTo(0, 0) }, [step])
  const pickCls = k => { setCls(k); setWr(0); setOwn(true); setWp(startWeapons(race, k)[0]); setPerk(PERKS[k][0].id); sfx('coin') }
  const pickRace = k => { const c = own ? cls : HOME[k]; setRace(k); setCls(c); setWp(startWeapons(k, c)[0]); if (c !== cls) setWr(0); if (c !== cls) setPerk(PERKS[c][0].id); setLook(defLook(k, look.g)); sfx('coin') }
  const roll = () => { const r = any(Object.keys(RACES)), c = any(Object.keys(CLASSES)); setRace(r); setCls(c); setOwn(true); setWr(any([0, 1, 2])); setWp(any(startWeapons(r, c))); setPerk(any(PERKS[c]).id); setLook(randLook(r)); setOrg(any(ORIGINS[r]).id); sfx('dice') }
  const make = () => { const n = cleanName(name); if (n.length < 2) { setStep(0); setErr('Впишите имя героя, от 2 до 16 символов'); setTimeout(() => document.getElementById('hero-name')?.focus(), 60); return null } return newHero(n, race, cls, { wear: wr, weapon, look, perk: pk.id, origin: origin.id }) }
  const begin = e => { e?.preventDefault(); if (saved) { sfx('level'); return cloud.enter(saved) } const x = make(); if (x) { sfx('level'); cloud.created(x) } }
  // нового героя запоминаем до входа: после письма с подтверждением он не потеряется
  const login = way => { if (!saved && cloud.auth && cleanName(name).length >= 2) { const x = make(); if (x) cloud.keepDraft(x) } setAuth(way) }
  const next = () => { if (step === 0 && cleanName(name).length < 2) return void make(); setStep(step + 1); sfx('ui') }
  const signed = mode === 'supabase'
  // вошли в аккаунт, а героя ещё нет: говорим, что делать дальше
  useEffect(() => { if (signed && !saved && !roster.length) { setStep(0); const n = document.getElementById('hero-name'); n?.scrollIntoView({ block: 'center' }); n?.focus({ preventScroll: true }) } }, [signed, !!saved])
  const drag = e => { if (e.buttons || e.pointerType === 'touch') turnPreview((e.movementX || 0) * .016) }
  return <div className={'start' + (saved ? ' back' : ' s' + step) + (!saved && step ? ' closeup' : '')}>
    <div className="spin" onPointerDown={e => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { } }} onPointerMove={drag} aria-hidden="true" />
    <div className="turns"><button type="button" aria-label="Повернуть влево" onClick={() => turnPreview(-.8)}>‹</button><span>{saved ? saved.name : `${RACES[race].name}, ${C.name.toLowerCase()}`}</span><button type="button" aria-label="Повернуть вправо" onClick={() => turnPreview(.8)}>›</button></div>
    <header className="title"><h1><img className="px" src={logo()} alt="Valor's End" /></h1><p>Проснись. Найди меч. Займи трон.</p></header>
    {saved ? <section className="pick heroes"><h2>Ваши герои</h2><ul>{roster.map(h => <li key={h.id} className={h.id === saved.id ? 'on' : ''}><button type="button" className="who1" aria-pressed={h.id === saved.id} onClick={() => { set({ saved: h }); setAsk(null); sfx('coin') }} onDoubleClick={() => cloud.enter(h)}><Bust h={h} size={58} /><span><b>{h.name}</b><small>{RACES[h.race].name}, {CLASSES[h.cls].name.toLowerCase()}</small><small>Уровень {h.lvl}, золота {h.gold}, боссов {h.bosses}</small></span></button>{h.id === saved.id && (ask === h.id ? <div className="row"><button type="button" className="danger" onClick={() => { setAsk(null); cloud.remove(h.id) }}>Да, удалить навсегда</button><button type="button" onClick={() => setAsk(null)}>Оставить</button></div> : <button type="button" className="del" onClick={() => setAsk(h.id)}>Удалить</button>)}</li>)}</ul>
        {roster.length < MAXH ? <button type="button" className="newhero" onClick={() => { set({ saved: null }); setName(''); setStep(0); sfx('door') }}>+ Новый герой</button> : <p className="hint">Мест для героев: {MAXH}. Чтобы создать нового, удалите кого-то из списка.</p>}</section>
      : <form id="hero-form" ref={form} className="pick create" onSubmit={e => { e.preventDefault(); step < last ? next() : begin() }}>
        {roster.length > 0 && <button type="button" className="toheroes" onClick={() => set({ saved: roster[0] })}>‹ К списку героев ({roster.length})</button>}
        <div className="seg steps">{STEPS.map((s, i) => <button type="button" key={s} aria-pressed={step === i} aria-label={`Шаг ${i + 1}: ${s}`} onClick={() => setStep(i)}>{s}</button>)}</div>
        {step === 0 && <>
        <label className="field" htmlFor="hero-name"><span>Имя героя</span><div className="namerow"><input id="hero-name" value={name} maxLength={16} autoComplete="off" placeholder="Как вас зовут" onChange={e => { setName(e.target.value); setErr('') }} /><button type="button" onClick={roll} aria-label="Случайный герой" title="Случайный герой"><Ico id="d20" size={30} /></button></div></label>
        {signed && !roster.length && !err && <p className="hello" role="status">Вы вошли в аккаунт. Впишите имя героя и нажмите «Начать».</p>}{err && <p className="err" role="alert">{err}</p>}
          <Sex look={look} on={g => setLook(l => swapSex(race, l, g))} />
          <fieldset><legend>Раса</legend><div className="races">{Object.entries(RACES).map(([k, r]) => <button type="button" key={k} aria-pressed={race === k} onClick={() => pickRace(k)}><Bust h={{ race: k, cls: HOME[k], eq: {}, look: defLook(k, look.g) }} size={64} /><span>{r.name}</span></button>)}</div><p className="hint">{RACES[race].text} <b>{TRAIT[race][0]}:</b> {TRAIT[race][1].toLowerCase()}.</p><p className="racelead">{STORY[race].lead} <button type="button" className="newslink" onClick={() => setStep(3)}>Вся история</button></p></fieldset>
          <fieldset><legend>Класс</legend><div className="classes">{Object.entries(CLASSES).map(([k, c]) => <button type="button" key={k} aria-pressed={cls === k} onClick={() => pickCls(k)}><Ico id={c.weapon} rar={2} size={36} /><span>{c.name}</span></button>)}</div><p className="hint">{C.text}</p></fieldset></>}
        {step === 1 && <Looks race={race} look={look} set={setLook} onTab={setBody} />}
        {step === 2 && <>
          <fieldset><legend>Оружие</legend><div className="arms">{arms.map(w => <button type="button" key={w} aria-pressed={weapon === w} onClick={() => { setWp(w); sfx('coin') }}><Ico id={w} rar={1} size={40} /><span>{weaponName(w)}</span></button>)}</div></fieldset>
          <fieldset><legend>Одежда</legend><div className="arms duds">{START[cls].map((w, i) => <button type="button" key={w[0]} aria-pressed={wear === w} onClick={() => { setWr(i); sfx('coin') }}><i><Ico id={w[0]} size={44} /><Ico id={w[1]} size={36} /></i><span>{weaponName(w[0])}</span></button>)}</div></fieldset>
          <fieldset><legend>Первый перк</legend><div className="perks">{perks.map(p => <button type="button" key={p.id} aria-pressed={pk.id === p.id} onClick={() => { setPerk(p.id); sfx('coin') }}><Ico id={p.ico} rar={2} size={36} /><span><b>{p.name}</b><small>{p.text}</small></span></button>)}</div><p className="hint">Ещё по одному перку дадут на 4-м и 8-м уровне.</p></fieldset>
          <fieldset><legend>Приёмы с начала игры</legend><p className="hint">Нажмите на приём, чтобы прочитать, как он работает.</p><div className="skl">{SKILLS[cls].filter(a => a.base && a.need !== '!bow').map(a => <Skill key={a.id} a={a} />)}</div></fieldset>
          <fieldset><legend>Откроются на звёздном небе</legend><div className="skl">{SKILLS[cls].filter(a => !a.base && !a.id.startsWith('m_')).map(a => <Skill key={a.id} a={a} />)}</div></fieldset>
          <ul className="abil">{Object.keys(STATS).map(k => <li key={k} className={k === C.main ? 'main' : ''}><span>{STATS[k]}</span><b>{h.st[k]}</b><i>{mod(h.st[k]) >= 0 ? '+' : ''}{mod(h.st[k])}</i></li>)}</ul>
          <p className="hint">Здоровье {d.hp}, мана {d.mp}, броня {d.ac}, попадание +{d.hit}</p></>}
        {step === 3 && <>
          <article className="tale-race"><h3>{STORY[race].title}</h3><p className="lead">{STORY[race].lead}</p>{STORY[race].text.map(t => <p key={t}>{t}</p>)}<p className="said">{STORY[race].said}.</p></article>
          <fieldset><legend>Кто вы</legend><div className="perks origins">{ORIGINS[race].map(o => <button type="button" key={o.id} aria-pressed={origin.id === o.id} onClick={() => { setOrg(o.id); sfx('coin') }}><span><b>{o.name}</b><small>{o.text}</small><small className="gift">В дорогу: {giftText(o.gift)}</small></span></button>)}</div></fieldset></>}
      </form>}
    <footer className={'go' + (saved ? '' : ' wiz')}><div className="main">{!saved && step > 0 && <button type="button" className="prev" onClick={() => setStep(step - 1)}>‹ Назад</button>}{saved || step === last ? <button type="button" className="cta" onClick={begin}>{saved ? 'Играть' : 'Начать игру'}</button> : <><button type="button" className="cta" onClick={next}>Дальше: {STEPS[step + 1].toLowerCase()}</button><button type="button" className="skip" onClick={begin}>Сразу в игру</button></>}</div>
      {(saved || step === 0) && <div className="ways">{signed ? <button type="button" onClick={() => cloud.signOut()}>Выйти из аккаунта</button> : <><button type="button" onClick={() => login('in')}>Войти по почте</button><button type="button" className="tg" onClick={() => login('tg')}>Войти через Telegram</button></>}</div>}
      {(saved || step === 0) && <p>{saveNote(mode)} <button type="button" className="newslink" onClick={() => set({ news: true })}>Что нового</button></p>}</footer>
    {auth && <Auth way={auth} onClose={() => setAuth(null)} />}
  </div>
}
