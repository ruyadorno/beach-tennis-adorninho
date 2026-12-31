import { describe, expect, it } from 'vitest';
import { Score, type Side } from '../src/game/score';

const play = (s: Score, sides: Side[]): string[] => sides.map((x) => s.award(x));

describe('the score', () => {
  it('calls 15, 30, 40 and game', () => {
    const s = new Score();
    const called = [0, 0, 0].map(() => (s.award(0), s.called(0)));
    expect(called).toEqual(['15', '30', '40']);
    expect(s.award(0)).toBe('game');
    expect([s.called(0), s.called(1), s.games]).toEqual(['0', '0', [1, 0]]);
  });
  it('has one deciding point at 40-40, and no advantage', () => {
    const s = new Score();
    play(s, [0, 1, 0, 1, 0, 1]);
    expect(s.deciding).toBe(true);
    expect(s.award(1)).toBe('game');
    expect(s.games).toEqual([0, 1]);
  });
  it('gives the match to whoever wins two games of three', () => {
    const s = new Score();
    expect(play(s, [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0]).filter((x) => x !== 'point')).toEqual(['game', 'game', 'match']);
    expect(s.winner).toBe(0);
    expect(s.award(1)).toBe('match');
    expect(s.games).toEqual([2, 1]);
  });
  it('goes to three games of five', () => {
    const s = new Score(5);
    play(s, Array<Side>(8).fill(1));
    expect(s.winner).toBeUndefined();
    play(s, [1, 1, 1, 1]);
    expect(s.winner).toBe(1);
  });
  it('gives each of the four a whole game to serve', () => {
    const s = new Score(9);
    const turns = Array.from({ length: 5 }, () => {
      const t = s.turn;
      play(s, [0, 0, 0, 0]);
      return t;
    });
    expect(turns).toEqual([0, 1, 2, 3, 0]);
  });
});
