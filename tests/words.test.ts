import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WORDS } from '../src/strings';
import { formatHud } from '../src/ui/hud';

/** How wide a line is in one of the two bitmap fonts. */
const font = (name: string): ((s: string) => number) => {
  const xml = readFileSync(new URL(`../public/assets/fonts/${name}.xml`, import.meta.url), 'utf8');
  const wide = new Map([...xml.matchAll(/<char id="(\d+)"[^>]*xadvance="(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2])]));
  return (s) => [...s].reduce((n, c) => {
    const w = wide.get(c.codePointAt(0)!);
    if (w === undefined) throw new Error(`${name} has no ${c}`);
    return n + w;
  }, 0);
};
const arcade = font('arcade');
const tiny = font('tiny');

describe('the words in every language', () => {
  for (const [lang, w] of Object.entries(WORDS)) {
    it(`fits the screen in ${lang}`, () => {
      const H = w.how;
      for (const s of [H.buttons, H.keys, H.rings]) expect(arcade(s), s).toBeLessThan(220);
      for (const s of [H.run, H.touch, H.lob, H.power, H.smash, H.dive, H.serve]) expect(tiny(s), s).toBeLessThan(184);
      for (const s of [H.move, H.likeTouch, H.likePower]) expect(tiny(s), s).toBeLessThan(168);
      expect(tiny(H.arrows), H.arrows).toBeLessThan(42);
      for (const s of [H.mine, H.high, H.mate, H.out]) expect(tiny(s), s).toBeLessThan(154);
      for (const s of [H.when, H.bounce, w.match.hold]) expect(tiny(s), s).toBeLessThan(216);
      for (const s of [w.title.play, w.title.controls]) expect(arcade(s), s).toBeLessThan(98);
      expect(tiny(w.title.poc)).toBeLessThan(122);
      for (const s of [...Object.values(w.match), w.over.won, w.over.lost]) expect(arcade(s) * (s.length > 13 ? 1 : 2), s).toBeLessThan(236);
      for (const s of [w.over.again, w.over.title]) expect(arcade(s), s).toBeLessThan(176);
      expect(tiny(w.over.rally)).toBeLessThan(120);
      expect(arcade(w.call)).toBeLessThan(120);
      for (const s of Object.values(w.timing)) expect(tiny(s), s).toBeLessThan(80);
    });
  }
});

describe('the displays on the console', () => {
  it('writes the score, the games and the points', () => {
    expect(formatHud({ score: 2500, match: 1, games: [1, 0], points: ['40', '15'] })).toEqual({ score: '002500', match: '1', games: '1-0', points: '40-15' });
    expect(formatHud({ score: -5, match: 12, games: [12, 0], points: ['0', '0'] })).toMatchObject({ score: '000000', match: '9', games: '9-0', points: '0-0' });
  });
});
