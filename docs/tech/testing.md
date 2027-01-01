# Testing

```bash
npm run typecheck
npm test
npm run build
```

## Screenshots

`tools/shot.mjs` opens the game in Chrome without a window, runs code in it and saves pictures. It starts its own server.

```bash
node tools/shot.mjs --q "planet=mossara&seed=1" --run "g.advance(3)" --out shots/a.png
```

- `ctx` is everything in the game, `g.advance(3)` plays 3 seconds.
- `--size 844x390 --touch 1` is a phone, `--pads 4` plugs in four gamepads.
- Another language: `--run "ctx.settings.set('language','uk')"`.
- Start the first run alone. It fills the Vite cache, and several at once would clash on an empty one.

`shots/` is not in git.

## Debug panel

Press `` ` `` in the game. Spawn enemies, jump to a wave, give weapons, cards and gear, open any screen, never die.

## Slow machines

Two tests are heavy (`enemies.waves`, `world-cull`). On a busy computer they can pass the limit of 5 seconds. Run them alone before you look for a bug.
