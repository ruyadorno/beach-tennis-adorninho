"""People in no colours yet, so that one sheet a person does for all six outfits. After the beach soccer game's.

A pixel of the top, the shorts or skirt, the visor or the racket's edge says where on the outfit it is and how
light, and nothing about colour. The game paints the outfit in when it is needed (`src/game/dye.ts`).

In a frame off the renderer such a pixel is not quite opaque (alpha 254), with the place in red and green and
the light in blue. In the game's sheets it is opaque, with a blue of 255, the place's row in red and the light
in green: `pack` turns one into the other.
"""
import numpy as np
from PIL import Image

# What is not the top: a place of its own each, past every code a top can have.
SHORTS, SKIRT, HAT, RIM = 60000, 60001, 60002, 60003
SIGN = {SHORTS: 's', SKIRT: 'k', HAT: 'h', RIM: 'r'}
# How many tones each has and how its light bends, as figure.build has them.
SCALES = ((5, 1.0), (5, 0.85), (4, 1.0), (4, 0.9))
CUTS = sorted({round((i / (n - 0.001)) ** (1 / g), 6) for n, g in SCALES for i in range(1, n)})
assert len(CUTS) < 16


def tone(band, scale):
    n, gamma = SCALES[scale]
    lo = CUTS[band - 1] if band else 0
    hi = CUTS[band] if band < len(CUTS) else 1
    return min(n - 1, int(((lo + hi) / 2) ** gamma * (n - 0.001)))


def mark(im, S, matpx, trace, skirt, visor):
    a = np.array(im)
    at = S.matnames.index
    codes = {at('jA'): None, at('sh'): SKIRT if skirt else SHORTS, at('rim'): RIM, **({at('hat'): HAT} if visor else {})}
    for j in range(a.shape[0]):
        for i in range(a.shape[1]):
            kind, y, x = trace[j, i]
            if not kind:
                y, x = j, i
            m = matpx[y, x]
            if m not in codes or not a[j, i, 3]:
                continue
            reg = codes[m] if codes[m] is not None else int(S.region[y, x])
            band = int(np.searchsorted(CUTS, S.lit[y, x], side='right'))
            a[j, i] = (reg >> 8, reg & 255, (0 if kind == 2 else band) + 16 * kind, 254)
    return Image.fromarray(a, 'RGBA').copy()


def sign(reg, n):
    """A place as the game reads it: a letter, or which of the three colours each of the n patterns has there."""
    return SIGN.get(reg) or ''.join(str(reg // 3 ** (n - 1 - p) % 3) for p in range(n))


def pack(im, rows):
    """For the game's sheets. `rows` lists the places met so far, and grows. Every 256 of them take the next 64 greens."""
    a = np.array(im.convert('RGBA'))
    on = a[..., 3] == 254
    assert not ((a[..., 2] == 255) & (a[..., 1] < 192) & (a[..., 3] == 255)).any(), 'a colour that would be taken for an outfit'
    reg = (a[..., 0].astype(int) << 8) + a[..., 1]
    for r in np.unique(reg[on]):
        if int(r) not in rows:
            rows.append(int(r))
        here = on & (reg == r)
        page, row = divmod(rows.index(int(r)), 256)
        a[here, 0], a[here, 1] = row, a[here, 2] + 64 * page
    a[on, 2], a[on, 3] = 255, 255
    return Image.fromarray(a, 'RGBA')
