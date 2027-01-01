import type { Order } from '../game/match';

/** Which keys are down, by where they are on the keyboard. No DOM in here, so it runs in tests. */
export class Keys {
  private readonly down = new Set<string>();
  private readonly fresh = new Set<string>();

  press(code: string): void {
    this.down.add(code);
    this.fresh.add(code);
  }
  release(code: string): void {
    this.down.delete(code);
  }
  clear(): void {
    this.down.clear();
    this.fresh.clear();
  }
  isDown(...codes: string[]): boolean {
    return codes.some((c) => this.down.has(c));
  }
  /** True once per press of any of them. */
  take(...codes: string[]): boolean {
    let any = false;
    for (const c of codes) any = this.fresh.delete(c) || any;
    return any;
  }

  /** The arrows as a stick, and A and S as the two buttons. A press between two looks still counts. */
  order(): Order {
    const n = (c: string): number => (this.isDown(c) ? 1 : 0);
    const [x, y] = [n('ArrowRight') - n('ArrowLeft'), n('ArrowDown') - n('ArrowUp')];
    const long = Math.max(1, Math.hypot(x, y));
    return { x: x / long, y: y / long, touch: this.take('KeyA') || this.isDown('KeyA'), power: this.take('KeyS') || this.isDown('KeyS') };
  }
}

/** The keys the game answers to, so that the page does not scroll under them. */
export const GAME_KEYS: ReadonlySet<string> = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyS', 'Enter', 'Space']);

export const keys = new Keys();

/** What a standard gamepad says now, or nothing if none is there. */
export function readPad(pads: ReadonlyArray<Gamepad | null>): (Order & { a: boolean; s: boolean }) | undefined {
  for (const p of pads) {
    if (!p?.connected) continue;
    const on = (i: number): boolean => p.buttons[i]?.pressed ?? false;
    const axis = (i: number): number => (Math.abs(p.axes[i] ?? 0) > 0.28 ? p.axes[i]! : 0);
    return {
      x: axis(0) || Number(on(15)) - Number(on(14)),
      y: axis(1) || Number(on(13)) - Number(on(12)),
      // The bottom button and the left one are touch; the right one and the top one are power.
      touch: on(0) || on(2),
      power: on(1) || on(3),
      a: on(0) || on(2),
      s: on(1) || on(3),
    };
  }
  return undefined;
}
