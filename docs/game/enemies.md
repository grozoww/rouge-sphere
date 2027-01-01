# Enemies and waves

Health and damage are for strength ×1, wave 1. "Cost" is the price in the wave budget.

## Campaign

| Enemy | Health | Damage | Speed | Cost | What it does |
|---|---|---|---|---|---|
| Grub | 14 | 8 | 4.6 | 1 | The swarm. Runs at you and bites |
| Spitter | 26 | 13 | 3.4 | 2 | Keeps its distance, lobs acid at a marked spot |
| Hopper | 30 | 14 | 3.6 | 2 | Jumps onto a marked spot |
| Bomber | 18 | 28 | 5.2 | 2 | Runs up and explodes. Also hurts other monsters |
| Dasher | 36 | 18 | 4.2 | 3 | Charges along a line. Hits an obstacle: stunned |
| Burrower | 45 | 15 | 6.4 | 3 | Moves under the ground, comes up next to you and shoots |
| Floater | 40 | 18 | 4.0 | 3 | Flies, circles you, fires a beam |
| Shielder | 60 | 16 | 2.8 | 4 | Its shield stops shots from the front. Attack from behind |
| Brute | 120 | 26 | 2.5 | 6 | Slow and tough, smashes the ground |
| Broodmother | 110 | 10 | 2.2 | 7 | Stays back and gives birth to grubs |

## Ruinara

| Enemy | Health | Damage | Speed | Cost | What it does |
|---|---|---|---|---|---|
| Temple Mask | 32 | 15 | 4.2 | 3 | Flies, then charges along a line like a dasher |
| Totem | 58 | 11 | 2.2 | 4 | Three heads, each sends out a ring of 7 shots |
| Stone Sentinel | 100 | 22 | 3.1 | 5 | A statue until you are 6.5 m away, hit it, or 9 s have passed. Then it smashes the ground |

Grubs, hoppers and spitters live here too.

## Arkholm

| Enemy | Health | Damage | Speed | Cost | What it does |
|---|---|---|---|---|---|
| Crypt Rat | 13 | 8 | 5.2 | 1 | The swarm. Small and quick |
| Dead Archer | 32 | 13 | 3.2 | 3 | Keeps its distance and aims along a line on the ground. 0.4 s before the shot the line stops following you |
| Gargoyle | 58 | 15 | 4.4 | 4 | A statue like the sentinel (7.5 m, a hit, or 9 s). Then it flies around you, drops onto a marked spot and sends out a ring |
| Black Knight | 125 | 19 | 2.9 | 6 | Its blow runs on along a line of 9 m. Step aside |

Shielders and bombers live here too.

## Yulheim

| Enemy | Health | Damage | Speed | Cost | What it does |
|---|---|---|---|---|---|
| Yule Goblin | 15 | 8 | 4.8 | 1 | The swarm |
| Snowman | 30 | 12 | 2.9 | 2 | Two snowballs that slow: one where you run to, one where you are |
| Ticking Present | 20 | 27 | 5.2 | 2 | Lies in the snow, wakes up when you come close, explodes |
| Yule Cat | 40 | 17 | 5.0 | 3 | Circles you, then pounces |
| Frost Wraith | 38 | 13 | 3.8 | 3 | Flies, throws a fan of ice |
| Krampus | 95 | 22 | 3.8 | 5 | Charges, sometimes twice |
| Ice Golem | 135 | 26 | 2.3 | 6 | Smashes the ground and sends out a ring of frost |

## Bosses

| Boss | Health | Attacks |
|---|---|---|
| Hive Matriarch | 2000 | Acid barrage, births, long rush |
| Temple Titan | 1900 | Slam with a ring, a rain of boulders, a star of cracks: stand between two of them |
| Magma Colossus | 2200 | Slam with rings, fire bombs, flames |
| Frost Wyrm | 2400 | Fans of ice, dives under the ice, frost nova |
| Cursed King | 2400 | Rush, slam with rings, calls archers and rats, and rays of stolen light that turn around him: run with them or dash through one |
| Baron Humbug | 2150 | Presents, slam with rings, rush, coal volleys, sack of bombs and goblins |

At 50% health a boss roars and enters phase 2: 20% faster, with more shots, rings and births. Every strong attack is marked on the ground first. Rings can be crossed with a dash.

## Elites

Orange glow, 35% bigger. Health ×2.6, damage ×1.3. They pay 4 times the scrap and always drop a chest. None in wave 1, later up to 22% of the bought enemies.

## How a wave is built

1. Every wave has a **budget**. It buys enemies by cost. The newest type is favoured, so that each wave looks different.
2. The **swarm** comes on top: cheap enemies that make the crowd. None in boss waves.
3. Enemies arrive in **groups**, 14 to 24 m away from the players. A new group comes as soon as there is room, so that groups overlap.
4. The planet opens its enemy types step by step: 2 in wave 1, all of them in the wave before the boss.
5. The last ones **hunt** you: when 3 or fewer are left, or 14 s after the last one appeared. Arrows at the edge of the screen show the last 5.

In a wave with a [goal](objectives.md) extra groups come until the goal is reached. They fill the map to 70% of the usual crowd (40% for the puzzles) and drop nothing. Who takes longer than 40 s gets more, up to 130%. After the boss the crowd [grows all the time](objectives.md#the-ship). Killing them all does not end the wave, only the goal does.

| | First wave: budget, swarm, crowd | Last wave before the boss |
|---|---|---|
| Mossara | 34, 14, 13 | 78, 50, 23 |
| Ruinara | 34, 22, 16 | 84, 52, 26 |
| Cindral | 36, 48, 27 | 86, 73, 35 |
| Glacius | 34, 70, 42 | 76, 88, 57 |
| Arkholm | 30, 38, 25 | 72, 62, 37 |
| Yulheim | 20, 8, 12 | 85, 48, 27 |

"Crowd" is how many should be alive at once. 60 is the hard limit, 75 with the newborn.

Within a planet, health grows 8% and damage 2% per wave.

Source: `src/enemies/data.ts`, `src/enemies/waves.ts`, `src/enemies/brains.ts`, `src/enemies/bosses.ts`.
