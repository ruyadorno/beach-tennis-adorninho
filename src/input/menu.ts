import { intents } from './intents';
import { keys, readPad } from './keys';
import { thumb } from './thumb';

let before = { up: false, down: false, ok: false };

/** What a menu hears, from whatever is in the player's hands. Asked once a frame. */
export function readMenu(): { step: -1 | 0 | 1; ok: boolean } {
  const pad = readPad(navigator.getGamepads?.() ?? []);
  const y = thumb.y || (pad?.y ?? 0);
  const now = { up: y < -0.5, down: y > 0.5, ok: pad?.ok ?? false };
  const fresh = { up: now.up && !before.up, down: now.down && !before.down, ok: now.ok && !before.ok };
  before = now;
  const up = [keys.take('ArrowUp'), fresh.up].some(Boolean);
  const down = [keys.take('ArrowDown'), fresh.down].some(Boolean);
  const ok = [intents.takePress('touch'), intents.takePress('power'), intents.takeTap(), keys.take('Enter', 'Space', 'KeyA', 'KeyS'), fresh.ok].some(Boolean);
  return { step: up === down ? 0 : up ? -1 : 1, ok };
}

/** Forgets what was pressed before a menu came up. */
export function freshMenu(): void {
  intents.flush();
  keys.clear();
  before = { up: true, down: true, ok: true };
}
