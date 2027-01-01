import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { TITLE } from '../audio/songs';
import { CLASSES } from '../game/levels';
import { OUTFITS, type OutfitId } from '../game/outfits';
import { PEOPLE, type PersonId, STATS, personOf } from '../game/people';
import { type Run, isFree, newRun } from '../game/run';
import { fill } from '../game/share';
import { freshMenu, readPick } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { fitCamera } from '../view';
import { Backing } from '../views/backing';
import { INK } from '../views/ui';
import { dress, extra, heads, loadPeople, rowOf, sheetsOf } from '../views/wardrobe';

const COLS = 8;
const ROWS = 4;
/** After the thirty-one comes a question mark: anybody. */
const RANDOM = PEOPLE.length;
const LEVEL = [0xff5a50, 0xff963c, 0xffd23a, 0x96dc50, 0x3cd282];
const cell = (i: number): [number, number] => [8 + (i % COLS) * 28, 20 + Math.floor(i / COLS) * 27];

export interface PartnerData {
  outfit?: OutfitId;
  /** Somebody else for the rest of a run, instead of a new one. */
  run?: Run;
}

/** Thirty-one people and a question mark: who plays beside Adorninho. Between two matches it can be somebody else. */
export class PartnerScene extends Phaser.Scene {
  private back!: Backing;
  private outfit: OutfitId = 'hibisco';
  private run?: Run;
  private at = 0;
  private frame!: Phaser.GameObjects.Rectangle;
  private him!: Phaser.GameObjects.Sprite;
  private who!: Phaser.GameObjects.BitmapText;
  private line!: Phaser.GameObjects.BitmapText;
  private names: Phaser.GameObjects.BitmapText[] = [];
  private bars!: Phaser.GameObjects.Graphics;
  private t = 0;

  constructor() {
    super('Partner');
  }

  preload(): void {
    loadPeople(this, ['everybody']);
  }

  create({ outfit, run }: PartnerData): void {
    this.run = run;
    this.outfit = run?.outfit ?? outfit ?? OUTFITS[0]!;
    fitCamera(this).setBackgroundColor('#120e16');
    this.back = new Backing(this, STR.pick.mate);
    const { ui } = this.back;
    this.t = 0;
    const last = PEOPLE.indexOf((run?.mate ?? storage.lastPick().mate) as PersonId);
    this.at = last < 0 ? PEOPLE.indexOf('menina') : last;
    dress(this, 'everybody', this.outfit, 'everybody');
    heads(this, PEOPLE, this.outfit, 'heads');
    const s = sheetsOf(this);
    for (let i = 0; i <= RANDOM; i++) ui.add(this.add.rectangle(...cell(i), 26, 25, i === RANDOM || !this.free(i) ? 0x1c143c : 0xe2be7e).setOrigin(0, 0).setStrokeStyle(1, 0x4a3a8c), ui.depth - 0.1);
    PEOPLE.forEach((_, i) => {
      const h = ui.add(this.add.image(cell(i)[0] + 1, cell(i)[1] + 1, 'heads', i).setOrigin(0, 0));
      // Whoever waits further up the ladder cannot be on this side of the net.
      if (!this.free(i)) h.setAlpha(0.3);
    });
    ui.text(cell(RANDOM)[0] + 14, cell(RANDOM)[1] + 9, '?', 0x8a7ad8);
    this.frame = ui.add(this.add.rectangle(0, 0, 28, 27).setOrigin(0, 0).setStrokeStyle(2, INK.yellow), ui.depth + 1);
    ui.panel(6, 130, 228, 90);
    ui.add(this.add.rectangle(10, 134, 68, 82, 0xecce8e).setOrigin(0, 0));
    this.him = ui.add(this.add.sprite(44, 208, 'everybody', 0).setOrigin(0.5, s.feet / s.h));
    this.who = ui.text(86, 136, '', INK.white, 'arcade', 0);
    this.line = ui.text(86, 147, '', INK.pink, 'tiny', 0);
    this.names = STATS.map((k, i) => ui.text(86, 159 + i * 11, STR.stats[k], INK.dim, 'tiny', 0));
    this.bars = ui.add(this.add.graphics());
    ui.legend([
      { intents: ['stick'], text: STR.pick.choose },
      { intents: ['power'], text: STR.pick.ok },
      { intents: ['touch'], text: STR.pick.back },
    ]);
    freshMenu();
    this.paint();
  }

  private free(i: number): boolean {
    return i === RANDOM || !this.run || isFree(this.run, PEOPLE[i]!);
  }

  override update(_time: number, deltaMs: number): void {
    music.play(TITLE);
    const dt = Math.min(0.05, deltaMs / 1000);
    this.back.update(dt);
    this.t += dt;
    const { dx, dy, go, back } = readPick();
    if (dx || dy) {
      const [c, r] = [this.at % COLS, Math.floor(this.at / COLS)];
      this.at = ((r + dy + ROWS) % ROWS) * COLS + ((c + dx + COLS) % COLS);
      this.t = 0;
      sfx('blip');
      this.paint();
    }
    // For whoever the beach will pick, everybody takes a turn.
    const p = this.at === RANDOM ? PEOPLE[Math.floor(this.t * 9) % PEOPLE.length]! : PEOPLE[this.at]!;
    this.him.setFrame(rowOf(this, p) + extra(this.at !== RANDOM && this.t < 0.6 ? 'celebrate' : 'stand', this.t));
    if (this.at === RANDOM) this.him.setTint(0x2a2058).setTintMode(Phaser.TintModes.FILL);
    else this.him.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.frame.setStrokeStyle(2, Math.floor(this.t * 4) % 2 ? INK.white : INK.yellow);
    if (back) {
      sfx('blip');
      if (this.run) this.scene.start('Ladder');
      else this.scene.start('Outfit');
    } else if (go) this.take();
  }

  private take(): void {
    if (!this.free(this.at)) return sfx('block');
    sfx('confirm');
    const some = PEOPLE.filter((_, i) => this.free(i));
    const mate = this.at === RANDOM ? some[Math.floor(Math.random() * some.length)]! : PEOPLE[this.at]!;
    storage.savePick(this.outfit, mate);
    if (!this.run) storage.dropMatch();
    storage.saveRun(this.run ? { ...this.run, mate } : newRun(this.outfit, mate, Math.floor(Math.random() * 2 ** 31)));
    this.scene.start('Ladder');
  }

  private paint(): void {
    const [x, y] = cell(this.at);
    this.frame.setPosition(x - 1, y - 1);
    const random = this.at === RANDOM;
    const p = random ? undefined : personOf(PEOPLE[this.at]!);
    this.who.setText(p ? p.name : STR.pick.random);
    const waits = this.free(this.at) ? -1 : this.run!.pairs.findIndex((pair) => pair.includes(PEOPLE[this.at]!));
    this.line.setText(random ? STR.pick.randomLine : waits >= 0 ? fill(STR.pick.waits, { c: CLASSES[waits]! }) : STR.people[PEOPLE[this.at]!]);
    this.names.forEach((n) => n.setVisible(!random));
    const g = this.bars.clear();
    if (!p) return;
    const from = 86 + Math.max(...this.names.map((n) => n.width)) + 6;
    const w = Math.floor((228 - from) / 5) - 2;
    STATS.forEach((k, i) => {
      const v = p.stats[k];
      for (let j = 0; j < 5; j++) g.fillStyle(j < v ? LEVEL[v - 1]! : 0x3e306c, 1).fillRect(from + j * (w + 1), 160 + i * 11, w, 5);
    });
  }
}
