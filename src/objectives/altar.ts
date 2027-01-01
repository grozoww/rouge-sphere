import { randomSeat } from '../core/coop';
import { surfaceDistance } from '../core/sphere';
import type { Altar, AltarKind, Ctx, EnemyId, Seat } from '../core/types';
import { openRoster } from '../enemies/data';
import { ALTAR, ALTAR_KINDS, GOAL_CHEST, OFFERS } from './data';
import { findPlace } from './places';
import { Site } from './site';
import type { Vector3 } from 'three';

/** These would not fight a duel: one hides behind its children, the others blow themselves up. */
const NO_DUEL: ReadonlySet<EnemyId> = new Set(['broodmother', 'bomber', 'present']);

/** One offer per wave, somewhere on the map. Standing in the circle accepts it. */
export class AltarSite implements Altar {
  kind: AltarKind = 'blood';
  open = false;
  private site: Site;
  private spin = 0;

  constructor(private ctx: Ctx) { this.site = new Site(ctx, 'goal_altar', ALTAR.radius, OFFERS.blood.color); }
  get pos() { return this.site.pos; }

  price({ ctx }: Seat) {
    if (this.kind === 'blood') return Math.ceil(ctx.player.stats.maxHp * OFFERS.blood.health);
    return this.kind === 'trade' ? OFFERS.trade.scrap + OFFERS.trade.perWave * ctx.waves.wave : 0;
  }
  canPay(seat: Seat) {
    const { player, loot } = seat.ctx;
    return this.kind === 'blood' ? player.hp > this.price(seat) : this.kind !== 'trade' || loot.scrap >= this.price(seat);
  }

  /** `keep`: places of the goal, the altar stays away from them. */
  place(keep: readonly Vector3[], kind: AltarKind = this.ctx.rng.pick(ALTAR_KINDS)) {
    this.kind = kind;
    this.site.show(findPlace(this.ctx, randomSeat(this.ctx).ctx.player.pos, ALTAR.min, ALTAR.max, 2.2, keep, ALTAR.apart));
    this.site.paint(OFFERS[kind].color, true);
    this.open = true;
  }
  close() { this.open = false; this.site.hide(); }

  update(dt: number) {
    if (!this.open) return;
    let payer: Seat | null = null;
    for (const s of this.ctx.seats) {
      const { player } = s.ctx;
      if (player.alive && surfaceDistance(player.pos, this.pos, this.ctx.world.radius) < ALTAR.radius && this.canPay(s)) { payer = s; break; }
    }
    this.site.fill = Math.max(0, this.site.fill + (payer ? dt / ALTAR.time : -dt / ALTAR.fade));
    if (payer && this.site.fill >= 1) this.accept(payer);
  }

  private accept(seat: Seat) {
    const { ctx, kind } = this, { player, loot } = seat.ctx, price = this.price(seat), pos = this.pos.clone();
    this.close();
    if (kind === 'blood') player.hp -= price;
    if (kind === 'trade') loot.scrap -= price;
    if (kind === 'blood' || kind === 'trade') ctx.drops.drop('chest', pos, GOAL_CHEST);
    if (kind === 'duel') {
      const { planet } = ctx.world, open = planet.roster.slice(0, openRoster(planet.roster.length, ctx.waves.wave, planet.waves));
      const fighters = open.filter((t) => t !== planet.swarm && !NO_DUEL.has(t));
      for (let i = OFFERS.duel.elites + ctx.seats.length - 1; i > 0; i--) ctx.enemies.spawn(ctx.rng.pick(fighters), undefined, { elite: true });
    }
    if (kind === 'greed') {
      ctx.waves.swell(OFFERS.greed.crowd);
      for (const s of ctx.seats) s.ctx.loot.picks += OFFERS.greed.cards;
    }
    ctx.events.emit('altar:used', { altar: kind, pos });
  }

  render(dt: number) {
    this.spin += dt;
    const orb = this.site.model.getObjectByName('orb');
    if (orb) orb.rotation.y = this.spin * 1.6;
    this.site.render(dt);
  }
}
