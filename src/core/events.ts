import type * as THREE from 'three';
import type { Enemy, GameState, GearItem, PlanetId, WeaponInstance } from './types';

/** Events of one player. `seat` is their index; the seat's own bus fills it in. */
interface Own { seat?: number }
export interface GameEvents {
  'state': { from: GameState; to: GameState };
  'run:start': { planet: PlanetId };
  'planet:loaded': { planet: PlanetId };
  'wave:start': { wave: number; total: number; boss: boolean };
  'wave:cleared': { wave: number; total: number };
  'enemy:spawned': { enemy: Enemy };
  'enemy:hit': { enemy: Enemy; amount: number; crit: boolean; blocked: boolean; /** Seat of the player who did it. */ by?: number };
  'enemy:killed': { enemy: Enemy; by?: number };
  'player:hit': Own & { amount: number; from?: THREE.Vector3 };
  'player:healed': Own & { amount: number };
  /** Solo: the run is over. Co-op: down until a teammate helps. */
  'player:died': Own;
  /** `by`: seat of the teammate; missing at the end of a wave, when everybody gets up. */
  'player:revived': Own & { by?: number };
  'player:dash': Own;
  'weapon:fired': Own & { weapon: WeaponInstance };
  'weapon:changed': Own & { slot: number };
  /** `shared`: a teammate picked it up, this player only gets their part. */
  'pickup': Own & { kind: 'scrap' | 'health' | 'chest'; amount: number; shared?: boolean };
  'gear:found': Own & { item: GearItem };
  'loadout': Own;
  /** Santa is on his way. `first`: for the first time in this run. */
  'santa': { first: boolean };
  'settings': {};
}
type Fn<K extends keyof GameEvents> = (e: GameEvents[K]) => void;

export class EventBus {
  private map = new Map<string, Set<Fn<never>>>();
  on<K extends keyof GameEvents>(type: K, fn: Fn<K>): () => void {
    let set = this.map.get(type);
    if (!set) this.map.set(type, (set = new Set()));
    set.add(fn as Fn<never>);
    return () => set.delete(fn as Fn<never>);
  }
  emit<K extends keyof GameEvents>(type: K, e: GameEvents[K]): void {
    const set = this.map.get(type);
    if (set) for (const fn of [...set]) (fn as Fn<K>)(e);
  }
}

const OWN: ReadonlySet<keyof GameEvents> = new Set([
  'player:hit', 'player:healed', 'player:died', 'player:revived', 'player:dash', 'weapon:fired', 'weapon:changed', 'pickup', 'gear:found', 'loadout',
]);

/** The shared bus as one player hears it: everything about the world, but only their own player events. */
export class SeatBus extends EventBus {
  constructor(private bus: EventBus, private seat: number, private playing: () => boolean) { super(); }
  override on<K extends keyof GameEvents>(type: K, fn: Fn<K>) {
    const own = OWN.has(type);
    return this.bus.on(type, (e) => { if (this.playing() && (!own || (e as Own).seat === this.seat)) fn(e); });
  }
  override emit<K extends keyof GameEvents>(type: K, e: GameEvents[K]) {
    if (OWN.has(type)) (e as Own).seat = this.seat;
    this.bus.emit(type, e);
  }
}
