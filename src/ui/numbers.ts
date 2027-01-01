import { Vector3 } from 'three';
import type { Ctx, Enemy } from '../core/types';
import { t } from '../i18n';
import { h } from './dom';
import { formatHit } from './format';
import { behindPlanet } from './project';

const POOL = 40, LIFE = 0.75, MERGE = 0.12;

interface Num {
  el: HTMLElement; world: Vector3; age: number; dx: number; enemy: Enemy | null;
  amount: number; crit: boolean; shown: boolean;
}

/** Floating damage numbers. A fixed pool of elements; the oldest one is reused when all are busy. */
export class DamageNumbers {
  readonly el = h('div', 'numbers');
  private pool: Num[] = [];
  private next = 0;
  private v = new Vector3();

  constructor(private ctx: Ctx) {
    for (let i = 0; i < POOL; i++) {
      const el = h('span', 'num');
      el.style.opacity = '0';
      this.el.append(el);
      this.pool.push({ el, world: new Vector3(), age: LIFE, dx: 0, enemy: null, amount: 0, crit: false, shown: false });
    }
    ctx.events.on('enemy:hit', (e) => {
      // in co-op everybody sees only their own hits
      if (ctx.seats.length === 1 || e.by === ctx.seat.index) this.add(e.enemy, e.amount, e.crit, e.blocked);
    });
  }
  private add(enemy: Enemy, amount: number, crit: boolean, blocked: boolean) {
    if (!this.ctx.settings.values.damageNumbers) return;
    // streams of tiny hits (flamer, arc) add up in one number instead of covering the enemy
    for (const n of this.pool) {
      if (n.enemy !== enemy || n.age > MERGE || n.crit !== crit || (n.amount === 0) !== blocked) continue;
      n.amount += amount;
      if (!blocked) n.el.textContent = formatHit(n.amount);
      return;
    }
    const n = this.pool[this.next]!;
    this.next = (this.next + 1) % POOL;
    n.enemy = enemy;
    n.amount = blocked ? 0 : amount;
    n.crit = crit;
    n.age = 0;
    n.dx = (Math.random() - 0.5) * 64;
    n.world.copy(enemy.pos).setLength(enemy.pos.length() + (enemy.boss ? 4.5 : 1.4));
    n.el.className = `num ${blocked ? 'blocked' : crit ? 'crit' : ''}`;
    n.el.textContent = blocked ? t.hud.blocked : formatHit(amount);
  }
  clear() { for (const n of this.pool) n.age = LIFE; }

  /** `dt` is 0 while the game is paused: the numbers then stand still. */
  update(dt: number, w: number, hgt: number) {
    const cam = this.ctx.camera, R = this.ctx.world.radius;
    for (const n of this.pool) {
      if (n.age >= LIFE) {
        if (n.shown) { n.shown = false; n.enemy = null; n.el.style.opacity = '0'; }
        continue;
      }
      n.age += dt;
      const t = Math.min(1, n.age / LIFE);
      this.v.copy(n.world).project(cam);
      if (behindPlanet(cam.position, n.world, R) || Math.abs(this.v.x) > 1.05 || Math.abs(this.v.y) > 1.05 || this.v.z > 1) {
        if (n.shown) { n.shown = false; n.el.style.opacity = '0'; }
        continue;
      }
      n.shown = true;
      const rise = 1 - (1 - t) * (1 - t), pop = t < 0.15 ? 1.35 - (t / 0.15) * 0.35 : 1;
      const x = ((this.v.x + 1) / 2) * w + n.dx, y = ((1 - this.v.y) / 2) * hgt - rise * 46;
      n.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`;
      n.el.style.opacity = t < 0.6 ? '1' : ((1 - t) / 0.4).toFixed(2);
    }
  }
}
