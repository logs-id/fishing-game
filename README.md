# Pancing Senja

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) [![rank](https://make.fun/badge/best-fishing-game-20261213-1200/logs-id/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) [![reward](https://make.fun/badge/best-fishing-game-20261213-1200/logs-id/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete, original fishing game that plays offline in a desktop browser.
Pick a spot on the lake, cast your line, read the bobber, and fight the
fish — keep the line tension in the green, or the line snaps and the fish
gets away. Spots and times of day change what bites; the day's catch pays
for better rods, stronger line and rarer bait in the shop.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any
static server). No network requests, no build step.

- **1–4** — pick a spot: Dermaga, Rawa, Dangkal, Dalam
- **Space (hold, release)** — charge and release the cast
- **Space / click** — strike when the bobber dips
- **Space / mouse (hold)** — reel in; ease off when the tension runs red
- **M** — mute

Each day has 8 casts across Pagi, Siang and Senja. At the end of the day
the report shows every catch and what it was worth, and the shop opens.

## Layout

- `game/index.html` — the page
- `game/src/main.js` — state, loop, painting each frame
- `game/src/config.js` — species, spots, gear, day parts, tuning
- `game/src/fishing.js` — the fishing loop: aim, cast, wait, bite, fight
- `game/src/world.js` — sky, water, pier, angler, rod, line, bobber
- `game/src/fish.js` — species looks, drawn in code, and catch values
- `game/src/render.js` — the interface: top bar, panels, meters, summary
- `game/src/shop.js` — the shop and the catch log
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — sounds, synthesized with WebAudio
- `game/src/random.js` — seeded random for replays and screenshots
- `game/src/shots.js` — screenshot scenes (`?shot=`) and the scripted
  play-through (`?autotest=1`)

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and
writes `/output/dossier.json` with `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.

MIT licensed. Built for the make.fun best fishing game bounty.

---

<sub>Entered on [make.fun](https://make.fun/?ref=20mk1hsy&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
