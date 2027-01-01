import { describe, expect, it } from 'vitest';
import { Match } from '../src/game/match';
import { Replay, Tape, worth } from '../src/game/replay';
import { REPLAY } from '../src/tuning';

const DT = 1 / 120;
/** Plays until a point of ours worth seeing again. */
function good(): { m: Match; tape: Tape } {
  for (let seed = 1; seed < 40; seed++) {
    const m = new Match({ seed, auto: true });
    const tape = new Tape();
    while (m.phase !== 'over') {
      m.step(DT);
      tape.record(m, m.take());
      if (m.phase === 'point' && m.since > REPLAY.wait && worth(m)) return { m, tape };
    }
  }
  throw new Error('nobody ever smashed one');
}

describe('a point seen again', () => {
  const { m, tape } = good();
  it('keeps only the last seconds', () => {
    expect(tape.instants.at(-1)!.t - tape.instants[0]!.t).toBeLessThan(REPLAY.keep + 2.1);
    expect(tape.instants.at(-1)!.players).toHaveLength(4);
  });
  const fresh = (): Replay => new Replay(tape.since(m.hitAt - REPLAY.before), m.hitAt);
  it('goes through all of it, slower around the hit, and ends', () => {
    const r = fresh();
    const rates = new Set<number>();
    let t = 0;
    for (; !r.done && t < 30; t += 1 / 60) {
      r.step(1 / 60, 0);
      rates.add(r.rate);
    }
    expect([...rates].toSorted()).toEqual([REPLAY.slow, REPLAY.pace]);
    expect(t).toBeLessThan(9);
    expect(r.now).toBe(r.instants.at(-1));
  });
  it('stops when asked and winds both ways', () => {
    const r = fresh();
    for (let i = 0; i < 60; i++) r.step(1 / 60, 1);
    const at = r.at;
    r.paused = true;
    r.step(0.5, 0);
    expect(r.at).toBe(at);
    r.step(0.5, -1);
    expect(r.at).toBeLessThan(at);
  });
});
