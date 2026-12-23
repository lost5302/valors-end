// «Кости капитана»: у каждого три кости под кружкой. Называют, сколько костей с такой гранью на всём столе, или говорят «Врёшь!».
export const roll = (n, rnd = Math.random) => Array.from({ length: n }, () => 1 + ((rnd() * 6) | 0)).sort((a, b) => a - b)
export const count = (l, f) => l.filter(x => x === f).length
export const higher = (a, b) => !b || a.n > b.n || (a.n === b.n && a.f > b.f)
const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r }
// шанс, что среди чужих n костей есть хотя бы k нужных
export const chance = (n, k) => { if (k <= 0) return 1; let p = 0; for (let i = k; i <= n; i++) p += C(n, i) * (1 / 6) ** i * (5 / 6) ** (n - i); return p }
export const FOES = {
  klim: { n: 'Клим', skill: .35, bluff: .12, text: 'Играет честно и поэтому проигрывает', race: 'human', tell: ['Клим чешет нос.', 'Клим смотрит в окно, на рыбу.', 'Клим шевелит губами: считает.'], lie: ['Клим слишком громко зевает.'] },
  guriy: { n: 'Гурий', skill: .7, bluff: .34, text: 'Врёт часто. Краснеет зелёным', race: 'orc', tell: ['Гурий стучит пальцем по кружке.', 'Гурий сопит ровно.'], lie: ['Уши Гурия темнеют.', 'Гурий вдруг хвалит погоду.'] },
  quiet: { n: 'Тихий человек', skill: 1, bluff: .26, text: 'Никогда не краснеет. Ставит чужое', race: 'human', tell: ['Он не мигает.', 'Он записывает что-то в книжечку.', 'Он поправляет перчатку.'], lie: ['Он поправляет перчатку.', 'Он не мигает.'] },
}
// ход соперника: { call } или { n, f, lie }
export function think(own, his, bid, who, rnd = Math.random) {
  const q = FOES[who], tot = own.length + his, best = [1, 2, 3, 4, 5, 6].map(f => [count(own, f), f]).sort((a, b) => b[0] - a[0] || b[1] - a[1])
  if (bid) { const p = chance(his, bid.n - count(own, bid.f)), lim = (who === 'klim' ? .1 : .3) + (rnd() - .5) * (1 - q.skill) * .7; if (bid.n > tot || p < lim) return { call: 1 } }
  const opts = []; for (let n = 1; n <= tot; n++) for (let f = 1; f <= 6; f++) if (higher({ n, f }, bid)) opts.push({ n, f, p: chance(his, n - count(own, f)) })
  if (!opts.length) return { call: 1 }
  if (rnd() < q.bluff) { const l = opts.filter(o => count(own, o.f) === 0 && o.p > .1).slice(0, 4); if (l.length) return { ...l[(rnd() * l.length) | 0], lie: 1 } }
  const l = opts.filter(o => o.p > .45), o = l.length ? l[(rnd() * Math.min(3, l.length)) | 0] : opts.sort((a, b) => b.p - a.p)[0]; if (bid && o.p < .22 && rnd() < q.skill) return { call: 1 }
  void best; return { n: o.n, f: o.f, lie: o.p < .3 ? 1 : 0 }
}
// «Врёшь!»: прав ли тот, кто крикнул
export const liar = (bid, a, b) => count(a, bid.f) + count(b, bid.f) < bid.n
