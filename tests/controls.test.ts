import { describe, expect, it } from 'vitest';
import { Controls } from '../src/input/controls';
import { Intents } from '../src/input/intents';
import { Keys, readPad } from '../src/input/keys';
import { Thumb } from '../src/input/thumb';

describe('the joystick', () => {
  const land = (x: number, y: number): Thumb => {
    const t = new Thumb();
    t.land('1', x, y, { x: 100, y: 100 }, 50);
    return t;
  };
  it('answers from where the thumb lands, every way there is', () => {
    expect(land(125, 100)).toMatchObject({ x: 0.5, y: 0, on: true });
    expect(land(103, 102).on).toBe(false);
    const corner = land(200, 200);
    expect(Math.hypot(corner.x, corner.y)).toBeCloseTo(1);
  });
  it('takes the middle along past the rim, so that turning back is a short move', () => {
    const t = land(110, 100);
    t.move('1', 250, 100);
    expect(t.x).toBeCloseTo(1);
    t.move('1', 180, 100);
    expect(t.x).toBeCloseTo(-0.4);
  });
  it('hears only the finger that has it, and lets go with it', () => {
    const t = land(150, 100);
    t.move('2', 50, 100);
    t.lift('2');
    expect(t.x).toBe(1);
    t.lift('1');
    expect([t.x, t.y, t.on]).toEqual([0, 0, false]);
  });
});

describe("whatever is in the player's hands", () => {
  it('listens to the last thing touched', () => {
    const [thumb, i, k] = [new Thumb(), new Intents(), new Keys()];
    const c = new Controls(thumb, i, k, () => []);
    thumb.land('1', 140, 100, { x: 100, y: 100 }, 50);
    expect(c.read().x).toBeCloseTo(0.8);
    thumb.lift('1');
    k.press('ArrowLeft');
    expect(c.read().x).toBe(-1);
    expect(c.device).toBe('keys');
  });
  it('does not lose a tap that came and went between two looks', () => {
    const [i, k] = [new Intents(), new Keys()];
    const c = new Controls(new Thumb(), i, k, () => []);
    i.press('power', 'touch:1');
    i.release('power', 'touch:1');
    expect([c.read().power, c.read().power]).toEqual([true, false]);
    k.press('KeyA');
    k.release('KeyA');
    expect([c.read().touch, c.read().touch]).toEqual([true, false]);
  });
  it('is no faster on a diagonal', () => {
    const k = new Keys();
    k.press('ArrowUp');
    k.press('ArrowRight');
    const { x, y } = k.order();
    expect(Math.hypot(x, y)).toBeCloseTo(1);
  });
  it('reads a gamepad by its stick or its cross', () => {
    const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: i === 1 || i === 14, touched: false, value: 0 }));
    const pad = { connected: true, axes: [0.05, 0.9], buttons } as unknown as Gamepad;
    expect(readPad([null, pad])).toMatchObject({ x: -1, y: 0.9, touch: false, power: true });
    expect(readPad([null])).toBeUndefined();
  });
});
