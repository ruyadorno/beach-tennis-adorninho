import { AIM, BALL, BLOCK, COURT, LEVELS, MATCH, NET, PACE, REACH, SERVE, SHOTS, SKILL, TIMING, TIRED } from '../tuning';
import { type Flight, type Spot, advance, after, flight, outBy, shot, untilSand } from './ball';
import { type Plan, choose, leaves, planFor, post } from './brain';
import { skillOf } from './levels';
import { RACKET, windUp } from './moves';
import { type Id, personOf } from './people';
import { HARD, type Key, Player, type Shot } from './player';
import { type Rng, clamp, either, lerp, seeded } from './rng';
import { Score, type Side, other } from './score';
import { Tally } from './tally';

/** What the player's hands say: the stick (down is positive), and whether each button is held. */
export interface Order {
  x: number;
  y: number;
  touch: boolean;
  power: boolean;
}
export const REST: Order = { x: 0, y: 0, touch: false, power: false };

export type Reason = 'winner' | 'ace' | 'out' | 'net' | 'fault';

export type MatchEvent =
  | { what: 'hit'; by: Player; shot: Shot; good: number; x: number; d: number; z: number }
  | { what: 'timing'; by: Player; how: 'best' | 'early' | 'late' }
  | { what: 'dive' | 'jump' | 'toss'; by: Player }
  | { what: 'land'; x: number; d: number; hard: number }
  | { what: 'net' | 'cord'; x: number }
  | { what: 'call'; by: Player; say: 'mine' | 'yours' | 'leave' }
  | { what: 'point'; to: Side; why: Reason; won: 'point' | 'game' | 'match'; by: Player }
  | { what: 'ready' };

export type Phase = 'serve' | 'toss' | 'rally' | 'point' | 'over';

/** Where the ball comes down for our side, for the ring on the sand. */
export interface Ring extends Spot {
  /** From 0 when the ball is hit to 1 when it gets there. */
  k: number;
  kind: 'mine' | 'smash' | 'mate' | 'out';
}

interface Options {
  seed: number;
  /** The game plays Adorninho too. */
  auto?: boolean;
  games?: number;
  /** Adorninho, his partner and the two across the net. */
  people?: readonly [Id, Id, Id, Id];
  /** Which of the five classes it is: how fast the ball is and how good they are. */
  level?: number;
}

/** What a match has to remember to go on after the page was closed: everything but the rally itself. */
export interface Saved {
  games: [number, number];
  points: [number, number];
  score: number;
  /** A ball was in the air, and how often one was left like that before. */
  live: boolean;
  quits: number;
  tally: ReturnType<Tally['saved']>;
}
export const PAIRS = ['adorninho', 'menina', 'tranca', 'nina'] as const satisfies readonly Id[];

/**
 * One match, in fixed steps, with no picture and no sound. The same seed and the same orders
 * always play the same match.
 */
export class Match {
  readonly players: readonly [Player, Player, Player, Player];
  readonly score: Score;
  readonly rng: Rng;
  readonly auto: boolean;
  phase: Phase = 'serve';
  /** Seconds played, and seconds in this phase. */
  t = 0;
  since = 0;
  ball?: Flight;
  /** Whoever hit it last, and how. */
  last?: { by: Player; shot: Shot };
  /** The side that has to hit it next. */
  turn: Side = 0;
  /** Hits since the serve, with it. */
  rally = 0;
  points = 0;
  readonly tally = new Tally();
  readonly level: number;
  /** Rallies walked out of. The first is played again, and after that they are lost. */
  quits = 0;
  /** When the ball was last hit, on the match's clock. */
  hitAt = 0;
  /** The bar of a serve being held, from 0 to 1. */
  charge?: number;
  ended?: { to: Side; why: Reason; won: 'point' | 'game' | 'match' };
  private full = 0;
  private serving = { power: 0, x: 0 };
  private held: Record<Key, number> = { touch: -1, power: -1 };
  private order: Order = REST;
  private events: MatchEvent[] = [];
  /** What each of them is going to do about this ball, and when they set off. */
  private plans = new Map<Player, Plan & { from: number; good: number }>();
  private taker?: Player;

  /** The half Adorninho's partner looks after. */
  private half: 1 | -1 = -1;
  private dead = false;
  private spots: Spot[] = [];

  constructor({ seed, auto = false, games, people = PAIRS, level = 0 }: Options) {
    this.level = level;
    this.rng = seeded(seed);
    this.auto = auto;
    this.score = new Score(games);
    const [a, b, c, d] = people.map(personOf) as [ReturnType<typeof personOf>, ReturnType<typeof personOf>, ReturnType<typeof personOf>, ReturnType<typeof personOf>];
    this.players = [new Player(a.id, a.code, 0, SKILL.hero), new Player(b.id, b.code, 0, skillOf(b, 'mate', level)), new Player(c.id, c.code, 1, skillOf(c, 'rival', level)), new Player(d.id, d.code, 1, skillOf(d, 'rival', level))];
    this.line();
    this.players.forEach((p, i) => Object.assign(p, this.spots[i]));
  }

  get hero(): Player {
    return this.players[0];
  }
  get mate(): Player {
    return this.players[1];
  }
  /** Who serves this game: us, them, and then the other two. */
  get server(): Player {
    return this.players[([0, 2, 1, 3] as const)[this.score.turn as 0 | 1 | 2 | 3]];
  }
  /** It is Adorninho's serve, and the player's to hit. */
  get mine(): boolean {
    return this.phase === 'serve' && this.server === this.hero && !this.auto;
  }

  saved(): Saved {
    const live = (this.phase === 'toss' || this.phase === 'rally') && !this.dead;
    return { games: [...this.score.games], points: [...this.score.points], score: this.points, live, quits: this.quits, tally: this.tally.saved() };
  }

  /** Goes on from there, before anything has been played. Closing the page must never be better than playing on. */
  restore(s: Saved): void {
    this.score.restore(s.games, s.points);
    this.points = s.score;
    this.tally.restore(s.tally);
    this.quits = s.quits + (s.live ? 1 : 0);
    if (s.live && this.quits > 1 && this.score.award(1) === 'match') this.phase = 'over';
    this.line();
    this.players.forEach((p, i) => Object.assign(p, this.spots[i]));
  }

  take(): MatchEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  pair(side: Side): readonly [Player, Player] {
    const [a, b, c, d] = this.players;
    return side === 0 ? [a, b] : [c, d];
  }

  step(dt: number, order: Order = REST): void {
    this.t += dt;
    this.since += dt;
    this.order = order;
    for (const k of ['touch', 'power'] as const) {
      if (!order[k]) this.held[k] = -1;
      else if (this.held[k] < 0) {
        this.held[k] = this.t;
        this.press(k);
      }
    }
    if (this.phase === 'serve') this.serve(dt);
    if (this.phase === 'point') this.between();
    this.fly(dt);
    this.players.forEach((p) => this.move(p, dt));
  }

  /** Puts a ball in play as if somebody had just hit it there. The tips begin so. */
  feed(by: Player, how: Shot, to: Spot, air: number): void {
    const from = { x: by.x - 0.4, d: by.d + (by.side === 0 ? 0.2 : -0.2), z: how === 'smash' ? 2.3 : 1.2 };
    Object.assign(this, { phase: 'rally', since: 0, rally: 2, dead: false, last: { by, shot: how }, turn: other(by.side), hitAt: this.t });
    this.ball = shot(from, to, air, AIM.clear);
    this.events.push({ what: 'hit', by, shot: how, good: 1, ...from });
    this.incoming();
  }

  // ------------------------------------------------------------------ the serve

  /** Where everybody stands for a serve. */
  private line(): void {
    const s = this.server;
    // From the right for an even point, from the left for an odd one, each side by its own right hand.
    const even = (this.score.points[0] + this.score.points[1]) % 2 === 0;
    const at = (side: Side, x: number, fromNet: number): Spot => (side === 0 ? { x, d: COURT.net - fromNet } : { x: -x, d: COURT.net + fromNet });
    const h = even ? 1 : -1;
    this.spots = this.players.map((p) => {
      if (p === s) return at(p.side, h * SERVE.wide, COURT.net - SERVE.from);
      if (p.side === s.side) return at(p.side, -h * MATCH.apart, MATCH.home);
      const first = p === this.pair(p.side)[0];
      return at(p.side, first ? MATCH.apart : -MATCH.apart, MATCH.home + 0.6);
    });
    if (this.server.side === 0) this.half = this.server === this.hero ? (-h as 1 | -1) : (h as 1 | -1);
    else this.half = -1;
  }

  private serve(dt: number): void {
    const s = this.server;
    if (!this.mine) {
      if (this.since > SERVE.wait) this.toss(clamp(s.skill.serve + 0.3 * either(this.rng), 0.1, 0.9), either(this.rng) * 0.9);
      return;
    }
    if (this.charge === undefined) return;
    const holding = this.order.touch || this.order.power;
    if (this.charge >= 1) this.full += dt;
    this.charge = Math.min(1, this.charge + dt / SERVE.charge);
    if (!holding || this.full > SERVE.full) this.toss(this.charge, this.order.x);
    s.vx = s.vd = 0;
  }

  private toss(power: number, x: number): void {
    const s = this.server;
    this.serving = { power, x };
    this.charge = undefined;
    this.full = 0;
    this.phase = 'toss';
    this.since = 0;
    this.tally.fresh();
    const [hand] = RACKET[s.side].serve!;
    const left = windUp('serve');
    const to = { x: s.x + hand, d: s.d + (s.side === 0 ? 0.15 : -0.15), z: SERVE.high };
    s.swing = { stroke: 'serve', turn: '', key: 'power', left, clock: 0, ball: to, feet: { x: s.x, d: s.d }, good: 1, struck: false, vain: false };
    this.ball = flight({ x: s.x + hand * 0.3, d: to.d, z: 1.05 }, to, left);
    this.dead = false;
    this.last = undefined;
    this.events.push({ what: 'toss', by: s });
  }

  // ------------------------------------------------------------------ the buttons

  private press(key: Key): void {
    if (this.mine) {
      if (this.since > 0.25) this.charge ??= 0;
      return;
    }
    const h = this.hero;
    if (this.auto || this.phase !== 'rally' || this.dead || this.turn !== 0 || h.swing) return;
    h.armed = { key, at: this.t };
  }

  private timing(before: number): { good: number; how: 'best' | 'early' | 'late' } {
    const [late, early] = TIMING.best;
    if (before < late) return { good: TIMING.late, how: 'late' };
    if (before <= early) return { good: 1, how: 'best' };
    const k = clamp((before - early) / (TIMING.early - early), 0, 1);
    return { good: lerp(1, TIMING.floor, k), how: k > 0.3 ? 'early' : 'best' };
  }

  // ------------------------------------------------------------------ the ball

  private fly(dt: number): void {
    const b = this.ball;
    if (!b) return;
    const was = b.d;
    if (this.dead && b.z <= 0 && Math.abs(b.vz) < 0.01) return;
    advance(b, dt);
    if (this.phase !== 'toss' && was < COURT.net !== b.d < COURT.net && Math.abs(b.x) < NET.posts) this.cross(b, was);
    if (b.z > 0 || b.vz > 0) return;
    b.z = 0;
    if (!this.dead && this.phase === 'rally') this.land(b);
    else if (Math.abs(b.vz) < 2) return void Object.assign(b, { vx: 0, vd: 0, vz: 0 });
    b.vz = Math.min(BALL.hop, -b.vz * 0.25);
    b.vx *= BALL.drag;
    b.vd *= BALL.drag;
  }

  private cross(b: Flight, was: number): void {
    if (this.dead && b.z < NET.gap) return;
    if (b.z >= NET.high + NET.cord.over) return;
    if (b.z >= NET.high - NET.cord.under) {
      if (this.dead) return;
      Object.assign(b, { z: NET.high + 0.05, vx: b.vx * 0.7, vd: b.vd * NET.cord.pace, vz: NET.cord.up });
      this.events.push({ what: 'cord', x: b.x });
      this.tally.clip(this.last?.by === this.hero);
      // It is not where anybody was going to hit it any more.
      for (const p of this.pair(this.turn)) if (p.swing && !p.swing.struck) this.free(p);
      this.incoming();
      return;
    }
    if (b.z >= NET.gap) {
      // The mesh gives, and drops it.
      b.d = was;
      b.vd *= -0.08;
      b.vx *= 0.15;
      b.vz = Math.min(0, b.vz * 0.2);
      this.events.push({ what: 'net', x: b.x });
    }
    if (!this.dead && this.last) this.finish(other(this.last.by.side), this.last.shot === 'serve' ? 'fault' : 'net');
  }

  private land(b: Flight): void {
    this.events.push({ what: 'land', x: b.x, d: b.d, hard: -b.vz });
    const { by, shot: how } = this.last!;
    const theirs = by.side === 0 ? b.d > COURT.net : b.d < COURT.net;
    if (!theirs || outBy(b) > 0) this.finish(other(by.side), how === 'serve' ? 'fault' : 'out');
    else this.finish(by.side, how === 'serve' ? 'ace' : 'winner');
  }

  private hit(p: Player): void {
    const s = p.swing!;
    s.struck = true;
    const human = p === this.hero && !this.auto;
    let how: Shot;
    let aim = { x: 0, y: 0 };
    let good = s.good;
    let air: number;
    if (s.stroke === 'serve') {
      how = 'serve';
      const { power, x } = this.serving;
      const [lo, hi] = SERVE.best;
      good = power > hi ? lerp(0.8, 0.35, (power - hi) / (1 - hi)) : power >= lo ? 1 : 0.92;
      if (!human) good = clamp(p.skill.good + 0.1 + either(this.rng) * p.skill.loose, 0, 1);
      aim = { x: human ? this.order.x : x, y: 0 };
      air = lerp(SHOTS.serve.air[0], SHOTS.serve.air[1], power);
      this.phase = 'rally';
      this.since = 0;
      this.rally = 0;
    } else {
      let hold: boolean;
      if (human) {
        aim = { x: this.order.x, y: this.order.y };
        hold = this.order[s.key];
      } else {
        const c = choose(p, s.ball.z, this.pair(other(p.side)), this.rng);
        // Where they look is up the court for us and down it for them.
        aim = { x: c.x, y: c.y };
        s.key = c.key;
        hold = c.hold;
      }
      const high = s.ball.z >= REACH.over;
      const up = s.stroke === 'gancho' || s.stroke === 'veronica' ? s.stroke : 'smash';
      how = s.stroke === 'dive' ? 'dive' : high ? (s.key === 'power' ? up : 'drop') : s.key === 'power' ? (s.stroke === 'block' ? 'block' : 'volley') : hold ? 'lob' : 'drop';
      air = SHOTS[how as Exclude<Shot, 'serve'>].air;
    }
    air *= LEVELS[this.level]!.air;
    const kind = SHOTS[how];
    const steer = Math.hypot(aim.x, aim.y) > 0.2;
    const bad = 1 - good;
    const stray = AIM.stray + AIM.wild * bad;
    const deep = kind.deep - aim.y * kind.more + either(this.rng) * stray;
    const to = {
      x: (steer ? aim.x * AIM.wide : clamp(p.x * AIM.own, -2.5, 2.5)) + either(this.rng) * stray,
      d: p.side === 0 ? deep : COURT.long - deep,
    };
    const clear = AIM.clear - this.rng() * AIM.dip * bad;
    this.ball = shot(s.ball, to, air, clear);
    this.last = { by: p, shot: how };
    this.rally++;
    if (p === this.hero) {
      this.points += MATCH.score.hit;
      this.tally.hit(how);
    }
    this.turn = other(p.side);
    this.hitAt = this.t;
    this.players.forEach((q) => (q.armed = undefined));
    this.events.push({ what: 'hit', by: p, shot: how, good, ...s.ball });
    this.incoming();
  }

  /** The ball is on its way to the other side: who takes it there, and how. */
  private incoming(): void {
    const b = this.ball!;
    this.plans.clear();
    this.taker = undefined;
    const pair = this.pair(this.turn);
    const human = this.turn === 0 && !this.auto;
    const plans = pair.map((p) => planFor(p, b, this.rng() < p.skill.smash ? 'power' : 'touch', human && p === this.hero ? 0.15 : undefined));
    const [a, c] = plans as [Plan, Plan];
    const far = pair.map((p, i) => Math.hypot(p.x - plans[i]!.spot.x, p.d - plans[i]!.spot.d));
    // Whoever can get there takes it. If both can, the nearer, and Adorninho before his partner.
    const first = Math.abs(a.late - c.late) > 0.12 ? a.late < c.late : far[0]! <= far[1]! + (human ? 0.4 : 0);
    const who = pair[first ? 0 : 1];
    this.taker = who;
    if (human && this.rally > 1 && Math.abs(plans[first ? 0 : 1]!.spot.x) < MATCH.middle && outBy(after(b, untilSand(b))) <= 0) this.events.push({ what: 'call', by: this.mate, say: who === this.hero ? 'yours' : 'mine' });
    if (human && who === this.hero) return;
    if (leaves(b, who.skill, this.rng)) {
      this.events.push({ what: 'call', by: who, say: 'leave' });
      return;
    }
    const tired = TIRED.each * Math.max(0, this.rally - TIRED.after);
    const good = clamp(who.skill.good + either(this.rng) * who.skill.loose - tired, 0.2, 1);
    this.plans.set(who, { ...plans[first ? 0 : 1]!, from: this.t + who.skill.react, good });
  }

  /** The ring on our side, while a ball is coming. */
  get ring(): Ring | undefined {
    const b = this.ball;
    if (!b || this.dead || this.phase !== 'rally' || this.turn !== 0) return undefined;
    const end = untilSand(b);
    const down = after(b, end);
    const gone = this.t - this.hitAt;
    if (outBy(down) > 0) return { x: down.x, d: down.d, k: gone / (gone + end), kind: 'out' };
    // Where it comes down through the height it is best met at.
    const at = (z: number): number => (b.vz + Math.sqrt(Math.max(0, b.vz * b.vz + 2 * BALL.gravity * (b.z - z)))) / BALL.gravity;
    const top = b.z + (Math.max(0, b.vz) ** 2) / (2 * BALL.gravity);
    const high = top > 2.45 && after(b, at(2.1)).d < COURT.net - 0.3 && Math.abs(b.vd) < 9;
    const t = clamp(top > 1.2 ? at(high ? 2.1 : 1.2) : end * 0.6, 0, end);
    const p = after(b, t);
    const mate = this.taker === this.mate;
    return { x: p.x - 0.4, d: Math.min(p.d, COURT.net - 0.9), k: clamp(gone / (gone + t), 0, 1), kind: mate ? 'mate' : high ? 'smash' : 'mine' };
  }

  // ------------------------------------------------------------------ the point is over

  private finish(to: Side, why: Reason): void {
    if (this.dead) return;
    this.dead = true;
    const deciding = this.score.deciding;
    this.tally.point(this, to, why);
    const won = this.score.award(to);
    const { by, shot: how } = this.last!;
    if (to === 0) {
      const S = MATCH.score;
      this.points += S.point + (deciding ? S.deciding : 0) + (won !== 'point' ? S.game : 0) + (won === 'match' ? S.match : 0);
      if (by === this.hero && why === 'winner') this.points += S.winner + (how === 'gancho' || how === 'veronica' ? S.hook : 0);
      if (by === this.hero && why === 'ace') this.points += S.ace;
    }
    this.ended = { to, why, won };
    this.phase = won === 'match' ? 'over' : 'point';
    this.since = 0;
    this.plans.clear();
    this.events.push({ what: 'point', to, why, won, by });
  }

  private between(): void {
    const look = this.ended?.won === 'game' ? MATCH.game : MATCH.point;
    if (this.since < look) return;
    if (this.spots.length && this.ended) {
      this.ended = undefined;
      this.line();
    }
    const there = this.players.every((p, i) => !p.swing && Math.hypot(p.x - this.spots[i]!.x, p.d - this.spots[i]!.d) < 0.3);
    if (!there && this.since < look + MATCH.walk) return;
    this.players.forEach((p, i) => {
      if (!there) Object.assign(p, this.spots[i]);
      p.vx = p.vd = p.z = 0;
      p.swing = undefined;
    });
    this.phase = 'serve';
    this.since = 0;
    this.ball = undefined;
    this.events.push({ what: 'ready' });
  }

  // ------------------------------------------------------------------ everybody's legs

  private move(p: Player, dt: number): void {
    if (p.swing) {
      const s = p.swing;
      if (p.follow(dt) === 'meets' && !this.dead) {
        // Two of a pair may go for it. The second swings at the air.
        if (!s.vain && (this.phase === 'toss' || this.turn === p.side)) this.hit(p);
      }
      // The feet are free again a moment after the ball has gone, but not off the ground of a dive.
      if (p.swing?.struck && s.stroke !== 'dive' && s.left < -0.12) {
        if (p === this.hero && !this.auto) {
          const { x, y } = this.order;
          p.push(dt, x * PACE.hero * PACE.swinging, -y * PACE.hero * PACE.swinging);
          if (Math.hypot(x, y) > 0.3 && s.left < -0.2) this.free(p);
        } else if (s.left < -0.25) this.free(p);
      }
      return;
    }
    if (this.phase === 'point' || this.phase === 'over') return this.rest(p, dt);
    if (this.phase === 'serve' || (this.phase === 'toss' && !(p === this.hero && !this.auto))) {
      if (p === this.server) {
        p.pose('stand');
        p.clock += dt;
      } else p.legs(dt);
      return;
    }
    if (p === this.hero && !this.auto) this.steer(p, dt);
    else this.think(p, dt);
    p.legs(dt);
    this.arm(p);
  }

  private free(p: Player): void {
    p.swing = undefined;
    p.z = 0;
  }

  /** After the point: the winners jump, the others look at their feet, and then all walk back. */
  private rest(p: Player, dt: number): void {
    const e = this.ended;
    if (e?.won === 'game' && e.to === p.side && this.since > MATCH.tap.after) return this.tap(p, dt);
    if (e) {
      p.vx = p.vd = 0;
      p.pose(e.to === p.side ? 'celebrate' : 'sad');
      p.clock += dt;
      p.z = e.to === p.side ? 0.22 * [0, 0.6, 1, 1, 0.6, 0][Math.floor((p.clock * 1000) / 95) % 6]! : 0;
      return;
    }
    p.z = 0;
    p.go(dt, this.spots[this.players.indexOf(p)]!, PACE.walk);
    p.legs(dt);
  }

  /** A game won: the pair come together and tap rackets, one with his back to us. */
  private tap(p: Player, dt: number): void {
    const [a, b] = this.pair(p.side);
    const left = a.x < b.x ? a : b;
    const mid = { x: (a.x + b.x) / 2, d: (a.d + b.d) / 2 };
    p.z = 0;
    const far = Math.abs(a.x - b.x) > MATCH.tap.apart * 2 + 0.3 || Math.abs(a.d - b.d) > 0.3;
    if (far) {
      p.go(dt, { x: mid.x + (p === left ? -1 : 1) * MATCH.tap.apart, d: mid.d }, PACE.walk);
      return p.legs(dt);
    }
    p.vx = p.vd = 0;
    p.pose('tap', p === left ? '@l' : '');
    p.clock += dt;
  }

  /** Adorninho goes where the stick points. While a button is held it aims, and he only drifts to the ball. */
  private steer(p: Player, dt: number): void {
    const { x, y } = this.order;
    const pushed = Math.hypot(x, y) > 0.2;
    const held = p.armed && this.order[p.armed.key] && this.t - p.armed.at > TIMING.hold;
    if (pushed && !held) return p.push(dt, x * PACE.hero, -y * PACE.hero);
    const m = this.ball && this.turn === 0 && this.taker !== this.mate && !this.dead ? p.meet(this.ball, p.armed?.key ?? 'power', REACH.dive) : undefined;
    if (!m || m.t > 0.55) return p.push(dt, 0, 0);
    p.go(dt, { x: m.x - (m.x < p.x - 0.25 ? -0.8 : 0.8), d: m.d }, REACH.drift);
  }

  /** The others: to the ball if it is theirs, and to their half if it is not. */
  private think(p: Player, dt: number): void {
    const plan = this.plans.get(p);
    if (plan) {
      if (this.t < plan.from) return p.push(dt, 0, 0);
      p.go(dt, plan.spot, p.skill.pace);
      p.armed ??= { key: plan.key, at: this.t, good: plan.good };
      return;
    }
    const mates = this.pair(p.side);
    let half: 1 | -1;
    if (p.side === 0 && !this.auto) {
      if (this.hero.x * this.half > 0.5) this.half = -this.half as 1 | -1;
      half = this.half;
    } else {
      const o = mates[0] === p ? mates[1] : mates[0];
      half = Math.abs(p.x - o.x) < 0.3 ? (p === mates[0] ? 1 : -1) : p.x > o.x ? 1 : -1;
    }
    const smash = this.turn !== p.side && [...this.plans.values()].some((q) => q.z > 1.9 && q.key === 'power');
    p.go(dt, post(p, half, this.ball?.x ?? 0, smash), p.skill.pace * 0.8);
  }

  /** Whoever is going to hit it starts the stroke in time for the racket to be there. */
  private arm(p: Player): void {
    const a = p.armed;
    const b = this.ball;
    if (!a || !b || this.dead || this.turn !== p.side) return;
    const human = a.good === undefined;
    const reach = human ? REACH.dive + REACH.vain : REACH.dive;
    const m = p.meet(b, a.key, reach);
    if (!m) return;
    const hard = HARD.has(this.last!.shot);
    const { stroke } = p.strokeFor(m, m.far, a.key, hard);
    if (m.t > windUp(stroke)) return;
    if (!human && stroke === 'dive' && this.rng() > p.skill.dive) {
      this.plans.delete(p);
      p.armed = undefined;
      return;
    }
    let good = a.good ?? 1;
    if (human) {
      const { good: g, how } = this.timing(this.t - a.at + m.t);
      good = g;
      if (m.far <= REACH.dive) {
        this.events.push({ what: 'timing', by: p, how });
        this.tally.timed(how);
      }
    }
    if (m.far > REACH.easy) good -= 0.12;
    if (stroke === 'dive') good = Math.max(0.35, good * 0.72);
    if (stroke === 'block') good = Math.max(good, human ? BLOCK.good : good);
    p.begin(m, a.key, clamp(good, 0, 1), hard);
    this.plans.delete(p);
    if (stroke === 'dive') this.events.push({ what: 'dive', by: p });
    else if (m.z > 2.2) this.events.push({ what: 'jump', by: p });
  }
}
