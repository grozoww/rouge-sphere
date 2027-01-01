# Overview

You are a small alien in a space suit on a very small, round planet. Bigger aliens come in waves. Clear all waves, beat the boss, fly to the next planet. Your build (weapons, cards and gear) comes with you.

## One run

1. **Menu.** Pick a planet. Mossara is always open. Beating a boss opens the next planet.
2. **Wave.** Kill everything, or reach the [goal](objectives.md): light beacons, carry cells or solve a puzzle. Enemies drop scrap, sometimes health, and elites drop a chest.
3. **Reward.** After each wave you heal 12% of your health and pick 1 of 3 cards. For scrap you can draw new cards. Altars on the map offer more for a price.
4. **Boss.** The last wave is the boss. It drops a chest with an epic or legendary item. Then you run to your ship, which has up to 3 more chests.
5. **Next planet.** You are healed completely and go on with the same build. After Glacius the run is won.

Death ends the run. Only the open planets are saved.

Starting on a later planet gives a starter kit, because you skipped rewards: 1 extra weapon, 2 pieces of gear and 3 cards per skipped planet.

## Game states

| State | What happens |
|---|---|
| `menu` | The planet turns in the background |
| `playing` | The only state where time runs |
| `paused`, `inventory` | Time stands still |
| `reward` | Pick a card, then the next wave starts |
| `planetclear`, `victory`, `gameover` | Result screens |

Source: `src/core/game.ts`, `src/combat/tuning.ts`.
