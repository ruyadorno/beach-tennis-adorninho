import type Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import type { MatchEvent } from '../game/match';
import { HARD } from '../game/player';
import type { Court } from './court';
import { SPARKS } from './sand';

/** What the ball and the feet do to the sand, the net, the ear and the view: in a match, in its replays and in the tips. */
export function hear(scene: Phaser.Scene, court: Court, e: MatchEvent): void {
  const { sand, scenery } = court;
  switch (e.what) {
    case 'toss':
      sfx('toss');
      break;
    case 'hit': {
      const hard = HARD.has(e.shot);
      sfx(hard ? 'smash' : e.shot === 'block' ? 'block' : e.shot === 'volley' || e.shot === 'serve' ? 'volley' : 'soft');
      sand.puff(e.x, e.d, hard ? 14 : 4, SPARKS, e.z);
      if (hard) scene.cameras.main.shake(90, 0.004);
      break;
    }
    case 'dive':
      sfx('dive');
      sand.puff(e.by.x, e.by.d, 14);
      sand.dent(e.by.x, e.by.d, 22);
      break;
    case 'jump':
      sand.puff(e.by.x, e.by.d, 6);
      break;
    case 'land':
      sfx('land');
      sand.puff(e.x, e.d, 16);
      sand.dent(e.x, e.d);
      break;
    case 'net':
    case 'cord':
      sfx(e.what);
      scenery.shake();
      break;
  }
}
