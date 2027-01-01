import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OUTFITS } from '../src/game/outfits';
import { PEOPLE } from '../src/game/people';
import { STICKERS } from '../src/game/stickers';
import { TIPS } from '../src/game/tips';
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
      for (const [k, s] of Object.entries(w.title)) if (k !== 'choose' && k !== 'ok') expect(arcade(k === 'album' ? `${s} 20/20` : s), s).toBeLessThan(150);
      const row = (...words: string[]): number => words.reduce((n, s) => n + tiny(s) + 10, 0) + 12 * (words.length - 1);
      const big = (s: string, n = 13): number => arcade(s) * (s.length > n ? 1 : 2);
      // Before a match.
      for (const s of [w.pick.outfit, w.pick.mate, w.album.title, w.scores.title, w.pick.random]) expect(arcade(s), s).toBeLessThan(s === w.pick.random ? 146 : 220);
      for (const s of [w.pick.same]) expect(tiny(s), s).toBeLessThan(234);
      for (const s of w.pick.too) expect(tiny(s), s).toBeLessThan(76);
      expect(Object.keys(w.outfits)).toEqual(OUTFITS);
      for (const s of Object.values(w.outfits)) {
        expect(tiny(s), s).toBeLessThan(43);
        expect(arcade(s), s).toBeLessThan(76);
      }
      for (const s of [w.pick.randomLine, w.pick.waits.replace('{c}', 'PRO'), ...Object.values(w.people)]) expect(tiny(s), s).toBeLessThan(146);
      expect(Object.keys(w.people).toSorted()).toEqual([...PEOPLE].toSorted());
      for (const s of Object.values(w.stats)) expect(tiny(s), s).toBeLessThan(50);
      expect(row(w.pick.choose, w.pick.ok, w.pick.back)).toBeLessThan(236);
      expect(row(w.pick.choose, w.how.go, w.pick.back)).toBeLessThan(236);
      expect(row(w.ladder.go, w.ladder.partner, w.ladder.leave)).toBeLessThan(236);
      expect(row(w.album.choose, w.album.see, w.album.back)).toBeLessThan(236);
      for (const s of [...Object.values(w.ladder.places), w.ladder.best.replace('{n}', '5'), w.ladder.won.replace('{us}', '2').replace('{them}', '1')]) expect(tiny(s), s).toBeLessThan(114);
      // In a match.
      for (const [k, s] of Object.entries(w.match)) expect(k === 'hold' ? tiny(s) : big(s), s).toBeLessThan(236);
      for (const s of Object.values(w.call)) expect(arcade(s), s).toBeLessThan(120);
      for (const s of Object.values(w.timing)) expect(tiny(s), s).toBeLessThan(80);
      const longer = w.replay.pause.length > w.replay.play.length ? w.replay.pause : w.replay.play;
      expect(row(w.replay.wind, longer, w.replay.skip), w.replay.wind).toBeLessThan(236);
      // After it.
      expect(big(w.tally.title), w.tally.title).toBeLessThan(236);
      expect(arcade(w.tally.title), w.tally.title).toBeLessThan(190);
      for (const s of [`${w.tally.games}  3 X 1,000`, `${w.tally.winners}  10 X 300`, `${w.tally.aces}  10 X 300`, w.tally.rally, w.tally.all, w.tally.total]) expect(tiny(s), s).toBeLessThan(140);
      for (const s of w.tally.next) expect(tiny(s), s).toBeLessThan(220);
      for (const s of [w.lost.title, w.won.title]) expect(arcade(s) * 2, s).toBeLessThan(204);
      for (const s of [w.lost.reached.replace('{c}', 'D'), w.lost.final, w.lost.line]) expect(tiny(s), s).toBeLessThan(196);
      for (const s of [...w.story.captions, ...w.won.lines.map((l) => l.replace('{name}', 'CAFEZINHO'))]) {
        const lines = s.split('\n');
        expect(lines.length, s).toBeLessThanOrEqual(2);
        for (const l of lines) expect(arcade(l), l).toBeLessThan(228);
      }
      for (const s of w.story.poster) expect(Math.min(arcade(s), tiny(s)), s).toBeLessThan(97);
      expect(row(w.story.next, w.story.skip)).toBeLessThan(236);
      for (const s of [w.initials.title, w.initials.champion]) expect(arcade(s), s).toBeLessThan(230);
      for (const s of w.scores.reached) expect(tiny(s), s).toBeLessThan(74);
      for (const s of [w.scores.dare.replace('{name}', 'WWW').replace('{score}', '188,888'), w.scores.beaten.replace('{name}', 'WWW'), w.scores.empty]) expect(tiny(s), s).toBeLessThan(230);
      // The tips and the album.
      expect(Object.keys(w.tips.list)).toEqual([...TIPS]);
      for (const [title, ...lines] of Object.values(w.tips.list)) {
        expect(arcade(title!), title).toBeLessThan(170);
        for (const l of lines) expect(tiny(l), l).toBeLessThan(218);
      }
      expect(Object.keys(w.stickers)).toEqual(STICKERS.map((s) => s.id));
      for (const { name, how } of [...Object.values(w.stickers), { name: w.album.secret, how: w.album.secretHow }]) {
        expect(arcade(name.toUpperCase()), name).toBeLessThan(232);
        expect(tiny(name.toUpperCase()), name).toBeLessThan(160);
        expect(tiny(how.toUpperCase()), how).toBeLessThan(234);
      }
    });
  }
});

describe('the displays on the console', () => {
  it('writes the score, the games and the points', () => {
    expect(formatHud({ score: 2500, match: 1, games: [1, 0], points: ['40', '15'] })).toEqual({ score: '002500', match: '1', games: '1-0', points: '40-15' });
    expect(formatHud({ score: -5, match: 12, games: [12, 0], points: ['0', '0'] })).toMatchObject({ score: '000000', match: '9', games: '9-0', points: '0-0' });
  });
});
