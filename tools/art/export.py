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
import code_kit
import court as K
import figure
import people
import screens

OUT = os.path.join(cast.HERE, '..', '..', 'public', 'assets')
COLS = 16
# The ways each move is drawn: how a player of the near side is turned, and one of the far side.
# 'l' is a ball met on the other side of the body, and for the tap whoever stands on the left.
WAYS = {
    'n': {'run': {'': 'n', '@e': 'ne', '@w': 'nw'}, 'dive': {'': 'n', '@l': 'nl'}, 'drop': {'': 'n', '@l': 'nl'}, 'lob': {'': 'n', '@l': 'nl'}, 'tap': {'': 'ss', '@l': 'nn'}, 'celebrate': {'': 'ss'}, 'sad': {'': 'se'}},
    's': {'run': {'': 's', '@e': 'se', '@w': 'sw'}, 'dive': {'': 's', '@l': 'sl'}, 'drop': {'': 's', '@l': 'sl'}, 'lob': {'': 's', '@l': 'sl'}, 'tap': {'': 'ss', '@l': 'nn'}, 'celebrate': {'': 'ss'}, 'sad': {'': 'sw'}},
}
MOVES = ('ready', 'run', 'back', 'side', 'serve', 'forehand', 'backhand', 'drop', 'lob', 'smash', 'gancho', 'veronica', 'block', 'dive', 'stand', 'tap', 'celebrate', 'sad')
EVERYBODY = ['adorninho'] + people.ORDER
# The small sheet of everybody, for the screens around the matches: a row a person, and what is in it.
EXTRAS = [('stand', i, 'se') for i in range(4)] + [('celebrate', i, 'ss') for i in range(6)] + [('sad', i, 'se') for i in range(2)]
# Adorninho in his own shirt, for the story. A dash is with nothing in his hand.
STORY = {'walk': ('-run', 'e'), 'idle': ('-stand', 'e'), 'hold': ('stand', 'se'), 'ready': ('ready', 'e'), 'forehand': ('forehand', 'e'), 'smash': ('smash', 'e'), 'celebrate': ('celebrate', 'ss'), 'wow': ('-celebrate', 'ss')}


def save(im, *path):
    p = os.path.join(OUT, *path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, optimize=True)
    print(os.path.relpath(p, OUT), im.size, os.path.getsize(p) // 1024, 'KB')


def paste(jobs, dress=lambda im: im, cols=COLS):
    cast.warm(jobs)
    im = Image.new('RGBA', (cast.W * cols, cast.H * -(-len(jobs) // cols)))
    for k, j in enumerate(jobs):
        im.paste(dress(cast.frame(*j)), (k % cols * cast.W, k // cols * cast.H))
    cast._mem.clear()
    return im


def export_people():
    """Two sheets a person, one for each side of the net, in no colours yet. What a sheet says of places goes beside it."""
    layout, at, order = {}, 0, []
    for m in MOVES:
        n, _, ms, hit = cast.TA.ANIMS[m]
        for turn in WAYS['n'].get(m, {'': 'n'}):
            layout[m + turn] = dict(at=at, n=n, ms=ms, **({} if hit is None else {'hit': hit}))
            order += [(m, turn, i) for i in range(n)]
            at += n
    rows = []
    dress = lambda im: code_kit.pack(im, rows)   # noqa: E731
    for who in EVERYBODY:
        for side in 'n' if who == 'adorninho' else 'ns':
            save(paste([(who, 'coded', m, i, WAYS[side].get(m, {'': side})[turn]) for m, turn, i in order], dress), 'people', '%s-%s.png' % (who, side))
    save(paste([(who, 'coded', *e) for who in EVERYBODY for e in EXTRAS], dress, len(EXTRAS)), 'people', 'everybody.png')
    own, jobs = {}, []
    for name, (anim, way) in STORY.items():
        n, _, ms, _ = cast.TA.ANIMS[anim.lstrip('-')]
        own[name] = dict(at=len(jobs), n=n, ms=ms)
        jobs += [('adorninho', 'aloha', anim, i, way) for i in range(n)]
    save(paste(jobs), 'people', 'own.png')
    reach = {}
    for who, side in (('adorninho', 'n'), ('tranca', 's')):       # in metres, from the feet, in the middle of the court
        reach[side] = {}
        for name, m in layout.items():
            if 'hit' in m:
                move, _, turn = name.partition('@')
                x, y = cast.racket_at(who, 'coded', move, m['hit'], WAYS[side].get(move, {'': side})['@' + turn if turn else ''])
                reach[side][name] = [round(x / K.across(8), 2), round(y / K.up(8), 2)]
    regions = [code_kit.sign(r, len(figure.PATTERNS)) for r in rows]
    assert len(regions) <= 3 * 256
    with open(os.path.join(OUT, 'people', 'people.json'), 'w') as f:
        json.dump(dict(w=cast.W, h=cast.H, feet=cast.FEET, cols=COLS, moves=layout, own=own, reach=reach, regions=regions,
                       everybody=dict(order=EVERYBODY, cols=len(EXTRAS), stand=0, celebrate=4, sad=10)), f, separators=(',', ':'))
    print(len(regions), 'places')


CODES = dict(adorninho='ADO', banhista='TON', turista='GRI', menina='BIA', salvavidas='SAL', vendedor='PIC', vovo='VOV', pescador='PES', surfista='PAR', chefe='CHE', cafezinho='CAF', palha='PAL', brasa='BRA', seuze='SEU', cestinha='CES', jamanta='JAM',
             canhota='CAN', disco='DIS', tranca='TRA', profa='PFA', mestre='MES', espiga='ESP', jujuba='JUJ', capita='CAP', duda='DUD', pipa='PIP', tanque='TAN', nina='NIN', sol='SOL', galego='GAL', lustre='LUS', violao='VIO')


def export_data():
    """What the game needs to know of the outfits and the people that is decided here."""
    def wear(k):
        o = cast.OUTFITS[k]
        t = [cast.clubs.tones(o[q]) for q in ('a', 'b', 'c', 'shorts')] + [cast.clubs.tones(cast.SKIRT[k])] + [cast.clubs.tones(o[q])[1:] for q in ('hat', 'rim')]
        return dict(pattern=figure.PATTERNS.index(o['pattern']), colour=o['rim'], tones=t)
    out = dict(
        # For each band of light, the tone in each kind of colour (code_kit.SCALES).
        bands=[[code_kit.tone(b, k) for k in range(len(code_kit.SCALES))] for b in range(len(code_kit.CUTS) + 1)],
        outfits={k: wear(k) for k in cast.OUTFITS},
        people={k: dict(name=v[0], code=CODES[k], stats=dict(zip(('pace', 'smash', 'touch', 'reach', 'serve'), v[2]))) for k, v in {'adorninho': people.HERO, **people.PEOPLE}.items()})
    with open(os.path.join(cast.HERE, '..', '..', 'src', 'game', 'wardrobe.json'), 'w') as f:
        json.dump(out, f, separators=(',', ':'))


def export_court():
    """Each place in three: what is behind the sand, moving where somebody is there to move, the sand, and the net."""
    blank = lambda: Image.new('RGBA', (K.V, K.V), (0, 0, 0, 0))     # noqa: E731
    for name in ('beach', 'sunset', 'arena', 'final'):
        place = 'beach' if name == 'sunset' else name
        dusk = (lambda im: K.UI.light(im, 'sunset')) if name == 'sunset' else K.night if name == 'arena' else (lambda im: im)
        front = blank()
        if place == 'beach':
            back = Image.new('RGBA', (K.V, K.V), (0, 0, 0, 255))
            K.beach(back, 0, 'back', 'sunset' if name == 'sunset' else 'noon')
            save(back.crop((0, 0, K.V, 62)).convert('RGB'), 'scenery', name + '-back.png')
            K.beach(front, 0, 'front')
            K.tape(front, K.TAPE[place])
            save(dusk(front), 'scenery', name + '-front.png')
        else:
            top = 58
            shots = [(i, False) for i in range(10)] if place == 'arena' else [(i, joy) for joy in (False, True) for i in range(12)]
            sheet = Image.new('RGB', (K.V, top * len(shots)))
            for k, (i, joy) in enumerate(shots):
                im = Image.new('RGBA', (K.V, K.V), (0, 0, 0, 255))
                K.arena(im, i / 5 + 0.01) if place == 'arena' else K.final(im, i / 5 + 0.01, joy)
                if k == 0:
                    front.paste(im.crop((0, top, K.V, K.V)), (0, top))
                sheet.paste(dusk(im).crop((0, 0, K.V, top)).convert('RGB'), (0, top * k))
            save(sheet.quantize(192, dither=0), 'scenery', name + '-back.png')
            K.tape(front, K.TAPE[place])
            save(dusk(front), 'scenery', name + '-front.png')
        n = blank()
        K.net(n, 0, K.TAPE[place], 0.5, K.POST[place])
        box = n.getbbox()
        print('net: put the picture at', box[:2])
        save(dusk(n).crop(box), 'scenery', name + '-net.png')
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
