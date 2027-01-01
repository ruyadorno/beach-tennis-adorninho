import type { Match, Reason } from './match';
import type { Shot } from './player';
import type { Side } from './score';

/** What Adorninho did in one match, as the album and the count at the end want to know it. */
export class Tally {
  aces = 0;
  winners = 0;
  hits = 0;
  /** Winners of his by how he hit them. */
  by: Partial<Record<Shot, number>> = {};
  /** Points won after a dive of his, off the tape, at 40-40, and because they hit it out and nobody of ours touched it. */
  dived = 0;
  taped = 0;
  deciding = 0;
  left = 0;
  /** Games in which they had nothing. */
  love = 0;
  longest = 0;
  /** The most perfect timings in a row, and smashes sent back in one rally. */
  perfect = 0;
  walls = 0;
  /** The streak going on, which goes on from one point to the next. */
  streak = 0;
  // This rally.
  private dive = false;
  private tape = false;
  private wall = 0;

  saved() {
    const { aces, winners, hits, by, dived, taped, deciding, left, love, longest, perfect, walls, streak } = this;
    return { aces, winners, hits, by: { ...by }, dived, taped, deciding, left, love, longest, perfect, walls, streak };
  }

  restore(s: ReturnType<Tally['saved']>): void {
    Object.assign(this, s, { by: { ...s.by } });
  }

  timed(how: 'best' | 'early' | 'late'): void {
    this.streak = how === 'best' ? this.streak + 1 : 0;
    this.perfect = Math.max(this.perfect, this.streak);
  }

  hit(shot: Shot): void {
    this.hits++;
    this.tape = false;
    if (shot === 'dive') this.dive = true;
    if (shot === 'block') this.walls = Math.max(this.walls, ++this.wall);
  }

  /** The ball clipped the tape on its way over, and `mine` says whether he had hit it. */
  clip(mine: boolean): void {
    this.tape = mine;
  }

  /** Before the score moves on. */
  point(m: Match, to: Side, why: Reason): void {
    const mine = m.last?.by === m.hero;
    this.longest = Math.max(this.longest, m.rally);
    if (to === 0) {
      if (mine && why === 'ace') this.aces++;
      if (mine && why === 'winner') {
        this.winners++;
        const { shot } = m.last!;
        this.by[shot] = (this.by[shot] ?? 0) + 1;
      }
      if (this.dive) this.dived++;
      if (mine && this.tape) this.taped++;
      if (m.score.deciding) this.deciding++;
      if (why === 'out') this.left++;
      if (m.score.points[0] === 3 && m.score.points[1] === 0) this.love++;
    }
    this.fresh();
  }

  /** Another rally. */
  fresh(): void {
    this.dive = this.tape = false;
    this.wall = 0;
  }
}

