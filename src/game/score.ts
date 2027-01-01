import { MATCH } from '../tuning';

/** Our side of the net, and theirs. */
export type Side = 0 | 1;
export const other = (s: Side): Side => (s === 0 ? 1 : 0);

const NAMES = ['0', '15', '30', '40'] as const;

/** Points and games. At 40-40 the next point takes the game: there is no advantage. */
export class Score {
  readonly points: [number, number] = [0, 0];
  readonly games: [number, number] = [0, 0];
  winner?: Side;

  constructor(private readonly best: number = MATCH.games) {}

  get deciding(): boolean {
    return this.points[0] === 3 && this.points[1] === 3;
  }

  /** What a side has in this game, as it is called out. */
  called(side: Side): string {
    return NAMES[this.points[side]] ?? '40';
  }

  /** Whose turn it is to serve, from 0 to 3: a whole game each, one side and then the other. */
  get turn(): number {
    return (this.games[0] + this.games[1]) % 4;
  }

  /** Goes on from a score that was kept. */
  restore(games: readonly [number, number], points: readonly [number, number]): void {
    Object.assign(this.games, games);
    Object.assign(this.points, points);
  }

  /** A point to one side. Says what else that won. */
  award(side: Side): 'point' | 'game' | 'match' {
    if (this.winner !== undefined) return 'match';
    if (++this.points[side] < 4) return 'point';
    this.points.fill(0);
    if (++this.games[side] <= this.best / 2) return 'game';
    this.winner = side;
    return 'match';
  }
}
