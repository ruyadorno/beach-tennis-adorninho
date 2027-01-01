import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { CHAMPION } from '../audio/songs';
import { VIEW } from '../config';
import { PEOPLE, type PersonId, personOf } from '../game/people';
import type { Run } from '../game/run';
import { fill } from '../game/share';
import { freshMenu, readPick } from '../input/menu';
import { STR } from '../strings';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { Figure } from '../views/people';
import { depthOf, place } from '../views/project';
import { Scenery } from '../views/scenery';
import { INK, Layer } from '../views/ui';
import { dress, extra, loadPeople, rowOf, sheetsOf } from '../views/wardrobe';
import { Words } from '../views/words';

/** When each line begins. */
const LINES = [2.2, 7, 12.5] as const;
/** Where the two of them stand, and the cup between them. */
const SPOT = { x: 0.62, d: 3.6, cup: 2.15 } as const;

interface Fan {
  f: Figure;
  id: PersonId;
  from: number;
  to: number;
  d: number;
  /** When they set off, and how out of step they are. */
  at: number;
  beat: number;
}

/** The final is won: the pair lift the cup together, and the whole beach comes running. */
export class ChampionScene extends Phaser.Scene {
  private run!: Run;
  private scenery!: Scenery;
  private pair: Figure[] = [];
  private trophy!: Phaser.GameObjects.Image;
  private fans: Fan[] = [];
  private sky!: Phaser.GameObjects.Graphics;
  private bits: Array<{ x: number; y: number; vx: number; vy: number; age: number; life: number; colour: number; paper: boolean }> = [];
  private rockets: Array<{ x: number; y: number; to: number; colour: number }> = [];
  private nextRocket = 1.2;
  private words!: Words;
  private title!: Phaser.GameObjects.BitmapText;
  private line = -1;
  private t = 0;

  constructor() {
    super('Champion');
  }

  init(data: { run: Run }): void {
    this.run = data.run;
  }

  preload(): void {
    loadPeople(this, ['everybody']);
  }

  create(): void {
    const { run } = this;
    fitCamera(this).setBackgroundColor('#120e16');
    this.t = 0;
    this.line = -1;
    this.bits = [];
    this.rockets = [];
    this.nextRocket = 0.4;
    this.scenery = new Scenery(this, 'final');
    dress(this, 'everybody', run.outfit, 'everybody');
    const s = sheetsOf(this);
    this.pair = [new Figure(this, s, 'everybody'), new Figure(this, s, 'everybody')];
    this.trophy = this.add.image(0, 0, 'cup').setOrigin(0.5, 1);
    // In rows round the two of them, from both sides of the court, the nearest first.
    this.fans = PEOPLE.filter((p) => p !== run.mate).map((id, i) => {
      const side = i % 2 ? 1 : -1;
      const line = Math.floor(i / 2) % 3;
      const seat = Math.floor(i / 6);
      return { f: new Figure(this, s, 'everybody'), id, from: side * (6.5 + (i % 5) * 0.8), to: side * (1.15 + seat * 0.82 + line * 0.24 + (line === 0 ? 0.55 : 0)), d: [3.5, 5, 6.4][line]! + (i % 3) * 0.12, at: 1.6 + seat * 0.7 + line * 0.25 + (i % 2) * 0.18, beat: (i * 0.137) % 0.57 };
    });
    this.sky = this.add.graphics().setDepth(1600);
    const ui = new Layer(this);
    this.title = ui.text(VIEW / 2, 14, STR.won.title, INK.yellow).setScale(2);
    this.title.x = Math.round((VIEW - this.title.width) / 2);
    ui.add(this.add.rectangle(0, 9, VIEW, 25, INK.dark, 0.72).setOrigin(0, 0), ui.depth - 0.2);
    this.words = new Words(ui, VIEW / 2, 187);
    ui.legend([{ intents: ['power'], text: STR.won.on }]);
    hud.set({ score: run.points });
    sfx('won');
    sfx('roar');
    freshMenu();
  }

  override update(_time: number, deltaMs: number): void {
    music.play(CHAMPION);
    const dt = Math.min(0.05, deltaMs / 1000);
    this.t += dt;
    const { t } = this;
    this.scenery.cheer();
    this.scenery.update(dt, t);
    const up = t > 1.4;
    const hop = up ? Math.abs(Math.sin(t * 4)) * 0.28 : 0;
    this.pair.forEach((f, i) => f.still(i ? -SPOT.x : SPOT.x, SPOT.d, hop, rowOf(this, i ? this.run.mate : 'adorninho') + (up ? 4 + (Math.floor(t * 6) % 2) + 1 : extra('stand', t))));
    const at = place(0, SPOT.d, Math.min(SPOT.cup, 0.5 + Math.max(0, t - 0.7) * 2.6) + hop);
    this.trophy.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(depthOf(SPOT.d) + 0.2);
    for (const p of this.fans) {
      const k = Phaser.Math.Clamp((t - p.at) / 2.4, 0, 1);
      // They come in hops, and then hop where they are.
      const z = Math.abs(Math.sin((t + p.beat) * (k < 1 ? 9 : 5.5))) * (k < 1 ? 0.3 : 0.2);
      p.f.still(p.from + (p.to - p.from) * (1 - (1 - k) ** 2), p.d, z, rowOf(this, p.id) + extra('celebrate', t + p.beat));
    }
    this.party(dt);

    this.title.setTint(Math.floor(t * 6) % 2 ? INK.white : INK.yellow);
    const next = LINES[this.line + 1];
    if (next !== undefined && t >= next) this.speak();
    this.words.update(dt);
    const { go, back } = readPick();
    if (!go && !back) return;
    if (!this.words.done) this.words.finish();
    else if (this.line < LINES.length - 1) {
      this.t = Math.max(this.t, LINES[this.line + 1]!);
      this.speak();
    } else {
      sfx('confirm');
      this.scene.start('Initials', { run: this.run });
    }
  }

  private speak(): void {
    this.line++;
    this.words.say(fill(STR.won.lines[this.line]!, { name: personOf(this.run.mate).name }));
    if (this.line === 1) sfx('roar');
  }

  /** Fireworks over the stand, and paper coming down on everybody. */
  private party(dt: number): void {
    const COLOURS = [0xffd23a, 0xff5a8a, 0x5ad8ff, 0x8cf06a, 0xffffff, 0xff9a3c];
    const any = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
    this.nextRocket -= dt;
    if (this.nextRocket <= 0) {
      this.nextRocket = 0.7 + Math.random() * 0.9;
      this.rockets.push({ x: 20 + Math.random() * 200, y: 76, to: 12 + Math.random() * 36, colour: any(COLOURS) });
      sfx('firework');
    }
    if (Math.random() < dt * 34) this.bits.push({ x: Math.random() * VIEW, y: -3, vx: 0, vy: 26 + Math.random() * 20, age: 0, life: 7, colour: any(COLOURS), paper: true });
    const g = this.sky.clear();
    this.rockets = this.rockets.filter((r) => {
      r.y -= dt * 150;
      g.fillStyle(0xfff2c0, 1).fillRect(Math.round(r.x), Math.round(r.y), 1, 4);
      if (r.y > r.to) return true;
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2;
        const v = i % 2 ? 46 : 27;
        this.bits.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.8 + Math.random() * 0.5, colour: i % 5 ? r.colour : 0xffffff, paper: false });
      }
      return false;
    });
    for (const b of this.bits) {
      b.age += dt;
      if (b.paper) b.vx = Math.sin(b.age * 4 + b.life + b.x * 0.01) * 16;
      else {
        b.vx *= Math.exp(-1.8 * dt);
        b.vy = b.vy * Math.exp(-1.8 * dt) + 26 * dt;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const flat = b.paper && Math.floor(b.age * 7 + b.x) % 2 === 0;
      g.fillStyle(b.colour, b.paper ? 1 : Math.max(0, 1 - b.age / b.life)).fillRect(Math.round(b.x), Math.round(b.y), b.paper ? (flat ? 3 : 1) : 2, b.paper ? 2 : 2);
    }
    this.bits = this.bits.filter((b) => b.age < b.life && b.y < VIEW);
  }
}
