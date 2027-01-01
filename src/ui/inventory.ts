import { gearEffect, gearName, upgradeText, weaponDamage, weaponText } from '../combat';
import { GEAR_SLOTS, type GearItem, type GearSlot, type StatKey, type Stats, type UpgradeDef, type UpgradeId, type WeaponInstance } from '../core/types';
import { num, t } from '../i18n';
import { button, h, type Screen, type Shell } from './dom';
import { STAT_INFO, STAT_ORDER, compareGear, formatBig, formatStat, modLines, type StatLine } from './format';
import { hint, modeText } from './hints';
import { gearIcon, icon, weaponIcon } from './icons';
import { noPad, playerTag } from './pane';

const BAG_SIZE = 12;

const statList = (cls: string, lines: StatLine[]) => h('ul', cls, ...lines.map((l) =>
  h('li', l.good ? 'good' : 'bad', h('b', '', l.text), ` ${t.inline(l.label)}`)));

export function createInventory(shell: Shell): Screen {
  const { tip } = shell;
  /** The player whose things are shown. */
  let { ctx } = shell;
  let dirty = false, visible = false, message = '';
  /** Stats of a fresh run, to mark what the build has changed. */
  let base: Stats | null = null;
  /** Rare gear asks once more before it is scrapped. */
  let armed = 0;
  /** On touch a tap picks a cell by its `data-act`, and the details with their buttons open next to the bag. */
  let picked = '', fillDetail: (() => HTMLElement) | null = null;

  const worn = h('div', 'worn'), guns = h('div', 'guns'), bag = h('div', 'bag'), bagTitle = h('h2', 'panel-sub');
  const stats = h('dl', 'stat-list'), taken = h('div', 'taken'), purse = h('span', 'purse'), note = h('p', 'foot-note');
  const detail = h('div', 'inv-detail'), whose = h('span', ''), lost = h('span', 'inv-lost', noPad);
  const el = h('section', 'screen centered', h('div', 'panel cut inventory',
    h('header', 'panel-head', h('h1', '', () => t.ui.inventory), whose, lost, purse),
    h('div', 'panel-body inv-body',
      h('div', 'inv-col', h('h2', 'panel-sub', () => t.inventory.wearing), worn, h('h2', 'panel-sub', () => t.inventory.weapons), guns),
      h('div', 'inv-col', bagTitle, bag, h('h2', 'panel-sub', () => t.inventory.upgrades), taken),
      h('div', 'inv-col inv-stats', h('h2', 'panel-sub', () => t.inventory.stats), stats), detail),
    h('footer', 'panel-foot', note, button('back', () => t.ui.close, () => shell.back(), { cls: 'primary cut', key: 'Tab', autofocus: true })),
  ));

  function gearTip(item: GearItem, equipped: boolean): HTMLElement {
    const current = equipped ? null : ctx.loot.equipped[item.slot];
    const diff = current ? compareGear(item, current) : [];
    return h('div', `tip-body r-${item.rarity}`,
      h('strong', 'tip-name', gearName(item)),
      h('span', 'tip-kind', t.gear.kind(item.rarity, item.slot)),
      statList('tip-mods', modLines(item.mods)),
      item.effect && h('p', 'tip-effect', gearEffect(item.effect)),
      current && h('div', 'tip-diff',
        h('span', 'tip-kind', t.inventory.insteadOf(gearName(current))),
        diff.length ? statList('diff', diff) : h('p', '', t.inventory.same),
        current.effect && current.effect !== item.effect && h('p', 'bad', t.inventory.loses(gearEffect(current.effect)))),
      h('p', 'tip-hint', modeText(equipped ? { mouse: t.inventory.clickOff, gamepad: t.inventory.padOff }
        : current ? { mouse: t.inventory.clickSwap, gamepad: t.inventory.padSwap } : { mouse: t.inventory.clickWear, gamepad: t.inventory.padWear })));
  }
  function gunTip(w: WeaponInstance) {
    return h('div', `tip-body r-${w.rarity}`, h('strong', 'tip-name', t.weapons[w.def.id].name),
      h('span', 'tip-kind', t.ui.gun(w.rarity, w.level)), h('p', '', weaponText(w.def.id)),
      h('ul', 'tip-mods', h('li', '', h('b', '', num(weaponDamage(w))), ` ${t.inventory.beforeBonuses}`), h('li', '', h('b', '', num(w.def.fireRate)), ` ${t.inventory.perSecond}`), h('li', '', h('b', '', num(w.def.range, 0) + t.units.metres), ` ${t.inventory.range}`)),
      h('p', '', `${t.feed[w.def.feed.kind].name}: ${num(w.def.feed.shots)}. ${t.feed[w.def.feed.kind].about}`));
  }
  const upgradeTip = (def: UpgradeDef, stacks: number) => h('div', `tip-body r-${def.rarity}`, h('strong', 'tip-name', t.upgrades[def.id].name),
    h('span', 'tip-kind', t.ui.upgrade(def.rarity, stacks, def.maxStacks)), h('p', '', upgradeText(def, ctx.world.planet.weapons)));

  /** Hover and focus show the tooltip. A tap shows the same text in the panel, with buttons for what a click does. */
  function describe(b: HTMLElement, content: () => HTMLElement, beside?: HTMLElement) {
    tip.attach(b, content, beside);
    if (b.dataset.act === picked) { b.classList.add('picked'); fillDetail = content; }
  }
  function onPick(act: string, fn: () => void) {
    return () => {
      if (ctx.input.mode !== 'touch') return fn();
      picked = picked === act ? '' : act;
      armed = 0;
      dirty = true;
    };
  }
  function detailButtons(): HTMLElement[] {
    const [kind, id] = picked.split('-') as [string, string];
    if (kind === 'worn') return [button('do-unequip', t.inventory.takeOff, () => unequip(id as GearSlot), { cls: 'cut', sfx: 'equip' })];
    if (kind === 'gun') return ctx.weapons.active === Number(id) - 1 ? [] : [button('do-use', t.inventory.use, () => useGun(Number(id) - 1), { cls: 'primary cut', sfx: 'equip' })];
    const item = kind === 'bag' && ctx.loot.bag.find((g) => String(g.uid) === id);
    if (!item) return [];
    return [button('do-equip', ctx.loot.equipped[item.slot] ? t.inventory.swap : t.inventory.equip, () => equip(item), { cls: 'primary cut', sfx: 'equip' }),
      button('do-scrap', armed === item.uid ? t.inventory.reallyScrap : t.inventory.scrap, () => salvage(item), { cls: `cut ${armed === item.uid ? 'asking' : ''}` })];
  }
  const say = (text: string) => { message = text; dirty = true; };

  function equip(item: GearItem) { message = ''; ctx.loot.equip(item.uid); dirty = true; }
  function unequip(slot: GearSlot) {
    if (ctx.loot.bag.length >= BAG_SIZE) return say(t.inventory.bagFull);
    message = '';
    ctx.loot.unequip(slot);
    dirty = true;
  }
  function salvage(item: GearItem) {
    if ((item.rarity === 'epic' || item.rarity === 'legendary') && armed !== item.uid) {
      armed = item.uid;
      return say(t.inventory.confirmScrap(gearName(item)));
    }
    const before = ctx.loot.scrap;
    ctx.loot.salvage(item.uid);
    armed = 0;
    say(t.inventory.scrapped(gearName(item), formatBig(ctx.loot.scrap - before)));
  }

  function useGun(i: number) { ctx.weapons.setActive(i); dirty = true; }

  function wornCell(slot: GearSlot) {
    const item = ctx.loot.equipped[slot];
    const b = button(`worn-${slot}`, [h('span', 'cell-icon', gearIcon(slot)),
      h('span', 'worn-text', h('strong', '', item ? gearName(item) : t.slot[slot]), h('small', '', item ? t.gear.kind(item.rarity, slot) : t.inventory.empty))],
    onPick(`worn-${slot}`, () => unequip(slot)), { cls: `worn-cell cut ${item ? `r-${item.rarity}` : 'empty'}`, sfx: 'equip', disabled: !item });
    if (item) describe(b, () => gearTip(item, true));
    return b;
  }
  function gunCell(i: number) {
    const w = ctx.weapons.slots[i];
    const b = button(`gun-${i + 1}`, [h('span', 'cell-icon', w && weaponIcon(w.def.id)),
      h('span', 'worn-text', h('strong', '', w ? t.weapons[w.def.id].name : t.inventory.freeSlot), h('small', '', w ? t.ui.gun(w.rarity, w.level) : t.inventory.gunsDrop)), hint(String(i + 1), null)],
    onPick(`gun-${i + 1}`, () => useGun(i)), { cls: `worn-cell cut ${w ? `r-${w.rarity}` : 'empty'}`, sfx: 'equip', disabled: !w });
    b.setAttribute('aria-pressed', String(!!w && ctx.weapons.active === i));
    if (w) describe(b, () => gunTip(w));
    return b;
  }
  function bagCell(item: GearItem | undefined) {
    if (!item) return h('div', 'bag-cell empty');
    const b = button(`bag-${item.uid}`, [gearIcon(item.slot)], onPick(`bag-${item.uid}`, () => equip(item)), { cls: `bag-item cut r-${item.rarity}`, sfx: 'equip' });
    b.setAttribute('aria-label', `${gearName(item)}, ${t.gear.kind(item.rarity, item.slot)}`);
    b.dataset.uid = String(item.uid);
    describe(b, () => gearTip(item, false), bag);
    // a long press on a phone sends the same event
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); if (ctx.input.mode === 'mouse') salvage(item); });
    const s = button(`salvage-${item.uid}`, icon('salvage'), () => salvage(item), { cls: `bag-salvage ${armed === item.uid ? 'asking' : ''}` });
    s.setAttribute('aria-label', t.inventory.scrapItem(gearName(item)));
    s.title = t.inventory.scrap;
    s.tabIndex = -1;
    return h('div', 'bag-cell', b, s);
  }
  function upgradeChip(id: UpgradeId, stacks: number) {
    const def = ctx.loot.upgradeDefs.find((u) => u.id === id);
    if (!def) return null;
    const chip = h('span', `chip r-${def.rarity}`, icon(def.icon), stacks > 1 && h('b', '', String(stacks)));
    chip.tabIndex = 0;
    chip.setAttribute('aria-label', t.inventory.chip(t.upgrades[id].name, stacks));
    chip.dataset.act = `chip-${id}`;
    chip.addEventListener('click', onPick(`chip-${id}`, () => {}));
    describe(chip, () => upgradeTip(def, stacks), taken);
    return chip;
  }
  function statRow(stat: StatKey) {
    const v = ctx.player.stats[stat], d = base ? v - base[stat] : 0;
    const cls = Math.abs(d) < 1e-6 ? '' : (STAT_INFO[stat].lowerIsBetter ? d < 0 : d > 0) ? 'good' : 'bad';
    return h('div', `stat-row ${cls}`, h('dt', '', t.stats[stat]), h('dd', '', formatStat(stat, v)));
  }

  function build() {
    dirty = false;
    fillDetail = null;
    const active = document.activeElement as HTMLElement, focused = el.contains(active) ? active.dataset.act : undefined;
    const bagIndex = [...bag.querySelectorAll('.bag-item')].indexOf(active);
    tip.hide();
    const { loot } = ctx;
    worn.replaceChildren(...GEAR_SLOTS.map(wornCell));
    guns.replaceChildren(...[0, 1, 2].map(gunCell));
    bagTitle.textContent = t.inventory.bag(loot.bag.length, BAG_SIZE);
    bag.replaceChildren(...Array.from({ length: BAG_SIZE }, (_, i) => bagCell(loot.bag[i])));
    const chips = [...loot.upgrades].map(([id, n]) => upgradeChip(id, n)).filter((c) => c !== null);
    taken.replaceChildren(...(chips.length ? chips : [h('p', 'hint', t.inventory.noUpgrades)]));
    stats.replaceChildren(...STAT_ORDER.map(statRow));
    purse.replaceChildren(icon('scrap'), h('b', '', formatBig(loot.scrap)));
    note.replaceChildren(message || (loot.bag.length ? modeText({
      mouse: t.inventory.mouseNote, gamepad: t.inventory.padNote, touch: t.inventory.touchNote,
    }) : t.inventory.gearDrops));
    const text = (fillDetail as (() => HTMLElement) | null)?.();
    if (!text) picked = '';
    el.classList.toggle('has-detail', !!text);
    detail.replaceChildren(...(text ? [text, h('div', 'detail-actions', ...detailButtons())] : []));
    if (!focused) return;
    // a scrapped item leaves the focus on its neighbour
    const items = bag.querySelectorAll<HTMLElement>('.bag-item');
    const next = el.querySelector<HTMLElement>(`[data-act="${focused}"]:not(:disabled)`) ?? (bagIndex >= 0 ? items[Math.min(bagIndex, items.length - 1)] : null);
    (next ?? el.querySelector<HTMLElement>('[data-act=back]'))?.focus({ preventScroll: true });
  }

  ctx.events.on('run:start', () => { base = { ...ctx.player.stats }; });
  ctx.events.on('loadout', () => { dirty = true; });
  return {
    el,
    show() {
      ({ ctx } = shell.owner);
      whose.replaceChildren(...(ctx.seats.length > 1 ? [playerTag(shell.owner)] : []));
      message = picked = ''; armed = 0; visible = true;
      build();
    },
    hide() { visible = false; tip.hide(); },
    update() {
      lost.hidden = !shell.owner.lost;
      if (dirty && visible) build();
    },
    key(code) {
      if (code === 'Tab') { shell.back(); return true; }
      if (code === 'KeyX' || code === 'PadX') {
        const target = ((code === 'KeyX' && el.querySelector('.bag-item:hover')) || document.activeElement) as HTMLElement | null;
        const item = ctx.loot.bag.find((g) => String(g.uid) === target?.dataset.uid);
        if (item) { ctx.audio.play('ui_click'); salvage(item); }
        return true;
      }
      return false;
    },
  };
}
