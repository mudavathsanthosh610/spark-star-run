# Spark: Star Run

Guide a tiny ember across a hand-drawn cosmic world. Collect gold Ember Stars,
refuel with cyan cells, dodge drones and asteroids, and use short flare dashes to
cross dangerous zones. Maps and sprites are drawn procedurally with Canvas 2D;
there are no external art or audio files, frameworks, or build step.

## Run locally

From this `spark/` folder, run:

```powershell
python -m http.server 5173
```

Open [http://localhost:5173](http://localhost:5173).

## Controls

- **Move:** `WASD`, arrow keys, or hold the mouse toward a direction.
- **Flare Dash:** `SPACE` or right-click while moving. Costs 10% of current fuel
  and briefly ignores hazards.
- **Map selection:** fly to the glowing Launch Isle, then click a map or press `1`,
  `2`, or `3`. Fly away to close it; `Escape` dismisses it until you leave the isle.
- **Campaign:** choose **20-Level Campaign** from the hub to play the original
  four-act, twenty-level campaign and its three timed stages per level.
- **Telemetry:** `F1` or `Tab`; shows frame time, FPS, entity counts and the 128px
  spatial grid.
- **Pause / mute:** `P` or `Escape` to pause; `M` to mute procedural Web Audio.
- **Information:** use the About, Theme, Speakers, Schedule, Fees, Venue and FAQ
  buttons along the top. Each section pauses play; `Escape` closes it.

## STAR run flow

Every selected map follows the **STAR** method:

- **Situation:** read Captain Lumen's map briefing.
- **Task:** collect the star target before time runs out. Bonus challenges are to
  finish with at least 40 fuel and take no more than two hits.
- **Action:** steer, collect fuel, avoid hazards, and use dashes. The HUD keeps the
  current STAR phase, score, fuel, hits, time and tactical radar visible.
- **Result:** review stars, time, dashes, hits, lowest fuel and the challenge
  checklist. Earn up to three medal stars and choose Retry, Next Map or Back to Hub.

Best scores and medals for each map are stored in this browser's local storage.
The original campaign unlocks and Bronze/Silver/Gold milestones remain available.

## Star systems

| Map | Act | Signature challenge |
| --- | --- | --- |
| **Solar Drift** | I · Levels 1–5 | Sun gravity; 14 fuel/sec heat corona inside 240px; an extra 30/sec at the core. |
| **Emerald Singularity** | II · Levels 6–10 | Stronger black-hole pull; 45 fuel/sec inside the 70px event horizon; nearby stars are risky. |
| **Magma Rift** | III–IV · Levels 11–20 | Lava fissures drain 14/sec; flare eruptions give a one-second warning before an 18-fuel hit. Act IV reuses Magma Rift with increased campaign difficulty. |

All Star Run maps feature patrolling/chasing drones, drifting asteroids, a 1.6
fuel/sec passive burn, and respawning fuel cells. An Ember Star restores 6 fuel,
adds 100 score and grows the ember. A fuel cell restores 25 fuel and respawns after
12 seconds. The three mutators—Gale Force, Flash Frost and Glass Flame—remain
available in the campaign.

## Information menu

- **About:** controls, gameplay purpose and STAR overview.
- **Theme:** map art and hazard themes.
- **Speakers:** Captain Lumen, Warden Vexa and Professor Orbit.
- **Schedule:** act roadmap and mutator rotation.
- **Fees:** fuel costs and gains.
- **Venue:** map thumbnails and drone, asteroid and fuel-cell counts.
- **FAQ:** map selection, medals, dashing and local saves.
