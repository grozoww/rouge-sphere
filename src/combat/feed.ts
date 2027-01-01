import type { WeaponDef, WeaponLoad } from '../core/types';

/** Float noise must not cost a shot. */
const ONE = 1 - 1e-6;

/** How much one weapon can still fire. Time runs faster with the fire rate, so that cards for it help with a pause too. */
export class Load implements WeaponLoad {
  left: number;
  blocked = false;
  private wait = 0;
  private clock = 0;

  constructor(readonly feed: WeaponDef['feed']) { this.left = feed.shots; }

  get ready() { return !this.blocked && this.left >= ONE; }
  get share() {
    const { feed } = this;
    if (feed.kind === 'clip' && this.blocked) return this.clock / feed.reload;
    const full = Math.min(1, this.left / feed.shots);
    return feed.kind === 'heat' ? 1 - full : full;
  }

  fill() { this.left = this.feed.shots; this.blocked = false; this.wait = this.clock = 0; }

  /** Takes one shot. True if the weapon has to pause now. */
  spend(): boolean {
    const { feed } = this;
    this.left = Math.max(0, this.left - 1);
    if (feed.kind !== 'clip') this.wait = feed.delay;
    if (this.left >= ONE) return false;
    return feed.kind === 'clip' ? this.reload() : (this.blocked = true);
  }
  /** Only for magazines. True if it has begun. */
  reload(): boolean {
    if (this.feed.kind !== 'clip' || this.blocked || this.left >= this.feed.shots) return false;
    this.clock = 0;
    return (this.blocked = true);
  }

  /** Back in the hands: what is left in the magazine can be fired at once. */
  draw() { if (this.feed.kind === 'clip' && this.left >= ONE) this.blocked = false; }

  /** True in the moment when a pause ends. */
  rest(dt: number): boolean {
    const { feed } = this;
    if (feed.kind === 'clip') {
      if (!this.blocked || (this.clock += dt) < feed.reload) return false;
      this.fill();
      return true;
    }
    const locked = feed.kind === 'heat' && this.blocked;
    if (!locked && this.wait > 0) {
      this.wait -= dt;
      if (this.wait > 0) return false;
      dt = -this.wait;
      this.wait = 0;
    }
    this.left = Math.min(feed.shots, this.left + (dt * feed.shots) / (locked ? feed.lock : feed.kind === 'heat' ? feed.cool : feed.refill));
    if (!this.blocked || this.left < (feed.kind === 'heat' ? feed.shots : feed.restart) - 1e-6) return false;
    this.blocked = false;
    return true;
  }
}
