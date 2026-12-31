# Rouge Sphere

A roguelike shooter in the browser. You are a small alien in a space suit, alone on a very small planet full of bigger aliens. Clear the waves, pick upgrades, beat the boss, fly to the next planet.

**[Play it in the browser](https://grozoww.github.io/rouge-sphere/)**

![Fight against the Magma Colossus](docs/screenshots/magma.jpg)

- 3 planets, 10 enemy types, 3 bosses
- 8 weapons, 29 upgrades, and gear that drops from elites, bosses and chests
- A holiday planet that is open from December to the end of February
- Split screen co-op for 2 to 4 players
- Mouse and keyboard, Xbox style gamepads, and touch

| | |
|---|---|
| ![Main menu](docs/screenshots/menu.jpg) | ![Jungle planet](docs/screenshots/jungle.jpg) |
| ![Ice planet with the Frost Wyrm](docs/screenshots/frost.jpg) | ![Pick one of three upgrades](docs/screenshots/cards.jpg) |

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. To play on a phone in the same Wi-Fi, use `npm run dev:phone` and open the Network address it prints.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Move | WASD | Left stick |
| Aim | Mouse | Right stick |
| Fire | Left button | RT |
| Dash | Space | A or LT |
| Switch weapon | 1, 2, 3 or wheel | LB, RB or d-pad |
| Gear and stats | Tab | Y or View |
| Pause | Esc | Menu |
| Fullscreen | F | |

On a touch screen the left thumb moves, the right thumb aims and fires.

## Co-op

![Four players on one screen](docs/screenshots/coop4.jpg)

Choose Co-op in the menu, press A on every gamepad, then Menu to start. In a game for two, one player can use the keyboard and mouse. Three and four players need gamepads.

Stand next to a downed teammate to get them up.

## Winter holidays

![Santa flies over the holiday planet](docs/screenshots/yulheim.jpg)

From 1 December to the end of February a fourth planet, Yulheim, is in the menu. It is open from the start and does not count for the campaign. You are one of Santa's elves, with snowballs, icicles, candy canes and exploding presents. Santa flies over now and then and drops help. The boss is Baron Humbug, who stole the presents.

To see it at another time of the year, add `?planet=yulheim` to the address.

## Development

Built with TypeScript, [three.js](https://threejs.org) and Vite. The models are made by Python scripts in Blender, see [tools/blender](tools/blender) and [docs/ART.md](docs/ART.md). The rules of the code are in [docs/CONTRACT.md](docs/CONTRACT.md).

```bash
npm test
npm run build
```

The page around the game is in [site](site): `npm run dev:site` shows it, `npm run build:site` builds it with the game in `dist/play`. Every push to `main` puts it online.
