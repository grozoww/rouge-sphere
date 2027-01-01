# Planets

| | Mossara | Ruinara | Cindral | Glacius | Arkholm | Yulheim |
|---|---|---|---|---|---|---|
| Look | Glowing jungle | Closed temple: rooms and corridors | Lava and basalt | Ice and crystal | Night castle: walls, yards, gardens | Winter holiday |
| Radius | 28 m | 46 m | 32 m | 36 m | 48 m | 31 m |
| Once around | 176 m | 289 m | 201 m | 226 m | 302 m | 195 m |
| Waves | 6 | 7 | 7 | 8 | 8 | 7 |
| Boss | Hive Matriarch | Temple Titan | Magma Colossus | Frost Wyrm | Cursed King | Baron Humbug |
| Strength | ×1 | ×1.3 | ×1.7 | ×2.6 | ×3 | ×1.1 |
| Dangerous pools | 7 to 9 | 6 to 8 | 8 to 10 | 8 to 10 | 7 to 9 | 6 to 8 |

- **Strength** multiplies enemy health. Enemy damage gets 40% of it. Swarm enemies get only a part of the health, so that later planets can send many.
- **Pools** (acid, quicksand, lava, icy water, a cursed moat, hot cocoa) hurt: 5 damage × strength every 0.5 s. A dash crosses them safely.
- **Obstacles** block you, walking enemies and most shots.

At the normal 7.5 m/s it takes about 12 seconds to run to the other side of Mossara.

## Ruinara, the temple planet

The second planet, and the first closed one. The jungle of Mossara has swallowed an old temple.

- 34 places: 30 rooms with walls, and 4 small squares without. Corridors 6 m wide run between all of them. Another game has another plan.
- Every room has 2 or 3 doors, 5 m wide. Every place can be reached (a test checks it).
- **Goals stand in rooms.** The 10 widest rooms are kept free for them. Plants, columns and quicksand are in the others.
- **Walls stop** you, enemies and shots, also the flying masks. A thrown stone flies over them, and so do acid and boulders.
- **Enemies find the way** around walls and attack only when they see you. They appear where the way to you is shorter than 38 m.
- Automatic aim ignores enemies behind a wall.
- Three own enemies and the Temple Titan. Grubs, hoppers and spitters came over from Mossara.
- Two [puzzles](objectives.md#signs) take turns with the beacons. There are no energy cells here.
- Who was already past Mossara in an older save finds Ruinara open.

## Arkholm, the castle planet

The last planet, after Glacius. The king stole the light and shut the gates. It is built like Ruinara, with the same rules for walls, doors and ways.

- 36 places: 32 rooms and 4 small squares. The widest rooms are kept free for goals.
- Four own enemies and the Cursed King. Shielders and bombers serve him too.
- Its puzzle is [light](objectives.md#light): turn mirrors until the light reaches the gate. Beacons and plates take turns with it.
- Who beat Glacius in an older save beats it once more to open Arkholm, because only the open planets are saved.

## Yulheim, the holiday planet

- In the menu from 1 December to the end of February. `?planet=yulheim` in the address opens it at any time.
- Open from the start. It is one planet, is not part of the campaign and is not saved.
- Its own hero (an elf), 4 own weapons and 7 own enemies.
- **Santa** flies over after 14 s, then every 34 to 46 s. He drops 6 presents: health, scrap, 3 bombs that only hurt monsters, and with a 35% chance a chest.

Source: `src/core/planets.ts`, `src/world/rooms.ts`, `src/core/season.ts`, `src/world/themes.ts`, `src/combat/santa.ts`.
