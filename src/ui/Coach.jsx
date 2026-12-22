// Подсказки обучения: кто говорит, что делать, «Дальше» и «Пропустить обучение»
import { use } from '../store.js'
import { Face } from './bits.jsx'
import * as IN from '../game/intro.js'
import { STANDING } from '../game/talk.js'
const look = id => STANDING.find(p => p.id === id)
export default function Coach() {
  const c = use(s => s.coach), cine = use(s => s.cine), battle = use(s => s.battle), roll = use(s => s.roll), h = use(s => s.hero)
  if (!c || cine) return null
  const p = c.face === 'hero' ? h && { race: h.race, look: h.look } : look(c.face)
  return <aside className={'coach' + (battle ? ' inbattle' : '') + (roll ? ' rolling' : '')} role="status" aria-live="polite">
    {p && <Face race={p.race} look={p.look} size={56} />}
    <div><b>{c.who}</b><p>{c.text}</p>
      <div className="crow">{c.next ? <button className="cta" onClick={IN.next}>{c.end ? 'В путь' : 'Дальше'}</button> : battle ? null : <button onClick={IN.next}>Понятно</button>}<button className="cskip" onClick={IN.skip}>Пропустить обучение</button></div></div>
  </aside>
}
