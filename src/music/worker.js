// Инструменты считаются в отдельном потоке, чтобы игра не дёргалась
import { sample, forget } from './synth.js'
self.onmessage = e => { const { n, b } = e.data, a = sample(n, b).slice(); forget(); self.postMessage({ n, b, a }, [a.buffer]) }
