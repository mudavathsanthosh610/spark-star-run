# Spark: Star Run

A fast, browser-based arcade campaign where you guide a tiny ember through three dangerous star systems. Collect Ember Stars, manage fuel, dodge hunter ships and drifting rocks, and clear 20 increasingly difficult levels.

[![Play Spark: Star Run](https://img.shields.io/badge/PLAY-LIVE%20GAME-ff8a1f?style=for-the-badge)](https://glittering-paprenjak-dda6c1.netlify.app/)
[![GitHub Repository](https://img.shields.io/badge/GITHUB-SOURCE-171515?style=for-the-badge&logo=github)](https://github.com/mudavathsanthosh610/spark-star-run)

## Live Demo

**Play now:** https://glittering-paprenjak-dda6c1.netlify.app/

The game runs directly in a modern desktop or mobile browser with no download or installation required.

## Campaign

The campaign contains **20 levels across 3 worlds**:

| Tier | Levels | World | Count |
| --- | --- | --- | --- |
| Bronze | 1–6 | Solar Drift | 6 levels |
| Silver | 7–15 | Emerald Singularity | 9 levels |
| Gold | 16–20 | Magma Rift | 5 levels |

Every main level contains three timed sub-levels. Earn one level star after clearing all three sub-levels. Progress and best completion times are saved in browser local storage.

## Gameplay

- Collect glowing **Ember Stars** to reach each sub-level points target.
- Collect cyan **fuel cells** to recover fuel.
- Avoid hunter drones, plasma bolts, drifting rocks, and map hazards.
- Use the flare dash for a short burst of speed and hazard immunity.
- Return to the green **Safe Zone** to recharge fuel.
- Complete Bronze, Silver, and Gold worlds to finish the campaign.

## Controls

| Action | Keyboard / Mouse |
| --- | --- |
| Move | `WASD`, arrow keys, or hold the mouse |
| Flare dash | `Space` or right mouse button |
| Pause / resume | `P` |
| Mute / unmute | `M` |
| Close modal | `Escape` |

## Worlds

### Bronze — Solar Drift

A dying star, gravity wells, heat-corona fuel drain, hunter ships, and asteroid debris.

### Silver — Emerald Singularity

A growing black hole, an accretion disk, stronger gravity, event-horizon fuel drain, and denser hazards.

### Gold — Magma Rift

Molten fissures, erupting solar flares, drift rocks, and the strongest drone fleet.

## Features

- 20-level campaign with 60 playable sub-level challenges
- Bronze, Silver, and Gold tier selection
- Dynamic world theming
- Animated sector previews and hazard warnings
- Compact level and sub-level dashboards
- Local save progress and best times
- Procedural canvas worlds, sprites, particles, and Web Audio
- Responsive navigation and mobile-friendly layouts
- Keyboard, mouse, and touch-friendly controls
- No framework or external art assets

## Run Locally

This project is a static website and has no build step.

```powershell
cd spark
python -m http.server 5173
```

Open http://localhost:5173

## Project Structure

```text
spark/
├── index.html       # Intro and world map
├── game.html        # Campaign game and modal dashboard
├── style.css        # Shared base styles
├── src/             # Optional modular game implementation
├── README.md        # Project documentation
└── game.html        # Primary zero-build playable entry
```

## Deployment

The live version is deployed with [Netlify](https://www.netlify.com/) from the static project files.

To deploy another copy, drag the project folder into the Netlify dashboard or run:

```powershell
netlify deploy --prod --dir .
```

## Local Data

Campaign progress is stored under the `spark-campaign` key in browser local storage. Clearing site data resets campaign progress and best times.

## License

Add a license file if you plan to permit reuse of the source code, artwork, and game assets.
