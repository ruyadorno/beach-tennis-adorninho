import type Phaser from 'phaser';
import { frameOf } from '../game/moves';
import type { Player } from '../game/player';
import { DEPTH, depthOf, place } from './project';

/** How the people's sheets are laid out (`public/assets/sprites/people.json`). */
export interface Sheets {
  w: number;
  h: number;
  feet: number;
  moves: Record<string, { at: number; n: number; ms: number; hit?: number }>;
}

/** One person on the sand, with a shadow. */
export class Figure {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;

  constructor(
    scene: Phaser.Scene,
    private readonly sheets: Sheets,
    key: string,
  ) {
    this.sprite = scene.add.sprite(0, 0, key, 0).setOrigin(0.5, sheets.feet / sheets.h);
    this.shadow = scene.add.ellipse(0, 0, 27, 9, 0x603628, 0.38).setDepth(DEPTH.shadows);
  }

  update(p: Player): void {
    const { x, y } = place(p.x, p.d, p.z);
    const at = this.sheets.moves[p.move + p.turn] ?? this.sheets.moves[p.move]!;
    this.sprite.setPosition(Math.round(x), Math.round(y)).setDepth(depthOf(p.d)).setFrame(at.at + frameOf(p.move, p.clock));
    this.shadow.setPosition(x, place(p.x, p.d).y).setScale(Math.max(0.6, 1 - p.z * 0.18));
  }
}
