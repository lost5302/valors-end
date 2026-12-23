// Собирает движение: рисунок приёма + повадка оружия. Готовое движение — таблица поз по времени, считается один раз.
import { STROKES } from './strokes.js'
// каналы позы: торс, голова, правая и левая рука, ноги, клинок, сдвиги тела
export const CH = ['Tx', 'Ty', 'Tz', 'Dx', 'Dy', 'Dz', 'Rx', 'Ry', 'Rz', 'Lx', 'Ly', 'Lz', 'l', 'r', 'b', 'q', 'u', 'f', 's', 'y', 'k', 'X', 'Z', 'c', 'w']
const I = Object.fromEntries(CH.map((c, i) => [c, i])), N = CH.length, PI = Math.PI, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => k * k * (3 - 2 * k), REST = new Float32Array(N); REST[I.k] = REST[I.c] = 1; REST[I.b] = .75; REST[I.Lz] = .09; REST[I.Rz] = -.09; REST[I.Rx] = -.22
function put(o, q, amp = 1, m = 1) { // поза из краткой записи; m = -1 зеркалит удар
  const v = new Float32Array(REST); for (const k in q) { const x = q[k]; if (Array.isArray(x)) for (let i = 0; i < 3; i++) v[I[k + 'xyz'[i]]] = (x[i] || 0) * (k === 'R' && i === 0 ? 1 : amp) * (m < 0 && i ? -1 : 1); else v[I[k]] = k === 'k' || k === 'b' ? x : x * amp * (m < 0 && (k === 'y' || k === 's' || k === 'q') ? -1 : 1) }
  if (m < 0) { const t = v[I.l]; v[I.l] = v[I.r]; v[I.r] = t } return Object.assign(o, { v })
}
// раскладка приёма под оружие: какие взмахи, когда бьют, сколько длится
const seedOf = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 1; return ((h >>> 0) % 2000) / 1000 - 1 } }
// личная осанка: чуть свой наклон, приседание и поворот у каждой повадки и ещё немного у каждой вещи
const MAN = { Tx: .16, Ty: .24, Tz: .14, Rx: .14, Rz: .2, Lx: .3, Lz: .3, l: .22, r: .22, u: .05, f: .1, y: .06, b: .12 }, mans = {}
const manner = (key, icon) => mans[key + icon] ||= (() => { const a = seedOf(key), b = seedOf(key + '/' + icon), v = new Float32Array(N); a(); b(); for (const c in MAN) v[I[c]] = MAN[c] * (a() + .55 * b()); return v })()
export function plan(ph, form, melee, id = '', icon = '') {
  const pickS = s => STROKES[s] ? s : s === 'G' ? form.G : melee && (form.kind === 'staff' || form.kind === 'bow') ? form.M['ABC'.indexOf(s)] : form[s], w = form.w, lag = cl((w - 1) * .12, -.03, .045)
  const gun = form.kind === 'bow', beats = ph.b.map(b => { let s = pickS(b.s); if (!STROKES[s]) s = 'diag'; if (gun && !melee && STROKES[s].bow && b.m < 0) b = { ...b, m: 1 }; const own = 'ABCG'.includes(b.s), like = own ? null : STROKES[STROKES[s].cast && !melee ? form.B : b.x || b.h == null ? form.G : melee && form.M && form.kind === 'staff' ? form.M[2] : form.kind === 'bow' && STROKES[s].bow ? form.C : form.kind === 'bow' ? form.M[1] : form.A]
    return { ...b, s, S: STROKES[s], like, w: b.w, h: b.h == null ? null : b.h + lag } })
  const dur = ph.d * (.62 + .38 * w), key = id + '|' + form.key + (melee ? 'm' : '') + '|' + icon
  return { key, name: 'st:' + key, beats, dur, hits: beats.filter(b => b.h != null && !b.x).map(b => b.h), t: ph.t, trail: form.trail, form, melee, man: manner(form.key, icon) }
}
const MEMO = new Map(), FR = 72
const lerp = (a, b, k, o) => { for (let i = 0; i < N; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o }
function bake(p) {
  const own = o => { for (let i = 0; i < N; i++) o.v[i] += p.man[i]; return o }, K = [{ t: 0, v: REST, e: 0 }], last = p.beats.length - 1
  const mix = (o, b, key) => { if (b.like && b.like !== b.S && !b.like.bow === !b.S.bow) { const q = put({}, b.like[key], b.a, b.m).v; o.v = lerp(o.v, q, .36, new Float32Array(N)) } return o } // приём с твёрдым рисунком всё равно перенимает повадку оружия
  p.beats.forEach((b, i) => { const W = own(mix(put({ t: Math.max(b.w, K.at(-1).t + .03), e: 0, b }, b.S.W, b.a, b.m), b, 'W')); K.push(W); if (b.h == null) return; const go = Math.max(W.t + .01, b.h - .085), H = b.S.H, q = own(mix(put({ t: b.h, e: 1, b }, H, b.a, b.m), b, 'H'))
    K.push({ t: go, v: W.v, e: 0, b }); K.push(q); const v = new Float32Array(q.v); for (const c of ['Tx', 'Ty', 'Rz', 'f']) v[I[c]] *= 1.1; K.push({ t: b.h + (i === last ? .14 : .035) * (p.form.w > 1.15 ? 1.25 : 1), v, e: 2, b }) })
  K.push({ t: 1, v: REST, e: 0 }); const out = new Float32Array((FR + 1) * N), v = new Float32Array(N); let gt = 0
  for (let f = 0; f <= FR; f++) {
    const k = f / FR; let i = 0; while (i < K.length - 2 && K[i + 1].t <= k) i++; const a = K[i], z = K[i + 1], u = cl((k - a.t) / Math.max(.001, z.t - a.t)), e = z.e === 1 ? u * u * (1.8 - .8 * u) : z.e === 2 ? 1 - (1 - u) ** 2 : ease(u); lerp(a.v, z.v, e, v)
    const S = z.b?.S, H = z.b?.h, m = z.b?.m || 1
    if (S && H != null) { // особенности взмаха
      const g = cl((k - z.b.w * .5) / Math.max(.02, H - z.b.w * .5))
      if (S.spin) v[I.w] += PI * 2 * S.spin * m * ease(g)
      if (S.turn && k <= H + .01) gt = S.turn * m * ease(cl((k - z.b.w * .7) / Math.max(.05, H - z.b.w * .7)))
      if (S.late && z.e === 1) { v[I.b] = a.v[I.b] + (z.v[I.b] - a.v[I.b]) * u ** 3.4 }
      if (S.loop && k < H) { const q = g * PI * 2 * S.loop; v[I.Rx] += Math.sin(q) * .38; v[I.Rz] += Math.cos(q) * .38; v[I.b] += Math.sin(q) * .35 }
      if (S.osc && k > H - .04) { const q = cl((k - H + .04) / .2), d = Math.sin(q * PI * 6) * (1 - q) * S.osc; v[I.Rx] += d * .4; v[I.f] += d * .1; v[I.Ty] += d * .15 }
      if (z.e === 2 && S.blunt) { v[I.b] -= .35 * (1 - u) * Math.sin(u * 9); }
    }
    // тело ведёт приём
    let j = 0; const B = p.t; while (j < B.length - 2 && B[j + 1][0] <= k) j++; const [ta, A] = B[j], [tz, Z] = B[j + 1], w = ease(cl((k - ta) / Math.max(.001, tz - ta)))
    const g = (n, d = 0) => { const x = A[n] ?? d, y = Z[n] ?? d; return x + (y - x) * w }; for (const n of ['u', 'f', 's', 'l', 'r', 'Z', 'X']) v[I[n]] += g(n); v[I.y] += g('y') * PI * 2 + gt * PI * 2; v[I.k] *= g('k', 1); v[I.c] *= g('c', 1)
    for (const c of ['T', 'D']) if (A[c] || Z[c]) for (let i = 0; i < 3; i++) v[I[c + 'xyz'[i]]] += (A[c]?.[i] || 0) * (1 - w) + (Z[c]?.[i] || 0) * w
    out.set(v, f * N)
  }
  return out
}
// сама поза в момент k: пишет в позу скелета
const V = new Float32Array(N)
export function pose(p, k, plan) {
  let T = MEMO.get(plan.key); if (!T) { if (MEMO.size > 160) MEMO.delete(MEMO.keys().next().value); MEMO.set(plan.key, T = bake(plan)) }
  const x = cl(k) * FR, f = Math.min(FR - 1, x | 0), u = x - f; for (let i = 0; i < N; i++) V[i] = T[f * N + i] + (T[(f + 1) * N + i] - T[f * N + i]) * u
  p.torso.x = V[0]; p.torso.y = V[1]; p.torso.z = V[2]; p.head.x = V[3]; p.head.y = V[4]; p.head.z = V[5]; p.aR.x = V[6]; p.aR.y = V[7]; p.aR.z = V[8]; p.aL.x = V[9]; p.aL.y = V[10]; p.aL.z = V[11]; p.lL.x = V[12]; p.lR.x = V[13]
  p.bl = V[14]; p.bq = V[15]; p.bw = V[24]; p.up = V[16]; p.fwd = V[17]; p.side = V[18]; p.body.y = V[19]; p.sq = V[20]; p.body.x = V[21] * PI * 2; p.body.z = V[22]; p.sc = Math.max(.02, V[23]); if (V[21]) p.pv = .85
  p.cloak.x = .25 + Math.min(1, Math.abs(V[16]) + Math.abs(V[17]) * .6)
}
export const sample = (pl, k) => { const p = { torso: {}, head: {}, aR: {}, aL: {}, lL: {}, lR: {}, body: {}, cloak: {} }; pose(p, k, pl); return [...V] }
