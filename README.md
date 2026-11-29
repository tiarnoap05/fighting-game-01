# Ember Clash — Duel of the Lantern Spirits

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tiarnoap05/fighting-game-01/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tiarnoap05/fighting-game-01/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game that runs entirely in a desktop browser from static files — no network, no build step, no assets to download. Two lantern spirits duel on a floating bridge at dusk: **Pyra the Ember Fox** against **Glacia the Frost Wolf**.

## The fight

- **Two fighters, one screen** — local 2-player on one keyboard, or fight the CPU.
- **Real moves with real range** — a quick jab, a long heavy kick, and a meter-powered projectile (Ember Bolt / Frost Shard). Blocking stops most damage but not all of it.
- **A complete match** — best of 3 rounds, 60-second timer, health and meter bars, round pips, hit sparks, knockback, screen shake, KO slow-motion and a winner screen with rematch.
- **Personality** — Pyra is quick and fiery, Glacia is patient and cold; embers drift from one side of the bridge, snow from the other.
- **Synthesized sound** — every hit, jump and KO is made with WebAudio. No audio files. M mutes.

## Controls

| | Player 1 (Pyra) | Player 2 (Glacia) |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab (fast, short) | F | , |
| Kick (slow, long) | G | . |
| Special (25 meter) | H | / |

Landing hits builds meter. First spirit to win 2 rounds takes the duel. Click the title-screen buttons or press 1 / 2 / 3 to pick 2-player, VS CPU, or How to Play.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server. The entry program hands the game in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/` — the playable game: `index.html` plus `src/` (config, input, audio, fighters, engine, render, shots, main). Vanilla JS + Canvas 2D, standard library only.
- `screenshots/` — four real renders of the game's own code: title, mid-fight, special clash, KO.
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny static server for local play.
- `shots.json` — the four screenshot scenes (`?shot=start|play|clash|ko`).

<sub>Entered on [make.fun](https://make.fun/?ref=310ssgcx&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
