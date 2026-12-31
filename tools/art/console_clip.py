"""One clip inside the whole console, its joystick and buttons moving with the play.

    python3 tools/art/console_clip.py http://localhost:5198/ OUT.gif [clip]
"""
import json
import math
import os
import subprocess
import sys
import tempfile

from PIL import Image

import clips

url, out = sys.argv[1:3]
name = sys.argv[3] if len(sys.argv) > 3 else 'point'
p, times, ims = clips.render(name, bar=False)
states, which = [], []
for t in times:
    x, y = clips.stick(p, t)
    if x or y:
        a = round(math.atan2(y, x) / (math.pi / 4)) * math.pi / 4
        x, y = round(math.cos(a), 2), round(math.sin(a), 2)
    now = p.after[1] if p.after and t > p.after[0] else p.score
    pts = '-'.join(now[3])
    s = dict(score=['0147' + ('00' if now is p.score else '50'), '2', '%d-%d' % now[2], pts], stick=[x, y], down=clips.pressed(p, t))
    if s not in states:
        states.append(s)
    which.append(states.index(s))
with tempfile.TemporaryDirectory() as d:
    json.dump(states, open(os.path.join(d, 's.json'), 'w'))
    subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'console.cjs'), url, d, '--states', os.path.join(d, 's.json')], check=True)
    x, y, w, h = json.load(open(os.path.join(d, 'pad.json')))
    pads = [Image.open(os.path.join(d, 'pad-%d.png' % i)).convert('RGB') for i in range(len(states))]
frames = []
for k, im in zip(which, ims):
    f = pads[k].copy()
    f.paste(im.convert('RGB').resize((round(w), round(h)), Image.NEAREST), (round(x), round(y)))
    frames.append(f)
# the colours are chosen from the play, with one look at the console: its leather would take most of them otherwise
clips.save_gif(frames, out, scale=1, sample=[pads[0].resize((270, 450))] + [im.convert('RGB') for im in ims[::16]])
print(len(states), 'states', len(frames), 'frames', (x, y, w, h))
