"""Everything that is not played with: the stickers, the badges of the classes, the pictures that are shared, the still
parts of the story and the icons.

    python3 tools/art/extras.py [stickers share story icons]
"""
import os
import sys

from PIL import Image, ImageDraw

import cast
import court as K
import people
import screens as S
from paint import C, Painter, pixels, text   # noqa: E402

sys.path.append(os.path.join(cast.FUGA, 'tools', 'art'))
ROOT = os.path.join(cast.HERE, '..', '..', 'public')
OUT = os.path.join(ROOT, 'assets')
M, INK = K.Man, K.INK
WORDS = {'en': 'PLAY FREE IN YOUR BROWSER', 'pt': 'JOGUE GR\u00c1TIS NO NAVEGADOR', 'fr': 'JOUE GRATUITEMENT EN LIGNE'}


def save(im, *path, colours=0):
    p = os.path.join(OUT, *path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    (im.convert('RGB').quantize(colours, dither=0) if colours else im).save(p, optimize=True)
    print(os.path.relpath(p, OUT), im.size, os.path.getsize(p) // 1024, 'KB')


# ------------------------------------------------------------------ the album
ORDER = ('ace', 'fish', 'hook', 'smash', 'curta', 'lob', 'cord', 'rally', 'forty', 'love', 'leave', 'vero', 'C', 'B', 'A', 'PRO', 'cup', 'friends', 'perfect', 'wall')      # as in src/game/stickers.ts
SKY = {'curta': ('#1f8a5c', '#b8f0a0'), 'lob': ('#3a5ad8', '#b8d8ff'), 'rally': ('#c8502c', '#ffd07a'), 'vero': ('#7a1a6a', '#ff8ac0'), 'A': ('#a01830', '#ff9a7a'), 'PRO': ('#1a1a2c', '#c8902c'), 'cup': ('#3a1a7a', '#ff9ac0'), 'perfect': ('#8a6a10', '#fff0a0'), 'wall': ('#2a3a5c', '#9ab8d8')}


def sticker(k):
    S.TOPS.update(SKY)
    im = S.sticker(k)
    f = im.crop((3, 3, 35, 35))

    def him(anim, i, way, x=0, y=0, who='adorninho'):
        K.lay(f, cast.frame(who, 'hibisco', anim, i, way), 16 - 56 + x, 31 - cast.FEET + y)
    if k == 'lob':
        d = ImageDraw.Draw(f)
        for x, y in ((14, 11), (17, 7), (21, 5), (25, 6)):
            d.rectangle([x, y, x + 1, y + 1], fill=(255, 255, 255, 255))
        him('lob', 2, 'e', -7, 12), K.lay(f, K.ball(1), 22, 8)
    elif k == 'rally':
        K.lay(f, K.ball(1), 2, 2), K.lay(f, K.ball(4), 21, 20)
    elif k == 'perfect':
        d = ImageDraw.Draw(f)
        for r, c in ((13, INK), (12, (255, 210, 58, 255)), (9, INK), (8, (255, 255, 255, 255)), (5, INK), (4, (255, 210, 58, 255))):
            d.ellipse([15.5 - r, 15.5 - r, 15.5 + r, 15.5 + r], fill=c)
        K.lay(f, K.ball(1), 11, 11)
    elif k == 'wall':
        him('block', 1, 's', 0, 16), K.lay(f, K.ball(1, True), 0, 0)
    im.paste(f, (3, 3))
    return im


def stickers():
    sheet = Image.new('RGBA', (38 * 5, 38 * 4), (0, 0, 0, 0))
    for i, k in enumerate(ORDER):
        sheet.paste(sticker(k), (i % 5 * 38, i // 5 * 38))
    save(sheet, 'sprites', 'stickers.png')
    row = Image.new('RGBA', (24 * 5, 12), (0, 0, 0, 0))
    for i, c in enumerate(('D', 'C', 'B', 'A', 'PRO')):
        S.badge(row, 24 * i + (0 if c == 'PRO' else 4), 0, c)
    save(row, 'sprites', 'badges.png')


# ------------------------------------------------------------------ what is shared
def photo(k):
    """Where the run ended: each of the five classes, and with the cup."""
    me, her, two = ('adorninho', 'hibisco'), ('menina', 'hibisco'), lambda fit: (('tranca', fit), ('nina', fit))    # noqa: E731
    a, b = two('mar')
    if k == 0:
        return K.draw('beach', 1.3, [M(*me, 1.6, 4.4, 'forehand', 1, 'n'), M(*her, -2.2, 4.6, 'ready', 1, 'n'), M(*a, -1.8, 12.2, 'ready', 0, 's'), M(*b, 2.0, 11.6, 'run', 2, 's')], (2.5, 4.7, 1.15), 2)
    if k == 1:
        return K.draw('beach', 1.3, [M(*me, 1.1, 4.0, 'dive', 2, 'n'), M(*her, -2.0, 5.2, 'run', 3, 'n'), M(*a, -1.4, 10.4, 'celebrate', 2, 's', 0.1), M(*b, 2.2, 12.0, 'ready', 2, 's')], (2.3, 4.2, 0.4), 2, mood='sunset')
    a, b = two('acai')
    if k == 2:
        return K.draw('arena', 1.3, [M(*me, 0.6, 5.2, 'smash', 2, 'n', 0.4), M(*her, -2.4, 4.0, 'back', 1, 'n'), M(*a, -1.8, 12.4, 'block', 1, 's'), M(*b, 2.2, 12.0, 'ready', 2, 's')], (1.5, 5.3, 2.6), 2)
    a, b = two('limao')
    if k == 3:
        return K.draw('arena', 2.3, [M(*me, 0.4, 2.6, 'gancho', 2, 'n', 0.25), M(*her, -2.0, 5.4, 'ready', 1, 'n'), M(*a, -1.6, 10.6, 'run', 3, 's'), M(*b, 2.2, 12.6, 'ready', 2, 's')], (0.7, 2.6, 2.3), 2)
    a, b = two('noite')
    if k == 4:
        return K.draw('final', 1.3, [M(*me, 1.6, 5.4, 'veronica', 1, 'n', 0.2), M(*her, -2.0, 4.4, 'ready', 1, 'n'), M(*a, -2.0, 11.6, 'dive', 2, 's'), M(*b, 2.0, 12.6, 'ready', 2, 's')], (0.9, 5.6, 2.3), 2)
    im = K.draw('final', 1.3, [M(*me, 0.35, 3.4, 'celebrate', 2, 'ss', 0.15), M(*her, -1.0, 3.5, 'celebrate', 3, 'ss', 0.1)] + [M(p, f, x, d, 'celebrate', i % 6, 'ss', 0.1 * (i % 3)) for i, (p, f, x, d) in enumerate((
        ('vovo', 'mar', -2.7, 4.2), ('disco', 'caju', 2.2, 4.3), ('jujuba', 'limao', 3.6, 3.6), ('surfista', 'mar', -3.9, 3.4), ('tranca', 'noite', -1.9, 5.8), ('jamanta', 'acai', 1.4, 5.9), ('violao', 'caju', 3.1, 5.9), ('profa', 'limao', -3.4, 5.9)))])
    x, y = K.view(-0.3, 3.4, 2.3)
    S.cup(im, int(x), int(y) - 6)
    return im


def crop(k):
    top = {0: 46, 1: 46, 5: 64}.get(k, 40)
    return photo(k).crop((0, top, 240, top + 176))


def key_art(lang):
    """1200 by 630 for a link: a smash at sunset under the title, three times its size. The court is made wider with its own sand."""
    im = K.draw('beach', 1.3, [M('adorninho', 'hibisco', 0.7, 4.9, 'smash', 2, 'n', 0.45), M('menina', 'hibisco', -2.3, 4.2, 'ready', 1, 'n'), M('tranca', 'mar', -1.9, 12.2, 'back', 1, 's'), M('nina', 'mar', 2.0, 12.4, 'block', 1, 's')], (1.6, 5.0, 2.75), 2, mood='sunset')
    art = Image.new('RGBA', (400, 240))
    flip = im.transpose(Image.FLIP_LEFT_RIGHT)
    empty = K.draw('beach', 1.3, [], mood='sunset')
    d = ImageDraw.Draw(empty)
    del d, flip
    bare = Image.new('RGBA', (240, 240))
    K.beach(bare, 1.3, 'back', 'sunset'), K.beach(bare, 1.3, 'front')
    bare = K.UI.light(bare, 'sunset')
    bare.paste(empty.crop((0, 0, 240, 50)), (0, 0))
    side = bare.transpose(Image.FLIP_LEFT_RIGHT)
    art.paste(side.crop((160, 0, 240, 240)), (0, 0)), art.paste(side.crop((0, 0, 80, 240)), (320, 0)), art.paste(im, (80, 0))
    art = art.crop((0, 16, 400, 226))
    lg = S.logo()
    lg = lg.crop(lg.getbbox())
    K.UI.shade(art, 0.06)
    band = Image.new('RGBA', (400, 18), (26, 12, 48, 216))
    art.alpha_composite(band, (0, 53)), art.alpha_composite(lg, (200 - lg.width // 2, 5))
    art.alpha_composite(band, (0, 192)), text(art, 200, 197, WORDS[lang], S.YEL, 'arcade', shadow=INK, center=True)
    return art.resize((1200, 630), Image.NEAREST)


def share():
    for k in range(6):
        save(crop(k), 'share', 'photo-%d.png' % k, colours=160)
    for lang in WORDS:
        save(key_art(lang), 'share', 'key-art-%s.png' % lang, colours=128)


# ------------------------------------------------------------------ the story
def poster(w=104, h=150):
    """A sun, somebody in the air about to smash, and the cup. The words above and below are the game's."""
    P = Painter(w, h)
    P.rr((0, 0, w, h), 1.5, C('#fff6e0'))
    P.grad(4, 26, w - 4, h - 32, [(0, C('#ff5a8a')), (0.55, C('#ff9a58')), (1, C('#ffe08a'))])
    P.ell((w / 2 - 34, 44, w / 2 + 34, 112), C('#ffe9a0')), P.ell((w / 2 - 27, 51, w / 2 + 27, 105), C('#fff6d0'))
    for k in range(3):
        P.rect(4, 100 + k * 6, w - 4, 103 + k * 6, C(('#2fb0c8', '#4cc8d4', '#8ce4dc')[k]))
    P.rect(4, 3, w - 4, 24, C('#7a1a6a')), P.rect(4, h - 30, w - 4, h - 4, C('#1fa59e'))
    im = pixels(P, colors=24)
    K.lay(im, cast.frame('surfista', 'noite', 'smash', 2, 'e'), w // 2 - 66, 100 - cast.FEET)
    K.lay(im, K.ball(2), w // 2 + 8, 33)
    S.cup(im, w // 2 + 24, 99)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w - 1, h - 1], outline=C('#d8c49a'))
    return im


def story():
    import ending      # the Escape game's
    for n, cam in (('beach', 40), ('beach-2', 330)):
        save(ending.view('noon', cam, 0.0).convert('RGBA').crop((0, 40, 240, 216)).convert('RGB'), 'story', n + '.png')
    save(poster(), 'story', 'poster.png')
    c = Image.new('RGBA', (34, 40))
    S.cup(c, 17, 20)
    save(c, 'story', 'cup.png')


# ------------------------------------------------------------------ the icons
def app(n=64):
    import icons as I      # the soccer game's sky
    im = I.ground(n)
    him = cast.frame('adorninho', 'hibisco', 'smash', 2, 'e')
    box = him.getbbox()
    him = him.crop(box)
    x, y = (n - him.width) // 2 - 2, (n + 56) // 2 - him.height
    ImageDraw.Draw(im).ellipse([x + 8, y + him.height - 2, x + him.width - 4, y + him.height + 3], fill=(196, 150, 92, 255))
    im.alpha_composite(him, (x, y))
    K.lay(im, K.ball(1), x + him.width - 3, y - 2)
    return im


def tab():
    """Only his head and the ball: a tab is sixteen pixels wide."""
    im = Image.new('RGBA', (32, 32))
    him = S.head('adorninho', 'hibisco', 26, 26)
    ImageDraw.Draw(im).ellipse([0, 0, 31, 31], fill=(255, 190, 60, 255), outline=(20, 12, 44, 255))
    im.alpha_composite(him, (2, 3)), K.lay(im, K.ball(1), 21, 21)
    return im


def icons():
    small, wide = app(74), app(88)
    for name, im, size in (('icon-512', small, 512), ('icon-192', small, 192), ('apple-touch-icon', small, 180), ('icon-maskable-512', wide, 512), ('favicon', tab(), 64)):
        k = -(-size // im.width)
        big = im.resize((im.width * k, im.height * k), Image.NEAREST)
        save(big if big.width == size else big.resize((size, size), Image.LANCZOS), '..', name + '.png')


if __name__ == '__main__':
    for n in sys.argv[1:] or ('stickers', 'share', 'story', 'icons'):
        globals()[n]()
