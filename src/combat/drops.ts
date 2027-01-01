import type { Ctx, DropSystem, EnemyId } from '../core/types';
import { Pickups } from './pickups';
import { LOOT } from './tuning';

/** Scrap per kill. */
const SCRAP: Record<EnemyId, number> = {
  grub: 1, spitter: 2, hopper: 2, brute: 6, dasher: 3, bomber: 2, shielder: 4, burrower: 3, broodmother: 7, floater: 3,
  boss_hive: 60, boss_magma: 80, boss_frost: 100,
  goblin: 1, snowman: 2, present: 2, yulecat: 3, wraith: 3, krampus: 5, icegolem: 6, boss_humbug: 80,
  mask: 3, sentinel: 5, totem: 4, boss_titan: 70,
  rat: 1, archer: 3, gargoyle: 4, knight: 6, boss_king: 110,
};
const ELITE_SCRAP = 4, PIECE = 4, MAX_PIECES = 14, LOW_HP = 0.35;
/** For chests, the pickup amount is the worst rarity inside, as an index in RARITIES. */
const ELITE_CHEST = 1;
export const BOSS_CHEST = 3;

export function createDrops(ctx: Ctx): DropSystem {
  const pickups = new Pickups(ctx, (kind, amount, pos, taker) => {
    if (kind === 'health') return taker.ctx.loot.gain(kind, amount);
    if (kind === 'chest') {
      ctx.vfx.ring(pos, 2.5, '#b678ff', 0.4);
      ctx.vfx.burst(pos, { color: '#ffd76a', count: 24, speed: 6 });
    }
    for (const s of ctx.seats) s.ctx.loot.gain(kind, amount, s !== taker);
  });
  /** The living player who needs health most. */
  const weakest = () => {
    let who = ctx.seats[0]!.ctx.player, share = 2;
    for (const { ctx: { player: p } } of ctx.seats) if (p.alive && p.hp / p.stats.maxHp < share) { share = p.hp / p.stats.maxHp; who = p; }
    return who;
  };

  const d: DropSystem = {
    drop(kind, pos, amount) {
      if (kind !== 'scrap') return pickups.drop(kind, pos, amount ?? (kind === 'chest' ? ELITE_CHEST : Math.round((weakest().stats.maxHp * LOOT.healthDrop) / 100)));
      let left = amount ?? 1;
      const pieces = Math.min(MAX_PIECES, Math.ceil(left / PIECE));
      for (let i = pieces; i > 0; i--) { const part = Math.ceil(left / i); pickups.drop('scrap', pos, part); left -= part; }
    },
    vacuum() { pickups.vacuum(); },
    reset() { pickups.clear(); },
    update(dt) { pickups.update(dt); },
    render(dt) { pickups.render(dt); },
  };

  ctx.events.on('enemy:killed', ({ enemy }) => {
    if (enemy.poor) return;
    d.drop('scrap', enemy.pos, SCRAP[enemy.type] * (enemy.elite ? ELITE_SCRAP : 1));
    if (enemy.boss) { d.drop('chest', enemy.pos, BOSS_CHEST); d.drop('health', enemy.pos); d.drop('health', enemy.pos); }
    else if (enemy.elite) d.drop('chest', enemy.pos, ELITE_CHEST);
    const p = weakest(), low = p.hp < p.stats.maxHp * LOW_HP;
    if (ctx.rng.chance(low ? LOOT.lowHpChance : LOOT.healthChance)) d.drop('health', enemy.pos);
  });
  ctx.events.on('wave:start', () => pickups.stopVacuum());
  ctx.events.on('state', ({ to }) => { if (to === 'reward' || to === 'planetclear' || to === 'victory') pickups.takeAll(); });
  return d;
}
