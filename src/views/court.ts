import type Phaser from 'phaser';
import { after, untilSand } from '../game/ball';
import type { Match, Ring } from '../game/match';
import { Beach } from './beach';
import { Figure, type Sheets } from './people';
import { DEPTH, depthOf, place } from './project';
import { Sand } from './sand';
import { INK } from './ui';

export const RING: Readonly<Record<Ring['kind'], number>> = { mine: 0xffd23a, smash: 0xff4a34, mate: 0xffffff, out: 0x6a5a78 };

/** Everything on the sand, drawn from the match as it stands: the title and the match both use it. */
export class Court {
  readonly beach: Beach;
  readonly sand: Sand;
  readonly figures: Figure[];
  private readonly ball: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly over: Phaser.GameObjects.Graphics;
  private past: Array<{ x: number; y: number }> = [];
  private spin = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly match: Match,
  ) {
    this.beach = new Beach(scene);
    this.sand = new Sand(scene);
    const sheets = scene.cache.json.get('people') as Sheets;
    this.figures = match.players.map((p) => new Figure(scene, sheets, p.id));
    this.shadow = scene.add.ellipse(0, 0, 10, 4, 0x3a1c20, 0.6).setDepth(DEPTH.shadows + 0.5);
    this.marks = scene.add.graphics().setDepth(DEPTH.marks + 0.5);
    this.trail = scene.add.graphics();
    this.ball = scene.add.sprite(0, 0, 'ball', 0);
    this.over = scene.add.graphics().setDepth(DEPTH.over);
  }

  /** `guide` draws what is there to help the player: the ring and the arrow. */
  update(dt: number, guide: boolean): void {
    const m = this.match;
    this.beach.update(dt, m.t);
    this.figures.forEach((f, i) => f.update(m.players[i]!));
    this.sand.update(dt);
    this.drawBall(dt);
    this.marks.clear();
    this.over.clear();
    if (!guide) return;
    if (m.ring) this.drawRing(m.ring);
    // The arrow over Adorninho. Yellow means the player, and nobody else has one.
    const { x, y } = place(m.hero.x, m.hero.d, m.hero.z);
    const top = Math.round(y - 57 + Math.sin(m.t * 6));
    this.over.fillStyle(INK.dark, 1).fillTriangle(x - 6, top - 1, x + 6, top - 1, x, top + 7);
    this.over.fillStyle(INK.yellow, 1).fillTriangle(x - 4, top, x + 4, top, x, top + 5);
  }

  private drawBall(dt: number): void {
    const b = this.match.ball;
    this.ball.setVisible(b !== undefined);
    this.shadow.setVisible(b !== undefined);
    const g = this.trail.clear();
    if (!b) {
      this.past = [];
      return;
    }
    const at = place(b.x, b.d, b.z + 0.1);
    const pace = Math.hypot(b.vx, b.vd);
    this.spin += dt * (pace > 0.3 ? 5 + pace : 0);
    this.ball.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(depthOf(b.d) + 1).setFrame(Math.floor(this.spin) % 8);
    this.shadow.setPosition(at.x, place(b.x, b.d).y).setScale(Math.max(0.6, 1 - b.z * 0.09));
    this.past.push({ x: at.x, y: at.y });
    if (this.past.length > 7) this.past.shift();
    if (pace < 3) return;
    g.setDepth(depthOf(b.d) + 0.9);
    const hot = this.match.last?.shot === 'smash';
    this.past.slice(0, -1).forEach((p, i) => g.fillStyle(hot ? 0xffb060 : 0xfffadc, 0.12 + 0.08 * i).fillCircle(p.x, p.y, 1 + i * (hot ? 0.55 : 0.35)));
  }

  private drawRing(r: Ring): void {
    const { x, y } = place(r.x, r.d);
    const g = this.marks;
    const wide = 7 + 11 * (1 - r.k);
    const ring = (dy: number, colour: number, a: number, w: number): void => void g.lineStyle(w, colour, a).strokeEllipse(x, y + dy, wide * 2, wide * 0.84);
    if (r.kind === 'out') {
      g.lineStyle(2, RING.out, 0.9).lineBetween(x - 5, y - 2, x + 5, y + 2).lineBetween(x - 5, y + 2, x + 5, y - 2);
      return;
    }
    ring(1, INK.dark, 0.6, 2);
    ring(0, RING[r.kind], 1, 2);
    g.fillStyle(RING[r.kind], 0.5).fillEllipse(x, y, 11, 4.6);
    // Where the ball itself comes down, so that a lob can be judged.
    const b = this.match.ball!;
    const down = after(b, untilSand(b));
    const to = place(down.x, down.d);
    g.fillStyle(INK.dark, 0.35).fillEllipse(to.x, to.y, 5, 2.4);
  }
}
