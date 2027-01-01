import type * as THREE from 'three';
import type { AltarKind, Enemy, GameState, GearItem, GoalKind, PlanetId, WeaponFeed, WeaponInstance } from './types';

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
  /** The weapon in the hands needs a pause: too hot, reloading or empty. */
  'weapon:blocked': Own & { feed: WeaponFeed['kind'] };
  'weapon:ready': Own & { feed: WeaponFeed['kind'] };
  /** `shared`: a teammate picked it up, this player only gets their part. */
  'pickup': Own & { kind: 'scrap' | 'health' | 'chest'; amount: number; shared?: boolean };
  'gear:found': Own & { item: GearItem };
  'loadout': Own;
  /** Santa is on his way. `first`: for the first time in this run. */
  'santa': { first: boolean };
  /** Dash button with a cell or a stone in the hands. */
  'player:throw': Own;
  'goal:start': { goal: GoalKind };
  /** One part is finished: a beacon is lit, a cell is delivered, a stone lies on its plate. `lost`: the ship loses a chest, a wrong sign, or a gate that the light reached too early. */
  'goal:step': { goal: GoalKind; pos: THREE.Vector3; lost?: boolean };
  /** The ship waits and the planet sends more and more. `level`: 1, 2, ... */
  'horde': { level: number };
  'goal:done': { goal: GoalKind; pos: THREE.Vector3 };
  'cargo:taken': { pos: THREE.Vector3 };
  /** It shows its place in the order, or was stepped on. `note`: number of the sign. */
  'sign:flash': { pos: THREE.Vector3; note: number };
  /** Somebody stepped on a plate. */
  'plate:down': { pos: THREE.Vector3 };
  /** Somebody turned a mirror to its next place. */
  'mirror:turned': { pos: THREE.Vector3 };
  'altar:used': { altar: AltarKind; pos: THREE.Vector3 };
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
  'player:hit', 'player:healed', 'player:died', 'player:revived', 'player:dash', 'player:throw', 'weapon:fired', 'weapon:changed', 'weapon:blocked', 'weapon:ready', 'pickup', 'gear:found', 'loadout',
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
