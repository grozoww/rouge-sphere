import { weaponDamage } from '../combat';
import { PAD } from '../core/input';
import { RARITIES, type Ctx, type RewardChoice, type Seat, type WeaponInstance } from '../core/types';
import { button, classSink, h, type Screen, type Shell } from './dom';
import { formatBig, glueUnits, needsSlot, trim } from './format';
import { hint } from './hints';
import { icon, weaponIcon } from './icons';
import { neighbour } from './focus';
import { RARITY_NAME } from './names';
import { PadMenu } from './pad';
import { NO_PAD, Pane, playerTag } from './pane';

/** Late clicks and key presses from the fight must not pick a card. */
const GUARD = 0.55;
/** The picked card slides into the machine before the next wave starts. */
const LEAVE = 0.26;

interface Choice extends Screen { readonly done: boolean }

/** The cards of one player. `alone`: they have the whole screen and the browser's focus. */
function createChoice(ctx: Ctx, alone: boolean, openInventory: () => void): Choice {
  let done = false;
  let choices: RewardChoice[] = [], swap: RewardChoice | null = null;
  let age = 0, leaving = -1;
  const title = h('h1', 'reward-title'), note = h('p', 'reward-note'), cards = h('div', 'cards'), foot = h('footer', 'reward-foot');
  const el = h('div', 'reward', h('header', 'reward-head', title, note), cards, foot);

  const ready = () => ctx.game.state === 'reward' && age >= GUARD && leaving < 0;

  function pips(taken: number, max: number) {
    if (max > 8) return h('span', 'pips-text', `${taken} of ${max}`);
    const row = h('span', 'pips');
    row.setAttribute('aria-label', `${taken} of ${max} taken`);
    for (let i = 0; i < max; i++) row.append(h('i', i < taken ? 'on' : i === taken ? 'next' : ''));
    return row;
  }
  /** Numbers before your own bonuses. For an owned gun: what the next level changes. */
  function gunFacts(c: Extract<RewardChoice, { kind: 'weapon' }>) {
    const def = ctx.weapons.defs[c.weapon], old = c.owned;
    const rarity = old && RARITIES.indexOf(old.rarity) > RARITIES.indexOf(c.rarity) ? old.rarity : c.rarity;
    const damage = trim(weaponDamage({ def, rarity, level: old ? old.level + 1 : 1 }));
    return h('span', 'gun-facts', ...([
      ['Damage', `${old ? `${trim(weaponDamage(old))} to ` : ''}${damage}${def.projectiles > 1 ? ` ×${def.projectiles}` : ''}`],
      ['Shots per second', trim(def.fireRate)],
      ['Range', `${trim(def.range, 0)} m`],
    ] as const)
      .map(([k, v]) => h('span', '', h('span', 'gun-label', k), h('b', '', v))));
  }

  function card(c: RewardChoice, i: number): HTMLElement {
    let art: Node, name: string, text: string, state: Node, extra: Node | null = null, rarity;
    if (c.kind === 'upgrade') {
      const u = c.upgrade;
      rarity = u.rarity;
      art = icon(u.icon); name = u.name; text = u.description;
      state = pips(c.stacks, u.maxStacks);
    } else {
      const def = ctx.weapons.defs[c.weapon];
      rarity = c.rarity;
      art = weaponIcon(c.weapon); name = def.name; text = def.description;
      state = h('span', 'pips-text', c.owned ? `Level ${c.owned.level} to ${c.owned.level + 1}` : 'New weapon');
      extra = gunFacts(c);
    }
    const b = button(`card-${i + 1}`, [
      h('span', 'cart-art', art, hint(String(i + 1), null)),
      h('span', 'cart-body', h('strong', 'cart-name', name), h('span', 'cart-text', glueUnits(text)), extra,
        h('span', 'cart-state', h('span', 'rarity-word', RARITY_NAME[rarity]), state)),
      h('span', 'cart-pins'),
    ], () => pick(i), { cls: `cart r-${rarity}`, sfx: 'ui_pick' });
    b.style.setProperty('--i', String(i));
    return b;
  }
  function slotCard(w: WeaponInstance, i: number): HTMLElement {
    return button(`slot-${i + 1}`, [
      h('span', 'slot-art', weaponIcon(w.def.id)),
      h('strong', '', w.def.name),
      h('span', 'slot-info', `${RARITY_NAME[w.rarity]}, level ${w.level}`),
      hint(String(i + 1), null),
    ], () => pick(i), { cls: `slot-card cut r-${w.rarity}`, sfx: 'ui_pick' });
  }

  function build() {
    el.classList.remove('leaving');
    el.classList.toggle('done', done);
    if (done) {
      title.textContent = 'Ready';
      note.textContent = 'The others are still picking.';
      cards.replaceChildren();
      foot.replaceChildren();
      return;
    }
    if (swap?.kind === 'weapon') {
      title.textContent = 'All three slots are full';
      note.textContent = `Which weapon does the ${ctx.weapons.defs[swap.weapon].name} replace? It is gone for good.`;
      cards.className = 'cards slots';
      cards.replaceChildren(...ctx.weapons.slots.map((w, i) => slotCard(w!, i)));
      foot.replaceChildren(button('slot-back', 'Back to the cards', cancelSwap, { cls: 'cut', key: 'Esc' }));
      return;
    }
    const some = choices.length > 0;
    title.textContent = some ? 'Pick one' : `Wave ${ctx.waves.wave} cleared`;
    note.textContent = some ? `Wave ${ctx.waves.wave} of ${ctx.waves.total} cleared.` : 'Nothing to pick this time.';
    cards.className = 'cards';
    cards.replaceChildren(...choices.map(card));
    const { scrap, rerollCost } = ctx.loot;
    foot.replaceChildren(
      h('span', 'purse', icon('scrap'), h('b', '', formatBig(scrap))),
      ...(some ? [button('reroll', ['Reroll ', h('span', 'price', icon('scrap'), String(rerollCost))], reroll, { cls: 'cut', key: 'R', disabled: scrap < rerollCost })] : []),
      button('inventory', 'Inventory', () => { if (leaving < 0) openInventory(); }, { cls: 'cut', key: 'Tab' }),
      button('skip', some ? 'Skip' : 'Continue', () => { if (ready()) leave(); }, { cls: some ? 'cut' : 'primary cut', autofocus: !some }));
  }
  function cancelSwap() { swap = null; build(); focusFirst(); }
  const focusFirst = () => { if (alone) cards.querySelector('button')?.focus({ preventScroll: true }); };

  function pick(i: number) {
    if (!ready()) return;
    if (swap) return void (ctx.weapons.slots[i] && take(swap, i));
    const c = choices[i];
    if (!c) return;
    if (needsSlot(c, ctx.weapons.slots)) { swap = c; build(); focusFirst(); return; }
    take(c, i);
  }
  function take(c: RewardChoice, i: number) {
    ctx.loot.applyChoice(c, swap ? i : undefined);
    swap = null;
    cards.children[i]?.classList.add('picked');
    leave();
  }
  function leave() { leaving = LEAVE; el.classList.add('leaving'); }
  function reroll() {
    if (!ready() || swap) return;
    const next = ctx.loot.reroll();
    if (!next) return;
    choices = next;
    build();
    focusFirst();
  }

  return {
    el,
    get done() { return done; },
    enter() { done = false; age = 0; leaving = -1; swap = null; choices = ctx.loot.rollChoices(); build(); },
    show() { if (leaving < 0) build(); },
    update(dt) {
      age += dt;
      if (leaving < 0) return;
      leaving -= dt;
      if (leaving >= 0) return;
      done = true;
      if (!alone) build();
    },
    key(code) {
      if (!ready()) return true;
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
      if (n >= 0) { cards.querySelectorAll<HTMLButtonElement>('button')[n]?.click(); return true; }
      if (code === 'KeyR' || code === 'PadX') { foot.querySelector<HTMLButtonElement>('[data-act=reroll]')?.click(); return true; }
      if ((code === 'Escape' || code === 'PadB') && swap) { cancelSwap(); return true; }
      if (code === 'Tab' && swap) return true;
      return false;
    },
  };
}

/** One part of a split screen: the cards of a player and the control they have selected. */
function createPart(seat: Seat, openInventory: () => void) {
  const { ctx } = seat, choice = createChoice(ctx, false, openInventory), pad = new PadMenu();
  const el = h('div', 'reward-part', choice.el, h('div', 'lost-note', NO_PAD)), pane = new Pane(el, seat), setLost = classSink(el, 'is-lost');
  let at: HTMLElement | null = null;
  /** The press that closed the screen on top must not touch the cards as well. */
  let covered = false;
  choice.el.prepend(playerTag(seat));

  function select(next: HTMLElement | null) {
    if (next === at) return;
    at?.classList.remove('sel');
    at = next;
    at?.classList.add('sel');
  }
  function controls(dt: number) {
    // after a rebuild the old control is gone
    if (!at?.isConnected || (at as HTMLButtonElement).disabled) select(el.querySelector<HTMLElement>('.cards button') ?? el.querySelector<HTMLElement>('button:not(:disabled)'));
    const { input } = ctx, hit = (code: string) => input.mode === 'mouse' && input.justPressed(code);
    const move = pad.direction(input, dt) || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].find(hit);
    if (move && at) {
      const next = neighbour(el, at, move);
      if (next) { select(next); ctx.audio.play('ui_hover'); }
      return;
    }
    if (input.padPressed(PAD.A) || hit('Enter') || hit('Space')) return at?.click();
    if (input.padPressed(PAD.X)) return void choice.key!('PadX');
    if (input.padPressed(PAD.B)) return void choice.key!('PadB');
    const code = ['Digit1', 'Digit2', 'Digit3', 'KeyR'].find(hit);
    if (code) return void choice.key!(code);
    if (input.padPressed(PAD.Y) || input.padPressed(PAD.VIEW) || hit('Tab')) if (!choice.key!('Tab')) openInventory();
  }
  return {
    el, choice,
    get mouse() { return ctx.input.mode === 'mouse'; },
    /** Nobody has to wait for them. */
    get finished() { return choice.done || seat.away; },
    enter() { choice.enter!(); pad.screenChanged(); },
    show() { covered = true; choice.show!(); },
    update(dt: number) {
      pane.sync(true);
      setLost(seat.lost);
      if (!choice.done && !covered) controls(dt);
      covered = false;
      choice.update!(dt);
    },
  };
}

/** The reward screen. In co-op everybody picks at the same time, and the next wave starts when the last one is done. */
export function createReward(shell: Shell): Screen & { readonly split: boolean } {
  const { ctx } = shell, el = h('section', 'screen reward-screen');
  const solo = createChoice(ctx, true, () => { shell.owner = ctx.seats[0]!; shell.open('inventory'); });
  let parts: ReturnType<typeof createPart>[] = [];
  const split = () => ctx.seats.length > 1;
  return {
    el,
    get split() { return split(); },
    enter() {
      parts = split() ? ctx.seats.map((s) => createPart(s, () => { shell.owner = s; shell.open('inventory'); })) : [];
      el.replaceChildren(...(split() ? parts.map((p) => p.el) : [solo.el]));
      if (split()) for (const p of parts) p.enter(); else solo.enter!();
    },
    show() { if (split()) for (const p of parts) p.show(); else solo.show!(); },
    update(dt) {
      if (split()) {
        for (const p of parts) {
          p.update(dt);
          // somebody has opened their inventory: the others wait
          if (el.hidden) return;
        }
        if (parts.every((p) => p.finished) && parts.some((p) => p.choice.done)) ctx.game.continueRun();
      } else {
        solo.update!(dt);
        if (solo.done) ctx.game.continueRun();
      }
    },
    key(code) {
      if (!split()) return solo.key!(code);
      // everything but the way out belongs to one player, see createPart
      return code !== 'Escape' || !!parts.find((p) => p.mouse)?.choice.key!(code);
    },
  };
}
