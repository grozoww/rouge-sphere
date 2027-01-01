import { num, t } from '../i18n';
import type { GearItem, RewardChoice, StatKey, StatMod, WeaponInstance } from '../core/types';

/**
 * number: plain count, percent: 0..1 shown as %, factor: multiplier with base 1 shown as %,
 * the rest are plain numbers with a unit.
 */
type Kind = 'number' | 'percent' | 'factor' | 'extra' | 'perSecond' | 'speed' | 'metres' | 'seconds';
interface StatInfo { kind: Kind; lowerIsBetter?: boolean }

export const STAT_INFO: Record<StatKey, StatInfo> = {
  maxHp: { kind: 'number' },
  regen: { kind: 'perSecond' },
  armor: { kind: 'percent' },
  moveSpeed: { kind: 'speed' },
  dashCooldown: { kind: 'seconds', lowerIsBetter: true },
  damage: { kind: 'factor' },
  fireRate: { kind: 'factor' },
  critChance: { kind: 'percent' },
  critDamage: { kind: 'factor' },
  projectileCount: { kind: 'extra' },
  pierce: { kind: 'extra' },
  projectileSpeed: { kind: 'factor' },
  area: { kind: 'factor' },
  lifesteal: { kind: 'percent' },
  pickupRadius: { kind: 'metres' },
  scrapGain: { kind: 'factor' },
  luck: { kind: 'factor' },
};
export const STAT_ORDER = Object.keys(STAT_INFO) as StatKey[];

const unit = (k: Kind) => (k in t.units ? t.units[k as keyof typeof t.units] : '');
const isRatio = (k: Kind) => k === 'percent' || k === 'factor';

export function formatStat(stat: StatKey, value: number): string {
  const { kind } = STAT_INFO[stat];
  if (isRatio(kind)) return `${num(value * 100)}%`;
  if (kind === 'extra') return value > 0 ? `+${num(value)}` : num(value);
  return num(value, kind === 'number' ? 0 : kind === 'seconds' ? 2 : 1) + unit(kind);
}

const signed = (n: number, digits: number) => (n > 0 ? '+' : '') + num(n, digits);

function formatAdd(stat: StatKey, add: number): string {
  const { kind } = STAT_INFO[stat];
  return isRatio(kind) ? `${signed(add * 100, 1)}%` : signed(add, 2) + unit(kind);
}
/** A multiplier on a stat that is itself a % is written as x1.15, or it would read as added points. */
function formatMul(stat: StatKey, mul: number): string {
  return STAT_INFO[stat].kind === 'percent' ? `×${num(1 + mul, 2)}` : `${signed(mul * 100, 1)}%`;
}

export interface StatLine { stat: StatKey; label: string; text: string; good: boolean }
const isGood = (stat: StatKey, delta: number) => (STAT_INFO[stat].lowerIsBetter ? delta < 0 : delta > 0);

/** Sums mods per stat, in the order of the stat list. */
function totals(mods: readonly StatMod[]): Map<StatKey, { add: number; mul: number }> {
  const sum = new Map<StatKey, { add: number; mul: number }>();
  for (const m of mods) {
    const s = sum.get(m.stat) ?? { add: 0, mul: 0 };
    s.add += m.add ?? 0;
    s.mul += m.mul ?? 0;
    sum.set(m.stat, s);
  }
  return sum;
}
function lines(sum: Map<StatKey, { add: number; mul: number }>): StatLine[] {
  const out: StatLine[] = [];
  for (const stat of STAT_ORDER) {
    const m = sum.get(stat);
    if (!m) continue;
    const label = t.stats[stat];
    if (Math.abs(m.add) > 1e-6) out.push({ stat, label, text: formatAdd(stat, m.add), good: isGood(stat, m.add) });
    if (Math.abs(m.mul) > 1e-6) out.push({ stat, label, text: formatMul(stat, m.mul), good: isGood(stat, m.mul) });
  }
  return out;
}

export const modLines = (mods: readonly StatMod[]): StatLine[] => lines(totals(mods));

/** What changes if `next` replaces `current` in its slot. Equal stats are left out. */
export function compareGear(next: Pick<GearItem, 'mods'>, current: Pick<GearItem, 'mods'> | null): StatLine[] {
  const sum = totals(next.mods);
  for (const [stat, old] of totals(current?.mods ?? [])) {
    const n = sum.get(stat) ?? { add: 0, mul: 0 };
    sum.set(stat, { add: n.add - old.add, mul: n.mul - old.mul });
  }
  return lines(sum);
}

/** Keeps a number and its unit on one line: "2.8 m". */
export const glueUnits = (text: string) => text.replace(/(\d) (m|s|м|с)(?!\p{L})/gu, '$1\u00a0$2');

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds)), m = Math.floor(s / 60), hours = Math.floor(m / 60);
  const ss = String(s % 60).padStart(2, '0');
  return hours ? `${hours}:${String(m % 60).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
/** 950, 12.3k, 4.1M */
export function formatBig(n: number): string {
  const r = Math.round(n);
  if (r < 10000) return String(r);
  return r < 999950 ? `${num(r / 1000)}k` : `${num(r / 1e6)}M`;
}
/** A hit never reads as 0. */
export const formatHit = (n: number) => formatBig(Math.max(1, n));

/** A weapon card needs a slot to replace only when it is a new gun and every slot is taken. */
export function needsSlot(choice: RewardChoice, slots: readonly (WeaponInstance | null)[]): boolean {
  return choice.kind === 'weapon' && !choice.owned && slots.every((s) => s !== null);
}
