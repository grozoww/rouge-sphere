import { COOP } from './coop';
import type { SeatDevice } from './input';

/** Why a device cannot join. */
export type Refusal = 'full' | 'keyboardForTwo' | 'keyboardOut';

/** Who has joined in the lobby, in the order of the seats. */
export class Party {
  readonly devices: SeatDevice[] = [];

  has(d: SeatDevice) { return this.devices.includes(d); }
  get ready() { return this.devices.length >= 2; }

  /** Returns null when the device is in. */
  join(d: SeatDevice): Refusal | null {
    if (this.has(d)) return null;
    const { length } = this.devices;
    if (length >= COOP.maxPlayers) return 'full';
    if (length >= COOP.keyboardPlayers) {
      if (d === 'keyboard') return 'keyboardForTwo';
      if (this.has('keyboard')) return 'keyboardOut';
    }
    this.devices.push(d);
    return null;
  }
  leave(d: SeatDevice) {
    const i = this.devices.indexOf(d);
    if (i >= 0) this.devices.splice(i, 1);
  }
  clear() { this.devices.length = 0; }
}
