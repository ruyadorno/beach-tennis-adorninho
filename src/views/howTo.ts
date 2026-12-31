import type Phaser from 'phaser';
import { VIEW } from '../config';
import { STR } from '../strings';
import { RING } from './court';
import { type Hint, INK, Layer } from './ui';

/** The pages behind CONTROLS: what the console and the keys do, then what the ring says. */
export const PAGES = 2;

export function howTo(scene: Phaser.Scene, page: number): Layer {
  const l = new Layer(scene, 2100);
  l.shade(0.55);
  l.panel(8, 8, VIEW - 16, 208, 0.95);
  if (page === 0) controls(l);
  else rings(l);
  l.legend([{ intents: ['touch', 'power'], text: STR.how.go }], VIEW - 13);
  return l;
}

/** The way that fits the device comes first. */
function controls(l: Layer): void {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const H = STR.how;
  const buttons = (y: number): number => {
    l.text(VIEW / 2, y, H.buttons, INK.yellow);
    const rows: Array<[Hint[], string]> = [[['stick'], H.run], [['touch'], H.touch], [['touch'], H.lob], [['power'], H.power], [['power'], H.smash], [['touch', 'power'], H.dive], [['power'], H.serve]];
    rows.forEach(([chips, words], i) => {
      const at = y + 16 + i * 13;
      chips.forEach((c, k) => l.chip(c, 18 + k * 11, at, 8));
      l.text(44, at, words, INK.white, 'tiny', 0);
    });
    return y + 16 + rows.length * 13 + 6;
  };
  const keyboard = (y: number): number => {
    l.text(VIEW / 2, y, H.keys, INK.yellow);
    const rows: Array<[string, string]> = [[H.arrows, H.move], ['A', H.likeTouch], ['S', H.likePower]];
    rows.forEach(([key, words], i) => {
      const at = y + 16 + i * 13;
      l.text(18, at, key, INK.pink, 'tiny', 0);
      l.text(60, at, words, INK.white, 'tiny', 0);
    });
    return y + 16 + rows.length * 13 + 6;
  };
  const [first, second] = touch ? [buttons, keyboard] : [keyboard, buttons];
  second(first(18));
}

function rings(l: Layer): void {
  const H = STR.how;
  l.text(VIEW / 2, 20, H.rings, INK.yellow);
  const g = l.add(l.scene.add.graphics());
  (['mine', 'smash', 'mate', 'out'] as const).forEach((k, i) => {
    const y = 52 + i * 28;
    g.fillStyle(0xf0cf90, 1).fillRoundedRect(20, y - 10, 44, 22, 3);
    if (k === 'out') g.lineStyle(2, RING.out, 1).lineBetween(37, y - 1, 47, y + 3).lineBetween(37, y + 3, 47, y - 1);
    else g.lineStyle(2, RING[k], 1).strokeEllipse(42, y + 1, 26, 11).fillStyle(RING[k], 0.6).fillEllipse(42, y + 1, 11, 4.6);
    l.text(74, y - 3, H[k === 'smash' ? 'high' : k], INK.white, 'tiny', 0);
  });
  l.text(VIEW / 2, 170, H.when, INK.yellow, 'tiny');
  l.text(VIEW / 2, 186, H.bounce, INK.yellow, 'tiny');
}
