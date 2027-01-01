import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { TITLE } from '../audio/songs';
import { CLASSES } from '../game/levels';
import { personOf } from '../game/people';
import { LAST, type Run, gamesOf, levelOf } from '../game/run';
import { fill } from '../game/share';
import { freshMenu, readPick } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { Backing } from '../views/backing';
import { lookOf } from '../views/scenery';
import { INK } from '../views/ui';
import { far, heads, loadPeople, near } from '../views/wardrobe';

const TOP = 20;
const STEP = 34;
const SAND = 0xe2be7e;

/** What a class is called: the last one is the final. */
export const className = (level: number): string => (level === LAST - 1 ? STR.ladder.final : fill(STR.ladder.name, { c: CLASSES[level]! }));

/** Up the five classes, one pair to a rung: who was beaten, who is next, and a question mark over the rest. */
export class LadderScene extends Phaser.Scene {
  private back!: Backing;
  private run!: Run;
  private kept = false;
  private arrow!: Phaser.GameObjects.BitmapText;
  private frame!: Phaser.GameObjects.Rectangle;
  private t = 0;

  constructor() {
    super('Ladder');
  }

  preload(): void {
    const run = storage.run();
    if (!run) return;
    // What the match will need, while the ladder is looked at.
    const [c, d] = run.pairs[levelOf(run)]!;
    loadPeople(this, ['everybody', near('adorninho'), near(run.mate), far(c), far(d)]);
  }

  create(): void {
    const run = storage.run();
    if (!run) {
      this.scene.start('Title');
      return;
    }
    this.run = run;
    this.t = 0;
    const at = levelOf(run);
    const so = storage.match(run);
    this.kept = so !== undefined;
    fitCamera(this).setBackgroundColor('#120e16');
    this.back = new Backing(this, className(at), 0.84, lookOf(at));
    const { ui } = this.back;
    ui.add(this.add.rectangle(24, TOP + 4, 2, STEP * LAST - 8, 0x7868be).setOrigin(0, 0), ui.depth - 0.3);
    ui.add(this.add.rectangle(42, TOP + 4, 2, STEP * LAST - 8, 0x7868be).setOrigin(0, 0), ui.depth - 0.3);
    CLASSES.forEach((_, level) => {
      const y = TOP + (LAST - 1 - level) * STEP;
      const [on, won] = [level === at, level < at];
      const box = ui.add(this.add.rectangle(54, y, 180, STEP - 4, on ? 0x2c205c : 0x1c143c).setOrigin(0, 0).setStrokeStyle(1, on ? INK.yellow : 0x4a3a8c), ui.depth - 0.2);
      if (on) this.frame = box;
      ui.add(this.add.image(34, y + 15, 'badges', level).setAlpha(level <= at ? 1 : 0.35), ui.depth + 0.1);
      ui.add(this.add.rectangle(20, y + 7, 28, 16, INK.dark).setOrigin(0, 0));
      if (level <= at) {
        heads(this, run.pairs[level]!, run.wear[level]!, `heads-${level}`);
        [0, 1].forEach((k) => {
          ui.add(this.add.rectangle(58 + k * 28, y + 3, 25, 24, SAND).setOrigin(0, 0), ui.depth - 0.1);
          ui.add(this.add.image(58 + k * 28, y + 4, `heads-${level}`, k).setOrigin(0, 0).setAlpha(won ? 0.45 : 1));
        });
      } else [0, 1].forEach((k) => {
        ui.add(this.add.rectangle(58 + k * 28, y + 3, 25, 24, 0x281e54).setOrigin(0, 0), ui.depth - 0.1);
        ui.text(71 + k * 28, y + 11, '?', 0x6a5ab8);
      });
      const [a, b] = run.pairs[level]!.map((p) => personOf(p).name) as [string, string];
      ui.text(118, y + 3, level <= at ? `${a} + ${b}` : '? + ?', on ? INK.white : INK.dim, 'tiny', 0);
      ui.text(118, y + 11, STR.ladder.places[lookOf(level)], on ? INK.pink : INK.dim, 'tiny', 0);
      const [us, them] = run.results[level] ?? [0, 0];
      ui.text(118, y + 19, won ? fill(STR.ladder.won, { us, them }) : fill(STR.ladder.best, { n: gamesOf(level) }), on ? INK.yellow : won ? 0x5adca0 : INK.dim, 'tiny', 0);
    });
    this.arrow = ui.text(6, TOP + (LAST - 1 - at) * STEP + 12, '>', INK.yellow, 'arcade', 0);

    // The two of them, and what they have so far.
    const y = TOP + LAST * STEP;
    ui.panel(6, y, 228, 30);
    heads(this, ['adorninho', run.mate], run.outfit, 'heads-us');
    [0, 1].forEach((k) => {
      ui.add(this.add.rectangle(10 + k * 28, y + 3, 25, 24, SAND).setOrigin(0, 0), ui.depth - 0.1);
      ui.add(this.add.image(10 + k * 28, y + 4, 'heads-us', k).setOrigin(0, 0));
    });
    ui.text(70, y + 6, `ADORNINHO + ${personOf(run.mate).name}`, INK.white, 'tiny', 0);
    const live = so ? ` ${so.games[0]}-${so.games[1]}` : '';
    ui.text(70, y + 16, `${STR.tally.total} ${String(run.points + (so?.score ?? 0)).padStart(6, '0')}${live && `  ${STR.tally.games}${live}`}`, INK.yellow, 'tiny', 0);
    ui.legend([
      { intents: ['power'], text: STR.ladder.go },
      // Nobody leaves in the middle of a match.
      ...(this.kept ? [] : [{ intents: ['stick' as const], text: STR.ladder.partner }]),
      { intents: ['touch'], text: STR.ladder.leave },
    ]);
    hud.set({ score: run.points + (so?.score ?? 0), match: at + 1, games: so?.games ?? [0, 0], points: ['0', '0'] });
    freshMenu();
  }

  override update(_time: number, deltaMs: number): void {
    if (!this.back || !this.scene.isActive()) return;
    music.play(TITLE);
    const dt = Math.min(0.05, deltaMs / 1000);
    this.t += dt;
    this.back.update(dt);
    const lit = Math.floor(this.t * 4) % 2 === 0;
    this.arrow.setAlpha(lit ? 1 : 0.5);
    this.frame.setStrokeStyle(1, lit ? INK.yellow : INK.white);
    const { dx, dy, go, back } = readPick();
    if (go) {
      sfx('confirm');
      this.scene.start('Match', { run: this.run });
    } else if (back) {
      sfx('blip');
      this.scene.start('Title');
    } else if ((dx || dy) && !this.kept) {
      sfx('blip');
      this.scene.start('Partner', { run: this.run });
    }
  }
}
