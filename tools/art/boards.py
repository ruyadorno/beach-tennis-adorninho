"""The screens side by side, for looking them over: python3 tools/art/boards.py DIR (where the others wrote theirs)."""
import os
import sys

from PIL import Image

d = sys.argv[1]
BACK = (24, 16, 48)


def strip(names, out, size=None, gap=16):
    ims = [Image.open(os.path.join(d, n + '.png')).convert('RGB') for n in names]
    if size:
        ims = [i.resize((size, size), Image.NEAREST) for i in ims]
    w, h = ims[0].size
    sheet = Image.new('RGB', (len(ims) * (w + gap) - gap, h), BACK)
    for k, i in enumerate(ims):
        sheet.paste(i, (k * (w + gap), 0))
    sheet.save(os.path.join(d, out + '.png'), optimize=True)


strip(['console-' + n for n in ('title', 'partner', 'outfit', 'ladder')], 'board-before-a-match')
strip(['console-' + n for n in ('serve', 'smash', 'dive', 'deciding')], 'board-match')
strip(['screen-' + n for n in ('won', 'over', 'initials', 'runs')], 'board-after-a-match', 480)
strip(['screen-' + n for n in ('tips', 'album', 'postcard')], 'board-extras', 480)
strip(['screen-smash', 'screen-side'], 'board-views', 480)
for n in ('moves', 'kit'):
    i = Image.open(os.path.join(d, 'sheet-%s.png' % n))
    k = 2
    i.resize((i.width * k, i.height * k), Image.NEAREST).save(os.path.join(d, 'sheet-%s-big.png' % n), optimize=True)
