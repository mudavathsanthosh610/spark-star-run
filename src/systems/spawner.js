import { FUEL_TYPES } from '../data/fuelTypes.js';

export function updateSpawner(game, dt) {
  const { fuels, wildlife, player: p, level } = game;
  if (game.mapRun) {
    for (const cell of game.fuelCells) {
      if (cell.state === 'fresh') continue;
      cell.respawnLeft -= dt;
      if (cell.respawnLeft <= 0) cell.state = 'fresh';
    }
    for (const hazard of game.hazards) {
      if (hazard.kind === 'eruption' && hazard.timer > 0 && hazard.timer < 1) {
        game.dangerWarning = Math.max(game.dangerWarning, 0.7);
      }
    }
    return;
  }

  if (Math.random() < 0.06 && fuels.filter(f => f.state === 'fresh').length < 90) {
    const starType = FUEL_TYPES[0];
    fuels.push({
      type: starType,
      x: 100 + Math.random() * (level.width - 200),
      y: 100 + Math.random() * (level.height - 200),
      state: 'fresh',
      burnLeft: starType.burnTime
    });
  }

  for (const w of wildlife) {
    if (Math.hypot(p.x - w.x, p.y - w.y) < 220) {
      const a = Math.atan2(w.y - p.y, w.x - p.x);
      w.vx = Math.cos(a) * 140;
      w.vy = Math.sin(a) * 140;
    }
    w.x = Math.max(40, Math.min(level.width - 40, w.x + w.vx * dt));
    w.y = Math.max(40, Math.min(level.height - 40, w.y + w.vy * dt));
    w.vx *= 0.92;
    w.vy *= 0.92;
    w.hop += dt * 10;
  }
}
