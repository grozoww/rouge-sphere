import { Vector3 } from 'three';
import { surfaceDistance } from '../core/sphere';
import type { Ctx, MapMark } from '../core/types';
import { WAVES } from '../enemies/data';
import { GOAL_COLOR, SIGNS } from './data';
import { findRing, findSpot } from './places';
import type { Puzzle } from './puzzle';
import { Site } from './site';

interface Sign {
  site: Site;
  mark: MapMark & { hot: boolean };
  /** Stepped on in the right order. */
  lit: boolean;
  /** Somebody stands on it since before it counted: no mistake until they step off. Waiting on the right one is fine. */
  stale: boolean;
}

/** Four stones flash one after the other. Step on them in the same order; the rest of the order is shown again and again. */
export class Signs implements Puzzle {
  readonly sites: readonly Site[];
  done = 0;
  private signs: Sign[];
  private order: number[] = [];
  /** The order has been shown to the end at least once. */
  private seen = false;
  private showing = true;
  private clock = 0;
  private middle = new Vector3();
  /** Flashes of the running show so far. */
  private shown = 0;
  private time = 0;

  constructor(private ctx: Ctx) {
    this.signs = Array.from({ length: SIGNS.count }, (_, i) => {
      const site = new Site(ctx, 'goal_sign', SIGNS.radius, GOAL_COLOR.signs, 0.7);
      for (let k = 1; k <= SIGNS.count; k++) { const glyph = site.model.getObjectByName(`glyph_${k}`); if (glyph) glyph.visible = k === i + 1; }
      return { site, mark: { pos: site.pos, icon: 'sign', hot: false }, lit: false, stale: false };
    });
    this.sites = this.signs.map((s) => s.site);
  }
  get total() { return this.signs.length; }
  get progress() { return this.done / this.signs.length; }

  begin(home: Vector3) {
    const { ctx, signs } = this, middle = findSpot(ctx, home, SIGNS.start[0], SIGNS.start[1], 1.5);
    this.middle.copy(middle);
    findRing(ctx, middle, signs.length, SIGNS.spread, SIGNS.radius, SIGNS.jitter, SIGNS.apart).forEach((p, i) => signs[i]!.site.show(p));
    this.order = signs.map((_, i) => i);
    for (let i = this.order.length - 1; i > 0; i--) { const k = ctx.rng.int(0, i); [this.order[i], this.order[k]] = [this.order[k]!, this.order[i]!]; }
    this.show(SIGNS.delay);
    return signs.map((s) => s.site.pos);
  }
  clear() {
    this.done = 0;
    this.seen = false;
    for (const s of this.signs) { s.lit = s.stale = s.mark.hot = false; s.site.hide(); }
  }
  private show(delay: number) { this.showing = true; this.shown = 0; this.clock = -delay; }

  private play(dt: number) {
    const { ctx, signs, order } = this;
    this.clock += dt;
    for (const s of signs) s.mark.hot = false;
    if (this.showing && !ctx.seats.some(({ ctx: { player } }) => player.alive && surfaceDistance(player.pos, this.middle, ctx.world.radius) < SIGNS.watch)) { this.show(SIGNS.delay); return; }
    if (!this.showing) { if (this.clock > SIGNS.repeat) this.show(0); return; }
    if (this.clock < 0) return;
    const k = Math.floor(this.clock / SIGNS.flash), id = order[this.done + k];
    if (id === undefined) { this.showing = false; this.seen = true; this.clock = 0; return; }
    const sign = signs[id]!;
    // dark for a moment between two flashes
    sign.mark.hot = this.clock - k * SIGNS.flash < SIGNS.flash * 0.75;
    if (k < this.shown) return;
    this.shown = k + 1;
    ctx.events.emit('sign:flash', { pos: sign.site.pos, note: id });
  }

  update(dt: number) {
    const { ctx, signs } = this;
    this.play(dt);
    for (const [i, s] of signs.entries()) {
      if (s.lit) continue;
      const { site } = s, on = ctx.seats.some(({ ctx: { player } }) => player.alive && surfaceDistance(player.pos, site.pos, ctx.world.radius) < SIGNS.radius);
      if (!on) s.stale = false; else if (!this.seen) s.stale = true;
      const counts = on && this.seen && (!s.stale || this.order[this.done] === i);
      site.fill = Math.max(0, site.fill + (counts ? dt / SIGNS.time : -dt / SIGNS.time));
      if (site.fill < 1) continue;
      if (this.order[this.done] !== i) { this.fail(s); return false; }
      s.lit = true;
      site.fill = 1;
      this.done++;
      ctx.events.emit('sign:flash', { pos: site.pos, note: i });
      if (this.done === signs.length) return true;
      ctx.events.emit('goal:step', { goal: 'signs', pos: site.pos });
      // do not disturb a player who knows the way
      this.showing = false;
      this.clock = 0;
    }
    return false;
  }
  private fail(wrong: Sign) {
    const { ctx } = this, { planet } = ctx.world;
    for (const s of this.signs) { s.lit = false; s.site.fill = 0; }
    wrong.stale = true;
    this.done = 0;
    this.show(SIGNS.delay);
    for (let i = SIGNS.anger + ctx.seats.length; i > 0 && ctx.enemies.list.length < WAVES.addsAlive && !ctx.debug.noSpawns; i--) ctx.enemies.spawn(planet.swarm, undefined, { poor: true });
    ctx.events.emit('goal:step', { goal: 'signs', pos: wrong.site.pos, lost: true });
  }

  marks(_seat: unknown, out: MapMark[]) { for (const s of this.signs) if (!s.lit) out.push(s.mark); }
  render(dt: number) {
    this.time += dt;
    for (const [i, { site, lit, mark }] of this.signs.entries()) {
      site.power = mark.hot ? 2.6 : lit ? 1.3 : 0.22;
      site.beamPower = mark.hot ? 3.5 : lit ? 1 : 0.35;
      const glyph = site.model.getObjectByName(`glyph_${i + 1}`);
      if (!glyph) continue;
      glyph.rotation.y = this.time * (lit ? 2.5 : 0.7);
      glyph.scale.setScalar(glyph.scale.x + ((mark.hot ? 1.7 : 1) - glyph.scale.x) * (1 - Math.exp(-14 * dt)));
    }
  }
}
