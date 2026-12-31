import { describe, expect, it } from 'vitest';
import { Fingers } from '../src/input/fingers';
import { Intents } from '../src/input/intents';

const pad = (): { i: Intents; f: Fingers } => {
  const i = new Intents();
  return { i, f: new Fingers(i, 'touch') };
};

describe('fingers on the buttons', () => {
  it('presses, slides to the next button and lifts', () => {
    const { i, f } = pad();
    f.at(1, 'touch');
    expect(i.takePress('touch')).toBe(true);
    f.at(1, 'power');
    expect([i.isDown('touch'), i.isDown('power')]).toEqual([false, true]);
    f.at(1, undefined);
    expect(i.isDown('power')).toBe(false);
    f.at(1, 'power');
    f.lift(1);
    expect(i.isDown('power')).toBe(false);
  });

  it('holds both buttons with two fingers', () => {
    const { i, f } = pad();
    f.sync([[1, 'touch'], [2, 'power']]);
    expect([i.isDown('touch'), i.isDown('power')]).toEqual([true, true]);
    f.sync([[2, 'power']]);
    expect([i.isDown('touch'), i.isDown('power')]).toEqual([false, true]);
  });

  it('does not press again for a finger that stays put', () => {
    const { i, f } = pad();
    f.sync([[1, 'touch']]);
    expect(i.takePress('touch')).toBe(true);
    f.sync([[1, 'touch']]);
    f.sync([[1, 'touch'], [2, 'power']]);
    expect(i.takePress('touch')).toBe(false);
  });

  // The bug: a phone drops the "finger lifted" event, and the button never answers again.
  it('lets go of a finger whose lift was never reported, at the next touch', () => {
    const { i, f } = pad();
    f.sync([[1, 'touch'], [2, 'power']]);
    i.takePress('touch');
    // Finger 1 lifted and nobody said so. Finger 3 now taps it.
    f.sync([[2, 'power'], [3, 'touch']]);
    expect(i.takePress('touch')).toBe(true);
    f.sync([[2, 'power']]);
    expect(i.isDown('touch')).toBe(false);
  });

  it('gives the button to the finger that lands on it, even with a stale one still listed', () => {
    const { i, f } = pad();
    f.at(1, 'touch');
    i.takePress('touch');
    // Finger 1 is gone but was never lifted here. A new finger taps it twice.
    f.at(2, 'touch');
    expect(i.takePress('touch')).toBe(true);
    f.lift(2);
    expect(i.isDown('touch')).toBe(false);
    f.at(3, 'touch');
    expect(i.takePress('touch')).toBe(true);
    f.lift(3);
    expect(i.isDown('touch')).toBe(false);
  });

  it('keeps quiet about a finger that lost its button to a newer one', () => {
    const { i, f } = pad();
    f.at(1, 'touch');
    f.at(2, 'touch');
    i.takePress('touch');
    f.at(1, 'touch');
    expect(i.takePress('touch')).toBe(false);
    f.lift(1);
    expect(i.isDown('touch')).toBe(true);
    f.lift(2);
    expect(i.isDown('touch')).toBe(false);
  });

  it('stays quiet for a finger that was down while everything was released', () => {
    const { i, f } = pad();
    f.sync([[1, 'power']]);
    i.releaseAll();
    i.flush();
    f.sync([[1, 'power']]);
    expect(i.isDown('power')).toBe(false);
    f.sync([]);
    f.sync([[2, 'power']]);
    expect(i.takePress('power')).toBe(true);
  });
});
