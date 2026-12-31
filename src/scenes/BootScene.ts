import Phaser from 'phaser';

/** Loads what every other scene needs, then hands over. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.setPath('assets');
    this.load.bitmapFont('arcade', 'fonts/arcade.png', 'fonts/arcade.xml');
    this.load.bitmapFont('tiny', 'fonts/tiny.png', 'fonts/tiny.xml');
    this.load.json('people', 'sprites/people.json');
    for (const p of ['adorninho', 'menina', 'tranca', 'nina']) this.load.spritesheet(p, `sprites/${p}.png`, { frameWidth: 112, frameHeight: 86 });
    this.load.spritesheet('ball', 'sprites/ball.png', { frameWidth: 10, frameHeight: 10 });
    for (const k of ['beach-back', 'beach-front', 'net', 'title']) this.load.image(k, `scenery/${k}.png`);
  }

  create(): void {
    this.scene.start(new URLSearchParams(location.search).has('match') ? 'Match' : 'Title');
  }
}
