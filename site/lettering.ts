import { LETTERS } from '../src/ui/art';

/** The rest of the alphabet of the title, as far as the planet names need it. Same grid: 64 high, 14-wide strokes. */
const MORE: Record<string, [width: number, path: string]> = {
  M: [60, 'M7 64V7H14L30 28L46 7H53V64'], A: [44, 'M7 64V14L14 7H30L37 14V64M7 40H37'], C: [44, 'M44 7H14L7 14V50L14 57H44'], I: [14, 'M7 0V64'],
  K: [48, 'M7 0V64M41 0V14L24 32L41 50V64M7 32H24'], N: [46, 'M7 64V7H14L32 57H39V0'], D: [44, 'M7 57V7H30L37 14V50L30 57Z'], L: [40, 'M7 0V57H40'], Y: [44, 'M7 0V24L14 31H30L37 24V0M22 31V64'],
};
const GAP = 11;

/** A word in the lettering of the game. Every O is a planet with its night side. */
function row(word: string, y: number): [width: number, svg: string] {
  let x = 0, out = '';
  for (const ch of word) {
    if (ch === 'O') {
      out += `<g transform="translate(${x + 32} ${y + 32})"><circle class="disc" r="32"/><clipPath id="disc"><circle r="32"/></clipPath><path class="night" clip-path="url(#disc)" fill-rule="evenodd" d="M-40 -40H40V40H-40zM-26 -12A36 36 0 1 0 46 -12A36 36 0 1 0 -26 -12z"/></g>`;
      x += 64 + GAP;
      continue;
    }
    const [width, path] = MORE[ch] ?? [44, LETTERS[ch]!];
    out += `<path class="stroke" pathLength="1" transform="translate(${x} ${y})" d="${path}"/>`;
    x += width + GAP;
  }
  return [x - GAP, out];
}
export function lettering(text: string): string {
  const rows = text.split(' ').map((word, i) => row(word, i * 80));
  return `<svg class="lettering" viewBox="0 0 ${Math.max(...rows.map(([w]) => w))} ${rows.length * 80 - 16}" aria-hidden="true">${rows.map(([, s]) => s).join('')}</svg>`;
}
