import { VIEW } from '../config';
import { COURT } from '../tuning';

/** From metres on the court to pixels in the view. The same sums as `tools/art/court.py`, which paints it. */
const [FAR, DEEP] = [74, 142];

const near = (d: number): number => 1 - d / COURT.long;
export const row = (d: number): number => FAR + DEEP * (0.72 * near(d) + 0.28 * near(d) ** 2);
export const across = (d: number): number => 20.6 + 5.4 * near(d);
export const up = (d: number): number => 25 + 2 * near(d);
export const place = (x: number, d: number, z = 0): { x: number; y: number } => ({ x: VIEW / 2 + x * across(d), y: row(d) - z * up(d) });

/** What is drawn over what: the nearer, the later. */
export const DEPTH = { back: 0, sea: 1, front: 2, marks: 5, shadows: 6, play: 100, over: 1000 } as const;
export const depthOf = (d: number): number => DEPTH.play + (30 - d) * 10;
