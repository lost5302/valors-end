// Иконки Летописи: закладки, печати подвигов, медальоны счёта. Рисуются вектором, чётко на любом экране.
import React from 'react'
const G = ({ id, a, b }) => <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
// рисунки внутри печатей, в квадрате 24×24
const GLYPH = {
  war: <g><path d="M5 19 L16 6 L18 4 L20 6 L18 8 L7 21Z" fill="#f4e6c8" /><path d="M19 19 L8 6 L6 4 L4 6 L6 8 L17 21Z" fill="#fff6dc" /><rect x="4" y="17" width="5" height="2" transform="rotate(-50 6.5 18)" fill="#5a3a20" /><rect x="15" y="17" width="5" height="2" transform="rotate(50 17.5 18)" fill="#5a3a20" /></g>,
  dice: <g><rect x="5" y="5" width="14" height="14" rx="3" fill="#fff6dc" /><circle cx="9" cy="9" r="1.6" fill="#5a2a20" /><circle cx="15" cy="15" r="1.6" fill="#5a2a20" /><circle cx="12" cy="12" r="1.6" fill="#5a2a20" /><circle cx="15" cy="9" r="1.6" fill="#5a2a20" /><circle cx="9" cy="15" r="1.6" fill="#5a2a20" /></g>,
  fish: <g><path d="M3 12 C7 6 14 6 18 12 C14 18 7 18 3 12Z" fill="#fff6dc" /><path d="M17 12 L22 7 L21 12 L22 17Z" fill="#f4e6c8" /><circle cx="7" cy="11" r="1.3" fill="#3a2a20" /><path d="M10 9 Q12 12 10 15" stroke="#c8a870" strokeWidth="1.2" fill="none" /></g>,
  loot: <g><rect x="4" y="10" width="16" height="10" rx="1.5" fill="#fff6dc" /><path d="M4 10 Q12 3 20 10Z" fill="#f4e6c8" /><rect x="10.5" y="11" width="3" height="4" rx="1" fill="#5a3a20" /><rect x="4" y="13" width="16" height="1.5" fill="#c8a870" /></g>,
  life: <g><path d="M12 20 C4 14 3 9 6.5 6.5 C9 4.7 11 6 12 8 C13 6 15 4.7 17.5 6.5 C21 9 20 14 12 20Z" fill="#fff6dc" /><path d="M12 9 L12 17" stroke="#c8a870" strokeWidth="1.2" /></g>,
  social: <g><circle cx="8.5" cy="8" r="3" fill="#fff6dc" /><circle cx="15.5" cy="8" r="3" fill="#f4e6c8" /><path d="M3 19 C3 13 14 13 14 19Z" fill="#fff6dc" /><path d="M10 19 C10 13 21 13 21 19Z" fill="#f4e6c8" /></g>,
  land: <g><path d="M3 12 L12 4 L21 12Z" fill="#f4e6c8" /><rect x="5.5" y="11" width="13" height="9" fill="#fff6dc" /><rect x="10.5" y="14" width="3" height="6" fill="#5a3a20" /><rect x="15" y="13" width="2.5" height="2.5" fill="#c8a870" /></g>,
  play: <g><circle cx="7" cy="15" r="4" fill="#fff6dc" /><circle cx="17" cy="15" r="4" fill="#f4e6c8" /><circle cx="12" cy="7" r="4" fill="#fff6dc" /><path d="M10 6 L14 8" stroke="#c8a870" strokeWidth="1.2" /></g>,
  star: <path d="M12 3 L14.6 9 L21 9.4 L16 13.6 L17.8 20 L12 16.4 L6.2 20 L8 13.6 L3 9.4 L9.4 9Z" fill="#fff6dc" />,
}
const TONE = { war: ['#c8463a', '#6a1a16'], dice: ['#c8963a', '#6a3a10'], fish: ['#3a8ac8', '#14365a'], loot: ['#c87a2a', '#5a2a10'], life: ['#5aa84a', '#1e4a1a'], social: ['#9a5ac8', '#3a1a5a'], land: ['#8a7a4a', '#3a3018'], play: ['#e05a9a', '#5a1a3a'], star: ['#c8a03a', '#5a4010'] }
// печать подвига: восковой круг с зубчатым краем; не взятая — серая, с кольцом прогресса
export function Seal({ g = 'star', ok, p = 0, size = 48 }) {
  const [a, b] = ok ? TONE[g] || TONE.star : ['#8a8278', '#4a443e'], id = 'sl' + g + (ok ? 1 : 0), R = 21, C = 2 * Math.PI * R
  return <svg className={'seal' + (ok ? ' ok' : '')} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true"><G id={id} a={a} b={b} />
    <path d={Array.from({ length: 16 }, (_, i) => { const t = i / 16 * Math.PI * 2, r = i % 2 ? 19.5 : 21.5; return (i ? 'L' : 'M') + (24 + Math.cos(t) * r).toFixed(1) + ' ' + (24 + Math.sin(t) * r).toFixed(1) }).join(' ') + 'Z'} fill={`url(#${id})`} stroke="#0004" />
    <circle cx="24" cy="24" r="15" fill="none" stroke="#fff4" strokeWidth="1.4" />
    {!ok && p > 0 && <circle cx="24" cy="24" r={R} fill="none" stroke="#e8c870" strokeWidth="3" strokeDasharray={`${C * p} ${C}`} transform="rotate(-90 24 24)" strokeLinecap="round" />}
    <g transform="translate(12 12)" opacity={ok ? 1 : .55}>{GLYPH[g] || GLYPH.star}</g>
    {ok && <path d="M14 13 Q24 6 34 13" stroke="#fff8" strokeWidth="2" fill="none" strokeLinecap="round" />}
  </svg>
}
// закладки
const TABI = {
  life: <><path d="M4 20 C6 14 9 16 11 11 C13 6 17 7 20 3" stroke="#7a4a24" strokeWidth="2.2" fill="none" strokeDasharray="3 2" /><circle cx="4" cy="20" r="2.2" fill="#5ab06a" stroke="#1e4a2a" /><path d="M18 2 L22 2 L22 6 L20 4.6 L18 6Z" fill="#c8463a" stroke="#5a1a10" /><path d="M20 3 L20 9" stroke="#3a2618" strokeWidth="1.4" /></>,
  ach: <><path d="M8 3 L16 3 L15 10 L9 10Z" fill="#c8463a" /><circle cx="12" cy="15" r="6" fill="#e8b84a" stroke="#7a5010" /><path d="M12 11.5 L13.2 14 L15.8 14.2 L13.8 15.8 L14.5 18.4 L12 17 L9.5 18.4 L10.2 15.8 L8.2 14.2 L10.8 14Z" fill="#fff4c8" /></>,
  fish: <><path d="M2 12 C6 5 14 5 18 12 C14 19 6 19 2 12Z" fill="#5ab0e8" stroke="#14365a" /><path d="M17 12 L23 6 L22 12 L23 18Z" fill="#3a8ac8" stroke="#14365a" /><circle cx="6.5" cy="10.5" r="1.4" fill="#14101a" /><path d="M5 14 Q10 16 15 13" stroke="#e8f8ff" strokeWidth="1.2" fill="none" /></>,
  beasts: <><path d="M5 11 C5 5 19 5 19 11 L19 15 L16 16 L16 20 L8 20 L8 16 L5 15Z" fill="#f0e8d8" stroke="#3a2a20" /><circle cx="9" cy="12" r="2.2" fill="#2a1a14" /><circle cx="15" cy="12" r="2.2" fill="#2a1a14" /><path d="M11 15 L12 13.5 L13 15Z" fill="#2a1a14" /><path d="M9.5 18 L9.5 20 M12 18 L12 20 M14.5 18 L14.5 20" stroke="#3a2a20" /></>,
  gear: <><path d="M16 3 L21 3 L21 8 L10 19 L5 14Z" fill="#d8e0ec" stroke="#3a4050" /><path d="M6 13 L11 18 L9 20 L4 15Z" fill="#c8963a" stroke="#5a3a10" /><path d="M3 19 L5 21" stroke="#5a3a10" strokeWidth="2.4" strokeLinecap="round" /><path d="M15 6 L18 6" stroke="#fff" strokeWidth="1" /></>,
  mats: <><path d="M12 3 L19 9 L12 21 L5 9Z" fill="#8ad0b8" stroke="#1e5a4a" /><path d="M5 9 L19 9 M12 3 L9 9 L12 21 L15 9Z" stroke="#1e5a4a" strokeWidth=".8" fill="none" /><path d="M10 5 L8 8" stroke="#fff" strokeWidth="1.2" /></>,
}
export const Chest = ({ size = 44, open }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="chw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c8823a" /><stop offset="1" stopColor="#6a3a18" /></linearGradient></defs>{open && <path d="M4 9 L12 2 L20 9" fill="#ffe08a" opacity=".6" />}<rect x="3" y="10" width="18" height="10" rx="1.5" fill="url(#chw)" stroke="#3a1a0a" /><path d={open ? 'M3 10 L5 5 L19 5 L21 10Z' : 'M3 10 Q12 3 21 10Z'} fill="#a8602a" stroke="#3a1a0a" /><rect x="3" y="12" width="18" height="1.6" fill="#e8b84a" /><rect x="10.5" y="11" width="3" height="4.5" rx="1" fill="#ffd04a" stroke="#6a4010" /><rect x="6" y="10" width="1.5" height="10" fill="#e8b84a" /><rect x="16.5" y="10" width="1.5" height="10" fill="#e8b84a" /></svg>
export const TabIcon = ({ id, size = 28 }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{TABI[id]}</svg>
// медальон счёта в шапке книги
const STATI = { world: <path d="M12 3 A9 9 0 1 0 12.01 3 M3 12 L21 12 M12 3 C7 8 7 16 12 21 C17 16 17 8 12 3" stroke="#3a2618" strokeWidth="1.3" fill="none" />, kills: TABI.gear, fish: TABI.fish, walk: <><path d="M7 20 L9 14 L7 9 L11 4 L14 8 L17 9" stroke="#3a2618" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="3" r="1.8" fill="#3a2618" /></> }
export const Stat = ({ k, v, n }) => <div className="bstat"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">{STATI[k]}</svg><b>{v}</b><small>{n}</small></div>
