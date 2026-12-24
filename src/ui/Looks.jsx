import React, { useEffect, useRef, useState } from 'react'
import * as L from '../game/looks.js'
import { snap } from '../game/engine.js'
import { sfx } from '../sfx.js'
// Настройка внешности: одна и та же в начале игры и в окне героя. Варианты показаны картинками вашего же героя
const Dots = ({ label, list, v, on, none, idx }) => { const l = idx || list.map((_, i) => i), k = none ? 1 : 0; return <div className="lk"><span>{label}</span><div className="dots" role="group" aria-label={label}>{none && <button type="button" className="none" style={{ '--c': '#1a1420' }} aria-pressed={v === 0} aria-label={label + ': нет'} onClick={() => on(0)}>✕</button>}{l.map(i => <button type="button" key={i} style={{ '--c': list[i] }} aria-pressed={v === i + k} aria-label={`${label} ${i + 1}`} onClick={() => on(i + k)} />)}</div></div> }
// картинка появляется, когда плитка доехала до экрана
function Shot({ race, look, tight }) {
  const r = useRef(), [src, setSrc] = useState(null), key = JSON.stringify(look)
  useEffect(() => { let live = 1; const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); snap(race, look, tight).then(u => live && setSrc(u)) } }, { rootMargin: '80px' }); o.observe(r.current); return () => { live = 0; o.disconnect() } }, [race, key, tight])
  return <span className="shot" ref={r}>{src && <img className="px" alt="" src={src} width={64} height={64} />}</span>
}
const Tiles = ({ label, names, ids, v, on, race, look, k, tight, extra }) => {
  const l = ids || names.map((_, i) => i), box = useRef()
  useEffect(() => { const b = box.current, e = b?.querySelector('[aria-pressed=true]'); if (e) b.scrollLeft = Math.max(0, e.offsetLeft - b.clientWidth / 2 + e.offsetWidth / 2) }, [])
  return <div className="tl"><h4>{label}<small>{names[v]}</small></h4><div className="tiles" ref={box} role="group" aria-label={label}>{l.map(i => <button type="button" key={i} aria-pressed={v === i} aria-label={`${label}: ${names[i]}`} onClick={() => on(i)}><Shot race={race} look={{ ...look, [k]: i, ...(i && extra) }} tight={tight} /><span>{names[i]}</span></button>)}</div></div>
}
const Pick = ({ label, list, v, on }) => <div className="lk"><span>{label}</span><div className="chips" role="group" aria-label={label}>{list.map((n, i) => <button type="button" key={n} aria-pressed={v === i} onClick={() => on(i)}>{n}</button>)}</div></div>
export const Sex = ({ look, on }) => <div className="seg sexes">{['Мужчина', 'Девушка'].map((n, g) => <button type="button" key={g} aria-pressed={look.g === g} onClick={() => { if (look.g !== g) on(g); sfx('coin') }}>{n}</button>)}</div>
// сменить пол, но оставить цвета и отметины
export const swapSex = (race, look, g) => { const o = L.modernLook(look) || {}, d = L.defLook(race, g); return { ...o, g, hs: d.hs, cl: d.cl, bd: d.bd, ...(!g && { mp: 0, lc: 0 }) } }
const TABS = ['Волосы', 'Лицо', 'Отметины', 'Тело', 'Одежда']
export default function Looks({ race, look: raw, set, onTab }) {
  const look = L.modernLook(raw) || raw, [tab, setTab] = useState(0), on = k => v => { set({ ...look, [k]: v }); sfx('coin') }, v = k => look[k] | 0, T = { race, look }, g = look.g ? 1 : 0, elf = race === 'elf', H = L.HAIRS[g]
  useEffect(() => onTab?.(tab > 2), [tab])
  // в плитках бороды и отметин волосы короткие: не закрывают то, что выбираешь
  const base = { ...look, ac: 0, ep: 0 }
  return <div className="looks">
    <div className="seg ltabs">{TABS.map((n, i) => <button type="button" key={n} aria-pressed={tab === i} onClick={() => { setTab(i); sfx('ui') }}>{n}</button>)}</div>
    {tab === 0 && <>
      <Tiles {...T} label="Причёска" names={L.STYLES.map(s => s[1])} ids={H.includes(v('hs')) ? H : [v('hs'), ...H]} k="hs" v={v('hs')} on={on('hs')} />
      <Dots label="Цвет волос" list={L.HAIR} v={v('hc')} on={on('hc')} /><Dots label="Пряди" list={L.HAIR} v={v('hh')} on={on('hh')} none />
      <Tiles {...T} label="Борода" names={L.BEARD} k="bd" v={v('bd')} on={on('bd')} /></>}
    {tab === 1 && <>
      <Tiles {...T} look={base} tight label="Глаза" names={L.EYESHAPE} k="es" v={v('es')} on={on('es')} />
      <Dots label="Цвет глаз" list={L.EYES} v={v('ey')} on={on('ey')} /><Dots label="Левый глаз" list={L.EYES} v={v('e2')} on={on('e2')} none />
      <Tiles {...T} look={base} tight label="Брови" names={L.BROW} k="br" v={v('br')} on={on('br')} /><Tiles {...T} look={base} tight label="Нос" names={L.NOSE} k="no" v={v('no')} on={on('no')} /><Tiles {...T} look={base} tight label="Рот" names={L.MOUTH} k="mo" v={v('mo')} on={on('mo')} />
      <Dots label="Губы" list={L.LIPS} v={v('lc')} on={on('lc')} none /><Tiles {...T} look={base} tight label="Овал лица" names={L.FACE} k="fs" v={v('fs')} on={on('fs')} />
      {elf && <Tiles {...T} label="Уши" names={L.EARS} k="er" v={v('er')} on={on('er')} />}</>}
    {tab === 2 && <><p className="hint">Можно сочетать сколько угодно.</p>
      <Tiles {...T} look={base} tight label="Шрамы" names={L.SCAR} k="sc" v={v('sc')} on={on('sc')} />{v('sc') > 0 && <Pick label="Сторона" list={['Справа', 'Слева']} v={v('sx')} on={on('sx')} />}
      <Tiles {...T} look={base} tight label="Рисунок" names={L.PAINTS} k="tt" v={v('tt')} on={on('tt')} />{v('tt') > 0 && <Dots label="Цвет рисунка" list={L.PAINT} v={v('pc')} on={on('pc')} />}
      <Tiles {...T} look={base} tight label="Веснушки" names={L.FRECK} k="fr" v={v('fr')} on={on('fr')} /><Tiles {...T} look={base} tight label="Румянец" names={L.BLUSH} k="bl" v={v('bl')} on={on('bl')} /><Tiles {...T} look={base} tight label="Родинки" names={L.MOLE} k="ml" v={v('ml')} on={on('ml')} />
      <Tiles {...T} look={base} tight label="Макияж" names={L.MAKEUP} k="mp" v={v('mp')} on={on('mp')} />{v('mp') > 0 && v('mp') < 4 && <Dots label="Цвет теней" list={L.PAINT} v={v('mc')} on={on('mc')} />}
      <Pick label="Повязка на глаз" list={L.PATCH} v={v('ep')} on={on('ep')} /></>}
    {tab === 3 && <>
      {L.skinSets(race).map(([n, idx]) => <Dots key={n} label={n === 'Кожа' ? n : `${n} кожа`} list={L.SKIN[race]} idx={idx} v={v('sk')} on={on('sk')} />)}
      <Pick label="Рост" list={L.HEIGHT} v={v('ht')} on={on('ht')} /><Pick label="Телосложение" list={L.BUILD} v={v('bu')} on={on('bu')} /></>}
    {tab === 4 && <>
      <Pick label="Одежда" list={L.WEAR} v={v('cl')} on={on('cl')} /><Dots label="Цвет одежды" list={L.CLOTH} v={v('cc')} on={on('cc')} /><Dots label="Отделка" list={L.CLOTH} v={v('tc')} on={on('tc')} none />
      <Tiles {...T} label="Украшение" names={L.ACC} k="ac" v={v('ac')} on={on('ac')} /></>}
    <div className="row lkend"><button type="button" onClick={() => { set(L.randLook(race, g)); sfx('dice') }}>Случайно</button><button type="button" onClick={() => { set(L.defLook(race, g)); sfx('coin') }}>Сбросить</button></div>
  </div>
}
