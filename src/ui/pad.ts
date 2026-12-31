import { PAD, type PlayerInput } from '../core/input';

const DELAY = 0.36, RATE = 0.11, PUSH = 0.55, LET_GO = 0.35;

/** Turns a held direction into steps: one at once, then a pause, then a steady rhythm. */
export class Repeater {
  private dir = '';
  private wait = 0;
  private blocked = false;

  /** Ignore the direction that is held right now, until it is let go. */
  block() { this.blocked = true; }
  /** Returns true when the focus has to move. */
  step(dir: string, dt: number): boolean {
    if (!dir) { this.dir = ''; this.blocked = false; return false; }
    if (this.blocked) return false;
    if (dir !== this.dir) { this.dir = dir; this.wait = DELAY; return true; }
    if ((this.wait -= dt) > 0) return false;
    this.wait += RATE;
    return true;
  }
}

/** The stronger axis wins. A direction that is already held needs less push, so a shaky thumb does not step twice. */
export function stickDirection(x: number, y: number, held: string): string {
  const flat = Math.abs(x) >= Math.abs(y), v = flat ? x : y;
  const dir = flat ? (v > 0 ? 'ArrowRight' : 'ArrowLeft') : v > 0 ? 'ArrowUp' : 'ArrowDown';
  return Math.abs(v) > (dir === held ? LET_GO : PUSH) ? dir : '';
}

const DPAD = [[PAD.UP, 'ArrowUp'], [PAD.DOWN, 'ArrowDown'], [PAD.LEFT, 'ArrowLeft'], [PAD.RIGHT, 'ArrowRight']] as const;

export class PadMenu {
  private repeat = new Repeater();
  private stick = '';

  /** A new screen: a stick that is still pushed from the fight must not move the focus. */
  screenChanged() { this.repeat.block(); }

  /** Arrow code for this frame, or ''. */
  direction(input: PlayerInput, dt: number): string {
    this.stick = stickDirection(input.padStick.x, input.padStick.y, this.stick);
    const dir = this.held(input) || this.stick;
    return this.repeat.step(dir, dt) ? dir : '';
  }
  private held(input: PlayerInput): string {
    for (const [b, code] of DPAD) if (input.padHeld(b)) return code;
    return '';
  }
}
