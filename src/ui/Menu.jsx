// Меню игры: что нового, настройки, выход в главное меню (к выбору героя) и выход из аккаунта. Герой сохраняется сам.
import React, { useState, useEffect, useRef } from 'react'
import { set, use } from '../store.js'
import { cloud } from '../net/cloud.js'
import { Panel, Ico, Face } from './bits.jsx'
import { freshN } from './News.jsx'
import { logo } from './logo.js'
import { sfx } from '../sfx.js'

const close = () => set({ panel: null })
const Item = ({ ico, title, sub, onClick, cta, dot, danger }) => <button type="button" className={'mbtn' + (cta ? ' cta' : '') + (danger ? ' danger' : '')} onClick={onClick}>
  <span className="mico"><Ico id={ico} size={44} /></span><span className="mtxt"><b>{title}</b><small>{sub}</small></span>{dot > 0 && <i className="mnew">{dot}</i>}</button>
export function Menu({ h }) {
  const mode = use(s => s.cloud.mode), [ask, setAsk] = useState(false), n = freshN()
  if (phone()) return <PhoneMenu h={h} mode={mode} n={n} />
  return <Panel title="Меню" onClose={close} skin="gm">
    <div className="gm-head"><img className="px" src={logo()} alt="Valor's End" /><p>{h.name}, {h.lvl} уровень</p></div>
    <nav className="gm-list" aria-label="Меню игры">
      <Item cta ico="fire2" title="Продолжить" sub="Вернуться в игру" onClick={close} />
      <Item ico="scroll" title="Что нового" sub={n > 0 ? `Новых обновлений: ${n}` : 'Все обновления со снимками'} dot={n} onClick={() => { sfx('page'); set({ panel: null, news: true }) }} />
      <Item ico="book" title="Путь героя" sub="Сколько побед, золота, находок и историй за всё время" onClick={() => { sfx('page'); set({ panel: { id: 'journal', tab: 'life' } }) }} />
      <Item ico="gear" title="Настройки" sub="Звук, графика, аккаунт и Telegram" onClick={() => set({ panel: { id: 'hero' } })} />
      <Item ico="door" title="Главное меню" sub="Игра сохранится. Сменить героя или создать нового" onClick={() => { sfx('door'); cloud.leave() }} />
    </nav>
    {mode === 'supabase' && <div className="gm-foot">{ask ? <><span>Выйти из аккаунта?</span><button type="button" className="danger" onClick={() => cloud.signOut()}>Выйти</button><button type="button" onClick={() => setAsk(false)}>Остаться</button></> : <button type="button" className="gm-out" onClick={() => setAsk(true)}><Ico id="key" size={22} />Выйти из аккаунта</button>}</div>}
  </Panel>
}

// телефон: лист снизу под большой палец. Шапка с героем, одна большая кнопка и четыре плитки. Смахните вниз — закроется.
const phone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 640px), (pointer: coarse) and (max-height: 560px)').matches
function PhoneMenu({ h, mode, n }) {
  const [ask, setAsk] = useState(false), [dy, setDy] = useState(0), [out, setOut] = useState(false), y0 = useRef(null), sheet = useRef(null)
  const shut = () => { setOut(true); setTimeout(close, 180) }, go = f => () => { sfx('page'); f() }
  useEffect(() => { sheet.current?.querySelector('.pm-go')?.focus(); const k = e => e.key === 'Escape' && shut(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const down = e => { y0.current = e.touches[0].clientY }, move = e => { if (y0.current != null) setDy(Math.max(0, e.touches[0].clientY - y0.current)) }, up = () => { if (dy > 90) shut(); else setDy(0); y0.current = null }
  const Tile = ({ ico, t, on, dot, danger }) => <button type="button" className={'pm-tile' + (danger ? ' danger' : '')} onClick={on}><Ico id={ico} size={36} /><span>{t}</span>{dot > 0 && <i className="mnew">{dot}</i>}</button>
  return <div className={'pm-wrap' + (out ? ' out' : '')} onClick={e => e.target === e.currentTarget && shut()}>
    <div ref={sheet} className="pm-sheet" role="dialog" aria-modal="true" aria-label="Меню" style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : null} onTouchStart={down} onTouchMove={move} onTouchEnd={up}>
      <i className="pm-grab" aria-hidden="true" />
      <div className="pm-head"><Face race={h.race} look={h.look} size={44} /><div><b>{h.name}</b><small>{h.lvl} уровень</small></div><button type="button" className="pm-x" aria-label="Закрыть" onClick={shut}>×</button></div>
      <button type="button" className="cta pm-go" onClick={shut}><Ico id="fire2" size={28} />Продолжить</button>
      <div className="pm-grid">
        <Tile ico="scroll" t="Что нового" dot={n} on={go(() => set({ panel: null, news: true }))} />
        <Tile ico="book" t="Путь героя" on={go(() => set({ panel: { id: 'journal', tab: 'life' } }))} />
        <Tile ico="gear" t="Настройки" on={() => set({ panel: { id: 'hero' } })} />
        <Tile ico="door" t="Сменить героя" on={() => { sfx('door'); cloud.leave() }} />
      </div>
      {mode === 'supabase' && (ask ? <div className="pm-ask"><span>Выйти из аккаунта?</span><button type="button" className="danger" onClick={() => cloud.signOut()}>Выйти</button><button type="button" onClick={() => setAsk(false)}>Нет</button></div>
        : <button type="button" className="pm-out" onClick={() => setAsk(true)}>Выйти из аккаунта</button>)}
      <small className="pm-save">Игра сохраняется сама</small>
    </div></div>
}
