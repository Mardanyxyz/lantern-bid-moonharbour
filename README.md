# 🏮 Lantern Bid — Trick-Taking at Moonharbour

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Static game](https://img.shields.io/badge/runs-offline%20in%20Chrome-blue)
![Keyboard + mouse](https://img.shields.io/badge/controls-keyboard%20%2B%20mouse-orange)
[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Mardanyxyz/lantern-bid-moonharbour/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Mardanyxyz/lantern-bid-moonharbour/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entry for the make.fun bounty **"Make the best card game"**:
https://make.fun/bounty/best-card-game-20261218-0000

## The game

An exact-trick bidding duel against the Harbourmaster. Both hands are face-up,
trump is lit, and you must **predict your own tricks** before a card is played.

- **Suits** (colour + shape): ▲ Ember · ≈ Tide · ◆ Leaf · ★ Star, values 1–10.
- **Bid exactly**: exact bid scores `12 + 4×bid`; missing costs `−3` per trick off.
  Every trick also scores 1, so late in a hand you steer the count — duck tricks
  you must not take, steal the one you need.
- **Follow suit** if you can; trump beats the led suit; off-suit never wins.
- **The Spark**: a **1 wraps and beats the 10** (only the 10) — low cards stay live.
- The Harbourmaster bids from hand strength and plays to land exactly on its bid;
  its intent ("needs 2 of 4 — hunting cheap wins") is printed on the table so its
  choices can be read and countered.
- First to **60** over at most 6 rounds wins the harbour.

## Play

Open `game/index.html` in desktop Chrome (no network, no build step), or serve
the folder with any static server. Click a glowing card, or use keys `1–6`,
`←/→ + Enter`, `R` to restart. Sounds are synthesized with WebAudio.

## Structure

| File | Job |
|---|---|
| `game/src/deck.js` | suits, seeded shuffle, dealing order |
| `game/src/rules.js` | bidding/trick/scoring core loop |
| `game/src/ai.js` | Harbourmaster bidder + exact-bid player |
| `game/src/render.js` | table, cards, overlays |
| `game/src/audio.js` | synthesized harbour sounds |
| `game/src/main.js` | match flow + keyboard/mouse |
| `main.ts` | copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `sim.mjs` | 300-match AI-vs-AI balance simulation |

## Verify

```sh
node sim.mjs                                   # balance + invariants
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # dossier build
```

MIT licensed — see `LICENSE`. Original names, art and rules; no commercial game copied.
