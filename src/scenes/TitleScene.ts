import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { SAMBA } from '../audio/songs';
import { SHOWN_ADDRESS, VIEW } from '../config';
import { Match } from '../game/match';
import { freshMenu, readMenu } from '../input/menu';
import { STR } from '../strings';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { Court } from '../views/court';
import { PAGES, howTo } from '../views/howTo';
import { INK, Layer } from '../views/ui';

const ITEMS = ['play', 'controls'] as const;
const TOP = 104;
const LINE = 16;
const STEP = 1 / 120;

/** The title: the logo over the beach, a match going on behind it, and the menu. */
export class TitleScene extends Phaser.Scene {
  private match!: Match;
  private court!: Court;
  private rest = 0;
  private labels: Phaser.GameObjects.BitmapText[] = [];
  private cursor!: Phaser.GameObjects.BitmapText;
  private menu!: Layer;
  private how?: Layer;
  private page = 0;
  private selected = 0;
  private t = 0;

  constructor() {
    super('Title');
  }

  create(): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.t = this.rest = this.selected = 0;
    this.how = undefined;
    // It never ends while somebody looks at the menu.
    this.match = new Match({ seed: Date.now() >>> 0, auto: true, games: 999 });
    this.court = new Court(this, this.match);

    this.menu = new Layer(this);
    this.menu.shade(0.4);
    this.menu.add(this.add.rectangle(22, 57, 196, 16, 0x1a0c30, 0.85).setOrigin(0, 0));
    this.menu.add(this.add.image(VIEW / 2, 6, 'title').setOrigin(0.5, 0));
    this.menu.panel(62, 94, 128, 56);
    this.labels = ITEMS.map((key, i) => this.menu.text(88, TOP + i * LINE, STR.title[key], INK.white, 'arcade', 0));
    this.cursor = this.menu.text(74, TOP, '>', INK.yellow, 'arcade', 0);
    this.menu.text(126, 138, STR.title.poc, INK.pink, 'tiny');
    this.menu.text(VIEW / 2, 214, SHOWN_ADDRESS, INK.white, 'tiny');
    this.menu.legend([
      { intents: ['stick'], text: STR.title.choose },
      { intents: ['touch', 'power'], text: STR.title.ok },
    ]);
    hud.set({ score: 0, match: 1, games: [0, 0], points: ['0', '0'] });
    freshMenu();
    this.paint();
  }

  override update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    music.play(SAMBA);
    this.t += dt;
    for (this.rest += dt; this.rest >= STEP; this.rest -= STEP) this.match.step(STEP);
    for (const e of this.match.take()) if (e.what === 'land') this.court.sand.puff(e.x, e.d, 10);
    this.court.update(dt, false);
    this.cursor.alpha = Math.floor(this.t * 4) % 2 === 0 ? 1 : 0.5;

    const { step, ok } = readMenu();
    if (this.how) {
      if (ok) this.turnPage();
      return;
    }
    if (step !== 0) {
      this.selected = (this.selected + step + ITEMS.length) % ITEMS.length;
      sfx('blip');
      this.paint();
    }
    if (!ok) return;
    sfx('confirm');
    if (ITEMS[this.selected] === 'play') this.scene.start('Match');
    else {
      this.menu.setVisible(false);
      this.page = 0;
      this.how = howTo(this, 0);
    }
  }

  private turnPage(): void {
    sfx('confirm');
    this.how?.destroy();
    this.page++;
    this.how = this.page < PAGES ? howTo(this, this.page) : undefined;
    this.menu.setVisible(!this.how);
  }

  private paint(): void {
    this.labels.forEach((l, i) => l.setTint(i === this.selected ? INK.yellow : INK.white));
    this.cursor.y = TOP + this.selected * LINE;
  }
}
