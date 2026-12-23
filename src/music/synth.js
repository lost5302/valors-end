// Инструменты, посчитанные из формул: ни одного звукового файла. Чистые функции, работают и в браузере, и в проверках на Node.
export const SR = 32000
const TAU = Math.PI * 2, LN = 4096, LUT = new Float32Array(LN + 1); for (let i = 0; i <= LN; i++) LUT[i] = Math.sin(i / LN * TAU)
const { sin, exp, max, min, abs, round, floor, pow, sqrt } = Math
export const hz = m => 440 * pow(2, (m - 69) / 12)
const rng = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
const norm = (a, v = .9) => { let m = 0; for (const x of a) m = max(m, abs(x)); if (m) for (let i = 0; i < a.length; i++) a[i] *= v / m; return a }
// выровнять по громкости, а не по пику: тогда все инструменты сидят рядом
const level = (a, rms, n = a.length) => { let s = 0; n = min(n, a.length); for (let i = 0; i < n; i++) s += a[i] * a[i]; const k = rms / sqrt(s / n || 1); let m = 0; for (let i = 0; i < a.length; i++) { a[i] *= k; m = max(m, abs(a[i])) } return m > .98 ? norm(a, .98) : a }
const fadeEnd = (a, n = 1600) => { for (let i = 0; i < n && i < a.length; i++) a[a.length - 1 - i] *= i / n; return a }

// ─── Щипок: струна из задержки (Карплус и Стронг) ───
function pluck(f, dur, { damp = .5, dec = 1, soft = .5, pick = .13, buzz = 0, body = 0 }, seed = 7) {
  const n = floor(SR * dur), a = new Float32Array(n), r = rng(seed + round(f)), P = SR / f - (1 - damp) - (buzz ? 0 : .0), N = floor(P - .2), fr = P - N, C = (1 - fr) / (1 + fr), L = new Float32Array(N + 2); let z = 0
  for (let i = 0; i < N; i++) { z += ((r() * 2 - 1) - z) * (1 - soft * .85); L[i] = z } { const q = max(1, floor(N * pick)), b = L.slice(); for (let i = 0; i < N; i++) L[i] = b[i] - b[(i - q + N) % N] * .8 }
  const g = pow(.001, 1 / (f * dur * dec)); let p = 0, l1 = 0, ax = 0, ay = 0, dc = 0
  for (let i = 0; i < n; i++) { const x = L[p]; let y = x * damp + l1 * (1 - damp); l1 = x; y *= g; const o = C * y + ax - C * ay; ax = y; ay = o; L[p] = buzz ? o - buzz * .0 : o; if (++p >= N) p = 0; let s = x; if (buzz) s = Math.tanh(x * (1 + buzz * 3)) * .7 + max(0, x - .15) * buzz; dc += (s - dc) * .002; a[i] = s - dc }
  if (body) { let b1 = 0, b2 = 0; const w = TAU * body / SR, R = .985; for (let i = 0; i < n; i++) { const y = a[i] * .06 + 2 * R * Math.cos(w) * b1 - R * R * b2; b2 = b1; b1 = y; a[i] += y * .5 } }
  for (let i = 0; i < 40; i++) a[i] *= i / 40; return fadeEnd(a)
}
// ─── Удар: сумма затухающих призвуков ───
function strike(f, dur, parts, seed = 3, click = 0) { const n = floor(SR * dur), a = new Float32Array(n), r = rng(seed); for (const [k, v, d] of parts) { const w = f * k / SR * LN; if (f * k > SR * .45) continue; let p = r() * LN * .1; const e = exp(-1 / (SR * d)); let g = v; for (let i = 0; i < n; i++) { a[i] += LUT[p | 0] * g; g *= e; p += w; if (p >= LN) p -= LN } } if (click) { let z = 0; for (let i = 0; i < 500; i++) { z += ((r() * 2 - 1) - z) * .4; a[i] += z * click * (1 - i / 500) } } for (let i = 0; i < 48; i++) a[i] *= i / 48; return fadeEnd(a) }
// ─── Тянущийся звук: все частоты кратны длине куска, поэтому он крутится по кругу без щелчка ───
const TL = 2
function hold(f, { voices = 1, det = 0, roll = 1, top = 7000, odd = 0, form = null, vib = 0, vr = 5.5, breath = 0, amps = null, seed = 5 }) {
  const n = SR * TL, a = new Float32Array(n), r = rng(seed + round(f)), q = x => round(x * TL) / TL, H = amps ? amps.length : min(48, floor(top / f))
  const vm = vib ? Array.from({ length: n / 32 + 1 }, (_, i) => sin(TAU * q(vr) * i * 32 / SR)) : null
  for (let v = 0; v < voices; v++) { const d = voices > 1 ? pow(2, det * ((v / (voices - 1)) * 2 - 1 + (r() - .5) * .3) / 1200) : 1, f0 = f * d; for (let h = 1; h <= max(1, H); h++) { let A = amps ? amps[h - 1] : pow(h, -roll) * (odd && h % 2 === 0 ? 1 - odd : 1); const F = f * h; if (F > SR * .46) break; if (!amps) A *= 1 / (1 + pow(F / top, 4)); if (form) { let k = .05; for (const [c, w, g] of form) k += g * exp(-(((F - c) / w) ** 2)); A *= k } if (A < .0012) continue
      const w = q(f0 * h) / SR * LN; let p = r() * LN; if (vm) { const dv = vib * h * f0 / SR * LN * .000578; for (let i = 0; i < n; i++) { a[i] += LUT[p | 0] * A; p += w + vm[i >> 5] * dv; while (p >= LN) p -= LN } } else for (let i = 0; i < n; i++) { a[i] += LUT[p | 0] * A; p += w; if (p >= LN) p -= LN } } }
  if (breath) { const m = 26; for (let i = 0; i < m; i++) { const w = q(abs(f * (1 + (r() - .35) * 2.4)) + 60 + r() * 700) / SR * LN; let p = r() * LN; const A = breath / sqrt(m); for (let j = 0; j < n; j++) { a[j] += LUT[p | 0] * A; p += w; if (p >= LN) p -= LN } } }
  return a
}
// шум
function noise(dur, lo, hi, dec, seed = 9) { const n = floor(SR * dur), a = new Float32Array(n), r = rng(seed); let l = 0, h = 0; const kl = min(1, TAU * hi / SR), kh = min(1, TAU * lo / SR); for (let i = 0; i < n; i++) { l += ((r() * 2 - 1) - l) * kl; h += (l - h) * kh; a[i] = (l - h) * exp(-i / (SR * dec)) } return a }
const drop = (a, f0, f1, k, dec, v) => { let p = 0; for (let i = 0; i < a.length; i++) { const t = i / SR; p += (f1 + (f0 - f1) * exp(-t * k)) / SR; a[i] += sin(p * TAU) * exp(-t / dec) * v } return a }
const mix = (a, b, v) => { for (let i = 0; i < a.length && i < b.length; i++) a[i] += b[i] * v; return a }

// имя: [как сделать, шаг между записанными нотами, громкость, тянется ли, атака, спад]
const I = {
  lute: [f => pluck(f, 2.4, { damp: .52, soft: .55, body: 210 }), 4, .13], harp: [f => pluck(f, 3.2, { damp: .5, soft: .8, pick: .3 }), 4, .13], pizz: [f => pluck(f, .7, { damp: .5, soft: .86, pick: .4, body: 260 }), 5, .13], clav: [f => pluck(f, 1.7, { damp: .72, soft: .05, pick: .09 }), 4, .1], oud: [f => pluck(f, 1.9, { damp: .56, soft: .35, pick: .18, buzz: .55, body: 170 }), 4, .13], bass: [f => pluck(f, 2, { damp: .5, soft: .9, pick: .35, body: 95 }), 5, .15],
  piano: [f => strike(f, 3.2, [[1, 1, 1.1], [2.001, .42, .7], [3.004, .16, .5], [4.01, .1, .3], [5.02, .045, .22], [.999, .4, 1.5]], 3, .12), 5, .13],
  bell: [f => strike(f, 4, [[1, .8, 1.9], [2.0, .5, 1.3], [2.76, .45, 1], [4.07, .22, .6], [5.4, .22, .45], [8.93, .08, .2], [.5, .3, 2.2]], 4), 6, .11], box: [f => strike(f, 2, [[1, 1, .7], [2.003, .16, .4], [5.42, .3, .12], [9.1, .1, .05]], 5, .2), 6, .11], celesta: [f => strike(f, 2.4, [[1, 1, .8], [3.99, .3, .25], [2.0, .12, .6], [10.2, .06, .06]], 6), 6, .11],
  strings: [f => hold(f, { voices: 5, det: 11, roll: .92, top: 4800 }), 7, .12, 1, .45, .8], low: [f => hold(f, { voices: 4, det: 8, roll: .8, top: 2400 }), 7, .11, 1, .06, .22], cello: [f => hold(f, { voices: 2, det: 4, roll: .95, top: 2600, vib: 13, vr: 5.5, form: [[260, 180, 1], [620, 300, .9], [1500, 700, .5]] }), 5, .13, 1, .11, .3], violin: [f => hold(f, { voices: 2, det: 5, roll: .85, top: 5200, vib: 15, vr: 6, form: [[480, 260, 1], [1100, 500, .8], [2800, 900, .45]] }), 5, .11, 1, .09, .28],
  choir: [f => hold(f, { voices: 6, det: 14, roll: .7, top: 4200, vib: 10, vr: 5, form: [[640, 170, 1], [1080, 200, .55], [2700, 420, .2]] }), 5, .11, 1, .5, .9], hum: [f => hold(f, { voices: 5, det: 12, roll: .9, top: 2200, vib: 8, vr: 4.5, form: [[330, 150, 1], [760, 160, .25]] }), 5, .13, 1, .5, .9],
  flute: [f => hold(f, { amps: [1, .34, .13, .05, .02], vib: 9, vr: 5, breath: .1 }), 5, .11, 1, .07, .16], duduk: [f => hold(f, { voices: 2, det: 5, roll: .72, top: 2300, odd: .45, vib: 16, vr: 4.5, breath: .06, form: [[480, 260, 1], [1250, 380, .5]] }), 5, .12, 1, .1, .25], horn: [f => hold(f, { voices: 3, det: 6, roll: .7, top: 1900 }), 5, .13, 1, .08, .3], brass: [f => hold(f, { voices: 4, det: 9, roll: .55, top: 3200 }), 5, .12, 1, .04, .2],
  squeeze: [f => hold(f, { voices: 3, det: 13, roll: .55, top: 3600, odd: .25 }), 5, .1, 1, .05, .12], organ: [f => hold(f, { voices: 2, det: 3, amps: [1, .7, .42, .5, .08, .26, .04, .2] }), 7, .11, 1, .06, .4], glass: [f => hold(f, { voices: 3, det: 7, amps: [1, .06, .16, .02, .05] }), 7, .1, 1, .8, 1.4], drone: [f => hold(f, { voices: 3, det: 6, roll: .8, top: 1700, form: [[180, 160, 1], [520, 240, .4], [1100, 300, .2]] }), 7, .14, 1, 1.2, 1.6],
}
const D = {
  boom: [() => mix(drop(new Float32Array(SR * 1.6 | 0), 118, 48, 26, .42, 1), noise(1.6, 60, 1500, .06), 2.6), .15], dum: [() => mix(drop(new Float32Array(SR * .7 | 0), 150, 84, 40, .16, 1), noise(.7, 90, 900, .03), .9), .16], tek: [() => mix(drop(new Float32Array(SR * .25 | 0), 520, 390, 60, .035, .7), noise(.25, 900, 5200, .03), 1.6), .1], tom: [() => mix(drop(new Float32Array(SR * .8 | 0), 190, 105, 24, .2, 1), noise(.8, 200, 1800, .03), .8), .17],
  snare: [() => mix(drop(new Float32Array(SR * .3 | 0), 230, 170, 40, .05, .6), noise(.3, 900, 7000, .07), 2), .1], shaker: [() => noise(.12, 3500, 12000, .03), .045], clap: [() => { const a = noise(.3, 700, 3600, .05); for (const d of [.011, .023]) mix(a.subarray(floor(d * SR)), noise(.2, 700, 3600, .02, 12), .8); return a }, .09], tick: [() => strike(1150, .12, [[1, 1, .012], [2.4, .5, .008]], 3, .6), .06], anvil: [() => strike(1480, 1.1, [[1, .7, .22], [1.51, .6, .3], [2.33, .5, .16], [3.7, .3, .1], [5.1, .2, .06]], 8, .5), .07],
  cym: [() => noise(2.2, 3800, 14000, .55), .07], swell: [() => { const a = noise(2, 1800, 9000, 9); for (let i = 0; i < a.length; i++) a[i] *= (i / a.length) ** 3; return fadeEnd(a, 400) }, .05], drip: [() => { const a = new Float32Array(SR * .3 | 0); let p = 0; for (let i = 0; i < a.length; i++) { const t = i / SR; p += (900 + 1500 * t * 5) / SR; a[i] = sin(p * TAU) * exp(-t / .045) * min(1, i / 60) } return a }, .06], heart: [() => { const a = new Float32Array(SR * .6 | 0); drop(a, 80, 42, 30, .08, 1); drop(a.subarray(SR * .24 | 0), 70, 40, 30, .07, .7); mix(a, noise(.6, 60, 500, .04), 2); return a }, .17],
}
export const isDrum = n => !!D[n], INST = Object.keys(I), DRUMS = Object.keys(D)
export const spec = n => I[n] ? { hold: !!I[n][3], a: I[n][4] || .003, r: I[n][5] || .12 } : { hold: false, a: 0, r: 0 }
// какую записанную ноту взять: ближайшую по сетке, остальное доделает скорость
export const base = (n, m) => D[n] ? 60 : round(m / I[n][1]) * I[n][1]
const memo = new Map()
export function sample(n, b) { const k = n + b; let a = memo.get(k); if (!a) { a = D[n] ? fadeEnd(level(D[n][0](), D[n][1], SR * .25 | 0), 300) : level(I[n][0](hz(b)), I[n][2], I[n][3] ? undefined : SR * .8 | 0); memo.set(k, a) } return a }
export const forget = () => memo.clear()
// отзвук зала: два уха, разный шум, верх гаснет раньше
export function room(sr, dur = 2.3, dark = .5) { const out = []; for (const s of [11, 29]) { const n = floor(sr * dur), a = new Float32Array(n), r = rng(s); let z = 0; for (let i = 0; i < n; i++) { const t = i / n, k = 1 - dark * (.35 + .62 * t); z += ((r() * 2 - 1) - z) * max(.04, k); a[i] = z * pow(1 - t, 2.2) * exp(-t * 3) * (i < sr * .012 ? i / (sr * .012) : 1) } for (const [d, v] of [[.017 + s * .0003, .5], [.031 - s * .0002, .35], [.047, .25]]) a[floor(d * sr)] += v * .5; let e = 0; for (const x of a) e += x * x; for (let i = 0; i < n; i++) a[i] /= sqrt(e); out.push(a) } return out }
