import { type ScoreEntry, cleanBoard } from './game/leaderboard';
import type { Dare } from './game/share';
import type { Saved } from './game/match';
import { type PersonId, isPerson } from './game/people';
import { type Run, readRun } from './game/run';
import { type Album, cleanAlbum } from './game/stickers';

/**
 * What the game remembers between visits, in the browser's localStorage.
 * Every read and write is guarded: private browsing or a full disk must never stop a game.
 */
/** A game played with `?debug` is kept apart, so that nothing it did ends up in a real one. */
const PREFIX = `adorninhos-beach-tennis.${typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug') ? 'debug.' : ''}`;

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // nothing to do: the game goes on without saving
  }
}

/** Which match of which run it is. */
const nameOf = (r: Run): string => `${r.seed} ${r.outfit} ${r.mate} ${r.results.length}`;

export const storage = {
  /** The language chosen in the menu, if one was: until then the browser's own decides (src/strings.ts). */
  lang: (): string | undefined => {
    const v = read('lang');
    return typeof v === 'string' ? v : undefined;
  },
  /** True when the choice was kept, which private browsing may refuse. */
  saveLang: (lang: string): boolean => {
    write('lang', lang);
    return read('lang') === lang;
  },

  sound: (): boolean => read('sound') !== false,
  saveSound: (on: boolean): void => write('sound', on),
  music: (): boolean => read('music') !== false,
  saveMusic: (on: boolean): void => write('music', on),

  /** The run that is still going on, kept between its matches. */
  run: (): Run | undefined => readRun(read('run')),
  saveRun: (run: Run | undefined): void => write('run', run ?? null),
  /** A match of the run that is being played, for when the page goes away in the middle of it. */
  match: (run: Run): Saved | undefined => {
    const v = read('match') as { of: string; so: Saved } | null | undefined;
    if (!v || v.of !== nameOf(run)) return undefined;
    const { so } = v;
    const numbers = so && [so.score, so.quits, so.games?.[0], so.games?.[1], so.points?.[0], so.points?.[1], so.tally?.hits];
    return numbers && numbers.every(Number.isFinite) && typeof so.tally.by === 'object' ? so : undefined;
  },
  saveMatch: (run: Run, so: Saved): void => write('match', { of: nameOf(run), so }),
  dropMatch: (): void => write('match', null),
  /** The outfit and the partner picked last, where the pickers begin. */
  lastPick: (): { outfit?: string; mate?: string } => {
    const v = read('pick');
    return typeof v === 'object' && v !== null ? (v as { outfit?: string; mate?: string }) : {};
  },
  savePick: (outfit: string, mate: string): void => write('pick', { outfit, mate }),
  /** Everybody he has won a match with. */
  friends: (): PersonId[] => {
    const v = read('friends');
    return Array.isArray(v) ? [...new Set(v.filter(isPerson))] : [];
  },
  saveFriends: (who: readonly PersonId[]): void => write('friends', who),

  board: (): ScoreEntry[] => cleanBoard(read('board')),
  saveBoard: (board: readonly ScoreEntry[]): void => write('board', board),
  lastName: (): string | undefined => {
    const v = read('name');
    return typeof v === 'string' && /^[A-Z]{3}$/.test(v) ? v : undefined;
  },
  saveLastName: (name: string): void => write('name', name),

  album: (): Album => cleanAlbum(read('album')),
  saveAlbum: (album: Album): void => write('album', album),

  seenStory: (): boolean => read('story') === true,
  saveSeenStory: (): void => write('story', true),

  /** A friend's score, out of the link that was opened. */
  dare: (): Dare | undefined => {
    const v = read('dare') as Dare | null | undefined;
    return v && typeof v.name === 'string' && typeof v.score === 'number' ? v : undefined;
  },
  saveDare: (dare: Dare | undefined): void => write('dare', dare ?? null),
};
