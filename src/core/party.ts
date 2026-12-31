import { COOP } from './coop';
import type { SeatDevice } from './input';

/** Who has joined in the lobby, in the order of the seats. */
export class Party {
  readonly devices: SeatDevice[] = [];

  has(d: SeatDevice) { return this.devices.includes(d); }
  get ready() { return this.devices.length >= 2; }

  /** Returns why the device cannot join, or null when it is in. */
  join(d: SeatDevice): string | null {
    if (this.has(d)) return null;
    const { length } = this.devices;
    if (length >= COOP.maxPlayers) return 'All four places are taken.';
    if (length >= COOP.keyboardPlayers) {
      if (d === 'keyboard') return 'The keyboard can only join a game for two.';
      if (this.has('keyboard')) return 'Three or four players need a gamepad each. Take the keyboard out first: press Esc.';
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
