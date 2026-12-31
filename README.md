# Adorninho's Beach Tennis

Two-a-side beach tennis with Adorninho, in the console of [Adorninho's Escape](https://github.com/ruyadorno/fuga-de-adorninho).

**Status: proof of concept.** One match can be played, best of three games on the beach: Adorninho and Bia against Trança and Nina, in English, Portuguese and French. The classes, the other courts, partners and outfits, the album and the rest are still mockups.

![The proof of concept](docs/design/poc.png)

## Playing it

```
npm ci
npm run dev        # then open the address it prints
npm run build      # a static page in dist/
```

| | |
| --- | --- |
| Blue joystick | Run. While a button is held, and as the ball is hit, it aims |
| Yellow, touch | A short drop. Still held when the ball is hit, a lob |
| Green, power | A firm volley. On a high ball, a smash |
| Either, nearly out of reach | A dive |
| Serve | Hold a button to fill the bar, aim, let go. Too full is a risk |

On a keyboard the arrows run and aim, **A** is yellow and **S** is green. A gamepad does the same with its stick and its bottom and right buttons. `P` or `Esc` pauses.

The ring on the sand is where to stand. It closes as the ball arrives, and the best moment to press is just before it has closed. Yellow is Adorninho's ball, red is one he can smash, white is his partner's, and a cross is a ball going out.

The ball never bounces: a side has one touch to send it back. Points go 15, 30, 40, and at 40-40 the next one takes the game.

## How it is built

- `src/game/`: the rules, with no picture and no sound. `match.ts` is a whole match in fixed steps, `ball.ts` the flight of the ball, `player.ts` how a racket meets it, `brain.ts` how everybody but Adorninho decides, `score.ts` the score. The same seed and the same orders always play the same match.
- `src/tuning.ts`: every speed, distance and timing, and how good the partner and the rivals are.
- `src/input/`: the joystick, the two buttons, the keyboard and the gamepad, as one order for the match.
- `src/scenes/` and `src/views/`: the pictures. `src/ui/`: the console. `src/audio/`: sound and music, made on the spot. The songs are borrowed from the beach soccer game for now.
- `public/assets/` is painted by `python3 tools/art/export.py`.

`?debug` in the address hands the game to the console as `game`. With it, `&auto` lets the game play Adorninho and `&seed=3` repeats a match. `?match` skips the title.

Before a commit: `npm run lint && npm run typecheck && npm test && npm run build`.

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
