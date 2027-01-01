/**
 * Every speed, distance and timing of the game, in metres and seconds. The court is measured from
 * behind Adorninho: x across from the middle (right is positive), d into it from his baseline (0)
 * to theirs (16), z up. `tools/art/court.py` has the same court, and paints it.
 */
export const COURT = { long: 16, half: 4, net: 8, /** A ball this near the outside of a line touched it. */ line: 0.1 } as const;

export const NET = {
  high: 1.7,
  /** Under the mesh it is open, and a ball that goes through there is lost all the same. */
  gap: 0.7,
  /** Posts stand this far from the middle. */
  posts: 4.5,
  /** This far under the top or over it, the ball clips the tape and plays on. */
  cord: { under: 0.06, over: 0.02, pace: 0.5, up: 1.6 },
} as const;

export const BALL = {
  gravity: 9.8,
  /** A dead ball hops once and stays: sand. */
  hop: 1.5,
  drag: 0.25,
} as const;

/** How somebody gets about. */
export const PACE = {
  hero: 4.3,
  /** Seconds to full speed or to a stop, more or less. */
  grip: 0.09,
  /** What is left of it while a racket is being swung. */
  swinging: 0.35,
  /** Between points. */
  walk: 3.4,
} as const;

/** Where feet may go: across, and from the net back to behind the baseline. */
export const ROOM = { side: 5.3, net: 0.8, back: -1.8 } as const;

export const REACH = {
  /** From the feet to a ball that can be hit standing, and with a dive. */
  stand: 1.35,
  dive: 2.45,
  /** A dive goes for a ball this much further away, and does not get it. */
  vain: 0.9,
  low: 0.14,
  high: 2.75,
  /** Nearer than this, no stretching. */
  easy: 0.95,
  /** From here up it is a smash or a short drop, and under `stoop` he has to bend for it. */
  over: 1.68,
  stoop: 0.68,
  /** How fast the last step slides him to the ball, and how fast he drifts to it while the stick is at rest. */
  glide: 6.5,
  drift: 2.2,
  /** A high ball this far behind the feet, or this far to the side away from the racket, asks for another stroke. */
  past: 0.4,
  across: 0.7,
  /** Going back faster than this he hooks it, in metres a second. */
  going: 1.1,
} as const;

/**
 * How well a press was timed, in seconds before the ball is met. Inside `best` it is as good as it
 * gets. Earlier than that it gets worse, down to `floor` at `early`.
 */
export const TIMING = { best: [0.07, 0.36], early: 1, floor: 0.5, late: 0.66, /** A release this soon after the press is a tap. */ hold: 0.16 } as const;

/** A smash at the body is blocked, and a block forgives a late hand: it is never worse than this. */
export const BLOCK = { good: 0.8 } as const;

/** What a shot is: the least seconds it is in the air, how deep it lands, and how far the stick moves that. */
export const SHOTS = {
  serve: { air: [1.3, 0.8], deep: 12.8, more: 1.6 },
  volley: { air: 0.98, deep: 12.6, more: 2.2 },
  drop: { air: 0.95, deep: 9.9, more: 0.9 },
  lob: { air: 1.75, deep: 14.2, more: 1.1 },
  smash: { air: 0.66, deep: 12.6, more: 2.2 },
  dive: { air: 1.45, deep: 12.2, more: 1.4 },
  /** A ball already past him, hooked from behind; a high one on the other side of the body; a smash sent back. */
  gancho: { air: 0.84, deep: 13.2, more: 1.8 },
  veronica: { air: 0.76, deep: 12.2, more: 2 },
  block: { air: 1.1, deep: 11, more: 1.6 },
} as const;

export const AIM = {
  /** Metres from the middle with the stick all the way over. */
  wide: 3.35,
  /** With the stick at rest it goes this much of the way he is standing. */
  own: 0.45,
  /** How far a good shot strays, and how much more a bad one. */
  stray: 0.18,
  wild: 2.6,
  /** Over the tape by this much when it is hit well, and what a bad one may lose. */
  clear: 0.3,
  dip: 1.5,
} as const;

export const SERVE = {
  /** Seconds to fill the bar, and how long it may stay full before the arm goes by itself. */
  charge: 0.95,
  full: 0.3,
  /** From here to here it is hard and safe. */
  best: [0.62, 0.9],
  /** Where the server stands, and the others. */
  from: -0.35,
  wide: 1.5,
  high: 2.45,
  wait: 1.1,
} as const;

export const MATCH = {
  games: 3,
  /** The point is over: how long it is looked at, and the longest anybody takes to walk back. */
  point: 1.5,
  game: 2.6,
  walk: 1.6,
  /** Where everybody waits for the ball: from the net, and from the middle. */
  home: 3.5,
  apart: 1.95,
  /** Where they wait for a smash. */
  back: 5.2,
  score: { point: 100, winner: 300, ace: 300, /** On top of a winner. */ hook: 200, hit: 10, deciding: 1000, game: 1000, match: 5000 },
  /** After a game the winners tap rackets: when they set off, and how far apart they stop. */
  tap: { after: 0.9, apart: 0.62 },
  /** A ball down the middle, within this of it, is called for. */
  middle: 1.3,
} as const;

/**
 * The others. `react` is how long they take to set off, `good` how well they hit it, from 0 to 1,
 * and `loose` how much that varies. The rest are chances.
 */
export interface Skill {
  pace: number;
  react: number;
  good: number;
  loose: number;
  /** Goes for the smash when the ball is high enough, plays it short, plays it over their heads. */
  smash: number;
  drop: number;
  lob: number;
  /** Aims where nobody is. */
  cunning: number;
  dive: number;
  /** Metres by which they misjudge whether a ball is going out. */
  judge: number;
  /** How hard it serves, from 0 to 1. */
  serve: number;
}
export const SKILL: Readonly<Record<'mate' | 'hero', Skill>> = {
  mate: { pace: 3.6, react: 0.21, good: 0.91, loose: 0.08, smash: 0.25, drop: 0.07, lob: 0.18, cunning: 0.2, dive: 0.65, judge: 0.2, serve: 0.5 },
  /** Adorninho when the game plays him, behind the title and in tests. */
  hero: { pace: 4, react: 0.24, good: 0.88, loose: 0.12, smash: 0.7, drop: 0.12, lob: 0.15, cunning: 0.6, dive: 0.6, judge: 0.25, serve: 0.6 },
};
/** What a point of somebody's stats is worth, over or under 3. */
export const STAT = { pace: 0.13, react: 0.014, good: 0.018, smash: 0.07, serve: 0.1, drop: 0.02, dive: 0.1 } as const;

interface Level {
  /** Every shot's time in the air is multiplied by this. */
  air: number;
  games: number;
  place: 'beach' | 'arena' | 'final';
  /** The time of day on the beach. */
  light?: 'sunset';
  rival: Skill;
}
/** The five classes: D, C, B, A and PRO. */
export const LEVELS: readonly Level[] = [
  { air: 1.16, games: 3, place: 'beach', rival: { pace: 2.2, react: 0.56, good: 0.57, loose: 0.2, smash: 0.12, drop: 0.04, lob: 0.12, cunning: 0.1, dive: 0.15, judge: 0.5, serve: 0.25 } },
  { air: 1.06, games: 3, place: 'beach', light: 'sunset', rival: { pace: 2.45, react: 0.49, good: 0.665, loose: 0.2, smash: 0.25, drop: 0.07, lob: 0.16, cunning: 0.22, dive: 0.3, judge: 0.42, serve: 0.35 } },
  { air: 0.99, games: 3, place: 'arena', rival: { pace: 2.65, react: 0.44, good: 0.72, loose: 0.18, smash: 0.36, drop: 0.09, lob: 0.28, cunning: 0.34, dive: 0.4, judge: 0.35, serve: 0.45 } },
  { air: 0.94, games: 3, place: 'arena', rival: { pace: 2.85, react: 0.39, good: 0.765, loose: 0.17, smash: 0.48, drop: 0.11, lob: 0.3, cunning: 0.45, dive: 0.5, judge: 0.28, serve: 0.55 } },
  { air: 0.89, games: 5, place: 'final', rival: { pace: 3.05, react: 0.34, good: 0.805, loose: 0.15, smash: 0.6, drop: 0.13, lob: 0.26, cunning: 0.56, dive: 0.6, judge: 0.2, serve: 0.68 } },
];

/** Rallies do not go on for ever: after this many hits the computer's players lose this much of `good` with each. */
export const TIRED = { after: 8, each: 0.016 } as const;

/** The blue joystick. `reach` is how far it goes, in design pixels of the frame; the rest are shares of that. */
export const STICK = { reach: 130, dead: 0.22 } as const;

/** How far past its edge a button still hears a finger, in design pixels of the frame. */
export const TOUCH = { reach: { up: 20, side: 60, down: 60 } } as const;

/** How late the sound of the very first press may play, and how long a start of the sound may take, in milliseconds. */
export const SOUND = { keep: 500, patience: 1500 } as const;

/** What the stickers ask for, and how long the notice of a new one stays. */
export const STICKER = { rally: 20, left: 3, perfect: 10, walls: 2, friends: 5, toast: 2.6 } as const;

/**
 * Our best points, seen again: how much of them is kept, when they start, and how fast they go, slow
 * around the last hit. The joystick winds them: `back` and `fast` are its ends.
 */
export const REPLAY = { keep: 7, wait: 1.1, before: 2.6, after: 0.9, pace: 0.8, slow: 0.35, around: 0.3, dead: 0.3, back: 2, fast: 3, /** A rally this long is worth it whatever ended it. */ rally: 14 } as const;
