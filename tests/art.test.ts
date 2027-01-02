import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LANGS } from '../src/game/lang';
import { MOVES, RACKET } from '../src/game/moves';
import { PEOPLE } from '../src/game/people';
import { LAST } from '../src/game/run';
import { STICKERS, STICKER_COLUMNS, STICKER_SIDE } from '../src/game/stickers';
import { place } from '../src/views/project';

const root = new URL('../public/assets/', import.meta.url);
const sheets = JSON.parse(readFileSync(new URL('people/people.json', root), 'utf8'));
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
  it('has a sheet for everybody on each side of the net, and a row each on the small one', () => {
    const last = Math.max(...Object.values(sheets.moves as Record<string, { at: number; n: number }>).map((m) => m.at + m.n));
    for (const p of ['adorninho-n', ...PEOPLE.flatMap((id) => [`${id}-n`, `${id}-s`])]) {
      const [w, h] = size(`people/${p}.png`);
      expect(w, p).toBe(sheets.cols * sheets.w);
      expect((h / sheets.h) * sheets.cols, p).toBeGreaterThanOrEqual(last);
    }
    expect(sheets.everybody.order.toSorted()).toEqual(['adorninho', ...PEOPLE].toSorted());
    expect(size('people/everybody.png')).toEqual([sheets.everybody.cols * sheets.w, sheets.everybody.order.length * sheets.h]);
  });
  it('has the other pictures in the sizes the game cuts them in', () => {
    expect(size('sprites/stickers.png')).toEqual([STICKER_COLUMNS * STICKER_SIDE, Math.ceil(STICKERS.length / STICKER_COLUMNS) * STICKER_SIDE]);
    expect(size('sprites/badges.png')).toEqual([24 * LAST, 12]);
    expect(size('scenery/arena-back.png')).toEqual([240, 58 * 10]);
    expect(size('scenery/final-back.png')).toEqual([240, 58 * 24]);
    for (let k = 0; k <= LAST; k++) expect(size(`share/photo-${k}.png`)).toEqual([240, 176]);
    for (const lang of LANGS) expect(size(`share/key-art-${lang}.png`)).toEqual([1200, 630]);
  });
  it('has icons as big as the manifest says', () => {
    const m = JSON.parse(readFileSync(new URL('../manifest.webmanifest', root), 'utf8')) as { icons: Array<{ src: string; sizes: string }> };
    for (const i of m.icons) expect(size(`../${i.src}`).join('x')).toBe(i.sizes);
  });
  it('is an app of its own beside the other games of the site', () => {
    const m = JSON.parse(readFileSync(new URL('../manifest.webmanifest', root), 'utf8')) as { id?: string; start_url: string };
    const start = new URL(m.start_url, 'https://ruyadorno.com/beach-tennis-adorninho/manifest.webmanifest');
    // A browser reads `id` from the root of the site, not from the game's folder: "." is the same app for every game there.
    expect(m.id === undefined ? start.href : new URL(m.id, start.origin).href).toBe('https://ruyadorno.com/beach-tennis-adorninho/');
  });
  it('keeps the whole court in the view', () => {
    for (const x of [-4, 4]) for (const d of [0, 16]) {
      const p = place(x, d);
      expect(Math.min(p.x, p.y, 240 - p.x, 240 - p.y)).toBeGreaterThan(10);
    }
  });
});
