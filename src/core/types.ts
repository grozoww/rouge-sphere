/**
 * Shared contract between all modules. Owned by the lead: other modules import from here, never edit it.
 * World units are metres. Every actor lives ON the sphere: `pos` is a world-space point with length === world.radius.
 * "up" at a point is pos.normalize(). Directions along the ground are unit tangent vectors.
 */
import type * as THREE from 'three';
import type { EventBus } from './events';
import type { PlayerInput, SeatDevice } from './input';
import type { SettingsStore } from './settings';
import type { Assets } from './assets';
import type { CameraRig } from './camera';
import type { Rng } from './rng';

// ---------------------------------------------------------------- ids
export const PLANET_IDS = ['mossara', 'cindral', 'glacius', 'yulheim'] as const;
export type PlanetId = (typeof PLANET_IDS)[number];

export const ENEMY_IDS = [
  'grub', 'spitter', 'hopper', 'brute', 'dasher', 'bomber', 'shielder', 'burrower', 'broodmother', 'floater',
  'goblin', 'snowman', 'present', 'yulecat', 'wraith', 'krampus', 'icegolem',
] as const;
export const BOSS_IDS = ['boss_hive', 'boss_magma', 'boss_frost', 'boss_humbug'] as const;
export type BossId = (typeof BOSS_IDS)[number];
export type EnemyId = (typeof ENEMY_IDS)[number] | BossId;

export const WEAPON_IDS = ['blaster', 'scatter', 'pulse', 'rail', 'arc', 'launcher', 'flamer', 'disc', 'snowball', 'icicle', 'cane', 'gift'] as const;
export type WeaponId = (typeof WEAPON_IDS)[number];

export const RARITIES = ['common', 'rare', 'epic', 'legendary'] as const;
export type Rarity = (typeof RARITIES)[number];

export const GEAR_SLOTS = ['helmet', 'suit', 'boots', 'core'] as const;
export type GearSlot = (typeof GEAR_SLOTS)[number];

export type StatusKind = 'burn' | 'freeze' | 'shock' | 'poison';

// ---------------------------------------------------------------- planets (static data lives in core/planets.ts)
export interface PlanetDef {
  id: PlanetId;
  name: string;
  tagline: string;
  description: string;
  /** Sphere radius in metres. */
  radius: number;
  /** Number of waves; the last one is the boss wave. */
  waves: number;
  boss: BossId;
  /** Multiplies enemy hp / damage. */
  difficulty: number;
  /** Enemy types allowed on this planet, roughly easy -> hard. */
  roster: EnemyId[];
  /** The cheap type that makes the crowd. Broodmothers and bosses give birth to it. */
  swarm: EnemyId;
  /** Weapons that can be found here. The first one is in the hands at the start. */
  weapons: readonly WeaponId[];
  /** Model of the players. */
  hero: 'player' | 'player_elf';
  /** Stands apart from the campaign, open only in winter, with a sleigh in the sky. */
  holiday?: boolean;
  /** Accent colour for UI and light. */
  color: string;
}

// ---------------------------------------------------------------- stats
export interface Stats {
  maxHp: number;
  /** hp per second */
  regen: number;
  /** flat % reduction, 0..0.75 */
  armor: number;
  /** metres per second */
  moveSpeed: number;
  /** multipliers, base 1 */
  damage: number;
  fireRate: number;
  projectileSpeed: number;
  area: number;
  scrapGain: number;
  luck: number;
  /** additive, base 0 */
  projectileCount: number;
  pierce: number;
  /** 0..1 */
  critChance: number;
  /** multiplier, base 2 */
  critDamage: number;
  /** 0..1 fraction of damage healed */
  lifesteal: number;
  /** metres */
  pickupRadius: number;
  /** seconds */
  dashCooldown: number;
}
export type StatKey = keyof Stats;
/** final = (base + sum(add)) * (1 + sum(mul)) */
export interface StatMod { stat: StatKey; add?: number; mul?: number }

// ---------------------------------------------------------------- actors
export interface System {
  /** Called every simulated frame while game.state === 'playing'. dt is in seconds, already time-scaled. */
  update?(dt: number): void;
  /** Called every rendered frame in every state. dt is real time. For idle animation, menus, music. */
  render?(dt: number): void;
  /**
   * Called right before a picture is drawn: once per frame, in split screen once per player with that player's ctx.
   * For lights, sky and shader values that follow one camera.
   */
  view?(ctx: Ctx): void;
  /** Drop everything that belongs to the current run. */
  reset?(): void;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  description: string;
  damage: number;
  /** shots per second */
  fireRate: number;
  projectiles: number;
  /** radians */
  spread: number;
  speed: number;
  range: number;
  color: string;
  status?: StatusKind;
}
export interface WeaponInstance {
  uid: number;
  def: WeaponDef;
  rarity: Rarity;
  /** 1.. ; picking a duplicate levels it up */
  level: number;
}
export interface GearItem {
  uid: number;
  slot: GearSlot;
  name: string;
  rarity: Rarity;
  mods: StatMod[];
  /** Optional unique effect text (epic / legendary). */
  effect?: string;
  effectId?: string;
}

export interface PlayerSystem extends System {
  readonly pos: THREE.Vector3;
  /** Unit tangent: where the player aims. */
  readonly aim: THREE.Vector3;
  /** Tangent velocity, m/s. */
  readonly vel: THREE.Vector3;
  readonly radius: number;
  readonly object: THREE.Object3D;
  hp: number;
  /** Final stats after gear and upgrades. Recomputed by loot.recompute(). */
  readonly stats: Stats;
  /** 0 = ready, 1 = just used */
  readonly dashCooldownFrac: number;
  readonly invulnerable: boolean;
  /** false = dead, or in co-op down and waiting for help. */
  readonly alive: boolean;
  /** 0..1, how far a teammate has helped a downed player up. Written by core/coop.ts. */
  help: number;
  /** Back on their feet with this share of the health. */
  revive(share: number): void;
  /** Applies armor, i-frames and god mode. `from` is a world point for knockback / hit direction. */
  takeDamage(amount: number, from?: THREE.Vector3): void;
  heal(amount: number): void;
  /** Multiplies move speed for `duration` seconds (ice, slime). */
  slow(factor: number, duration: number): void;
}

export interface WeaponSystem extends System {
  /** Up to 3 slots. */
  readonly slots: (WeaponInstance | null)[];
  readonly active: number;
  setActive(slot: number): void;
  /** Adds a weapon: duplicate -> level up, free slot -> fill, otherwise replaces `replaceSlot` ?? active. */
  give(id: WeaponId, rarity?: Rarity, replaceSlot?: number): WeaponInstance;
  readonly defs: Record<WeaponId, WeaponDef>;
}

export interface ProjectileSpec {
  team: 'player' | 'enemy';
  /** Point near the surface. It is snapped to the sphere and flies along the curve at `height`. */
  pos: THREE.Vector3;
  /** Tangent direction (normalised inside). */
  dir: THREE.Vector3;
  speed: number;
  damage: number;
  /** metres travelled along the surface before it dies */
  range: number;
  /** collision radius, default 0.25 */
  radius?: number;
  height?: number;
  pierce?: number;
  /** explosion radius on impact / expiry */
  explode?: number;
  /** radians per second turning toward the nearest target */
  homing?: number;
  /** >0 turns the shot into a lob: peak height of the arc. It then only hits where it lands. */
  arc?: number;
  status?: StatusKind;
  crit?: boolean;
  knockback?: number;
  color?: string;
  /** visual hint */
  look?: 'bolt' | 'orb' | 'rocket' | 'flame' | 'disc' | 'acid' | 'shard' | 'fireball' | 'snow' | 'icicle' | 'cane' | 'gift' | 'stolen' | 'coal';
  scale?: number;
}
export interface ProjectileSystem extends System {
  spawn(spec: ProjectileSpec): void;
  readonly count: number;
}

export interface Enemy {
  readonly id: number;
  readonly type: EnemyId;
  /** Ground point (length === world.radius) even if the model flies or jumps. */
  readonly pos: THREE.Vector3;
  /** Collision radius. */
  readonly radius: number;
  hp: number;
  readonly maxHp: number;
  readonly alive: boolean;
  readonly boss: boolean;
  readonly elite: boolean;
  /** false while burrowed / in the air: projectiles pass through. */
  readonly targetable: boolean;
}
export interface DamageOpts {
  /** Seat of the player who deals it. */
  by?: number;
  crit?: boolean;
  /** Tangent vector; length = metres/second impulse. */
  knockback?: THREE.Vector3;
  status?: StatusKind;
  /** World point the hit came from; needed by the shielder's front shield. */
  from?: THREE.Vector3;
}
export interface EnemySystem extends System {
  readonly list: readonly Enemy[];
  spawn(type: EnemyId, pos?: THREE.Vector3, opts?: { elite?: boolean }): Enemy;
  /** Returns the damage really dealt (0 if blocked). Emits enemy:hit and enemy:killed. */
  damage(enemy: Enemy, amount: number, opts?: DamageOpts): number;
  /** Alive AND targetable enemies whose body touches the circle. Pass `out` to avoid garbage. */
  query(pos: THREE.Vector3, radius: number, out?: Enemy[]): Enemy[];
  nearest(pos: THREE.Vector3, maxDist: number, exclude?: ReadonlySet<Enemy>): Enemy | null;
  killAll(): void;
}

export interface WaveSystem extends System {
  /** 1-based; 0 = not started */
  readonly wave: number;
  readonly total: number;
  /** Enemies still alive + still to spawn. */
  readonly remaining: number;
  /** Total enemies in this wave. */
  readonly size: number;
  readonly boss: Enemy | null;
  /** Emits wave:start. When everything is dead emits wave:cleared exactly once. */
  start(wave: number): void;
  /** Debug: end the current wave now. */
  skip(): void;
}

// ---------------------------------------------------------------- loot & upgrades
export interface UpgradeDef {
  id: string;
  name: string;
  /** Final text, numbers included. */
  description: string;
  rarity: Rarity;
  /** Short emoji-free icon key, UI maps it to an inline SVG. */
  icon: 'damage' | 'speed' | 'heart' | 'shield' | 'crit' | 'multi' | 'pierce' | 'area' | 'magnet' | 'luck'
    | 'fire' | 'ice' | 'bolt' | 'poison' | 'dash' | 'vampire' | 'drone' | 'weapon' | 'scrap' | 'firerate';
  maxStacks: number;
  mods?: StatMod[];
}
export type RewardChoice =
  | { kind: 'upgrade'; upgrade: UpgradeDef; stacks: number }
  | { kind: 'weapon'; weapon: WeaponId; rarity: Rarity; owned: WeaponInstance | null };

export interface LootSystem extends System {
  scrap: number;
  /** Upgrade id -> stacks */
  readonly upgrades: ReadonlyMap<string, number>;
  readonly upgradeDefs: readonly UpgradeDef[];
  readonly equipped: Readonly<Record<GearSlot, GearItem | null>>;
  /** Unequipped gear, max 12. */
  readonly bag: readonly GearItem[];
  /** Rolls reward cards shown after a wave. */
  rollChoices(count?: number): RewardChoice[];
  applyChoice(choice: RewardChoice, replaceSlot?: number): void;
  readonly rerollCost: number;
  /** Pays and returns new choices, or null if too poor. */
  reroll(count?: number): RewardChoice[] | null;
  equip(uid: number): void;
  unequip(slot: GearSlot): void;
  /** Turns gear into scrap. */
  salvage(uid: number): void;
  rollGear(rarity?: Rarity, slot?: GearSlot): GearItem;
  addGear(item: GearItem): void;
  giveUpgrade(id: string): void;
  /** Something from the ground reaches this player. `shared`: a teammate picked it up. */
  gain(kind: PickupKind, amount: number, shared?: boolean): void;
  /** Rebuild player.stats. */
  recompute(): void;
}

export type PickupKind = 'scrap' | 'health' | 'chest';
/** Everything that lies on the ground. Scrap and chests count for every player, health only for the one who takes it. */
export interface DropSystem extends System {
  /** Drop a pickup on the ground. */
  drop(kind: PickupKind, pos: THREE.Vector3, amount?: number): void;
  /** Pull every pickup on the map to the players (called at wave end). */
  vacuum(): void;
}

// ---------------------------------------------------------------- world, vfx, audio
export interface Obstacle { pos: THREE.Vector3; radius: number }
export interface WorldSystem extends System {
  readonly planet: PlanetDef;
  readonly radius: number;
  readonly obstacles: readonly Obstacle[];
  /** Build planet surface, props, sky, lights, hazards. Disposes the previous planet. */
  load(planet: PlanetDef): void;
  /** Push `pos` out of obstacles, in place, keeping it on the sphere. Returns true if it touched one. */
  collide(pos: THREE.Vector3, radius: number): boolean;
  /** True if a hazard (lava, acid, ...) covers this point. */
  isHazard(pos: THREE.Vector3): boolean;
}

export interface VfxSystem extends System {
  burst(pos: THREE.Vector3, opts: { color: string; count?: number; speed?: number; size?: number; life?: number; dir?: THREE.Vector3 }): void;
  explosion(pos: THREE.Vector3, radius: number, color: string): void;
  /** Ground circle that fills up over `duration`: warns about an incoming hit. */
  telegraph(pos: THREE.Vector3, radius: number, duration: number, color?: string): void;
  /** Straight or curved beam between two points. */
  beam(from: THREE.Vector3, to: THREE.Vector3, opts: { color: string; width?: number; duration?: number; jagged?: boolean }): void;
  /** Expanding ground ring. */
  ring(pos: THREE.Vector3, radius: number, color: string, duration?: number): void;
  muzzle(pos: THREE.Vector3, dir: THREE.Vector3, color: string): void;
}

export type SfxId =
  | 'shoot_blaster' | 'shoot_scatter' | 'shoot_pulse' | 'shoot_rail' | 'shoot_arc' | 'shoot_launcher' | 'shoot_flamer' | 'shoot_disc'
  | 'shoot_snowball' | 'shoot_icicle' | 'shoot_cane' | 'shoot_gift' | 'sleigh'
  | 'hit' | 'crit' | 'explosion' | 'enemy_die' | 'enemy_shoot' | 'player_hurt' | 'player_die' | 'dash' | 'pickup' | 'chest'
  | 'boss_roar' | 'wave_start' | 'wave_clear' | 'ui_hover' | 'ui_click' | 'ui_pick' | 'equip' | 'telegraph';
export interface AudioSystem extends System {
  play(id: SfxId, opts?: { volume?: number; pitch?: number; pos?: THREE.Vector3 }): void;
  music(track: 'menu' | PlanetId | 'boss' | null): void;
}

export interface UiSystem extends System {}

// ---------------------------------------------------------------- game flow
/**
 * menu -> playing -> reward -> playing ... -> planetclear -> playing (next planet) ... -> victory
 * playing <-> paused, playing <-> inventory, playing -> gameover
 */
export type GameState = 'menu' | 'playing' | 'paused' | 'inventory' | 'reward' | 'planetclear' | 'gameover' | 'victory';

export interface RunStats { time: number; kills: number; damageDealt: number; damageTaken: number; scrapEarned: number; wavesCleared: number }
export interface SeatStats { kills: number; damageDealt: number; damageTaken: number; downs: number; revives: number }

/** One player with their part of the screen. */
export interface Seat {
  /** 0..3 */
  readonly index: number;
  /**
   * The game as this player sees it: own player, weapons, loot, input, camera, rig and events, everything else is shared.
   * Code that belongs to one player gets this ctx and needs to know nothing about the others.
   */
  readonly ctx: Ctx;
  readonly color: string;
  /** Part of the screen in CSS pixels from the top left. */
  readonly view: { x: number; y: number; w: number; h: number };
  readonly run: SeatStats;
  /** Their gamepad is gone. */
  readonly lost: boolean;
  /** The team has seen that and goes on without them. */
  away: boolean;
}

export interface GameFlow {
  readonly state: GameState;
  readonly planet: PlanetDef;
  readonly run: RunStats;
  /** Planets the player may start from. The campaign part is saved in localStorage, the holiday planet follows the calendar. */
  readonly unlocked: readonly PlanetId[];
  /** Fresh run on a planet. `party`: one device per player; without it the last party plays again. */
  startRun(planet: PlanetId, party?: readonly SeatDevice[]): void;
  /** Call from the reward screen when the player is done picking. Starts the next wave. */
  continueRun(): void;
  /** Call from the planetclear screen. Keeps the build, loads the next planet. */
  nextPlanet(): void;
  pause(): void;
  openInventory(seat?: number): void;
  /** Whose inventory is open. */
  readonly inventorySeat: number;
  /** Back to playing from paused / inventory. */
  resume(): void;
  quitToMenu(): void;
  /** Debug: unlock all planets. */
  unlockAll(): void;
}

export interface DebugFlags {
  godMode: boolean;
  oneHitKill: boolean;
  freezeEnemies: boolean;
  noSpawns: boolean;
  noCooldowns: boolean;
  /** Draw collision circles for player, enemies, obstacles, projectiles. */
  showColliders: boolean;
  timeScale: number;
}

export interface Ctx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  rig: CameraRig;
  events: EventBus;
  /** Main ctx: every device together, for menus. Seat ctx: the controls of that player. */
  input: PlayerInput;
  settings: SettingsStore;
  assets: Assets;
  rng: Rng;
  debug: DebugFlags;
  /** Simulated seconds since the run started. */
  time: number;
  game: GameFlow;
  /** Players of this run: 1, or 2-4 in co-op. */
  seats: readonly Seat[];
  /** The player this ctx belongs to. The main ctx speaks for the first one, and so do its player, weapons, loot, rig and camera. */
  seat: Seat;
  player: PlayerSystem;
  weapons: WeaponSystem;
  projectiles: ProjectileSystem;
  loot: LootSystem;
  drops: DropSystem;
  enemies: EnemySystem;
  waves: WaveSystem;
  world: WorldSystem;
  vfx: VfxSystem;
  audio: AudioSystem;
  ui: UiSystem;
}
