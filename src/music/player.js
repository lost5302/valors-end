// Проигрыватель: берёт ноты такт за тактом и плавно меняет одну тему на другую. Записей нет, всё играется вживую.
import { TRACKS, STINGS, bar, parse, length } from './score.js'
import { GAIN } from './gains.js'
import { SR, spec, base, hz, isDrum, room, sample } from './synth.js'
import Wk from './worker.js?worker&inline'
let c = null, master, eq, conv, muff, duckG, decks = [], timer = 0, wk = null, want = null, vol = .7, uid = 0
const buf = new Map(), asked = new Set(), place = {}, AHEAD = 1.4, LIMIT = 170
export const state = { get out() { return duckG }, key: '', get ctx() { return c }, get buffers() { return buf.size }, notes: 0, missed: 0, asked }
export function wake() {
  if (c) { if (c.state !== 'running' && !document.hidden) c.resume?.(); return true }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; c = new AC({ latencyHint: 'playback' }); const F = (type, f, g = 0) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = g; return b }
    master = c.createGain(); master.gain.value = vol * .72; duckG = c.createGain(); muff = F('lowpass', 18000); eq = F('lowshelf', 140, -3); const hi = F('highshelf', 2200, 4), hp = F('highpass', 38), cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 3; cp.attack.value = .01; cp.release.value = .25
    muff.connect(eq).connect(hi).connect(hp).connect(duckG).connect(master).connect(cp).connect(c.destination); conv = c.createConvolver(); conv.normalize = false; const weak = (navigator.hardwareConcurrency || 4) <= 4, [l, r] = room(c.sampleRate, weak ? 1.5 : 2.3), ir = c.createBuffer(2, l.length, c.sampleRate); ir.copyToChannel(l, 0); ir.copyToChannel(r, 1); conv.buffer = ir; conv.connect(muff)
    try { wk = new Wk(); wk.onmessage = e => ready(e.data.n, e.data.b, e.data.a); wk.onerror = () => { wk = null; const l = [...asked]; asked.clear(); l.forEach(k => { const m = k.match(/^([a-z]+)(\d+)$/); need(m[1], +m[2]) }) } } catch { wk = null }
    timer = setInterval(tick, 110); document.addEventListener('visibilitychange', () => { document.hidden ? c.suspend() : c.resume() }); if (want) play(want.k, want.o); return true
  } catch { c = null; return false }
}
function ready(n, b, a) { const k = n + b, B = c.createBuffer(1, a.length, SR); B.copyToChannel(a, 0); asked.delete(k); buf.set(k, { B, t: c.currentTime }); if (buf.size > LIMIT) { const old = [...buf].filter(([, q]) => c.currentTime - q.t > 40).sort((x, y) => x[1].t - y[1].t).slice(0, 30); for (const [x] of old) buf.delete(x) } }
const main = []
function need(n, b) { const k = n + b; if (buf.has(k) || asked.has(k)) return; asked.add(k); if (wk) wk.postMessage({ n, b }); else main.push([n, b]) }
const samples = (t, from, bars, heat = 0) => { const s = new Set(); for (let i = 0; i < bars; i++) for (const e of bar(t, from + i, heat)) s.add(e.i + '|' + base(e.i, e.n)); return [...s].map(x => { const [n, b] = x.split('|'); return [n, +b] }) }
// заранее приготовить тему, чтобы бой начинался без паузы
export function warm(k) { if (!c || !TRACKS[k]) return; for (const [n, b] of samples(TRACKS[k], 0, 6)) need(n, b) }
function note(D, e, at, st) {
  const q = buf.get(e.i + base(e.i, e.n)); if (!q) { need(e.i, base(e.i, e.n)); state.missed++; return } q.t = Math.max(q.t, at); const Q = spec(e.i), s = c.createBufferSource(), g = c.createGain(), t = Math.max(at + e.t * st, c.currentTime + .005), d = e.d * st; s.buffer = q.B; if (!isDrum(e.i)) s.playbackRate.value = hz(e.n) / hz(base(e.i, e.n))
  if (Q.hold) { s.loop = true; const a = Math.min(Q.a, d * .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(e.v, t + a); g.gain.setValueAtTime(e.v, Math.max(t + a, t + d)); g.gain.linearRampToValueAtTime(0, Math.max(t + a, t + d) + Q.r); s.start(t, (e.n * .137 + e.t * .31) % 1.5); s.stop(Math.max(t + a, t + d) + Q.r + .02) }
  else { s.start(t); g.gain.setValueAtTime(e.v, t); if (!isDrum(e.i)) { const L = d * 2.4 + .9; g.gain.setValueAtTime(e.v, t + L); g.gain.linearRampToValueAtTime(0, t + L + .3); s.stop(t + L + .32) } }
  s.connect(g); if (e.p && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = e.p; g.connect(p).connect(D.in) } else g.connect(D.in); state.notes++
}
function deck(k, fade) { const t = TRACKS[k], D = { id: ++uid, k, t, no: 0, next: 0, in: c.createGain(), dry: c.createGain(), wet: c.createGain(), heat: 0, born: c.currentTime }; D.in.gain.value = 0; D.dry.gain.value = .5 * (GAIN[k] || 1); D.wet.gain.value = .5 * (GAIN[k] || 1) * t.wet; D.in.connect(D.dry).connect(muff); D.in.connect(D.wet).connect(conv); D.fade = fade; return D }
const drop = (D, f) => { D.dead = c.currentTime + f; const g = D.in.gain, n = c.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0, n + f); place[D.k] = { no: Math.max(0, D.no - 2), t: n } }
// сменить тему. fade: сколько секунд старая уходит, а новая приходит
export function play(k, o = {}) {
  want = { k, o }; if (!c) return; const cur = decks.find(d => !d.dead); if (cur?.k === k) { cur.heat = o.heat || 0; return } const f = o.fade ?? 2; if (cur) drop(cur, f); state.key = k || ''; if (!k || !TRACKS[k]) return
  const D = deck(k, o.in ?? f); D.heat = o.heat || 0; const p = place[k]; if (p && c.currentTime - p.t < 150 && !o.fresh) { const b = Math.max(0, p.no); D.no = b - b % 4 } D.at = c.currentTime + (o.wait || 0); for (const [n, b] of samples(D.t, D.no, 3)) need(n, b); decks.push(D)
}
function tick() {
  if (!c || c.state !== 'running' || !vol) return; const n = c.currentTime; if (!wk && main.length) { const [a, b] = main.shift(); ready(a, b, sample(a, b)) }
  decks = decks.filter(D => { if (D.dead && n > D.dead + 3) { for (const x of [D.in, D.dry, D.wet]) x.disconnect(); return false } return true })
  for (const D of decks) { if (D.dead) continue; const st = 60 / D.t.sp
    if (!D.next) { if (n < D.at) continue; const miss = samples(D.t, D.no, 1).filter(([a, b]) => !buf.has(a + b)).length; if (miss && n - D.at < 2.5) continue; D.next = n + .06; D.in.gain.setValueAtTime(0, n); D.in.gain.linearRampToValueAtTime(1, n + Math.max(.03, D.fade)) }
    if (D.next < n - .3) D.next = n + .05 // вкладка спала или игра грузила место
    while (D.next < n + AHEAD) { for (const e of bar(D.t, D.no, D.heat)) note(D, e, D.next, st); for (const [a, b] of samples(D.t, D.no + 1, 3, D.heat)) need(a, b); D.no++; D.next += D.t.m * st; if (D.no % length(D.t) === 0 && D.t.gap) D.next += D.t.gap * (.7 + Math.random() * .6) } }
}
export function sting(k) { const l = STINGS[k]; if (!c || !l || c.state !== 'running') return; const D = { in: c.createGain() }; D.in.gain.value = .34; D.in.connect(muff); const w = c.createGain(); w.gain.value = .5; D.in.connect(w).connect(conv); const n = c.currentTime + .04; for (const [i, sc, key, m, sp] of l) for (const x of parse(sc, m)) if (x.n !== null) note(D, { i, n: isDrum(i) ? 60 : key + x.n, t: x.at, d: x.l, v: .9, p: 0 }, n, 60 / sp); setTimeout(() => { D.in.disconnect(); w.disconnect() }, 7000) }
export const warmStings = () => { if (c) for (const l of Object.values(STINGS)) for (const [i, sc, key, m] of l) for (const x of parse(sc, m)) if (x.n !== null) need(i, base(i, key + x.n)) }
export function volume(v) { vol = v; if (master) master.gain.setTargetAtTime(v * .72, c.currentTime, .12) }
export function duck(v) { if (duckG) duckG.gain.setTargetAtTime(v, c.currentTime, .35) }
// на волоске от гибели мир глохнет
export function muffle(on) { if (muff) muff.frequency.setTargetAtTime(on ? 620 : 18000, c.currentTime, on ? .5 : .25) }
