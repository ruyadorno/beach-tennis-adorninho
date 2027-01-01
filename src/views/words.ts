import type Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { INK, type Layer } from './ui';

const SPEED = 34; // letters a second

/** Two lines in a dark box, written a letter at a time. */
export class Words {
  private readonly lines: Phaser.GameObjects.BitmapText;
  private all = '';
  private shown = 0;
  private box?: () => void;

  constructor(
    ui: Layer,
    private readonly middle: number,
    y: number,
  ) {
    // The box comes with the first words.
    this.box = (): void => ui.panel(4, y, 232, 33, 0.94);
    this.lines = ui.text(middle, y + 8, '', INK.white).setLineSpacing(4);
  }

  say(words: string): void {
    this.box?.();
    this.box = undefined;
    this.all = words;
    this.shown = 0;
    // Where the whole of it will be, so that it does not move as it is written.
    this.lines.setText(words);
    this.lines.x = Math.round(this.middle - this.lines.width / 2);
    this.lines.setText('');
  }

  get done(): boolean {
    return this.shown >= this.all.length;
  }

  finish(): void {
    this.shown = this.all.length;
    this.lines.setText(this.all);
  }

  update(dt: number): void {
    if (this.done) return;
    const was = Math.floor(this.shown);
    this.shown = Math.min(this.all.length, this.shown + dt * SPEED);
    const now = Math.floor(this.shown);
    if (now === was) return;
    this.lines.setText(this.all.slice(0, now));
    if (now % 3 === 0 && this.all[now - 1] !== ' ') sfx('say');
  }
}
