"""The gameplay clips: points written shot by shot, played out by the ball's own arithmetic.

    python3 tools/art/clips.py OUT [name ...] [--sheet]

A point is a list of shots. A shot says when, who, with which move, and where the ball is; the height comes from
where the racket is in that frame, and whoever hits it is stood where their racket reaches it. Nobody moves the ball.
"""
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageDraw

import cast
import court as K
import scene as UI
from paint import text, text_width

FPS = 20
T = cast.TA.ANIMS
YEL, RED, WHI = (255, 210, 58, 255), (255, 92, 60, 255), (255, 255, 255, 255)
INK = K.INK


class Shot:
    """arc is how high the flight to the next shot bows over the straight line, in metres."""
    def __init__(self, t, who, anim, x, d, arc=1.0, jump=0.0, mark=None):
        self.t, self.who, self.anim, self.x, self.d, self.arc, self.jump, self.mark = t, who, anim, x, d, arc, jump, mark


class Point:
    def __init__(self, place, length, people, shots, moves=(), acts=(), end=None, words=(), keys=(), score=(('ADO', 'BIA'), ('TRA', 'NIN'), (0, 0), ('0', '0'), None), after=None, joy=None, say=(), t0=0.0):
        """people: name -> (who, outfit, side 'n' or 's', x, d) at the start; end: where it lands, (t, x, d)."""
        self.place, self.length, self.people, self.shots, self.end = place, length, people, shots, end
        self.words, self.keys, self.score, self.after, self.joy, self.say, self.t0 = words, keys, score, after, joy, say, t0
        self.way = {k: [(0.0, v[3], v[4])] for k, v in people.items()}
        self.acts = {k: [] for k in people}
        for s in shots:
            who, fit, side, _, _ = people[s.who]
            n, _, ms, hit = T[s.anim]
            rx, ry = cast.racket_at(who, fit, s.anim, hit, side)
            s.z = s.jump + ry / K.up(s.d)
            px = s.x - rx / K.across(s.d)
            begin = s.t - (hit + 0.5) * ms / 1000
            self.acts[s.who].append((begin, s.anim, n, ms, side, s.jump, s.t))
            self.way[s.who] += [(s.t - 0.10, px, s.d), (s.t + 0.12, px, s.d)]
        for who, t, x, d in moves:
            self.way[who].append((t, x, d))
        for who, t, anim, way, loops in acts:
            n, _, ms, _ = T[anim]
            self.acts[who].append((t, anim, n * loops, ms, way, 0.0, t))
        for k in self.way:
            self.way[k].sort()
            self.acts[k].sort()

    def where(self, k, t):
        w = self.way[k]
        if t <= w[0][0]:
            return w[0][1:]
        for a, b in zip(w, w[1:]):
            if a[0] <= t <= b[0]:
                q = (t - a[0]) / max(1e-6, b[0] - a[0])
                q = q * q * (3 - 2 * q) * 0.5 + q * 0.5
                return a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q
        return w[-1][1:]

    def man(self, k, t):
        who, fit, side, _, _ = self.people[k]
        x, d = self.where(k, t)
        for begin, anim, n, ms, way, jump, hit in reversed(self.acts[k]):
            if begin <= t < begin + n * ms / 1000:
                z = jump * max(0.0, 1 - ((t - hit) / 0.30) ** 2)
                i = int((t - begin) * 1000 / ms) % T[anim][0]
                if anim == 'celebrate':
                    z = 0.22 * (0, 0.6, 1, 1, 0.6, 0)[i]
                return K.Man(who, fit, x, d, anim, i, way, z), None
        x0, d0 = self.where(k, t - 0.06)
        vx, vd = (x - x0) / 0.06, (d - d0) / 0.06
        ahead = vd if side == 'n' else -vd
        anim, way = 'ready', side
        if math.hypot(vx, vd) > 0.5:
            if abs(vx) > abs(vd) * 1.1:
                anim, way = ('side', side) if abs(vx) < 2.2 else ('run', ('ne' if vx > 0 else 'nw') if side == 'n' else ('se' if vx > 0 else 'sw'))
            else:
                anim = 'run' if ahead > 0 else 'back'
        n, _, ms, _ = T[anim]
        return K.Man(who, fit, x, d, anim, int((t + len(k) * 0.13) * 1000 / ms) % n, way), (anim if math.hypot(vx, vd) > 2.2 else None)

    def ball(self, t):
        s = self.shots
        first = s[0]
        if t < first.t:
            k = self.man(first.who, t)[0]
            if first.anim in ('serve', 'under') and t > first.t - 0.42:      # the toss
                q = (t - (first.t - 0.42)) / 0.42
                x, z = k.x + 0.30 + (first.x - k.x - 0.30) * q, 1.05 + (first.z - 1.05) * q + 2.2 * q * (1 - q)
                return x, k.d + 0.02, z
            return None if first.anim in ('serve', 'under') else self.lead(t)
        for a, b in zip(s, s[1:] + [None]):
            if b is None:
                if not self.end:
                    return None
                te, xe, de = self.end
                ze = 0.12
            else:
                te, xe, de, ze = b.t, b.x, b.d, b.z
            if a.t <= t < te:
                q = (t - a.t) / (te - a.t)
                return a.x + (xe - a.x) * q, a.d + (de - a.d) * q, a.z + (ze - a.z) * q + 4 * a.arc * q * (1 - q)
        if self.end:         # dead in the sand: it hardly rolls
            te, xe, de = self.end
            a = s[-1]
            q = min(1, (t - te) / 0.5)
            v = 0.5 * (1 - (1 - q) ** 2)
            n = max(0.1, math.hypot(xe - a.x, de - a.d))
            return xe + (xe - a.x) / n * v, de + (de - a.d) / n * v, 0.12 + 0.14 * math.sin(q * math.pi)

    def lead(self, t):
        """The clip opens with the ball already on its way to the first shot."""
        f = self.shots[0]
        q = t / f.t
        x, d, z, arc = self.t0 or (0, 9, 1.8, 0.8)
        return x + (f.x - x) * q, d + (f.d - d) * q, z + (f.z - z) * q + 4 * arc * q * (1 - q)

    def marks(self, t):
        """A ring where the ball can be met, on our side only."""
        out = []
        prev = self.shots[0].t - 1.2 if self.shots[0].anim not in ('serve', 'under') else self.shots[0].t
        for s in self.shots:
            side = self.people[s.who][2]
            if side == 'n' and prev <= t < s.t and s.anim not in ('serve', 'under'):
                q = (t - prev) / (s.t - prev)
                him = self.people[s.who][0] == 'adorninho'
                out.append((s.x - 0.25, s.d, q, (YEL if s.mark is None else s.mark) if him else (255, 255, 255, 255)))
            prev = s.t
        return out

    def state(self, t):
        men, puffs, dents = [], [], []
        for k in self.people:
            m, fast = self.man(k, t)
            men.append(m)
            if fast:
                puffs.append((m.x, m.d, (t * 3.1 + len(k)) % 1))
            for begin, anim, n, ms, way, jump, hit in self.acts[k]:
                if jump and 0.28 < t - hit < 0.62:
                    puffs.append((m.x, m.d, (t - hit - 0.28) / 0.34))
                if anim == 'dive' and 0.16 < t - hit < 0.75:
                    puffs += [(m.x + 0.4, m.d + 0.1, (t - hit - 0.16) / 0.6), (m.x - 0.2, m.d, (t - hit - 0.16) / 0.6)]
        b = self.ball(t)
        trail = [p for p in (self.ball(t - 0.022 * j) for j in range(5, 0, -1)) if p] if b and t > self.shots[0].t else []
        if self.end and t > self.end[0]:
            trail = []
            if t - self.end[0] < 0.55:
                puffs.append((self.end[1], self.end[2], (t - self.end[0]) / 0.55))
            dents.append((self.end[1], self.end[2], min(0.6, (t - self.end[0]) / 4)))
        return men, b, trail, puffs, dents


def scorebug(im, score):
    """Both pairs, the games they have, and the points: a ball beside whoever serves."""
    a, b, games, pts, serving = score
    UI.panel(im, 3, 3, 90, 25, 225)
    d = ImageDraw.Draw(im)
    for i, (names, col) in enumerate(((a, a[2]), (b, b[2]))):
        y = 7 + i * 10
        d.rectangle([7, y, 9, y + 6], fill=col)
        text(im, 13, y + 1, '%s %s' % names[:2], WHI, 'tiny')
        if serving == i:
            d.rectangle([48, y + 2, 50, y + 4], fill=(221, 226, 26, 255)), d.rectangle([50, y + 2, 50, y + 4], fill=(255, 122, 26, 255))
        text(im, 56, y, str(games[i]), (190, 180, 240, 255), 'arcade')
        text(im, 89 - text_width(pts[i], 'arcade'), y, pts[i], YEL, 'arcade')


def paint(p, t, bar=True):
    men, b, trail, puffs, dents = p.state(t)
    hero = next((m for m in men if m.who == 'adorninho'), None)
    says = [(next(m for m, k in zip(men, p.people) if k == who), w) for who, t0, t1, w in p.say if t0 <= t < t1]
    im = K.draw(p.place, t + 1, men, b, int(t * 14), hero, trail, p.marks(t), puffs, dents, joy=bool(p.joy and t > p.joy), bubbles=says)
    score = p.score
    if p.after and t > p.after[0]:
        score = p.after[1]
    scorebug(im, score)
    big = next((w for t0, t1, w in p.words if t0 <= t < t1), None)
    if big:
        w = text_width(big, 'arcade') * 2
        text(im, 120, 190, big, YEL, 'arcade', shadow=INK, center=True, scale=2 if w < 230 else 1)
    if not bar:
        return im
    out = Image.new('RGBA', (240, 262), (24, 16, 48, 255))
    out.paste(im, (0, 0))
    d = ImageDraw.Draw(out)
    x, y = stick(p, t)
    d.ellipse([14, 243, 30, 259], fill=(24, 48, 104, 255), outline=(90, 140, 230, 255))
    d.ellipse([18 + x * 4, 247 + y * 4, 26 + x * 4, 255 + y * 4], fill=(63, 127, 232, 255))
    down = pressed(p, t)
    for i, (c, w) in enumerate((('yellow', 'TOUCH'), ('green', 'POWER'))):
        on = c in down
        x0 = 44 + i * 98
        d.rectangle([x0, 245, x0 + 90, 257], fill=UI.CHIP[c] if on else tuple(int(v * 0.4) for v in UI.CHIP[c][:3]) + (255,), outline=WHI if on else (90, 80, 120, 255))
        text(out, x0 + 45, 249, w, WHI if on else (170, 164, 200, 255), 'tiny', center=True)
    return out


def pressed(p, t):
    return [k[0] for k in p.keys if k[0] != 'stick' and k[1] <= t < k[2]]


def stick(p, t):
    """Pushed the way he runs, and the way he aims while a button is down."""
    for k in p.keys:
        if k[0] == 'stick' and k[1] <= t < k[2]:
            return k[3], k[4]
    who = next(k for k, v in p.people.items() if v[0] == 'adorninho')
    a, b = p.where(who, t - 0.05), p.where(who, t + 0.05)
    vx, vy = (b[0] - a[0]) * 10, (a[1] - b[1]) * 10
    n = math.hypot(vx, vy)
    return (vx / n, vy / n) if n > 0.6 else (0.0, 0.0)


US, THEM, PLUM, LIME = ('ADO', 'BIA', (255, 63, 142, 255)), ('TRA', 'NIN', (31, 183, 176, 255)), ('VIO', 'PRO', (150, 80, 200, 255)), ('JAM', 'SOL', (255, 122, 42, 255))


def clip_point():
    """Serve, a few volleys, a lob that falls short, and the smash."""
    ppl = {'A': ('adorninho', 'hibisco', 'n', 1.2, -0.55), 'B': ('menina', 'hibisco', 'n', -1.9, 4.8), 'C': ('tranca', 'mar', 's', 1.6, 12.0), 'D': ('nina', 'mar', 's', -2.0, 12.2)}
    S = [Shot(1.2, 'A', 'serve', 1.6, -0.4, 0.5), Shot(2.3, 'D', 'forehand', -1.9, 12.0, 0.8), Shot(3.35, 'B', 'forehand', -1.3, 4.9, 0.7), Shot(4.35, 'C', 'forehand', 1.0, 11.3, 0.75),
         Shot(5.35, 'A', 'forehand', 2.5, 4.9, 1.05), Shot(6.3, 'D', 'lob', -0.6, 12.4, 2.6), Shot(7.95, 'A', 'smash', 1.0, 5.8, 0.05, 0.7, RED)]
    return Point('beach', 11.2, ppl, S, end=(8.4, 2.9, 12.9),
                 moves=[('A', 2.9, 1.7, 4.4), ('A', 4.4, 1.7, 4.5), ('A', 6.3, 1.4, 4.6), ('A', 7.3, 0.6, 5.7), ('A', 9.7, -0.35, 3.6), ('A', 11.2, -0.35, 3.6), ('B', 5.0, -1.9, 4.6), ('B', 8.6, -1.8, 4.4), ('B', 9.7, -1.95, 3.8),
                        ('C', 2.4, 1.7, 11.6), ('C', 6.6, 1.6, 12.0), ('C', 8.35, 2.2, 12.5), ('D', 4.0, -1.4, 11.8), ('D', 7.6, -1.5, 12.4)],
                 acts=[('A', 8.75, 'celebrate', 's', 1), ('A', 9.8, 'tap', 'sw', 3), ('B', 8.75, 'celebrate', 's', 1), ('B', 9.8, 'tap', 'n', 3), ('C', 8.5, 'sad', 's', 4), ('D', 8.6, 'sad', 's', 4)],
                 words=[(8.5, 9.9, 'SMASH!')], after=(8.8, (US, THEM, (1, 0), ('40', '30'), 0)), score=(US, THEM, (1, 0), ('30', '30'), 0),
                 keys=[('green', 0.72, 1.26), ('stick', 0.9, 1.25, -0.8, -0.6), ('green', 5.0, 5.42), ('stick', 5.05, 5.4, -0.7, -0.7), ('green', 7.45, 8.0), ('stick', 7.5, 8.0, 0.75, -0.65)])


def clip_save():
    """In town at night: a smash dug out with a dive, a run for a drop, and a hook for the lob over his head."""
    ppl = {'A': ('adorninho', 'hibisco', 'n', 1.3, 4.0), 'B': ('menina', 'hibisco', 'n', -1.8, 4.4), 'C': ('violao', 'acai', 's', 1.6, 11.6), 'D': ('profa', 'acai', 's', -1.6, 11.8)}
    S = [Shot(0.95, 'C', 'smash', 1.0, 11.0, 0.18, 0.5), Shot(1.75, 'A', 'dive', 3.5, 3.4, 1.9), Shot(3.35, 'D', 'drop', -0.6, 10.2, 1.75), Shot(4.55, 'A', 'lob', 0.6, 6.4, 2.6),
         Shot(6.25, 'C', 'lob', 0.4, 13.6, 2.7), Shot(8.05, 'A', 'gancho', 1.5, 2.6, 0.9, 0.15, RED)]
    p = Point('arena', 10.8, ppl, S, end=(9.0, -3.1, 14.0), t0=(-0.4, 5.6, 1.4, 1.9),
              moves=[('A', 0.95, 1.4, 3.9), ('A', 2.4, 2.4, 3.5), ('A', 3.5, 1.7, 4.4), ('A', 5.0, 0.4, 6.0), ('A', 6.3, 0.9, 5.2), ('A', 9.0, 0.9, 3.0), ('B', 1.8, -1.2, 4.2), ('B', 4.6, -1.9, 4.8), ('B', 8.0, -1.8, 3.8),
                     ('C', 2.4, 1.6, 11.8), ('C', 4.6, 1.3, 12.0), ('C', 7.0, 1.5, 12.2), ('D', 1.8, -1.6, 11.8), ('D', 4.8, -1.5, 11.8), ('D', 8.1, -1.0, 11.8), ('D', 9.0, -2.2, 13.0)],
              acts=[('A', 9.3, 'celebrate', 's', 2), ('B', 9.3, 'celebrate', 's', 2), ('C', 9.2, 'sad', 's', 3), ('D', 9.3, 'sad', 's', 3)],
              words=[(1.95, 2.9, 'PEIXINHO!'), (9.05, 10.5, 'GANCHO!')], score=(US, PLUM, (1, 1), ('30', '40'), 1), after=(9.3, (US, PLUM, (1, 1), ('40', '40'), 1)),
              keys=[('yellow', 1.35, 1.8), ('stick', 1.0, 1.8, 1.0, 0.0), ('yellow', 4.1, 4.75), ('stick', 4.4, 4.75, 0.0, -1.0), ('green', 7.5, 8.1), ('stick', 7.65, 8.1, -0.8, -0.6)])
    return p


def clip_leave():
    """The final, at 40-40: a partner who shouts to leave it, and is right."""
    ppl = {'A': ('adorninho', 'hibisco', 'n', 1.6, 4.2), 'B': ('menina', 'hibisco', 'n', -1.9, 4.6), 'C': ('jamanta', 'caju', 's', 1.7, 11.8), 'D': ('sol', 'caju', 's', -1.6, 11.6)}
    S = [Shot(0.9, 'D', 'backhand', -1.4, 11.6, 0.75), Shot(1.9, 'A', 'backhand', 0.7, 4.6, 0.6), Shot(2.9, 'C', 'smash', 1.4, 11.2, 0.35, 0.4)]
    return Point('final', 6.6, ppl, S, end=(3.95, 2.4, -0.75), t0=(-1.0, 5.0, 1.6, 0.5), joy=4.1,
                 moves=[('A', 2.6, 1.4, 4.2), ('A', 3.0, 1.5, 4.1), ('A', 3.6, 1.0, 3.6), ('B', 3.0, -1.7, 4.4), ('C', 1.9, 1.7, 11.4), ('D', 2.9, -1.6, 11.8)],
                 acts=[('A', 4.2, 'celebrate', 's', 3), ('B', 4.2, 'celebrate', 's', 3), ('C', 4.2, 'sad', 's', 4), ('D', 4.3, 'sad', 's', 4)], say=[('B', 2.95, 3.95, 'DEIXA!')],
                 words=[(4.0, 5.1, 'OUT!'), (5.1, 6.6, 'CHAMPIONS!')], score=(US, LIME, (2, 2), ('40', '40'), 1), after=(4.6, (US, LIME, (3, 2), ('', ''), None)),
                 keys=[('green', 1.5, 1.96), ('stick', 1.55, 1.96, 0.7, -0.7), ('stick', 3.05, 3.6, -0.8, 0.5)])


def crossings(p):
    """How high the middle of the ball is each time it passes the net, in metres. The tape is at 1.70."""
    out, last = [], None
    for i in range(int(p.length * 400)):
        b = p.ball(i / 400)
        if b and last and (last[1] - 8) * (b[1] - 8) <= 0 and last[1] != b[1]:
            out.append((round(i / 400, 2), round(b[2], 2)))
        last = b
    return out


CLIPS = {'point': clip_point, 'save': clip_save, 'leave': clip_leave}


def palette(frames, colours):
    """One palette for the whole clip in which a colour few pixels wear counts as well as the sand (the soccer game's)."""
    import numpy as np
    px = np.concatenate([np.asarray(f.convert('RGB')).reshape(-1, 3) for f in frames[::max(1, len(frames) // 14)]])
    seen, n = np.unique(px, axis=0, return_counts=True)
    row = np.repeat(seen, np.ceil(n ** 0.45).astype(int), axis=0).astype(np.uint8)
    row = row[:len(row) // 256 * 256].reshape(-1, 256, 3)
    return Image.fromarray(row, 'RGB').quantize(colours, method=Image.MEDIANCUT, kmeans=1)


def save_gif(frames, path, scale=2, colours=250, sample=None):
    pal = palette(sample or frames, colours)
    ims = [f.convert('RGB').quantize(palette=pal, dither=Image.NONE).resize((f.width * scale, f.height * scale), Image.NEAREST) for f in frames]
    ims[0].save(path, save_all=True, append_images=ims[1:], duration=1000 // FPS, loop=0, optimize=False, disposal=1)


_p = {}


def _job(a):
    name, t, bar = a
    if name not in _p:
        _p[name] = CLIPS[name]()
    return paint(_p[name], t, bar)


def render(name, bar=True, times=None):
    p = CLIPS[name]()
    times = times or [i / FPS for i in range(int(p.length * FPS))]
    cast.warm(sorted({(m.who, m.fit, m.anim, m.i, m.way) for t in times for m in p.state(t)[0]}))
    with ProcessPoolExecutor(4) as ex:
        return p, times, list(ex.map(_job, [(name, t, bar) for t in times], chunksize=6))


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for n in CLIPS:
        low = [c for c in crossings(CLIPS[n]()) if c[1] < 1.78]
        assert not low, (n, 'goes through the net', low)
    for n in [a for a in sys.argv[2:] if not a.startswith('--')] or list(CLIPS):
        if '--sheet' in sys.argv:
            long_ = CLIPS[n]().length
            _, _, ims = render(n, times=[(i + 0.5) * long_ / 24 for i in range(24)])
            sh = Image.new('RGB', (6 * 242, 4 * 264))
            for i, im in enumerate(ims):
                sh.paste(im.convert('RGB'), (i % 6 * 242, i // 6 * 264))
            sh.save(os.path.join(out, 'sheet-%s.png' % n))
        else:
            save_gif(render(n)[2], os.path.join(out, 'clip-%s.gif' % n))
        print(n)
