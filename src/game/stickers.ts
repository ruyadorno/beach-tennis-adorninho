import { STICKER } from '../tuning';
import { CLASSES } from './levels';
import { type Run, isChampion, reachedBy } from './run';
import type { Tally } from './tally';

/** The album: what earns each sticker is in the strings, and is checked here. The pictures are in this order (`tools/art/stickers.py`). */
export const STICKERS = [
  { id: 'ace' },
  { id: 'fish' },
  { id: 'hook' },
  { id: 'smash' },
  { id: 'curta' },
  { id: 'lob' },
  { id: 'cord' },
  { id: 'rally' },
  { id: 'forty' },
  { id: 'love' },
  { id: 'leave' },
  { id: 'vero' },
  { id: 'C' },
  { id: 'B' },
  { id: 'A' },
  { id: 'PRO' },
  { id: 'cup' },
  { id: 'friends', secret: true },
  { id: 'perfect', secret: true },
  { id: 'wall', secret: true },
] as const satisfies ReadonlyArray<{ id: string; secret?: true }>;
export type StickerId = (typeof STICKERS)[number]['id'];
export const STICKER_COLUMNS = 5;
export const STICKER_SIDE = 38;

/** The day each sticker was earned. */
export type Album = Partial<Record<StickerId, string>>;

export const isSecret = (id: StickerId): boolean => STICKERS.some((s) => s.id === id && 'secret' in s);
export const stickerIndex = (id: StickerId): number => STICKERS.findIndex((s) => s.id === id);
export const countStickers = (a: Album): number => STICKERS.filter((s) => a[s.id] !== undefined).length;

/** Whatever came out of storage, as a clean album. */
export function cleanAlbum(raw: unknown): Album {
  if (typeof raw !== 'object' || raw === null) return {};
  const got = raw as Record<string, unknown>;
  return Object.fromEntries(STICKERS.filter((s) => typeof got[s.id] === 'string').map((s) => [s.id, got[s.id]])) as Album;
}

/** The stickers a match has earned so far. */
export function earnedIn(t: Tally): StickerId[] {
  const { by } = t;
  const tests: Partial<Record<StickerId, boolean>> = {
    ace: t.aces > 0,
    fish: t.dived > 0,
    hook: !!by.gancho,
    smash: !!by.smash,
    curta: !!by.drop,
    lob: !!by.lob,
    vero: !!by.veronica,
    cord: t.taped > 0,
    rally: t.longest >= STICKER.rally,
    forty: t.deciding > 0,
    love: t.love > 0,
    leave: t.left >= STICKER.left,
    perfect: t.perfect >= STICKER.perfect,
    wall: t.walls >= STICKER.walls,
  };
  return STICKERS.map((s) => s.id).filter((id) => tests[id]);
}

/** The stickers for how far a run has gone, and for how many people he has won a match with. */
export function earnedBy(r: Run, friends: number): StickerId[] {
  const out: StickerId[] = CLASSES.slice(1, reachedBy(r) + 1).filter((c) => c !== 'D');
  if (isChampion(r)) out.push('cup');
  if (friends >= STICKER.friends) out.push('friends');
  return out;
}

/** The album with the new ones in it, and which of them are new. */
export function addStickers(album: Album, ids: readonly StickerId[], day: string): { album: Album; fresh: StickerId[] } {
  const fresh = ids.filter((id, i) => album[id] === undefined && ids.indexOf(id) === i);
  return { album: fresh.length ? { ...album, ...Object.fromEntries(fresh.map((id) => [id, day])) } : album, fresh };
}
