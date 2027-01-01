import type Phaser from 'phaser';
import { frameOf } from '../game/moves';
import type { Seen } from '../game/replay';
import { DEPTH, depthOf, place } from './project';

interface Cut {
  at: number;
  n: number;
  ms: number;
  hit?: number;
}
/** How the people's sheets are laid out (`public/assets/people/people.json`). */
export interface Sheets {
  w: number;
  h: number;
  feet: number;
  cols: number;
  moves: Record<string, Cut>;
  /** Adorninho in his own shirt, for the story. */
  own: Record<string, Cut>;
  /** The small sheet of everybody: a row a person, and the column each move begins in. */
  everybody: { order: string[]; cols: number; stand: number; celebrate: number; sad: number };
  /** The places on an outfit: which of its colours each pattern has there, or a letter for what is not the top. */
  regions: string[];
}

/** One person on the sand, with a shadow. */
export class Figure {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;

  constructor(
    scene: Phaser.Scene,
    private readonly sheets: Sheets,
    key: string,
    light = 0xffffff,
  ) {
    this.sprite = scene.add.sprite(0, 0, key, 0).setOrigin(0.5, sheets.feet / sheets.h).setTint(light);
    this.shadow = scene.add.ellipse(0, 0, 27, 9, 0x603628, 0.38).setDepth(DEPTH.shadows);
  }

  setVisible(on: boolean): void {
    this.sprite.setVisible(on);
    this.shadow.setVisible(on);
  }

  update(p: Seen): void {
    const at = this.sheets.moves[p.move + p.turn] ?? this.sheets.moves[p.move]!;
    this.still(p.x, p.d, p.z, at.at + frameOf(p.move, p.clock));
  }

  /** A frame of the sheet as it is, for a scene that knows which it wants. */
  still(x: number, d: number, z: number, frame: number): void {
    const at = place(x, d, z);
    this.sprite.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(depthOf(d)).setFrame(frame);
    this.shadow.setPosition(at.x, place(x, d).y).setScale(Math.max(0.6, 1 - z * 0.18));
  }
}
