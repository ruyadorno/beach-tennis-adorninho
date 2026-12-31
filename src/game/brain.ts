import { COURT, MATCH, REACH, type Skill } from '../tuning';
import { type Flight, type Spot, after, outBy, untilSand } from './ball';
import type { Key, Player } from './player';
import { type Rng, clamp, either } from './rng';

/** How the ones the player does not hold decide: where to meet the ball, what to do with it and where to put it. */
export interface Plan {
  key: Key;
  /** Where the feet go. */
  spot: Spot;
  /** When the ball is met, in seconds from now, and by how much they are late for it. */
  t: number;
  late: number;
  z: number;
}

/** The best place to meet a ball that has just been hit. */
export function planFor(p: Player, b: Flight, key: Key, react = p.skill.react): Plan {
  const wish = key === 'power' ? 2.15 : 1.2;
  const end = untilSand(b);
  let best: Plan | undefined;
  let least = Infinity;
  for (let t = 0.1; t < end; t += 0.04) {
    const at = after(b, t);
    if (at.z < 0.3 || at.z > 2.6) continue;
    if (p.side === 0 ? at.d > COURT.net - 0.3 : at.d < COURT.net + 0.3) continue;
    const spot = { x: at.x + (p.side === 0 ? (at.x < p.x - 0.4 ? 0.8 : -0.8) : at.x > p.x + 0.2 ? -0.35 : 0.4), d: p.side === 0 ? Math.min(at.d, COURT.net - 0.85) : Math.max(at.d, COURT.net + 0.85) };
    const run = Math.hypot(spot.x - p.x, spot.d - p.d);
    const late = Math.max(0, react + Math.max(0, run - 0.35) / p.skill.pace - t);
    const cost = late * 6 + Math.abs(at.z - wish) + t * 0.1;
    if (cost < least) {
      least = cost;
      best = { key, spot, t, late, z: at.z };
    }
  }
  const down = after(b, end);
  return best ?? { key, spot: { x: down.x, d: down.d }, t: end, late: 9, z: 0 };
}

/** Lets it go by when it looks like going out. */
export const leaves = (b: Flight, skill: Skill, rng: Rng): boolean => outBy(after(b, untilSand(b))) + either(rng) * skill.judge > 0.22;

/** How long the button is held and where the stick points, for a ball met at that height. `them` are the two across the net. */
export function choose(p: Player, z: number, them: readonly Player[], rng: Rng): { key: Key; hold: boolean; x: number; y: number } {
  const s = p.skill;
  const deep = Math.min(...them.map((o) => o.fromNet));
  const close = Math.max(...them.map((o) => o.fromNet));
  const x = corner(them, rng, s.cunning);
  const y = either(rng) * 0.6;
  if (z >= REACH.over) return { key: rng() < s.smash ? 'power' : 'touch', hold: false, x, y };
  if (rng() < s.lob * (close < 3.2 ? 2 : 1)) return { key: 'touch', hold: true, x: x * 0.8, y: 0 };
  if (rng() < s.drop * (deep > 4.2 ? 3 : 1)) return { key: 'touch', hold: false, x, y: 0 };
  return { key: 'power', hold: false, x, y };
}

/** Across the court from -1 to 1: where nobody is, for whoever is looking. */
function corner(them: readonly Player[], rng: Rng, cunning: number): number {
  if (rng() >= cunning) return either(rng) * 0.75;
  const free = (x: number): number => Math.min(...them.map((o) => Math.abs(o.x - x * 3.2)));
  return [-0.9, -0.45, 0, 0.45, 0.9].reduce((a, c) => (free(c) > free(a) ? c : a));
}

/** Where to wait while somebody else has the ball: a half each, leaning toward it, and further back for a smash. */
export function post(p: Player, half: 1 | -1, ballX: number, smash: boolean): Spot {
  const from = smash ? MATCH.back : MATCH.home;
  return { x: clamp(half * MATCH.apart + ballX * 0.18, -3.4, 3.4), d: p.side === 0 ? COURT.net - from : COURT.net + from };
}
