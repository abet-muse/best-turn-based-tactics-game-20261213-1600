[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/abet-muse/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/abet-muse/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

# EMBER BANNER — Ashen Vale Tactics

An original turn-based tactics game for make.fun's "Make the best turn-based
tactics game" bounty. The Banner — five heroes — must cross the river in Ashen
Vale, break the six-strong Ashen Horde, and fell its boss, Gorath, on the far
bank. The map ends; so does the battle, one way or the other.

## How to play

- **Select, move, act.** Click a blue Banner unit: blue tiles show where it can
  move (terrain costs apply), red tiles show its attack band. After moving, pick
  **Attack**, **Skill** or **Wait** from the menu. Click an enemy once to read
  the exact **damage forecast** (DMG / HIT% / CRIT%, terrain counted), again to
  strike. **E** or the END TURN button hands over to the enemy phase; the Horde
  is run by the AI in `src/ai.js`.
- **Terrain is the plan.** Forest gives a defender +30 evasion and costs 2 to
  enter; a Hill stretches a ranged unit's band by +1 and adds +10 hit; the River
  is impassable except at the two bridges; a Village heals 4 HP a turn and the
  Fort 2. Gorath holds the Fort until a Banner unit crosses the river.
- **Five classes, five silhouettes.** Knight Bram (Sunder breaks defence),
  Lancer Sera (Pierce ignores half defence, band 1–2), Archer Wren (band 2–3,
  Volley splashes), Mage Ivo (Ember Nova splashes), Cleric Mira (Mend heals 9).
  Against them: Raiders, a Brute, a Horde Archer, Hexer Vex, and Gorath.
- **Turn order** is printed in the panel, fastest SPD first, and every miss
  says why ("MISS — forest cover!"). Sound is a small WebAudio synth; there are
  no audio files and no network requests.

## Layout of the source

- `game/src/config.js` — the map, terrain table and class table (data only)
- `game/src/board.js` — grid math: Dijkstra movement ranges, attack bands
- `game/src/units.js` — unit creation, the forecast, combat resolution
- `game/src/ai.js` — the Horde's target and tile scoring
- `game/src/render.js` — canvas drawing: terrain, overlays, units, panels
- `game/src/input.js` — game state, the click flow, the enemy phase
- `game/src/audio.js` — WebAudio sound effects
- `game/src/shots.js` — the deterministic screenshot states (`?shot=`)
- `main.ts` — the hand-in program; `node serve.ts` serves the game locally
