import type { Side } from './score';

/** The moves as they are drawn: frames, milliseconds to a frame, and the frame that meets the ball. */
export const MOVES = {
  ready: { n: 4, ms: 190 },
  run: { n: 8, ms: 80 },
  back: { n: 8, ms: 85 },
  side: { n: 4, ms: 85 },
  serve: { n: 8, ms: 95, hit: 4 },
  forehand: { n: 4, ms: 75, hit: 1 },
  backhand: { n: 4, ms: 75, hit: 1 },
  drop: { n: 4, ms: 100, hit: 1 },
  lob: { n: 5, ms: 85, hit: 1 },
  smash: { n: 6, ms: 85, hit: 2 },
  gancho: { n: 5, ms: 90, hit: 2 },
  veronica: { n: 4, ms: 95, hit: 1 },
  block: { n: 3, ms: 100, hit: 1 },
  dive: { n: 6, ms: 105, hit: 2 },
  stand: { n: 4, ms: 240 },
  tap: { n: 4, ms: 120 },
  celebrate: { n: 6, ms: 95 },
  sad: { n: 2, ms: 400 },
} as const satisfies Record<string, { n: number; ms: number; hit?: number }>;
export type Move = keyof typeof MOVES;
export type Stroke = 'serve' | 'forehand' | 'backhand' | 'drop' | 'lob' | 'smash' | 'gancho' | 'veronica' | 'block' | 'dive';
/** The way a move is turned: running to either side, a ball met on the other side of the body, or standing on the left for the tap. */
export type Turn = '' | '@e' | '@w' | '@l';

/** Moves that end, and hold their last frame until something else begins. The others go round. */
const ONCE: ReadonlySet<Move> = new Set<Move>(['serve', 'forehand', 'backhand', 'drop', 'lob', 'smash', 'gancho', 'veronica', 'block', 'dive']);

export const frameOf = (move: Move, seconds: number): number => {
  const m = MOVES[move];
  const i = Math.max(0, Math.floor((seconds * 1000) / m.ms + 1e-6));
  return ONCE.has(move) ? Math.min(m.n - 1, i) : i % m.n;
};

/** Seconds from the beginning of a stroke to the middle of the frame that meets the ball, and to its end. */
export const windUp = (m: Stroke): number => ((MOVES[m].hit + 0.5) * MOVES[m].ms) / 1000;
export const lasts = (m: Stroke): number => (MOVES[m].n * MOVES[m].ms) / 1000;

/** Where the racket is in that frame: metres across from the feet and up from the sand. Measured off the model (`people.json`). */
export const RACKET: Readonly<Record<Side, Readonly<Record<string, readonly [number, number]>>>> = {
  0: { serve: [0.8, 2.07], forehand: [1.03, 1.2], backhand: [-1.01, 1.15], drop: [0.91, 0.13], 'drop@l': [-0.17, 0.13], lob: [0.98, 0.37], 'lob@l': [0.13, 0.37], smash: [0.84, 2.07], gancho: [0.26, 1.8], veronica: [-0.6, 1.99], block: [0.72, 0.89], dive: [1.07, 0.35], 'dive@l': [-0.46, 0.35] },
  1: { serve: [-0.36, 2.07], forehand: [-0.41, 1.2], backhand: [0.37, 1.15], drop: [0.17, 0.13], 'drop@l': [-0.91, 0.13], lob: [-0.13, 0.37], 'lob@l': [-0.98, 0.37], smash: [-0.32, 2.07], gancho: [-1.12, 1.8], veronica: [0.33, 1.99], block: [-0.51, 0.89], dive: [0.46, 0.35], 'dive@l': [-1.07, 0.35] },
};
