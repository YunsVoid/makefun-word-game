[![make.fun · Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YunsVoid/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/YunsVoid/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Meltword — melt two fragments into one word

Entry for make.fun **Build a Word Game People Want to Play**: one small,
complete, original word game that runs in desktop Chrome from its own files,
no install, no network.

## The twist

The rack holds word fragments — SUN, FLOWER, BALL, LIGHT … Click two
fragments. If they melt into a real compound word (SUN + FLOWER =
SUNFLOWER), the word is forged and scores. A wrong pair is a dud: it
shakes, scores nothing, and breaks the chain.

The twist is that one fragment can feed many words: SUN also makes
SUNLIGHT, SUNSHINE, SUNSET, SUNRISE. Spotting the *best* melt, not just
any melt, is the game. Fusing in a row builds a chain multiplier up to ×3,
a golden fragment doubles the word it melts into, and a hint (25 points)
lights up one true pair. Ninety seconds, 198 real compound words, one
round, ranks from Apprentice to Forge Master.

## How to play

- Click two tiles to try a melt, or use keys 1–0 to pick tiles and Enter
  to melt them.
- H: hint (−25 points) · R: restart · M: mute.
- Score: word length × 10, times the chain multiplier, times 2 with gold.

## Files

- `main.ts` — the hand-in program (Node 22, standard library only)
- `game/index.html` — the page; `game/src/` holds one file per job:
  `config.js` (tunables), `words.js` (the 198-pair compound bank),
  `random.js` (seeded RNG), `state.js` (screens, rack, fusing, score),
  `render.js` (canvas drawing), `input.js` (mouse + keyboard),
  `audio.js` (synthesized sound), `shots.js` (scripted screenshot states),
  `main.js` (bootstrap + frame loop)
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged
- `screenshots/` — 3 real renders of the game (menu, mid-round, end)
- `LICENSE` — MIT

## Run it

Serve `game/` with any static server — `node serve.ts`, then open
http://localhost:8080 — or hand it in with `MAKEFUN_OUTPUT_DIR=out node main.ts`.
