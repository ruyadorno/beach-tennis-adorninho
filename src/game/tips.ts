import { SERVE, TIMING } from '../tuning';
import { Match, type Order, REST } from './match';
import type { Shot } from './player';

/** The tips: what the pages are called in the strings, in their order. */
export const TIPS = ['run', 'time', 'power', 'touch', 'lob', 'smash', 'dive', 'gancho', 'veronica', 'block', 'serve', 'leave'] as const;
export type Tip = (typeof TIPS)[number];

interface Lesson {
  /** Where Adorninho stands, and where the ball comes down. */
  at: readonly [x: number, d: number];
  to: readonly [x: number, d: number];
  how?: Shot;
  air: number;
  key?: 'touch' | 'power';
  /** Keeps it pressed until the ball is hit. */
  hold?: boolean;
  /** Where the stick points as he hits it. */
  aim?: readonly [x: number, y: number];
  /** Seconds before the ball that he presses, one after the other each time round. */
  early?: readonly number[];
  /** He does not run to it, or not that near. */
  stays?: boolean;
  /** Runs this way until he presses. */
  runs?: readonly [x: number, y: number];
  seed?: number;
}

/** What each tip shows, as the ball that comes and what he does about it. */
const LESSONS: Readonly<Record<Exclude<Tip, 'serve'>, Lesson>> = {
  run: { at: [-1.9, 1.2], to: [2, 0.4], air: 1.35, key: 'power', aim: [-0.4, 0] },
  time: { at: [1.2, 2.4], to: [1.8, 0.4], air: 1.15, key: 'power', early: [0.22, 0.85] },
  power: { at: [0.6, 2.4], to: [1.3, 0.4], air: 1.1, key: 'power', hold: true, aim: [-0.9, 0], early: [0.3] },
  touch: { at: [0.6, 4.2], to: [1.2, 2.4], air: 1.4, key: 'touch', aim: [0.5, 0], early: [0.25] },
  lob: { at: [0.6, 2], to: [1.3, 0.8], air: 1.15, key: 'touch', hold: true, aim: [0.3, 0], early: [0.3] },
  smash: { at: [0.4, 4.4], to: [1.2, 2.6], how: 'lob', air: 2.1, key: 'power', aim: [0.9, 0], early: [0.3] },
  dive: { at: [0.6, 2.6], to: [3.2, 1.4], air: 1.15, key: 'power', early: [0.35], stays: true },
  gancho: { at: [0.5, 6.6], to: [1, 1.4], how: 'lob', air: 2, key: 'power', early: [0.3], runs: [0.04, 0.55] },
  veronica: { at: [1.6, 3.6], to: [0.5, 2.2], how: 'lob', air: 2, key: 'power', hold: true, early: [0.3], stays: true, aim: [-0.6, 0] },
  block: { at: [0.9, 3.6], to: [1.3, 1.8], how: 'smash', air: 0.95, key: 'power', early: [0.3], stays: true },
  leave: { at: [1.8, 3], to: [2.2, -1.6], how: 'lob', air: 1.9, stays: true },
};

/** One tip being shown, by the rules of a real match and with the presses a player would make. */
export class Demo {
  match!: Match;
  /** The stick and the buttons as they are now, to light the console with. */
  order: Order = REST;
  private round = -1;
  /** When he pressed, on the match's clock. */
  private pressed?: number;
  private rest = 0;

  constructor(readonly tip: Tip) {
    this.begin();
  }

  private begin(): void {
    this.round++;
    this.pressed = undefined;
    this.rest = 0;
    this.order = REST;
    const m = (this.match = new Match({ seed: 1, games: 99 }));
    if (this.tip === 'serve') return;
    const l = LESSONS[this.tip];
    Object.assign(m.hero, { x: l.at[0], d: l.at[1] });
    Object.assign(m.mate, { x: -3.2, d: this.tip === 'gancho' ? 7 : 4.5 });
    const [by] = m.pair(1);
    Object.assign(by, { x: 0.4, d: 12 });
    Object.assign(m.pair(1)[1], { x: -2.4, d: 11.6 });
    m.feed(by, l.how ?? 'volley', { x: l.to[0], d: l.to[1] }, l.air);
  }

  /** One step. True when it has just begun again. */
  step(dt: number): boolean {
    const { match: m } = this;
    // A while after he has hit it, or after the point, it begins again.
    if (m.last?.by === m.hero || m.phase === 'point') this.rest += dt;
    if (this.rest > 1.9) {
      this.begin();
      return true;
    }
    this.order = this.tip === 'serve' ? this.serve() : this.hands(LESSONS[this.tip]);
    m.step(dt, this.order);
    return false;
  }

  private serve(): Order {
    const { since, phase } = this.match;
    if (phase !== 'serve') return { ...REST, x: phase === 'toss' ? -0.7 : 0 };
    return { ...REST, x: since > 1.1 ? -0.7 : 0, power: since > 0.9 && since < 0.9 + SERVE.charge * 0.8 };
  }

  private hands(l: Lesson): Order {
    const { match: m } = this;
    const { hero, ring } = m;
    const hit = m.last?.by === hero;
    if (hit || m.phase !== 'rally' || !l.key) return REST;
    const [x, y] = l.aim ?? [0, 0];
    const press: Order = { ...REST, touch: l.key === 'touch', power: l.key === 'power' };
    // The stick is his legs until the button has been down for a moment.
    if (this.pressed !== undefined) return m.t - this.pressed < TIMING.hold + 0.02 ? (l.hold ? press : REST) : l.hold ? { ...press, x, y } : { ...REST, x, y };
    const early = l.early?.[this.round % l.early.length] ?? 0.25;
    const at = hero.meet(m.ball!, l.key);
    if (at && at.t < early) {
      this.pressed = m.t;
      return press;
    }
    if (l.runs) return { ...REST, x: l.runs[0], y: l.runs[1] };
    if (l.stays || !ring) return REST;
    const [dx, dd] = [ring.x - hero.x, ring.d - hero.d];
    const far = Math.hypot(dx, dd);
    return far < 0.25 ? REST : { ...REST, x: dx / far, y: -dd / far };
  }
}
