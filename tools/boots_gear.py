# Обувь первой и второй земли: лапти, валенки, сапоги охотника, сабатоны и другие. Пишет src/game/boots_art.js
# Раньше на ноги в лесу и на Поле было всего три вещи, и почти никому они не выпадали. Запуск: python3 tools/boots_gear.py [лист.png]
# Инструменты рисования те же, что у змеиной брони (tools/snake_gear.py).
import re, sys, math
import numpy as np
from PIL import Image
_s = open(__file__.replace('boots_gear.py', 'snake_gear.py')).read()
exec(_s[:_s.index('# ═══ ТЕЛО ═══')])
for _n in ['pair', 'boot', 'enc']:
    _i = _s.index('def ' + _n + '('); _L = _s[_i:].split('\n'); _o = [_L[0]]
    for _l in _L[1:]:
        if _l.startswith(' '): _o.append(_l)
        else: break
    exec('\n'.join(_o))
D = lambda w=52, h=46: Pic(w, h)
stripes = lambda s=4, k=.5: (lambda x, y: k * ((y.astype(int) // s) % 2))
fur = lambda k=.6: (lambda x, y: k * (N0[(y.astype(int) * 2) % 64, (x.astype(int) * 5) % 64] > .55))
def cuff(p, x, y, c, w=7.4, h=2.2, tex=None): p.put(p.cap(x - w, y, x + w, y, h, .8, 1.4), c, tex or flat)
def strap(p, x, y, c='3a2418', b='c8a060'): p.put(p.cap(x - 6.6, y, x + 6.6, y, 1.2, .6, 1.5), c); p.put(p.ell(x + 3, y, 1.4, 1.4, .5, 2), b, spec=1.3)
def lace(p, x, y0, y1, c='e8d8b0'):
    for y in range(y0, y1, 4): p.put(p.line([(x - 3, y), (x + 3, y + 2)], .6, .3, 1.8), c); p.put(p.line([(x + 3, y), (x - 3, y + 2)], .6, .3, 1.8), c)

# простые
def b1(p, x, q):
    p.put(p.cap(x, 14, x, 30, 6.6, 1, .2, 5.6), 'b8a27a', weave(.5)); p.put(p.cap(x, 34, x + q * 8, 36, 5.6, 1, .4, 4.4), 'a8926a', weave(.5)); p.put(p.cap(x - 5, 40.6, x + q * 11, 40.6, 1.5, .5, .5), '6a5638')
    for y in (17, 23, 29): p.put(p.line([(x - 6, y), (x + 6, y + 3)], .8, .4, 1.7), '6a5638')
fin('gk_sacking', pair(b1, 54))
def b2(p, x, q):
    p.put(p.cap(x, 22, x, 30, 6, .9, .2, 5.4), 'c8a868', weave(.7)); p.put(p.cap(x, 34, x + q * 8, 36, 5.8, .9, .4, 4.6), 'c8a868', weave(.7)); p.put(p.cap(x - 5, 40.6, x + q * 11, 40.6, 1.6, .5, .5), '8a6a3a')
    p.put(p.cap(x, 8, x, 22, 5, .8, .1, 4.6), 'e8dcc0', folds(3, .3))
    for y in (10, 15, 20): p.put(p.line([(x - 5, y), (x + 5, y + 3)], .7, .3, 1.7), '8a6a3a')
fin('gk_bast', pair(b2, 54))
def b3(p, x, q):
    p.put(p.cap(x, 26, x, 30, 6, .8, .2, 5.4), 'e8d0a8'); p.put(p.cap(x, 34, x + q * 8, 36, 5.6, .8, .4, 4.4), 'e8d0a8'); p.put(p.cap(x - 5, 40.6, x + q * 11, 40.6, 1.7, .5, .5), '7a5a3a', grain(.3))
    for y in (26, 32): p.put(p.cap(x - 6, y, x + 6, y + 1, 1, .5, 1.6), '7a5a3a')
    for y in (14, 19): p.put(p.line([(x - 4, y), (x + 4, y + 4)], .8, .4, 1.6), '7a5a3a'); p.put(p.line([(x + 4, y), (x - 4, y + 4)], .8, .4, 1.6), '7a5a3a')
    p.put(p.cap(x, 12, x, 26, 4, .7, .1, 4), 'e8d0a8', folds(3, .2))
fin('gk_novice', pair(b3, 54))
# обычные
def b4(p, x, q): boot(p, x, q, '6a4428', grain(.35)); cuff(p, x, 6, '8a5a34'); strap(p, x, 24)
fin('gk_leather', pair(b4, 54))
def b5(p, x, q): boot(p, x, q, 'a8a094', fur(.35), 4); cuff(p, x, 5, 'c8c0b0', 7.6, 2.6, fur(.4)); p.put(p.cap(x - 4, 31, x + q * 6, 33, 1, .5, 1.5), 'c83a3a')
fin('gk_valenki', pair(b5, 54))
def b6(p, x, q): boot(p, x, q, '5a4a2a', grain(.3)); cuff(p, x, 6, '3a5a2a', 7.6, 2.6); lace(p, x, 10, 28); p.put(p.line([(x + q * 6, 7), (x + q * 10, 0)], .8, .4, 2), 'c84a3a')
fin('gk_hunter', pair(b6, 54))
def b7(p, x, q): boot(p, x, q, '2a2428', flat, 9); strap(p, x, 18, '18141a', '8a8a94'); strap(p, x, 27, '18141a', '8a8a94'); p.put(p.cap(x - 5, 40.6, x + q * 11, 40.6, 1.3, .5, .5), '3a3438')
fin('gk_softboots', pair(b7, 54))
def b8(p, x, q):
    boot(p, x, q, '6a4a34', grain(.3)); cuff(p, x, 6, '5a5e66', 7.6)
    for y in (12, 18, 24): [p.put(p.ell(x + i * 3, y, .9, .9, .4, 2), 'c8ccd4', spec=1.3) for i in (-1, 0, 1)]
fin('gk_riveted', pair(b8, 54))
# хорошие
def b9(p, x, q):
    boot(p, x, q, '8a8a8a', fur(.5), 3); cuff(p, x, 4, 'd8d0c8', 8, 3, fur(.5))
    for i in range(3): p.put(p.cap(x - 4 + i * 4, 36, x - 3 + i * 4 + q * 2, 40, .8, .4, 1.6), 'f4ecdc')
fin('gk_wolfboots', pair(b9, 54))
def b10(p, x, q):
    p.put(p.cap(x, 22, x, 30, 5.6, .9, .2, 5.2), '3a2a6a', folds(3, .4)); p.put(p.cap(x, 34, x + q * 9, 36, 5.6, .9, .4, 4.2), '3a2a6a'); p.put(p.cap(x + q * 9, 34, x + q * 13, 29, 2, .8, .6, 1.2), '3a2a6a')
    p.put(p.cap(x - 5, 40.6, x + q * 12, 40.6, 1.3, .5, .5), 'd8a83a'); p.put(p.cap(x - 5, 23, x + 5, 23, 1.2, .5, 1.6), 'd8a83a'); p.put(p.ell(x + q * 12, 28, 1.5, 1.5, .5, 2), 'ffd86a', glow=1)
    for i in range(3): p.put(p.ell(x - 3 + i * 3, 32, .8, .8, .3, 2), '9ab8ff', glow=1)
fin('gk_starslippers', pair(b10, 54))
def b11(p, x, q):
    p.put(p.cap(x, 4, x, 30, 7, 1.2, .2, 5.8), '8a8e98', lambda X, Y: .4 * (((X.astype(int) + Y.astype(int)) % 3) == 0)); p.put(p.cap(x, 34, x + q * 8, 36, 5.6, 1.2, .4, 4.4), '6a4428', grain(.3)); p.put(p.cap(x - 5, 40.6, x + q * 11, 40.6, 1.7, .5, .5), '2a1c16')
    cuff(p, x, 30, '5a3a24'); cuff(p, x, 4, 'b8bcc4', 7.6, 1.6)
fin('gk_chainhose', pair(b11, 54))
def b12(p, x, q):
    p.put(p.cap(x, 4, x, 30, 7.4, 1.3, .2, 6), '7a7e8a', spec=1.2); p.put(p.cap(x, 34, x + q * 9, 37, 6, 1.3, .4, 4.6), '6e727e', stripes(3, .3), spec=1.3); p.put(p.cap(x - 5, 41, x + q * 12, 41, 1.6, .5, .5), '3a3a40')
    p.put(p.ell(x, 17, 4.4, 4.4, 1, 2.2), '9a9eaa', spec=1.3); p.put(p.ell(x, 17, 1.6, 1.6, .5, 2.8), 'c83a3a'); cuff(p, x, 5, 'd8a83a', 7.8, 1.6)
    for y in (26, 31): p.put(p.line([(x - 7, y), (x + 7, y)], .7, .3, 1.8), '6a6e78')
fin('gk_sabatons', pair(b12, 54))
def b13(p, x, q):
    boot(p, x, q, 'd8d4e0', weave(.3), 5); cuff(p, x, 6, 'b8b0c8', 7.6)
    for a in (-1, 1): p.put(p.line([(x, 14), (x + a * 6, 9), (x + a * 8, 18)], .5, .2, 2), 'f8f4ff')
    p.put(p.ell(x, 22, 2.2, 2, .6, 2.2), '3a1a3a'); p.dot(x - 1, 21, 'ff5a8a'); p.dot(x + 1, 21, 'ff5a8a')
fin('gk_spidersilk', pair(b13, 54))
def b14(p, x, q):
    boot(p, x, q, '2a2024', grain(.3)); p.put(p.cap(x - 6, 7, x + 6, 7, 2.4, .8, 1.4), 'ff7a2a', glow=1)
    for i in range(4): p.put(p.line([(x - 6 + i * 4, 12), (x - 5 + i * 4 + q, 20), (x - 6 + i * 4, 28)], .7, .3, 2), 'ffb04a', glow=1)
    p.put(p.cap(x - 5, 40.6, x + q * 11, 40.6, 1.7, .5, .5), '5a1a10')
fin('gk_emberboots', pair(b14, 54))

js = ['// Обувь первой и второй земли. Рисует tools/boots_gear.py, формат как у serpents_gear_art.js; gl — светящиеся тона', 'export const BOOTS_ART = {']; sheet = Image.new('RGB', (7 * 186, math.ceil(len(OUT) / 7) * 150), (26, 30, 38))
for n, (k, (p, (A, m, G))) in enumerate(OUT.items()):
    e, Bm = enc(A, m, G); js.append(f"  {k}: {{ w: {e['w']}, h: {e['h']}, gl: '{e['gl']}', pal: '{e['pal']}', rows: '{e['rows']}' }},"); sheet.paste(Image.fromarray(Bm).resize((p.w * 3, p.h * 3), 0), (n % 7 * 186 + 3, n // 7 * 150 + 3))
open('src/game/boots_art.js', 'w').write('\n'.join(js) + '\n}\n'); sheet.save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/boots.png'); print(len(OUT))
