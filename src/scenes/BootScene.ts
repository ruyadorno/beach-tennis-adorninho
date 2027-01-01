import Phaser from 'phaser';
import { LOOKS } from '../views/scenery';

/** Loads what every other scene needs, then hands over. People are asked for by whoever shows them (`wardrobe.ts`). */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.setPath('');
    this.load.bitmapFont('arcade', 'assets/fonts/arcade.png', 'assets/fonts/arcade.xml');
    this.load.bitmapFont('tiny', 'assets/fonts/tiny.png', 'assets/fonts/tiny.xml');
    this.load.json('people', 'assets/people/people.json');
    this.load.spritesheet('ball', 'assets/sprites/ball.png', { frameWidth: 10, frameHeight: 10 });
    this.load.spritesheet('badges', 'assets/sprites/badges.png', { frameWidth: 24, frameHeight: 12 });
    this.load.spritesheet('stickers', 'assets/sprites/stickers.png', { frameWidth: 38, frameHeight: 38 });
    for (const k of LOOKS) {
      this.load.spritesheet(`${k}-back`, `assets/scenery/${k}-back.png`, { frameWidth: 240, frameHeight: k === 'beach' || k === 'sunset' ? 62 : 58 });
      for (const part of ['front', 'net']) this.load.image(`${k}-${part}`, `assets/scenery/${k}-${part}.png`);
    }
    this.load.image('title', 'assets/scenery/title.png');
    this.load.image('cup', 'assets/story/cup.png');
  }

  create(): void {
    this.scene.start(new URLSearchParams(location.search).has('match') ? 'Match' : 'Title');
  }
}
