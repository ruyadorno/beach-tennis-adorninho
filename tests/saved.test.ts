import { describe, expect, it } from 'vitest';
import { Match } from '../src/game/match';

const DT = 1 / 120;
const play = (m: Match, done: () => boolean): void => {
  for (let i = 0; i < 120 * 900 && !done(); i++) m.step(DT);
};

describe('a match that was walked out of', () => {
  it('goes on from the same score, with the same side serving', () => {
    const m = new Match({ seed: 4, auto: true });
    play(m, () => m.score.games[0] + m.score.games[1] === 1 && m.score.points[0] + m.score.points[1] > 1 && m.phase === 'serve');
    const so = JSON.parse(JSON.stringify(m.saved())) as ReturnType<Match['saved']>;
    const n = new Match({ seed: 9 });
    n.restore(so);
    expect([n.score.games, n.score.points, n.points, n.server.side]).toEqual([m.score.games, m.score.points, m.points, m.server.side]);
    expect(n.tally.saved()).toEqual(m.tally.saved());
    expect(n.quits).toBe(0);
  });
  it('forgives one rally, and no more', () => {
    const m = new Match({ seed: 4, auto: true });
    play(m, () => m.phase === 'rally' && m.rally > 1);
    const again = (so: ReturnType<Match['saved']>): Match => {
      const n = new Match({ seed: 5, auto: true });
      n.restore(so);
      return n;
    };
    const first = again(m.saved());
    expect([first.quits, first.score.points]).toEqual([1, m.score.points]);
    play(first, () => first.phase === 'rally' && first.rally > 1);
    const was = first.score.points[1];
    expect(again(first.saved()).score.points[1]).toBe(was + 1);
  });
});
