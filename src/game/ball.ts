import { BALL, COURT, NET } from '../tuning';

export interface Spot {
  x: number;
  d: number;
}
export interface Point3 extends Spot {
  z: number;
}
/** A ball in the air: where it is and how fast it goes. Nothing but gravity touches it until somebody does. */
export interface Flight extends Point3 {
  vx: number;
  vd: number;
  vz: number;
}

const G = BALL.gravity;

/** Where it will be in `t` seconds. */
export const after = (b: Flight, t: number): Point3 => ({ x: b.x + b.vx * t, d: b.d + b.vd * t, z: b.z + b.vz * t - (G / 2) * t * t });

/** Seconds until it is on the sand. */
export const untilSand = (b: Flight): number => (b.vz + Math.sqrt(Math.max(0, b.vz * b.vz + 2 * G * b.z))) / G;

export function advance(b: Flight, dt: number): void {
  Object.assign(b, after(b, dt));
  b.vz -= G * dt;
}

/** The flight that is `t` seconds in the air from one point to the other. */
export const flight = (from: Point3, to: Point3, t: number): Flight => ({
  x: from.x,
  d: from.d,
  z: from.z,
  vx: (to.x - from.x) / t,
  vd: (to.d - from.d) / t,
  vz: (to.z - from.z) / t + (G / 2) * t,
});

/** How high it is over the net's line, or nothing if it does not get there. */
export function overNet(b: Flight): number | undefined {
  const t = (COURT.net - b.d) / b.vd;
  return t > 0 && t < untilSand(b) ? after(b, t).z : undefined;
}

/**
 * A shot that lands on `to`: as fast as `least` seconds in the air, or slower if that is what it
 * takes to pass `clear` metres over the tape. With `clear` under nought it may well not.
 */
export function shot(from: Point3, to: Spot, least: number, clear: number): Flight {
  for (let t = least; ; t += 0.02) {
    const f = flight(from, { ...to, z: 0 }, t);
    if ((overNet(f) ?? 9) >= NET.high + clear || t > 2.6) return f;
  }
}

/** Metres outside the lines. Nought or less is in. */
export const outBy = (p: Spot): number => Math.max(Math.abs(p.x) - COURT.half, -p.d, p.d - COURT.long) - COURT.line;
