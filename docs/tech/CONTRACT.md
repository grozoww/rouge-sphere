# Rouge Sphere: team contract

Browser roguelike shooter. An alien in a space suit runs on a small spherical planet and clears waves of other aliens.
After each wave: pick 1 of 3 power-ups. Gear and weapons drop from elites, bosses and chests. Last wave = boss. 5 planets, one after another, the build carries over. Planets with `holiday` are outside this order: open only in their season (`src/core/season.ts`), one planet, never saved. Each planet names its own weapons, swarm enemy and hero model in `src/core/planets.ts`.
Look: stylised low-poly, chunky toy shapes, saturated glow accents over darker bodies, strong silhouettes, readable from a camera ~20 m above.

Stack: TypeScript (strict), three.js 0.188, Vite, plain DOM + CSS for UI. No new dependencies.

## Folders (edit ONLY your own)
| Owner | Folders |
|---|---|
| lead | `src/core/`, `src/i18n/`, `src/main.ts`, `index.html`, `tools/shot.mjs`, `docs/`, configs, `package.json` |
| art | `tools/blender/`, `public/models/` |
| combat | `src/combat/`, `tests/combat*` : player, weapons, projectiles, loot, upgrades, gear |
| enemies | `src/enemies/`, `tests/enemies*` : enemies, bosses, waves |
| objectives | `src/objectives/`, `tests/objectives*` : map goals, puzzles, altars, which wave has what |
| world | `src/world/`, `src/vfx/`, `src/audio/`, `tests/world*` : planets, sky, light, hazards, particles, sound |
| ui | `src/ui/`, `tests/ui*` : menu, settings, HUD, reward, inventory, debug panel |

Everyone works in the same checkout at the same time. Need a change in someone else's file or in core? Do NOT edit it: work around it and list it in your final report under "Requests to lead".
Do not run git commands. Do not stop processes you did not start. Never touch the user's open Blender window.

## Rules
- `src/core/types.ts` is the contract. Your factory functions (`createX(ctx)`) must keep their names and return those interfaces.
- Factories only store `ctx`. Other systems do not exist yet at that moment; use them from `update`, `render`, `reset`, `load` or event handlers.
- `update(dt)` runs only in state `playing`. `render(dt)` runs every frame in every state (real time).
- Use `ctx.rng` for gameplay randomness (seeded). `Math.random` only for pure visuals.
- Sphere math is in `src/core/sphere.ts`: `moveOnSphere`, `directionTo`, `surfaceDistance`, `pointAt`, `randomAround`, `orient`... Never treat the world as flat.
- No allocations in hot loops (reuse vectors, pool objects). Target: 60 fps with 120 enemies and 200 projectiles. Use InstancedMesh for anything numerous. Dispose GPU resources on planet change.
- React to `events` instead of calling into unrelated systems. Audio and UI should be almost fully event-driven.
- Other modules may still be stubs while you work. Code against the interface, not against the stub.
- Static numbers (weapons, enemies, upgrades) go in data tables, separate from logic.
- All texts live in `src/i18n/`, in every language, and are read from `t` when they are shown. See [languages.md](languages.md).
- Do not leave TODOs or dead code. Comments only for things the code cannot say.

## Checking your work
- `npx tsc --noEmit` (ignore errors in folders you do not own), `npx vitest run tests/<yours>`
- `node tools/shot.mjs --q "planet=mossara&seed=1" --run "g.advance(3)" --out shots/<you>-1.png` : headless Chrome with its own server. Read the header of that file. Then LOOK at the PNG with the Read tool.
  In `--run`: `ctx` = everything, `g.advance(sec)` = simulate. Example: `ctx.debug.godMode=true; ctx.enemies.spawn('brute'); g.advance(2)`.
  Add `--realtime 5` to measure fps. Put pictures only in `shots/`, with your name as prefix.

## Controls
- Mouse + keyboard: WASD move, mouse aim, LMB fire, Space dash, 1/2/3 or wheel switch weapon, R reload, Tab inventory, Esc pause, Backquote debug panel.
- Gamepad (Xbox names): left stick move, right stick aim, RT fire, A or LT dash, LB/RB or d-pad left/right previous/next weapon, X reload, Y or View inventory, Menu pause.
- Touch: left thumb moves, right thumb aims and fires, on-screen buttons for dash, weapons, inventory, pause. Fires by itself at near enemies (setting `autoFire`).
- Co-op: every player has one gamepad with the controls above. Keyboard and mouse can take one seat in a game for two.
- Test on a phone in the same Wi-Fi: `npm run dev:phone`, then open the Network address it prints.

## Co-op (2 to 4 players, split screen)
- `ctx.seats` holds the players of the run: 1 in solo, 2 to 4 in co-op. Every seat has its own `ctx`, made from the main one, with its own `input`, `camera`, `rig`, `events`, `player`, `weapons`, `loot` and `seat`. The rest is shared.
- The main `ctx` speaks for the first player. Shared systems (enemies, waves, drops, world, vfx, audio) must loop over `ctx.seats` or use `nearestSeat`, `randomSeat`, `quake` from `src/core/coop.ts`. Never use `ctx.player` or `ctx.rig` there.
- Systems of one player are created once per seat with the seat `ctx`. Its `events` bring all global events, but only that player's own `player:*`, `weapon:fired`, `pickup`, `loadout` and `gear:found`. Shared listeners read `seat` from the event. `by` on `enemy:hit` and `enemy:killed` is the seat that did it.
- `update(dt)` and `render(dt)` run once per frame. `view(ctx)` runs before each picture, once per seat: put everything there that depends on the camera or on "the" player (culling, light, fog, uniforms).
- Down and up: a teammate within `COOP.helpRange` for `COOP.helpTime` seconds, or the end of the wave. All down = `gameover`. A downed player has `alive = false`: no moving, no shooting, no regeneration, no effects.
- Loot: `ctx.drops` puts pickups on the ground, `loot.gain()` gives them to one player. Scrap and chests go to everybody, health to the one who takes it.
- Team scaling is in `TEAM` in `src/enemies/data.ts`.
- Devices: `src/core/party.ts` has the rules, `SeatInput` reads exactly one device. A lost pad pauses the game, and a free pad that presses a button takes the seat. A pad that comes back goes to its old player. After "Resume" without it the seat is `away`: nobody waits for that player until a pad is back.
- UI: one `.pane` per player for HUD and rewards, sized by `src/ui/pane.ts`. The browser has only one focus, so the reward cards of a pane keep their own selection (`.sel`).
- Test with fake pads: `node tools/shot.mjs --pads 4 --run "ctx.game.startRun('mossara',[0,1,2,3]); g.advance(3)" --out shots/x.png`
