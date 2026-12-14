# Gloamwater — one lake, one day at a time

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/maningkun805-source/best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/maningkun805-source/best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

You keep the dock. The lake keeps its secrets.

**Gloamwater** is an original fishing game for desktop Chrome: fish a
mountain lake from dawn to dusk, day after day, filling the market's order
and upgrading your tackle with what the water gives up. It is plain static
files — open `game/index.html` (or serve `game/` with any static server) and
play offline. No build step, no network requests, no libraries, no image or
audio files: every pine, fish and sound is drawn or synthesized in code.

## How to play

- **Aim and cast.** Move the mouse (or **A/D**) to place the marker, hold
  **SPACE** or the mouse button to charge, and release in the golden zone
  to land the bobber right on it. Where you land matters: fish shadows
  drift under the surface, and a shadow loitering by your bobber is very
  often the fish that bites.
- **Read the bite.** Nibbles dip the bobber — striking then scares the fish
  off. The real bite is a splash and a shout: strike fast with **SPACE**
  or a click, sooner for a *perfect hook*.
- **Play the fish.** Hold to reel, ease off when it runs, and keep the
  tension needle in the green PERFECT band. Pin the needle and the line
  snaps; let it go slack too long and the fish shakes free. Bigger,
  rarer fish fight harder and run more.
- **Spots and times matter.** Three spots — **1 Reed Shallows** (quick
  bites, dawn feeders), **2 Sunken Logs** (catfish and trout), **3 The
  Deep Hole** (dark water, big shadows, the legendary Old Lanternfish at
  dusk) — and the clock runs 06:00 to 19:30, changing which species feed.
- **Count the day's worth.** Every catch is weighed, priced and logged.
  Press **B** for the catch log and tackle shop: sell the creel, fill the
  daily market order for a bonus, and buy better rods, line, bait and a
  bigger creel (keys **1–4** buy, **S** sells). At dusk the day is tallied
  and tomorrow's order is bigger.
- Eleven species to log, from the Moon Minnow to the Old Lanternfish —
  plus the occasional waterlogged left boot. **P** pauses, **H** helps,
  **M** mutes the synthesized WebAudio (water, birds, frogs, reel clicks
  and rarity-scaled catch jingles), **R** restarts the day.

Coins, creel, quota, clock and spot are always on the top bar; the catch
card and the log-and-shop panel show exactly what each fish — and each
day — was worth.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell and canvas |
| `game/src/config.js` | Species, spots, upgrades, rarities, every tunable number |
| `game/src/random.js` | Seeded PRNG and decoration hash |
| `game/src/world.js` | Game state, ambient fish shadows, ripples, day clock, species rolls |
| `game/src/angling.js` | Cast charge, bobber, nibbles and bite window, tension fight |
| `game/src/economy.js` | Selling, upgrades, catch log rows, quota, day rollover |
| `game/src/render.js` | Sky dawn-to-dusk, hills, water, dock and angler, every fish drawn as itself |
| `game/src/hud.js` | Top bar, power bar, tension gauge, title, catch card, log-and-shop |
| `game/src/input.js` | Keyboard/mouse/touch intents in game coordinates |
| `game/src/audio.js` | WebAudio synthesis: lake, birds, cast, bite, jingles |
| `game/src/shots.js` | Deterministic `?shot=cover\|play\|catch\|shop` screenshot staging |
| `game/src/main.js` | Game loop and glue |
| `main.ts` | Hands the entry in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Screenshots

`screenshots/` holds four real renders of the game in headless Chrome
(1280×800), staged with the deterministic `?shot=` modes above: the
golden-hour title with a line in the water, a Velvet Trout mid-fight with
the tension needle in the green, a rare Gilt Carp counted on its catch
card, and the log-and-shop panel showing what the day was worth.
