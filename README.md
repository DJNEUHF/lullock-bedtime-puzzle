# Lullock — the bedtime puzzle that dims you to sleep

[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/DJNEUHF/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/DJNEUHF/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

An entry for [make.fun's "Lullock: the bedtime puzzle that dims you to sleep" bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) — $2 USDC, one paid place.

## The game

One slow rotating puzzle for an adult who plays to switch off. Turn the moon
— drag it in a circle, or hold ← → — and its beam sweeps the night. Hold the
beam on a constellation for a quiet moment and it settles: its stars warm,
a soft bell rings, and the whole scene dims one step while the hush quiets one
step. Settle all four constellations and the session closes on a short
breathing cue: breathe in as the ring grows, breathe out as it shrinks, four
slow breaths, then good night.

There is no score, no timer, no fail state and no fast action. The moon never
turns faster than a gentle pace, and nothing in the night ever startles.

## How to open it

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No install, no network — every file the game loads lives under `game/`.

```sh
node serve.ts
# then open http://localhost:8080
```

- **Drag** the moon in a circle, or hold **← →** to turn it slowly; click
  elsewhere and the moon drifts gently that way.
- **Space** begins, drifts off from the breathing cue, or turns again after
  good night. **M** toggles the sound.
- The sound is a soft pad made in code (WebAudio, no audio files). It starts
  on your first gesture and fades as the constellations settle.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one file per job:
  `config.js` (tuning and palette), `random.js` (seeded sky), `audio.js`
  (the hush), `input.js` (drag and keys), `puzzle.js` (the turning moon and
  the four constellations), `breath.js` (the closing breathing cue),
  `render.js` (everything painted), `shots.js` (screenshot staging),
  `main.js` (boot and the one loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — three real renders of the app: the puzzle near its start,
  the scene dimmed later on, and the closing breathing cue.
- `serve.ts` — a tiny static server for local play. `shots.json` lists how
  the screenshots were taken (`?shot=start|play|end&seed=1`).

## License

MIT — see `LICENSE`.
