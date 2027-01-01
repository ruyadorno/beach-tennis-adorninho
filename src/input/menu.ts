import { intents } from './intents';
import { keys, readPad } from './keys';
import { thumb } from './thumb';

const NOTHING = { up: false, down: false, left: false, right: false, a: false, s: false };
let before = { ...NOTHING };
/** The stick held one way goes on by itself after a while, so that a long list is not a workout. */
let again = 0;

/** What a menu hears, from whatever is in the player's hands. Asked once a frame. */
export interface Heard {
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
  /** Yellow, or A: the way back, where there is one. */
  back: boolean;
  /** Green, S, Enter, the space bar or a tap on the view. */
  go: boolean;
}

export function readPick(): Heard {
  const pad = readPad(navigator.getGamepads?.() ?? []);
  const [x, y] = [thumb.x || (pad?.x ?? 0), thumb.y || (pad?.y ?? 0)];
  const flat = Math.abs(x) > Math.abs(y);
  const now = { up: !flat && y < -0.5, down: !flat && y > 0.5, left: flat && x < -0.5, right: flat && x > 0.5, a: pad?.a ?? false, s: pad?.s ?? false };
  const pushed = now.up || now.down || now.left || now.right;
  const time = performance.now();
  const repeat = pushed && time > again && (['up', 'down', 'left', 'right'] as const).some((k) => now[k] && before[k]);
  const fresh = (k: keyof typeof now): boolean => now[k] && (!before[k] || (repeat && k !== 'a' && k !== 's'));
  const way = (less: 'up' | 'left', more: 'down' | 'right', l: string, m: string): -1 | 0 | 1 => {
    const [p, q] = [keys.take(l) || fresh(less), keys.take(m) || fresh(more)];
    return p === q ? 0 : p ? -1 : 1;
  };
  const dy = way('up', 'down', 'ArrowUp', 'ArrowDown');
  const dx = way('left', 'right', 'ArrowLeft', 'ArrowRight');
  const back = [intents.takePress('touch'), keys.take('KeyA'), fresh('a')].some(Boolean);
  const go = [intents.takePress('power'), intents.takeTap(), keys.take('Enter', 'Space', 'KeyS'), fresh('s')].some(Boolean);
  if (pushed && (dx || dy)) again = time + (repeat ? 130 : 420);
  before = now;
  return { dx, dy, back, go };
}

/** A plain list: up and down, and either button says yes. */
export function readMenu(): { step: -1 | 0 | 1; ok: boolean } {
  const { dy, back, go } = readPick();
  return { step: dy, ok: back || go };
}

/** Forgets what was pressed before a menu came up. */
export function freshMenu(): void {
  intents.flush();
  keys.clear();
  before = { up: true, down: true, left: true, right: true, a: true, s: true };
  again = performance.now() + 600;
}
