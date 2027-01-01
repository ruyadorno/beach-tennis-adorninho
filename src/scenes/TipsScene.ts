import Phaser from 'phaser';
import { music } from '../audio/music';
import { TITLE } from '../audio/songs';
import { sfx } from '../audio/sfx';
import { PAIRS } from '../game/match';
import { snap } from '../game/replay';
import { fill } from '../game/share';
import { Demo, TIPS } from '../game/tips';
import { freshMenu, readPick } from '../input/menu';
import { STR } from '../strings';
import { fitCamera } from '../view';
import { Court } from '../views/court';
import { PAGES, howTo } from '../views/howTo';
import { place } from '../views/project';
import { hear } from '../views/show';
import { CHIP, INK, Layer, serveBar } from '../views/ui';
import { dressFour, far, loadPeople, near } from '../views/wardrobe';

const STEP = 1 / 120;
const ALL = TIPS.length + PAGES;

/** The tips: twelve of them played out on the sand, with the console showing what is pressed, and then two pages to read. */
export class TipsScene extends Phaser.Scene {
  private court!: Court;
  private corner = 6;
  private demo!: Demo;
  private ui!: Layer;
  private title!: Phaser.GameObjects.BitmapText;
  private lines: Phaser.GameObjects.BitmapText[] = [];
  private count!: Phaser.GameObjects.BitmapText;
  private pad!: Phaser.GameObjects.Graphics;
  private reading?: Layer;
  private page = 0;
  private rest = 0;
  /** What came of the last press, over his head for a moment. */
  private note!: Phaser.GameObjects.BitmapText;
  private noteFor = 0;

  constructor() {
    super('Tips');
  }

  preload(): void {
    loadPeople(this, [near(PAIRS[0]), near(PAIRS[1]), far(PAIRS[2]), far(PAIRS[3])]);
  }

  create(): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.page = this.rest = this.noteFor = 0;
    this.reading = undefined;
    this.court = new Court(this, 'beach', dressFour(this, PAIRS, 'hibisco', 'mar'));
    this.ui = new Layer(this);
    this.ui.panel(4, 4, 232, 46, 0.94);
    this.title = this.ui.text(12, 11, '', INK.yellow, 'arcade', 0);
    this.count = this.ui.text(228, 12, '', INK.dim, 'tiny', 1);
    this.lines = [0, 1].map((i) => this.ui.text(12, 25 + i * 10, '', INK.white, 'tiny', 0));
    this.pad = this.ui.add(this.add.graphics());
    this.note = this.ui.text(0, 0, '', INK.white, 'tiny');
    // Above the reading pages, so that the way out is always there.
    const keys = new Layer(this, 2200);
    keys.legend([
      { intents: ['stick'], text: STR.pick.choose },
      { intents: ['power'], text: STR.how.go },
      { intents: ['touch'], text: STR.pick.back },
    ]);
    this.open();
    freshMenu();
  }

  private open(): void {
    this.reading?.destroy();
    this.reading = undefined;
    const live = this.page < TIPS.length;
    this.ui.setVisible(live);
    if (!live) {
      this.reading = howTo(this, this.page - TIPS.length);
      return;
    }
    const tip = TIPS[this.page]!;
    this.demo = new Demo(tip);
    this.corner = this.demo.match.hero.x > 0 ? 6 : 142;
    const [title, ...lines] = STR.tips.list[tip] as [string, string, string];
    this.title.setText(title);
    this.count.setText(fill(STR.tips.of, { n: this.page + 1, all: ALL }));
    this.count.x = 228 - this.count.width;
    this.lines.forEach((l, i) => l.setText(lines[i]!));
    this.rest = 0;
  }

  override update(_time: number, deltaMs: number): void {
    music.play(TITLE);
    const dt = Math.min(0.05, deltaMs / 1000);
    if (!this.reading) this.play(dt);
    const { dx, dy, go, back } = readPick();
    const step = dx || dy || (go ? 1 : 0);
    if (back) {
      sfx('confirm');
      this.scene.start('Title');
    } else if (step) {
      // Past the last one green is the way out.
      if (go && this.page === ALL - 1) {
        sfx('confirm');
        this.scene.start('Title');
        return;
      }
      sfx('blip');
      this.page = (this.page + step + ALL) % ALL;
      this.open();
    }
  }

  private play(dt: number): void {
    const { demo, court } = this;
    for (this.rest += dt; this.rest >= STEP; this.rest -= STEP) {
      demo.step(STEP);
      for (const e of demo.match.take()) {
        hear(this, court, e);
        if (e.what === 'timing') {
          this.note.setText(STR.timing[e.how]).setTint(e.how === 'best' ? INK.yellow : INK.pink);
          this.noteFor = 0.9;
          if (e.how === 'best') sfx('best');
        }
      }
    }
    court.update(snap(demo.match), dt, true);
    this.noteFor -= dt;
    this.console();
  }

  /** The joystick and the two buttons, as somebody has them under his thumbs. */
  private console(): void {
    const { order, match } = this.demo;
    const g = this.pad.clear();
    const y = 203;
    // In the corner he is not in.
    const left = this.corner;
    g.fillStyle(INK.dark, 0.9).fillRoundedRect(left, y - 16, 92, 32, 6).lineStyle(1, 0x8a7ad8, 1).strokeRoundedRect(left + 0.5, y - 15.5, 91, 31, 6);
    const on = order.x !== 0 || order.y !== 0;
    g.fillStyle(0x16285a, 1).fillCircle(left + 20, y, 12);
    const long = Math.max(1, Math.hypot(order.x, order.y));
    g.fillStyle(on ? 0x6fa4ff : CHIP.stick, 1).fillCircle(left + 20 + (order.x / long) * 6, y + (order.y / long) * 6, 7);
    for (const [x, key, light] of [[left + 52, 'touch', 0xffe27a], [left + 76, 'power', 0x7df0a0]] as const) {
      const down = order[key];
      g.fillStyle(down ? light : CHIP[key], 1).fillRoundedRect(x - 9, y - 9, 18, 18, 4);
      if (down) g.lineStyle(2, INK.white, 1).strokeRoundedRect(x - 11, y - 11, 22, 22, 5);
      else g.fillStyle(0xffffff, 0.25).fillRect(x - 6, y - 7, 12, 2);
    }
    const at = place(match.hero.x, match.hero.d);
    this.note.setVisible(this.noteFor > 0).setPosition(Math.round(at.x - this.note.width / 2), Math.round(at.y + 4));
    if (this.noteFor > 0) g.fillStyle(INK.dark, 0.85).fillRect(this.note.x - 3, this.note.y - 2, this.note.width + 5, 11);
    if (match.charge !== undefined) serveBar(g, at.x, at.y, match.charge, 212);
  }
}
