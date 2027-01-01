# Languages

English, Ukrainian, Russian, German, Spanish and French. The first start takes the language of the browser. Players change it in Settings, also in the middle of a run.

## How it works

- Every language is one file in `src/i18n/`. `en.ts` is the model: its type is `Texts`, and every other file must have the same shape. **A missing text is a compile error**, so a language cannot be half finished by accident.
- Code reads texts from `t`: `t.ui.close`, `t.hud.wave(2, 6)`.
- Sentences with a value are functions. So every language decides about word order, plurals and gender itself.
- Numbers on cards come from the data tables (`facts` in `src/combat/texts.ts`). A translation never contains a balance number, so texts and rules cannot disagree.
- `num()` writes numbers with the right decimal sign: 2.8 or 2,8.

## Rules for code

1. No texts in `src/ui` or anywhere else outside `src/i18n`.
2. Read `t` when the text is shown. Never keep a copy.
3. An element that is built once gets a function: `h('span', '', () => t.ui.pause)`. Then it changes together with the language. Screens that are rebuilt when they open can use plain strings.
4. Identify things by id, never by name.

## Names of gear

A name has up to three parts: prefix, thing, effect. `gearNames` in `src/i18n/text.ts` picks the adjective that fits the gender of the thing: "Потерта корона", "Потерті черевики", "Couronne usée".

## Add a language

1. Copy `src/i18n/en.ts` to `src/i18n/pl.ts` and translate it.
2. Add it to `TEXTS` and `LANG_NAME` in `src/i18n/index.ts`.
3. Run `npm test`. `tests/i18n.test.ts` checks all languages: no empty texts, every item has a name, same numbers as English.
4. Look at the menu, settings, cards and inventory in the game. Long words are the usual problem.

If the letters are missing in the heading font (Cyrillic was such a case), add the language to the font rule at the top of `src/ui/ui.css`.

The web page in `site/` and the debug panel are only in English.
