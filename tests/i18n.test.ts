import { afterEach, describe, expect, it } from 'vitest';
import { gearEffect, gearName, upgradeText, weaponText } from '../src/combat/texts';
import { GEAR_EFFECTS, GEAR_NOUN, GEAR_PREFIX } from '../src/combat/gearDefs';
import { UPGRADE_DEFS } from '../src/combat/upgradeDefs';
import { PLANETS } from '../src/core/planets';
import { DEFAULT_SETTINGS, cleanSettings } from '../src/core/settings';
import { GEAR_SLOTS, RARITIES, UPGRADE_IDS, WEAPON_IDS, type GearEffectId, type GearItem } from '../src/core/types';
import { LANGS, num, pickLanguage, setLanguage, t } from '../src/i18n';
import { en } from '../src/i18n/en';
import { formatStat, glueUnits } from '../src/ui/format';

afterEach(() => setLanguage('en'));

/** Every text of a dictionary with its path. Functions are called by the tests below. */
function strings(node: unknown, path = ''): [string, string][] {
  if (typeof node === 'string') return [[path, node]];
  return node && typeof node === 'object' ? Object.entries(node).flatMap(([k, v]) => strings(v, `${path}/${k}`)) : [];
}
function everyGearName(): string[] {
  const out: string[] = [];
  for (const slot of GEAR_SLOTS) for (const rarity of RARITIES) for (const prefix of GEAR_PREFIX[rarity]) for (const noun of GEAR_NOUN[slot]) {
    for (const effect of [undefined, ...(Object.keys(GEAR_EFFECTS) as GearEffectId[]).filter((e) => GEAR_EFFECTS[e] === slot)]) {
      out.push(gearName({ uid: 1, slot, rarity, mods: [], prefix, noun, effect } satisfies GearItem));
    }
  }
  return out;
}

describe.each(LANGS)('%s', (lang) => {
  it('has no empty text and no stray spaces', () => {
    setLanguage(lang);
    for (const [path, text] of strings(t)) {
      expect(text, path).not.toBe('');
      if (!path.startsWith('/units')) expect(text, path).toBe(text.trim());
    }
  });
  it('fills in every number of weapons, cards and gear', () => {
    setLanguage(lang);
    const texts = [...WEAPON_IDS.map(weaponText), ...(Object.keys(GEAR_EFFECTS) as GearEffectId[]).map(gearEffect)];
    for (const { weapons } of Object.values(PLANETS)) for (const u of UPGRADE_DEFS) texts.push(upgradeText(u, weapons));
    for (const text of texts) {
      expect(text).toMatch(/[.!]$/);
      expect(text).not.toMatch(/undefined|NaN|\$\{|  /);
      // 2.8 in English, 2,8 elsewhere
      if (lang !== 'en') expect(text).not.toMatch(/\d\.\d/);
    }
  });
  it('can name every item', () => {
    setLanguage(lang);
    const names = everyGearName();
    for (const name of names) expect(name).not.toMatch(/undefined|  |^ | $/);
    expect(new Set(names).size).toBe(names.length);
  });
  it('tells all weapons and all cards apart', () => {
    setLanguage(lang);
    expect(new Set(WEAPON_IDS.map((id) => t.weapons[id].name)).size).toBe(WEAPON_IDS.length);
    expect(new Set(UPGRADE_IDS.map((id) => t.upgrades[id].name)).size).toBe(UPGRADE_IDS.length);
  });
  it('puts the numbers of goals and altars into the text', () => {
    setLanguage(lang);
    const { goals: g } = t;
    for (const say of [g.beacons, g.cells, g.offer.blood, g.offer.duel, g.offer.trade]) expect(say(37)).toMatch(/37/);
    expect(g.offer.greed('50%')).toMatch(/50%/);
    expect(new Set(Object.values(g.altar)).size).toBe(4);
  });
  it('says the same numbers as English', () => {
    const numbers = () => UPGRADE_DEFS.map((u) => [u.id, (upgradeText(u, PLANETS.mossara.weapons).replace(/,(?=\d)/g, '.').match(/\d+(\.\d+)?/g) ?? []).sort()]);
    const expected = numbers();
    setLanguage(lang);
    expect(numbers()).toEqual(expected);
  });
});

it('words agree with the noun and the count', () => {
  const crown: GearItem = { uid: 1, slot: 'helmet', rarity: 'common', mods: [], prefix: 'worn', noun: 'crown' };
  setLanguage('uk');
  expect([gearName(crown), t.gear.kind('rare', 'boots')]).toEqual(['Потерта корона', 'Рідкісні черевики']);
  expect([1, 3, 6, 21].map(t.menu.waves)).toEqual(['1 хвиля', '3 хвилі', '6 хвиль', '21 хвиля']);
  setLanguage('fr');
  expect(gearName({ ...crown, effect: 'berserk' })).toBe('Couronne usée de la fureur');
});
it('numbers and units follow the language', () => {
  setLanguage('uk');
  expect([num(2.8), formatStat('moveSpeed', 7.5), formatStat('dashCooldown', 1.85)]).toEqual(['2,8', '7,5 м/с', '1,85 с']);
  expect(glueUnits('у радіусі 3,5 м на 2 с, 5 секунд')).toBe('у радіусі 3,5\u00a0м на 2\u00a0с, 5 секунд');
});
it('starts in the language of the browser', () => {
  expect(pickLanguage(['uk-UA', 'en'])).toBe('uk');
  expect(pickLanguage(['pl', 'de-AT', 'en'])).toBe('de');
  expect(pickLanguage(['ja'])).toBe('en');
  expect(pickLanguage([])).toBe('en');
});
it('an unknown language in the save is ignored', () => {
  expect(cleanSettings({ language: 'xx' }, DEFAULT_SETTINGS).language).toBe('en');
  expect(cleanSettings({ language: 'ru' }, DEFAULT_SETTINGS).language).toBe('ru');
});
it('English is the default', () => expect(t).toBe(en));
