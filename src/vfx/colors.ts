import type { EnemyId } from '../core/types';

/** Splash colours of a dying enemy: [body fluid, bright accent]. */
export const GORE: Record<EnemyId, readonly [string, string]> = {
  grub: ['#a23cc8', '#f08cff'], spitter: ['#7fd01e', '#e8ff6a'], hopper: ['#ff6a2a', '#ffd23c'], brute: ['#c02848', '#ff8a5a'],
  dasher: ['#e02840', '#ffb0a0'], bomber: ['#ff8a1a', '#fff08a'], shielder: ['#2a78e8', '#9ae8ff'], burrower: ['#b88038', '#ffd890'],
  broodmother: ['#c83ca0', '#ffb4e8'], floater: ['#6a4cf0', '#c8b4ff'],
  boss_hive: ['#a0e020', '#fff07a'], boss_magma: ['#ff4a10', '#ffe08a'], boss_frost: ['#4ab8ff', '#e8fcff'],
  goblin: ['#8a4a2a', '#ffb060'], snowman: ['#dfe9ff', '#ff8a3a'], present: ['#e02838', '#ffd24a'], yulecat: ['#3a3450', '#ffd24a'],
  wraith: ['#8a70e8', '#e0d4ff'], krampus: ['#a01824', '#ff7a4a'], icegolem: ['#6ab4ff', '#f0fbff'], boss_humbug: ['#8a3cc8', '#ffd24a'],
  mask: ['#b8742c', '#5affc8'], sentinel: ['#8a8672', '#35ffd0'], totem: ['#2f8a78', '#ffb45a'], boss_titan: ['#8a8672', '#ff9a4a'],
  rat: ['#4a4460', '#c8a0ff'], archer: ['#d8d0b0', '#ff8a98'], gargoyle: ['#6a7189', '#c8a0ff'], knight: ['#8d97b0', '#ff7a88'], boss_king: ['#8d97b0', '#ffe49a'],
};
