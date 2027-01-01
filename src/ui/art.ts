/** Drawn pieces: the title lettering and the small planet portraits. */
import type { PlanetId } from '../core/types';
import { PLANETS } from '../core/planets';
import { svg } from './dom';

/** Centre lines on a 44 x 64 cell, drawn with a 14-wide stroke. */
export const LETTERS: Record<string, string> = {
  R: 'M7 64V7H30L37 14V28L30 35H7M23 35L37 51V64',
  U: 'M7 0V50L14 57H30L37 50V0',
  G: 'M44 7H14L7 14V50L14 57H37V33H21',
  E: 'M44 7H7V57H44M7 32H37',
  S: 'M44 7H14L7 14V25L14 32H30L37 39V50L30 57H0',
  P: 'M7 64V7H30L37 14V32L30 39H7',
  H: 'M7 0V64M37 0V64M7 32H37',
};
const GAP = 11;

export function wordmark(): SVGElement {
  const row = (word: string, y: number) => {
    let x = 0, out = '';
    for (const ch of word) {
      if (ch === 'O') {
        // the O is the planet, seen from orbit with its night side
        out += `<g transform="translate(${x + 32} ${y + 32})"><clipPath id="wm-disc"><circle r="32"/></clipPath><circle r="32" class="wm-planet"/><path class="wm-night" clip-path="url(#wm-disc)" fill-rule="evenodd" d="M-40 -40H40V40H-40zM-26 -12A36 36 0 1 0 46 -12A36 36 0 1 0 -26 -12z"/></g>`;
        x += 64 + GAP;
      } else {
        out += `<path class="wm-letter" transform="translate(${x} ${y})" d="${LETTERS[ch]}"/>`;
        x += 44 + GAP;
      }
    }
    return out;
  };
  return svg(`<svg class="wordmark" viewBox="0 0 319 146" role="img" aria-label="Rouge Sphere">${row('ROUGE', 0)}${row('SPHERE', 80)}</svg>`);
}

const SURFACE: Record<PlanetId, string> = {
  mossara: '<circle cx="22" cy="24" r="9"/><circle cx="41" cy="17" r="5"/><circle cx="42" cy="40" r="11"/><circle cx="19" cy="46" r="6"/><circle cx="30" cy="35" r="3"/>',
  ruinara: '<path d="M8 48h48v-7h-7v-7h-7v-7h-6v-8h-8v8h-6v7h-7v7H8z"/><path d="M14 12l8-3 1 6-7 3zM44 10l9 5-4 5-7-5z"/>',
  cindral: '<path d="M4 26l12 5 7-9 10 7 8-14 5 3-8 17 10 6 14-6v6l-15 6-6 13-6-2 5-14-9-5-9 8-13-6-7-6z"/>',
  glacius: '<path d="M14 12l12 16-15 6zM34 6l5 20 13-6zM30 33l16 4-10 19zM16 42l10 4-3 13z"/>',
  arkholm: '<path d="M10 52V24h5v5h5v-5h5v9h4V16h4v5h5v-5h5v17h4v-9h5v5h5v28z"/><circle cx="17" cy="13" r="4"/>',
  yulheim: '<path d="M32 8l8 12h-4l7 10h-4l8 12H35v9h-6v-9H17l8-12h-4l7-10h-4z"/><circle cx="13" cy="20" r="2.5"/><circle cx="51" cy="16" r="3"/><circle cx="52" cy="46" r="2.500"/><circle cx="12" cy="44" r="3"/>',
};
export function planetDisc(id: PlanetId, cls = ''): SVGElement {
  const clip = `disc-${id}-${Math.random().toString(36).slice(2, 7)}`;
  return svg(`<svg class="disc ${cls}" viewBox="0 0 64 64" aria-hidden="true" style="--p:${PLANETS[id].color}">
    <clipPath id="${clip}"><circle cx="32" cy="32" r="30"/></clipPath>
    <g clip-path="url(#${clip})"><rect class="disc-base" width="64" height="64"/><g class="disc-marks">${SURFACE[id]}</g>
    <path class="disc-night" d="M44 0A40 40 0 0 1 0 50V64H64V0z"/></g></svg>`);
}
