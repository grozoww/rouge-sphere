import { de } from './de';
import { en, type Texts } from './en';
import { es } from './es';
import { fr } from './fr';
import { ru } from './ru';
import { uk } from './uk';

const TEXTS = { en, uk, ru, de, es, fr } satisfies Record<string, Texts>;
export type Lang = keyof typeof TEXTS;
export const LANGS = Object.keys(TEXTS) as Lang[];
/** Every language by its own name, so that people find theirs. */
export const LANG_NAME: Record<Lang, string> = { en: 'English', uk: 'Українська', ru: 'Русский', de: 'Deutsch', es: 'Español', fr: 'Français' };

export let lang: Lang = 'en';
/** The texts of the language in use. Read it when a text is shown and never keep a copy: the player can switch at any time. */
export let t: Texts = en;
export function setLanguage(to: Lang) { lang = to; t = TEXTS[to]; }

export const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);
/** The first language of the browser that the game speaks. */
export const pickLanguage = (wanted: readonly string[]): Lang => wanted.map((w) => w.toLowerCase().split('-')[0]).find(isLang) ?? 'en';

/** At most `digits` decimals, no trailing zeros, with the decimal sign of the language. */
export function num(v: number, digits = 1): string {
  const s = String(Number(v.toFixed(digits)));
  return s === '-0' ? '0' : s.replace('.', t.decimal);
}
