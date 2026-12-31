import { Fingers } from './fingers';
import type { Intent, Intents } from './intents';
import { GAME_KEYS, type Keys } from './keys';
import { buttonAt as buttonIn } from './reach';
import type { Thumb } from './thumb';
import { STICK, TOUCH } from '../tuning';

/** The parts of the frame the inputs need. */
export interface Pad {
  /** The frame itself: bare leather is the only thing around the buttons that passes a touch on to them. */
  root: HTMLElement;
  /** The row of buttons, and the joystick in it. */
  actions: HTMLElement;
  stick: HTMLElement;
  /** The play view: a tap on it is a tap for the scene. */
  view?: HTMLElement;
  /** Screen pixels to one design pixel of the frame, as it is laid out now. */
  unit(): number;
}

/** What a finger is on: the joystick, a button, or nothing. */
type Spot = Intent | 'stick' | undefined;

/**
 * Wires the joystick and the two buttons to the thumb and the intents, and the keyboard to the keys.
 *
 * Touches are tracked per finger, so one thumb steers while the other hits. A finger that came
 * down on the joystick keeps it wherever it goes. The others can slide from one button to the next.
 *
 * Everything hears a little further than it looks (`TOUCH.reach`): the gaps in the row, the
 * leather beside it and a strip under it are for whatever is nearest, so a thumb that lands a
 * few millimetres off is not a missed ball.
 */
export function bindInputs(thumb: Thumb, intents: Intents, keys: Keys, { root, actions, stick, view, unit }: Pad): void {
  const buttons = Array.from(actions.querySelectorAll<HTMLElement>('[data-intent]'));

  const spotAt = (x: number, y: number, withStick: boolean): Spot => {
    const u = unit();
    const all: Array<readonly [Exclude<Spot, undefined>, DOMRect]> = buttons.map((b) => [b.dataset.intent as Intent, b.getBoundingClientRect()] as const);
    if (withStick) all.push(['stick', stick.getBoundingClientRect()]);
    return buttonIn(x, y, all, { up: TOUCH.reach.up * u, side: TOUCH.reach.side * u, down: TOUCH.reach.down * u });
  };
  // Only a touch that began on the row, or on the bare leather of the frame, is for the buttons:
  // one that began on the view, a display or the sound, pause and options buttons never is.
  const forButtons = (target: EventTarget | null): boolean => target === root || (target instanceof Node && actions.contains(target));
  const land = (id: string, x: number, y: number): void => {
    const r = stick.getBoundingClientRect();
    thumb.land(id, x, y, { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }, STICK.reach * unit());
  };

  // Fingers on a touch screen. Every touch event lists all the fingers that are down, so the
  // buttons are read from that list each time and never from a count of who came and who left:
  // a phone that drops a "finger lifted" event (it happens with several fingers at once) is put
  // right by the very next touch.
  const touchEvents = 'ontouchstart' in window;
  const fingers = new Fingers(intents, 'touch');
  // By name and not by number: on an iPhone the number of a finger can be below nought.
  const touchName = (id: number): string => `touch:${id}`;
  /** Every finger that is down, and whether it steers. */
  let steering = new Map<number, boolean>();
  const readTouches = (e: TouchEvent): void => {
    const down: Array<[number, Intent | undefined]> = [];
    const now = new Map<number, boolean>();
    for (const t of Array.from(e.touches)) {
      if (!forButtons(t.target)) continue;
      const id = t.identifier;
      const known = steering.get(id);
      const spot = spotAt(t.clientX, t.clientY, known === undefined);
      const steers = known ?? spot === 'stick';
      now.set(id, steers);
      if (!steers) down.push([id, spot as Intent | undefined]);
      else if (known) thumb.move(touchName(id), t.clientX, t.clientY);
      else land(touchName(id), t.clientX, t.clientY);
    }
    steering = now;
    // Whoever steered is not on the glass any more: the stick goes back to the middle.
    const ids = new Set([...now.keys()].map(touchName));
    if (thumb.id?.startsWith('touch:') && !ids.has(thumb.id)) thumb.clear();
    fingers.sync(down);
  };
  if (touchEvents) {
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) {
      window.addEventListener(type, readTouches, { capture: true, passive: true });
    }
  }

  // The mouse, a pen, and touch where the browser has no touch events. A pointer that went down
  // on the button row or the leather is followed until it lifts, wherever it goes.
  const pointers = new Fingers(intents, 'pointer');
  const tracked = new Set<number>();
  const mine = (e: PointerEvent): string => `pointer:${e.pointerId}`;
  /** The finger on the joystick as the pointer events know it: a second witness of its lifting, for a phone that loses the first. */
  let steerer: number | undefined;
  const byTouchEvents = (e: PointerEvent): boolean => touchEvents && e.pointerType === 'touch';
  root.addEventListener('pointerdown', (e) => {
    if (!forButtons(e.target)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const spot = spotAt(e.clientX, e.clientY, true);
    if (spot || e.target !== root) e.preventDefault();
    if (spot === 'stick') steerer = e.pointerId;
    if (byTouchEvents(e)) return;
    if (spot === 'stick') {
      // Let go outside the window, or outside the page this one is embedded in, still counts.
      stick.setPointerCapture(e.pointerId);
      return land(mine(e), e.clientX, e.clientY);
    }
    tracked.add(e.pointerId);
    pointers.at(e.pointerId, spot);
  });
  const end = (e: PointerEvent): void => {
    if (e.pointerId === steerer) {
      steerer = undefined;
      thumb.clear();
    }
    tracked.delete(e.pointerId);
    pointers.lift(e.pointerId);
  };
  window.addEventListener('pointermove', (e) => {
    // A mouse that moves with no button down was let go where nobody saw it.
    if (e.pointerType === 'mouse' && e.buttons === 0) return end(e);
    thumb.move(mine(e), e.clientX, e.clientY);
    if (tracked.has(e.pointerId)) pointers.at(e.pointerId, spotAt(e.clientX, e.clientY, false) as Intent | undefined);
  });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  stick.addEventListener('lostpointercapture', end);
  actions.addEventListener('contextmenu', (e) => e.preventDefault());
  view?.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target instanceof HTMLCanvasElement) intents.tap();
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !GAME_KEYS.has(e.code)) return;
    // Enter and the space bar on a button of the page are for that button.
    if (e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return;
    e.preventDefault();
    keys.press(e.code);
    lit();
  });
  window.addEventListener('keyup', (e) => {
    keys.release(e.code);
    lit();
  });

  // Nothing stays held when the game is left: another window, another app, a locked phone.
  // A finger still on the glass is remembered, so it does not press again by just staying there.
  const letGo = (): void => {
    pointers.clear();
    tracked.clear();
    intents.releaseAll();
    thumb.clear();
    keys.clear();
    lit();
  };
  window.addEventListener('blur', letGo);
  window.addEventListener('pagehide', letGo);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) letGo();
  });

  // The buttons light up as they are pressed, and the stick leans as it is pushed. So they do for
  // the keys that stand for them.
  const byIntent = new Map(buttons.map((b) => [b.dataset.intent as Intent, b]));
  const KEY_FOR: Readonly<Record<Intent, string>> = { touch: 'KeyA', power: 'KeyS' };
  const lit = (): void => {
    for (const [intent, b] of byIntent) b.classList.toggle('down', intents.isDown(intent) || keys.isDown(KEY_FOR[intent]));
    const way = (more: string, less: string): number => Number(keys.isDown(more)) - Number(keys.isDown(less));
    const [ax, ay] = [way('ArrowRight', 'ArrowLeft'), way('ArrowDown', 'ArrowUp')];
    const long = Math.max(1, Math.hypot(ax, ay));
    const held = thumb.id !== undefined;
    stick.style.setProperty('--jx', String(held ? thumb.x : ax / long));
    stick.style.setProperty('--jy', String(held ? thumb.y : ay / long));
    stick.classList.toggle('down', held || ax !== 0 || ay !== 0);
  };
  intents.onChange(lit);
  thumb.onChange(lit);
}
