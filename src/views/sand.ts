import type Phaser from 'phaser';
import { DEPTH, place } from './project';

interface Grain {
  x: number;
  y: number;
  /** The row of the sand under it: it is gone when it falls back there. */
  floor: number;
  vx: number;
  vy: number;
  life: number;
  colour: number;
  size: number;
}

const GRAINS = [0xfff6d8, 0xc88a4c, 0xf4dca0, 0xa86c38] as const;
export const SPARKS = [0xffffff, 0xfff27a, 0xffd23a] as const;

/** What the ball and the feet throw up, and the marks they leave. In pixels: only the picture knows about it. */
export class Sand {
  private grains: Grain[] = [];
  private dents: Array<{ x: number; y: number; w: number; age: number }> = [];
  private readonly air: Phaser.GameObjects.Graphics;
  private readonly ground: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.air = scene.add.graphics().setDepth(DEPTH.over - 1);
    this.ground = scene.add.graphics().setDepth(DEPTH.marks);
  }

  puff(x: number, d: number, n: number, colours: readonly number[] = GRAINS, z = 0): void {
    const at = place(x, d, z);
    const floor = place(x, d).y + 2;
    for (let i = 0; i < n; i++) {
      const a = 0.35 + Math.random() * 2.45;
      const v = 18 + Math.random() * 50;
      this.grains.push({ x: at.x, y: at.y - 1, floor, vx: Math.cos(a) * v, vy: -Math.sin(a) * v * 1.4, life: 0.35 + Math.random() * 0.3, colour: colours[i % colours.length]!, size: Math.random() < 0.35 ? 3 : 2 });
    }
    if (this.grains.length > 260) this.grains.splice(0, this.grains.length - 260);
  }

  dent(x: number, d: number, w = 9): void {
    this.dents.push({ ...place(x, d), w, age: 0 });
    if (this.dents.length > 30) this.dents.shift();
  }

  update(dt: number): void {
    const a = this.air.clear();
    for (const g of this.grains) {
      g.life -= dt;
      g.vy += 190 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      const s = g.life > 0.2 ? g.size : 1;
      a.fillStyle(g.colour, 1).fillRect(Math.round(g.x), Math.round(g.y), s, s);
    }
    this.grains = this.grains.filter((g) => g.life > 0 && g.y < g.floor);
    const s = this.ground.clear();
    for (const m of this.dents) {
      m.age += dt / 9;
      s.fillStyle(0xb07a42, 0.6 * (1 - m.age)).fillEllipse(m.x, m.y, m.w, 3);
      s.fillStyle(0xfff6d6, 0.6 * (1 - m.age)).fillRect(m.x - m.w / 3, m.y + 2, (m.w * 2) / 3, 1);
    }
    this.dents = this.dents.filter((m) => m.age < 1);
  }
}
