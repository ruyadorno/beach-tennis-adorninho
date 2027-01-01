import { REPLAY } from '../tuning';
import type { Flight } from './ball';
import type { Match, MatchEvent, Ring } from './match';
import type { Move, Turn } from './moves';
import type { Player } from './player';
import { HARD } from './player';

/** Somebody as the picture needs them, at one instant. */
export interface Seen {
  x: number;
  d: number;
  z: number;
  move: Move;
  turn: Turn;
  clock: number;
}

/** One instant of a match: all there is to draw, and what was heard. */
export interface Instant {
  t: number;
  players: readonly Seen[];
  ball?: Readonly<Flight>;
  /** It was hit down at them, and drags fire behind it. */
  hot: boolean;
  ring?: Ring;
  events: readonly MatchEvent[];
}

const see = ({ x, d, z, move, turn, clock }: Player): Seen => ({ x, d, z, move, turn, clock });

export const snap = (m: Match, events: readonly MatchEvent[] = []): Instant => ({ t: m.t, players: m.players.map(see), ball: m.ball && { ...m.ball }, hot: m.last !== undefined && HARD.has(m.last.shot), ring: m.ring, events });

/** The last seconds of play, an instant for each step of the match. The picture is always drawn from here, live or not. */
export class Tape {
  instants: Instant[] = [];

  record(m: Match, events: readonly MatchEvent[] = []): Instant {
    const now = snap(m, events);
    this.instants.push(now);
    // Now and then, and not at every step, what is too old is dropped.
    if (now.t - this.instants[0]!.t > REPLAY.keep + 2) this.instants = this.since(now.t - REPLAY.keep);
    return now;
  }

  since(t: number): Instant[] {
    const from = this.instants.findIndex((i) => i.t >= t);
    return from < 0 ? [] : this.instants.slice(from);
  }

  clear(): void {
    this.instants = [];
  }
}

/** Whether the point that has just been won is worth seeing again: one of ours, and not any. */
export function worth(m: Match): boolean {
  const e = m.ended;
  if (!e || e.to !== 0 || !m.last) return false;
  const { by, shot } = m.last;
  return m.rally >= REPLAY.rally || (e.why === 'winner' && by.side === 0 && (HARD.has(shot) || shot === 'dive'));
}

/** A point seen again. It slows down around the last hit, stops when asked, and the joystick winds it either way. */
export class Replay {
  /** Seconds into it, and how fast it goes now: below nought is backwards. */
  at = 0;
  rate = 0;
  paused = false;
  /** Which instant is on the screen. */
  index = 0;
  private readonly start: number;
  readonly long: number;

  constructor(
    readonly instants: readonly Instant[],
    /** When the ball was last hit. */
    private readonly struck: number,
  ) {
    this.start = instants[0]!.t;
    this.long = instants.at(-1)!.t - this.start;
  }

  get now(): Instant {
    return this.instants[this.index]!;
  }

  get done(): boolean {
    return this.at >= this.long && !this.paused;
  }

  /** Moves on by `dt` seconds of the player's time. Gives back the instants gone through, going forward. */
  step(dt: number, stick: number): readonly Instant[] {
    const { dead, back, fast, slow, around, pace } = REPLAY;
    const near = this.now.t - this.struck;
    if (Math.abs(stick) > dead) this.rate = stick < 0 ? stick * back : 1 + stick * (fast - 1);
    else this.rate = this.paused ? 0 : near > -around && near < around ? slow : pace;
    this.at = Math.min(this.long, Math.max(0, this.at + this.rate * dt));
    const was = this.index;
    const t = this.start + this.at + 1e-6;
    while (this.index < this.instants.length - 1 && this.instants[this.index + 1]!.t <= t) this.index++;
    while (this.index > 0 && this.now.t > t) this.index--;
    return this.instants.slice(was + 1, this.index + 1);
  }
}
