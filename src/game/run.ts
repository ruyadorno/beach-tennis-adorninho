import { LEVELS } from '../tuning';
import { CLASSES } from './levels';
import { OUTFITS, type OutfitId } from './outfits';
import { PEOPLE, type PersonId, isPerson, personOf } from './people';
import { seeded } from './rng';

/** A run up the classes: one pair in each, and one match lost ends it. */
export interface Run {
  outfit: OutfitId;
  mate: PersonId;
  seed: number;
  /** Who waits in each class, and what they wear. */
  pairs: Array<[PersonId, PersonId]>;
  wear: OutfitId[];
  /** Games of each match so far, ours first. */
  results: Array<[number, number]>;
  points: number;
}

export const LAST = CLASSES.length;

/** Deals a run. Everybody is worth the same in all; the harder they hit and the further they reach, the higher up they tend to wait. */
export function newRun(outfit: OutfitId, mate: PersonId, seed: number): Run {
  const rng = seeded(seed);
  const worth = (p: PersonId): number => personOf(p).stats.smash + personOf(p).stats.reach + rng() * 5;
  const line = PEOPLE.filter((p) => p !== mate).map((p) => ({ p, w: worth(p) })).toSorted((a, b) => a.w - b.w).map((x) => x.p);
  const pairs = CLASSES.map((_, i): [PersonId, PersonId] => {
    const some = line.slice(i * 6, i * 6 + 6);
    const first = some.splice(Math.floor(rng() * some.length), 1)[0]!;
    return [first, some[Math.floor(rng() * some.length)]!];
  });
  const left = OUTFITS.filter((o) => o !== outfit);
  const wear = CLASSES.map(() => left.splice(Math.floor(rng() * left.length), 1)[0]!);
  return { outfit, mate, seed, pairs, wear, results: [], points: 0 };
}

const won = ([us, them]: readonly [number, number]): boolean => us > them;
/** Matches won: 5 is the whole ladder. */
export const reachedBy = (r: Run): number => r.results.filter(won).length;
/** The class being played, or the last one that was. */
export const levelOf = (r: Run): number => Math.min(LAST - 1, reachedBy(r));
export const isIn = (r: Run): boolean => r.results.every(won) && r.results.length < LAST;
export const isChampion = (r: Run): boolean => reachedBy(r) === LAST;
export const gamesOf = (level: number): number => LEVELS[level]!.games;

/** The run after its next match. */
export const played = (r: Run, games: readonly [number, number], points: number): Run => ({ ...r, results: [...r.results, [...games]], points: r.points + points });

/** Who can take the partner's place between two matches: anybody who is not waiting further up. */
export const isFree = (r: Run, p: PersonId): boolean => !r.pairs.slice(levelOf(r)).some((pair) => pair.includes(p));

/** A run out of storage, if it is a good one and still going on. */
export function readRun(raw: unknown): Run | undefined {
  const r = raw as Run | null | undefined;
  const games = (g: unknown): boolean => Array.isArray(g) && g.length === 2 && g.every((n) => Number.isInteger(n) && n >= 0 && n < 10);
  const fine =
    r && typeof r === 'object' && OUTFITS.includes(r.outfit) && isPerson(r.mate) && Number.isFinite(r.seed) && Number.isFinite(r.points) && r.points >= 0 &&
    Array.isArray(r.pairs) && r.pairs.length === LAST && r.pairs.every((p) => Array.isArray(p) && p.length === 2 && p.every(isPerson)) &&
    Array.isArray(r.wear) && r.wear.length === LAST && r.wear.every((o) => OUTFITS.includes(o)) && Array.isArray(r.results) && r.results.every(games);
  return fine && isIn(r) ? r : undefined;
}
