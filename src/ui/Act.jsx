// Тонкая шкала поверх мини-игры в мире (game/acts.js). Всё главное — в самой сцене.
import React, { useEffect, useRef } from 'react'
import { use } from '../store.js'
import * as ACT from '../game/acts.js'

const Stars = ({ n }) => <div className="act-stars">{[0, 1, 2].map(i => <i key={i} className={i < n ? 'on' : ''} style={{ animationDelay: i * .18 + 's' }}>★</i>)}</div>
export function Act() {
  const a = use(q => q.act), last = useRef(null)
  useEffect(() => { document.body.classList.toggle('acting', !!a); if (!a) return; const d = e => { if (e.repeat) return; if (['Space', 'Enter', 'KeyW', 'ArrowUp'].includes(e.code)) { e.preventDefault(); ACT.input(true) } if (e.code === 'Escape') ACT.quit() }, u = e => { if (['Space', 'Enter', 'KeyW', 'ArrowUp'].includes(e.code)) ACT.input(false) }; addEventListener('keydown', d); addEventListener('keyup', u); return () => { removeEventListener('keydown', d); removeEventListener('keyup', u); ACT.input(false) } }, [!!a])
  if (!a) return null
  const press = e => { e.preventDefault(); ACT.input(true) }, rel = e => { e.preventDefault(); ACT.input(false) }
  const move = e => { if (!a.strip) return; const x = e.clientX, w = e.currentTarget.clientWidth; if (last.current != null) ACT.stroke((x - last.current) / w * 1.6); last.current = x }
  return <div className={'act act-' + a.kind + (a.fin ? ' fin' : '') + (a.warn ? ' warn' : '')}
    onPointerDown={e => { if (e.target.closest('.act-x')) return; if (a.strip) { last.current = e.clientX; return } press(e) }} onPointerUp={e => { last.current = null; if (!a.strip) rel(e) }} onPointerCancel={() => { last.current = null; ACT.input(false) }} onPointerMove={move}>
    <div className="act-top"><b>{a.title}</b>{!a.fin && <small>{a.hint}</small>}{!a.fin && <button className="act-x" onClick={() => ACT.quit()}>Уйти</button>}</div>
    {a.fin ? <Stars n={a.stars || 0} /> : null}
    <div className="act-bot">
      {a.meter && <div className="act-meter"><span className="az" style={{ left: (a.meter.c - a.meter.w / 2) * 100 + '%', width: a.meter.w * 100 + '%' }} /><span className="core" style={{ left: (a.meter.c - a.meter.w * .15) * 100 + '%', width: a.meter.w * 30 + '%' }} /><i style={{ left: a.meter.x * 100 + '%' }} /></div>}
      {a.dots && <div className="act-dots">{Array.from({ length: a.n }, (_, i) => <i key={i} className={['miss', 'ok', 'perfect'][a.dots[i]] || ''} />)}</div>}
      {a.tube && <div className="act-tube"><span className="az" style={{ left: (a.tube.z - .14) * 100 + '%' }} /><i style={{ left: a.tube.y * 100 + '%', background: a.tube.col[1] }} /><em style={{ width: a.tube.p * 100 + '%' }} /></div>}
      {a.crust != null && !a.fin && <div className="act-crust"><span className="gold" /><i style={{ left: a.crust * 100 + '%' }} /></div>}
      {a.loaves && <div className="act-dots">{[0, 1, 2].map(i => <i key={i} className={{ g: 'perfect', r: 'ok', b: 'miss' }[a.loaves[i]] || ''} />)}</div>}
      {a.score != null && <div className="act-score"><b>{a.score}</b><small>очков{a.n != null && !a.fin ? ` · бросок ${Math.min(3, a.n + 1)} из 3` : ''}</small></div>}
      {a.power != null && <div className="act-crust power"><i style={{ left: a.power * 100 + '%' }} /></div>}
      {a.purr != null && !a.fin && <div className="act-tube purr"><em style={{ width: a.purr * 100 + '%' }} /></div>}
      {a.strip && !a.fin && <div className="act-strip">← гладить по шерсти →</div>}
      {a.btn && !a.fin && <div className={'act-btn' + (a.hold ? ' hold' : '')}>{a.btn}<small>{a.hold ? 'зажмите · пробел' : 'касание · пробел'}</small></div>}
    </div>
  </div>
}
