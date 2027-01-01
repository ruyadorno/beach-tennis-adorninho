import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { TITLE } from '../audio/songs';
import { VIEW } from '../config';
import { OUTFITS, type OutfitId, colourOf } from '../game/outfits';
import { freshMenu, readPick } from '../input/menu';
import { storage } from '../storage';
import { STR } from '../strings';
import { fitCamera } from '../view';
import { Backing } from '../views/backing';
import { INK } from '../views/ui';
import { extra, loadPeople, row, sheetsOf } from '../views/wardrobe';

const COLS = 3;
const ROWS = 2;
const cell = (i: number): [number, number] => [8 + (i % COLS) * 48, 22 + Math.floor(i / COLS) * 84];
const SAND = 0xecce8e;

/** Six outfits to choose from. Adorninho wears all of them, and the one the cursor is on goes to his partner too. */
export class OutfitScene extends Phaser.Scene {
  private back!: Backing;
  private at = 0;
  private boxes: Array<{ frame: Phaser.GameObjects.Rectangle; plate: Phaser.GameObjects.Rectangle; name: Phaser.GameObjects.BitmapText; him: Phaser.GameObjects.Sprite }> = [];
  private pair: Phaser.GameObjects.Sprite[] = [];
  private name!: Phaser.GameObjects.BitmapText;
  private stripe!: Phaser.GameObjects.Rectangle;
  private t = 0;

  constructor() {
    super('Outfit');
  }

  preload(): void {
    loadPeople(this, ['everybody']);
  }

  create(): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.back = new Backing(this, STR.pick.outfit);
    const { ui } = this.back;
    this.t = 0;
    this.at = Math.max(0, OUTFITS.indexOf(storage.lastPick().outfit as OutfitId));
    const s = sheetsOf(this);
    this.boxes = OUTFITS.map((o, i) => {
      const [x, y] = cell(i);
      row(this, 'adorninho', o, `fit-${i}`);
      row(this, 'menina', o, `pal-${i}`);
      const frame = ui.add(this.add.rectangle(x, y, 45, 80, SAND).setOrigin(0, 0).setStrokeStyle(1, 0x4a3a8c), ui.depth - 0.1);
      const him = ui.add(this.add.sprite(x + 22, y + 66, `fit-${i}`, 0).setOrigin(0.5, s.feet / s.h));
      const plate = ui.add(this.add.rectangle(x + 1, y + 69, 43, 10, 0x1c143c).setOrigin(0, 0), ui.depth + 0.1);
      const name = ui.text(x + 23, y + 70, STR.outfits[o], INK.dim, 'tiny').setDepth(ui.depth + 0.2);
      return { frame, plate, name, him };
    });
    ui.panel(154, 22, 80, 164);
    ui.add(this.add.rectangle(158, 26, 72, 86, SAND).setOrigin(0, 0));
    this.pair = [ui.add(this.add.sprite(209, 92, 'pal-0', 0).setOrigin(0.5, s.feet / s.h)), ui.add(this.add.sprite(180, 106, 'fit-0', 0).setOrigin(0.5, s.feet / s.h))];
    this.stripe = ui.add(this.add.rectangle(158, 112, 72, 3, 0xffffff).setOrigin(0, 0));
    this.name = ui.text(194, 124, '');
    STR.pick.too.forEach((w, i) => ui.text(194, 142 + i * 10, w, INK.dim, 'tiny'));
    ui.text(VIEW / 2, 205, STR.pick.same, INK.pink, 'tiny');
    ui.legend([
      { intents: ['stick'], text: STR.pick.choose },
      { intents: ['power'], text: STR.pick.ok },
      { intents: ['touch'], text: STR.pick.back },
    ]);
    freshMenu();
    this.paint();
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
    this.boxes.forEach((b, i) => b.him.setFrame(i === this.at ? extra('stand', this.t) : 0));
    this.pair.forEach((p, i) => p.setFrame(extra(this.t < 0.6 ? 'celebrate' : 'stand', this.t + i * 0.3)));
    if (back) {
      sfx('blip');
      this.scene.start('Title');
    } else if (go) {
      sfx('confirm');
      this.scene.start('Partner', { outfit: OUTFITS[this.at] });
    }
  }

  private paint(): void {
    this.boxes.forEach(({ frame, plate, name }, i) => {
      const on = i === this.at;
      frame.setStrokeStyle(on ? 2 : 1, on ? INK.yellow : 0x4a3a8c);
      plate.setFillStyle(on ? 0x2c205c : 0x1c143c);
      name.setTint(on ? INK.yellow : INK.dim);
    });
    this.pair[0]!.setTexture(`pal-${this.at}`);
    this.pair[1]!.setTexture(`fit-${this.at}`);
    this.stripe.setFillStyle(colourOf(OUTFITS[this.at]!));
    this.name.setText(STR.outfits[OUTFITS[this.at]!]);
    this.name.x = Math.round(194 - this.name.width / 2);
  }
}
