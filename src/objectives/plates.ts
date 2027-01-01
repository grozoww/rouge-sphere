import type { Object3D, Vector3 } from 'three';
import { surfaceDistance } from '../core/sphere';
import type { Ctx, Enemy, MapMark, Seat } from '../core/types';
import { DEFS } from '../enemies/data';
import { Cargo } from './cargo';
import { GOAL_COLOR, PLATES } from './data';
import { findFar, findPlace, findRing } from './places';
import type { Puzzle } from './puzzle';
import { Site } from './site';

interface Plate { site: Site; mark: MapMark; slab: Object3D | undefined; stone: Cargo | null; down: boolean }

/** All plates have to be down at the same moment. A stone stays on its plate; a player or a heavy enemy is as good while they stand there. */
export class Plates implements Puzzle {
  readonly sites: readonly Site[];
  readonly stones: readonly Cargo[];
  done = 0;
  private plates: Plate[];
  private stoneMarks: MapMark[];
  /** How long all of them have been down, 0..1. */
  private held = 0;
  private time = 0;
  private near: Enemy[] = [];

  constructor(private ctx: Ctx) {
    this.plates = Array.from({ length: PLATES.count }, () => {
      const site = new Site(ctx, 'goal_plate', PLATES.radius, GOAL_COLOR.plates, 0.7);
      return { site, mark: { pos: site.pos, icon: 'plate' }, slab: site.model.getObjectByName('plate'), stone: null, down: false };
    });
    this.stones = Array.from({ length: PLATES.stones }, () => new Cargo(ctx, 'goal_stone', GOAL_COLOR.plates, 0));
    this.stoneMarks = this.stones.map((s) => ({ pos: s.site.pos, icon: 'stone' }));
    this.sites = [...this.plates.map((p) => p.site), ...this.stones.map((s) => s.site)];
  }
  get total() { return this.plates.length; }
  get progress() { return (this.done + this.held) / (this.plates.length + 1); }

  begin(home: Vector3) {
    const { ctx, plates, stones } = this, middle = findPlace(ctx, home, 4, PLATES.start, 2);
    findFar(ctx, middle, plates.length, PLATES.spread, PLATES.clear).forEach((p, i) => plates[i]!.site.show(p));
    findRing(ctx, middle, stones.length, PLATES.distance, 1.5).forEach((p, i) => stones[i]!.show(p));
    return this.sites.map((s) => s.pos);
  }
  clear() {
    this.done = this.held = 0;
    for (const p of this.plates) { p.stone = null; p.down = false; p.site.hide(); }
    for (const s of this.stones) s.clear();
  }

  private pressed(p: Plate) {
    const { ctx } = this, { pos } = p.site;
    if (p.stone) return true;
    for (const { ctx: { player } } of ctx.seats) if (player.alive && surfaceDistance(player.pos, pos, ctx.world.radius) < PLATES.radius) return true;
    return ctx.enemies.query(pos, PLATES.radius, this.near).some((e) => DEFS[e.type].knockResist >= PLATES.heavy);
  }
  update(dt: number) {
    const { ctx, plates } = this, R = ctx.world.radius;
    for (const s of this.stones) {
      if (s.done || !s.update(dt)) continue;
      const plate = plates.find((p) => !p.stone && surfaceDistance(s.pos, p.site.pos, R) < PLATES.radius);
      if (!plate) continue;
      plate.stone = s;
      s.putDown(plate.site.pos);
      s.done = true;
      ctx.events.emit('goal:step', { goal: 'plates', pos: plate.site.pos });
    }
    let down = 0;
    for (const p of plates) {
      const on = this.pressed(p);
      if (on && !p.down && !p.stone) ctx.events.emit('plate:down', { pos: p.site.pos });
      p.down = on;
      p.site.fill = on ? 1 : 0;
      if (on) down++;
    }
    this.done = down;
    this.held = down === plates.length ? this.held + dt / PLATES.time : 0;
    return this.held >= 1;
  }

  marks(seat: Seat, out: MapMark[]) {
    const before = out.length;
    if (!seat.ctx.player.carrying) this.stones.forEach((s, i) => { if (!s.done && !s.holder) out.push(this.stoneMarks[i]!); });
    if (out.length === before) for (const p of this.plates) if (!p.stone) out.push(p.mark);
  }
  render(dt: number) {
    this.time += dt;
    for (const s of this.stones) s.render(this.time);
    for (const { site, slab, down } of this.plates) {
      site.power = down ? 1.8 : 0.5;
      if (slab) slab.position.y += ((down ? PLATES.up - PLATES.sink : PLATES.up) - slab.position.y) * (1 - Math.exp(-12 * dt));
    }
  }
}
