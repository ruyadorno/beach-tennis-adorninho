import { type Order, REST } from '../game/match';
import type { Intents } from './intents';
import { type Keys, readPad } from './keys';
import type { Thumb } from './thumb';

export type Device = 'buttons' | 'keys' | 'pad';

/**
 * Whatever is in the player's hands, as one order for the match. The last thing touched is the one
 * that is listened to, so nobody has to choose in a menu.
 */
export class Controls {
  device: Device = 'buttons';

  constructor(
    private readonly thumb: Thumb,
    private readonly intents: Intents,
    private readonly keys: Keys,
    private readonly pads: () => ReadonlyArray<Gamepad | null>,
  ) {}

  /** Asked before each step of the match. A tap that came and went between two of them is still a tap. */
  read(): Order {
    const { thumb, intents } = this;
    const on = thumb.on;
    const held = (i: 'touch' | 'power'): boolean => [intents.isDown(i), intents.takePress(i)].some(Boolean);
    const all: Readonly<Record<Device, Order | undefined>> = {
      buttons: { x: on ? thumb.x : 0, y: on ? thumb.y : 0, touch: held('touch'), power: held('power') },
      keys: this.keys.order(),
      pad: readPad(this.pads()),
    };
    const used = (d: Device): boolean => {
      const s = all[d];
      return s !== undefined && (s.x !== 0 || s.y !== 0 || s.touch || s.power);
    };
    if (!used(this.device)) this.device = (['buttons', 'keys', 'pad'] as const).find(used) ?? this.device;
    return all[this.device] ?? REST;
  }
}
