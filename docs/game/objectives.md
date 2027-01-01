# Map goals and altars

From wave 2 on most waves ask you to go somewhere. The goals take turns, and a wave of plain fighting comes in between.

## Which wave has which goal

| Wave | Mossara | Ruinara | Cindral | Glacius | Arkholm | Yulheim |
|---|---|---|---|---|---|---|
| 1 | fight | fight | fight | fight | fight | fight |
| 2 | beacons | signs | cells | beacons | light | cells |
| 3 | cells | beacons | beacons | cells | beacons | beacons |
| 4 | fight | plates | fight | fight | plates | fight |
| 5 | beacons | fight | cells | beacons | fight | cells |
| 6 | **boss, ship** | signs | beacons | cells | light | beacons |
| 7 | | **boss, ship** | **boss, ship** | fight | beacons | **boss, ship** |
| 8 | | | | **boss, ship** | **boss, ship** | |

`GOALS.from` is the first wave with a goal. `GOALS.cycle` is the order on each planet.

## Rules for all goals

- New enemies keep coming until the goal is reached. Killing everybody does not end the wave.
- These extra enemies drop nothing, so waiting does not pay.
- The map is kept at 70% of the usual crowd, at the three puzzles at 40%. This grows if you take long: from 40 s on, up to 130% after 100 s. Then it stays there. The ship has [its own rule](#the-ship).
- Hard limit: no new group members while 60 enemies are alive. Only births (broodmothers) and the elites of a duel altar can go a little above it. See `GROWTH`, `SHIP.horde` and `WAVES.goalCrowd`.
- When the goal is reached, the rest dies and a chest appears (rare or better).
- Arrows at the edge of the screen show every place and the distance. A beam of light marks it from far away.

## Beacons

Light 3 beacons, in any order. They stand 40 m from a common middle, far apart from each other.

- Stand in the 4 m circle for 4 s. Two players are twice as fast.
- When you leave, the progress runs back in 8 s.
- A lit beacon heals everybody by 8%, deals 20 damage within 9 m and pushes the crowd away.

## Cells

Carry 2 energy cells to the dock. Each lies 48 m from it.

- Walk over a cell to pick it up. You can still shoot, but you are 25% slower.
- The dash button throws the cell 10 m in the direction you aim. Into the dock counts. Throw and run after it, or throw it to a teammate.
- Who goes down drops the cell. It never lands in a pool.

## Signs

Only on Ruinara. Four stones flash one after the other, each with its own note. Step on them in the same order.

- They stand in a room 18 m or more away. The show waits until somebody is there, so nobody misses the start of it.
- The order is random in every game. It shows after 1.2 s, and the four flashes take 3.2 s. Nothing counts before that.
- Stand on a stone for 0.4 s. Running over it is no mistake.
- The stones you have not found yet flash again when nothing happened for 5 s.
- A wrong stone puts all of them out, calls 3 enemies plus 1 per player, and shows the same order again.
- In co-op everybody can step on a stone.

## Plates

On Ruinara and Arkholm. Press 3 plates at the same moment, for 0.8 s.

- Each plate is in its own room. Two stones lie about 26 m from the middle between them. Carry or throw them like cells. A stone on a plate stays there.
- A player presses a plate while they stand on it. So alone: two stones and you. Three friends need no stone.
- A heavy enemy presses it too (sentinel, totem, knight). You can lure one onto a plate.

## Light

Only on Arkholm. A lamp shines at one of the mirrors. Lead the light over **every** mirror and then to the gate.

- Everything stands in one room, never in the one where you are. 3 mirrors, from wave 5 on 4.
- Stand in the circle of a mirror and it turns to its next stop every 0.9 s. It stops when you leave. The arrow on the ground shows where it looks. Running through turns nothing.
- A mirror can look at every other mirror and at the gate, never into nothing. So every start can be solved, mostly in more than one way.
- If the light reaches the gate too early, the gate stays shut and a message says what is missing. There is no other punishment.
- When all mirrors are lit and the light is at the gate, it opens in 2 s. The mirrors stand still then, so nobody can break it.
- The light burns enemies: 5 damage, 4 times a second. It never hurts players. Lead the crowd through it.
- In co-op everybody can turn another mirror at the same time.

## The ship

After the boss your ship lands about 80 m away. Run there and stand in the circle for 2 s. In co-op everybody who can stand should be there: with half the team it takes twice as long.

- 3 chests are on board. Every 11 s one is lost. The plate at the top shows how many are left.
- Being late costs chests, and the planet fights back: **the longer you stay, the more of them come.** The map starts at 70% of the usual crowd and is full (60 enemies) after 50 s.
- From 10 s on they also get worse: more of the strong types, up to 22% elites, and groups follow faster. They drop nothing.
- A roar and a message warn you after 15, 30 and 45 s.
- On board you heal 30%.

## Altars

One per wave from wave 2 on, not in the boss wave. Stand in the circle for 1.8 s to accept, or walk past. The plate shows the offer when you are near. The kind is random.

| Altar | You give | You get |
|---|---|---|
| Blood | 30% of your full health, only if you have more than that | A chest |
| Duel | 2 elites attack, 1 more for every extra player | Each drops a chest |
| Greed | 50% more enemies in this wave | Everybody picks one more card after the wave |
| Trade | 30 scrap, plus 20 for every wave number | A chest |

Source: `src/objectives/data.ts`. All numbers and the order are there.
