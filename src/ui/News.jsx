// «Что нового»: сверху самое свежее с большим снимком, ниже карточки по темам. Записи в src/news.json, снимки в public/news
import React, { useEffect, useRef, useState } from 'react'
import { set, use } from '../store.js'
import { Ico, Panel } from './bits.jsx'
import NEWS from '../news.json'
export const KINDS = { world: ['Земли и море', 'boot'], town: ['Город', 'pack'], fight: ['Бой и вещи', 'sword'], hero: ['Герой и игра', 'sky'] }
const KEY = 've_news', seen = () => { try { return localStorage.getItem(KEY) } catch { return null } }, mark = () => { try { localStorage.setItem(KEY, NEWS[0].t) } catch { } }
// что игрок ещё не видел: всё, что выше последней прочитанной записи; кто здесь впервые, тому новым ничего не помечаем
export const freshN = () => { const t = seen(); if (!t) return 0; const i = NEWS.findIndex(e => e.t === t); return i < 0 ? 1 : i }
function Pic({ e, big }) {
  const [bad, setBad] = useState(false), ico = (KINDS[e.k] || KINDS.hero)[1]
  return <span className="npic">{e.p && !bad ? <img src={`./news/${e.p}.jpg`} alt="" width={800} height={450} loading={big ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} /> : <Ico id={ico} size={big ? 84 : 56} />}</span>
}
const More = ({ e }) => <>{e.s && <p>{e.s}</p>}{e.i.length > 0 && <ul>{e.i.map((x, i) => <li key={i}>{x}</li>)}</ul>}</>
function Card({ e, fresh, open, onOpen }) {
  const r = useRef(); useEffect(() => { if (open) r.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [open])
  return <article ref={r} className={'ncard' + (open ? ' open' : '')}><button type="button" aria-expanded={open} onClick={onOpen}><Pic e={e} />{fresh && <em>новое</em>}<b>{e.t}</b></button>{open && <div className="nmore"><More e={e} /></div>}</article>
}
const Cover = ({ e, tag }) => <article className="ncover"><Pic e={e} big /><h3><em>{tag}</em>{e.t}</h3><div className="nmore"><More e={e} /></div></article>
export default function News() {
  const n = use(s => s.news), [open, setOpen] = useState(null), [fresh, setFresh] = useState(0)
  useEffect(() => { if (n === true) { setFresh(freshN()); setOpen(null); mark() } }, [n]); if (!n) return null
  const close = () => set({ news: null }), one = Array.isArray(n) ? n[0] : null, rest = NEWS.slice(1)
  return <Panel title="Что нового" onClose={close} skin="news">
    {one ? <Cover e={one} tag="Вышло обновление" /> : <><Cover e={NEWS[0]} tag="Самое свежее" />
      {Object.entries(KINDS).map(([k, [name, ico]]) => { const l = rest.filter(e => (KINDS[e.k] ? e.k : 'hero') === k); return l.length > 0 && <section key={k}><h4><Ico id={ico} size={26} />{name}</h4><div className="ngrid">{l.map(e => <Card key={e.t} e={e} fresh={NEWS.indexOf(e) < fresh} open={open === e.t} onOpen={() => setOpen(open === e.t ? null : e.t)} />)}</div></section> })}</>}
    <div className="news-end">{one && <button type="button" onClick={() => set({ news: true })}>Все обновления</button>}<button type="button" className="cta" onClick={close}>Закрыть</button></div>
  </Panel>
}
