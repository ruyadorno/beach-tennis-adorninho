"""One frame of one person in one outfit, kept on disk once it has been rendered."""
import hashlib
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

for _v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS"):     # a process to a core is plenty
    os.environ.setdefault(_v, "1")

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FUGA = os.environ.get('FUGA', os.path.join(HERE, '..', '..', '..', 'fuga-de-adorninho'))
SOCCER = os.environ.get('SOCCER', os.path.join(HERE, '..', '..', '..', 'beach-soccer-adorninho'))
sys.path.insert(1, os.path.join(FUGA, 'tools', 'art'))
import clubs      # noqa: E402
import figure     # noqa: E402
import people     # noqa: E402
import tennis_anims as TA   # noqa: E402

CACHE = os.path.join(HERE, '.cache')
W, H, FEET = figure.W, figure.H, figure.FEET_ROW
_mem = {}

# How somebody is turned: body and head, in degrees. 0 is the profile, 90 faces us, -90 has his back to us.
# 'n' plays from the near side of the net, looking away over his right shoulder. 's' plays from the far side.
WAY = {'n': (-62, -50), 's': (62, 68), 'nl': (-118, -130), 'sl': (118, 112), 'nn': (-90, -90), 'ss': (90, 90), 'e': (22, 40), 'w': (158, 140), 'ne': (-38, -26), 'nw': (-142, -154), 'se': (40, 52), 'sw': (140, 128)}

LEFT = {'nl': (-118, -130), 'sl': (118, 112), 'n': (-118, -130), 's': (118, 112)}      # for what is hit on the other side of the body, which would hide it
BACKHANDED = ('backhand', 'veronica')

# An outfit: pattern, three colours, shorts, visor and the racket's edge. One colour family to a pair.
OUTFITS = {
    'hibisco': dict(name='HIBISCO', pattern='yoke', a='#ff3f8e', b='white', c='#ffd23a', shorts='#2a2a4a', hat='white', rim='#ff3f8e'),
    'mar':     dict(name='MAR', pattern='sleeves', a='#1fb7b0', b='white', c='#1f6fd6', shorts='white', hat='#1fb7b0', rim='#1fd0c8'),
    'acai':    dict(name='ACAI', pattern='plain', a='#6a2a7a', b='white', c='#c8f03a', shorts='#3a1840', hat='#c8f03a', rim='#a04ae8'),
    'caju':    dict(name='CAJU', pattern='hoops', a='#ff7a2a', b='#ffd23a', c='#ffffff', shorts='white', hat='#ff7a2a', rim='#ff8a2c'),
    'limao':   dict(name='LIMAO', pattern='sash', a='#4cb83c', b='white', c='white', shorts='#1f5a34', hat='white', rim='#8ae03a'),
    'noite':   dict(name='NOITE', pattern='chest', a='black', b='#ffd23a', c='#ffd23a', shorts='black', hat='black', rim='#ffc830'),
}
# the skirt that goes with each: the strongest colour in a woman's outfit
SKIRT = {'hibisco': '#ff3f8e', 'mar': '#1f6fd6', 'acai': '#a6e85a', 'caju': '#ffc23a', 'limao': '#a6e85a', 'noite': '#ffd23a'}
SKIRTED = {'menina', 'vovo', 'palha', 'profa', 'jujuba', 'capita', 'duda', 'nina', 'sol', 'canhota'}
# who wears a visor, over hair that has room for one
VISOR = {'adorninho', 'menina', 'jujuba', 'duda', 'nina', 'capita', 'turista'}


def pose_of(who, outfit, anim, i, way):
    bare = anim.startswith('-')       # with nothing in his hand
    anim = anim.lstrip('-')
    n, fn, _, _ = TA.ANIMS[anim]
    base = people.looks(who)
    coded = outfit == 'coded'      # in no colours yet (code_kit.py)
    o = OUTFITS['hibisco' if coded or outfit == 'aloha' else outfit]
    own = outfit == 'aloha'       # Adorninho in his own shirt, before he has an outfit
    p = dict(base)
    keep = p.get('face')
    p.update(fn(i % n))
    p['body_yaw'], p['head_yaw'] = LEFT[way] if anim in BACKHANDED and way in LEFT else WAY[way]
    if keep and p.get('face', 'smile') == 'smile':
        p['face'] = keep
    if own:
        p['outfit'] = 'aloha'
        if bare:
            p.pop('racket', None)
        return p
    p['mats'] = dict(base.get('mats', {}), jA=clubs.tones(o['a']), jB=clubs.tones(o['b']), jC=clubs.tones(o['c']), sh=clubs.tones(o['shorts']), rim=clubs.tones(o['rim'])[1:])
    p['pattern'], p['trim'] = o['pattern'], True
    if coded:
        p['coded'] = True
    if who in SKIRTED:
        p['skirt'] = (0, 0.5, 0.9, 0.5)[i % 4] if anim in ('run', 'back', 'side', 'smash', 'serve', 'celebrate') else 0.2
        p['mats']['sh'] = clubs.tones(SKIRT['hibisco' if coded else outfit])
    if who in VISOR:
        p['visor'] = True
        p['mats']['hat'] = clubs.tones(o['hat'])[1:]
    if base.get('hair') == 'pony':
        p['swing'] = [0, 1.2, 2.0, 0.8][i % 4] if anim in ('run', 'back', 'side') else 0
    return p


_src = None


def path_of(pose):
    global _src
    if _src is None:
        _src = hashlib.sha1((open(os.path.join(HERE, 'figure.py')).read() + open(os.path.join(HERE, 'sdf.py')).read() + open(os.path.join(HERE, 'code_kit.py')).read().split('def sign')[0]).encode()).hexdigest()
    return os.path.join(CACHE, hashlib.sha1((_src + json.dumps(pose, sort_keys=True)).encode()).hexdigest() + '.png')


def _render(pose):
    path = path_of(pose)
    if not os.path.exists(path):
        tmp = path + '.%d' % os.getpid()
        figure.sprite(pose.get('outfit', 'kit'), pose).save(tmp, 'PNG')
        os.replace(tmp, path)
    return path


def warm(jobs):
    """Renders many frames at once: jobs are (who, outfit, anim, frame, way)."""
    os.makedirs(CACHE, exist_ok=True)
    todo = {path_of(p): p for p in (pose_of(*j) for j in jobs)}
    todo = [p for k, p in todo.items() if not os.path.exists(k)]
    if todo:
        with ProcessPoolExecutor(4) as ex:
            list(ex.map(_render, todo))
    return len(todo)


def frame(who, outfit, anim, i=0, way='n'):
    k = (who, outfit, anim, i, way)
    if k not in _mem:
        os.makedirs(CACHE, exist_ok=True)
        _mem[k] = Image.open(_render(pose_of(*k))).convert('RGBA')
    return _mem[k]


def racket_at(who, outfit, anim, i, way):
    """Where the middle of the racket is, in pixels right of the feet and up from the sand."""
    _, _, info = figure.build('kit', pose_of(who, outfit, anim, i, way))
    x, y, _ = info['racket'][0]
    return x, y
