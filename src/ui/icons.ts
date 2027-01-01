/** Every icon is drawn here: solid, 45-degree cuts, one colour (currentColor). */
import type { GearSlot, UpgradeDef, WeaponId } from '../core/types';
import { svg } from './dom';

const p = (d: string) => `<path fill-rule="evenodd" d="${d}"/>`;

const GLYPHS = {
  // upgrades
  damage: p('M12 1l2.5 7L22 6l-5 6 5 6-7.500-2L12 23l-2.500-7L2 18l5-6-5-6 7.500 2z'),
  speed: p('M3 4h5l6 8-6 8H3l6-8zM11 4h5l6 8-6 8h-5l6-8z'),
  heart: p('M4 4h5l3 3 3-3h5l2 3v5L12 22 2 12V7z'),
  shield: p('M12 1.500l8.500 3V12L17 18l-5 4.500L7 18l-3.500-6V4.500zM12 5.500v12.500l2.500-2.500L17 11.500V7.300z'),
  crit: p('M10.500 1h3v6h-3zM10.500 17h3v6h-3zM1 10.500h6v3H1zM17 10.500h6v3h-6zM12 8.500l3.500 3.500-3.500 3.500L8.500 12z'),
  multi: p('M12 1l2.500 4v13h-5V5zM4.500 7L7 11v10H2V11zM19.500 7l2.500 4v10h-5V11z'),
  pierce: p('M1 10.300h7.500v3.400H1zM10 2h3v7h-3zM10 15h3v7h-3zM14.500 10.300H17V6.500l6 5.500-6 5.500v-3.800h-2.500z'),
  area: p('M8 2h8l6 6v8l-6 6H8l-6-6V8zM9.200 5L5 9.200v5.600L9.200 19h5.600l4.200-4.200V9.200L14.800 5zM10 8.500h4l1.500 1.500v4L14 15.500h-4L8.500 14v-4z'),
  magnet: p('M3.500 2h6v3.500h-6zM14.500 2h6v3.500h-6zM3.500 7.500h6V12l1.500 2h2l1.500-2V7.500h6V14L15 21H9l-5.500-7z'),
  luck: p('M5 2.500h14L21.500 5v14L19 21.500H5L2.500 19V5zM6.500 6.500v3.200h3.200V6.500zM14.300 6.500v3.200h3.200V6.500zM10.400 10.400v3.200h3.200v-3.200zM6.500 14.300v3.200h3.200v-3.200zM14.300 14.300v3.200h3.200v-3.200z'),
  fire: p('M13 1l5 7 2.500 6L17 20l-5 3-5-3-3.500-6L7 8.500 9.500 12zM12 13l-3 4 3 3.500 3-3.500z'),
  ice: '<path d="M12 1.500v21M2.900 6.750l18.200 10.500M21.100 6.750L2.900 17.250" stroke="currentColor" stroke-width="3" fill="none"/>' + p('M12 6.500l5 5.500-5 5.500L7 12z'),
  bolt: p('M14.500 1L4 14h6l-2 9L20 9.500h-7z'),
  poison: p('M12 1l7.500 10v6L15 22.500H9L4.500 17v-6zM8 11.500V15h3v-3.500zM13 11.500V15h3v-3.500zM10.500 17v2.500h3V17z'),
  dash: p('M1.500 5.500H9v3H1.500zM4 10.500h7v3H4zM1.500 15.500H9v3H1.500zM11.500 3.500h5l6 8.500-6 8.500h-5l5.500-8.500z'),
  vampire: p('M2.500 4h19v5L18.500 12.500 16.500 21l-3-8.500h-3l-3 8.500-2-8.500L2.500 9z'),
  drone: p('M1.500 4H9v3H1.500zM15 4h7.500v3H15zM4 8h3.500l2 2.500h5l2-2.500H20l-3 6-2 5H9l-2-5zM10.300 12.500v3.500h3.400v-3.500z'),
  weapon: p('M1.500 6H15V4h3v2h4.500v6H15l-1 2.500h-3.500L9 21H4l2-8H1.500z'),
  scrap: p('M7 3h10l5 9-5 9H7l-5-9zM9.500 8L7 12l2.500 4h5L17 12l-2.500-4z'),
  firerate: p('M1.500 2.500h12l4 3-4 3h-12zM6.500 9.500h12l4 2.500-4 3h-12zM1.500 16h12l4 2.750-4 2.750h-12z'),
  // gear
  helmet: p('M9 2.500h6l5.500 7V18L17 21.500H7L3.500 18V9.500zM7 10.500v4L9 17h6l2-2.500v-4z'),
  suit: p('M8 2l2 3h4l2-3 6 3.500V12l-3.500 1v9h-13v-9L2 12V5.500zM9.500 9.500V14h5V9.500z'),
  boots: p('M5 2h8v10.500l6.500 2L22 17.500v1H5zM5 20h17v2.500H5z'),
  core: p('M12 1.500l9 5.250v10.500L12 22.500l-9-5.250V6.750zM12 5.500L6.500 8.700v6.600L12 18.500l5.500-3.200V8.700zM12 8.500l3 3.500-3 3.500L9 12z'),
  // interface
  skull: p('M6.500 2h11L21.500 6v8L18 17v5H6v-5l-3.500-3V6zM6.500 8.500v4H10v-4zM14 8.500v4h3.500v-4zM11 17.500V22h2v-4.500z'),
  globe: '<path d="M8 2.500h8L21.500 8v8L16 21.500H8L2.500 16V8zM12 2.500L8.500 8v8l3.500 5.500 3.500-5.500V8zM2.500 12h19" stroke="currentColor" stroke-width="2.200" fill="none"/>',
  lock: p('M7 10V6l3-4h4l3 4v4h3.500v12h-17V10zM10 10h4V7l-1-1.700h-2L10 7zM10.700 13.500v5h2.600v-5z'),
  salvage: p('M3 3h7l2 3 2-3h7v5l-6 4 6 4v5h-7l-2-3-2 3H3v-5l6-4-6-4z'),
  move: p('M12 1.500l4.500 5h-3v4h4v-3l5 4.500-5 4.500v-3h-4v4h3l-4.500 5-4.500-5h3v-4h-4v3L1.500 12l5-4.500v3h4v-4h-3z'),
  pause: p('M5 3h5v18H5zM14 3h5v18h-5z'),
  thumb: p('M9 2h6l3 3v8l3 3v6H6l-4-8 3-2 2 2V5zM10 5.500v4h4v-4z'),
  arrow: p('M12 1l10 13h-6v9H8v-9H2z'),
  // map goals
  beacon: p('M12 1l4.500 6-4.500 6-4.500-6zM2 13h4l6 5 6-5h4v4l-5.500 5.500h-9L2 17z'),
  cell: p('M8 1h8v3H8zM5.500 5.500h13v13h-13zM13.800 6.500l-6 6.300h3.400L10 17.500l6-6.500h-3.400zM8 20h8v3H8z'),
  dock: p('M9.500 1.500h5v6.500h4.700L12 15.500 4.800 8h4.700zM2 14h3.500v5h13v-5H22v8.500H2z'),
  sign: p('M12 1l8 8-8 8-8-8zM12 5L8 9l4 4 4-4zM2 18.500h20V22H2z'),
  plate: p('M10 1h4v6h4.500L12 13.500 5.500 7H10zM2 15h20v3.500h-2.500V22h-15v-3.500H2z'),
  mirror: p('M13 1a7.500 7.500 0 1 1-.1 0zM13 4a4.500 4.500 0 1 0 .1 0zM11.500 17h3v2.500H19V22.500H7v-3h4.500zM0 2l5 2.500-1 2L0 5z'),
  stone: p('M4 2h16v4H4zM5.500 7.500h13v9h-13zM12 9l-3 3 3 3 3-3zM4 18h16v4H4z'),
  ship: p('M8 3.500h8l2.500 5.500L23 12v3l-5 3H6l-5-3v-3l4.500-3zM9.700 6L8.500 9h7l-1.200-3zM7.500 19.500H11L9.500 23h-3zM13 19.500h3.500l1 3.500h-3z'),
  altar: p('M12 .5L16 5l-4 4.500L8 5zM3 11h18v3.200h-3v5.300h3v3.200H3v-3.200h3v-5.300H3zM9.200 14.200v5.300h5.600v-5.300z'),
  chest: p('M5 3h14l3 5v3.500H2V8zM2 13h7.500v3h5v-3H22v8.500H2zM11 12.500h2v2h-2z'),
  pad: p('M6 5h12l4 5v9h-4l-3-4H9l-3 4H2v-9zM6 8.500v2H4.500v2H6v2h2v-2h1.500v-2H8v-2zM16 8.500v2h2v-2zM14 11v2h2v-2z'),
  mouse: p('M8 1h8l5 5v11l-5 6H8l-5-6V6zM6 7v3h4.700V4H9zM13.300 4v6H18V7l-3-3z'),
};
export type IconId = keyof typeof GLYPHS;
export type UpgradeIcon = UpgradeDef['icon'];

const WEAPONS: Record<WeaponId, string> = {
  blaster: p('M4 6h24V3h7v3h9v7H29l-2 4h-7l-2 6H9l3-9H4zM31 8.500v2h10v-2z'),
  scatter: p('M2 7h11l2-2h31v4.500H19V11h27v4.500H27L25 19h-7l-2-3h-4l-5 5H2z'),
  pulse: p('M2 7h8V4h24v3h12v4H34v4h-3l-2 7h-5v-7h-5l-2 6h-7l2-6h-2L2 17zM14 7v2.500h3V7zM20 7v2.500h3V7zM26 7v2.500h3V7z'),
  rail: p('M1 9h10l2-3h34v3H19v3h28v3H29v4h-7v-4h-6l-2 6H7l2-6H1z'),
  arc: p('M2 8h18v7h-3l-2 7H8l2-7H2zM22 3h4v17h-4zM28 5.500h4v12h-4zM34 8h4v7h-4zM40 10h7v3h-7z'),
  launcher: p('M2 5h30l4-3h10v16H36l-4-3h-7l-2 7h-7l2-7h-5l-4 4H2zM39 6v8h3.500V6z'),
  flamer: p('M2 10h4V5l3-2h12l3 2v3h10V5h4v11h-4v-3h-6l-2 8h-7l1-4H9l-3-2v-1H2zM41 4l6.500 6.500L41 17l1.500-6.500z'),
  disc: p('M2 9h17l2 6h-4l-2 7H8l2-7H2zM30 1.500h8l7 7v7l-7 7h-8l-7-7v-7zM32 8.500l-2 2v3l2 2h4l2-2v-3l-2-2z'),
  snowball: p('M2 9h15V7l-3-4h13l-3 4v2h11l4-3h7v13h-7l-4-3H22l-2 6h-6l1-6H9l-3 3H2zM16 0h9v2h-9z'),
  icicle: p('M2 8h16V5h8v3h5V6l16 5.500L31 17v-2h-5v3h-8l-2 5H9l2-6H2z'),
  cane: p('M2 9h5v5H2zM9 9h5v5H9zM16 9h5v5h-5zM23 9h5v5h-5zM30 9h5v5h-5zM37 9h3v5h-3zM42 14V8.500L38.500 5 36 7.500 32.500 4 37 0h4l6 6v8zM18 16h6l-2 6h-6z'),
  gift: p('M2 6h27v13h-8l-1 4h-6l1-4H2zM7 8.500v8h3v-8zM13 8.500v8h3v-8zM31 8h6v5h-6zM39 8h7v5h-7zM31 15h6v6h-6zM39 15h7v6h-7zM33 2h4l1 3 1-3h4l-2 4h-6z'),
};

export const icon = (id: IconId, cls = '') => svg(`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${GLYPHS[id]}</svg>`);
export const weaponIcon = (id: WeaponId, cls = '') => svg(`<svg class="icon gun ${cls}" viewBox="0 0 48 24" fill="currentColor" aria-hidden="true">${WEAPONS[id]}</svg>`);
export const gearIcon = (slot: GearSlot) => icon(slot);
