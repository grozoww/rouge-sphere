import { describe, expect, test } from 'vitest';
import { Load } from '../src/combat/feed';
import { WEAPON_DEFS } from '../src/combat/weaponDefs';
import { WEAPON_IDS, type WeaponFeed, type WeaponId } from '../src/core/types';
import { fakeCtx } from './combat.fake';

const kinds = (kind: WeaponFeed['kind']) => WEAPON_IDS.filter((id) => WEAPON_DEFS[id].feed.kind === kind);
/** One weapon in the hands, the trigger held, and a log of what happened. */
function holding(id: WeaponId) {
  const f = fakeCtx(), log: string[] = [], w = f.ctx.weapons;
  w.give(id, 'common', 0);
  if (w.slots[0]!.def.id !== id) w.give(id, 'common', 0);
  w.setActive(w.slots.findIndex((s) => s?.def.id === id));
  let shots = 0;
  f.ctx.events.on('weapon:fired', () => shots++);
  f.ctx.events.on('weapon:blocked', ({ feed }) => log.push(`${feed} blocked`));
  f.ctx.events.on('weapon:ready', () => log.push('ready'));
  f.input.fire = true;
  return { ...f, w, log, get shots() { return shots; }, get load() { return w.loads[w.active]!; } };
}

describe('weapon limits', () => {
  test.each(WEAPON_IDS)('%s needs pauses, but fires most of the time', (id) => {
    const f = holding(id), { fireRate } = WEAPON_DEFS[id];
    f.run(40);
    const share = f.shots / (40 * fireRate);
    expect(share).toBeGreaterThan(0.55);
    expect(share).toBeLessThan(0.82);
  });
  test.each([...kinds('heat'), ...kinds('clip')])('%s stops after its last shot and comes back', (id) => {
    const f = holding(id), { feed, fireRate } = WEAPON_DEFS[id];
    f.run((feed.shots - 0.5) / fireRate + 0.2);
    expect(f.shots).toBe(feed.shots);
    expect(f.log).toEqual([`${feed.kind} blocked`]);
    f.run(feed.kind === 'heat' ? feed.lock : feed.kind === 'clip' ? feed.reload : 0);
    expect(f.log[1]).toBe('ready');
    expect(f.shots).toBeGreaterThan(feed.shots);
  });
  test('to stop in time is better than to overheat', () => {
    for (const id of kinds('heat')) {
      const { feed } = WEAPON_DEFS[id], a = new Load(feed), b = new Load(feed);
      const rest = (l: Load) => { let t = 0; while (l.share > 0.001) { l.rest(0.01); t += 0.01; } return t; };
      for (let i = 1; i < feed.shots; i++) { a.spend(); b.spend(); }
      expect(b.spend()).toBe(true);
      expect(rest(b) - rest(a), id).toBeGreaterThan(0.3);
    }
  });
  test('R reloads early, a weapon on the back reloads by itself, and a swap breaks off a reload', () => {
    const f = holding('scatter');
    f.run(1);
    f.input.fire = false;
    const { left } = f.load;
    expect(left).toBeLessThan(6);
    f.pressed.add('KeyR'); f.run(1 / 60);
    expect(f.load.blocked).toBe(true);
    const back = f.w.active;
    f.w.setActive(1 - back); f.w.setActive(back);
    expect(f.load).toMatchObject({ blocked: false, left });
    f.w.setActive(1 - back);
    f.run(2.4);
    expect(f.w.loads[back]).toMatchObject({ blocked: false, left: 6 });
    f.pressed.add('KeyR'); f.w.setActive(back); f.run(1 / 60);
    expect(f.load.blocked).toBe(false);
  });
  test('fire rate shortens the pause too', () => {
    const shots = (rate: number) => { const f = holding('scatter'); f.ctx.player.stats.fireRate = rate; f.run(40); return f.shots; };
    const more = shots(1.5) / shots(1);
    expect(more).toBeGreaterThan(1.4);
    expect(more).toBeLessThan(1.6);
  });
  test('a new wave starts with full weapons, and the cheat needs no pauses', () => {
    const f = holding('launcher');
    f.run(3);
    f.ctx.events.emit('wave:start', { wave: 2, total: 6, boss: false });
    expect(f.load).toMatchObject({ blocked: false, left: 4 });
    (f.ctx.debug as { noCooldowns: boolean }).noCooldowns = true;
    f.run(5);
    expect(f.log.filter((x) => x === 'clip blocked').length).toBeLessThanOrEqual(1);
  });
});
