// Карточка приёма: коротко сразу, по нажатию подробно, что он делает и когда его применять
import React, { useState } from 'react'
import { explain } from '../game/skillbook.js'
import { Ico } from './bits.jsx'
import { sfx } from '../sfx.js'
export function About({ a }) { const e = explain(a); return <div className="about">{e.force && <p>{e.force}.</p>}{e.fx.map(t => <p key={t} className="fx">{t}.</p>)}<p className="dim">{e.aim}.</p><p className="tipw">{e.when}</p></div> }
export function Skill({ a }) {
  const [open, set] = useState(false)
  return <div className={'sk1' + (open ? ' open' : '')}><button type="button" aria-expanded={open} onClick={() => { set(!open); sfx('ui') }}><Ico id={a.ico} size={34} /><span><b>{a.name}</b><small>{a.note[0].toUpperCase() + a.note.slice(1)}</small><small className="cost">{explain(a).cost}</small></span><i aria-hidden="true">{open ? '−' : '+'}</i></button>{open && <About a={a} />}</div>
}
