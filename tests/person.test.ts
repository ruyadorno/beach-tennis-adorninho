import { describe, expect, it } from 'vitest';
import { Match, type Order, REST } from '../src/game/match';
import { seeded } from '../src/game/rng';

/**
 * Somebody who plays through the controls: sees the ring after `slow` seconds, runs to it, and
 * presses about when it closes, give or take `off` seconds. They aim anywhere.
 */
function person(m: Match, seed: number, slow: number, off: number): () => Order {
  const r = seeded(seed * 77);
  let last: unknown;
  let [seen, early, aim, held] = [0, 0, 0, 0.7];
  let key: 'touch' | 'power' = 'power';
  return () => {
    if (m.mine) {
      if (m.since < 0.1) held = 0.55 + r() * 0.35;
      return { ...REST, x: aim, power: m.since > 0.6 && m.since < 0.6 + held };
    }
    const ring = m.ring;
    const mine = ring && (ring.kind === 'mine' || ring.kind === 'smash');
    if (mine && last !== m.last) {
      [last, seen, early, aim] = [m.last, m.t, 0.22 + (r() * 2 - 1) * off, (r() * 2 - 1) * 0.9];
      key = r() < 0.65 ? 'power' : 'touch';
    }
    if (mine && m.t - seen < slow) return REST;
    const to = mine ? ring : { x: 1.9, d: 4.5 };
    if (!mine && m.turn === 0) return REST;
    const left = mine ? ((m.t - seen) / Math.max(0.01, ring.k)) * (1 - ring.k) : 9;
    if (left < early) return { x: aim, y: 0, touch: key === 'touch', power: key === 'power' };
    const [dx, dd] = [to.x - m.hero.x, to.d - m.hero.d];
    const far = Math.hypot(dx, dd);
    return far < 0.25 ? REST : { ...REST, x: dx / far, y: -dd / far };
  };
}

function season(slow: number, off: number): { won: number; ours: number; rally: number; long: number; minutes: number } {
  const n = 12;
  let [won, ours, points, hits, long, t] = [0, 0, 0, 0, 0, 0];
  for (let seed = 1; seed <= n; seed++) {
    const m = new Match({ seed });
    const p = person(m, seed, slow, off);
    while (m.phase !== 'over' && m.t < 1200) {
      m.step(1 / 120, p());
      for (const e of m.take()) {
        if (e.what !== 'point') continue;
        points++;
        hits += m.rally;
        if (m.rally >= 6) long++;
        if (e.to === 0) ours++;
      }
    }
    if (m.score.winner === 0) won++;
    t += m.t;
  }
  return { won: won / n, ours: ours / points, rally: hits / points, long: long / points, minutes: t / n / 60 };
}

describe('the first rivals', () => {
  it('lose to somebody who plays well, and not in a hurry', () => {
    const s = season(0.2, 0.1);
    expect(s.won).toBeGreaterThan(0.7);
    expect(s.rally).toBeLessThan(18);
    expect(s.minutes).toBeLessThan(5);
  });
  it('leave a beginner some points and rallies of six hits', () => {
    const s = season(0.4, 0.5);
    expect(s.ours).toBeGreaterThan(0.18);
    expect(s.long).toBeGreaterThan(0.25);
  });
});
