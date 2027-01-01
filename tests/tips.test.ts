import { describe, expect, it } from 'vitest';
import { Demo, TIPS, type Tip } from '../src/game/tips';

/** What each tip has to show: the shot that comes out of it. */
const SHOWS: Readonly<Record<Exclude<Tip, 'leave'>, string>> = { run: 'smash', time: 'volley', power: 'volley', touch: 'drop', lob: 'lob', smash: 'smash', dive: 'dive', gancho: 'gancho', veronica: 'veronica', block: 'block', serve: 'serve' };

describe('the tips', () => {
  for (const tip of TIPS) {
    it(`shows what it says: ${tip}`, () => {
      const demo = new Demo(tip);
      const shots: string[] = [];
      let [ours, rounds] = [0, 0];
      for (let t = 0; t < 30 && rounds < 2; t += 1 / 120) {
        if (demo.step(1 / 120)) rounds++;
        const m = demo.match;
        for (const e of m.take()) {
          if (e.what === 'hit' && e.by === m.hero) shots.push(e.shot);
          if (e.what === 'point' && e.why === 'out' && e.to === 0) ours++;
        }
      }
      expect(rounds).toBe(2);
      if (tip === 'leave') expect([shots.length, ours]).toEqual([0, 2]);
      else expect(new Set(shots)).toEqual(new Set([SHOWS[tip]]));
    });
  }
});
