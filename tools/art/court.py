"""The court from behind Adorninho's baseline, in its three places: the beach, the arena in town, and the final.

World, in metres: x across from the middle of the court (right is positive), d into it from his baseline (0) to
theirs (16), z up. The whole court is always in the view, so nothing scrolls.
"""
import math
import os
import random
import sys

from PIL import Image, ImageDraw

import cast
sys.path.append(os.path.join(cast.SOCCER, 'tools', 'art'))
import pitch                                   # noqa: E402  the soccer game's sand, boards and stand
import scene as UI                             # noqa: E402  and its panels, legends and light
from paint import C, Painter, pixels, pop, text      # noqa: E402

V = 240
LONG, HALF = 16.0, 4.0
NET, GAP = 1.70, 0.70
FARROW, DEEP = 74, 142
SCENE = os.path.join(cast.FUGA, 'public', 'assets', 'scenery')
INK = (26, 16, 36, 255)
_c = {}


def row(d):
    v = 1 - d / LONG
    return FARROW + DEEP * (0.72 * v + 0.28 * v * v)


def across(d):
    """Pixels to a metre across, at that depth."""
    return 20.6 + 5.4 * (1 - d / LONG)


def up(d):
    return 25.0 + 2.0 * (1 - d / LONG)


def view(x, d, z=0.0):
    return V / 2 + x * across(d), row(d) - z * up(d)


def art(name):
    if name not in _c:
        _c[name] = Image.open(os.path.join(SCENE, name + '.png')).convert('RGBA')
    return _c[name]


def lay(out, im, x, y):
    x, y = int(round(x)), int(round(y))
    sx, sy = max(0, -x), max(0, -y)
    if sx < im.width and sy < im.height and x < out.width and y < out.height:
        out.alpha_composite(im.crop((sx, sy, im.width, im.height)), (max(0, x), max(0, y)))


def sand(place):
    key = ('sand', place)
    if key not in _c:
        s = pitch.sand(480)
        top = {'beach': 50, 'arena': 58, 'final': 58}[place]
        out = Image.new('RGBA', (V, V - top))
        body = s.crop((60, 8, 60 + V, 8 + 142))
        out.paste(body, (0, 0)), out.paste(s.crop((130, 20, 130 + V, 20 + 60)), (0, 130))
        if place == 'arena':        # brought in by the lorry: nearly white, and cool
            grey = out.convert('L').point(lambda v: max(0, min(255, int(214 + (v - 214) * 0.8))))
            out = Image.merge('RGBA', [grey.point(lambda v, k=k: min(255, int(v * k))) for k in (1.02, 0.995, 1.01)] + [out.getchannel('A')])
        r = random.Random(7)
        d = ImageDraw.Draw(out)
        dark, pale = ((168, 158, 168, 255), (240, 236, 240, 255)) if place == 'arena' else ((206, 160, 98, 255), (255, 244, 208, 255))
        for _ in range(150):       # it has been played on: feet, and the marks of dives
            x, y = r.uniform(24, 216), r.uniform(34, 178)
            d.line([(x, y), (x + r.choice((2, 3, 4)), y)], fill=dark), d.line([(x, y + 1), (x + 3, y + 1)], fill=pale)
        _c[key] = (top, out)
    return _c[key]


def beach(out, t, still=None, mood='noon'):
    """still: 'back' is what is behind the waves, 'front' what is before them. The game draws the waves itself."""
    sky, clouds, coast, sea = (art('beach-%s-%s' % (mood, k)) for k in ('sky', 'clouds', 'coast', 'sea'))
    hz = 30
    if still == 'front':
        return shore(out, t)
    out.paste(sky.crop((0, 106 - hz, V, 106)), (0, 0))
    lay(out, clouds.crop((90, 30, 330, 81)), -10 + t * 0.6, -12)
    lay(out, coast.crop((60, 0, 300, 52)), 0, hz - 52)
    lay(out, sea.crop((0, 0, V, 54)).resize((V, 24), Image.NEAREST), 0, hz)
    if still == 'back':
        return
    d = ImageDraw.Draw(out)
    r = random.Random(4)
    for i in range(16):            # light on the water, and waves coming in
        x, y = r.uniform(0, V), hz + 2 + r.random() ** 0.8 * 15
        if math.sin(t * 3 + i * 1.7) > -0.2:
            d.line([(x, y), (x + 2 + (y - hz) / 4, y)], fill=(214, 246, 250, 255))
    for k in range(2):
        q = (t / 4.2 + k / 2) % 1
        y = hz + 10 + 11 * q
        pts = [(x, y + 1.0 * math.sin(x / 17 + k * 2 + t)) for x in range(0, V + 6, 6)]
        d.line(pts, fill=(255, 255, 255, 255), width=1 + (q > 0.5))
    shore(out, t)


def shore(out, t):
    crowd, palms, d = art('beach-noon-crowd'), art('beach-noon-palms'), ImageDraw.Draw(out)
    top, s = sand('beach')
    out.paste(s, (0, top))
    d.line([(x, top + 0.9 * math.sin(x / 15 + t * 1.2)) for x in range(0, V + 6, 6)], fill=(255, 255, 255, 255), width=2)
    for x0, x1, x, y in ((8, 64, 0, 18), (296, 334, 208, 21), (184, 212, 40, 17), (778, 824, 150, 19), (342, 368, 98, 21)):
        lay(out, crowd.crop((x0, 0, x1, 51)), x, y)
    lay(out, palms.crop((166, 30, 226, 125)), -22, -16), lay(out, palms.crop((536, 20, 594, 125)), 205, -24)


def arena(out, t):
    """Sand between the buildings, after work."""
    P = Painter(V, 60)
    P.grad(0, 0, V, 60, [(0, C('#1c1650')), (0.6, C('#5a2a86')), (1, C('#c0508c'))])
    out.alpha_composite(pixels(P, colors=12), (0, 0))
    lay(out, art('skyline').crop((60, 0, 300, 100)), 0, -46)
    d = ImageDraw.Draw(out)
    d.rectangle([0, 34, V, 58], fill=(40, 26, 74, 255))                   # the bar along the side
    d.rectangle([0, 31, V, 34], fill=(120, 60, 60, 255)), d.line([(0, 31), (V, 31)], fill=(232, 150, 90, 255))
    for x in range(-6, V, 30):
        d.rectangle([x, 35, x + 25, 45], fill=(255, 196, 96, 255)), d.rectangle([x + 1, 36, x + 24, 44], fill=(255, 226, 150, 255))
    fans(out, 'arena', t, 46)
    for x in range(0, V + 12, 12):                                        # a string of lights
        y = 20 + 6 * math.sin((x % 80) / 80 * math.pi)
        d.point([(x + k, 20 + 6 * math.sin(((x + k) % 80) / 80 * math.pi)) for k in range(12)], fill=(40, 24, 50, 255))
        on = (x // 12 + int(t * 2)) % 5 != 0
        d.rectangle([x - 1, y, x + 1, y + 2], fill=((255, 236, 150, 255), (255, 130, 160, 255), (130, 230, 240, 255))[x // 12 % 3] if on else (150, 110, 90, 255))
    for x in range(0, V, 4):                                              # a fence of wooden slats, with the name painted on by hand
        c = ((154, 133, 103), (134, 112, 84), (166, 146, 114))[(x * 7 // 4) % 3]
        d.rectangle([x, 45 + (x // 4) % 2, x + 2, 59], fill=c + (255,)), d.line([(x + 3, 46), (x + 3, 59)], fill=(70, 50, 48, 255))
    d.rectangle([70, 46, 170, 57], fill=(74, 40, 40, 255), outline=(40, 22, 30, 255))
    text(out, 121, 50, 'adorninho.com', (255, 236, 200, 255), 'tiny', center=True)
    for x in (74, 166):
        d.rectangle([x - 1, 50, x + 1, 52], fill=(255, 110, 150, 255)), d.point([(x, 51)], fill=(255, 226, 90, 255))
    top, s = sand('arena')
    out.paste(s, (0, top))
    for x in (14, 226):
        d.rectangle([x - 1, 0, x + 1, top + 8], fill=(70, 66, 100, 255)), d.line([(x - 1, 0), (x - 1, top + 8)], fill=(150, 146, 190, 255))


def fans(out, name, t, y):
    """Friends at the bar, seen over the boards."""
    d = ImageDraw.Draw(out)
    f = int(t * 5)
    for i in range(11):
        x = 24 + i * 19 + (i * 7) % 5
        pitch.crowd.fan(d, x, y, i * 31 + 5, f, '', ())


def final(out, t, joy=False):
    pitch.sky(out, 120, t, 'noon')
    fr = int(t * 5) % 12
    s = pitch.stand_strip(480, 0.95, fr, ('#ff3f8e', '#1fb7b0'), 'goal' if joy else '')
    out.alpha_composite(s.crop((160, 0, 160 + V, s.height)), (0, 14 - pitch.crowd.HEAD - 5))
    b = pitch.boards(480, t, 'led')
    out.paste(b.crop((0, 0, V, b.height)), (0, 45))
    top, sn = sand('final')
    out.paste(sn, (0, top))


def tape(out, colour=(10, 122, 226, 255)):
    """Four lines of tape held down by hooks: it sags a little, and nothing is marked inside them."""
    d = ImageDraw.Draw(out)
    cs = [(-HALF, 0), (HALF, 0), (HALF, LONG), (-HALF, LONG)]
    for a, b in zip(cs, cs[1:] + cs[:1]):
        p, q = view(*a), view(*b)
        n = int(max(abs(p[0] - q[0]), abs(p[1] - q[1]))) + 1
        flat = abs(p[0] - q[0]) > abs(p[1] - q[1])
        for i in range(n + 1):
            x = p[0] + (q[0] - p[0]) * i / n
            y = view(0, a[1] + (b[1] - a[1]) * i / n)[1]
            if not flat:
                x = view(a[0], a[1] + (b[1] - a[1]) * i / n)[0]
            else:
                y += 0.5 * math.sin(i * 0.06)
            x, y = int(round(x)), int(round(y))
            d.rectangle([x, y + 1, x + 1, y + 2], fill=(196, 148, 90, 255))
        for i in range(n + 1):
            k = i / n
            x, y = view(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            y += 0.5 * math.sin(i * 0.06) if flat else 0
            x, y = int(round(x)), int(round(y))
            d.rectangle([x, y, x + 1, y + (1 if a[1] == 0 and flat else 0)], fill=colour if i % 26 else tuple((c + 255) // 2 for c in colour[:3]) + (255,))


def net(out, shake=0.0, colour=(10, 122, 226, 255), at=0.5, wood=(176, 144, 98, 255)):
    """Level all the way across, and open under the mesh, so that feet show."""
    lay_ = Image.new('RGBA', out.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay_)
    wide = HALF + 0.5
    (x0, yt), (x1, _) = view(-wide, 8, NET), view(wide, 8, NET)
    yb, yg = view(0, 8, GAP)[1], view(0, 8)[1]
    x0, x1, yt, yb, yg = (int(round(k)) for k in (x0, x1, yt, yb, yg))
    d.ellipse([x0 - 4, yg - 1, x1 + 4, yg + 2], fill=(120, 74, 44, 60))
    w = lambda x: shake * math.exp(-(((x - x0) / (x1 - x0) - at) ** 2) / 0.02)      # noqa: E731
    for x in range(x0 + 2, x1, 5):
        d.line([(x, yt + 2 + w(x)), (x, yb)], fill=(34, 28, 58, 118))
    for y in range(yt + 5, yb, 5):
        d.line([(x, y + w(x)) for x in range(x0, x1 + 1, 4)], fill=(34, 28, 58, 100))
    light, dark = tuple((c + 255) // 2 for c in colour[:3]) + (255,), tuple(int(c * 0.6) for c in colour[:3]) + (255,)
    for x in range(x0, x1 + 1):
        k = int(round(w(x)))
        d.line([(x, yt - 1 + k), (x, yt + 3 + k)], fill=INK), d.line([(x, yt + k), (x, yt + 2 + k)], fill=colour), d.point([(x, yt + k)], fill=light)
        d.line([(x, yb - 1), (x, yb + 2)], fill=INK), d.line([(x, yb), (x, yb + 1)], fill=colour), d.point([(x, yb + 1)], fill=dark)
    for x in (x0, x1):
        lit, dim = tuple(min(255, int(c * 1.25)) for c in wood[:3]) + (255,), tuple(int(c * 0.68) for c in wood[:3]) + (255,)
        d.rectangle([x - 3, yt - 9, x + 3, yg + 1], fill=INK), d.rectangle([x - 2, yt - 8, x + 2, yg], fill=wood)
        d.line([(x - 2, yt - 8), (x - 2, yg)], fill=lit), d.line([(x + 2, yt - 8), (x + 2, yg)], fill=dim)
        for y in range(yt - 2, yg, 13):
            d.point([(x, y), (x, y + 1), (x + 1, y + 5)], fill=dim)
    out.alpha_composite(lay_)


def ball(k=0, big=False):
    """Half yellow and half orange, felt, with a dark edge all round: the sand is as yellow as it is."""
    key = ('ball', k % 8, big)
    if key not in _c:
        r = 5.6 if big else 3.5
        n = 16 if big else 10
        im = Image.new('RGBA', (n, n), (0, 0, 0, 0))
        a = k % 8 * math.pi / 4 + 0.5
        for y in range(n):
            for x in range(n):
                u, v = (x + 0.5 - n / 2) / r, (y + 0.5 - n / 2) / r
                if u * u + v * v > 1.04:
                    continue
                p, q = u * math.cos(a) + v * math.sin(a), -u * math.sin(a) + v * math.cos(a)
                hot = p + 0.42 * math.sin(q * 2.6) > 0
                lit = u * 0.5 + v * 0.86
                c = ((254, 125, 1), (255, 168, 74), (204, 84, 6)) if hot else ((221, 226, 26), (244, 250, 140), (164, 178, 20))
                im.putpixel((x, y), c[1 if lit < -0.45 else 2 if lit > 0.55 else 0] + (255,))
        _c[key] = pop(im, ink=(40, 16, 30))
    return _c[key]


def shadow(out, x, y, w, a=95):
    lay_ = Image.new('RGBA', out.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay_).ellipse([x - w / 2, y - w * 0.17, x + w / 2, y + w * 0.17], fill=(96, 54, 40, a))
    out.alpha_composite(lay_)


def ring(out, x, d, k, colour, hot=False):
    """Where the ball is coming down: it closes as the ball gets there, and says what it can be hit with."""
    px, py = view(x, d)
    lay_ = Image.new('RGBA', out.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(lay_)
    r = 7 + 10 * (1 - k)
    for q, c in ((1, INK[:3] + (150,)), (0, colour)):
        g.ellipse([px - r, py - r * 0.42 + q, px + r, py + r * 0.42 + q], outline=c, width=2)
    g.ellipse([px - 5, py - 2, px + 5, py + 2], fill=colour[:3] + (120,))
    out.alpha_composite(lay_)


TAPE = {'beach': (10, 122, 226, 255), 'arena': (216, 52, 63, 255), 'final': (35, 34, 46, 255)}     # the tape on the sand and round the net
POST = {'beach': (176, 144, 98, 255), 'arena': (154, 126, 90, 255), 'final': (96, 94, 112, 255)}      # two logs, and two proper posts
PLACES = {'beach': beach, 'arena': arena, 'final': final}


class Man:
    def __init__(self, who, fit, x, d, anim='ready', i=0, way='n', z=0.0):
        self.who, self.fit, self.x, self.d, self.anim, self.i, self.way, self.z = who, fit, x, d, anim, i, way, z


def draw(place, t, men, ball_=None, spin=0, hero=None, trail=(), marks=(), puffs=(), dents=(), shake=0.0, at=0.5, joy=False, bubbles=(), mood=None):
    """One moment. ball_ is (x, d, z); trail the same, oldest first; marks are ring()s."""
    out = Image.new('RGBA', (V, V), (0, 0, 0, 255))
    PLACES[place](out, t, joy) if place == 'final' else PLACES[place](out, t)
    tape(out, TAPE[place])
    for x, d, k in dents:
        pitch_dent(out, *view(x, d), k)
    for m in marks:
        ring(out, *m)
    for m in men:
        x, y = view(m.x, m.d)
        shadow(out, x, y, max(15, 27 - m.z * 5))
    if ball_:
        x, y = view(ball_[0], ball_[1])
        shadow(out, x, y, max(6, 10 - ball_[2] * 0.8), 150)
    items = [(m.d, 1, m) for m in men] + [(8.0, 0, 'net')]
    if ball_:
        items.append((ball_[1] - 0.25, 2, 'ball'))
    for _, _, o in sorted(items, key=lambda q: (-q[0], q[1])):
        if o == 'net':
            net(out, shake, TAPE[place], at, POST[place])
        elif o == 'ball':
            for k, p in enumerate(trail):
                x, y = view(*p)
                q = (k + 1) / len(trail)
                lay_ = Image.new('RGBA', out.size, (0, 0, 0, 0))
                r = 1 + 2.2 * q
                ImageDraw.Draw(lay_).ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 220, int(30 + 130 * q)))
                out.alpha_composite(lay_)
            x, y = view(*ball_)
            b = ball(spin)
            lay(out, b, x - b.width / 2, y - b.height / 2)
        else:
            x, y = view(o.x, o.d, o.z)
            lay(out, cast.frame(o.who, o.fit, o.anim, o.i, o.way), round(x) - cast.W // 2, round(y) - cast.FEET)
            if hero is o:
                UI.marker(out, int(round(x)), int(round(y)) - 53, t)
    dr = ImageDraw.Draw(out)
    for x, d, k in puffs:
        UI.puff(dr, *view(x, d), k)
    mood = mood or ('night' if place == 'arena' else None)
    if mood == 'night':
        out = night(out)
    elif mood:
        out = UI.light(out, mood)
    for m, words in bubbles:
        bubble(out, m, words)
    return out


pitch_dent = UI.dent


def night(im):
    """Floodlit: cool at the edges, white on the court."""
    import numpy as np
    a = np.array(im).astype(np.float32)
    yy, xx = np.mgrid[0:V, 0:V]
    f = np.clip(1.15 - np.sqrt(((xx - 120) / 150.0) ** 2 + ((yy - 150) / 120.0) ** 2), 0, 1)[..., None]
    f[:58] = 0.75
    a[..., :3] *= np.array((0.62, 0.58, 0.92), np.float32) * (1 - f) + np.array((1.0, 0.96, 0.98), np.float32) * f
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')


def bubble(out, m, words):
    from paint import text, text_width
    x, y = view(m.x, m.d, m.z)
    w = text_width(words, 'arcade') + 9
    x0 = int(min(max(4, x - w / 2), V - w - 4))
    y0 = int(y) - 72
    d = ImageDraw.Draw(out)
    d.rounded_rectangle([x0, y0, x0 + w, y0 + 14], 3, fill=(255, 255, 255, 255), outline=INK)
    d.polygon([(x - 3, y0 + 14), (x + 3, y0 + 14), (x, y0 + 19)], fill=(255, 255, 255, 255)), d.line([(x - 3, y0 + 15), (x, y0 + 19), (x + 3, y0 + 15)], fill=INK)
    text(out, x0 + 5, y0 + 4, words, INK, 'arcade')
