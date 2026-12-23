// Почерк боя: приём + оружие = своё движение, свой шлейф, свой снаряд и свои вспышки.
import { ARMSX } from '../game/arms.js'
import { SIG } from '../game/relics.js'
import { formOf } from './forms.js'
import { PHRASES, CROWN, phraseOf } from './phrases.js'
import { plan } from './motion.js'
import { STROKES } from './strokes.js'
const px = s => { const [n, ...o] = s.split(' '); return { n, c: o.filter(x => x[0] === '#'), at: +(o.find(x => x[0] === '@') || '@0').slice(1), s: +(o.find(x => /^x[\d.]/.test(x)) || 'x1').slice(1), mir: o.includes('m') } }
const LIGHT = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) + ((n >> 8) & 255) + (n & 255) }
// цвета оружия: главный, светлый, тёмный
const pals = {}
export function palette(icon) {
  if (pals[icon]) return pals[icon]; const a = ARMSX[icon], g = SIG[icon], all = a ? [a.gc, ...a.hit.split(' ').filter(x => x[0] === '#')] : [...(g?.shot || []), ...(g?.hit || []).join(' ').split(/[ ,]/).filter(x => x[0] === '#')], c = [...new Set(all)].filter(x => x !== '#ffffff'); if (!c.length) c.push('#e8f0ff')
  const s = [...c].sort((x, y) => LIGHT(y) - LIGHT(x)); return pals[icon] = [a ? a.gc : c[0], s[0] === c[0] ? '#ffffff' : s[0], s.at(-1)]
}
// чем вспыхивает само оружие: у Сада и моря стихия, у прочих свой набор из почерка
const soul = icon => ARMSX[icon] ? [{ n: 'e_' + ARMSX[icon].el, c: palette(icon), at: 0, s: .72 + ARMSX[icon].q * .1 }] : (SIG[icon]?.hit || []).map(px)
const SELF_OK = /^(cut|arc|claw|bite|splash|drain|web|spikes|rocks)$/
const SHOT = { m_web: 'web arc', hy_net: 'net arc', hy_trap: 'trap arc', throw: 'self line', missile: ' swarm', m_comet: 'firebird drop', hy_shade: ' zig' }
export function style(cls, a, icon, crit = 0) {
  const form = formOf(icon), basic = a.tab === 'hit', away = !!(a.far || a.shot), crown = crit && basic && !(a.n > 1), ph = crown ? CROWN[form.kind] || CROWN.sword : phraseOf(cls, a.id), stay = ph.ap === 'stay' || away, melee = !stay && !a.self
  const P = plan(ph, form, melee, crown ? 'crown' : (PHRASES[cls + ':' + a.id] ? cls + ':' : '') + a.id, icon), pal = palette(icon), h0 = P.hits[0] ?? P.beats.find(b => b.h != null)?.h ?? .5, list = [], big = crit ? 1.32 : 1, gaps = P.hits.map(h => (h - h0) * P.dur)
  P.at = h0; const own = SHOT[a.id]?.split(' ') || [], shot = a.shot || own[0] ? { shape: own[0] || form.shape, path: own[1] || form.path, c: own[0] && !a.shot ? pal : basic && SIG[icon]?.shot ? [pal[0], pal[1], pal[2]] : [...a.shot, a.shot[0]], n: a.shots || 1, big: a.big } : null
  if (a.self) { for (const f of ph.fx) list.push(px(f)); for (const f of soul(icon)) if (!SELF_OK.test(f.n)) list.push({ ...f, at: f.at + .16, s: f.s * .6, me: 1 }) }
  else {
    for (const f of (ph.fx.length || !crown ? ph.fx : [])) { const q = px(f); list.push({ ...q, s: q.s * (crit ? 1.2 : 1) }) }
    let i = 0; for (const b of P.beats) { if (b.h == null || b.h < h0) continue; const main = !b.x, o = away ? .72 : b.x ? .6 : .95; list.push({ n: form.mark, c: [pal[0], pal[1], pal[2]], at: (b.h - h0) * P.dur, s: o * (.85 + .15 * form.w) * big, a: b.S.a, mir: (b.m < 0) !== (i % 2 === 1), mark: 1 }); if (main) i++ }
    const end = Math.max(0, gaps.at(-1) || 0) + .05; if (!(crown && SIG[icon]?.crit && !ARMSX[icon])) for (const f of soul(icon)) list.push({ ...f, at: f.at + end, s: f.s * big * (basic ? 1 : .85) })
    if (crown) { const S = SIG[icon]?.crit; if (S && !ARMSX[icon]) for (const f of S.slice(1)) list.push(px(f)); else list.push({ n: 'ring', c: pal, at: .1, s: 2 }, { n: 'sparks', c: pal, at: .08, s: 1.8 }) } else if (crit) list.push({ n: 'ring', c: ['#ffffff'], at: 0, s: 1.5 })
  }
  return { plan: P, list, shot, ap: stay ? 'stay' : ph.ap, away: stay, gaps, trail: form.trail, pal, reach: melee ? (form.r - 1) * 1.1 : 0, w: form.w, icon }
}
export { formOf, STROKES }
