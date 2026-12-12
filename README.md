# Emberfall

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Zeetian5/emberfall/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Zeetian5/emberfall/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

An entry to the [make.fun best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

Climb the **Ashen Spire** as its last keeper: fifteen floors of branching
rooms — fights, elites, merchants, rest sites, treasure and unknown doors —
ending at the Bellkeeper, whose toll has kept the dawn away for a century.
Build your deck card by card (36 cards across four rarities), stack relics
with real teeth, drink flasks at the worst moment, and plan around enemy
intents you can read before they land. Burn, Cracked, Dimmed, Might, Focus
and Thorns combine into plans; every climb is seeded, so a run can be
replayed, and no two routes up the spire are the same.

No build step, no dependencies, no network. Serve the `game/` folder with
any static file server (or `node serve.ts`) and play in desktop Chrome.
Every pixel and sound is drawn and synthesised in code.

## Controls

| Action | Keys / mouse |
| --- | --- |
| Play a card | Click it, then click a target — or keys 1–9 |
| End turn | E, or the End Turn button |
| Drink a flask | Click it in the top-right belt |
| View deck | D, or the Deck button |
| Help | H |
| Back / cancel | Esc |
| Mute | U |

## Structure

- `game/src/cards.js` — the card pool, relics, flasks and enemies, as data
- `game/src/combat.js` — piles, energy, intents, statuses
- `game/src/run.js` — the branching map, rewards, shop, events
- `game/src/render.js` — every pixel: spire, keeper, creatures, cards, map
- `game/src/main.js` — screens and the frame loop
- `game/src/audio.js` — synthesised WebAudio, no audio files
- `game/src/shots.js` — screenshot scenes staged by playing seeded climbs
