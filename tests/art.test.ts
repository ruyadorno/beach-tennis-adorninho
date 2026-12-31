import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Match } from '../src/game/match';
import { MOVES, RACKET } from '../src/game/moves';
import { place } from '../src/views/project';

const root = new URL('../public/assets/', import.meta.url);
const sheets = JSON.parse(readFileSync(new URL('sprites/people.json', root), 'utf8'));
/** Width and height out of a PNG's header. */
const size = (file: string): [number, number] => {
  const b = readFileSync(new URL(file, root));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

describe('the pictures the game loads', () => {
  it('has every move, as long as the game thinks it is', () => {
    for (const [name, m] of Object.entries(MOVES)) expect(sheets.moves[name], name).toMatchObject(m);
    for (const t of ['run@e', 'run@w', 'dive@l', 'drop@l', 'lob@l']) expect(sheets.moves[t], t).toBeDefined();
  });
  it('has the racket where the game thinks it is', () => expect(sheets.reach).toEqual({ n: RACKET[0], s: RACKET[1] }));
  it('has a sheet for each player that holds every frame', () => {
    const last = Math.max(...Object.values(sheets.moves as Record<string, { at: number; n: number }>).map((m) => m.at + m.n));
    for (const p of new Match({ seed: 1 }).players) {
      const [w, h] = size(`sprites/${p.id}.png`);
      expect(w).toBe(sheets.cols * sheets.w);
      expect((h / sheets.h) * sheets.cols).toBeGreaterThanOrEqual(last);
    }
  });
  it('keeps the whole court in the view', () => {
    for (const x of [-4, 4]) for (const d of [0, 16]) {
      const p = place(x, d);
      expect(Math.min(p.x, p.y, 240 - p.x, 240 - p.y)).toBeGreaterThan(10);
    }
  });
});
