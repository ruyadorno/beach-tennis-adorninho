# Adorninho's Beach Tennis

Two-a-side beach tennis with Adorninho, in the console of [Adorninho's Escape](https://github.com/ruyadorno/fuga-de-adorninho).

**Status: mockups, for review.** There is no game here yet. The pictures in [`docs/design/`](docs/design/) are drawn by the scripts in `tools/art/`, and the points in the clips are written by hand.

![A point in the mockup](docs/design/clip-console.gif)

## Drawing the mockups

The scripts need Python 3 with NumPy and Pillow, Node with Playwright, and checkouts of `fuga-de-adorninho` and `beach-soccer-adorninho` beside this one (or their paths in `FUGA` and `SOCCER`), with `npm ci` run in both. They use the fonts and the beach of the first, and the sand, the stand and the boards of the second.

```
python3 tools/art/screens.py OUT      # every screen and sheet, or name some
python3 tools/art/clips.py OUT        # the clips: point, save, leave (--sheet for a page of stills)
```

To put them in the console, run the soccer game's dev server (`npx vite --port 5198` in its checkout) and then:

```
node tools/art/console.cjs http://localhost:5198/ OUT name=score,match,games,points
python3 tools/art/console_clip.py http://localhost:5198/ OUT/clip-console.gif
python3 tools/art/boards.py OUT
```

- `figure.py`, `sdf.py`, `people.py` and `clubs.py` come from the soccer game. `figure.py` gained a racket and a visor.
- `tennis_anims.py` holds the moves, `cast.py` the outfits and the ways somebody can be turned.
- `court.py` is the court in its three places, and the rule from metres to pixels.
- `clips.py` plays a point out. It refuses one whose ball goes through the net.

## License

Copyright © 2026 Ruy Adorno. All rights reserved until the license files are added.
