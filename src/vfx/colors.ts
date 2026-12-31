import type { EnemyId } from '../core/types';

/** Splash colours of a dying enemy: [body fluid, bright accent]. */
export const GORE: Record<EnemyId, readonly [string, string]> = {
  grub: ['#a23cc8', '#f08cff'], spitter: ['#7fd01e', '#e8ff6a'], hopper: ['#ff6a2a', '#ffd23c'], brute: ['#c02848', '#ff8a5a'],
  dasher: ['#e02840', '#ffb0a0'], bomber: ['#ff8a1a', '#fff08a'], shielder: ['#2a78e8', '#9ae8ff'], burrower: ['#b88038', '#ffd890'],
  broodmother: ['#c83ca0', '#ffb4e8'], floater: ['#6a4cf0', '#c8b4ff'],
  boss_hive: ['#a0e020', '#fff07a'], boss_magma: ['#ff4a10', '#ffe08a'], boss_frost: ['#4ab8ff', '#e8fcff'],
};
