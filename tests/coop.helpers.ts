import { makeGame } from './enemies.helpers';

/** Boss health for `players`, compared with a solo run. */
export function bossHpShare(players: number) {
  const hp = (n: number) => makeGame('mossara', 1, 0, n).ctx.enemies.spawn('boss_hive')!.maxHp;
  return hp(players) / hp(1);
}
