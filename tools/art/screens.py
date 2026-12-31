"""The mock screens, 240 by 240, and the sheets that go with them.

    python3 tools/art/screens.py OUT [name ...]
"""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

import cast
import clips
import court as K
import people
import scene as UI
from paint import C, Painter, outline, pixels, text, text_width

WHI, YEL, DIM, PNK, INK, RED = UI.WHI, UI.YEL, UI.DIM, UI.PNK, UI.INK, clips.RED
M = K.Man
SAND = (240, 212, 148, 255)
CELL, EDGE = (28, 20, 60, 255), (74, 58, 140, 255)
HIM = ('adorninho', 'hibisco')


def tiny(im, x, y, s, col=WHI, center=False):
    text(im, x, y, s, col, 'tiny', center=center)


def big(im, x, y, s, col=WHI, center=False, **kw):
    text(im, x, y, s, col, 'arcade', center=center, **kw)


def right(im, x, y, s, col=WHI, name='arcade'):
    text(im, x - text_width(s, name), y, s, col, name)


def backdrop(place='beach', dark=0.80, men=()):
    im = K.draw(place, 1.3, list(men))
    UI.shade(im, dark)
    return im


def logo(txt="Adorninho's", word='BEACH TENNIS'):
    """The title in the lettering of the other games'."""
    k = 4
    f = ImageFont.truetype(os.path.join(cast.FUGA, 'node_modules/@fontsource/lobster/files/lobster-latin-400-normal.woff'), 42 * k)
    box = f.getbbox(txt)
    w, h = (box[2] - box[0]) // k + 14, 80
    mask = Image.new('L', (w * k, h * k), 0)
    ImageDraw.Draw(mask).text((7 * k - box[0], 4 * k - box[1]), txt, font=f, fill=255)
    P = Painter(w, h)
    P.grad(0, 2, w, 46, [(0, C('#fffbd0')), (0.45, C('#ffd23a')), (0.8, C('#ff7a2a')), (1, C('#e2386a'))], mask=mask)
    letters = pixels(P, colors=16)
    fat = outline(outline(letters, 0.0), 0.0).copy()
    a, l = fat.load(), letters.load()
    for y in range(fat.height):
        for x in range(fat.width):
            if a[x, y][3] and not l[x, y][3]:
                a[x, y] = (58, 16, 56, 255)
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh.paste((30, 8, 40, 150), (0, 0), fat.getchannel('A'))
    out.alpha_composite(sh, (2, 3)), out.alpha_composite(fat)
    x = w // 2 - len(word) * 6 + 2
    for i, ch in enumerate(word):
        big(out, x + i * 12, 56, ch, WHI, shadow=(58, 16, 56, 255))
    return out


def title():
    im = K.draw('beach', 0.8, [])
    UI.shade(im, 0.34)
    lg = logo()
    band = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(band).rectangle([22, 60, 218, 75], fill=(26, 12, 48, 215))
    im.alpha_composite(band), im.alpha_composite(lg, (120 - lg.width // 2, 8))
    UI.panel(im, 66, 86, 124, 126)
    for i, w in enumerate(('PLAY', 'PRACTICE', 'STORY', 'TIPS', 'BEST RUNS', 'ALBUM 0/20', 'SHARE')):
        big(im, 86, 94 + i * 14, w, YEL if i == 0 else WHI)
    big(im, 74, 94, '>', YEL)
    tiny(im, 128, 199, 'adorninho.com', DIM, True)
    K.lay(im, cast.frame(*HIM, 'forehand', 1, 'e'), 36 - 56, 214 - cast.FEET)
    K.lay(im, K.ball(1), 60, 156)
    K.lay(im, cast.frame('menina', 'hibisco', 'stand', 0, 'sw'), 214 - 56, 216 - cast.FEET)
    UI.legend(im, [(['yellow', 'green'], 'CHOOSE'), (['blue'], 'OK')])
    return im


def head(who, fit, w=24, h=23):
    im = cast.frame(who, fit, 'stand', 0, 'se')
    # the head alone: whatever is over the shoulders, about the middle
    cx, base = 58, cast.FEET - 26
    top = im.crop((cx - 12, 0, cx + 12, base)).getchannel('A').getbbox()[1]
    return im.crop((cx - w // 2, max(0, top - 1), cx - w // 2 + w, max(0, top - 1) + h))


STATS = ('PACE', 'SMASH', 'TOUCH', 'REACH', 'SERVE')
TONE = ((255, 90, 80), (255, 150, 60), (255, 210, 58), (150, 220, 80), (60, 210, 130))
LINES = {'menina': 'FIRST TO EVERY DROP', 'tranca': 'YOU WILL NOT SEE THE CURTA', 'vovo': 'SEVENTY YEARS OF SOFT HANDS', 'nina': 'DIVES FOR FUN'}


def bars(im, x, y, st, step=11, w=9):
    d = ImageDraw.Draw(im)
    for i, (n, v) in enumerate(zip(STATS, st)):
        tiny(im, x, y + i * step, n, DIM)
        for k in range(5):
            d.rectangle([x + 30 + k * (w + 1), y + i * step, x + 29 + k * (w + 1) + w, y + 4 + i * step], fill=(TONE[v - 1] if k < v else (62, 48, 108)) + (255,))


def partner(sel='menina'):
    im = backdrop()
    big(im, 120, 7, 'PICK A PARTNER', YEL, True)
    d = ImageDraw.Draw(im)
    for i, p in enumerate(people.ORDER + ['?']):
        x, y = 6 + i % 8 * 28, 20 + i // 8 * 27
        d.rectangle([x, y, x + 25, y + 24], fill=(226, 190, 126, 255) if p != '?' else CELL, outline=YEL if p == sel else EDGE)
        if p == '?':
            big(im, x + 13, y + 9, '?', (106, 90, 184, 255), True)
        else:
            im.alpha_composite(head(p, 'hibisco', 24, 23), (x + 1, y + 1))
        if p == sel:
            d.rectangle([x - 1, y - 1, x + 26, y + 25], outline=YEL)
    n, _, st, _, _ = people.PEOPLE[sel]
    UI.panel(im, 6, 130, 228, 90)
    d.rectangle([10, 134, 79, 215], fill=(236, 206, 142, 255))
    im.alpha_composite(cast.frame(sel, 'hibisco', 'celebrate', 2, 's').crop((22, 0, 92, 81)), (10, 135))
    big(im, 88, 136, n), tiny(im, 88, 147, LINES[sel], PNK), bars(im, 88, 158, st, 11, 13)
    for k, w in enumerate(('GOOD AT', 'CLOSING', 'THE NET', '', 'SHOUTS', 'EARLY')):
        tiny(im, 194, 158 + k * 8, w, DIM if k == 0 else WHI)
    UI.legend(im, [(['yellow', 'green'], 'CHOOSE'), (['blue'], 'OK')])
    return im


def outfit(sel='hibisco'):
    im = backdrop()
    big(im, 120, 7, 'PICK YOUR OUTFIT', YEL, True)
    d = ImageDraw.Draw(im)
    for i, (k, o) in enumerate(cast.OUTFITS.items()):
        x, y = 8 + i % 3 * 48, 22 + i // 3 * 84
        d.rectangle([x, y, x + 44, y + 79], fill=(236, 206, 142, 255), outline=YEL if k == sel else EDGE)
        d.rectangle([x + 1, y + 69, x + 43, y + 78], fill=(44, 32, 92, 255) if k == sel else CELL)
        im.alpha_composite(cast.frame('adorninho', k, 'stand', 0, 'se').crop((34, 17, 77, 84)), (x + 1, y + 2))
        tiny(im, x + 23, y + 72, o['name'], YEL if k == sel else DIM, True)
    UI.panel(im, 154, 22, 80, 163)
    d.rectangle([158, 26, 229, 110], fill=(236, 206, 142, 255))
    im.alpha_composite(cast.frame('menina', sel, 'ready', 0, 's').crop((34, 14, 84, 84)), (178, 28))
    im.alpha_composite(cast.frame('adorninho', sel, 'ready', 0, 's').crop((32, 12, 82, 84)), (154, 36))
    big(im, 194, 118, 'HIBISCO', WHI, True)
    tiny(im, 194, 132, 'YOUR PARTNER', DIM, True), tiny(im, 194, 141, 'WEARS IT TOO', DIM, True)
    for i, (n, c) in enumerate((('RACKET', (255, 63, 142)), ('VISOR', (255, 255, 255)), ('TOP', (255, 63, 142)))):
        d.rectangle([162, 153 + i * 9, 167, 158 + i * 9], fill=c + (255,)), tiny(im, 172, 153 + i * 9, n)
    tiny(im, 120, 200, 'PICK THE ONE YOU LIKE: THEY ALL PLAY THE SAME', PNK, True)
    UI.legend(im, [(['yellow', 'green'], 'CHOOSE'), (['blue'], 'OK')])
    return im


RUNGS = [('PRO', 'jamanta', 'sol', 'caju', 'THE FINAL'), ('A', 'canhota', 'mestre', 'limao', 'ARENA'), ('B', 'violao', 'profa', 'acai', 'ARENA'), ('C', 'tranca', 'nina', 'mar', 'BEACH'), ('D', 'picole', 'vovo', 'caju', 'BEACH')]
CLASS = {'PRO': '#ffc830', 'A': '#ff5a5a', 'B': '#a04ae8', 'C': '#1fb7b0', 'D': '#5a9af0'}


def ladder(at=2):
    """Up the classes, one pair to a rung. at: the rung he is on, from the top."""
    im = backdrop(dark=0.84)
    big(im, 120, 6, 'CLASS %s' % RUNGS[at][0], YEL, True)
    d = ImageDraw.Draw(im)
    d.rectangle([24, 24, 25, 206], fill=(120, 104, 190, 255)), d.rectangle([42, 24, 43, 206], fill=(120, 104, 190, 255))
    for i, (c, a, b, fit, where) in enumerate(RUNGS):
        y, on, won = 20 + i * 38, i == at, i > at
        d.rectangle([54, y, 233, y + 34], fill=(44, 32, 92, 255) if on else CELL, outline=YEL if on else EDGE)
        d.rectangle([18, y + 6, 49, y + 28], fill=C(CLASS[c]) if i >= at else (52, 42, 96, 255), outline=INK)
        big(im, 34, y + 14, c, WHI if i >= at else DIM, True)
        fit = 'limao' if a == 'picole' else fit
        for k, p in enumerate((a, b)):
            d.rectangle([58 + k * 28, y + 4, 83 + k * 28, y + 30], fill=(226, 190, 126, 255) if i >= at else (40, 30, 84, 255))
            if i >= at:
                im.alpha_composite(head({'picole': 'vendedor'}.get(p, p), fit, 24, 24), (59 + k * 28, y + 6))
            else:
                big(im, 71 + k * 28, y + 14, '?', (106, 90, 184, 255), True)
        nm = [people.PEOPLE[{'picole': 'vendedor'}.get(p, p)][0] for p in (a, b)]
        tiny(im, 120, y + 6, '%s + %s' % tuple(nm) if i >= at else '? + ?', WHI if on else DIM)
        tiny(im, 120, y + 15, where, PNK if on else DIM)
        tiny(im, 120, y + 24, 'BEST OF %s GAMES' % ('FIVE' if c == 'PRO' else 'THREE') if not won else ('WON 2-0', 'WON 2-1')[i % 2], YEL if on else (90, 220, 160, 255) if won else DIM)
    big(im, 6, 20 + at * 38 + 14, '>', YEL)
    UI.legend(im, [(['blue'], 'PLAY'), (['yellow'], 'CHANGE PARTNER')])
    return im


US, THEM, PLUM, LIME = clips.US, clips.THEM, clips.PLUM, clips.LIME


def still(clip, t):
    return lambda: clips.paint(clips.CLIPS[clip](), t, bar=False)


def serving():
    """Behind the line: the dots are where it would go."""
    p = clips.CLIPS['point']()
    men, b, *_ = p.state(1.0)
    im = K.draw('beach', 2.0, men, b, 3, men[0])
    d = ImageDraw.Draw(im)
    s = p.shots[0]
    for i in range(1, 12):
        q = i / 11
        x, y = K.view(s.x + (-2.2 - s.x) * q, s.d + (13.4 - s.d) * q, s.z + (0.2 - s.z) * q + 4 * 0.75 * q * (1 - q))
        d.rectangle([x - 1, y - 1, x + 2, y + 2], fill=INK), d.rectangle([x, y, x + 1, y + 1], fill=YEL)
    K.ring(im, -2.2, 13.4, 0.8, YEL)
    x, y = K.view(men[0].x, men[0].d)
    x, y = int(x), int(y)
    d.rectangle([x - 17, y + 5, x + 17, y + 9], fill=INK), d.rectangle([x - 16, y + 6, x + 16, y + 8], fill=(74, 58, 120, 255)), d.rectangle([x - 16, y + 6, x + 8, y + 8], fill=(60, 210, 130, 255))
    d.rectangle([x + 5, y + 5, x + 10, y + 9], outline=WHI)
    clips.scorebug(im, (US, THEM, (0, 0), ('15', '0'), 0))
    return im


def tips():
    p = clips.CLIPS['point']()
    men, b, tr, pf, dn = p.state(7.45)
    im = K.draw('beach', 2, men, b, 2, men[0], tr, p.marks(7.45), pf, dn)
    UI.panel(im, 3, 3, 234, 46, 240)
    big(im, 120, 8, 'THE SMASH', YEL, True)
    tiny(im, 120, 21, 'A RED RING IS A HIGH BALL. GET UNDER IT', WHI, True), tiny(im, 120, 31, 'AND PRESS POWER TO HIT DOWN ON IT.', WHI, True)
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).rectangle([0, 200, 239, 239], fill=(10, 6, 24, 215))
    im.alpha_composite(lay)
    d = ImageDraw.Draw(im)
    d.ellipse([20, 203, 38, 221], fill=(24, 48, 104, 255), outline=(90, 140, 230, 255)), d.ellipse([28, 204, 37, 213], fill=UI.CHIP['blue'])
    for i, (c, w) in enumerate((('yellow', 'TOUCH'), ('green', 'POWER'))):
        on = c == 'green'
        d.rectangle([52 + i * 88, 207, 132 + i * 88, 219], fill=UI.CHIP[c] if on else tuple(int(v * 0.4) for v in UI.CHIP[c][:3]) + (255,), outline=WHI if on else (90, 80, 120, 255))
        tiny(im, 92 + i * 88, 211, w, WHI if on else DIM, True)
    UI.legend(im, [(['yellow', 'green'], '5 OF 10'), (['blue'], 'BACK')])
    return im


def cup(im, x, y):
    P = Painter(34, 40)
    g = [(0, C('#fff4b0')), (0.5, C('#ffc830')), (1, C('#b06a10'))]
    for sg in (1, -1):
        P.line([(17 + sg * 8, 5), (17 + sg * 14, 6), (17 + sg * 13, 14), (17 + sg * 7, 18)], C('#d89018'), 2.2)
    P.gpoly([(7, 2), (27, 2), (25.4, 14), (20, 21), (14, 21), (8.6, 14)], g, horizontal=True)
    P.grad(15.4, 21, 18.6, 29, g, horizontal=True)
    P.rr((9, 29, 25, 33), 1.4, C('#e0a020')), P.rr((6.6, 33, 27.4, 38), 1.4, C('#5a3018'))
    P.ell((14, 6.4, 20, 12.4), C('#ffe23a')), P.ell((16.6, 7, 20, 12), C('#ff7a1a'))
    im.alpha_composite(K.pop(pixels(P, colors=14)), (x - 17, y - 20))


def faces(im, x, y, a, b, fit):
    d = ImageDraw.Draw(im)
    for k, p in enumerate((a, b)):
        d.rectangle([x + k * 27, y, x + 25 + k * 27, y + 25], fill=(226, 190, 126, 255), outline=EDGE)
        im.alpha_composite(head(p, fit, 24, 24), (x + 1 + k * 27, y + 1))


def won():
    men = [M(*HIM, 0.9, 1.6, 'celebrate', 2, 's', 0.2), M('menina', 'hibisco', -1.0, 1.6, 'celebrate', 4, 's', 0.1)]
    im = K.draw('arena', 2.2, men)
    UI.panel(im, 18, 6, 204, 118, 244)
    big(im, 120, 12, 'MATCH WON', YEL, True)
    faces(im, 28, 26, 'adorninho', 'menina', 'hibisco'), faces(im, 160, 26, 'violao', 'profa', 'acai')
    big(im, 120, 32, '2-1', WHI, True, scale=2)
    for i, (n, v) in enumerate((('GAMES  2 X 1000', '2000'), ('WINNERS  5 X 300', '1500'), ('LONGEST RALLY  14 X 50', '700'), ('DECIDING POINT', '1000'), ('ALL TOGETHER', '5200'))):
        y = 62 + i * 10 + (i > 3) * 2
        tiny(im, 34, y, n, DIM), right(im, 206, y, v, WHI, 'tiny')
    ImageDraw.Draw(im).line([(34, 101), (206, 101)], fill=EDGE)
    UI.legend(im, [(['blue'], 'UP TO CLASS A'), (['yellow'], 'SHARE')])
    return im


def over():
    men = [M(*HIM, 0.9, 5.4, 'sad', 0, 'se'), M('menina', 'hibisco', -1.1, 5.4, 'sad', 1, 's'), M('canhota', 'limao', -1.4, 11.4, 'celebrate', 2, 's', 0.2), M('mestre', 'limao', 1.4, 11.4, 'celebrate', 4, 's', 0.1)]
    im = K.draw('beach', 2.2, men, (2.7, 5.2, 0.1), 2, mood='sunset')
    UI.panel(im, 18, 164, 204, 56, 244)
    big(im, 120, 170, 'GAME OVER', YEL, True, scale=2)
    tiny(im, 120, 193, 'YOU REACHED CLASS A', PNK, True), big(im, 120, 205, 'SCORE 018450', WHI, True)
    UI.legend(im, [(['blue'], 'NEW RUN'), (['yellow'], 'SHARE')])
    return im


def badge(im, x, y, c):
    ImageDraw.Draw(im).rounded_rectangle([x, y, x + (22 if c == 'PRO' else 14), y + 11], 3, fill=C(CLASS[c]), outline=INK)
    big(im, x + (12 if c == 'PRO' else 8), y + 3, c, WHI, True) if c != 'PRO' else tiny(im, x + 12, y + 4, c, INK, True)


def runs():
    im = backdrop()
    big(im, 120, 12, 'BEST RUNS', YEL, True)
    rows = [('RUY', 52300, 'PRO', 'CHAMPION'), ('BIA', 47150, 'PRO', 'CHAMPION'), ('ADO', 36800, 'PRO', 'FINAL'), ('RUY', 31200, 'PRO', 'FINAL'), ('ZEH', 24650, 'A', 'CLASS A'), ('LIA', 18450, 'A', 'CLASS A'), ('RUY', 12900, 'B', 'CLASS B'),
            ('TOM', 9150, 'B', 'CLASS B'), ('BIA', 5200, 'C', 'CLASS C'), ('ADO', 2100, 'D', 'CLASS D')]
    for i, (n, s, c, r) in enumerate(rows):
        y, col = 34 + i * 18, YEL if i == 0 else WHI if i < 3 else DIM
        right(im, 30, y, str(i + 1), col), big(im, 38, y, n, col), big(im, 74, y, '%06d' % s, col), badge(im, 134, y - 3, c), tiny(im, 164, y + 1, r, col)
    UI.legend(im, [(['yellow'], 'SHARE'), (['blue'], 'BACK')])
    return im


def initials():
    im = backdrop('final', 0.70)
    big(im, 120, 30, 'CHAMPIONS OF THE SAND', YEL, True), cup(im, 120, 62), big(im, 120, 90, 'SCORE 052300', WHI, True)
    for i, ch in enumerate('RUY'):
        big(im, 80 + i * 40, 122, ch, WHI if i < 2 else YEL, True, scale=3)
    big(im, 160, 108, '^', YEL, True), big(im, 160, 154, 'v', YEL, True)
    UI.legend(im, [(['yellow', 'green'], 'LETTER'), (['blue'], 'OK')])
    return im


def postcard():
    out = Image.new('RGBA', (240, 240), (24, 16, 48, 255))
    d = ImageDraw.Draw(out)
    d.rectangle([8, 26, 231, 212], fill=(255, 250, 236, 255), outline=INK)
    p = clips.CLIPS['point']()
    men, b, tr, pf, dn = p.state(7.94)
    out.paste(K.draw('beach', 2, men, b, 2, None, tr, (), pf, dn).crop((13, 22, 227, 148)), (13, 31))
    big(out, 120, 38, 'WISH YOU WERE HERE', WHI, True, shadow=INK)
    ink, hot = (70, 40, 90, 255), (210, 40, 70, 255)
    faces(out, 16, 164, 'adorninho', 'menina', 'hibisco')
    big(out, 76, 164, 'RUY', ink), big(out, 76, 176, '52,300', hot), tiny(out, 76, 188, 'WITH BIA', ink)
    for i, (c, s) in enumerate((('D', '2-0'), ('C', '2-1'), ('B', '2-1'), ('A', '2-0'), ('PRO', '3-2'))):
        x = 134 + i * 18
        badge(out, x, 164, c), tiny(out, x + (12 if c == 'PRO' else 8), 179, s, ink, True)
    tiny(out, 180, 190, 'CHAMPIONS', hot, True), tiny(out, 180, 200, 'adorninho.com', ink, True)
    big(out, 120, 11, 'SHARE YOUR RUN', YEL, True)
    UI.legend(out, [(['blue'], 'SHARE'), (['yellow'], 'COPY TEXT'), (['green'], 'CLOSE')])
    return out


STICKERS = [('ace', 'FIRST ACE', ''), ('fish', 'PEIXINHO', 'WIN A POINT YOU SAVED WITH A DIVE'), ('hook', 'GANCHO', ''), ('smash', 'FROM THE SKY', ''), ('curta', 'CURTA', ''),
            ('cord', 'THANKS, NET', ''), ('rally', 'TWENTY HITS', ''), ('forty', 'ALL OR NOTHING', ''), ('love', 'LOVE GAME', ''), ('leave', 'DEIXA!', ''),
            ('C', 'CLASS C', ''), ('B', 'CLASS B', ''), ('A', 'CLASS A', ''), ('PRO', 'PRO', ''), ('cup', 'CHAMPIONS', ''),
            ('friends', 'EVERYBODY PLAYS', ''), ('vero', 'VERONICA', ''), ('q', '?', ''), ('q', '?', ''), ('q', '?', '')]
GOT = {'ace', 'fish', 'hook', 'smash', 'cord', 'forty', 'leave', 'C', 'B', 'friends', 'love'}
TOPS = {'ace': ('#2c84e4', '#a8dcf8'), 'fish': ('#c07a20', '#ffe09a'), 'hook': ('#101040', '#6a3aa8'), 'smash': ('#d8243c', '#ff9a58'), 'cord': ('#1a3a8c', '#5a8af0'), 'forty': ('#4a3a98', '#a89af0'), 'leave': ('#0c7a5c', '#8ae0a0'),
        'C': ('#0c7a78', '#7ae0d8'), 'B': ('#4a1a8a', '#c08af0'), 'love': ('#a0408c', '#ff9ad0'), 'friends': ('#0c7a9c', '#8ce8e0')}


def sticker(k):
    top = TOPS.get(k, ('#2c84e4', '#a8dcf8'))
    P = Painter(32, 32)
    P.grad(0, 0, 32, 32, [(0, C(top[0])), (1, C(top[1]))]), P.grad(0, 26, 32, 32, [(0, C('#fbe4a8')), (1, C('#e0b470'))])
    f = pixels(P, colors=14)

    def him(anim, i, way, x=0, y=0, who='adorninho', fit='hibisco'):
        K.lay(f, cast.frame(who, fit, anim, i, way), 16 - 56 + x, 31 - cast.FEET + y)

    def b(x, y, i=1):
        K.lay(f, K.ball(i), x, y)
    if k == 'ace':
        him('serve', 4, 's', 3, 18), b(5, 0)
    elif k == 'fish':
        him('dive', 2, 'e', -10, -1), b(22, 11)
    elif k == 'hook':
        him('gancho', 2, 's', 6, 18), b(1, 1)
    elif k == 'smash':
        him('smash', 2, 'e', 0, 20), b(20, 0)
    elif k == 'curta':
        him('drop', 1, 'e', -5, 2), b(21, 8)
    elif k == 'cord':
        d = ImageDraw.Draw(f)
        for x in range(1, 32, 5):
            d.line([(x, 15), (x, 31)], fill=(230, 236, 255, 150))
        for y in range(19, 32, 5):
            d.line([(0, y), (31, y)], fill=(230, 236, 255, 150))
        d.rectangle([0, 12, 31, 15], fill=(31, 111, 214, 255), outline=INK), K.lay(f, K.ball(2, True), 8, 0)
    elif k == 'forty':
        big(f, 17, 6, '40', WHI, True, shadow=INK), big(f, 17, 17, '40', YEL, True, shadow=INK)
    elif k == 'love':
        big(f, 17, 6, '40', WHI, True, shadow=INK), big(f, 17, 17, '0', PNK, True, shadow=INK)
    elif k == 'leave':
        him('stand', 0, 'se', 0, 16, 'menina'), tiny(f, 16, 2, 'DEIXA!', WHI, True)
    elif k in CLASS:
        him('celebrate', 2, 's', 0, 19), badge(f, 9 if k != 'PRO' else 5, 19, k)
    elif k == 'cup':
        cup(f, 16, 16)
    elif k == 'friends':
        him('stand', 0, 's', -7, 12, 'vovo'), him('stand', 0, 's', 8, 12, 'disco')
    elif k == 'rally':
        big(f, 17, 12, '20', WHI, True, shadow=INK)
    elif k == 'vero':
        him('veronica', 1, 's', 0, 16)
    out = Image.new('RGBA', (38, 38), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    d.rounded_rectangle((0, 0, 37, 37), radius=5, fill=(26, 16, 36, 255)), d.rounded_rectangle((1, 1, 36, 36), radius=4, fill=WHI)
    out.paste(f, (3, 3))
    return out


def album(sel=1):
    im = backdrop(dark=0.86)
    big(im, 120, 6, 'ALBUM %d/20' % len(GOT), YEL, True)
    d = ImageDraw.Draw(im)
    for i, (k, n, _) in enumerate(STICKERS):
        x, y = 19 + i % 5 * 41, 19 + i // 5 * 41
        if n == '?':
            d.rectangle([x + 1, y + 1, x + 36, y + 36], fill=(28, 20, 64, 255), outline=(74, 58, 152, 255)), big(im, x + 20, y + 15, '?', (106, 90, 184, 255), True)
        elif k in GOT:
            im.alpha_composite(sticker(k), (x, y))
        else:
            st = sticker(k)
            im.paste(Image.blend(Image.new('RGBA', st.size, (42, 32, 88, 255)), st, 0.16), (x, y), st.getchannel('A'))
        if i == sel:
            d.rectangle([x - 1, y - 1, x + 38, y + 38], outline=YEL)
    big(im, 120, 186, STICKERS[sel][1], YEL, True), tiny(im, 120, 198, STICKERS[sel][2], DIM, True)
    big(im, 19, 211, 'SHARE'), right(im, 221, 211, 'BACK')
    UI.legend(im, [(['yellow', 'green'], 'CHOOSE'), (['blue'], 'SEE')])
    return im


def sideways():
    """The other way to look at it: from the side, as the soccer game does. The camera would follow the ball."""
    A = K.pitch
    cam = 118
    base = UI.draw(cam, 1.0, [], None, 0.0)
    im = Image.new('RGBA', (240, 240))
    im.paste(base)
    # clear the pitch's own lines and flags: bare sand, then this court's tape
    s = A.sand(A.LENGTH + 400)
    im.paste(s.crop((cam + 200, 0, cam + 440, s.height)), (0, A.BACK)), im.paste(A.sea(im, cam, 1.0))
    P = lambda x, y, z=0: (120 + x * 24 + (150 - y) * 0.2, y - z)      # noqa: E731
    d = ImageDraw.Draw(im)
    blue = (31, 111, 214, 255)
    for y in (98, 200):
        d.line([P(-8, y), P(8, y)], fill=blue, width=2)
    men = [('tranca', 'mar', 2.6, 118, 'ready', 0, 'w'), ('nina', 'mar', 3.2, 172, 'forehand', 1, 'w'), ('menina', 'hibisco', -3.7, 122, 'ready', 0, 'e'), ('adorninho', 'hibisco', -1.7, 176, 'smash', 2, 'e')]
    for p in men:
        x, y = P(p[2], p[3])
        K.shadow(im, x, y, 26)
    d = ImageDraw.Draw(im)
    far, near = P(0, 92), P(0, 206)
    quad = lambda k, z: (far[0] + (near[0] - far[0]) * k, far[1] + (near[1] - far[1]) * k - z)     # noqa: E731

    def mesh(k0, k1):
        for i in range(int(k0 * 24), int(k1 * 24) + 1):
            d.line([quad(i / 24, 19), quad(i / 24, 46)], fill=(34, 28, 58, 150))
        for z in range(19, 47, 5):
            d.line([quad(k0, z), quad(k1, z)], fill=(34, 28, 58, 130))
        for z in (18, 46):
            d.line([quad(k0, z), quad(k1, z)], fill=blue, width=3)
    mesh(0, 1)
    for q in (far, near):
        d.rectangle([q[0] - 2, q[1] - 48, q[0] + 2, q[1]], fill=INK), d.rectangle([q[0] - 1, q[1] - 47, q[0] + 1, q[1] - 1], fill=(214, 206, 226, 255))
    for p in sorted(men, key=lambda m: m[3]):
        x, y = P(p[2], p[3], 12 if p[4] == 'smash' else 0)
        K.lay(im, cast.frame(p[0], p[1], p[4], p[5], p[6]), round(x) - 56, round(y) - cast.FEET)
    x, y = P(-1.7, 176, 12)
    UI.marker(im, int(x), int(y) - 53, 1)
    K.lay(im, K.ball(1), x + 11, y - 68)
    clips.scorebug(im, (US, THEM, (1, 0), ('30', '30'), 0))
    return im


SCREENS = {'title': title, 'partner': partner, 'outfit': outfit, 'ladder': ladder, 'serve': serving, 'smash': still('point', 7.94), 'dive': still('save', 1.78), 'deciding': still('leave', 3.35), 'won': won, 'over': over, 'runs': runs, 'initials': initials,
           'postcard': postcard, 'tips': tips, 'album': album, 'side': sideways}


# ------------------------------------------------------------------ sheets
def sheet_moves(fit='hibisco'):
    """Every move, from behind as Adorninho plays it, and from the front as a rival does."""
    T, N = cast.TA.ANIMS, cast.TA.NAMES
    order = ['run', 'serve', 'back', ('ready', 'side'), ('forehand', 'backhand'), ('drop', 'under'), ('lob', 'block'), ('smash', 'sad'), 'gancho', 'dive', ('veronica', 'tap'), 'celebrate']
    cw, ch, half = 72, 80, 72 * 8 + 10
    out = Image.new('RGBA', (half * 2, ch * len(order) + 38), SAND)
    d = ImageDraw.Draw(out)
    d.rectangle([0, 0, out.width, 34], fill=(24, 16, 48, 255))
    ways = {'run': 6}
    n = sum(v[0] * ways.get(k, 2) for k, v in T.items())
    big(out, out.width // 2, 6, '%d MOVES, %d FRAMES A PERSON' % (len(T), n), YEL, True)
    big(out, half // 2, 21, 'OUR SIDE OF THE NET', WHI, True), big(out, half + half // 2, 21, 'THEIR SIDE OF THE NET', WHI, True)
    for r, r_ in enumerate(order):
        y = 36 + r * ch
        d.line([(0, y + ch - 1), (out.width, y + ch - 1)], fill=(214, 176, 108, 255))
        for side, (who, f, way) in enumerate((('adorninho', fit, 'n'), ('nina', 'mar', 's'))):
            k = 0
            for a in (r_ if isinstance(r_, tuple) else (r_,)):
                tiny(out, side * half + 8 + k * cw, y + 2, N[a], (120, 60, 40, 255))
                for i in range(T[a][0]):
                    K.lay(out, cast.frame(who, f, a, i, way), side * half + 8 + k * cw + cw // 2 - 56, y + ch - 4 - cast.FEET - 1)
                    k += 1
    d.line([(half, 34), (half, out.height)], fill=(180, 130, 80, 255))
    return out


def sheet_kit():
    """The things the sport is known by, close up, and the outfits."""
    out = Image.new('RGBA', (480, 250), (24, 16, 48, 255))
    d = ImageDraw.Draw(out)
    big(out, 240, 7, 'RACKETS, BALL AND OUTFITS', YEL, True)
    for i, (k, o) in enumerate(cast.OUTFITS.items()):
        x = 6 + i * 79
        d.rectangle([x, 22, x + 74, 162], fill=SAND, outline=EDGE)
        a, b = cast.frame('adorninho', k, 'ready', 0, 's'), cast.frame('menina', k, 'ready', 0, 'n')
        K.lay(out, a.crop((26, 10, 90, 86)), x + 8, 20), K.lay(out, b.crop((26, 10, 90, 86)), x + 8, 88)
        tiny(out, x + 37, 165, o['name'], WHI, True)
    d.rectangle([6, 178, 473, 244], fill=SAND, outline=EDGE)
    for i, (k, o) in enumerate(cast.OUTFITS.items()):      # the racket alone, cut from the arm held high
        im = cast.frame('adorninho', k, 'smash', 2, 'n')
        rx, ry = cast.racket_at('adorninho', k, 'smash', 2, 'n')
        cx, cy = 56 + rx, cast.FEET - ry
        r = im.crop((int(cx) - 9, int(cy) - 9, int(cx) + 9, int(cy) + 11))
        r.paste((0, 0, 0, 0), (0, 12, 3, 20)), r.paste((0, 0, 0, 0), (0, 15, 5, 20))      # his hair, which is beside it
        r = r.resize((54, 60), Image.NEAREST)
        K.lay(out, r, 11 + i * 53, 181)
    for i in range(4):
        b = K.ball(i, True)
        K.lay(out, b.resize((b.width * 2, b.height * 2), Image.NEAREST), 334 + i * 34, 188)
        K.lay(out, K.ball(i * 2), 345 + i * 34, 224)
    return out


SHEETS = {'moves': sheet_moves, 'kit': sheet_kit}


def _one(a):
    name, out = a
    im = (SCREENS.get(name) or SHEETS[name[6:]])()
    im.convert('RGB').save(os.path.join(out, ('' if name.startswith('sheet-') else 'screen-') + name + '.png'))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    names = sys.argv[2:] or list(SCREENS) + ['sheet-' + s for s in SHEETS]
    os.makedirs(cast.CACHE, exist_ok=True)
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(_one, [(n, out) for n in names]))
