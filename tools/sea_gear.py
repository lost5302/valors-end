# Морская одежда четвёртой земли (Море Утонувших Корон): src/game/sea_gear_art.js. Запуск: python3 tools/sea_gear.py [лист.png]
# Инструменты рисования те же, что у змеиной брони (tools/snake_gear.py): берём из него начало и общие функции.
import re, sys, math
import numpy as np
from PIL import Image
_s = open(__file__.replace('sea_gear.py', 'snake_gear.py')).read()
exec(_s[:_s.index('# ═══ ТЕЛО ═══')])
for _n in ['pair', 'glove', 'boot', 'pend', 'enc']:
    _i = _s.index('def ' + _n + '('); _L = _s[_i:].split('\n'); _o = [_L[0]]
    for _l in _L[1:]:
        if _l.startswith(' '): _o.append(_l)
        else: break
    exec('\n'.join(_o))
D = lambda w=52, h=46: Pic(w, h); Q = lambda w=30, h=34: Pic(w, h); B = lambda: Pic(W, Hh)
# морские узоры
waves = lambda s=6, k=.5: (lambda x, y: k * (.5 + .5 * np.sin(x / s * 2 + np.sin(y / 3) * 1.4 + y * .25)))
planks = lambda s=5, k=.45: (lambda x, y: k * ((np.floor(y / s) % 2) * .6 + .4 * N0[(y.astype(int) % 64), (x.astype(int) % 64)]))
net = lambda s=5, k=.6: (lambda x, y: k * ((np.abs(((x + y) % s) - s / 2) < .8) | (np.abs(((x - y) % s) - s / 2) < .8)))
def anchor(p, x, y, s, c, z=2.):
    p.put(p.ell(x, y - 7 * s, 2 * s, 2 * s, .6, z), c); p.put(p.cap(x, y - 5 * s, x, y + 6 * s, 1.1 * s, .8, z), c); p.put(p.cap(x - 4 * s, y - 3 * s, x + 4 * s, y - 3 * s, .9 * s, .7, z), c)
    p.put(p.line([(x - 6 * s, y + 2 * s), (x - 4 * s, y + 6 * s), (x, y + 7 * s), (x + 4 * s, y + 6 * s), (x + 6 * s, y + 2 * s)], 1.1 * s, .8, z), c)
def shell(p, x, y, s, c='f0e0d0', z=2.):
    p.put(p.poly([(x - 5 * s, y + 2 * s), (x, y - 5 * s), (x + 5 * s, y + 2 * s), (x + 3 * s, y + 4 * s), (x - 3 * s, y + 4 * s)], 1, z, 2), c, lambda X, Y: .45 * (np.abs(np.sin((X - x) * 1.2)) > .6))
def pearlrow(p, pts, r=1.5, c='fff4f8', z=2.5):
    for x, y in pts: p.put(p.ell(x, y, r, r, .9, z), c, glow=0, spec=1.3); p.dot(x - .5, y - .5, 'ffffff')
def buttons(p, x, ys, c='e8b84a'):
    for y in ys: p.put(p.ell(x, y, 1.4, 1.4, .7, 2.2), c, spec=1.2)
def tent(p, pts, w, c, z=2., glow=0):
    p.put(p.line(pts, w, .9, z, w * .35), c, glow=glow)
    for x, y in pts[1:-1]: p.dot(x, y, 'ffd8f0')
def fin(k, p, pen=0): (PEN if pen else OUT)[k] = (p, p.done())

# ═══ ТЕЛО ═══
# воин
p = torso(B(), '6a7480', planks(4, .5), 2, 48, 1, '58606a', spec=1.15); p.put(p.poly([(C - 10, 11), (C + 10, 11), (C + 11, 36), (C - 11, 36)], .9, 1.5, 3), '8a94a0', spec=1.2); anchor(p, C, 22, 1.25, 'e8b84a', 2.6)
p.sym(p.ell(C - 17, 12, 8, 6.4, 1.3, 1), '4a525c', planks(3, .4)); [p.put(p.ell(C + x, 37, 1.3, 1.3, .6, 2), 'c8ccd4') for x in range(-10, 11, 5)]; belt(p, 39, '3a2a20', 'c8ccd4'); fin('gq_anchorplate', p)
p = torso(B(), 'c8584a', scales(3, .6), 2, 48, 1, 'b04a40'); p.put(p.poly([(C - 9, 12), (C + 9, 12), (C + 9, 34), (C - 9, 34)], .6, 1.5, 2), 'f08a7a', scales(2, .5))
for x, y, a in ((-6, 16, 1), (5, 24, -1), (-4, 30, 1), (7, 14, -1)): p.put(p.line([(C + x, y), (C + x + a * 3, y - 4), (C + x + a * 5, y - 7)], 1.2, .6, 2.2), 'ffb0a0'); p.put(p.line([(C + x + a * 3, y - 4), (C + x + a * 6, y - 3)], .9, .5, 2.2), 'ffb0a0')
belt(p, 38, '5a2a24', 'ffe08a'); pearlrow(p, [(C - 6, 41), (C, 42), (C + 6, 41)]); fin('gq_coralmail', p)
p = torso(B(), 'd8c4a8', flat, 2, 48, 1, 'c0aa8a')
for i, (x, y) in enumerate([(-7, 14), (7, 14), (0, 21), (-8, 28), (8, 28), (0, 35)]): shell(p, C + x, y, 1.15, ['f0dcc8', 'e8c8b0', 'fff0e0'][i % 3])
p.sym(p.ell(C - 17, 12, 8, 6.4, 1.3, 1), 'e8d8c0', lambda x, y: .4 * (np.abs(np.sin(x * .8)) > .6)); belt(p, 41, '6a4a34', 'ffd8f0'); fin('gq_shellplate', p)
p = torso(B(), '5a6068', grain(.3), 2, 47, .8, '4a5058'); p.put(p.poly([(C - 12, 10), (C + 12, 10), (C + 10, 36), (C - 10, 36)], .7, 1.5, 3), '7a8088', lambda x, y: .4 * (N0[(y.astype(int) * 2) % 64, (x.astype(int) * 2) % 64] > .55))
for q in (-1, 1): fang(p, C + q * 5, 13, C + q * 4, 20, 1.6, 2.6, 'f4ecdc'); fang(p, C + q * 9, 13, C + q * 8, 19, 1.4, 2.6, 'f4ecdc')
p.put(p.line([(C - 11, 25), (C - 4, 23), (C - 9, 30)], 1, .5, 2.2), 'b8c0c8'); belt(p, 38, '2a2a30', 'c8ccd4'); fin('gq_sharkmail', p)
# маг
p = torso(B(), '1a5a78', waves(5, .6), 4, 56, 3.4, '1f6a88'); p.put(p.poly([(C - 4, 8), (C + 4, 8), (C + 6, 56), (C - 6, 56)], .5, 1.5, 2), '0f3a50', folds(3, .4))
for i in range(4): p.sym(p.line([(C - 2, 40 + i * 4), (C - 8, 38 + i * 4 + 2 * math.sin(i)), (C - 14, 41 + i * 4)], 1.1, .5, 1.9), 'a8f0ff', glow=1)
p.put(p.ell(C, 17, 5, 5, .9, 2.2), '6af0ff', glow=1); belt(p, 32, '0a2a3a', 'a8f0ff', 1.6); fin('gq_tiderobe', p)
p = torso(B(), 'e4e0ec', folds(5, .4), 4, 56, 3, 'd4d0dc', spec=1.2); p.put(p.poly([(C - 4, 8), (C + 4, 8), (C + 5, 56), (C - 5, 56)], .5, 1.5, 2), 'b8b0cc')
pearlrow(p, [(C - 10 + i * 2.5, 9 + abs(i - 4) * 1.2) for i in range(9)], 1.4); pearlrow(p, [(C, 18 + i * 4) for i in range(8)], 1.2); belt(p, 30, '6a5a8a', 'fff4f8', 1.6); fin('gq_pearlrobe', p)
p = torso(B(), '8a5ac8', folds(5, .5), 4, 50, 2.4, '9a6ad8'); p.put(p.ell(C, 16, 14, 10, 1.2, 1.6), 'c8a8ff', glow=1)
for x in (-11, -6, -1, 4, 9): tent(p, [(C + x, 24), (C + x - 2, 34), (C + x + 2, 44), (C + x, 54)], 1.6, 'e0c8ff', 1.8, 1)
fin('gq_jellyrobe', p)
p = torso(B(), '22142e', folds(6, .5), 4, 56, 3.2, '2c1a3a')
for q in (-1, 1): tent(p, [(C + q * 3, 14), (C + q * 12, 22), (C + q * 8, 34), (C + q * 14, 46), (C + q * 10, 54)], 2.6, '6a3a9a', 2, 0)
p.put(p.ell(C, 16, 4.4, 5, .8, 2.4), 'd080ff', glow=1); p.put(p.ell(C, 16, 1.4, 3.6, .4, 2.9), '120818'); belt(p, 33, '3a1a52', 'd080ff', 1.6); fin('gq_inkrobe', p)
p = torso(B(), '2a2a44', folds(5, .5), 4, 56, 3, '343456'); p.put(p.poly([(C - 6, 10), (C + 6, 10), (C + 5, 24), (C - 5, 24)], .8, 1.6, 2), 'e8b84a', spec=1.2); p.put(p.ell(C, 17, 3.6, 4, .8, 2.6), 'ffe08a', glow=1)
for a in (-1, 1): p.put(p.line([(C + a * 6, 17), (C + a * 13, 15)], .7, .4, 2.4), 'ffe08a', glow=1); p.put(p.line([(C + a * 6, 17), (C + a * 13, 20)], .7, .4, 2.4), 'ffe08a', glow=1)
belt(p, 33, '1a1a2a', 'e8b84a', 1.6); p.put(p.cap(C - 16, 54, C + 16, 54, 1.6, .5, 2), 'e8b84a'); fin('gq_lightrobe', p)
# разбойник
p = torso(B(), '9a1e24', folds(5, .4), 3, 56, 2.4, '8a1a20'); p.put(p.poly([(C - 3, 8), (C + 3, 8), (C + 5, 56), (C - 5, 56)], .4, 1.5, 2), 'f0e8d8', folds(3, .3)); p.sym(p.poly([(C - 3, 8), (C - 11, 8), (C - 7, 22), (C - 3, 28)], .7, 1.9, 2), 'b82a30')
buttons(p, C - 6, (24, 30, 36, 42)); buttons(p, C + 6, (24, 30, 36, 42)); p.sym(p.poly([(C - 14, 44), (C - 7, 44), (C - 7.5, 50), (C - 14, 50)], .5, 1.8, 1.4), 'e8b84a'); belt(p, 38, '2a1a14', 'e8b84a'); fin('gq_pirate', p)
p = torso(B(), '4a3a2c', grain(.4), 2, 46, .6, '3a2c20'); p.put(p.poly([(C - 12, 12), (C + 12, 12), (C + 12, 18), (C - 12, 18)], .6, 1.6, 1.4), '6a5a44')
for x in (-9, -3, 3, 9): p.put(p.poly([(C + x - 2, 26), (C + x + 2, 26), (C + x + 2, 32), (C + x - 2, 32)], .6, 1.7, 1), '5a4a3a', weave(.3)); p.put(p.cap(C + x - 1.6, 26, C + x + 1.6, 26, .6, .3, 2.3), 'c8a060')
p.put(p.cap(C - 13, 10, C + 13, 22, 1.6, .7, 2), '2a1a10'); belt(p, 40, '2a1a10', 'c8ccd4'); fin('gq_smuggler', p)
p = torso(B(), '2a4a3a', scales(3, .7), 2, 44, 0, '24402f'); p.put(p.poly([(C - 6, 10), (C + 6, 10), (C + 7, 40), (C - 7, 40)], .6, 1.6, 2), 'd8d090', belly(3, .7))
for y in (16, 24, 32): p.sym(p.ell(C - 10, y, 1.4, 1.4, .6, 2.2), '7affb0', glow=1)
belt(p, 40, '1a2a20', '7affb0', 1.6); fin('gq_eelvest', p)
p = torso(B(), '24324a', weave(.35), 3, 46, 1, '1e2a40'); p.sym(p.poly([(C - 3, 8), (C - 13, 9), (C - 9, 24), (C - 3, 30)], .7, 1.9, 2), '2e3e5a')
buttons(p, C - 5, (22, 28, 34, 40), 'd8dce4'); buttons(p, C + 5, (22, 28, 34, 40), 'd8dce4'); p.put(p.poly([(C - 3, 8), (C + 3, 8), (C + 2, 16), (C - 2, 16)], .4, 1.6, 1), 'f0e8e0', lambda x, y: .5 * ((y.astype(int) // 2) % 2)); fin('gq_peacoat', p)
# следопыт
p = torso(B(), '6a5a3a', net(5, .7), 2, 46, .6, '5a4a30'); p.put(p.poly([(C - 13, 12), (C + 13, 12), (C + 13, 42), (C - 13, 42)], .2, 1.7, 1), 'c8b880', net(4, .9))
for x, y in ((-8, 20), (6, 30), (-2, 36)): p.put(p.ell(C + x, y, 2.6, 2.6, .8, 2.4), '6ab8c8', glow=0, spec=1.3); p.dot(C + x - 1, y - 1, 'ffffff')
belt(p, 40, '3a2a18', 'c8a060'); fin('gq_netvest', p)
p = torso(B(), '2f5a34', folds(4, .6), 2, 50, 1.6, '3a6a3a')
for x in range(-13, 14, 3): p.put(p.line([(C + x, 34), (C + x + (1 if x % 2 else -1) * 2, 44), (C + x, 52)], 1.3, .7, 1.8), ['4a8a44', '6aa84a', '3a7a3a'][x % 3])
p.put(p.ell(C, 16, 3, 3, .8, 2.4), '9aff7a', glow=1); belt(p, 33, '1a3a1c', '9aff7a', 1.6); fin('gq_kelptunic', p)
p = torso(B(), '5a4434', grain(.4), 2, 46, .6, '4a3828');
for i in range(5): p.sym(p.line([(C - 2, 13 + i * 5), (C - 8, 12 + i * 5.2), (C - 13, 15 + i * 5)], 1.6, 1, 1.8), 'efe6d0', spec=1.1)
p.put(p.cap(C, 12, C, 38, 1.8, .8, 1.9), 'e0d4b8'); belt(p, 40, '2a1a10', 'c8ccd4'); fin('gq_whalebone', p)
p = torso(B(), '7aa8b0', scales(3, .8), 2, 46, .6, '6a98a0', spec=1.2); p.put(p.poly([(C - 6, 10), (C + 6, 10), (C + 7, 40), (C - 7, 40)], .6, 1.6, 2), 'c8e8e8', scales(2, .5))
belt(p, 40, '2a4a50', 'e8f8ff', 1.6); p.sym(p.line([(C - 14, 14), (C - 11, 22), (C - 13, 30)], 1, .5, 2.2), 'e8f8ff', spec=1.3); fin('gq_scalesuit', p)
# из мастерской: наборы боссов
p = torso(B(), '1a3a48', scales(4, .8), 2, 50, 1.6, '1f4a58'); p.put(p.line([(C - 10, 13), (C - 12, 20), (C - 5, 26), (C + 5, 26), (C + 12, 20), (C + 10, 13)], 2.6, 1.1, 1.9), 'd8a83a', scales(3, .4))
for q in (-1, 1):
    for i in range(3): fang(p, C + q * (8 + i * 4), 6 - i, C + q * (10 + i * 5), -1 - i * 1.4 + 3, 2, 2, 'e8b84a')
pearlrow(p, [(C - 8 + i * 4, 30) for i in range(5)], 1.4); p.put(p.ell(C, 19, 3.4, 3.4, .8, 2.8), '6af0ff', glow=1); belt(p, 36, '0c2a30', 'ffd04a', 1.6)
for i in range(5): p.sym(p.line([(C - 2, 40 + i * 3), (C - 8, 39 + i * 3), (C - 13, 41 + i * 3)], .9, .4, 1.9), '5affe0', glow=1)
fin('gq_drownking', p)
p = torso(B(), '1a1e2e', folds(5, .4), 3, 56, 2.4, '22283a'); p.put(p.poly([(C - 3, 8), (C + 3, 8), (C + 5, 56), (C - 5, 56)], .4, 1.5, 2), '0a0c14')
buttons(p, C - 6, (16, 22, 28, 34, 40), 'c8e8ff'); buttons(p, C + 6, (16, 22, 28, 34, 40), 'c8e8ff')
for x, y in ((-9, 26), (9, 44)): p.put(p.line([(C + x, y - 6), (C + x + 2, y - 1), (C + x - 1, y + 1), (C + x + 1, y + 6)], .9, .4, 2.4), 'c8e8ff', glow=1)
p.sym(p.ell(C - 17, 11, 7.6, 5.4, 1.1, 1.2), 'e8b84a', spec=1.2); belt(p, 38, '0a0a14', 'c8e8ff', 1.6); fin('gq_stormcap', p)

# ═══ ГОЛОВА ═══
p = D(56, 36); c = 28; p.put(p.poly([(c - 24, 26), (c - 14, 12), (c, 8), (c + 14, 12), (c + 24, 26), (c + 12, 22), (c, 20), (c - 12, 22)], 1.3, .4, 5), '24202a', folds(6, .3)); p.put(p.line([(c - 22, 25), (c - 12, 21), (c, 19), (c + 12, 21), (c + 22, 25)], 1, .5, 2), 'e8b84a')
p.put(p.ell(c, 16, 3, 3, .7, 2.4), 'f0e8e0'); p.put(p.cap(c - 1.4, 16, c + 1.4, 16, .6, .3, 3), '24202a'); p.put(p.line([(c + 10, 13), (c + 16, 4), (c + 20, 1)], 1.4, .6, 1.8), 'c83a3a'); fin('gq_tricorn', p)
p = D(50, 36); c = 25; p.put(p.ell(c, 20, 15, 12, 1.2, .4), 'c8303a', lambda x, y: .5 * (((np.floor(x / 3) + np.floor(y / 3)) % 2) * (N0[(y.astype(int)) % 64, (x.astype(int)) % 64] > .4))); p.put(p.cap(c - 15, 24, c + 15, 24, 2, .7, 1), 'a82830')
for x, y in ((-7, 16), (4, 13), (9, 21), (-2, 24)): p.dot(c + x, y, 'f0e8e0')
p.put(p.line([(c + 13, 22), (c + 20, 28), (c + 18, 34)], 1.8, .7, 1.4), 'c8303a'); p.put(p.line([(c + 13, 23), (c + 22, 26)], 1.4, .6, 1.4), 'a82830'); fin('gq_bandana', p)
p = D(50, 50); c = 25; p.put(p.ell(c, 24, 18, 19, 1.7, .4), 'c8902a', spec=1.3); p.put(p.ell(c, 24, 9, 9, 1, 1.8), 'e8b84a', spec=1.3); p.put(p.ell(c, 24, 7, 7, .5, 2.6), '3a8aa0', glow=1)
p.put(p.ell(c - 2, 22, 2, 2, .3, 3.2), 'c8f8ff', glow=1)
for a in range(8): ang = a / 8 * 6.28; p.put(p.ell(c + math.cos(ang) * 8.4, 24 + math.sin(ang) * 8.4, .9, .9, .5, 2.8), 'a87020')
for q in (-1, 1): p.put(p.ell(c + q * 14, 28, 3, 4, .8, 1.8), 'a87020'); p.put(p.ell(c + q * 14, 28, 1.8, 2.6, .4, 2.4), '3a8aa0', glow=1)
p.put(p.cap(c, 4, c, 8, 2.4, .8, 1.2), 'a87020'); fin('gq_divehelm', p)
p = D(50, 46); c = 25; p.put(p.poly([(c - 18, 34), (c - 20, 18), (c - 10, 4), (c, 1), (c + 10, 4), (c + 20, 18), (c + 18, 34)], 1.3, .3, 6), 'f0dcc8', lambda x, y: .5 * (np.abs(np.sin((x - c) * .55 / (np.maximum(1, 40 - y) * .04))) > .7))
p.put(p.poly([(c - 9, 24), (c + 9, 24), (c + 7, 40), (c - 7, 40)], .2, 2.4, 2), '120e18'); pearlrow(p, [(c - 8 + i * 4, 23) for i in range(5)], 1.2); fin('gq_shellhelm', p)
p = D(54, 36); c = 27; p.put(p.poly([(c - 20, 24), (c + 20, 24), (c + 18, 32), (c - 18, 32)], 1, 1, 3), 'b84a4a', scales(2, .4))
for x, h in ((-16, 10), (-9, 16), (0, 20), (9, 16), (16, 10)):
    p.put(p.line([(c + x, 24), (c + x + (2 if x > 0 else -2), 24 - h * .5), (c + x, 24 - h)], 2.2, 1, 1.4, 1), 'f08a7a'); p.put(p.line([(c + x + (2 if x > 0 else -2), 24 - h * .5), (c + x + (6 if x > 0 else -6), 24 - h * .7)], 1.4, .8, 1.4, .8), 'ff9a8a')
pearlrow(p, [(c - 8, 28), (c, 28), (c + 8, 28)], 1.6); fin('gq_coralcrown', p)
p = D(50, 50); c = 25; p.put(p.ell(c, 26, 16, 18, 1.6, .4), '6a7480', spec=1.2); p.put(p.poly([(c - 4, 8), (c, -1), (c + 4, 8)], 1, 1.6, 2), '7a8490')
p.put(p.poly([(c - 10, 26), (c + 10, 26), (c + 8, 40), (c - 8, 40)], .2, 2.4, 2), '0e1018')
for i in range(6): x = c - 9 + i * 3.6; fang(p, x, 26, x + .4, 30, 1.2, 3, 'f4ecdc'); fang(p, x, 40, x + .4, 36, 1.2, 3, 'f4ecdc')
for q in (-1, 1): p.put(p.ell(c + q * 10, 18, 2, 1.6, .5, 2.6), '1a1a20'); p.dot(c + q * 10, 18, 'ffffff')
fin('gq_sharkhelm', p)
p = D(58, 30); c = 29; p.put(p.poly([(c - 26, 20), (c - 10, 10), (c, 4), (c + 10, 10), (c + 26, 20), (c + 10, 18), (c - 10, 18)], 1.3, .4, 5), '1e2a48', folds(6, .3)); p.put(p.line([(c - 24, 20), (c - 10, 17), (c + 10, 17), (c + 24, 20)], 1, .5, 2), 'e8b84a')
p.put(p.ell(c, 12, 3.4, 3.4, .8, 2.4), 'e8b84a', spec=1.3); p.put(p.ell(c, 12, 1.6, 1.6, .4, 3), 'c83a3a', glow=1); p.put(p.line([(c - 3, 8), (c - 8, 1), (c - 4, 4)], 1.2, .6, 2), 'f0f0f0'); fin('gq_bicorne', p)
p = D(48, 40); c = 24; p.put(p.ell(c, 22, 15, 12, 1.2, .4), '24242c', weave(.3)); p.put(p.cap(c - 15, 26, c + 15, 26, 2, .7, 1), '1a1a20')
p.put(p.ell(c + 6, 24, 4.6, 4, .8, 1.8), '121216'); p.put(p.line([(c - 15, 18), (c + 2, 22), (c + 6, 24), (c + 15, 30)], .8, .4, 2), '3a3038')
p.put(p.ell(c - 5, 15, 3.6, 3.6, .8, 2), 'f0f0f0'); p.dot(c - 6, 14, '121216'); p.dot(c - 4, 14, '121216'); fin('gq_eyepatch', p)
p = D(48, 50); hood = lambda: None
p.put(p.poly([(24, 1), (11, 7), (6, 22), (5, 42), (14, 48), (34, 48), (43, 42), (42, 22), (37, 7)], 1.3, .2, 8), '2f5a34', folds(4, .6)); p.put(p.ell(24, 26, 11, 14, .2, 2), '0a120c', spec=.3)
for x in range(8, 41, 4): p.put(p.line([(x, 40), (x + 1, 46), (x, 50)], 1.2, .6, 1), '4a8a44')
p.sym(p.ell(19.6, 25, 1.9, 1.2, .4, 2.8), '9aff7a', glow=1); fin('gq_kelphood', p)
p = D(54, 34); c = 27; p.put(p.line([(c - 20, 26), (c - 10, 22), (c, 21), (c + 10, 22), (c + 20, 26)], 1.4, .6, 1.4), 'd8dce4', spec=1.3)
pearlrow(p, [(c - 18 + i * 4.5, 26 - (4 - abs(i - 4)) * 1.2) for i in range(9)], 1.4); p.put(p.ell(c, 12, 4.6, 5.4, 1, 2.2), '1a1a24', spec=1.4); p.dot(c - 1.6, 10, 'ffffff'); p.put(p.poly([(c - 5, 18), (c + 5, 18), (c, 8)], .6, 1.6, 1), 'd8dce4'); fin('gq_pearltiara', p)
p = D(54, 40); c = 27; p.put(p.poly([(c - 25, 30), (c - 16, 26), (c - 12, 10), (c, 6), (c + 12, 10), (c + 16, 26), (c + 25, 30), (c + 22, 36), (c - 22, 36)], 1.2, .3, 5), 'f0c03a', folds(5, .3)); p.put(p.line([(c - 15, 26), (c + 15, 26)], 1, .5, 2), 'c8902a'); fin('gq_fishhat', p)
p = D(56, 50); c = 28; p.put(p.ell(c, 22, 15, 15, 1.5, .4), '3a1a52', scales(4, .5)); p.put(p.poly([(c - 9, 24), (c + 9, 24), (c + 7, 36), (c - 7, 36)], .2, 2.4, 2), '0a0610')
for q in (-1, 1): tent(p, [(c + q * 10, 30), (c + q * 18, 36), (c + q * 15, 44), (c + q * 22, 48)], 2.6, '6a3a9a'); tent(p, [(c + q * 4, 34), (c + q * 6, 42), (c + q * 3, 48)], 1.8, '6a3a9a')
p.sym(p.ell(c - 6, 18, 2.4, 2.4, .5, 2.6), 'd080ff', glow=1); fin('gq_krakenhelm', p)
p = D(54, 38); c = 27; p.put(p.poly([(c - 20, 26), (c + 20, 26), (c + 18, 34), (c - 18, 34)], 1, 1, 3), '2a6a6a', scales(3, .5), spec=1.1)
for x, h in ((-17, 9), (-9, 14), (0, 20), (9, 14), (17, 9)): p.put(p.poly([(c + x - 3, 26), (c + x + 3, 26), (c + x, 26 - h)], 1, 1.4, 2), 'd8a83a', spec=1.2); p.put(p.ell(c + x, 24 - h * .4, 1.6, 1.6, .6, 2.6), '6af0ff', glow=1)
for x in range(-16, 17, 4): p.put(p.cap(c + x, 34, c + x + .5, 37, .7, .3, 1), '5affe0', glow=1)
fin('gq_drowncrown', p)
p = D(56, 36); c = 28; p.put(p.poly([(c - 24, 26), (c - 14, 12), (c, 8), (c + 14, 12), (c + 24, 26), (c + 12, 22), (c, 20), (c - 12, 22)], 1.3, .4, 5), '12141e', folds(6, .3)); p.put(p.line([(c - 22, 25), (c - 12, 21), (c, 19), (c + 12, 21), (c + 22, 25)], 1, .5, 2), 'c8e8ff', glow=1)
p.put(p.line([(c - 2, 10), (c + 2, 15), (c - 1, 16), (c + 2, 21)], .9, .4, 2.6), 'c8e8ff', glow=1); p.put(p.line([(c + 10, 13), (c + 18, 3)], 1.6, .6, 1.8), 'f0f0f0'); fin('gq_stormhat', p)
p = D(48, 54); c = 24; p.put(p.ell(c, 34, 15, 14, 1.4, .4), '3a3a48', spec=1.1); p.put(p.poly([(c - 9, 34), (c + 9, 34), (c + 7, 46), (c - 7, 46)], .2, 2.4, 2), '0c0c12')
p.put(p.poly([(c - 6, 20), (c + 6, 20), (c + 5, 6), (c - 5, 6)], 1, 1.6, 2), 'e8b84a', spec=1.2); p.put(p.poly([(c - 4, 18), (c + 4, 18), (c + 3, 8), (c - 3, 8)], .6, 2.2, 1), 'ffe08a', glow=1); p.put(p.poly([(c - 7, 6), (c + 7, 6), (c, 0)], .8, 1.6, 2), 'c8902a')
fin('gq_lighthelm', p)
p = D(52, 50); c = 26; p.put(p.ell(c, 24, 17, 17, 1.6, .4), 'd8d0bc', grain(.3)); p.put(p.poly([(c - 10, 24), (c + 10, 24), (c + 8, 38), (c - 8, 38)], .2, 2.4, 2), '0e0c10')
for q in (-1, 1): p.put(p.ell(c + q * 7, 16, 3.4, 3.4, .5, 2.2), '0e0c10'); p.put(p.ell(c + q * 7, 16, 1.4, 1.4, .3, 2.6), '6af0ff', glow=1)
for i in range(7): x = c - 9 + i * 3; fang(p, x, 24, x, 29, 1.1, 3, 'f4ecdc')
for i in range(5): p.put(p.poly([(c - 2 + i * 0, 6 - i * 0), (c + 2, 6), (c, -2)], .8, 1.8, 1), 'c8c0a8') if i == 0 else None
fin('gq_serpentskull', p)

# ═══ ПЛЕЧИ ═══
p = D(54, 54); c = 27; p.put(p.poly([(c - 8, 5), (c - 20, 12), (c - 24, 48), (c - 12, 44), (c, 50), (c + 12, 44), (c + 24, 48), (c + 20, 12), (c + 8, 5)], 1, .2, 7), 'e8e0cc', weave(.3))
for y in (18, 30, 42): p.put(p.line([(c - 20, y), (c + 20, y + 2)], .6, .3, 1.4), 'b8b0a0')
p.put(p.line([(c - 14, 9), (c, 13), (c + 14, 9)], 2.4, .9, 1.6), '8a6a44', weave()); fin('gq_sailcape', p)
p = D(54, 54); c = 27; p.put(p.poly([(c - 8, 5), (c - 20, 12), (c - 24, 50), (c - 15, 44), (c - 8, 52), (c, 45), (c + 8, 52), (c + 15, 44), (c + 24, 50), (c + 20, 12), (c + 8, 5)], 1, .2, 7), '141418', folds(5, .3))
p.put(p.ell(c, 26, 6, 6, .9, 1.6), 'f0f0e8'); p.put(p.ell(c - 2.2, 25, 1.4, 1.6, .3, 2.4), '141418'); p.put(p.ell(c + 2.2, 25, 1.4, 1.6, .3, 2.4), '141418')
for a in (-1, 1): p.put(p.cap(c - 8 * a, 34, c + 8 * a, 40, 1.4, .6, 1.4), 'f0f0e8')
fin('gq_flagcape', p)
p = D(54, 54); c = 27; p.put(p.poly([(c - 8, 5), (c - 20, 12), (c - 24, 46), (c, 50), (c + 24, 46), (c + 20, 12), (c + 8, 5)], .6, .2, 4), 'c8b880', net(4, .9)); p.cut(p.ell(c, 30, 3, 3)); p.cut(p.ell(c - 12, 38, 2.4, 2.4)); p.cut(p.ell(c + 12, 22, 2.4, 2.4))
for x, y in ((-10, 24), (11, 40)): p.put(p.ell(c + x, y, 2.4, 2.4, .8, 2), 'f08a7a'); p.put(p.ell(c + x, y, 1, 1, .3, 2.6), 'ffd0c0')
fin('gq_netcape', p)
p = D(54, 54); c = 27
for i in range(14): x = c - 20 + i * 3; p.put(p.line([(c + (x - c) * .4, 6), (x, 24), (x + (1 if i % 2 else -1) * 2, 40), (x, 50 - (i % 3) * 3)], 1.8, .8, .8 + (i % 3) * .2), ['2f5a34', '4a8a44', '3a6a3a'][i % 3])
p.put(p.cap(c - 10, 7, c + 10, 7, 2.4, .9, 1.8), '1a3a1c'); p.put(p.ell(c, 7, 2, 2, .6, 2.4), '9aff7a', glow=1); fin('gq_kelpcape', p)
p = D(60, 50); c = 30
for q in (-1, 1):
    for i in range(5): p.put(p.line([(c + q * 4, 8), (c + q * (10 + i * 4), 20 + i * 4), (c + q * (14 + i * 3), 34 + i * 3)], 2, .8, 1 + i * .1), ['3a8aa0', '4aa0b8', '2a6a80'][i % 3])
    p.put(p.line([(c + q * 4, 8), (c + q * 26, 46)], .8, .4, 1.8), 'c8f8ff', glow=1)
p.put(p.cap(c - 6, 8, c + 6, 8, 2.2, .8, 2), '1a4a5a'); fin('gq_finmantle', p)
p = D(54, 54); c = 27; p.put(p.poly([(c - 8, 5), (c - 20, 12), (c - 24, 48), (c - 14, 52), (c, 48), (c + 14, 52), (c + 24, 48), (c + 20, 12), (c + 8, 5)], 1, .2, 7), '1e2a48', folds(5, .3)); p.put(p.poly([(c - 3, 8), (c + 3, 8), (c + 6, 50), (c - 6, 50)], .2, 1.6, 2), 'c8303a')
p.put(p.line([(c - 22, 47), (c - 12, 51), (c, 47), (c + 12, 51), (c + 22, 47)], 1, .5, 1.6), 'e8b84a'); p.sym(p.cap(c - 6, 7, c - 17, 12, 3.4, 1, 1.4, 2.6), 'e8b84a', spec=1.2); fin('gq_admiralcape', p)
p = D(60, 36); c = 30
for q in (-1, 1):
    p.put(p.ell(c + q * 17, 14, 11, 7, 1.3, 1), 'e8b84a', spec=1.3)
    for i in range(7): p.put(p.cap(c + q * (9 + i * 2.4), 18, c + q * (9 + i * 2.6), 28, .9, .6, 1.4), 'ffd86a')
p.put(p.cap(c - 9, 12, c + 9, 12, 2., .7, .9), '1e2a48', weave()); fin('gq_epaulets', p)
p = D(60, 40); c = 30
for q in (-1, 1):
    for i in range(3): shell(p, c + q * (14 + i * 4), 12 + i * 6, 1.6 - i * .2, ['f0dcc8', 'e8c8b0', 'fff0e0'][i], 1.4 - i * .3)
p.put(p.cap(c - 9, 12, c + 9, 12, 2., .7, .9), '6a4a34', weave()); fin('gq_shellpauldrons', p)
p = D(54, 54); c = 27; p.put(p.poly([(c - 7, 4), (c - 19, 11), (c - 25, 44), (c - 19, 40), (c - 16, 52), (c - 9, 43), (c - 4, 53), (c + 2, 44), (c + 8, 53), (c + 13, 42), (c + 20, 50), (c + 24, 40), (c + 19, 11), (c + 7, 4)], .9, .2, 6), '6ab8b0', folds(5, .4))
for x, y in ((-12, 20), (8, 28), (-4, 38), (14, 40)): p.put(p.ell(c + x, y, 2.4, 2.4, .5, 1.6), 'c8fff0', glow=1)
p.put(p.line([(c - 14, 9), (c, 13), (c + 14, 9)], 2.4, .9, 1.6), '4a8a88', weave()); fin('gq_ghostcape', p)
p = D(58, 54); c = 29; p.put(p.poly([(c - 6, 3), (c - 20, 2), (c - 28, 14), (c - 24, 30), (c - 17, 50), (c, 53), (c + 17, 50), (c + 24, 30), (c + 28, 14), (c + 20, 2), (c + 6, 3)], 1.2, .2, 7), '1a3a48', scales(4, .7))
p.put(p.poly([(c - 4, 8), (c + 4, 8), (c + 8, 52), (c - 8, 52)], .3, 1.7, 2), '0a1a24', folds(4, .4))
for i in range(6): p.put(p.line([(c - 24 + i * 9.6, 50), (c - 23 + i * 9.6, 54)], .8, .4, 1.6), '5affe0', glow=1)
p.put(p.cap(c - 6, 6, c + 6, 6, 2.2, .9, 2.4), 'd8a83a'); p.put(p.ell(c, 6, 2, 2, .6, 3), '6af0ff', glow=1); fin('gq_drownmantle', p)

# ═══ РУКИ ═══
def h1(p, x, q): glove(p, x, q, '3a2a24', grain(.3), 0); p.put(p.cap(x - 7, 9, x + 7, 9, 2, .7, 1.4), '8a6a34'); p.put(p.line([(x + q, 34), (x + q, 40), (x + q * 6, 44), (x + q * 9, 40)], 1.6, .9, 1.6), 'c8ccd4', spec=1.4)
fin('gq_hookhand', pair(h1))
def h2(p, x, q):
    p.put(p.cap(x, 7, x, 30, 7.6, 1.2, .2, 5.8), 'c8b080')
    for i in range(10): p.put(p.line([(x - 7.4, 7 + i * 2.4), (x + 7, 8.6 + i * 2.4)], 1, .6, 1.4), 'a8905c' if i % 2 else 'd8c090')
    p.put(p.ell(x + q, 34, 6, 5.4, 1, .2), 'c89a78')
fin('gq_ropewraps', pair(h2))
def h3(p, x, q):
    glove(p, x, q, 'c8584a', scales(3, .6), 1)
    for i in range(3): p.put(p.line([(x - 6 + i * 6, 12), (x - 7 + i * 6, 6), (x - 9 + i * 6, 2)], 1.2, .6, 1.8), 'f08a7a')
fin('gq_coralgaunt', pair(h3))
def h4(p, x, q):
    p.put(p.cap(x, 6, x, 24, 7.6, 1.2, .2, 6.4), 'c8403a', belly(3, .5)); p.put(p.ell(x, 30, 8, 6, 1.3, .5), 'd84a40')
    p.put(p.poly([(x - 8, 32), (x - 9, 42), (x - 3, 44), (x - 2, 36)], 1, .9, 2), 'e85a4a'); p.put(p.poly([(x + 8, 32), (x + 7, 40), (x + 2, 42), (x + 2, 35)], 1, .9, 2), 'e85a4a')
fin('gq_crabclaws', pair(h4))
def h5(p, x, q): glove(p, x, q, '2a2420', grain(.5), 1); p.put(p.cap(x - 7, 9, x + 7, 9, 2, .7, 1.4), '4a3a2c'); p.put(p.ell(x - 2, 30, 2, 1.4, .3, 1.6), '4a4040')
fin('gq_tarmitts', pair(h5))
def h6(p, x, q):
    p.put(p.cap(x, 12, x, 26, 6.6, 1, .2, 5.4), 'c8b8d8'); p.put(p.ell(x + q, 32, 6, 5.4, 1, .2), 'e8c0a0')
    for y in (14, 19, 24): pearlrow(p, [(x - 6 + i * 3, y) for i in range(5)], 1.3)
fin('gq_pearlcuffs', pair(h6))
def h7(p, x, q): glove(p, x, q, '5a6068', grain(.3), 1); p.put(p.line([(x - 6, 10), (x + 6, 16)], 1, .5, 1.6), 'b8c0c8'); fang(p, x - q * 4, 20, x - q * 9, 16, 1.4, 1.8, 'f4ecdc')
fin('gq_sharkgloves', pair(h7))
def h8(p, x, q):
    glove(p, x, q, '2c1a3a', grain(.3), 0)
    for i in range(4): tent(p, [(x - 4.6 + i * 3.3, 33), (x - 5 + i * 3.6, 39), (x - 4 + i * 3.4, 45)], 1.8, '6a3a9a')
    p.put(p.ell(x, 16, 2.4, 2.4, .6, 2), 'd080ff', glow=1)
fin('gq_inkgloves', pair(h8))
def h9(p, x, q):
    glove(p, x, q, 'c8902a', flat, 1)
    for y in (8, 14, 20): p.put(p.cap(x - 8, y, x + 8, y, 1.4, .7, 1.4), 'e8b84a', spec=1.3)
    p.put(p.ell(x, 28, 2.4, 2.4, .5, 2), '3a8aa0', glow=1)
fin('gq_brassgaunt', pair(h9))
def h10(p, x, q):
    glove(p, x, q, '1a1e2e', folds(4, .3), 1); p.put(p.poly([(x - 9, 4), (x + 9, 4), (x + 7, 14), (x, 18), (x - 7, 14)], .9, 1.6, 3), '2a3048')
    p.put(p.line([(x - 2, 6), (x + 2, 10), (x - 1, 12), (x + 2, 16)], .9, .4, 2.4), 'c8e8ff', glow=1)
fin('gq_stormgrip', pair(h10))

# ═══ НОГИ ═══
def l1(p, x, q): boot(p, x, q, '2a1e18', grain(.3), 2); p.put(p.cap(x - 9, 4, x + 9, 4, 3, .9, 1.2), '3a2a20'); p.put(p.ell(x, 24, 2.4, 2, .6, 1.6), 'e8b84a', spec=1.3)
fin('gq_seaboots', pair(l1, 58))
def l2(p, x, q): boot(p, x, q, '4a4e58', flat, 5); [p.put(p.cap(x - 7.4, y, x + 7.4, y, 1.6, .7, 1.4), 'c8902a', spec=1.3) for y in (8, 18, 28)]
fin('gq_divingboots', pair(l2, 58))
def l3(p, x, q):
    p.put(p.cap(x, 5, x, 30, 7, 1.2, .2, 5.8), '2f5a34', folds(3, .6))
    for i in range(5): p.put(p.line([(x - 7, 7 + i * 5), (x + 7, 10 + i * 5)], 1.3, .7, 1.4), '4a8a44')
    p.put(p.cap(x, 34, x + q * 8, 36, 5.6, 1.2, .4, 4.4), '3a2a20')
fin('gq_kelpwraps', pair(l3, 58))
def l4(p, x, q): boot(p, x, q, '5a6068', grain(.3)); fang(p, x + q * 7, 14, x + q * 12, 9, 1.6, 1.5, 'f4ecdc'); p.put(p.cap(x - 6, 29, x + 6, 29, 1.5, .7, 1.4), '2a2a30')
fin('gq_sharkboots', pair(l4, 58))
def l5(p, x, q):
    boot(p, x, q, 'b04a40', scales(3, .5))
    for i in range(3): p.put(p.line([(x - 5 + i * 5, 10), (x - 6 + i * 5, 4), (x - 8 + i * 5, 0)], 1.2, .6, 1.8), 'f08a7a')
fin('gq_coralshins', pair(l5, 58))
def l6(p, x, q):
    p.put(p.cap(x, 26, x, 30, 6, .8, .2, 5.4), 'e8c0a0'); p.put(p.cap(x, 34, x + q * 8, 36, 5.6, .8, .4, 4.4), 'e8c0a0'); p.put(p.cap(x - 5, 40.6, x + q * 11, 40.6, 1.7, .5, .5), 'c8a87a')
    for y in (28, 34): shell(p, x + q * 2, y, .8, 'f0dcc8', 1.8)
    p.put(p.line([(x - 6, 30), (x, 24), (x + 6, 30)], .9, .5, 1.6), 'c8a87a')
fin('gq_sandals', pair(l6, 58))
def l7(p, x, q): boot(p, x, q, '1a5a78', waves(4, .6)); p.put(p.cap(x - 7, 6, x + 7, 6, 2, .8, 1.4), 'a8f0ff', glow=1); p.put(p.ell(x, 18, 2.4, 2.4, .6, 2.2), '6af0ff', glow=1)
fin('gq_tidegreaves', pair(l7, 58))
def l8(p, x, q): boot(p, x, q, '1a3a48', scales(4, .7)); p.put(p.poly([(x - 7, 2), (x + 7, 2), (x + 6, 12), (x, 17), (x - 6, 12)], 1, 1.6, 3), 'd8a83a', spec=1.1); p.put(p.ell(x, 8, 2.6, 2.6, .7, 2.6), '6af0ff', glow=1)
fin('gq_drownboots', pair(l8, 58))

# ═══ АМУЛЕТЫ ═══
c = 15
p = Q(); p.put(p.ell(c, 18, 12, 12, 1.2, .3), 'c8902a', spec=1.3); p.put(p.ell(c, 18, 9.4, 9.4, .5, 1.4), 'f0e8d8'); p.put(p.poly([(c, 10), (c + 2, 18), (c, 26), (c - 2, 18)], .5, 2, 1), 'c83a3a'); p.put(p.poly([(c - 8, 18), (c, 16.6), (c + 8, 18), (c, 19.4)], .4, 1.9, 1), '3a3a48'); p.put(p.ell(c, 5, 3, 3, .7, 1), 'c8902a'); pend('gq_compass', p)
p = Q(); p.put(p.ell(c, 18, 11, 11, 1.2, .3), 'e8b84a', spec=1.3); p.put(p.ell(c, 18, 8, 8, .5, 1.3), 'c8902a'); p.put(p.ell(c, 17, 3.4, 3.6, .5, 1.8), 'e8b84a'); p.put(p.poly([(c - 3, 22), (c + 3, 22), (c, 25)], .4, 1.8, 1), 'e8b84a'); p.put(p.ell(c, 6, 2.4, 2.4, .6, 1), 'a87020'); pend('gq_doubloon', p, '5a3a20')
p = Q(26, 30); c = 13; p.put(p.poly([(c - 6, 6), (c + 6, 6), (c + 4, 12), (c - 4, 12)], .7, .8, 1.4), 'd8dce4', spec=1.3); p.put(p.ell(c, 19, 8, 8, 1.2, .6), '1a1a28', spec=1.6); p.dot(c - 3, 15, 'ffffff'); p.dot(c - 2, 15, 'c8c0e0'); p.dot(c - 3, 16, 'c8c0e0'); pend('gq_blackpearl', p, 'c8c8d4')
p = Q(30, 38); c = 15; anchor(p, c, 20, 1.5, 'c8ccd4', .6); pend('gq_anchorcharm', p, '8a8a94')
p = Q(24, 34); c = 12; p.put(p.poly([(c - 8, 4), (c + 8, 4), (c + 5, 14), (c + 1, 32), (c - 1, 32), (c - 5, 14)], 1.2, .4, 3), 'f4ecdc', spec=1.2); p.put(p.line([(c - 6, 6), (c + 6, 6)], .8, .4, 1.8), 'c8b8a0'); pend('gq_sharktooth', p, '5a4a3a')
p = Q(32, 30); c = 16; shell(p, c, 16, 2.3, 'f0d0c0', .5); p.put(p.ell(c, 6, 2.4, 2.4, .6, 1), 'c8a87a'); p.put(p.ell(c, 20, 2, 2, .5, 2.6), 'ffd0f0', glow=1); pend('gq_seashell', p, '6a8a9a')
p = Q(24, 38); c = 12; p.put(p.cap(c, 4, c, 9, 2.2, .7, 1), 'a8703a'); p.put(p.cap(c, 9, c, 14, 3, .8, .6), '6ab8a8'); p.put(p.ell(c, 24, 8, 11, 1.2, .4), '6ab8a8', spec=1.4); p.put(p.poly([(c - 4, 18), (c + 4, 18), (c + 4, 30), (c - 4, 30)], .4, 1.4, 1), 'f0e8d0'); p.put(p.line([(c - 2, 21), (c + 2, 21)], .4, .2, 1.8), '8a6a4a'); p.put(p.line([(c - 2, 24), (c + 2, 24)], .4, .2, 1.8), '8a6a4a'); pend('gq_bottle', p, '5a4a3a')
p = Q(34, 24); c = 17; p.put(p.cap(c - 13, 12, c + 13, 12, 3.6, 1, .4, 2.4), 'c8902a', spec=1.3); p.put(p.cap(c - 13, 12, c - 5, 12, 3.8, .6, 1.1), 'e8b84a'); p.put(p.ell(c - 14, 12, 1.6, 3.4, .5, 1.4), '6ab8d8', glow=1); p.put(p.cap(c + 2, 12, c + 13, 12, 3.2, .4, 1.2), '4a3020', grain(.3)); pend('gq_spyglass', p, '3a2a1a')
p = Q(30, 30); c = 15; p.put(p.ell(c, 16, 11, 9, 1.2, .3), '3a1a52', scales(3, .4)); p.put(p.ell(c, 16, 7, 6, .5, 1.4), 'e8c040', glow=1); p.put(p.ell(c, 16, 1.6, 5, .3, 2), '120818'); pend('gq_krakeneye', p, '3a1a52')
p = Q(32, 32); c = 16
for i in range(5): a = -math.pi / 2 + i * 2 * math.pi / 5; p.put(p.cap(c, 17, c + math.cos(a) * 13, 17 + math.sin(a) * 13, 3.6, 1, .4, 1.4), 'f08a5a', lambda x, y: .4 * (N0[(y.astype(int) * 3) % 64, (x.astype(int) * 3) % 64] > .6))
p.put(p.ell(c, 17, 3, 3, .8, 1.4), 'ffb08a'); pend('gq_starfish', p, '6a8a9a')
p = Q(22, 36); c = 11; p.put(p.poly([(c - 5, 34), (c + 5, 34), (c + 3, 14), (c - 3, 14)], 1, .4, 2), 'f0e8e0', lambda x, y: .5 * ((y.astype(int) // 4) % 2)); p.put(p.poly([(c - 4, 14), (c + 4, 14), (c + 4, 8), (c - 4, 8)], .6, 1, 1), 'ffe08a', glow=1); p.put(p.poly([(c - 5, 8), (c + 5, 8), (c, 3)], .8, .8, 1), 'c83a3a'); pend('gq_lighthouse', p, '5a4a3a')
p = Q(); c = 15; p.put(p.ell(c, 18, 11, 11, 1.2, .3), 'c8ccd4', spec=1.3); p.put(p.ell(c, 16, 5, 5, .6, 1.4), 'f0f0e8'); p.put(p.ell(c - 2, 15, 1.3, 1.4, .2, 2), '1a1a20'); p.put(p.ell(c + 2, 15, 1.3, 1.4, .2, 2), '1a1a20'); p.put(p.cap(c - 5, 23, c + 5, 27, .9, .4, 1.6), 'f0f0e8'); p.put(p.cap(c + 5, 23, c - 5, 27, .9, .4, 1.6), 'f0f0e8'); p.put(p.ell(c, 5, 2.4, 2.4, .6, 1), '8a8a94'); pend('gq_skullcoin', p, '4a4a54')
p = Q(28, 34); c = 14; p.put(p.poly([(c, 4), (c + 9, 14), (c + 7, 26), (c, 32), (c - 7, 26), (c - 9, 14)], 1.2, .3, 4), '3ad0c0', scales(3, .6), spec=1.3); p.put(p.ell(c, 18, 3, 4, .6, 1.6), 'c8fff8', glow=1); pend('gq_mermaid', p, '6ab8c8')
p = Q(30, 34); c = 15; p.put(p.poly([(c - 10, 28), (c - 8, 12), (c - 4, 18), (c, 6), (c + 4, 18), (c + 8, 12), (c + 10, 28)], 1.2, .4, 3), 'd8a83a', spec=1.2); p.put(p.line([(c - 10, 28), (c - 2, 24), (c + 6, 31)], .9, .4, 1.8), '1a1a20'); p.put(p.ell(c, 22, 2.4, 2.4, .6, 2), '6af0ff', glow=1); pend('gq_crownshard', p, '2a6a6a')

# ─── запись ───
js = ['// Морская одежда четвёртой земли. Рисует tools/sea_gear.py, формат как у serpents_gear_art.js; gl — светящиеся тона', 'export const SEA_GEAR_ART = {']; sheet = Image.new('RGB', (10 * 186, math.ceil(len(OUT) / 10) * 180), (26, 30, 38))
for n, (k, (p, (A, m, G))) in enumerate(OUT.items()):
    e, Bm = enc(A, m, G); js.append(f"  {k}: {{ w: {e['w']}, h: {e['h']}, gl: '{e['gl']}', pal: '{e['pal']}', rows: '{e['rows']}' }},"); sheet.paste(Image.fromarray(Bm).resize((p.w * 3, p.h * 3), 0), (n % 10 * 186 + 3, n // 10 * 180 + 3))
js += ['}', 'export const SEA_PEND_ART = {']
for k, (p, (A, m, G)) in PEN.items(): e, _ = enc(A, m, G); js.append(f"  {k}: {{ w: {e['w']}, h: {e['h']}, ax: {p.w / 2 - e['x0']:.1f}, all: 0, pal: '{e['pal']}', rows: '{e['rows']}' }},")
open('src/game/sea_gear_art.js', 'w').write('\n'.join(js) + '\n}\n'); sheet.save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/sea_gear.png'); print(len(OUT), len(PEN))
