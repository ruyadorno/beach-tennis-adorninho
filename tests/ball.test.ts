import { describe, expect, it } from 'vitest';
import { advance, after, flight, outBy, overNet, shot, untilSand } from '../src/game/ball';
import { NET } from '../src/tuning';

const from = { x: 1, d: 4, z: 1.2 };

describe('the ball in the air', () => {
  it('gets to the point it is sent to, in the time it is given', () => {
    const f = flight(from, { x: -2, d: 13, z: 0 }, 1.2);
    expect(untilSand(f)).toBeCloseTo(1.2);
    expect(after(f, 1.2)).toMatchObject({ x: expect.closeTo(-2), d: expect.closeTo(13), z: expect.closeTo(0) });
  });
  it('goes the same way in small steps as in one', () => {
    const f = flight(from, { x: 0, d: 12, z: 0 }, 1);
    const end = after(f, 0.5);
    for (let i = 0; i < 60; i++) advance(f, 1 / 120);
    expect([f.x, f.d, f.z].map((v, i) => v - [end.x, end.d, end.z][i]!).every((v) => Math.abs(v) < 1e-9)).toBe(true);
  });
  it('takes longer rather than go through the net, however low it is hit', () => {
    for (const z of [0.2, 0.6, 1.2, 2.4]) for (const d of [0, 3, 6.5]) for (const to of [9.5, 12, 15]) {
      const f = shot({ x: 0, d, z }, { x: 2, d: to }, 0.6, 0.2);
      expect(overNet(f)!, `${z} ${d} ${to}`).toBeGreaterThanOrEqual(NET.high + 0.2);
      expect(after(f, untilSand(f)).d).toBeCloseTo(to);
    }
  });
  it('can go into the net when it is hit badly', () => {
    expect(overNet(shot({ x: 0, d: 5, z: 1 }, { x: 0, d: 14 }, 0.5, -0.5))!).toBeLessThan(NET.high);
  });
  it('is in on the line and out past it', () => {
    expect(outBy({ x: 4.05, d: 12 })).toBeLessThanOrEqual(0);
    expect(outBy({ x: 4.3, d: 12 })).toBeGreaterThan(0);
    expect(outBy({ x: 0, d: 16.3 })).toBeGreaterThan(0);
  });
});
