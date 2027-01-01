# Weapons and damage

You carry up to 3 weapons and start with the Star Blaster (on Yulheim the Snowball Popper). Ammo never runs out.

"Per second" is damage × projectiles × fire rate at level 1, common, one target, all projectiles hit. It does not count explosions on groups, jumps or piercing, so a low number can still be a strong weapon.

## Campaign

| Weapon | Damage | Shots per second | Per second | Range | What it does |
|---|---|---|---|---|---|
| Star Blaster | 9 | 5 | 45 | 26 m | Accurate and steady |
| Scatter Maw | 6.5 × 8 | 1.6 | 83.2 | 11 m | Wide blast, pushes the crowd back |
| Pulse Needler | 3.6 | 14 | 50.4 | 20 m | Very fast, a little wild |
| Rail Lance | 50 | 0.95 | 47.5 | 34 m | Instant beam through everything in line |
| Arc Coil | 8.5 | 3.5 | 29.8 | 13 m | Finds its target, jumps to 3 more, over cover. 20% shock |
| Boom Tube | 25 | 1.25 | 31.3 | 22 m | Rocket, explodes in 2.8 m |
| Dragon Spit | 2.1 | 20 | 42 | 7 m | Fire cone through everything, 30% burn |
| Boomer Disc | 15 | 1.5 | 22.5 | 12 m | Cuts on the way out and on the way back |

## Yulheim

| Weapon | Damage | Shots per second | Per second | Range | What it does |
|---|---|---|---|---|---|
| Snowball Popper | 10 | 4.6 | 46 | 24 m | 35% of the shots chill |
| Icicle Bow | 24 | 2.1 | 50.4 | 30 m | Goes through 2 enemies |
| Candy Cane | 11 × 2 | 1.45 | 31.9 | 11 m | Two canes that come back |
| Present Mortar | 34 | 1.1 | 37.4 | 18 m | Flies over obstacles, explodes in 3.1 m |

## Level and rarity

- A weapon you already have gains a level. Every level adds 20% of the base damage. The highest level is 8.
- Rarity multiplies damage: common ×1, rare ×1.25, epic ×1.55, legendary ×1.95.
- When all 3 slots are full, a new weapon from a card replaces one you choose. A chest never replaces a weapon.

## Effects on enemies

| Effect | What it does |
|---|---|
| Burn | Damage for 3 s, at least 5 per second |
| Poison | Damage for 4 s, up to 5 stacks |
| Chill | 55% speed for 2.2 s. After 5 hits the enemy is frozen for 1.1 s. Bosses are only slowed to 85% |
| Shock | The enemy takes 25% more damage for 3 s |

Source: `src/combat/weaponDefs.ts`, `STATUS` in `src/enemies/data.ts`.
