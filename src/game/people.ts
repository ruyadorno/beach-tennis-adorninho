import wardrobe from './wardrobe.json';

/** From 1 to 5. What each does in play is `skillOf` in `levels.ts`. */
export interface Stats {
  pace: number;
  smash: number;
  touch: number;
  reach: number;
  serve: number;
}
export const STATS = ['pace', 'smash', 'touch', 'reach', 'serve'] as const;

export type Id = keyof typeof wardrobe.people;
export type PersonId = Exclude<Id, 'adorninho'>;
/** Everybody who can play beside him or against him. */
export const PEOPLE = Object.keys(wardrobe.people).filter((p) => p !== 'adorninho') as PersonId[];

export interface Person {
  id: Id;
  name: string;
  /** Three letters, for the board. */
  code: string;
  stats: Stats;
}
export const personOf = (id: Id): Person => ({ id, ...wardrobe.people[id] });
export const isPerson = (v: unknown): v is PersonId => PEOPLE.includes(v as PersonId);
