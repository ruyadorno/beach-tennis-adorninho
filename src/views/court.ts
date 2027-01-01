import type Phaser from 'phaser';
import { type Flight, after, untilSand } from '../game/ball';
import type { Ring } from '../game/match';
import type { Instant } from '../game/replay';
import { Figure } from './people';
import { DEPTH, depthOf, place } from './project';
import { Sand } from './sand';
import { LIGHT, type Look, Scenery } from './scenery';
import { INK } from './ui';
import { sheetsOf } from './wardrobe';

export const RING: Readonly<Record<Ring['kind'], number>> = { mine: 0xffd23a, smash: 0xff4a34, mate: 0xffffff, out: 0x6a5a78 };

/** Everything on the sand, drawn from one instant of a match, live or off the tape: whoever shows a match uses it. */
export class Court {
  readonly scenery: Scenery;
  readonly sand: Sand;
  readonly figures: Figure[];
  private readonly ball: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly over: Phaser.GameObjects.Graphics;
  private past: Array<{ x: number; y: number }> = [];
  private spin = 0;

  /** `keys` are the four people's pictures, Adorninho's first. */
  constructor(scene: Phaser.Scene, look: Look, keys: readonly string[]) {
    this.scenery = new Scenery(scene, look);
    this.sand = new Sand(scene);
    this.figures = keys.map((k) => new Figure(scene, sheetsOf(scene), k, LIGHT[look]));
    this.shadow = scene.add.ellipse(0, 0, 10, 4, 0x3a1c20, 0.6).setDepth(DEPTH.shadows + 0.5);
    this.marks = scene.add.graphics().setDepth(DEPTH.marks + 0.5);
    this.trail = scene.add.graphics();
    this.ball = scene.add.sprite(0, 0, 'ball', 0);
    this.over = scene.add.graphics().setDepth(DEPTH.over);
  }

  /** `guide` draws what is there to help the player: the ring and the arrow. */
  update(now: Instant, dt: number, guide: boolean): void {
    this.scenery.update(dt, now.t);
    this.figures.forEach((f, i) => f.update(now.players[i]!));
    this.sand.update(dt);
    this.drawBall(now, dt);
    this.marks.clear();
    this.over.clear();
    if (!guide) return;
    if (now.ring) this.drawRing(now.ring, now.ball!);
    // The arrow over Adorninho. Yellow means the player, and nobody else has one.
    const hero = now.players[0]!;
    const { x, y } = place(hero.x, hero.d, hero.z);
    const top = Math.round(y - 57 + Math.sin(now.t * 6));
    this.over.fillStyle(INK.dark, 1).fillTriangle(x - 6, top - 1, x + 6, top - 1, x, top + 7);
    this.over.fillStyle(INK.yellow, 1).fillTriangle(x - 4, top, x + 4, top, x, top + 5);
  }

  private drawBall({ ball: b, hot }: Instant, dt: number): void {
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
    this.past.slice(0, -1).forEach((p, i) => g.fillStyle(hot ? 0xffb060 : 0xfffadc, 0.12 + 0.08 * i).fillCircle(p.x, p.y, 1 + i * (hot ? 0.55 : 0.35)));
  }

  private drawRing(r: Ring, b: Flight): void {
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
    const down = after(b, untilSand(b));
    const to = place(down.x, down.d);
    g.fillStyle(INK.dark, 0.35).fillEllipse(to.x, to.y, 5, 2.4);
  }
}
