"""What the game loads, painted by the same tools as the mock-ups.

    python3 tools/art/export.py            everything
    python3 tools/art/export.py people     only the people (also: court, bits)

Everything goes to public/assets. The layout of the people's sheets, and where the racket is when each shot meets
the ball, are written beside them: tests/art.test.ts holds src/game/moves.ts to both.
"""
import json
import os
import sys

from PIL import Image

import cast
import court as K
import screens

OUT = os.path.join(cast.HERE, '..', '..', 'public', 'assets')
COLS = 16
# The two pairs of the proof of concept, and the side of the net each plays on.
PLAYERS = (('adorninho', 'hibisco', 'n'), ('menina', 'hibisco', 'n'), ('tranca', 'mar', 's'), ('nina', 'mar', 's'))
# The ways each move is drawn: how a player of the near side is turned, and one of the far side.
# 'l' is a ball met on the other side of the body.
WAYS = {
    'n': {'run': {'': 'n', '@e': 'ne', '@w': 'nw'}, 'dive': {'': 'n', '@l': 'nl'}, 'drop': {'': 'n', '@l': 'nl'}, 'lob': {'': 'n', '@l': 'nl'}, 'celebrate': {'': 'ss'}, 'sad': {'': 'se'}},
    's': {'run': {'': 's', '@e': 'se', '@w': 'sw'}, 'dive': {'': 's', '@l': 'sl'}, 'drop': {'': 's', '@l': 'sl'}, 'lob': {'': 's', '@l': 'sl'}, 'celebrate': {'': 'ss'}, 'sad': {'': 'sw'}},
}
MOVES = ('ready', 'run', 'back', 'side', 'serve', 'forehand', 'backhand', 'drop', 'lob', 'smash', 'dive', 'stand', 'celebrate', 'sad')


def save(im, *path):
    p = os.path.join(OUT, *path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, optimize=True)
    print(os.path.relpath(p, OUT), im.size, os.path.getsize(p) // 1024, 'KB')


def export_people():
    layout, at, order = {}, 0, []
    for m in MOVES:
        n, _, ms, hit = cast.TA.ANIMS[m]
        for turn in WAYS['n'].get(m, {'': 'n'}):
            layout[m + turn] = dict(at=at, n=n, ms=ms, **({} if hit is None else {'hit': hit}))
            order += [(m, turn, i) for i in range(n)]
            at += n
    reach = {}
    for who, fit, side in PLAYERS:
        jobs = [(who, fit, m, i, WAYS[side].get(m, {'': side})[turn]) for m, turn, i in order]
        cast.warm(jobs)
        im = Image.new('RGBA', (cast.W * COLS, cast.H * -(-at // COLS)))
        for k, j in enumerate(jobs):
            im.paste(cast.frame(*j), (k % COLS * cast.W, k // COLS * cast.H))
        save(im, 'sprites', who + '.png')
        if side not in reach:       # in metres, from the feet, in the middle of the court
            reach[side] = {}
            for name, m in layout.items():
                if 'hit' in m:
                    x, y = cast.racket_at(who, fit, name.split('@')[0], m['hit'], WAYS[side].get(name.split('@')[0], {'': side})[name[len(name.split('@')[0]):]])
                    reach[side][name] = [round(x / K.across(8), 2), round(y / K.up(8), 2)]
    with open(os.path.join(OUT, 'sprites', 'people.json'), 'w') as f:
        json.dump(dict(w=cast.W, h=cast.H, feet=cast.FEET, cols=COLS, moves=layout, reach=reach), f, indent=1)


def export_court():
    back = Image.new('RGBA', (K.V, K.V), (0, 0, 0, 255))
    K.beach(back, 0, 'back')
    save(back.crop((0, 0, K.V, 62)).convert('RGB'), 'scenery', 'beach-back.png')
    front = Image.new('RGBA', (K.V, K.V), (0, 0, 0, 0))
    K.beach(front, 0, 'front')
    K.tape(front, K.TAPE['beach'])
    save(front, 'scenery', 'beach-front.png')
    n = Image.new('RGBA', (K.V, K.V), (0, 0, 0, 0))
    K.net(n, 0, K.TAPE['beach'], 0.5, K.POST['beach'])
    box = n.getbbox()
    print('net: put the picture at', box[:2])
    save(n.crop(box), 'scenery', 'net.png')
    lg = screens.logo()
    save(lg.crop(lg.getbbox()), 'scenery', 'title.png')


def export_bits():
    im = Image.new('RGBA', (10 * 8, 10))
    for i in range(8):
        im.paste(K.ball(i), (10 * i, 0))
    save(im, 'sprites', 'ball.png')


if __name__ == '__main__':
    for n in sys.argv[1:] or ('court', 'bits', 'people'):
        globals()['export_' + n]()
