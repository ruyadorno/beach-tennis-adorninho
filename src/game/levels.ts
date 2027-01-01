import { LEVELS, SKILL, STAT, type Skill } from '../tuning';
import type { Person } from './people';
import { clamp } from './rng';

/** The five classes of a run, the easiest first. */
export const CLASSES = ['D', 'C', 'B', 'A', 'PRO'] as const;
export type Class = (typeof CLASSES)[number];
export type Place = 'beach' | 'arena' | 'final';
export const placeOf = (level: number): Place => LEVELS[clamp(level, 0, LEVELS.length - 1)]!.place;

/** How somebody plays: what their side of the net is worth in this class, and what they are good at themselves. */
export function skillOf(p: Person, who: 'mate' | 'rival', level: number): Skill {
  const base = who === 'mate' ? SKILL.mate : LEVELS[level]!.rival;
  const s = (k: keyof Person['stats']): number => p.stats[k] - 3;
  const some = (v: number, by: number): number => clamp(v + by, 0, 1);
  return {
    ...base,
    pace: base.pace + s('pace') * STAT.pace,
    react: Math.max(0.08, base.react - s('reach') * STAT.react),
    good: clamp(base.good + s('touch') * STAT.good, 0.2, 0.98),
    smash: some(base.smash, s('smash') * STAT.smash),
    serve: some(base.serve, s('serve') * STAT.serve),
    drop: some(base.drop, s('touch') * STAT.drop),
    dive: some(base.dive, s('reach') * STAT.dive),
  };
}
