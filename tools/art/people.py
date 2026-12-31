"""Everybody who plays: Adorninho, the thirty-one people he can pick from, and the referee.

A person is a head (hair, face, what they wear on it), a skin, a build, and five numbers. What
they wear below the neck is their club's (clubs.py). The first eight are the beach of the tsunami
game, the next four come from the Escape game and two from the coconut game; the other seventeen are new.
"""
from clubs import ramp

DARK = ['#3a1c14', '#5e3020', '#8a4c30', '#b06a44', '#cc8a5c', '#e6ac80']
DEEP = ['#26120e', '#3e2018', '#5e3424', '#7e4a32', '#9c6444', '#c08a64']
BROWN = ['#5a2c1e', '#8a4a30', '#b06a44', '#cc8a5e', '#e0a67a', '#f0c49a']
TAN = ['#7a3e2a', '#a85e3c', '#cc8454', '#e6a674', '#f6c698', '#ffe2bc']
FAIR = ['#a85a48', '#d88a68', '#f0b090', '#fccdb0', '#ffe4d0', '#fff4e8']
RUDDY = ['#8a3a30', '#c0604a', '#e08a68', '#f2a888', '#ffc8a8', '#ffe4d0']
BASE = None
CHEEK = {id(DARK): ['#a0583c', '#b06a44'], id(DEEP): ['#7a4030', '#8a4c38'], id(BROWN): ['#c87860', '#d88a70'], id(TAN): ['#e88a70', '#f09a84'],
         id(FAIR): ['#f8a090', '#ffb4a4'], id(RUDDY): ['#e0604a', '#ea7058']}

COAL = ['#06060a', '#0e0e16', '#191924', '#282838', '#3e3e56', '#6a6a8c']
CHOC = ['#1c0c04', '#341808', '#52280e', '#723c18', '#986028', '#c89048']
CHESTNUT = ['#3a1c08', '#5a2e10', '#7a4418', '#a05e24', '#c88038', '#f0b060']
STRAW = ['#6a3c10', '#96601c', '#c08a2c', '#e0b048', '#f4d070', '#fff0a8']
SUN = ['#6a4a10', '#94701c', '#c09a30', '#e4c450', '#f8e488', '#fff8c8']
FIRE = ['#4a1408', '#74200c', '#a03410', '#c85018', '#e87830', '#ffa860']
SILVER = ['#5a5a66', '#7c7c8a', '#a0a0ae', '#c4c4d0', '#e2e2ea', '#ffffff']
IRON = ['#2a2a30', '#44444e', '#62626e', '#84848e', '#a8a8b2', '#d0d0d8']
PINK = ['#7a1450', '#b02478', '#e044a0', '#ff78c0', '#ffa8d8', '#ffd8f0']
TEAL = ['#06404a', '#0c6470', '#149098', '#2cbcb8', '#70e4d8', '#c0fff4']


def look(skin=None, hair=None, style='locks', beard=None, band=None, hat=None, **kw):
    mats = {}
    if skin:
        mats['skin'], mats['blush'] = skin, CHEEK[id(skin)]
    if hair:
        mats['hair'] = hair
        mats['beard'] = hair
    if band:
        mats['band'] = ramp(band)[1:4]
    if hat:
        mats['hat'] = ramp(hat)[1:5]
    out = dict(hair=style, mats=mats, **kw)
    if beard:
        out['beard'] = beard
    return out


# id: (shown name, look, stats PACE SHOT TOUCH STEAL GUARD from 1 to 5, where they come from, a line about them)
STATS = ('PACE', 'SHOT', 'TOUCH', 'STEAL', 'GUARD')
PEOPLE = {
    'banhista':  ('TONHO', look(DARK, None, 'curly'), (4, 3, 4, 2, 2), 'tsunami', 'ALWAYS WET, NEVER TIRED'),
    'turista':   ('GRINGO', look(None, CHESTNUT, 'slick'), (2, 5, 2, 3, 3), 'tsunami', 'SHOOTS FROM THE PARKING LOT'),
    'menina':    ('BIA', look(TAN, CHOC, 'locks'), (5, 2, 4, 3, 1), 'tsunami', 'FASTEST FEET ON THE SAND'),
    'salvavidas': ('SALVA', look(TAN, ['#0c0806', '#1c120c', '#2e1e14', '#44301e', '#5e442c', '#806040'], 'slick', glasses='shades'), (3, 2, 2, 3, 5), 'tsunami', 'NOTHING GETS PAST THE POST'),
    'vendedor':  ('PICOLE', look(DARK, None, 'curly', hat='#f4f8fc', cap='front'), (3, 3, 3, 4, 2), 'tsunami', 'COOL IN FRONT OF GOAL'),
    'vovo':      ('VOVO', look(TAN, SILVER, 'bun', glasses='round'), (1, 4, 5, 3, 2), 'tsunami', 'SEVENTY YEARS OF KEEPIE-UPPIE'),
    'pescador':  ('PESCA', look(DARK, IRON, 'slick', beard='full'), (2, 3, 2, 5, 3), 'tsunami', 'HOOKS THE BALL OFF ANYBODY'),
    'surfista':  ('PARAFINA', look(TAN, SUN, 'long'), (3, 3, 5, 2, 2), 'tsunami', 'RIDES THE BALL LIKE A WAVE'),
    'chefe':     ('O CHEFE', look(RUDDY, SILVER, 'slick', brows='angry', moustache=True, face='grit', bulk=1.2), (1, 5, 1, 5, 3), 'escape', 'STILL THINKS HE IS IN CHARGE'),
    'cafezinho': ('CAFEZINHO', look(BROWN, ['#120a08', '#1e1210', '#2e1c18', '#422a22', '#5a3a2e', '#7a5444'], 'curly'), (5, 3, 3, 2, 2), 'escape', 'THREE CUPS BEFORE KICK-OFF'),
    'palha':     ('PALHA', look(FAIR, STRAW, 'locks', band='#e04aa8', headband=True), (3, 2, 4, 2, 4), 'escape', 'READS EVERY PASS'),
    'brasa':     ('BRASA', look(TAN, FIRE, 'curly'), (3, 5, 3, 3, 1), 'escape', 'HOT HEAD, HOTTER SHOT'),
    'seuze':     ('SEU ZE', look(DARK, COAL, 'slick', moustache=True, extras=[('e', 'head', (-1.2, 9.6, 0.0), (15.5, 1.3, 14.8), 'straw', 'hat', 0.6),
                  ('e', 'head', (-1.6, 12.4, 0.0), (9.2, 5.6, 8.8), 'straw', 'hat', 0.6)]), (1, 3, 3, 3, 5), 'coconut', 'GUARDS HIS CRATES AND HIS GOAL'),
    'cestinha':  ('CESTINHA', look(BROWN, CHOC, 'buzz', band='#1f9a54', headband=True), (4, 2, 3, 5, 1), 'coconut', 'TOOK YOUR COCONUT ONCE'),
    'jamanta':   ('JAMANTA', look(TAN, CHOC, 'buzz', beard='full', bulk=1.45), (1, 5, 2, 3, 4), 'new', 'A LORRY WITH FEET'),
    'canhota':   ('CANHOTA', look(BROWN, PINK, 'mohawk'), (3, 5, 4, 1, 2), 'new', 'ONLY EVER USES HER LEFT'),
    'disco':     ('DISCO', look(DARK, COAL, 'afro', glasses='shades', band='#ffb020', headband=True), (2, 3, 5, 2, 3), 'new', 'PLAYS IN FOUR-FOUR TIME'),
    'tranca':    ('TRANCA', look(DARK, COAL, 'dreads', band='#ffd030'), (4, 3, 5, 2, 1), 'new', 'YOU WILL NOT SEE THE BALL'),
    'profa':     ('PROFA', look(BROWN, CHOC, 'bun', glasses='round'), (2, 2, 4, 4, 3), 'new', 'MARKS HARD, ON PAPER TOO'),
    'mestre':    ('MESTRE', look(DEEP, SILVER, 'bald', beard='full'), (1, 4, 5, 4, 1), 'new', 'INVENTED THE FLICK-UP, HE SAYS'),
    'espiga':    ('ESPIGA', look(FAIR, SUN, 'spiky'), (5, 4, 2, 2, 2), 'new', 'RUNS FIRST, THINKS LATER'),
    'jujuba':    ('JUJUBA', look(FAIR, PINK, 'pony', band='#30c8c0'), (4, 2, 5, 3, 1), 'new', 'SWEET TOUCH'),
    'capita':    ('CAPITA', look(DARK, CHOC, 'pony', band='#e8303c', headband=True), (3, 3, 3, 3, 3), 'new', 'GOOD AT EVERYTHING, LOUDLY'),
    'duda':      ('DUDA', look(TAN, COAL, 'long'), (4, 4, 3, 3, 1), 'new', 'NEVER MISSES A REBOUND'),
    'pipa':      ('PIPA', look(BROWN, COAL, 'buzz', hat='#2c8ae8', cap='back'), (5, 1, 3, 4, 2), 'new', 'HARD TO CATCH, LIKE A KITE'),
    'tanque':    ('TANQUE', look(DEEP, COAL, 'buzz', bulk=1.45), (2, 4, 1, 4, 4), 'new', 'DOES NOT GO ROUND PEOPLE'),
    'nina':      ('NINA', look(FAIR, FIRE, 'pony', band='#ffffff'), (4, 3, 2, 4, 2), 'new', 'SLIDES FOR FUN'),
    'sol':       ('SOL', look(TAN, STRAW, 'bun', band='#ff8a2c', headband=True), (2, 2, 4, 2, 5), 'new', 'CATCHES RAYS AND SHOTS'),
    'galego':    ('GALEGO', look(FAIR, STRAW, 'slick', beard='full'), (2, 4, 3, 2, 4), 'new', 'THROWS THE BALL LIKE AN OAR'),
    'lustre':    ('LUSTRE', look(TAN, COAL, 'bald'), (3, 4, 2, 2, 4), 'new', 'HEADERS LEAVE A SHINE'),
    'violao':    ('VIOLAO', look(BROWN, COAL, 'long', beard='chin', hat='#3a2a5a', cap='front'), (3, 1, 5, 3, 3), 'new', 'PASSES IN TUNE'),
}
ORDER = list(PEOPLE)
HERO = ('ADORNINHO', dict(), (4, 4, 4, 4, 4), 'hero', '')
REF = ('APITO', look(BROWN, COAL, 'slick', moustache=True), None, 'new', '')


def looks(who):
    return dict(HERO[1] if who == 'adorninho' else REF[1] if who == 'apito' else PEOPLE[who][1])


if __name__ == '__main__':
    seen = {}
    for k, v in PEOPLE.items():
        assert v[2] not in seen, (k, seen[v[2]])
        seen[v[2]] = k
    print(len(PEOPLE), 'people, every set of numbers different; totals', sorted(sum(v[2]) for v in PEOPLE.values()))
