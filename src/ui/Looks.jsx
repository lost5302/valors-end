import React, { useState } from 'react'
import { HAIR, EYES, CLOTH, SKIN, STYLES, WEAR, BEARD, MARK, EYESHAPE, BROW, NOSE, MOUTH, ACC, HEIGHT, BUILD, defLook, randLook } from '../game/looks.js'
import { sfx } from '../sfx.js'
// Настройка внешности: одна и та же в начале игры и в окне героя. Четыре вкладки, как в редакторе персонажа
const Dots = ({ label, list, v, on, none }) => <div className="lk"><span>{label}</span><div className="dots" role="group" aria-label={label}>{none && <button type="button" className="none" style={{ "--c": "#1a1420" }} aria-pressed={v === 0} aria-label={label + ': нет'} onClick={() => on(0)}>✕</button>}{list.map((c, i) => <button type="button" key={c + i} style={{ '--c': c }} aria-pressed={v === i + (none ? 1 : 0)} aria-label={`${label} ${i + 1}`} onClick={() => on(i + (none ? 1 : 0))} />)}</div></div>
const Turn = ({ label, list, v, on }) => <div className="lk"><span>{label}</span><div className="turn" role="group" aria-label={label}><button type="button" aria-label={label + ': назад'} onClick={() => on((v + list.length - 1) % list.length)}>‹</button><b aria-live="polite">{list[v]}<small>{v + 1} из {list.length}</small></b><button type="button" aria-label={label + ': дальше'} onClick={() => on((v + 1) % list.length)}>›</button></div></div>
export const Sex = ({ look, on }) => <div className="seg">{['Мужчина', 'Девушка'].map((n, g) => <button type="button" key={g} aria-pressed={look.g === g} onClick={() => { on(g); sfx('coin') }}>{n}</button>)}</div>
const TABS = ['Волосы', 'Лицо', 'Тело', 'Одежда']
export default function Looks({ race, look, set }) {
  const [tab, setTab] = useState(0), on = k => v => { set({ ...look, [k]: v }); sfx('coin') }, v = k => look[k] | 0
  return <div className="looks">
    <div className="seg ltabs">{TABS.map((n, i) => <button type="button" key={n} aria-pressed={tab === i} onClick={() => setTab(i)}>{n}</button>)}</div>
    {tab === 0 && <>
      <Turn label="Причёска" list={STYLES.map(s => s[1])} v={v('hs')} on={on('hs')} />
      <Dots label="Цвет волос" list={HAIR} v={v('hc')} on={on('hc')} />
      <Dots label="Пряди" list={HAIR} v={v('hh')} on={on('hh')} none />
      {(!look.g || race === 'dwarf') && <Turn label="Борода" list={BEARD} v={v('bd')} on={on('bd')} />}</>}
    {tab === 1 && <>
      <Turn label="Глаза" list={EYESHAPE} v={v('es')} on={on('es')} />
      <Dots label="Цвет глаз" list={EYES} v={v('ey')} on={on('ey')} />
      <Turn label="Брови" list={BROW} v={v('br')} on={on('br')} />
      <Turn label="Нос" list={NOSE} v={v('no')} on={on('no')} />
      <Turn label="Рот" list={MOUTH} v={v('mo')} on={on('mo')} />
      <Turn label="Отметины" list={MARK} v={v('mk')} on={on('mk')} /></>}
    {tab === 2 && <>
      <Dots label="Кожа" list={SKIN[race]} v={v('sk')} on={on('sk')} />
      <Turn label="Рост" list={HEIGHT} v={v('ht')} on={on('ht')} />
      <Turn label="Телосложение" list={BUILD} v={v('bu')} on={on('bu')} /></>}
    {tab === 3 && <>
      <Turn label="Одежда" list={WEAR} v={v('cl')} on={on('cl')} />
      <Dots label="Цвет одежды" list={CLOTH} v={v('cc')} on={on('cc')} />
      <Dots label="Отделка" list={CLOTH} v={v('tc')} on={on('tc')} none />
      <Turn label="Украшение" list={ACC} v={v('ac')} on={on('ac')} /></>}
    <div className="row"><button type="button" onClick={() => { set({ ...randLook(race), g: look.g, ...(look.g && { bd: 0 }) }); sfx('dice') }}>Случайно</button><button type="button" onClick={() => { set(defLook(race, look.g)); sfx('coin') }}>Сбросить</button></div>
  </div>
}
