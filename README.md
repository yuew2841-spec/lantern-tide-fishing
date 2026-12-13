# Lantern Tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yuew2841-spec/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yuew2841-spec/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One dock, one lake, one day at a time. **Lantern Tide** is a complete fishing
game in the browser: cast from the dock at dawn, read the bobber, strike on
the bite, and fight each fish by feel — reeling while it is calm, easing off
when it surges. Land fish, log the day's haul, sell the creel, upgrade your
tackle, and be back at dusk for the tally. Tomorrow the lake resets, but your
gear and coins carry over.

Nine invented species hide in the lake — Ember Minnow, Reed Darter,
Moonscale Perch, Copperfin Carp, Mist Trout, Bramble Catfish, Velvet Pike,
the glowing Lantern Eel, and, if the dusk deep water is kind, Old
Lanternback. Where you cast, what hour it is, and what is on the hook all
change who bites: trout rise at dawn, carp grub for scented bait at midday,
pike hunt a flashing lure along the reeds, and eels only wake after dark for
something that glows.

## How to play

| Action | Controls |
| --- | --- |
| Aim the cast | Mouse (or ← / →) |
| Pick a spot | `1` Dock Shallows · `2` Reed Channel · `3` Lantern Buoy Deep |
| Change bait | `Q` / `E` |
| Cast | Hold Space or mouse to charge, release in the green band |
| Strike | Space or click the moment the bobber dives (`!`) |
| Fight | Hold Space / mouse to reel while calm; release when it surges |
| Day log | `L` |
| Tackle shop | `B` |
| Mute / restart | `M` / `R` |

The fight is the heart of it. Every fish cycles through calm, a telegraphed
warning (the water boils, the line hums), and a surge. Reeling gains line but
builds tension — dangerously fast during a surge. Easing off sheds tension
but lets the fish take line back. Pin the tension meter and the line snaps;
fill the reel meter and the fish is yours, weighed, valued, and entered in
the day log.

Gear changes the game, not just the numbers: longer rods reach the deep
water and widen the cast's sweet band, better lines widen the safe tension
band, glow shrimp wake the eels, a silver lure draws hunters, and the dock
lantern pulls rare dusk fish in sooner.

## Run it locally

No build step, no dependencies, no network requests — the game is static
files under `game/`, and every sound is synthesised with WebAudio.

```sh
node serve.ts            # then open http://localhost:8080
```

To produce the make.fun hand-in bundle (copies `game/` and `screenshots/`
and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

```
game/index.html        the page; opens in desktop Chrome and plays offline
game/src/config.js    spots, baits, the nine species, shop catalogue, tuning
game/src/world.js     game state, the day clock, creel/log bookkeeping
game/src/cast.js      aiming, the charge meter, bobber, nibbles, the bite
game/src/reel.js      the tension fight: calm, warning, surge
game/src/fish.js      who bites (spot × hour × bait) and how each fish looks
game/src/shop.js      creel sales and tackle purchases
game/src/render.js    sky, water, dock, fisher, line, and every panel
game/src/audio.js     WebAudio lake bed and event sounds, no audio files
game/src/input.js     keyboard and mouse as plain game verbs
game/src/shots.js     the frozen ?shot= scenes the screenshots were taken from
game/src/main.js      canvas, frame loop, click routing
game/src/random.js    seeded randomness, so a day can be replayed exactly
main.ts               hand-in program: copies the game out, writes dossier.json
serve.ts              tiny local static server for game/
screenshots/          four real renders of the game (cover first)
vendor/makefun-game.ts  the make.fun kit library, unchanged
```

MIT licensed; see `LICENSE`.
