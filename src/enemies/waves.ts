import { Vector3 } from 'three';
import { randomSeat } from '../core/coop';
import { pointAt, randomAround } from '../core/sphere';
import type { BossId, Ctx, Enemy, EnemyId, PlanetDef, WaveSystem } from '../core/types';
import { DEFS, TEAM, WAVES, WAVE_LIMIT, budgetFor, crowdFor, eliteChance, openRoster, swarmFor, teamScale } from './data';
import type { EnemySim } from './sim';

export interface Order { type: EnemyId; elite: boolean; poor?: boolean }

/** Spends the wave budget, then adds the swarm. The newest type is favoured, so each wave has its own face. */
export function planWave(ctx: Pick<Ctx, 'rng'>, planet: Pick<PlanetDef, 'id' | 'roster' | 'difficulty' | 'swarm'>, wave: number, total: number, players = 1): Order[][] {
  const team = teamScale(players, TEAM.count);
  const { rng } = ctx, open = planet.roster.slice(0, openRoster(planet.roster.length, wave, total)), newest = open[open.length - 1]!;
  const bought = new Map<EnemyId, number>(), orders: Order[] = [];
  let budget = budgetFor(planet.id, wave, total) * team;
  const buy = (type: EnemyId) => {
    const elite = rng.chance(eliteChance(wave, planet.difficulty));
    orders.push({ type, elite });
    bought.set(type, (bought.get(type) ?? 0) + 1);
    budget -= DEFS[type].cost * (elite ? 2 : 1);
  };
  buy(newest);
  for (;;) {
    const can = open.filter((t) => DEFS[t].cost <= budget && (bought.get(t) ?? 0) < (WAVE_LIMIT[t as Exclude<EnemyId, BossId>] ?? 99) * team);
    if (!can.length) break;
    buy(rng.weighted(can, (t) => DEFS[t].weight * (t === newest ? 1.8 : 1)));
  }
  const hoppers = planet.roster.includes('hopper') && wave > 1;
  for (let i = Math.round(swarmFor(planet.id, wave, total) * team); i > 0; i--) orders.push({ type: hoppers && rng.chance(WAVES.swarmHoppers) ? 'hopper' : planet.swarm, elite: false });
  // cheap ones first in every group, spread evenly over the groups
  const count = wave >= total ? WAVES.bossGroups : Math.ceil(orders.length / (crowdFor(planet.id, wave) * team * WAVES.groupShare));
  const groups: Order[][] = Array.from({ length: Math.min(count, orders.length) }, () => []);
  orders.sort((a, b) => DEFS[a.type].cost - DEFS[b.type].cost).forEach((o, i) => groups[i % groups.length]!.push(o));
  return groups;
}

/** A group on top of the plan. `poor`: it drops nothing. */
function extraGroup({ rng }: Pick<Ctx, 'rng'>, planet: PlanetDef, wave: number, count: number, poor: boolean, fury = 0): Order[] {
  // mothers would fill the map without an end
  const open = planet.roster.slice(0, openRoster(planet.roster.length, wave, planet.waves)).filter((t) => t !== 'broodmother');
  return Array.from({ length: Math.max(1, Math.round(count)) }, () => ({
    type: rng.chance(WAVES.extraRoster + (WAVES.fury.roster - WAVES.extraRoster) * fury) ? rng.weighted(open, (t) => DEFS[t].weight) : planet.swarm,
    elite: fury > 0 && rng.chance(WAVES.fury.elites * fury), poor,
  }));
}

/**
 * `remaining` = everything alive + everything queued. Enemies that are born during a wave (broodmother, bosses, debug)
 * belong to it: they raise `size` when they appear, so `size - remaining` is always the number of kills.
 */
export function createWaves(ctx: Ctx): WaveSystem {
  const enemies = () => ctx.enemies as EnemySim;
  const anchor = new Vector3(), spot = new Vector3();
  let wave = 0, size = 0, running = false, ordering = false;
  let groups: Order[][] = [], active: Order[] = [], queued = 0;
  let spawnT = 0, groupT = 0, crowd = 0, pressure = 0, fury = 0, boss: Enemy | null = null, bossT = -1;
  let alive = 0, sinceSpawn = 0;

  const countAlive = () => { let n = 0; for (const e of ctx.enemies.list) if (e.alive) n++; return n; };
  ctx.events.on('enemy:spawned', () => { if (running && !ordering) size++; });

  function clearQueue() { groups = []; active = []; queued = 0; bossT = -1; }
  function add(group: Order[]) { groups.push(group); queued += group.length; size += group.length; }
  function spawn(type: EnemyId, pos: Vector3, elite: boolean, poor = false) {
    ordering = true;
    const e = ctx.enemies.spawn(type, pos, { elite, poor });
    ordering = false;
    queued--;
    alive++;
    sinceSpawn = 0;
    return e;
  }
  /** Near the group's anchor, but never closer to a player than the minimum. */
  function place(radius: number) {
    const sim = enemies(), R = ctx.world.radius;
    for (let i = 0; i < 14; i++) {
      randomAround(ctx.rng, anchor, 0, 3 + i * 0.3, R, spot);
      const d = sim.distance(spot);
      if (d >= WAVES.minDist && d <= WAVES.maxDist && sim.isFree(spot, radius) && sim.reachable(spot)) return spot;
    }
    return sim.freeSpot(spot, WAVES.minDist + 0.5, WAVES.maxDist - 0.5, radius);
  }
  function nextGroup() {
    active = groups.shift()!;
    groupT = 0;
    spawnT = 0;
    // ahead of a running player more often than behind
    const { pos, vel: dir } = randomSeat(ctx).ctx.player;
    if (dir.lengthSq() > 1 && ctx.rng.chance(0.5) && enemies().reachable(pointAt(pos, dir, 19, ctx.world.radius, anchor))) return;
    for (let i = 0; i < 12; i++) if (enemies().reachable(randomAround(ctx.rng, pos, 16, 21, ctx.world.radius, anchor))) return;
  }

  return {
    get wave() { return wave; },
    get total() { return ctx.world.planet.waves; },
    get size() { return size; },
    get remaining() { return running ? countAlive() + queued : 0; },
    get boss() { return boss?.alive ? boss : null; },
    get pressure() { return pressure; },
    set pressure(v) { pressure = v; },
    get fury() { return fury; },
    set fury(v) { fury = v; },

    start(n) {
      enemies().measure();
      const planet = ctx.world.planet, isBoss = n >= planet.waves;
      wave = n;
      boss = null;
      clearQueue();
      groups = planWave(ctx, planet, n, planet.waves, ctx.seats.length);
      active = [];
      for (const g of groups) queued += g.length;
      if (isBoss) { queued++; bossT = WAVES.bossDelay; }
      size = queued + countAlive();
      groupT = WAVES.groupTimeout;
      crowd = crowdFor(planet.id, n) * teamScale(ctx.seats.length, TEAM.count);
      running = true;
      pressure = fury = 0;
      enemies().hunt = false;
      ctx.events.emit('wave:start', { wave: n, total: planet.waves, boss: isBoss });
    },
    swell(share) {
      if (!running) return;
      const group = crowd * WAVES.groupShare;
      for (let left = size * share; left > 0; left -= group) add(extraGroup(ctx, ctx.world.planet, wave, Math.min(left, group), false));
      crowd *= 1 + share;
    },
    skip() {
      if (!running) return;
      clearQueue();
      ctx.enemies.killAll();
      // the death of a boss calls the ship
      pressure = fury = 0;
    },
    reset() { wave = size = pressure = fury = 0; running = false; boss = null; clearQueue(); },

    update(dt) {
      if (!running) return;
      alive = countAlive();
      if (boss && !boss.alive) { boss = null; clearQueue(); }
      const limit = crowd * (pressure || 1);
      if (pressure > 0 && !groups.length && !active.length) add(extraGroup(ctx, ctx.world.planet, wave, limit * WAVES.groupShare * (1 - WAVES.fury.split * fury), true, fury));
      if (alive + queued === 0) {
        running = false;
        ctx.events.emit('wave:cleared', { wave, total: ctx.world.planet.waves });
        return;
      }
      enemies().hunt = queued === 0 && !boss && !pressure && (alive <= WAVES.hunters || sinceSpawn > WAVES.huntAfter);
      if (ctx.debug.noSpawns) return;
      groupT += dt;
      sinceSpawn += dt;
      spawnT -= dt;
      if (bossT >= 0 && (bossT -= dt) < 0) {
        bossT = -1;
        const type = ctx.world.planet.boss;
        boss = spawn(type, enemies().freeSpot(spot, 15, 18, 1.5), false);
        // adds arrive once the fight has started
        groupT = 0;
      }
      if (!active.length && groups.length && bossT < 0) {
        const next = groups[0]!.length, room = fury ? alive + next * (1 - fury) < limit : alive + next <= limit, late = groupT >= WAVES.groupTimeout * (boss ? 1.3 : 1);
        if (late ? alive < limit * WAVES.overflow : !boss && room && groupT >= WAVES.groupGap * (1 - WAVES.fury.haste * fury)) nextGroup();
      }
      const most = pressure ? Math.min(WAVES.maxAlive, crowd * Math.max(WAVES.goalCrowd, pressure)) : WAVES.maxAlive;
      while (active.length && spawnT <= 0 && alive < most) {
        const o = active.shift()!;
        spawn(o.type, place(DEFS[o.type].radius), o.elite, o.poor);
        spawnT += WAVES.spawnGap;
      }
      if (spawnT < 0) spawnT = 0;
    },
  };
}
