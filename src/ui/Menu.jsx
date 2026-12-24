// Меню игры: что нового, настройки, выход в главное меню (к выбору героя) и выход из аккаунта. Герой сохраняется сам.
import React, { useState } from 'react'
import { set, use } from '../store.js'
import { cloud } from '../net/cloud.js'
import { Panel, Ico } from './bits.jsx'
import { freshN } from './News.jsx'
import { sfx } from '../sfx.js'

const close = () => set({ panel: null })
export function Menu() {
  const mode = use(s => s.cloud.mode), [ask, setAsk] = useState(false), n = freshN()
  return <Panel title="Меню" onClose={close}>
    <div className="gmenu">
      <button className="cta" onClick={close}><Ico id="boot" size={34} /><span><b>Продолжить</b><small>Вернуться в игру</small></span></button>
      <button onClick={() => { sfx('page'); set({ panel: null, news: true }) }}><Ico id="book" size={34} /><span><b>Что нового</b><small>Все обновления игры со снимками</small></span>{n > 0 && <i className="dot nova">{n}</i>}</button>
      <button onClick={() => set({ panel: { id: 'hero' } })}><Ico id="sky" size={34} /><span><b>Настройки</b><small>Звук, графика, аккаунт и Telegram — внизу окна героя</small></span></button>
      <button onClick={() => { sfx('door'); cloud.leave() }}><Ico id="pack" size={34} /><span><b>Выйти в главное меню</b><small>Игра сохранится. Там можно сменить героя или создать нового</small></span></button>
      {mode === 'supabase' && (ask ? <div className="row"><button className="danger" onClick={() => cloud.signOut()}>Да, выйти из аккаунта</button><button onClick={() => setAsk(false)}>Остаться</button></div> : <button onClick={() => setAsk(true)}><Ico id="hands" size={34} /><span><b>Выйти из аккаунта</b><small>Герой сначала сохранится на сервер</small></span></button>)}
    </div>
  </Panel>
}
