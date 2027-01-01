import { COURT, PACE, REACH, ROOM, type Skill } from '../tuning';
import { type Flight, type Point3, type Spot, after, untilSand } from './ball';
import { type Move, RACKET, type Stroke, type Turn, lasts, windUp } from './moves';
import { clamp } from './rng';
import type { Side } from './score';

export type Key = 'touch' | 'power';
export type Shot = 'serve' | 'volley' | 'drop' | 'lob' | 'smash' | 'gancho' | 'veronica' | 'block' | 'dive';
/** Shots that come down on them. */
export const HARD: ReadonlySet<Shot> = new Set<Shot>(['smash', 'gancho', 'veronica']);
/** Strokes that go up for the ball. */
const UP: ReadonlySet<Stroke> = new Set<Stroke>(['serve', 'smash', 'gancho', 'veronica']);

/** A racket on its way to the ball. */
export interface Swing {
  stroke: Stroke;
  turn: Turn;
  key: Key;
  /** Seconds until they meet, and since the stroke began. */
  left: number;
  clock: number;
  ball: Point3;
  /** Where the feet have to be by then. */
  feet: Spot;
  /** How well it was timed and how easily it was reached, from 0 to 1. */
  good: number;
  struck: boolean;
  /** Dives for a ball nobody could get. */
  vain: boolean;
}

/** Where and when the ball can be met. */
export interface Meeting extends Point3 {
  t: number;
  /** Metres from the feet. */
  far: number;
}

export class Player {
  x = 0;
  d = 0;
  z = 0;
  vx = 0;
  vd = 0;
  move: Move = 'ready';
  turn: Turn = '';
  /** Seconds into the move. */
  clock = 0;
  swing?: Swing;
  /** The button that will meet the ball, and how good its timing is. */
  armed?: { key: Key; at: number; good?: number };

  constructor(
    readonly id: string,
    readonly code: string,
    readonly side: Side,
    readonly skill: Skill,
  ) {}

  /** Metres from the net, whichever side it is. */
  get fromNet(): number {
    return Math.abs(this.d - COURT.net);
  }

  /** Runs toward a speed, as sand lets you. */
  push(dt: number, vx: number, vd: number): void {
    const k = 1 - Math.exp(-dt / PACE.grip);
    this.vx += (vx - this.vx) * k;
    this.vd += (vd - this.vd) * k;
    this.x += this.vx * dt;
    this.d += this.vd * dt;
    this.stay();
  }

  /** Runs to a place and stops there. Says whether it is there. */
  go(dt: number, to: Spot, pace: number): boolean {
    const [dx, dd] = [to.x - this.x, to.d - this.d];
    const far = Math.hypot(dx, dd);
    const v = far < 0.06 ? 0 : Math.min(pace, far * 7);
    this.push(dt, far ? (dx / far) * v : 0, far ? (dd / far) * v : 0);
    return far < 0.25;
  }

  private stay(): void {
    this.x = clamp(this.x, -ROOM.side, ROOM.side);
    const [near, back] = [COURT.net - ROOM.net, ROOM.back];
    this.d = this.side === 0 ? clamp(this.d, back, near) : clamp(this.d, COURT.long - near, COURT.long - back);
  }

  /** The stroke for a ball at that height, on that side of the body, so far away. `hard` is one that was smashed at him. */
  strokeFor(ball: Point3, far: number, key: Key, hard = false): { stroke: Stroke; turn: Turn } {
    const dx = ball.x - this.x;
    // Their right hand is on our left. The racket is in the right hand, always.
    const other = this.side === 0 ? dx < -0.25 : dx < -0.35;
    const back = this.side === 0 ? other : dx > 0.05;
    if (far > REACH.stand) return { stroke: 'dive', turn: other ? '@l' : '' };
    if (ball.z >= REACH.over) {
      const behind = this.side === 0 ? this.d - ball.d : ball.d - this.d;
      // A ball that is past him, or that he is still running back for.
      const going = this.side === 0 ? -this.vd : this.vd;
      if (behind > REACH.past || (going > REACH.going && behind > -0.8)) return { stroke: 'gancho', turn: '' };
      return { stroke: (this.side === 0 ? -dx : dx) > REACH.across ? 'veronica' : 'smash', turn: '' };
    }
    if (hard) return { stroke: 'block', turn: '' };
    if (ball.z >= REACH.stoop) return { stroke: back ? 'backhand' : 'forehand', turn: '' };
    return { stroke: key === 'touch' ? 'lob' : 'drop', turn: other ? '@l' : '' };
  }

  /**
   * The best moment to meet this ball from where the feet are now. Power would rather have it
   * high, touch at the waist, and nobody dives for a ball that can be hit standing.
   */
  meet(b: Flight, key: Key, reach: number = REACH.dive): Meeting | undefined {
    const wish = key === 'power' ? 2.2 : 1.2;
    let best: Meeting | undefined;
    let least = Infinity;
    const end = untilSand(b);
    for (let t = 0; t < end; t += 1 / 60) {
      const p = after(b, t);
      if (p.z < REACH.low || p.z > REACH.high) continue;
      if (this.side === 0 ? p.d > COURT.net - 0.12 : p.d < COURT.net + 0.12) continue;
      const far = Math.hypot(p.x - this.x, p.d - this.d);
      if (far > reach) continue;
      const cost = Math.max(0, far - 0.8) * 1.2 + 0.3 * Math.abs(p.z - wish) + (far > REACH.stand ? 2 : 0);
      if (cost < least) {
        least = cost;
        best = { ...p, t, far };
      }
    }
    return best;
  }

  /** The arm goes. Late, it starts part of the way through. */
  begin(m: Meeting, key: Key, good: number, hard = false): void {
    const { stroke, turn } = this.strokeFor(m, m.far, key, hard);
    // A hook takes the ball from behind him.
    const back = stroke === 'gancho' ? (this.side === 0 ? 0.35 : -0.35) : 0;
    const [hand] = RACKET[this.side][stroke + turn] ?? [0, 0];
    const vain = m.far > REACH.dive;
    this.swing = { stroke, turn, key, left: m.t, clock: Math.max(0, windUp(stroke) - m.t), ball: { x: m.x, d: m.d, z: m.z }, feet: { x: m.x - hand, d: m.d + back }, good, struck: false, vain };
    this.armed = undefined;
  }

  /** The stroke goes on: the last step to the ball, and the jump if it is high. */
  follow(dt: number): 'meets' | 'over' | undefined {
    const s = this.swing!;
    const was = s.left;
    s.left -= dt;
    s.clock += dt;
    this.move = s.stroke;
    this.turn = s.turn;
    this.clock = s.clock;
    const high = s.ball.z - (RACKET[this.side][s.stroke + s.turn]?.[1] ?? 0);
    const jump = UP.has(s.stroke) ? Math.max(0, high) : 0;
    this.z = jump * Math.max(0, 1 - (s.left / 0.28) ** 2);
    if (!s.struck && !s.vain && s.left > 0) {
      const [dx, dd] = [s.feet.x - this.x, s.feet.d - this.d];
      const far = Math.hypot(dx, dd);
      const step = Math.min(far, Math.min(REACH.glide, far / Math.max(dt, s.left)) * dt);
      if (far > 0.001) {
        this.x += (dx / far) * step;
        this.d += (dd / far) * step;
      }
      this.vx = this.vd = 0;
      this.stay();
    }
    if (was > 0 && s.left <= 0 && !s.struck) return 'meets';
    if (s.clock >= lasts(s.stroke)) {
      this.swing = undefined;
      this.z = 0;
      return 'over';
    }
    return undefined;
  }

  /** The legs, when the arm has nothing to do. */
  legs(dt: number): void {
    const v = Math.hypot(this.vx, this.vd);
    let move: Move = 'ready';
    let turn: Turn = '';
    if (v > 0.45) {
      const ahead = this.side === 0 ? this.vd : -this.vd;
      if (Math.abs(this.vx) > Math.abs(this.vd) * 1.1) {
        if (v < 2) move = 'side';
        else [move, turn] = ['run', this.vx > 0 ? '@e' : '@w'];
      } else move = ahead > 0 ? 'run' : 'back';
    }
    if (move !== this.move || turn !== this.turn) this.pose(move, turn);
    else this.clock += dt * (move === 'run' ? clamp(v / 3.4, 0.6, 1.3) : 1);
  }

  pose(move: Move, turn: Turn = ''): void {
    if (this.move === move && this.turn === turn) return;
    this.move = move;
    this.turn = turn;
    this.clock = 0;
  }
}
