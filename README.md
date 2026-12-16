# Lantern Market — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Hellboys87/lantern-market-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Hellboys87/lantern-market-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A polished spot-the-difference game set in a lantern-lit night market.
Two nearly identical pictures sit side by side; the right-hand scene hides
a handful of quiet changes. Find them all before the lanterns burn down.

Everything is drawn procedurally on a canvas — sky, moon, tiled rooftops,
lantern strings, market stalls, a cat on the crates, a duck and a little
sailing boat on the river. No image assets, no libraries, no network:
open `game/index.html` in a desktop browser and play offline.

## How to play

- **Click** a difference in *either* picture. A green ring marks it on both
  panels and the **REMAINING** counter drops.
- A wrong click costs **5 seconds** and shakes the board.
- **Hint** button or `H` — spends one of your limited hints to pulse a
  dashed ring around a hiding difference (−40 points).
- `P` pauses, `R` restarts the level, `Enter` confirms overlay screens.
- Each find scores 150 points; finishing a level banks a time bonus.

## Levels

1. **Dusk Fair** — 7 differences under an orange dusk sky.
2. **Festival Night** — 8 differences in deep blue night colours.
3. **Dawn Market** — 9 differences as the sky turns pink and gold.

Differences include a recoloured moon, a vanished star, a teal lantern,
picked apples, a dark window, changed awning stripes, a new shop-sign
emblem, a missing cat, a recoloured jar, a pink sail, an escaped duck,
and a balloon that was never there before.

## Project layout

- `game/index.html` — page shell and HUD (found / remaining / time / score)
- `game/style.css` — HUD, overlay cards and board framing
- `game/src/levels.js` — difference catalogue, level palettes and budgets
- `game/src/scene.js` — the procedural market painter (both panels)
- `game/src/render.js` — panel labels, found markers, hint ring, miss marks
- `game/src/game.js` — state machine, input, timer, scoring, screenshot poses
- `game/src/audio.js` — gentle WebAudio chimes (no audio files)
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` via the vendored make.fun library
- `screenshots/` — cover and gameplay captures (`?shot=1..4` poses)

## Run it

Play: open `game/index.html`, or serve the folder with any static server.

Hand-in check:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
