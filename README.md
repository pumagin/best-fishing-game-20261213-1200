# Stillwater Angler

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/competitions/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/pumagin/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/competitions/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/pumagin/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/competitions/best-fishing-game-20261213-1200)

One lake, twelve species, and a legend named Old Whisker. Stillwater Angler
is a complete fishing game in the browser: charge a cast into the feeding
lane, tell a nibble from a bite, then fight the fish on line tension —
reel while it rests, let go when it bolts, and never let the line sit
slack. Sell your creel each night, upgrade rod, line and bait in the
tackle shop, and fill the collection log across dawn, day, dusk and night
at three spots: Reed Shallows, Lily Pier and the Deep Channel.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No network, no
build step, no assets — every fish, sound and ripple is drawn and
synthesized in code.

- **Hold SPACE / mouse** — charge the cast, release to throw
- **SPACE / click** — strike when the bobber plunges (nibbles are lies)
- **Hold** — reel; **let go** — give line during a surge
- **1 · 2 · 3** — change spot · **B** — tackle shop · **L** — collection log
- **P** — pause · **M** — sound on/off
- `?seed=anything` replays the same lake

## Layout

- `game/` — the playable game (canvas, ES modules, one job per file)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json`
- `serve.ts` — local play-test server
- `screenshots/` — real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Built for the make.fun bounty
[Make the best fishing game](https://make.fun/competitions/best-fishing-game-20261213-1200).
Referral code: `z9221bm1`
