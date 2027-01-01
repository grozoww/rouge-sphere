# Player and controls

## Basics

| | Start value |
|---|---|
| Health | 100 |
| Speed | 7.5 m/s, faster than every enemy walks |
| Dash | 27 m/s for 0.17 s, cooldown 2.5 s |
| Crit | 5% chance, ×2 damage |
| Pickup radius | 3 m |

- **Dash** makes you immune for 0.27 s. It goes through enemies, shots and pools.
- While you carry an energy cell, the dash button throws it instead, and you are 25% slower. See [cells](objectives.md#cells).
- After a hit you are immune for 0.45 s.
- There are 17 stats. Final value = (base + all added values) × (1 + all percentages). The order of cards does not matter.

## Controls

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD | Left stick | Left thumb |
| Aim | Mouse | Right stick | Right thumb |
| Fire | Left button | RT | Right thumb |
| Dash | Space | A or LT | Big button |
| Switch weapon | 1, 2, 3 or wheel | LB, RB or d-pad left, right | Tap a weapon |
| Reload early | R | X | Tap the weapon in your hands |
| Gear and stats | Tab | Y or View | Top right |
| Pause | Esc | Menu | Top right |
| Fullscreen | F | | |
| Debug panel | ` | | |

## Settings

Language, sound, auto fire, auto aim, damage numbers, vibration, picture quality, camera distance, screen shake, FPS counter. They are saved in the browser. The first start takes the language of the browser.

Source: `src/combat/stats.ts`, `src/combat/tuning.ts`, `src/core/input.ts`, `src/core/settings.ts`.
