import type Phaser from 'phaser';
import { VIEW } from '../config';
import type { Place } from '../game/levels';
import { COURT, LEVELS } from '../tuning';
import { DEPTH, depthOf } from './project';

/** The four backdrops: the beach at noon and at sunset, the arena in town at night, and the final. */
export type Look = Place | 'sunset';
/** Where a class is played, and when. */
export const lookOf = (level: number): Look => LEVELS[level]!.light ?? LEVELS[level]!.place;
export const LOOKS = ['beach', 'sunset', 'arena', 'final'] as const satisfies readonly Look[];

const HORIZON = 30;
/** Where the net's picture goes: `tools/art/export.py` prints it. */
const NET_AT = { x: 11, y: 82 } as const;
/** How many frames of people there are behind the sand, five a second. The final has as many again for a point won. */
const FRAMES = { arena: 10, final: 12 } as const;
/** What the light does to whoever is in it. */
export const LIGHT: Readonly<Record<Look, number>> = { beach: 0xffffff, sunset: 0xffe2da, arena: 0xf2ecff, final: 0xffffff };

/** A court and what is round it, with the sea moving, or the people, and a net that gives. */
export class Scenery {
  private readonly sea?: Phaser.GameObjects.Graphics;
  private readonly fans?: Phaser.GameObjects.Sprite;
  private readonly net: Phaser.GameObjects.Image;
  private shaken = 9;
  private joy = 0;
  private readonly lights = Array.from({ length: 16 }, (_, i) => ({ x: (i * 97) % VIEW, y: HORIZON + 2 + ((i * 41) % 16), k: i * 1.7 }));

  constructor(
    scene: Phaser.Scene,
    readonly look: Look = 'beach',
  ) {
    const back = scene.add.sprite(0, 0, `${look}-back`, 0).setOrigin(0, 0).setDepth(DEPTH.back);
    if (look === 'arena' || look === 'final') this.fans = back;
    else this.sea = scene.add.graphics().setDepth(DEPTH.sea);
    scene.add.image(0, 0, `${look}-front`).setOrigin(0, 0).setDepth(DEPTH.front);
    this.net = scene.add.image(NET_AT.x, NET_AT.y, `${look}-net`).setOrigin(0, 0).setDepth(depthOf(COURT.net));
  }

  shake(): void {
    this.shaken = 0;
  }

  /** The stand is on its feet for a while. */
  cheer(seconds = 2.2): void {
    this.joy = seconds;
  }

  update(dt: number, t: number): void {
    this.shaken += dt;
    this.joy -= dt;
    this.net.y = NET_AT.y + (this.shaken < 0.45 ? Math.round(Math.sin(this.shaken * 45) * 1.6 * (1 - this.shaken / 0.45)) : 0);
    if (this.fans) {
      const n = FRAMES[this.look as keyof typeof FRAMES];
      this.fans.setFrame((Math.floor(Math.max(0, t) * (this.joy > 0 ? 8 : 5)) % n) + (this.look === 'final' && this.joy > 0 ? n : 0));
    }
    if (this.sea) this.waves(this.sea.clear(), t);
  }

  private waves(g: Phaser.GameObjects.Graphics, t: number): void {
    const dusk = this.look === 'sunset';
    g.fillStyle(dusk ? 0xffd09a : 0xd6f6fa, 1);
    for (const l of this.lights) if (Math.sin(t * 3 + l.k) > -0.2) g.fillRect(l.x, Math.round(l.y), 2 + (l.y - HORIZON) / 4, 1);
    // Two waves on their way in.
    for (const k of [0, 1]) {
      const q = (t / 4.2 + k / 2) % 1;
      g.fillStyle(dusk ? 0xffe6dc : 0xffffff, Math.min(1, q * 4));
      for (let x = 0; x < VIEW; x += 3) g.fillRect(x, Math.round(HORIZON + 10 + 11 * q + Math.sin(x / 17 + k * 2 + t)), 3, q > 0.5 ? 2 : 1);
    }
  }
}
