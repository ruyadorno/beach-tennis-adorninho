import type Phaser from 'phaser';
import { VIEW } from '../config';
import { COURT } from '../tuning';
import { DEPTH, depthOf } from './project';

const HORIZON = 30;
/** Where the net's picture goes: `tools/art/export.py` prints it. */
const NET_AT = { x: 11, y: 82 } as const;

/** The beach and the court on it, with the sea moving and a net that gives. */
export class Beach {
  private readonly sea: Phaser.GameObjects.Graphics;
  private readonly net: Phaser.GameObjects.Image;
  private shaken = 9;
  private readonly lights = Array.from({ length: 16 }, (_, i) => ({ x: (i * 97) % VIEW, y: HORIZON + 2 + ((i * 41) % 16), k: i * 1.7 }));

  constructor(scene: Phaser.Scene) {
    scene.add.image(0, 0, 'beach-back').setOrigin(0, 0).setDepth(DEPTH.back);
    this.sea = scene.add.graphics().setDepth(DEPTH.sea);
    scene.add.image(0, 0, 'beach-front').setOrigin(0, 0).setDepth(DEPTH.front);
    this.net = scene.add.image(NET_AT.x, NET_AT.y, 'net').setOrigin(0, 0).setDepth(depthOf(COURT.net));
  }

  shake(): void {
    this.shaken = 0;
  }

  update(dt: number, t: number): void {
    this.shaken += dt;
    this.net.y = NET_AT.y + (this.shaken < 0.45 ? Math.round(Math.sin(this.shaken * 45) * 1.6 * (1 - this.shaken / 0.45)) : 0);
    const g = this.sea.clear();
    g.fillStyle(0xd6f6fa, 1);
    for (const l of this.lights) if (Math.sin(t * 3 + l.k) > -0.2) g.fillRect(l.x, Math.round(l.y), 2 + (l.y - HORIZON) / 4, 1);
    // Two waves on their way in.
    for (const k of [0, 1]) {
      const q = (t / 4.2 + k / 2) % 1;
      g.fillStyle(0xffffff, Math.min(1, q * 4));
      for (let x = 0; x < VIEW; x += 3) g.fillRect(x, Math.round(HORIZON + 10 + 11 * q + Math.sin(x / 17 + k * 2 + t)), 3, q > 0.5 ? 2 : 1);
    }
  }
}
