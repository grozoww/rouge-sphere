import { Vector2, Vector3 } from 'three';

export type InputMode = 'mouse' | 'touch' | 'gamepad';

/** Standard mapping, Xbox names. */
export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;
export type PadButton = (typeof PAD)[keyof typeof PAD];

/** What a pad button does during a fight, as the matching key. */
const PAD_KEYS: [PadButton, string][] = [
  [PAD.A, 'Space'], [PAD.LT, 'Space'], [PAD.X, 'KeyR'],
];

/** A floating thumb stick: it appears where the finger lands. Pixels, for the UI to draw. */
export interface TouchStick { active: boolean; originX: number; originY: number; x: number; y: number; readonly value: Vector2 }
/** Finger travel for full deflection, CSS pixels. */
export const STICK_RADIUS = 56;

/** Removes the dead centre and rescales the rest to 0..1. In place. */
export function deadzone(v: Vector2, inner = 0.18, outer = 0.95): Vector2 {
  const len = v.length();
  return len <= inner ? v.set(0, 0) : v.multiplyScalar(Math.min(1, (len - inner) / (outer - inner)) / len);
}

const down = (b: GamepadButton) => b.pressed || b.value > 0.35;
const inUse = (p: Gamepad) => p.buttons.some(down) || p.axes.slice(0, 4).some((a) => Math.abs(a) > 0.3);

export const standardPads = (): Gamepad[] => (navigator.getGamepads?.() ?? []).filter((p): p is Gamepad => !!p?.connected && p.mapping === 'standard');

/** What one player's controls look like to the game, whatever the device is. */
export interface PlayerInput {
  /** The device in use. UI shows matching hints and on-screen controls. */
  readonly mode: InputMode;
  /** Pointer inside this player's part of the screen, -1..1, y up. */
  readonly mouse: Vector2;
  /** Filled by core/aim.ts before every step. */
  readonly aimPoint: Vector3;
  /** Right stick or right thumb: x = right, y = forward. Zero when not aiming. */
  readonly aimStick: Vector2;
  readonly touchMove: TouchStick;
  readonly touchAim: TouchStick;
  /** Weapon steps since the last frame, + = next. */
  readonly wheel: number;
  readonly fire: boolean;
  /** x = right, y = forward; length <= 1. Sticks are analogue. */
  move(out: Vector2): Vector2;
  /** True only on the frame the key went down. Codes are KeyboardEvent.code. */
  justPressed(code: string): boolean;
  /** For on-screen buttons: acts like a key press in the next step. */
  press(code: string): void;
  /** True only on the frame the pad button went down. For menus. */
  padPressed(b: PadButton): boolean;
  padHeld(b: PadButton): boolean;
  /** Left stick after the dead zone, for menus. */
  readonly padStick: Vector2;
  /** Drop everything that is held: its release will not be heard. */
  release(): void;
  rumble(strong: number, weak: number, ms: number): void;
}

/** State of one gamepad, read once per frame. */
export class PadReader {
  readonly move = new Vector2();
  readonly aim = new Vector2();
  /** Fight buttons that went down in this frame, as keys. */
  readonly keys = new Set<string>();
  wheel = 0;
  private now = new Set<number>();
  private before = new Set<number>();

  /** `fresh`: another pad than last time, so nothing counts as held before. */
  read(pad: Gamepad | null, fresh = false) {
    [this.before, this.now] = [this.now, this.before];
    this.now.clear();
    this.keys.clear();
    this.wheel = 0;
    if (fresh) this.before.clear();
    if (!pad) { this.move.set(0, 0); this.aim.set(0, 0); return; }
    pad.buttons.forEach((b, i) => { if (down(b)) this.now.add(i); });
    deadzone(this.move.set(pad.axes[0] ?? 0, -(pad.axes[1] ?? 0)));
    deadzone(this.aim.set(pad.axes[2] ?? 0, -(pad.axes[3] ?? 0)));
    for (const [b, code] of PAD_KEYS) if (this.pressed(b)) this.keys.add(code);
    const next = this.pressed(PAD.RB) || this.pressed(PAD.RIGHT), back = this.pressed(PAD.LB) || this.pressed(PAD.LEFT);
    this.wheel = Number(next) - Number(back);
  }
  /** Lets go of the sticks. Held buttons stay known, or they would count as pressed again in the next frame. */
  release() { this.move.set(0, 0); this.aim.set(0, 0); }
  held(b: PadButton) { return this.now.has(b); }
  pressed(b: PadButton) { return this.now.has(b) && !this.before.has(b); }
  get fire() { return this.now.has(PAD.RT); }
  get active() { return this.now.size > 0 || this.move.lengthSq() > 0.05 || this.aim.lengthSq() > 0.05; }
}
export function rumblePad(index: number, strong: number, weak: number, ms: number) {
  const pad = navigator.getGamepads?.()[index];
  void pad?.vibrationActuator?.playEffect('dual-rumble', { strongMagnitude: strong, weakMagnitude: weak, duration: ms }).catch(() => {});
}

const newStick = () => ({ active: false, originX: 0, originY: 0, x: 0, y: 0, value: new Vector2(), id: -1 });

/** Every device together: menus always, and the only player of a solo run. In co-op each player has a SeatInput instead. */
export class Input implements PlayerInput {
  readonly keys = new Set<string>();
  /** Keys that went down in this frame, without the pads. */
  readonly pressed = new Set<string>();
  readonly mouse = new Vector2();
  readonly aimPoint = new Vector3(0, 1, 0);
  /** Pointer in CSS pixels. */
  readonly pointer = new Vector2();
  /** The device used last. */
  mode: InputMode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
  readonly aimStick = new Vector2();
  readonly touchMove: TouchStick = newStick();
  readonly touchAim: TouchStick = newStick();
  /** Steps of the mouse wheel alone. */
  mouseWheel = 0;
  mouseFire = false;

  private readonly pad = new PadReader();
  private padIndex = -1;
  /** Called when the pad in use is unplugged or its battery dies. */
  onPadLost: (() => void) | null = null;

  constructor(el: HTMLElement) {
    el.style.touchAction = 'none';
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      this.mode = 'mouse';
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => {
      // macOS sends no keyup for keys released while Cmd is down
      if (e.key === 'Meta') this.keys.clear();
      this.keys.delete(e.code);
    });
    addEventListener('blur', () => this.release());
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return this.moveStick(e);
      if (e.movementX || e.movementY || this.mode === 'mouse') this.mode = 'mouse';
      this.pointer.set(e.clientX, e.clientY);
      this.mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    });
    addEventListener('pointerdown', (e) => { this.mode = e.pointerType === 'touch' ? 'touch' : 'mouse'; }, true);
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this.startStick(e);
      else if (e.button === 0) this.mouseFire = true;
    });
    const up = (e: PointerEvent) => {
      if (e.pointerType === 'touch') this.endStick(e.pointerId);
      else if (e.button === 0) this.mouseFire = false;
    };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // stops the double-tap zoom and the fake mouse events that follow a touch
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('wheel', (e) => { this.mouseWheel += Math.sign(e.deltaY); }, { passive: true });
    addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad.index !== this.padIndex) return;
      this.padIndex = -1;
      this.pad.read(null);
      this.aimStick.set(0, 0);
      if (this.mode === 'gamepad') this.onPadLost?.();
    });
  }

  get fire() { return this.mouseFire || this.pad.fire || this.touchAim.active; }
  get wheel() { return this.mouseWheel + this.pad.wheel; }
  justPressed(code: string) { return this.pressed.has(code) || this.pad.keys.has(code); }
  press(code: string) { this.pressed.add(code); }
  padPressed(b: PadButton) { return this.pad.pressed(b); }
  padHeld(b: PadButton) { return this.pad.held(b); }
  get padStick(): Vector2 { return this.pad.move; }

  /** Keys only. */
  walk(out: Vector2): Vector2 {
    const k = this.keys, on = (...c: string[]) => (c.some((x) => k.has(x)) ? 1 : 0);
    out.set(on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'));
    return out.lengthSq() > 1 ? out.normalize() : out;
  }
  move(out: Vector2): Vector2 {
    this.walk(out).add(this.pad.move).add(this.touchMove.value);
    return out.lengthSq() > 1 ? out.normalize() : out;
  }

  /** Drop every held key, button and finger: the window will not hear their release. */
  release() {
    this.keys.clear();
    this.mouseFire = false;
    this.releaseTouch();
    this.pad.release();
    this.aimStick.set(0, 0);
  }
  releaseTouch() { this.endStick(null); }

  rumble(strong: number, weak: number, ms: number) {
    if (this.mode === 'gamepad') rumblePad(this.padIndex, strong, weak, ms);
    else if (this.mode === 'touch') navigator.vibrate?.(Math.min(60, ms * Math.max(strong, weak)));
  }

  /** Reads the gamepad. Called by the main loop before every frame. */
  poll() {
    // the pad that was touched last is the active one; without the standard mapping the axes mean something else
    let pad: Gamepad | null = null;
    for (const p of standardPads()) {
      if (p.index === this.padIndex && (inUse(p) || !pad)) { pad = p; if (inUse(p)) break; }
      else if (!pad || (inUse(p) && !inUse(pad))) pad = p;
    }
    this.pad.read(pad, !!pad && pad.index !== this.padIndex);
    if (pad) {
      this.padIndex = pad.index;
      if (this.pad.active) this.mode = 'gamepad';
    }
    this.aimStick.copy(this.touchAim.active ? this.touchAim.value : this.pad.aim);
  }
  /** Called by the main loop after every frame. */
  endFrame() { this.pressed.clear(); this.mouseWheel = 0; }

  private startStick(e: PointerEvent) {
    const s = (e.clientX < innerWidth / 2 ? this.touchMove : this.touchAim) as ReturnType<typeof newStick>;
    if (s.active) return;
    s.active = true;
    s.id = e.pointerId;
    s.originX = s.x = e.clientX;
    s.originY = s.y = e.clientY;
    s.value.set(0, 0);
  }
  private moveStick(e: PointerEvent) {
    for (const s of [this.touchMove, this.touchAim] as ReturnType<typeof newStick>[]) {
      if (!s.active || s.id !== e.pointerId) continue;
      s.x = e.clientX;
      s.y = e.clientY;
      s.value.set(s.x - s.originX, s.originY - s.y).divideScalar(STICK_RADIUS);
      const over = s.value.length();
      // the base follows a thumb that drifts too far, so turning back reacts at once
      if (over > 1.25) {
        const pull = (over - 1.25) / over;
        s.originX += (s.x - s.originX) * pull;
        s.originY += (s.y - s.originY) * pull;
      }
      deadzone(s.value, 0.14, 1);
    }
  }
  private endStick(id: number | null) {
    for (const s of [this.touchMove, this.touchAim] as ReturnType<typeof newStick>[]) {
      if (!s.active || (id !== null && s.id !== id)) continue;
      s.active = false;
      s.id = -1;
      s.value.set(0, 0);
    }
  }
}

/** 'any' = everything the machine has (solo), 'keyboard' = keyboard and mouse, a number = the gamepad with that index. */
export type SeatDevice = 'any' | 'keyboard' | number;

/** One player of a co-op run: exactly one gamepad, or the keyboard with the mouse. */
export class SeatInput implements PlayerInput {
  readonly mouse = new Vector2();
  readonly aimPoint = new Vector3(0, 1, 0);
  readonly aimStick = new Vector2();
  readonly touchMove: TouchStick = newStick();
  readonly touchAim: TouchStick = newStick();
  /** The gamepad is gone. The next free pad that is used takes over. */
  lost = false;
  private pad = new PadReader();
  private queued = new Set<string>();

  constructor(private all: Input, public device: SeatDevice, private view: { x: number; y: number; w: number; h: number }) {
    // the button that started the run is still down and must do nothing else
    this.pad.read(standardPads().find((p) => p.index === device) ?? null);
  }

  private get keyboard() { return this.device === 'keyboard'; }
  get mode(): InputMode { return this.keyboard ? 'mouse' : 'gamepad'; }
  get fire() { return this.keyboard ? this.all.mouseFire : this.pad.fire; }
  get wheel() { return this.keyboard ? this.all.mouseWheel : this.pad.wheel; }
  get padStick() { return this.pad.move; }
  justPressed(code: string) { return this.queued.has(code) || (this.keyboard ? this.all.pressed : this.pad.keys).has(code); }
  press(code: string) { this.queued.add(code); }
  padPressed(b: PadButton) { return this.pad.pressed(b); }
  padHeld(b: PadButton) { return this.pad.held(b); }
  move(out: Vector2) { return this.keyboard ? this.all.walk(out) : out.copy(this.pad.move); }
  release() { this.pad.release(); this.queued.clear(); if (this.keyboard) this.all.release(); }
  rumble(strong: number, weak: number, ms: number) { if (typeof this.device === 'number') rumblePad(this.device, strong, weak, ms); }

  /** `taken`: pads that belong to a player, also while that player has lost theirs. */
  poll(taken: ReadonlySet<number>) {
    if (this.keyboard) {
      // a pointer outside of the own part still gives the right direction
      const { x, y, w, h } = this.view, clamp = (v: number) => Math.max(-1, Math.min(1, v));
      this.mouse.set(clamp(((this.all.pointer.x - x) / w) * 2 - 1), clamp(1 - ((this.all.pointer.y - y) / h) * 2));
      return;
    }
    const pads = standardPads();
    let pad = pads.find((p) => p.index === this.device) ?? null;
    if (!pad) {
      pad = pads.find((p) => !taken.has(p.index) && p.buttons.some(down)) ?? null;
      if (pad) this.device = pad.index;
      // the press that takes the seat does nothing else
      this.pad.read(pad);
    }
    this.lost = !pad;
    this.pad.read(pad);
    this.aimStick.copy(this.pad.aim);
  }
  endFrame() { this.queued.clear(); }
}
