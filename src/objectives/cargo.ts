import { Vector3 } from 'three';
import { raise } from '../combat/hits';
import type { GOAL_IDS } from '../core/assets';
import { anyTangent, directionTo, orient, pointAt, surfaceDistance } from '../core/sphere';
import type { Ctx, Seat } from '../core/types';
import { CARGO } from './data';
import { Site } from './site';

/** Height over the head of the player who carries it. */
const HOLD = 2.15;
const v = new Vector3(), at = new Vector3();

/** A thing for the hands: walk into it to take it, throw it with the dash button. One player holds one of them. */
export class Cargo {
  readonly site: Site;
  holder: Seat | null = null;
  /** It is where it belongs. */
  done = false;
  /** Flight of a throw, 0..1; below 0 it lies on the ground. */
  private fly = -1;
  private from = new Vector3();
  private to = new Vector3();
  /** The last dry ground under it, so that it never ends up in a pool. */
  private safe = new Vector3();

  constructor(private ctx: Ctx, model: (typeof GOAL_IDS)[number], color: string, /** Metres it hovers over the ground. */ private hover: number) {
    this.site = new Site(ctx, model, CARGO.grab, color, 0.4);
  }
  /** On the ground, also while somebody carries it. */
  get pos(): Vector3 { return this.holder ? this.holder.ctx.player.pos : this.site.pos; }

  show(pos: Vector3) { this.safe.copy(pos); this.site.show(pos); }
  clear() { this.holder = null; this.done = false; this.fly = -1; this.site.hide(); }
  putDown(pos: Vector3 = this.safe) {
    if (this.holder) this.holder.ctx.player.carrying = false;
    this.holder = null;
    this.fly = -1;
    this.site.show(pos);
  }
  toss() {
    if (!this.holder) return;
    const { ctx, to } = this, { player } = this.holder.ctx, { distance } = CARGO.throw;
    player.carrying = false;
    this.holder = null;
    this.fly = 0;
    this.from.copy(player.pos);
    (player.vel.lengthSq() > 1 ? v.copy(player.vel) : v.copy(player.aim)).normalize();
    // not into a pool: rather shorter
    for (let d: number = distance; d > 1; d -= 1.5) {
      ctx.world.collide(pointAt(player.pos, v, d, ctx.world.radius, to), 0.6);
      if (!ctx.world.isHazard(to)) return void this.safe.copy(to);
    }
    to.copy(this.safe);
  }
  /** False while it flies. */
  update(dt: number): boolean {
    const { ctx } = this;
    if (this.fly >= 0) {
      if ((this.fly += dt / CARGO.throw.time) < 1) return false;
      this.putDown();
    } else if (this.holder) {
      const { player } = this.holder.ctx;
      if (!ctx.world.isHazard(player.pos)) this.safe.copy(player.pos);
      if (!player.alive) this.putDown();
    } else for (const s of ctx.seats) {
      const { player } = s.ctx;
      if (!player.alive || player.carrying || surfaceDistance(player.pos, this.site.pos, ctx.world.radius) > CARGO.grab) continue;
      this.holder = s;
      player.carrying = true;
      ctx.events.emit('cargo:taken', { pos: this.site.pos });
      break;
    }
    return true;
  }
  /** Before the site is drawn. `time` in seconds moves it up and down. */
  render(time: number) {
    const { site, fly, from, to } = this, held = this.holder?.ctx.player, root = site.model.parent!;
    site.ring = !held && fly < 0 && !this.done;
    if (held) { raise(held.pos, root.position, HOLD); orient(held.pos, held.aim, root.quaternion); }
    else if (fly >= 0) {
      const R = this.ctx.world.radius;
      directionTo(from, to, v);
      if (v.lengthSq() === 0) anyTangent(from, v);
      pointAt(from, v, surfaceDistance(from, to, R) * fly, R, at);
      raise(at, root.position, HOLD * (1 - fly) + Math.sin(fly * Math.PI) * CARGO.throw.height);
    }
    site.model.position.y = site.ring ? this.hover * (1 + Math.sin(time * 3) * 0.4) : 0;
  }
}
