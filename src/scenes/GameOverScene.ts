import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { DEFEAT } from '../audio/songs';
import { VIEW } from '../config';
import { CLASSES } from '../game/levels';
import { LAST, type Run, levelOf } from '../game/run';
import { fill } from '../game/share';
import { freshMenu, readPick } from '../input/menu';
import { STR } from '../strings';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { Figure } from '../views/people';
import { LIGHT, Scenery } from '../views/scenery';
import { INK, Layer } from '../views/ui';
import { extra, loadPeople, row, sheetsOf } from '../views/wardrobe';

/** Off the ladder: the others dance on their side of the net, and the sun goes down on this one. */
export class GameOverScene extends Phaser.Scene {
  private run!: Run;
  private scenery!: Scenery;
  private people: Array<{ f: Figure; sad: boolean; x: number; d: number; late: number }> = [];
  private title!: Phaser.GameObjects.BitmapText;
  private t = 0;

  constructor() {
    super('GameOver');
  }

  init(data: { run: Run }): void {
    this.run = data.run;
  }

  preload(): void {
    loadPeople(this, ['everybody']);
  }

  create(): void {
    const { run } = this;
    const at = levelOf(run);
    fitCamera(this).setBackgroundColor('#120e16');
    this.t = 0;
    this.scenery = new Scenery(this, 'sunset');
    const [c, d] = run.pairs[at]!;
    this.people = ([['adorninho', 0.95, 5.3], [run.mate, -1.1, 5.1], [c, -1.4, 11.2], [d, 1.4, 11.4]] as const).map(([id, x, deep], i) => {
      row(this, id, i < 2 ? run.outfit : run.wear[at]!, `end-${i}`);
      return { f: new Figure(this, sheetsOf(this), `end-${i}`, LIGHT.sunset), sad: i < 2, x, d: deep, late: i * 0.23 };
    });
    const ball = this.add.image(0, 0, 'ball', 2).setDepth(110);
    ball.setPosition(184, 150);
    const ui = new Layer(this);
    ui.panel(18, 160, 204, 62, 0.95);
    this.title = ui.text(VIEW / 2, 166, STR.lost.title, INK.pink).setScale(2);
    this.title.x = Math.round((VIEW - this.title.width) / 2);
    ui.text(VIEW / 2, 187, at === LAST - 1 ? STR.lost.final : fill(STR.lost.reached, { c: CLASSES[at]! }), INK.white, 'tiny');
    ui.text(VIEW / 2, 198, `${STR.lost.score} ${String(run.points).padStart(6, '0')}`, INK.yellow);
    ui.text(VIEW / 2, 211, STR.lost.line, INK.dim, 'tiny');
    ui.legend([{ intents: ['power'], text: STR.lost.on }]);
    hud.set({ score: run.points });
    sfx('groan');
    freshMenu();
  }

  override update(_time: number, deltaMs: number): void {
    music.play(DEFEAT);
    const dt = Math.min(0.05, deltaMs / 1000);
    this.t += dt;
    this.scenery.update(dt, this.t);
    for (const p of this.people) {
      const t = this.t + p.late;
      p.f.still(p.x, p.d, p.sad ? 0 : Math.abs(Math.sin(t * 5.5)) * 0.25, extra(p.sad ? 'sad' : 'celebrate', t));
    }
    this.title.setAlpha(Math.floor(this.t * 2.5) % 4 === 3 ? 0.5 : 1);
    const { go, back } = readPick();
    if (this.t > 0.8 && (go || back)) {
      sfx('confirm');
      this.scene.start('Initials', { run: this.run });
    }
  }
}
