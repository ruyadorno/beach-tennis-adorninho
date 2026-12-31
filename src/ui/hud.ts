import { SevenSeg } from './sevenseg';

export interface HudValues {
  score: number;
  match: number;
  games: readonly [number, number];
  /** The points of this game as they are called: 0, 15, 30, 40. */
  points: readonly [string, string];
}

/** Text for each display. Pure, so tests can check the formatting. */
export function formatHud(v: HudValues): Record<keyof HudValues, string> {
  const clamp = (n: number, max: number): number => Math.max(0, Math.min(max, Math.floor(n)));
  return { score: String(clamp(v.score, 999999)).padStart(6, '0'), match: String(clamp(v.match, 9)), games: `${clamp(v.games[0], 9)}-${clamp(v.games[1], 9)}`, points: v.points.join('-') };
}

const DIGITS: Readonly<Record<keyof HudValues, number>> = { score: 6, match: 1, games: 3, points: 5 };

/** The four displays on the frame. The game calls set() and never touches the DOM. */
export class Hud {
  private readonly values: HudValues = { score: 0, match: 1, games: [0, 0], points: ['0', '0'] };
  private displays?: Record<keyof HudValues, SevenSeg>;

  attach(root: ParentNode): void {
    const seg = (id: keyof HudValues): SevenSeg => new SevenSeg(root.querySelector(`#d-${id} .seg`) as SVGSVGElement, DIGITS[id]);
    this.displays = { score: seg('score'), match: seg('match'), games: seg('games'), points: seg('points') };
    this.render();
  }

  set(patch: Partial<HudValues>): void {
    Object.assign(this.values, patch);
    this.render();
  }

  private render(): void {
    if (!this.displays) return;
    const t = formatHud(this.values);
    for (const key of Object.keys(DIGITS) as Array<keyof HudValues>) this.displays[key].set(t[key]);
  }
}

export const hud = new Hud();
