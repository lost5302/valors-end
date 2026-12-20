import React from 'react'
import { HAIR, EYES, CLOTH, SKIN, STYLES, WEAR, BEARD, MARK, defLook, randLook } from '../game/looks.js'
import { sfx } from '../sfx.js'
// Настройка внешности: одна и та же в начале игры и в окне героя
const Dots = ({ label, list, v, on }) => <div className="lk"><span>{label}</span><div className="dots" role="group" aria-label={label}>{list.map((c, i) => <button type="button" key={c} style={{ '--c': c }} aria-pressed={v === i} aria-label={`${label} ${i + 1}`} onClick={() => on(i)} />)}</div></div>
const Turn = ({ label, list, v, on }) => <div className="lk"><span>{label}</span><div className="turn" role="group" aria-label={label}><button type="button" aria-label={label + ': назад'} onClick={() => on((v + list.length - 1) % list.length)}>‹</button><b aria-live="polite">{list[v]}</b><button type="button" aria-label={label + ': дальше'} onClick={() => on((v + 1) % list.length)}>›</button></div></div>
export const Sex = ({ look, on }) => <div className="seg">{['Мужчина', 'Девушка'].map((n, g) => <button type="button" key={g} aria-pressed={look.g === g} onClick={() => { on(g); sfx('coin') }}>{n}</button>)}</div>
export default function Looks({ race, look, set }) {
  const on = k => v => { set({ ...look, [k]: v }); sfx('coin') }
  return <div className="looks">
    <Turn label="Причёска" list={STYLES.map(s => s[1])} v={look.hs} on={on('hs')} />
    <Dots label="Цвет волос" list={HAIR} v={look.hc} on={on('hc')} />
    <Dots label="Глаза" list={EYES} v={look.ey} on={on('ey')} />
    <Dots label="Кожа" list={SKIN[race]} v={look.sk} on={on('sk')} />
    <Turn label="Одежда" list={WEAR} v={look.cl} on={on('cl')} />
    <Dots label="Цвет одежды" list={CLOTH} v={look.cc} on={on('cc')} />
    {(!look.g || race === 'dwarf') && <Turn label="Борода" list={BEARD} v={look.bd} on={on('bd')} />}
    <Turn label="Лицо" list={MARK} v={look.mk} on={on('mk')} />
    <div className="row"><button type="button" onClick={() => { set({ ...randLook(race), g: look.g, ...(look.g && { bd: 0 }) }); sfx('dice') }}>Случайно</button><button type="button" onClick={() => { set(defLook(race, look.g)); sfx('coin') }}>Сбросить</button></div>
  </div>
}
