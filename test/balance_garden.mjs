// Насколько тяжелы враги третьей земли: node test/balance_garden.mjs
import { kit as mk, fight } from './balance_all.mjs'
import * as R from '../src/game/rules.js'
const C = Object.keys(R.CLASSES), run = (L, m, k, pots, n = 60) => C.map(c => { const P = Array.from({ length: 12 }, () => mk(c, L));  let w = 0, t = 0; for (let i = 0; i < n; i++) { const h = { ...P[i % 12], mats: {}, pots: { hp: pots, mp: 0 } }; const f = fight(h, typeof k === 'string' ? k : R.pick(k), m); if (f) { w++; t += f } } return `${Math.round(w / n * 100)}%/${Math.round(t / (w || 1))}` })
const G = { змеи: ['viper', 'spitcobra', 'glasssnake', 'twinhead'], змеелюды: ['nagaspear', 'nagasinger', 'venompriest', 'gorgon'], кожи: ['husk'] }, B = ['cobraking', 'blindgorgon', 'twins', 'piper', 'mirewurm', 'ssaera', 'oldskin']
console.log('победы %/ходов', C.join(' ')); for (const L of [9, 10, 12, 14]) { for (const [n, l] of Object.entries(G)) console.log(L, n.padEnd(12), run(L, L, l, 0).join('  ')); for (const b of B) console.log(L, b.padEnd(12), run(L, L + (['twins', 'piper', 'mirewurm'].includes(b) ? 0 : 1), b, 4).join('  ')) }
