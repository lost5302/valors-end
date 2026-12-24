// Тонкая шкала поверх мини-игры в мире (game/acts.js). Всё главное — в самой сцене.
import React, { useEffect, useRef, useState } from 'react'
import { use } from '../store.js'
import * as ACT from '../game/acts.js'

const Stars = ({ n }) => <div className="act-stars">{[0, 1, 2].map(i => <i key={i} className={i < n ? 'on' : ''} style={{ animationDelay: i * .18 + 's' }}>★</i>)}</div>
export function Act() {
  const a = use(q => q.act), last = useRef(null)
  // карточка «Как играть»: показываем в начале каждой игры, закрывается касанием или сама через 5 секунд
  const [how, setHow] = useState(null), howR = useRef(null); howR.current = how
  useEffect(() => { if (!a?.how || a.fin) return; if (how?.kind === a.kind && how.id === a.id0) return; const o = { kind: a.kind, id0: a.id0, open: 1 }; setHow(o); const t = setTimeout(() => setHow(h => h === o ? { ...o, open: 0 } : h), 5000); return () => clearTimeout(t) }, [a?.kind, !!a?.how])
  useEffect(() => { if (!a) setHow(null) }, [!!a])
  const shut = () => { if (howR.current?.open) { setHow({ ...howR.current, open: 0 }); return true } return false }
  useEffect(() => { document.body.classList.toggle('acting', !!a); if (!a) return; const d = e => { if (e.repeat) return; if (e.code !== 'Escape' && shut()) return; if (['Space', 'Enter', 'KeyW', 'ArrowUp'].includes(e.code)) { e.preventDefault(); ACT.input(true) } if (e.code === 'Escape') ACT.quit(); side(e.code, 1) }, u = e => { if (['Space', 'Enter', 'KeyW', 'ArrowUp'].includes(e.code)) ACT.input(false); side(e.code, 0) }, K = [0, 0], side = (c, v) => { const i = ['KeyA', 'ArrowLeft'].includes(c) ? 0 : ['KeyD', 'ArrowRight'].includes(c) ? 1 : -1; if (i < 0) return; K[i] = v; ACT.axis(K[1] - K[0]) }; addEventListener('keydown', d); addEventListener('keyup', u); return () => { removeEventListener('keydown', d); removeEventListener('keyup', u); ACT.input(false) } }, [!!a])
  if (!a) return null
  const press = e => { e.preventDefault(); ACT.input(true) }, rel = e => { e.preventDefault(); ACT.input(false) }
  const slide = a.strip || a.aim, move = e => { if (!slide || last.current == null) return; const x = e.clientX, w = e.currentTarget.clientWidth; ACT.stroke((x - last.current) / w * 1.6); last.current = x }
  return <div className={'act act-' + a.kind + (a.fin ? ' fin' : '') + (a.warn ? ' warn' : '')}
    onPointerDown={e => { if (e.target.closest('.act-x,.act-alt')) return; if (shut()) { e.preventDefault(); return } if (a.aim && e.target.closest('.act-btn')) return press(e); if (slide) { last.current = e.clientX; return } press(e) }} onPointerUp={e => { last.current = null; if (!a.strip) rel(e) }} onPointerCancel={() => { last.current = null; ACT.input(false) }} onPointerMove={move}>
    <div className="act-top"><b>{a.title}</b>{!a.fin && <small>{a.hint}</small>}{!a.fin && <button className="act-x" onClick={() => ACT.quit()}>Уйти</button>}</div>
    {a.fin ? <Stars n={a.stars || 0} /> : null}
    {how?.open && a.how && !a.fin ? <div className="act-how"><b>Как играть</b>{a.how.map((t, i) => <p key={i}><i>{i + 1}</i>{t}</p>)}<small>Коснитесь, чтобы начать</small></div> : null}
    <div className="act-bot">
      {a.meter && <div className="act-meter"><span className="az" style={{ left: (a.meter.c - a.meter.w / 2) * 100 + '%', width: a.meter.w * 100 + '%' }} /><span className="core" style={{ left: (a.meter.c - a.meter.w * .15) * 100 + '%', width: a.meter.w * 30 + '%' }} /><i style={{ left: a.meter.x * 100 + '%' }} /></div>}
      {a.dots && <div className="act-dots">{Array.from({ length: a.n }, (_, i) => <i key={i} className={['miss', 'ok', 'perfect'][a.dots[i]] || ''} />)}</div>}
      {a.tube && <div className="act-tube"><span className="az" style={{ left: (a.tube.z - (a.kind === 'charm' ? .17 : .14)) * 100 + '%', width: (a.kind === 'charm' ? 34 : 28) + '%' }} /><i style={{ left: a.tube.y * 100 + '%', background: a.tube.col[1] }} /><em style={{ width: a.tube.p * 100 + '%' }} /></div>}
      {a.crust != null && !a.fin && <div className="act-crust"><span className="gold" /><i style={{ left: a.crust * 100 + '%' }} /></div>}
      {a.loaves && <div className="act-dots">{[0, 1, 2].map(i => <i key={i} className={{ g: 'perfect', r: 'ok', b: 'miss' }[a.loaves[i]] || ''} />)}</div>}
      {a.score != null && <div className="act-score"><b>{a.score}</b><small>очков{a.n != null && !a.fin ? ` · ${Math.min(a.of || 3, a.n + 1)} из ${a.of || 3}` : ''}</small></div>}
      {a.power != null && <div className="act-crust power"><i style={{ left: a.power * 100 + '%' }} /></div>}
      {a.purr != null && !a.fin && <div className="act-tube purr"><em style={{ width: a.purr * 100 + '%' }} /></div>}
      {a.picks && <div className="act-picks" aria-label={`Отмычек: ${a.picks.filter(Boolean).length}`}>{a.picks.map((v, i) => <i key={i} className={v ? '' : 'gone'} />)}</div>}
      {a.strip && !a.fin && <div className="act-strip">← гладить по шерсти →</div>}
      {a.btn && !a.fin && <div className={'act-btn' + (a.hold ? ' hold' : '')}>{a.btn}<small>{a.hold ? 'зажмите · пробел' : 'касание · пробел'}</small></div>}
      {a.altText && <button type="button" className="act-alt" onClick={() => ACT.alt()}>{a.altText}<small>бросок кубика</small></button>}
    </div>
  </div>
}
