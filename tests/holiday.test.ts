import { Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createDrops } from '../src/combat';
import { createSanta, SANTA } from '../src/combat/santa';
import { upgradeText } from '../src/combat/texts';
import { UPGRADE_DEFS } from '../src/combat/upgradeDefs';
import { Assets } from '../src/core/assets';
import { PLANETS, PLANET_ORDER, planetAfter, seasonalPlanets } from '../src/core/planets';
import { isWinter } from '../src/core/season';
import { pointAt, surfaceDistance } from '../src/core/sphere';
import { WEAPON_IDS } from '../src/core/types';
import { LANGS, setLanguage, t } from '../src/i18n';
import { makeGame } from './enemies.helpers';

describe('season', () => {
  it.each([
    [new Date(2026, 10, 30, 23, 59), false], [new Date(2026, 11, 1), true], [new Date(2026, 11, 31), true], [new Date(2027, 0, 15), true],
    [new Date(2027, 1, 28, 23, 59), true], [new Date(2028, 1, 29, 23, 59), true], [new Date(2027, 2, 1), false], [new Date(2027, 6, 1), false],
  ])('%s', (date, open) => {
    expect(isWinter(date)).toBe(open);
    expect(seasonalPlanets(date)).toEqual(open ? ['yulheim'] : []);
  });
  it('the holiday planet is not a step of the campaign', () => {
    expect(PLANET_ORDER).not.toContain('yulheim');
    expect(planetAfter('mossara')).toBe('ruinara');
    expect(planetAfter('ruinara')).toBe('cindral');
    expect(planetAfter('glacius')).toBe('arkholm');
    expect(planetAfter('arkholm')).toBeUndefined();
    expect(planetAfter('yulheim')).toBeUndefined();
  });
});

describe('arsenal', () => {
  it('every weapon belongs to the campaign or to the holiday, never to both', () => {
    const campaign = PLANETS.mossara.weapons, holiday = PLANETS.yulheim.weapons;
    expect([...campaign, ...holiday].sort()).toEqual([...WEAPON_IDS].sort());
  });
  it('cards name only weapons that can be found on the planet', () => {
    for (const lang of LANGS) {
      setLanguage(lang);
      for (const { weapons } of [PLANETS.mossara, PLANETS.yulheim]) {
        const others = WEAPON_IDS.filter((id) => !weapons.includes(id)).map((id) => t.weapons[id].name);
        for (const card of UPGRADE_DEFS) for (const name of others) expect(upgradeText(card, weapons), `${lang} ${card.id}`).not.toContain(name);
      }
    }
    setLanguage('en');
  });
});

function flight(planet: 'mossara' | 'yulheim', seed: number, players = 1) {
  const g = makeGame(planet, seed, 40, players), drops: { kind: string; pos: Vector3 }[] = [], calls: boolean[] = [];
  Object.assign(g.ctx, { drops: { drop: (kind: string, pos: Vector3) => drops.push({ kind, pos: pos.clone() }) }, assets: { get: () => new Object3D() } });
  g.ctx.events.on('santa', ({ first }) => calls.push(first));
  const santa = createSanta(g.ctx);
  const run = (seconds: number, each?: () => void) => { for (let i = Math.round(seconds * 60); i > 0; i--) { santa.update!(1 / 60); santa.render?.(1 / 60); each?.(); } };
  return { ...g, santa, drops, calls, run };
}

describe('Santa', () => {
  it('stays away from the campaign planets', () => {
    const g = flight('mossara', 1);
    g.run(120);
    expect(g.calls).toEqual([]);
  });
  it('comes again and again, and what he drops lands near a player', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const g = flight('yulheim', seed);
      g.run(SANTA.first + 6);
      expect(g.calls).toEqual([true]);
      expect(g.drops.length).toBe(SANTA.drops.length - 3);
      expect(g.drops.some((d) => d.kind === 'health')).toBe(true);
      for (const d of g.drops) expect(surfaceDistance(d.pos, g.player.pos, g.def.radius)).toBeLessThan(20);
      g.run(60);
      expect(g.calls.slice(0, 2)).toEqual([true, false]);
    }
  });
  it('his chests can really be opened', () => {
    let chests = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = flight('yulheim', seed);
      g.ctx.game = { state: 'playing' } as typeof g.ctx.game;
      Object.assign(g.player, { stats: { maxHp: 100, pickupRadius: 0 } });
      Object.assign(g.ctx, { assets: new Assets(), loot: { gain: (kind: string) => { if (kind === 'chest') chests++; } } });
      const asked: string[] = [], real = createDrops(g.ctx), { drop } = real;
      real.drop = (kind, pos, amount) => { asked.push(kind); drop(kind, pos, amount); };
      g.ctx.drops = real;
      g.run(SANTA.first + 6);
      const before = chests;
      g.ctx.events.emit('state', { from: 'playing', to: 'reward' });
      expect(chests - before, `seed ${seed}`).toBe(asked.filter((k) => k === 'chest').length);
    }
    expect(chests).toBeGreaterThan(0);
  });
  it('his bombs hurt monsters and never players', () => {
    let hurt = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const g = flight('yulheim', seed);
      g.ctx.debug.freezeEnemies = true;
      const pack = Array.from({ length: 8 }, (_, i) => g.ctx.enemies.spawn('icegolem', pointAt(g.player.pos, new Vector3(Math.cos(i), 0, Math.sin(i)), 5, g.def.radius)));
      g.step(2);
      g.run(SANTA.first + 6);
      hurt += pack.filter((e) => e.hp < e.maxHp).length;
      expect(g.hits).toEqual([]);
    }
    expect(hurt).toBeGreaterThan(6);
  });
  it('a new game starts with a full wait', () => {
    const g = flight('yulheim', 3);
    g.run(SANTA.first + 1);
    g.santa.reset!();
    g.run(SANTA.first - 1);
    expect(g.calls).toEqual([true]);
    g.run(2);
    expect(g.calls).toEqual([true, true]);
  });
});

describe('holiday monsters', () => {
  const near = (g: ReturnType<typeof makeGame>, dist: number) => pointAt(g.player.pos, new Vector3(0, 0, 1), dist, g.def.radius);
  it('a present lies still until somebody comes close', () => {
    const g = makeGame('yulheim', 1, 0), far = g.ctx.enemies.spawn('present', near(g, 16)), close = g.ctx.enemies.spawn('present', near(g, 6.5)), from = far.pos.clone();
    g.step(3);
    expect(surfaceDistance(far.pos, from, g.def.radius)).toBeLessThan(0.2);
    expect(close.hp <= 0 || surfaceDistance(close.pos, g.player.pos, g.def.radius) < 4).toBe(true);
    g.step(6);
    expect(surfaceDistance(far.pos, from, g.def.radius)).toBeGreaterThan(1);
  });
  it('snowmen and wraiths chill', () => {
    for (const type of ['snowman', 'wraith'] as const) {
      const g = makeGame('yulheim', 2, 0);
      g.ctx.enemies.spawn(type, near(g, 8));
      g.step(6);
      expect(g.shots.length, type).toBeGreaterThan(1);
      for (const s of g.shots) expect(s.status, type).toBe('freeze');
    }
  });
  it('a hurt Krampus charges twice in a row', () => {
    const charges = (share: number) => {
      const g = makeGame('yulheim', 5, 0), e = g.ctx.enemies.spawn('krampus', near(g, 9)) as unknown as { hp: number; maxHp: number; state: string };
      e.hp = e.maxHp * share;
      let n = 0, last = '';
      g.step(5, () => { if (e.state === 'wind' && last !== 'wind') n++; last = e.state; });
      return n;
    };
    expect(charges(0.4)).toBeGreaterThan(charges(1));
  });
  it('the sack of Baron Humbug holds goblins and presents, up to a limit', () => {
    const g = makeGame('yulheim', 4, 0), seen = new Set<string>();
    g.ctx.events.on('enemy:spawned', ({ enemy }) => seen.add(enemy.type));
    g.ctx.enemies.spawn('boss_humbug', near(g, 10));
    let most = 0;
    g.step(60, () => { most = Math.max(most, g.ctx.enemies.list.length); });
    expect([...seen].sort()).toEqual(['boss_humbug', 'goblin', 'present']);
    expect(most).toBeGreaterThan(4);
    expect(most).toBeLessThan(25);
  });
});
