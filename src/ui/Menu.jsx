// Меню игры: что нового, настройки, выход в главное меню (к выбору героя) и выход из аккаунта. Герой сохраняется сам.
import React, { useState } from 'react'
import { set, use } from '../store.js'
import { cloud } from '../net/cloud.js'
import { Panel, Ico } from './bits.jsx'
import { freshN } from './News.jsx'
import { logo } from './logo.js'
import { sfx } from '../sfx.js'

const close = () => set({ panel: null })
const Item = ({ ico, title, sub, onClick, cta, dot, danger }) => <button type="button" className={'mbtn' + (cta ? ' cta' : '') + (danger ? ' danger' : '')} onClick={onClick}>
  <span className="mico"><Ico id={ico} size={44} /></span><span className="mtxt"><b>{title}</b><small>{sub}</small></span>{dot > 0 && <i className="mnew">{dot}</i>}</button>
export function Menu({ h }) {
  const mode = use(s => s.cloud.mode), [ask, setAsk] = useState(false), n = freshN()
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
