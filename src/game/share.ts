import { STR } from '../strings';
import { personOf } from './people';
import { type Run, LAST } from './run';
import type { PersonId } from './people';

/** What a run turns into when it is shared: text and a link that dares whoever opens it. The picture is painted elsewhere. */

/** The end of a run: who, how many points, with whom, and how far. */
export interface RunEnd {
  name: string;
  score: number;
  mate: PersonId;
  /** Matches won: 5 is the whole ladder. */
  reached: number;
  /** Games of each match, where they are known. */
  results?: Run['results'];
  outfit?: Run['outfit'];
}

/** A friend's score, carried by the link they shared. */
export interface Dare {
  name: string;
  score: number;
}

/** A link is typed by hand sooner or later, so a score in one is kept within what the board can show. */
const MOST = 999999;

/** 48200 as "48,200", or "48.200" where the language writes it so: the same on every device. */
export function points(score: number, thousands: string = STR.thousands): string {
  return String(Math.max(0, Math.floor(score))).replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
}

export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/** "SEU ZE" as "Seu Ze", for a sentence. */
export const titled = (s: string): string => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, gap: string, c: string) => gap + c.toUpperCase());

/** The game's address with a dare in it. */
export function dareUrl(base: string, dare: Dare): string {
  return `${base}?beat=${Math.max(0, Math.floor(dare.score))}&by=${dare.name}`;
}

/** The dare in an address, if it has a good one: `?beat=48200&by=RUY`. */
export function parseDare(search: string): Dare | undefined {
  const params = new URLSearchParams(search);
  const name = params.get('by') ?? '';
  const raw = params.get('beat') ?? '';
  if (!/^[A-Z]{3}$/.test(name) || !/^\d{1,6}$/.test(raw)) return undefined;
  const score = Number(raw);
  return score > 0 && score <= MOST ? { name, score } : undefined;
}

/** The five classes as a row: a tick for each one won, a cross where it ended, and the cup. */
export function road(reached: number): string {
  const row = Array.from({ length: LAST }, (_, i) => (i < reached ? '✅' : i === reached ? '❌' : '⬜')).join('');
  return `🎾${row}${reached >= LAST ? '🏆' : ''}`;
}

/** The text that goes out with a run's postcard. `beaten` is the friend whose dare it answered, when it did. */
export function runText(run: RunEnd, base: string, beaten?: Dare): string {
  const line = fill(STR.share.run, { reached: STR.share.reached[run.reached]!, score: points(run.score), mate: titled(personOf(run.mate).name) });
  const call = beaten ? fill(STR.share.beatYou, { name: beaten.name }) : STR.share.beat;
  return [STR.share.heading, road(run.reached), line, `${call} ${dareUrl(base, run)}`].join('\n');
}
