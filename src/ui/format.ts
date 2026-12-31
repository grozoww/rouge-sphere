import type { GearItem, RewardChoice, StatKey, StatMod, WeaponInstance } from '../core/types';

/**
 * number: plain count, percent: 0..1 shown as %, factor: multiplier with base 1 shown as %,
 * the rest are plain numbers with a unit.
 */
type Kind = 'number' | 'percent' | 'factor' | 'extra' | 'perSecond' | 'speed' | 'metres' | 'seconds';
interface StatInfo { label: string; kind: Kind; lowerIsBetter?: boolean }

export const STAT_INFO: Record<StatKey, StatInfo> = {
  maxHp: { label: 'Max health', kind: 'number' },
  regen: { label: 'Regeneration', kind: 'perSecond' },
  armor: { label: 'Armor', kind: 'percent' },
  moveSpeed: { label: 'Move speed', kind: 'speed' },
  dashCooldown: { label: 'Dash cooldown', kind: 'seconds', lowerIsBetter: true },
  damage: { label: 'Damage', kind: 'factor' },
  fireRate: { label: 'Fire rate', kind: 'factor' },
  critChance: { label: 'Crit chance', kind: 'percent' },
  critDamage: { label: 'Crit damage', kind: 'factor' },
  projectileCount: { label: 'Extra shots', kind: 'extra' },
  pierce: { label: 'Pierce', kind: 'extra' },
  projectileSpeed: { label: 'Shot speed', kind: 'factor' },
  area: { label: 'Blast area', kind: 'factor' },
  lifesteal: { label: 'Lifesteal', kind: 'percent' },
  pickupRadius: { label: 'Pickup range', kind: 'metres' },
  scrapGain: { label: 'Scrap gain', kind: 'factor' },
  luck: { label: 'Luck', kind: 'factor' },
};
export const STAT_ORDER = Object.keys(STAT_INFO) as StatKey[];

/** At most `digits` decimals, no trailing zeros. */
export function trim(n: number, digits = 1): string {
  const s = String(Number(n.toFixed(digits)));
  return s === '-0' ? '0' : s;
}
const UNIT: Partial<Record<Kind, string>> = { perSecond: '/s', speed: ' m/s', metres: ' m', seconds: ' s' };
const isRatio = (k: Kind) => k === 'percent' || k === 'factor';

export function formatStat(stat: StatKey, value: number): string {
  const { kind } = STAT_INFO[stat];
  if (isRatio(kind)) return `${trim(value * 100)}%`;
  if (kind === 'extra') return value > 0 ? `+${trim(value)}` : trim(value);
  return trim(value, kind === 'number' ? 0 : kind === 'seconds' ? 2 : 1) + (UNIT[kind] ?? '');
}

const signed = (n: number, digits: number) => (n > 0 ? '+' : '') + trim(n, digits);

function formatAdd(stat: StatKey, add: number): string {
  const { kind } = STAT_INFO[stat];
  return isRatio(kind) ? `${signed(add * 100, 1)}%` : signed(add, 2) + (UNIT[kind] ?? '');
}
/** A multiplier on a stat that is itself a % is written as x1.15, or it would read as added points. */
function formatMul(stat: StatKey, mul: number): string {
  return STAT_INFO[stat].kind === 'percent' ? `×${trim(1 + mul, 2)}` : `${signed(mul * 100, 1)}%`;
}

export interface StatLine { stat: StatKey; label: string; text: string; good: boolean }
const isGood = (stat: StatKey, delta: number) => (STAT_INFO[stat].lowerIsBetter ? delta < 0 : delta > 0);

/** Sums mods per stat, in the order of the stat list. */
function totals(mods: readonly StatMod[]): Map<StatKey, { add: number; mul: number }> {
  const sum = new Map<StatKey, { add: number; mul: number }>();
  for (const m of mods) {
    const t = sum.get(m.stat) ?? { add: 0, mul: 0 };
    t.add += m.add ?? 0;
    t.mul += m.mul ?? 0;
    sum.set(m.stat, t);
  }
  return sum;
}
function lines(sum: Map<StatKey, { add: number; mul: number }>): StatLine[] {
  const out: StatLine[] = [];
  for (const stat of STAT_ORDER) {
    const t = sum.get(stat);
    if (!t) continue;
    const { label } = STAT_INFO[stat];
    if (Math.abs(t.add) > 1e-6) out.push({ stat, label, text: formatAdd(stat, t.add), good: isGood(stat, t.add) });
    if (Math.abs(t.mul) > 1e-6) out.push({ stat, label, text: formatMul(stat, t.mul), good: isGood(stat, t.mul) });
  }
  return out;
}

export const modLines = (mods: readonly StatMod[]): StatLine[] => lines(totals(mods));

/** What changes if `next` replaces `current` in its slot. Equal stats are left out. */
export function compareGear(next: Pick<GearItem, 'mods'>, current: Pick<GearItem, 'mods'> | null): StatLine[] {
  const sum = totals(next.mods);
  for (const [stat, t] of totals(current?.mods ?? [])) {
    const n = sum.get(stat) ?? { add: 0, mul: 0 };
    sum.set(stat, { add: n.add - t.add, mul: n.mul - t.mul });
  }
  return lines(sum);
}

/** Keeps a number and its unit on one line: "2.8 m". */
export const glueUnits = (text: string) => text.replace(/(\d) (m|s)\b/g, '$1\u00a0$2');

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds)), m = Math.floor(s / 60), hours = Math.floor(m / 60);
  const ss = String(s % 60).padStart(2, '0');
  return hours ? `${hours}:${String(m % 60).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
/** 950, 12.3k, 4.1M */
export function formatBig(n: number): string {
  const r = Math.round(n);
  if (r < 10000) return String(r);
  return r < 999950 ? `${trim(r / 1000)}k` : `${trim(r / 1e6)}M`;
}
/** A hit never reads as 0. */
export const formatHit = (n: number) => formatBig(Math.max(1, n));

/** A weapon card needs a slot to replace only when it is a new gun and every slot is taken. */
export function needsSlot(choice: RewardChoice, slots: readonly (WeaponInstance | null)[]): boolean {
  return choice.kind === 'weapon' && !choice.owned && slots.every((s) => s !== null);
}
