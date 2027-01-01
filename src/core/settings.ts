import { isLang, pickLanguage, setLanguage, type Lang } from '../i18n';
import type { EventBus } from './events';

export interface Settings {
  language: Lang;
  master: number; sfx: number; music: number;
  quality: 'low' | 'medium' | 'high';
  screenShake: number;
  damageNumbers: boolean;
  /** Fire without holding the button. */
  autoFire: boolean;
  /** Aim at the nearest enemy instead of the mouse. */
  autoAim: boolean;
  showFps: boolean;
  /** 0.7 = close, 1.4 = far */
  cameraZoom: number;
  /** Gamepad rumble and phone vibration. */
  vibration: boolean;
}
export const DEFAULT_SETTINGS: Settings = {
  language: 'en', master: 0.7, sfx: 0.8, music: 0.5, quality: 'high', screenShake: 1, damageNumbers: true,
  autoFire: false, autoAim: false, showFps: false, cameraZoom: 1, vibration: true,
};
/** The language of the browser. Phones start on medium quality, and shoot by themselves so one thumb is enough to play. */
const defaults = (): Settings => ({
  ...DEFAULT_SETTINGS, language: pickLanguage(navigator.languages), ...(matchMedia('(pointer: coarse)').matches ? { quality: 'medium', autoFire: true } : {}),
});
const KEY = 'rouge-sphere:settings';
const RANGE: Partial<Record<keyof Settings, [number, number]>> = {
  master: [0, 1], sfx: [0, 1], music: [0, 1], screenShake: [0, 1.5], cameraZoom: [0.7, 1.4],
};

/** Keeps only known keys with sane values, so an old or broken save can never stop the game from starting. */
export function cleanSettings(saved: unknown, base: Settings): Settings {
  const out: Settings = { ...base };
  if (!saved || typeof saved !== 'object') return out;
  for (const key of Object.keys(base) as (keyof Settings)[]) {
    const v = (saved as Record<string, unknown>)[key], range = RANGE[key];
    if (typeof v !== typeof base[key]) continue;
    if (key === 'language' && !isLang(v)) continue;
    if (key === 'quality' && !['low', 'medium', 'high'].includes(v as string)) continue;
    if (range && !((v as number) >= range[0] && (v as number) <= range[1])) continue;
    Object.assign(out, { [key]: v });
  }
  return out;
}

export class SettingsStore {
  readonly values: Settings;
  constructor(private events: EventBus) {
    let saved: unknown;
    try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* broken save: use defaults */ }
    this.values = cleanSettings(saved, defaults());
    setLanguage(this.values.language);
  }
  set<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.values[key] = value;
    this.save();
  }
  /** The language stays: nobody wants to read the next screen in another one. */
  reset() { Object.assign(this.values, defaults(), { language: this.values.language }); this.save(); }
  private save() {
    setLanguage(this.values.language);
    try { localStorage.setItem(KEY, JSON.stringify(this.values)); } catch { /* private mode */ }
    this.events.emit('settings', {});
  }
}
