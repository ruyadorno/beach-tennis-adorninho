import { STICK } from '../tuning';

/**
 * The blue joystick under a thumb. No DOM in here, so it runs in tests.
 *
 * It answers from where the thumb lands: a thumb that comes down right of the middle already
 * pushes right. A thumb that goes past the rim takes the middle along with it, so turning back
 * needs a short move of the thumb and not the whole way across the button.
 */
export class Thumb {
  /** Which finger has it, by a name nothing else on the glass has. */
  id?: string;
  /** Where the stick is pushed, from -1 to 1 each way, inside a circle. */
  x = 0;
  y = 0;
  private cx = 0;
  private cy = 0;
  private reach = 1;
  private readonly listeners = new Set<() => void>();

  /** A finger comes down on it. `reach` is how far the stick goes, in the unit of the rest. */
  land(id: string, x: number, y: number, middle: { x: number; y: number }, reach: number): void {
    this.id = id;
    this.cx = middle.x;
    this.cy = middle.y;
    this.reach = reach;
    this.move(id, x, y);
  }

  move(id: string, x: number, y: number): void {
    if (id !== this.id) return;
    const dx = x - this.cx;
    const dy = y - this.cy;
    const far = Math.hypot(dx, dy);
    if (far > this.reach) {
      this.cx = x - (dx / far) * this.reach;
      this.cy = y - (dy / far) * this.reach;
    }
    const long = Math.max(this.reach, far);
    this.x = dx / long;
    this.y = dy / long;
    this.tell();
  }

  lift(id: string): void {
    if (id === this.id) this.clear();
  }

  clear(): void {
    this.id = undefined;
    this.x = this.y = 0;
    this.tell();
  }

  /** Pushed far enough to mean it. */
  get on(): boolean {
    return Math.hypot(this.x, this.y) > STICK.dead;
  }

  onChange(l: () => void): void {
    this.listeners.add(l);
  }

  private tell(): void {
    for (const l of this.listeners) l();
  }
}

export const thumb = new Thumb();
