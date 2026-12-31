import type { Ctx, EnemySystem } from '../core/types';
import { EnemySim } from './sim';

export function createEnemies(ctx: Ctx): EnemySystem { return new EnemySim(ctx); }
export { createWaves } from './waves';
