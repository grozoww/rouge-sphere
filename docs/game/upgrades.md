# Cards and gear

## Cards after a wave

You pick 1 of 3. One of them can be a weapon: 35% of the time, 65% while you have only one weapon. Cards that would do nothing for your build come last.

**New cards** cost scrap: 15, plus 5 for every cleared wave, ×1.7 for every draw in the same wave.

Chance weights: common 60, rare 28, epic 10, legendary 2.5. Luck raises the better ones.

| Card | Rarity | Max | One card gives |
|---|---|---|---|
| Overcharged Cells | common | 5 | +15% damage |
| Rapid Cycler | common | 5 | +12% fire rate |
| Thick Hide | common | 5 | +25 max health |
| Slow Knit | common | 4 | +0.6 health per second |
| Plated Suit | common | 5 | +6% damage reduction |
| Light Step | common | 4 | +7% move speed |
| Keen Optics | common | 5 | +7% crit chance |
| Coiled Springs | common | 4 | -12% dash cooldown |
| Tractor Field | common | 3 | +40% pickup radius, +10% scrap |
| Scavenger | common | 3 | +25% scrap |
| Hot Barrels | common | 3 | +20% projectile speed, +6% damage |
| Lucky Star | rare | 3 | +25% luck |
| Sharp Edge | rare | 4 | +35% crit damage |
| Wide Burst | rare | 4 | +18% area size |
| Drill Tips | rare | 3 | Shots go through 1 more enemy |
| Leech Coil | rare | 3 | 1.5% of damage comes back as health, at most 8 per second |
| Incendiary Tips | rare | 3 | 12% chance to burn |
| Sonic Dash | rare | 3 | The end of a dash: 22 damage within 4 m and a push |
| Spite Plating | rare | 3 | When you are hit: 24 damage within 3.5 m |
| Blood Rush | rare | 3 | Each kill: 2% speed and fire rate for 3 s, up to 10 kills |
| Seeker Chips | rare | 2 | Shots bend toward enemies |
| Split Chamber | epic | 3 | +1 projectile, 30% more damage for the whole shot |
| Volatile Rounds | epic | 4 | Every 7th shot explodes in 2.4 m. Each more card: 1 shot earlier |
| Orbit Drone | epic | 4 | A drone: 7 damage every 0.8 s, 13 m |
| Wildfire | epic | 2 | Burning enemies burst: 14 damage within 4.5 m |
| Cold Field | epic | 3 | Within 3.5 m: slow, 6 damage per second, frozen after 2.5 s |
| Final Notice | epic | 2 | Finishes enemies below 10% health, with two cards 20%. Not bosses |
| Storm Crits | legendary | 3 | Crits strike 2 enemies nearby for 40% |
| Glass Heart | legendary | 1 | +60% damage, -30% max health |

## Gear

Four slots: helmet, suit, boots, core. The bag holds 12 more. When it is full, the weakest item turns into scrap.

| Rarity | Bonuses | Strength | Special effect | Scrap value |
|---|---|---|---|---|
| common | 1 | ×1 | no | 8 |
| rare | 2 | ×1.25 | no | 18 |
| epic | 3 | ×1.55 | 60% | 40 |
| legendary | 4 | ×1.95 | always | 90 |

| Slot | First bonus | Special effects |
|---|---|---|
| Helmet | crit chance | **Magpie:** each scrap 3% fire rate for 4 s, up to 30%. **Fury:** up to 50% more damage at low health |
| Suit | max health | **Second Wind:** once per wave a deadly hit leaves 30% health. **Black Ice:** when hit, 12 damage and a slow within 5 m |
| Boots | move speed | **Embers:** a burning trail, 16 damage per second. **Blink:** each kill takes 0.3 s off the dash |
| Core | damage | **Nova:** 36 damage within 5 m every 8 s. **Quickdraw:** 35% more damage for 3 s after a weapon switch |

## Where things come from

| Source | Gives |
|---|---|
| Every kill | Scrap. 3.5% chance of health, 10% when a player is below 35% |
| Elite | 4 times the scrap and a chest: rare or better, 30% of them hold a weapon |
| Boss | Scrap, 2 × health, a chest with an item and a weapon (or a weapon level), both epic or legendary |
| Goal reached | A chest, rare or better. The ship brings up to 3 |
| Altar | A chest for health or scrap, see [altars](objectives.md#altars) |

Scrap pays for new cards and for the trade altar.

Source: `src/combat/upgradeDefs.ts`, `src/combat/gearDefs.ts`, `src/combat/tuning.ts`, `src/combat/loot.ts`, `src/combat/drops.ts`, `src/combat/rarity.ts`.
