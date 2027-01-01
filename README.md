# Adorninho's Beach Tennis

Two-a-side beach tennis with Adorninho, in the console of [Adorninho's Escape](https://github.com/ruyadorno/fuga-de-adorninho).

**Play it: https://ruyadorno.com/beach-tennis-adorninho/** In English, Portuguese and French, on a phone, with a keyboard or with a gamepad.

![A match, the arena, the partners and the champions](docs/game.png)

Pick an outfit and one of 31 partners, and climb the five classes: D and C on the beach, B and A in the arena, and PRO in the final. One match lost ends the run. There are practice, a story, tips that play themselves, replays of the best points, an album of twenty stickers, the five best runs under three letters, and postcards to share.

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

- `src/game/`: the rules, with no picture and no sound. `match.ts` is a whole match in fixed steps, `ball.ts` the flight of the ball, `player.ts` how a racket meets it, `brain.ts` how everybody but Adorninho decides, `score.ts` the score. `run.ts` is the climb, `people.ts` who everybody is and what they are good at, `outfits.ts` and `dye.ts` what they wear, `tally.ts` and `stickers.ts` what was done and what it earns, `replay.ts` the tape, `tips.ts` the tips. The same seed and the same orders always play the same match.
- `src/tuning.ts`: every speed, distance and timing, and how good each class is.
- `src/input/`: the joystick, the two buttons, the keyboard and the gamepad, as one order for the match.
- `src/scenes/` and `src/views/`: the pictures. `src/ui/`: the console, the postcards, sharing, installing and playing with no network. `src/audio/`: sound and music, made on the spot.
- `src/strings/`: the words, a file for each language.
- `src/storage.ts`: what the browser keeps: the run, the match in it, the album, the best runs, the settings.

`?debug` in the address hands the game to the console as `game`. With it, `&match` goes straight to one, `&level=4` picks the class (0 to 4), `&auto` lets the game play Adorninho and `&seed=3` repeats a match. A game played that way is kept apart and earns nothing.

Before a commit: `npm run lint && npm run typecheck && npm test && npm run build`.

## Putting it out

A push to `main` that passes every check goes to GitHub Pages (`.github/workflows/deploy.yml`). A change players can notice raises `version` in `package.json` and `package-lock.json`, which the title shows.

## Drawing

```
python3 tools/art/export.py            # everything in public/assets, or name parts: court, bits, people
```

Everybody is painted once in an outfit of flat regions, and dyed when loaded, so a change to a move means painting all 32 again (about half an hour).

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

Source-available, not open source: the code is under the PolyForm Noncommercial License 1.0.0, and the art, the music, the words and Adorninho are all rights reserved. [LICENSE.md](LICENSE.md) says which is which.
