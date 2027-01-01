import type Phaser from 'phaser';
import { INK, Layer } from './ui';
import { type Look, Scenery } from './scenery';

/** An empty court, dimmed, with a layer over it: what every list and chooser of the game is written on. */
export class Backing {
  readonly ui: Layer;
  readonly scenery: Scenery;
  private t = 0;

  constructor(scene: Phaser.Scene, title: string, shade = 0.8, look: Look = 'beach') {
    this.scenery = new Scenery(scene, look);
    this.ui = new Layer(scene);
    this.ui.shade(shade);
    this.ui.text(120, 7, title, INK.yellow);
    this.update(0);
  }

  update(dt: number): void {
    this.t += dt;
    this.scenery.update(dt, this.t);
  }
}
