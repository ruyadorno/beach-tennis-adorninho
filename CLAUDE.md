# Adorninho's Beach Tennis

Two-a-side beach tennis built with Phaser 4, TypeScript and Vite. See README.md for commands and layout.

- This is Phaser **4**, not 3. The guides are in `.claude/skills/` of `fuga-de-adorninho`, the game this one follows. The console, the controls and the figure come from `beach-soccer-adorninho`.
- Logic goes in `src/game/` with no Phaser import and gets a test in `tests/`. A match has to stay the same for the same seed and the same orders: chance comes from `match.rng`, never `Math.random`.
- Every speed, distance and timing lives in `src/tuning.ts`, in metres and seconds. The projection is in `src/views/project.ts` and again in `tools/art/court.py`, which paints the court: change both.
- Interface text lives in `src/strings/`, a file for each language with the same keys. A new text goes into all three, and `tests/words.test.ts` measures it. Words over the sand need the dark behind them.
- Only a racket moves the ball, one touch a side, and it never bounces.
- One press hits. Nothing waits to see what comes next: what is still held when racket and ball meet is what counts.
- Where the racket meets the ball in each move is measured off the model by `tools/art/export.py`. After changing a move, run it and copy `reach` into `RACKET` (`src/game/moves.ts`); `tests/art.test.ts` checks it.
- The arrow over a head and the yellow ring are Adorninho's alone. His partner's ring is white, and red is a ball he can smash.
- Outfits are decoration: they change nothing in play.
- Everybody is painted once in flat regions and dyed when loaded (`src/game/dye.ts`, `tools/art/code_kit.py`). A change to a move means `export.py people` again. A scene gets its people from `src/views/wardrobe.ts`, and lets go of what it does not draw (`tidy`): an iPhone closes a page that takes too much memory. Nothing may grow with the time played.
- The match is drawn from the `Tape` (`src/game/replay.ts`), live or not, never from the `Match`: whatever the picture needs goes into an `Instant`, or it is missing from the replays.
- A match is written down all the time (`Match.saved`, `Tally.saved`) and goes on after a reload, which must never be better than playing on. A `?debug` game is kept apart and earns nothing.
- A tip (`src/game/tips.ts`) is played by the real rules: a change to them has to leave every tip doing what it says (`tests/tips.test.ts`).
- Every scene answers to green (go) and yellow (back) through `readPick`.
- The game plays with no network, and links only to ruyadorno.com (`adorninho.com` is the address people read).
- `LICENSE.md` and `REUSE.toml` say which path is code and which is content: a new folder of code goes into both.
- A push to `main` goes to production. A change players can notice raises `version` in `package.json` and `package-lock.json`.
- The repository is public. No real brand, club or player is named or drawn, and reference photos never go in.
- After a change to what the build carries from npm: `node tools/licenses/notices.mjs`.
- Before a commit: `npm run lint && npm run typecheck && npm test && npm run build`.
