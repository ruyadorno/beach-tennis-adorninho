import Phaser from 'phaser';
import { DEBUG } from '../app';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { TITLE } from '../audio/songs';
import { GAME_URL, VIEW } from '../config';
import { type Run, isChampion, levelOf, reachedBy } from '../game/run';
import { type Initials, LETTERS, initialsText, startInitials, stepInitials } from '../game/initials';
import { addScore, isoDay } from '../game/leaderboard';
import { type RunEnd, runText } from '../game/share';
import { freshMenu, readPick } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { paintPostcard } from '../ui/postcard';
import { type ShareCard, shareSheet, toFile } from '../ui/share';
import { fitCamera } from '../view';
import { Backing } from '../views/backing';
import { lookOf } from '../views/scenery';
import { INK } from '../views/ui';

/** How long the letters have to stand still before the postcard with them is painted, in seconds. */
const SETTLED = 0.15;

/** A run as a postcard, with a line that dares whoever reads it. */
export function runCard(run: RunEnd): ShareCard {
  const dare = storage.dare();
  return {
    picture: () => paintPostcard(run),
    text: runText(run, GAME_URL, dare && run.score > dare.score ? dare : undefined),
    fileName: `adorninho-${run.name.toLowerCase()}-${run.score}`,
  };
}

/** After every run: three letters for the board. The stick changes them, green goes on and yellow goes back. */
export class InitialsScene extends Phaser.Scene {
  private back!: Backing;
  private of!: Run;
  private state: Initials = startInitials();
  private letters: Phaser.GameObjects.BitmapText[] = [];
  private arrows: Phaser.GameObjects.BitmapText[] = [];
  /** The postcard with the letters as they stand, painted ahead so that it is ready at the last press. */
  private card?: { name: string; file: Promise<File | undefined> };
  private still = 0;
  private after?: () => void;

  constructor() {
    super('Initials');
  }

  create(data: { run: Run }): void {
    this.of = data.run;
    this.card = this.after = undefined;
    this.still = SETTLED;
    this.state = startInitials(storage.lastName());
    fitCamera(this).setBackgroundColor('#120e16');
    const won = isChampion(this.of);
    this.back = new Backing(this, '', 0.78, lookOf(levelOf(this.of)));
    const { ui } = this.back;
    ui.text(VIEW / 2, 20, won ? STR.initials.champion : STR.initials.title, INK.yellow);
    if (won) ui.add(this.add.image(VIEW / 2, 60, 'cup'));
    else ui.add(this.add.image(VIEW / 2, 60, 'badges', levelOf(this.of)).setScale(3));
    ui.text(VIEW / 2, 90, `${STR.initials.score} ${String(this.of.points).padStart(6, '0')}`);
    this.letters = [0, 1, 2].map((i) => ui.text(VIEW / 2 + (i - 1) * 40, 128, 'A').setScale(3));
    this.arrows = [ui.text(0, 114, '^', INK.yellow), ui.text(0, 160, 'v', INK.yellow)];
    ui.legend([
      { intents: ['stick'], text: STR.initials.letter },
      { intents: ['power'], text: STR.initials.ok },
    ]);
    this.paint();
    freshMenu();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => shareSheet.close());
  }

  override update(time: number, deltaMs: number): void {
    music.play(TITLE);
    const dt = Math.min(0.05, deltaMs / 1000);
    this.back.update(dt);
    for (const a of this.arrows) a.alpha = Math.floor(time / 240) % 2 === 0 ? 1 : 0.4;
    if (this.after) {
      if (!shareSheet.isOpen) this.after();
      return;
    }
    this.paintAhead(dt);
    const { dx, dy, go, back } = readPick();
    if (dy) {
      this.state = stepInitials(this.state, dy > 0 ? 'next' : 'prev');
      this.still = 0;
      sfx('blip');
    }
    if (dx > 0 && this.state.pos < 2) this.state = { ...this.state, pos: this.state.pos + 1 };
    if ((dx < 0 || back) && this.state.pos > 0) {
      this.state = { ...this.state, pos: this.state.pos - 1 };
      sfx('blip');
    }
    if (go) {
      this.state = stepInitials(this.state, 'confirm');
      sfx('confirm');
    }
    this.paint();
    if (this.state.done) this.sign();
  }

  private run(name: string): RunEnd {
    return { name, score: this.of.points, mate: this.of.mate, outfit: this.of.outfit, results: this.of.results, reached: reachedBy(this.of) };
  }

  /**
   * A phone opens its share sheet only inside a press, and the picture takes longer to make
   * than a press lasts. So it is made whenever the letters have stood still for a moment.
   */
  private paintAhead(dt: number): void {
    this.still += dt;
    const name = initialsText(this.state);
    if (this.still < SETTLED || this.card?.name === name) return;
    const card = runCard(this.run(name));
    this.card = {
      name,
      file: card
        .picture()
        .then((canvas) => toFile(canvas, card.fileName))
        .catch(() => undefined),
    };
  }

  /** The score goes on the board, and out as a postcard. The board waits behind the sheet. */
  private sign(): void {
    const run = this.run(initialsText(this.state));
    const entry = { ...run, date: isoDay() };
    const { board, rank } = addScore(storage.board(), entry);
    // A game somebody steered from the console is not for the board.
    if (!DEBUG) storage.saveBoard(board);
    storage.saveLastName(run.name);
    this.after = () => this.scene.start('Scores', { rank, entry });
    shareSheet.open({ ...runCard(run), file: this.card?.name === run.name ? this.card.file : undefined, auto: true });
  }

  private paint(): void {
    this.letters.forEach((l, i) => {
      l.setText(LETTERS[this.state.letters[i]!]!);
      l.x = Math.round(VIEW / 2 + (i - 1) * 40 - l.width / 2);
      l.setTint(i === this.state.pos ? INK.yellow : i < this.state.pos ? INK.white : INK.dim);
    });
    const x = VIEW / 2 + (this.state.pos - 1) * 40 - 4;
    for (const a of this.arrows) a.x = x;
  }
}
