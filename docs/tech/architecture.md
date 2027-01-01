# Architecture

TypeScript, [three.js](https://threejs.org) for 3D, plain DOM and CSS for the UI, Vite to build. No backend: the game is static files.

## Folders

| Folder | Job |
|---|---|
| `src/main.ts` | Starts everything, runs the main loop |
| `src/core/` | Types, game states, input, camera, planets, settings, co-op seats, sphere math |
| `src/combat/` | Player, weapons, shots, cards, gear, drops, Santa |
| `src/enemies/` | Monsters, bosses, waves |
| `src/objectives/` | Map goals, puzzles and altars: which wave has which goal, places, progress. A puzzle is a class with the `Puzzle` shape (`puzzle.ts`), things to carry are `Cargo` |
| `src/world/` | The planet: ground, props, pools, light, sky |
| `src/vfx/`, `src/audio/` | Particles and marks on the ground; sounds and music made in code |
| `src/ui/` | Menu, HUD, cards, inventory, touch controls, debug panel |
| `src/i18n/` | All texts in six languages |
| `public/models/` | 3D models, built by scripts in `tools/blender/` |
| `site/` | The web page around the game |

## `ctx`

One object, `ctx` (context), holds every system: `ctx.enemies`, `ctx.waves`, `ctx.vfx` and so on. Each system is made by a factory `createX(ctx)` and has some of these functions:

| Function | When |
|---|---|
| `update(dt)` | Every step of the simulation, only in state `playing` |
| `render(dt)` | Every frame, in every state |
| `view(ctx)` | Before each picture, once per player |
| `reset` | A new run or planet. The world has `load(planet)` instead |

In co-op every player has an own `ctx` with own player, weapons, loot, camera and input. The rest is shared. See [the contract](CONTRACT.md).

## One frame

1. Read the input.
2. If the state is `playing`: player, weapons, shots, enemies, goals, waves, drops, Santa, loot, world, effects, sound, UI. Then the game state.
3. Move the cameras.
4. `render` of all systems.
5. Draw one picture per player.

## Events

Systems talk through `ctx.events` instead of calling each other. Examples: `wave:start`, `goal:done`, `enemy:killed`, `player:hit`, `pickup`, `settings`. The full list with its data is in `src/core/events.ts`.

## Round world

Positions are 3D vectors on a sphere. "Up" is different everywhere. Use the helpers in `src/core/sphere.ts` (`moveOnSphere`, `surfaceDistance`, `directionTo`, `pointAt`, `randomAround`) and never a flat x and z.

## What is saved

Only in the browser (`localStorage`): `rouge-sphere:progress` (open planets) and `rouge-sphere:settings`. A run is not saved.

## Address options

| | |
|---|---|
| `?planet=cindral` | Starts a run there at once |
| `?seed=1` | The same random numbers every time |
| `?manual=1` | Stops the clock, tests move it |

## Publishing

Every push to `main` builds the site and the game and puts them on GitHub Pages (`.github/workflows/pages.yml`).

## Planets with walls

Ruinara and Arkholm. To get another one, give its theme a `layout.rooms` (see `RoomPlan` in `src/world/rooms.ts`).

| Part | File | What it does |
|---|---|---|
| Rooms | `src/world/rooms.ts` | Spreads points evenly and cuts out the area around each one. What is left between the cuts are the corridors |
| Walls | same | Models in a row, and a dense row of circles to bump into. So collision, shots and aim needed no new code |
| Ways | `src/world/nav.ts` | Cells 1 m wide. 4 times a second it counts the distance from every cell to the nearest player (1.6 ms), and every enemy reads its way from that |
| Sight | `findWay` in `src/enemies/sim.ts` | An enemy that does not see its prey gets a long `dist` and the way around as `toPlayer`. So every brain walks and none attacks, without knowing about walls |

`ctx.world.rooms` is empty and `ctx.world.ways` is `null` on open planets.
