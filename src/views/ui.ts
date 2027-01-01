import type Phaser from 'phaser';
import { VIEW } from '../config';
import type { Intent } from '../input/intents';
import { SERVE } from '../tuning';

/** The joystick or a button, for hints that point at them. */
export type Hint = Intent | 'stick';
export const CHIP: Readonly<Record<Hint, number>> = { stick: 0x3f7fe8, touch: 0xf0b428, power: 0x2fb45a };

export const INK = { white: 0xffffff, yellow: 0xffd23a, dim: 0x9aa0c8, dark: 0x140c2c, pink: 0xff7ab0 } as const;

type Thing = Phaser.GameObjects.GameObject & { setDepth(d: number): unknown; setVisible(v: boolean): unknown };

/** Things drawn over the game: panels, hints, words. They can be shown and hidden as one. */
export class Layer {
  private items: Thing[] = [];

  constructor(
    readonly scene: Phaser.Scene,
    readonly depth = 2000,
  ) {}

  add<T extends Thing>(obj: T, depth = this.depth): T {
    obj.setDepth(depth);
    this.items.push(obj);
    return obj;
  }

  setVisible(on: boolean): void {
    for (const i of this.items) i.setVisible(on);
  }

  destroy(): void {
    for (const i of this.items) i.destroy();
    this.items = [];
  }

  text(x: number, y: number, s: string, tint: number = INK.white, font: 'arcade' | 'tiny' = 'arcade', originX = 0.5): Phaser.GameObjects.BitmapText {
    const t = this.scene.add.bitmapText(x, y, font, s).setOrigin(0, 0).setTint(tint);
    // On whole pixels, whatever the width of the words.
    t.x = Math.round(x - t.width * originX);
    return this.add(t);
  }

  /** A dark box with a light edge. */
  panel(x: number, y: number, w: number, h: number, alpha = 0.94): void {
    this.add(this.scene.add.rectangle(x, y, w, h, INK.dark, alpha).setOrigin(0, 0), this.depth - 0.3);
    this.add(this.scene.add.rectangle(x + 1, y + 1, w - 2, h - 2).setOrigin(0, 0).setStrokeStyle(1, 0x8a7ad8, 1), this.depth - 0.2);
  }

  /** Dims the whole view. */
  shade(alpha: number): void {
    this.add(this.scene.add.rectangle(0, 0, VIEW, VIEW, 0x0a0618, alpha).setOrigin(0, 0), this.depth - 0.5);
  }

  chip(intent: Hint, x: number, y: number, size = 6): void {
    if (intent === 'stick') this.add(this.scene.add.circle(x + size / 2, y + size / 2, size / 2, CHIP.stick).setStrokeStyle(1, 0xffffff, 0.5));
    else this.add(this.scene.add.rectangle(x, y, size, size, CHIP[intent]).setOrigin(0, 0).setStrokeStyle(1, 0xffffff, 0.5));
  }

  /** A row of hints along the bottom: chips that match the buttons on the frame, each followed by what it does here. */
  legend(items: Array<{ intents: Hint[]; text: string }>, y = VIEW - 13): Phaser.GameObjects.BitmapText[] {
    this.add(this.scene.add.rectangle(0, y - 4, VIEW, 17, 0x0a0618, 0.7).setOrigin(0, 0), this.depth - 0.1);
    const labels = items.map((i) => this.text(0, y, i.text, INK.white, 'tiny', 0));
    const widths = items.map((i, k) => i.intents.length * 8 + 2 + labels[k]!.width);
    let x = Math.round((VIEW - widths.reduce((a, b) => a + b, 0) - 12 * (items.length - 1)) / 2);
    items.forEach((item, k) => {
      item.intents.forEach((intent, i) => this.chip(intent, x + i * 8, y + 1));
      labels[k]!.x = x + item.intents.length * 8 + 2;
      x += widths[k]! + 12;
    });
    return labels;
  }
}

/** The bar of a serve under somebody's feet: green is hard and safe. */
export function serveBar(g: Phaser.GameObjects.Graphics, x0: number, y0: number, charge: number, floor = VIEW - 8): void {
  const w = 40;
  const [x, y] = [Math.round(x0 - w / 2), Math.round(Math.min(y0 + 6, floor))];
  const [lo, hi] = SERVE.best;
  g.fillStyle(INK.dark, 1).fillRect(x - 1, y - 1, w + 2, 6);
  g.fillStyle(0x4a3a78, 1).fillRect(x, y, w, 4).fillStyle(0x2f7a58, 1).fillRect(x + w * lo, y, w * (hi - lo), 4);
  g.fillStyle(charge > hi ? 0xff4a3a : charge >= lo ? 0x46d873 : INK.yellow, 1).fillRect(x, y, Math.round(w * charge), 4);
}
