// Почерк боя: у каждого оружия своя повадка, у каждого приёма своё движение, повторов нет
import assert from 'node:assert/strict'
import { formOf, formKey, FORM_KEYS, allArms } from '../src/style/forms.js'
import { STROKES } from '../src/style/strokes.js'
import { PHRASES, phraseOf, CROWN } from '../src/style/phrases.js'
import { plan, sample } from '../src/style/motion.js'
import { MARKS } from '../src/style/marks.js'
import '../src/style/signs.js'
import { SHAPES, PATHS } from '../src/style/shots.js'
import { style } from '../src/style/index.js'
import { FX_NAMES } from '../src/game/fx.js'
import { SKILLS } from '../src/game/skills.js'
import { RELICS } from '../src/game/relics.js'
const arms = [...new Set([...allArms(), ...Object.keys(RELICS), 'katana'])], fx = new Set([...FX_NAMES, ...Object.keys(MARKS)]), list = Object.entries(SKILLS).flatMap(([c, l]) => l.map(a => [c, a]))
// 1. повадки: все на месте и все разные
const seen = {}; for (const i of arms) { const f = formOf(i); assert(FORM_KEYS.includes(f.key), i); for (const s of [f.A, f.B, f.C, f.G, ...f.M]) assert(STROKES[s], `${i}: ${s}`); assert(SHAPES.includes(f.shape), i + ' ' + f.shape); assert(PATHS.includes(f.path)); const q = [f.A, f.B, f.C, f.G, f.mark].join(); assert(!seen[q] || seen[q] === f.key, `${f.key} как ${seen[q]}`); seen[q] = f.key }
// 2. у каждого приёма свой рисунок и столько ударов, сколько в правилах
const used = new Set; for (const [c, a] of list) { const p = phraseOf(c, a.id); assert(!used.has(p), c + ' ' + a.id); used.add(p); assert.equal(p.b.filter(b => b.h != null && !b.x).length, a.n || 1, a.id) }
// 3. вид удара у каждого оружия единственный: повадка, след, стихия и цвета вместе
const look = {}; const hit = SKILLS.warrior[0]; for (const i of arms) { const s = style('warrior', hit, i), q = JSON.stringify([s.plan.key, s.trail, s.pal, s.list.map(f => [f.n, f.c, +f.s.toFixed(2)])]); assert(!look[q], `${i} выглядит как ${look[q]}`); look[q] = i }
// 4. движения правда разные: сравниваем позы по всему удару
const dist = (A, B) => { let d = 0; for (let i = 0; i < A.length; i++) d += Math.min(3, Math.abs(A[i] - B[i])); return d }, trace = p => Array.from({ length: 13 }, (_, i) => sample(p, i / 12)).flat(), reps = FORM_KEYS.map(k => formOf(k.includes('/') ? arms.find(i => formKey(i) === k) : k))
let min = [1e9], n = 0; for (const [c, a] of list) { const mel = !(a.self || a.far || a.shot), T = reps.map(f => { const t = trace(plan(phraseOf(c, a.id), f, mel, c + a.id)); assert(t.every(Number.isFinite), a.id + f.key); return t }); for (let i = 0; i < 60; i++) { const x = (i * 37) % T.length, y = (i * 53 + 11) % T.length; if (x === y) continue; const f = reps[x], g = reps[y]; n++; const d = dist(T[x], T[y]); if (d < min[0]) min = [d, a.id, f.key, g.key] } }
assert(min[0] > 3, 'движения почти совпали: ' + min)
for (const f of reps) { const T = list.slice(0, 30).map(([c, a]) => [a.id, trace(plan(phraseOf(c, a.id), f, 1, c + a.id))]); for (let i = 1; i < T.length; i++) assert(dist(T[i][1], T[i - 1][1]) > 4, f.key + ' ' + T[i][0]) }
// 5. все вспышки существуют, числа целые
for (const [c, a] of list) for (const f of reps) for (const cr of [0, 1]) { const icon = f.key.includes('/') ? arms.find(i => formKey(i) === f.key) : f.key, s = style(c, a, icon, cr); assert(s.plan.at > 0 && s.plan.at < 1); for (const q of s.list) { assert(fx.has(q.n), q.n); assert(Number.isFinite(q.s) && q.at >= 0 && q.c.length, a.id + ' ' + q.n) } }
for (const k in CROWN) assert(CROWN[k].b.some(b => !b.x))
console.log(`Почерк боя: ${arms.length} оружий, ${FORM_KEYS.length} повадок, ${list.length} приёмов, ${Object.keys(MARKS).length} новых вспышек, ближайшие движения`, min.map(x => x.toFixed?.(1) || x).join(' '), n)
