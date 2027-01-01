# Co-op

Two to four players on one screen. Every player has an own picture, build, bag and cards.

- **Devices:** one gamepad per player. In a game for two, one player can use keyboard and mouse.
- **Down and up:** at 0 health you are down. A teammate within 2.6 m helps you up in 2.6 s, two teammates in half the time. You get up with 40% health and 2 s of immunity. At the end of a wave everybody gets up with at least 50%.
- **Everybody down:** the run is over.
- **Loot:** scrap and chests count for everybody. Health goes to the one who takes it.
- **Goals:** two players light a beacon twice as fast, or split up. A cell can be thrown to a teammate. The ship leaves faster when everybody is there. See [map goals](objectives.md).
- **Cards:** all pick at the same time. The next wave starts when everybody is ready.
- **Lost gamepad:** the game pauses. Another free pad can take the seat.

More players make it harder. Each player after the first adds:

| | |
|---|---|
| Number of enemies | +35% |
| Enemy health | +25% |
| Boss health | +75% |

Source: `src/core/coop.ts`, `src/core/party.ts`, `TEAM` in `src/enemies/data.ts`.
