// Глубинная рыбалка порта: чистые правила. Крючок с фонарём спускается сам, а каждая пойманная рыба становится наживкой для той, что крупнее.
import { FISH, JUNK } from '../game/fish.js'
export const ZONES = [
  { to: 22, n: 'Под причалом', sub: 'Сверху слышно, как стучат каблуки' }, { to: 48, n: 'Лес, который качается', sub: 'Деревьев тут нет. Качается всё равно' }, { to: 76, n: 'Кладбище парусов', sub: 'Здесь никто не торопится' },
  { to: 104, n: 'Улица под водой', sub: 'В окнах горит свет' }, { to: 132, n: 'Там, где тихо', sub: 'Не светите вниз' },
]
export const BOTTOM = 128, WIDE = 9
export const zoneAt = d => { const i = ZONES.findIndex(z => d < z.to); return i < 0 ? ZONES.length - 1 : i }
// рыба: ступень 1..6, глубина от и до, нрав (calm плывёт мимо, shy боится рывков, bold идёт на свет, hunt бросается)
export const SEA = {
  mr_kilka: [1, 3, 30, 'calm'], mr_bych: [1, 4, 26, 'bold'], mr_pugov: [1, 10, 48, 'shy'], mr_iskra: [1, 58, 122, 'bold'],
  mr_skumb: [2, 8, 42, 'hunt'], mr_kambal: [2, 14, 50, 'calm'], mr_mors: [2, 12, 62, 'calm'], mr_konek: [2, 30, 74, 'shy'], mr_okno: [2, 78, 114, 'shy'],
  mr_treska: [3, 31, 70, 'calm'], mr_ugor: [3, 48, 92, 'hunt'], mr_osmin: [3, 40, 82, 'shy'], mr_monet: [3, 46, 88, 'calm'], mr_zvon: [3, 78, 114, 'bold'],
  mr_skat: [4, 40, 86, 'calm'], mr_mechn: [4, 42, 76, 'hunt'], mr_ostov: [4, 60, 102, 'hunt'], mr_fata: [4, 80, 122, 'shy'], mr_fonar: [4, 86, 126, 'bold'],
  mr_kapit: [5, 54, 96, 'calm'], mr_akula: [5, 72, 126, 'hunt'], mr_korol: [5, 82, 126, 'shy'], mr_utro: [6, 100, 127, 'shy'],
}
export const tier = id => SEA[id]?.[0] || 0
export const takes = (bait, t) => t > bait && t <= bait + 2
export const nextFor = (bait, max = 999) => Object.keys(SEA).filter(id => takes(bait, SEA[id][0]) && SEA[id][1] < max)
export const SIZE = [0, 1.15, 1.75, 2.6, 3.7, 5, 5.8]
// ─── Снасти ───
export const GEAR = {
  reel: ['Катушка', 'Глубже спуск', [45, 72, 102, 128], n => n + ' м', [0, 600, 2200, 6000]],
  lamp: ['Фонарь', 'Дольше горит и шире светит', [70, 95, 125, 160], n => n + ' с', [0, 450, 1500, 4200]],
  line: ['Леска', 'Больше ошибок прощает', [3, 4, 5, 6], n => 'прочность ' + n, [0, 500, 1800, 4800]],
}
export const lvOf = (h, k) => Math.min(3, h.sea?.gear?.[k] | 0)
export const val = (h, k) => { const v = GEAR[k][2][lvOf(h, k)]; return k === 'reel' && h.tales?.s_deep ? Math.max(v, 86) : v }
// ─── Верши: ставишь и уходишь ───
export const POTS = [['Под сваями', 15, 1], ['В ламинарии', 45, 2], ['У затонувших', 120, 3]]
export const potFish = (k, r = Math.random) => { const l = Object.keys(SEA).filter(id => SEA[id][0] <= POTS[k][2] && SEA[id][0] >= POTS[k][2] - 1 && FISH[id]); return l[(r() * l.length) | 0] }
// ─── Заказ дня: один на всех ───
const ASK = ['mr_skumb', 'mr_treska', 'mr_kambal', 'mr_ugor', 'mr_mechn', 'mr_osmin', 'mr_skat', 'mr_monet'], WHO = ['Савва', 'Дарена', 'Пахом']
export const order = d => { const id = ASK[(d * 5 + 3) % ASK.length], f = FISH[id]; return { id, who: WHO[d % 3], cm: Math.round((f.a + (f.b - f.a) * (.25 + (d * 7 % 5) * .07)) / 5) * 5, gold: 120 + tier(id) * 90 } }
export const sizeOf = (id, n, bitten, r = Math.random) => { const f = FISH[id], k = Math.min(1, Math.pow(r(), 1.4) * .7 + Math.min(.45, (n - 1) * .13)); return Math.max(1, Math.round((f.a + (f.b - f.a) * k) * (1 - bitten * .14))) }
export const bonus = n => 1 + (n - 1) * .4
// ─── Записки со дна ───
export const NOTES = [
  [-6.6, 17, 'Бутылка у сваи', '«Кто нашёл, верните крышку. Бутылку оставьте себе».'],
  [7, 33, 'Записка в ламинарии', '«Мы опустились в четверг. Тихо, без бури. Просто вода решила, что так лучше».'],
  [-7, 52, 'Страница судового журнала', '«Капитан приказал не бояться. Мы не боимся. Мы записываем, чего не боимся. Пока сорок строк».'],
  [-6.5, 69.4, 'Письмо в сапоге', '«Прасковья. Ужинай без меня. Тут тепло, и в окнах свет. Не сердись. Гаврила».'],
  [-5.6, 80, 'Табличка на двери', '«Уходя, гасите. Приходя, не удивляйтесь».'],
  [7.2, 92, 'Детский рисунок', 'Дом, солнце, четверо людей. Солнце нарисовано внизу. Подпись: «наша улица».'],
  [-2.4, 101, 'Объявление', '«Король просит тишины. Он всё ещё думает».'],
  [5, 121, 'Последняя записка', '«Если корона заговорит с тобой, не спорь. И не соглашайся».'],
]
export const CHESTS = [[8, 20], [-8, 44], [3.5, 73], [-7.6, 97], [8, 126]]
export const PLANK = [[3, 28], [-5, 40], [6, 55], [-4, 63], [2, 71], [-7, 86], [5, 95], [0, 106], [-6, 113], [7, 119]]
void JUNK
