import { describe, expect, it } from 'vitest';
import type { Flight } from '../src/game/ball';
import { flight } from '../src/game/ball';
import { Match, type MatchEvent, type Order, REST } from '../src/game/match';
import type { Shot } from '../src/game/player';
import { other } from '../src/game/score';
import { COURT, NET, SERVE } from '../src/tuning';

const DT = 1 / 120;
type Point = Extract<MatchEvent, { what: 'point' }>;

/** Runs until something happens, or not. */
function until<K extends MatchEvent['what']>(m: Match, what: K, order: (t: number) => Order = () => REST, most = 20): Extract<MatchEvent, { what: K }> | undefined {
  const t0 = m.t;
  while (m.t - t0 < most) {
    m.step(DT, order(m.t - t0));
    const e = m.take().find((x) => x.what === what);
    if (e) return e as Extract<MatchEvent, { what: K }>;
  }
  return undefined;
}

/** A rally with everybody still and this ball just hit by one side. */
function set(ball: Flight, by: 0 | 2, shot: Shot = 'volley', seed = 1): Match {
  const m = new Match({ seed });
  Object.assign(m, { phase: 'rally', ball, last: { by: m.players[by], shot }, turn: other(m.players[by].side) });
  return m;
}
const straight = (d0: number, d1: number, x = 0, air = 1.2, z = 1.2): Flight => flight({ x, d: d0, z }, { x, d: d1, z: 0 }, air);
/** A ball coming down on Adorninho, who is stood beside where it will be. */
function coming(high: boolean): Match {
  const m = set(high ? straight(12, 1.5, 2, 1.8) : straight(12, 1, 2, 1.1), 2);
  Object.assign(m.hero, { x: 1.2, d: high ? 3 : 3.2 });
  // His partner is out of it.
  Object.assign(m.mate, { x: -5, d: -1.5 });
  return m;
}
const press = (key: 'touch' | 'power', at: number, held = 0.05, x = 0): ((t: number) => Order) => (t) => ({ x: t > at ? x : 0, y: 0, touch: key === 'touch' && t > at && t < at + held, power: key === 'power' && t > at && t < at + held });

describe('how a point ends', () => {
  const ends = (m: Match): Point => {
    // Nobody is there to hit it.
    for (const p of m.players) Object.assign(p, { x: 5.3, d: p.side ? 17.8 : -1.8 });
    return until(m, 'point')!;
  };
  it('is won by a ball that lands in on the other side', () => expect(ends(set(straight(4, 10, -3), 0))).toMatchObject({ to: 0, why: 'winner' }));
  it('is an ace when that ball was the serve', () => expect(ends(set(straight(0, 10, -3, 1.6), 0, 'serve'))).toMatchObject({ to: 0, why: 'ace' }));
  it('is lost by a ball that lands out', () => {
    expect(ends(set(straight(4, 17.5, -3, 1.5), 0))).toMatchObject({ to: 1, why: 'out' });
    expect(ends(set(straight(12, 4, -5.2), 2))).toMatchObject({ to: 0, why: 'out' });
  });
  it('is lost by a ball that lands on the side it came from', () => expect(ends(set(straight(3, 6), 0))).toMatchObject({ to: 1, why: 'out' }));
  it('is lost in the net, and a serve in the net is a fault: there is only one', () => {
    expect(ends(set(straight(4, 14, 0, 0.6), 0))).toMatchObject({ to: 1, why: 'net' });
    expect(ends(set(straight(0, 14, 0, 0.7), 0, 'serve'))).toMatchObject({ to: 1, why: 'fault' });
  });
  it('is lost under the net as well', () => {
    const e = ends(set(straight(6, 10, 0, 0.35, 0.6), 0));
    expect(e).toMatchObject({ to: 1, why: 'net' });
  });
  it('goes on when the ball clips the tape', () => {
    const m = set(flight({ x: 0, d: 4, z: 1.7 }, { x: 0, d: 8, z: NET.high - 0.02 }, 0.5), 0);
    for (const p of m.players) Object.assign(p, { x: 5.3, d: p.side ? 17.8 : -1.8 });
    expect(until(m, 'cord')).toBeDefined();
    expect(until(m, 'point')).toMatchObject({ to: 0, why: 'winner' });
  });
});

describe("Adorninho's shots", () => {
  const shotOf = (m: Match, order: (t: number) => Order): Shot | undefined => {
    const e = until(m, 'hit', order, 3);
    return e?.by === m.hero ? e.shot : undefined;
  };
  it('are picked by the button and by how high the ball is', () => {
    expect(shotOf(coming(false), press('power', 0.4))).toBe('volley');
    expect(shotOf(coming(false), press('touch', 0.4))).toBe('drop');
    expect(shotOf(coming(true), press('power', 0.7))).toBe('smash');
  });
  it('are a lob when touch is still held as the ball is met', () => expect(shotOf(coming(false), press('touch', 0.3, 2))).toBe('lob'));
  it('are a dive when the ball is nearly out of reach', () => {
    const m = coming(false);
    m.hero.x = 0.05;
    expect(shotOf(m, press('power', 0.4))).toBe('dive');
  });
  it('do not come without a press', () => expect(shotOf(coming(false), () => REST)).toBeUndefined());
  it('go where the stick points', () => {
    const land = (x: number): number => {
      const m = coming(false);
      until(m, 'hit', press('power', 0.45, 0.05, x), 3);
      // The stick moves him as well, and he is still in reach.
      return Math.sign(m.ball!.vx);
    };
    expect([land(-0.8), land(0.9)]).toEqual([-1, 1]);
  });
  it('are better the nearer the press is to the moment', () => {
    const good = (at: number): number => until(coming(false), 'hit', press('power', at), 3)!.good;
    expect(good(0.5)).toBeGreaterThan(good(0.02));
  });
});

describe('the serve', () => {
  const serve = (held: number): { m: Match; e?: MatchEvent } => {
    const m = new Match({ seed: 4 });
    return { m, e: until(m, 'hit', (t) => ({ x: 0, y: 0, touch: false, power: t > 0.4 && t < 0.4 + held }), 5) };
  };
  it('waits for the player, and goes when the button is let go', () => {
    const m = new Match({ seed: 4 });
    expect(until(m, 'toss', () => REST, 6)).toBeUndefined();
    const { e } = serve(SERVE.charge * 0.75);
    expect(e).toMatchObject({ shot: 'serve', good: 1 });
  });
  it('is worse with the bar too full', () => expect((serve(1.6).e as { good: number }).good).toBeLessThan(0.5));
});

describe('a whole match', () => {
  const play = (seed: number): { m: Match; log: string } => {
    const m = new Match({ seed, auto: true });
    let log = '';
    let last: 0 | 1 | undefined;
    while (m.phase !== 'over' && m.t < 1200) {
      m.step(DT);
      for (const e of m.take()) {
        log += `${e.what}${'x' in e ? e.x.toFixed(3) : ''};`;
        if (e.what === 'toss') last = undefined;
        if (e.what !== 'hit') continue;
        // One touch a side, and never across the net.
        expect(e.by.side).not.toBe(last);
        last = e.by.side;
        expect(e.by.side === 0 ? e.d < COURT.net : e.d > COURT.net).toBe(true);
      }
      for (const p of m.players) expect(p.side === 0 ? p.d < COURT.net : p.d > COURT.net).toBe(true);
    }
    return { m, log };
  };
  it('is played to the end, by the rules, whatever the seed', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { m } = play(seed);
      expect(m.phase).toBe('over');
      expect(Math.max(...m.score.games)).toBe(2);
    }
  });
  it('is the same match for the same seed, and another for another', () => {
    expect(play(9).log).toBe(play(9).log);
    expect(play(9).log).not.toBe(play(10).log);
  });
});
