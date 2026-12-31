"""The sixteen clubs: what they are called, what they wear, and the head on their crest."""
import colorsys


def ramp(h, n=5):
    """Five tones of one colour, dark to light, the shadows a little cooler."""
    h = h.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    out = []
    for v in ((0.42, 0.70, 1.0, None, None) if n == 5 else (0.6, 0.82, 1.0, None)):
        if v is not None:
            c = (r * v, g * v, min(1, b * v + (1 - v) * 0.10))
        else:
            t = 0.22 if len(out) == 3 else 0.48
            c = (r + (1 - r) * t, g + (1 - g) * t, b + (1 - b) * t)
        out.append('#%02x%02x%02x' % tuple(int(round(max(0, min(1, k)) * 255)) for k in c))
    return out


WHITE = ['#7f8cb4', '#b9c6e4', '#e6edfa', '#ffffff', '#ffffff']
BLACK = ['#0a0a12', '#15151f', '#232331', '#38384c', '#5a5a76']


def tones(c):
    return WHITE if c == 'white' else BLACK if c == 'black' else ramp(c)


# id: name, short code, jersey pattern, colours A, B, C, shorts, second kit (pattern, A, B, C, shorts)
CLUBS = {
    'foxes':     dict(name='THE FOXES', code='FOX', pattern='plain', a='#1f55d8', b='white', c='white', shorts='white'),
    'roosters':  dict(name='THE ROOSTERS', code='ROO', pattern='stripes', a='black', b='white', c='white', shorts='black'),
    'porks':     dict(name='THE PORKS', code='POR', pattern='plain', a='#138a45', b='white', c='white', shorts='white'),
    'vultures':  dict(name='THE VULTURES', code='VUL', pattern='hoops', a='#d8202c', b='black', c='black', shorts='black'),
    'hawks':     dict(name='THE HAWKS', code='HAW', pattern='plain', a='white', b='black', c='black', shorts='black'),
    'saints':    dict(name='THE SAINTS', code='SAI', pattern='chest', a='white', b='#e02430', c='black', shorts='white'),
    'whales':    dict(name='THE WHALES', code='WHA', pattern='sleeves', a='white', b='#9fd8f0', c='#2a9ad0', shorts='white'),
    'tophats':   dict(name='THE TOP HATS', code='TOP', pattern='tristripes', a='#8e1a3e', b='#16804e', c='white', shorts='white'),
    'musketeers': dict(name='THE MUSKETEERS', code='MUS', pattern='tristripes', a='#48a8e8', b='black', c='white', shorts='black'),
    'whirlwinds': dict(name='THE WHIRLWINDS', code='WHI', pattern='plain', a='#e02828', b='white', c='white', shorts='white'),
    'admirals':  dict(name='THE ADMIRALS', code='ADM', pattern='sash', a='black', b='white', c='white', shorts='black'),
    'hounds':    dict(name='THE HOUNDS', code='HOU', pattern='halves', a='black', b='white', c='white', shorts='white'),
    'capes':     dict(name='THE CAPES', code='CAP', pattern='trihoops', a='#2468d8', b='white', c='#e02c34', shorts='#2468d8'),
    'lions':     dict(name='THE LIONS', code='LIO', pattern='yoke', a='black', b='#d0202c', c='#f0b820', shorts='#d0202c'),
    'opossums':  dict(name='THE OPOSSUMS', code='OPO', pattern='stripes', a='#e02c3c', b='white', c='white', shorts='#e02c3c'),
    'dolphins':  dict(name='THE RIVER DOLPHINS', code='DOL', pattern='plain', a='#16286e', b='#ff8ab8', c='#ff8ab8', shorts='#16286e'),
}
ORDER = list(CLUBS)
REFEREE = dict(name='REFEREE', pattern='sleeves', a='#ff4fa0', b='black', c='black', shorts='black')


def kit(club):
    """What a pose needs to be dressed for a club."""
    k = REFEREE if club == 'referee' else CLUBS[club]
    return dict(pattern=k['pattern'], trim=True, mats=dict(jA=tones(k['a']), jB=tones(k['b']), jC=tones(k['c']), sh=tones(k['shorts'])))
