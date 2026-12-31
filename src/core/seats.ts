import { MathUtils, PerspectiveCamera } from 'three';
import { CameraRig } from './camera';
import { COOP } from './coop';
import { SeatBus } from './events';
import { SeatInput, type Input, type SeatDevice } from './input';
import type { Ctx, Seat, SeatStats } from './types';

/** Player colours: far apart from each other and from the enemy shots. */
export const SEAT_COLORS = ['#35d6ff', '#ffb01f', '#7dff5c', '#ff6bd6'] as const;
/** Gap between two parts of the screen, CSS pixels. */
const GAP = 4;
const noStats = (): SeatStats => ({ kills: 0, damageDealt: 0, damageTaken: 0, downs: 0, revives: 0 });

export interface Rect { x: number; y: number; w: number; h: number }

/** Two players side by side (on a tall screen one above the other), three and four in quarters. The fourth quarter of three stays free. */
export function splitScreen(players: number, w: number, h: number): Rect[] {
  if (players <= 1) return [{ x: 0, y: 0, w, h }];
  const cols = players > 2 || w >= h ? 2 : 1, rows = players > 2 || w < h ? 2 : 1;
  const cw = (w - GAP * (cols - 1)) / cols, ch = (h - GAP * (rows - 1)) / rows;
  return Array.from({ length: players }, (_, i) => ({ x: (i % cols) * (cw + GAP), y: Math.floor(i / cols) * (ch + GAP), w: cw, h: ch }));
}

class SeatView implements Seat {
  readonly view: Rect = { x: 0, y: 0, w: 1, h: 1 };
  run = noStats();
  away = false;
  readonly ctx: Ctx;
  readonly color: string;
  /** null = solo, this player listens to every device. */
  pad: SeatInput | null = null;

  constructor(readonly index: number, main: Ctx, playing: () => boolean) {
    this.color = SEAT_COLORS[index]!;
    const camera = index ? new PerspectiveCamera(50, 1, 0.1, 600) : main.camera;
    // inherits every shared system, also the ones that are added to the main ctx later
    this.ctx = Object.assign(Object.create(main) as Ctx, {
      camera, rig: index ? new CameraRig(camera) : main.rig, events: new SeatBus(main.events, index, playing), seat: this,
    });
  }
  get lost() { return this.pad?.lost ?? false; }
}

/** Who plays, with which device, and where on the screen. Seats are built once, on first use. */
export class Seats {
  /** Players of the current run. The array itself never changes, so ctx.seats can hold it. */
  readonly active: SeatView[] = [];
  private made: SeatView[] = [];
  private taken = new Set<number>();

  /** `build` creates the systems of one player on their ctx. */
  constructor(private main: Ctx, private input: Input, private build: (ctx: Ctx) => void) {
    main.seats = this.active;
    this.setup(['any']);
    main.seat = this.active[0]!;
    const { player, weapons, loot } = this.active[0]!.ctx;
    Object.assign(main, { player, weapons, loot });
  }

  setup(party: readonly SeatDevice[]) {
    const count = Math.max(1, Math.min(COOP.maxPlayers, party.length));
    for (let i = this.made.length; i < count; i++) {
      const seat = new SeatView(i, this.main, () => this.active.includes(seat));
      this.made.push(seat);
      seat.ctx.input = this.input;
      this.build(seat.ctx);
    }
    // whoever does not play leaves nothing behind in the world
    for (const { ctx: c } of this.active.splice(0).slice(count)) {
      c.loot.reset?.();
      c.loot.render?.(0);
      c.player.object.visible = false;
    }
    for (let i = 0; i < count; i++) {
      const s = this.made[i]!, device = party[i]!;
      s.pad = device === 'any' ? null : new SeatInput(this.input, device, s.view);
      s.ctx.input = s.pad ?? this.input;
      s.run = noStats();
      s.away = false;
      s.ctx.player.object.visible = true;
      this.active.push(s);
    }
  }

  poll() {
    // a pad that comes back goes to its old player, whoever else is looking for one
    this.taken.clear();
    for (const { pad } of this.active) if (typeof pad?.device === 'number') this.taken.add(pad.device);
    for (const s of this.active) {
      if (!s.pad) continue;
      s.pad.poll(this.taken);
      if (typeof s.pad.device === 'number') this.taken.add(s.pad.device);
      if (!s.pad.lost) s.away = false;
    }
  }
  /** Somebody has no gamepad, and the team does not know it yet. */
  get abandoned() { return this.active.some((s) => s.lost && !s.away); }
  endFrame() { for (const s of this.active) s.pad?.endFrame(); }

  layout(w: number, h: number, zoom: number) {
    const rects = splitScreen(this.active.length, w, h);
    this.active.forEach((s, i) => {
      const view = Object.assign(s.view, rects[i]), { camera, rig } = s.ctx;
      camera.aspect = view.w / view.h;
      // portrait pictures get a wider lens so the sides stay visible; small ones get a closer camera so actors stay readable
      camera.fov = camera.aspect >= 1.2 ? 50 : Math.min(78, MathUtils.radToDeg(2 * Math.atan(0.5 / camera.aspect)));
      camera.updateProjectionMatrix();
      rig.zoom = zoom * (Math.min(view.w, view.h) < 500 ? 0.82 : 1);
    });
  }
}
