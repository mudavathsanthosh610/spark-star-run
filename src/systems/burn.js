import { STAGES } from '../data/stages.js';

export function updateBurn(game, dt) {
  const { player: p, fuels, grid, upgrades, mutators, lanterns, sfx } = game;
  if (game.mapRun) {
    updateStarRun(game, dt);
    return;
  }

  const stage = STAGES[p.stageIdx];
  const reachMult = 1 + game.upgradeLevel('long_reach') * 0.22;
  const activeRadius = stage.radius * reachMult;
  const activeFuelZone = game.fuelZones.find((zone) =>
    Math.hypot(p.x - zone.x, p.y - zone.y) <= zone.radius
  ) || null;

  grid.clear();
  for (const fuel of fuels) grid.insert(fuel);

  let burnDrain = stage.burnRate;
  burnDrain *= Math.pow(0.85, game.upgradeLevel('dry_air'));
  burnDrain *= game.level.burnDrainMultiplier;
  if (game.upgradeLevel('hungry_blaze')) burnDrain *= 1 + game.upgradeLevel('hungry_blaze') * 0.10;
  if (mutators.glassFlame) burnDrain *= 2.0;
  if (activeFuelZone) {
    p.fuel = Math.min(100 * (p.stageIdx + 1), p.fuel + 14 * dt);
    if (game.activeFuelZoneId !== activeFuelZone.id) {
      game.addFloatingText(p.x, p.y - 24, 'FUEL ZONE +RECHARGE', '#a3e635');
    }
    if (Math.random() < dt * 5) game.spawnParticles(activeFuelZone.x, activeFuelZone.y, 2, '#a3e635', 30, 0.8);
  } else {
    p.fuel -= burnDrain * dt;
  }
  game.activeFuelZoneId = activeFuelZone ? activeFuelZone.id : null;

  if (p.comboTimer > 0) {
    p.comboTimer -= dt;
    if (p.comboTimer <= 0) p.combo = 0;
  }

  const burnSpeedMult = 1 + game.upgradeLevel('flashpoint') * 0.35;
  const maxFuelCap = 100 * (p.stageIdx + 1);
  for (const fuel of fuels) {
    if (fuel.state === 'fresh') {
      if (Math.hypot(p.x - fuel.x, p.y - fuel.y) <= activeRadius + fuel.type.radius && fuel.type.minStage <= p.stageIdx) {
        fuel.state = 'burning';
        sfx.ignite();
        game.spawnParticles(fuel.x, fuel.y, 6, '#fbbf24', 55, 0.45);
      }
    } else if (fuel.state === 'burning') {
      fuel.burnLeft -= dt * burnSpeedMult;
      game.meltFrost(fuel.x, fuel.y, fuel.type.spread * 0.7);
      if (Math.random() < 0.28) game.spawnParticles(fuel.x, fuel.y - 6, 1, '#ff7b00', 35, 0.5);

      if (fuel.type.minStage >= 1 && Math.random() < 0.12) {
        for (const other of grid.query(fuel.x, fuel.y, fuel.type.spread)) {
          if (other !== fuel && other.state === 'fresh' && other.type.minStage <= p.stageIdx &&
              Math.hypot(fuel.x - other.x, fuel.y - other.y) <= fuel.type.spread) {
            other.state = 'burning';
            game.spawnParticles(other.x, other.y, 4, '#fde047', 40, 0.35);
          }
        }
      }

      if (fuel.burnLeft <= 0) {
        fuel.state = 'ash';
        p.combo++;
        p.comboTimer = 2.6;
        const kindlingTier = game.upgradeLevel('kindling');
        const fuelGain = fuel.type.fuel * (fuel.type.minStage === 0 ? 1 + kindlingTier * 0.5 : 1);
        const sizeGain = fuel.type.size * (1 + game.upgradeLevel('hungry_blaze') * 0.25) *
          (mutators.glassFlame ? 2 : 1);
        p.fuel = Math.min(maxFuelCap, p.fuel + fuelGain);
        p.size += sizeGain;
        const scoreMultiplier = 1 + Math.min(p.combo, 8) * 0.25;
        game.score += sizeGain * 10 * scoreMultiplier + (fuel.type.score || 0);
        sfx.absorb(p.combo);
        game.spawnParticles(fuel.x, fuel.y, 12, '#fde047', 95, 0.55);
        const comboTag = p.combo >= 2 ? ` (${p.combo}x)` : '';
        game.addFloatingText(fuel.x, fuel.y - 12, `+${Math.round(sizeGain)} SIZE${comboTag}`, '#fde047');
        if (fuel.type.score) game.addFloatingText(fuel.x, fuel.y - 30, `+${fuel.type.score} SPARK`, '#facc15');
        if (fuel.type.id === 'cabin' || upgrades.has('flashpoint')) {
          game.shake = Math.max(game.shake, fuel.type.id === 'cabin' ? 10 : 4);
        }
      }
    }
  }

  for (const lantern of lanterns) {
    if (!lantern.lit && Math.hypot(p.x - lantern.x, p.y - lantern.y) < activeRadius + 24) {
      lantern.lit = true;
      p.fuel = Math.min(maxFuelCap, p.fuel + 15);
      game.meltFrost(lantern.x, lantern.y, 180);
      sfx.stageUp();
      game.spawnParticles(lantern.x, lantern.y, 20, '#38bdf8', 110, 0.8);
      game.addFloatingText(lantern.x, lantern.y - 20, 'LANTERN LIT! +15 FUEL', '#38bdf8');
    }
  }
}

function updateStarRun(game, dt) {
  const { player, fuels, fuelCells, mapRun, grid } = game;
  player.fuel -= 1.6 * dt;
  mapRun.timeLeft = Math.max(0, mapRun.timeLeft - dt);
  mapRun.lowFuel = Math.min(mapRun.lowFuel, player.fuel);
  grid.clear();
  for (const fuel of fuels) if (fuel.state === 'fresh') grid.insert(fuel);
  for (const cell of fuelCells) if (cell.state === 'fresh') grid.insert(cell);

  for (const pickup of grid.query(player.x, player.y, 36)) {
    if (Math.hypot(player.x - pickup.x, player.y - pickup.y) > 30) continue;
    if (pickup.type.id === 'cell') {
      pickup.state = 'empty';
      pickup.respawnLeft = 12;
      player.fuel = Math.min(100, player.fuel + 25);
      game.sfx.stageUp();
      game.spawnParticles(pickup.x, pickup.y, 14, '#22d3ee', 85, 0.65);
      game.addFloatingText(pickup.x, pickup.y - 20, '+25 FUEL', '#67e8f9');
      continue;
    }
    if (pickup.state !== 'fresh') continue;
    pickup.state = 'collected';
    mapRun.stars++;
    player.size++;
    player.fuel = Math.min(100, player.fuel + 6);
    game.score += 100;
    game.sfx.absorb(mapRun.stars);
    game.spawnParticles(pickup.x, pickup.y, 10, '#facc15', 90, 0.5);
    game.addFloatingText(pickup.x, pickup.y - 20, '+1 STAR  +6 FUEL  +100', '#facc15');
  }
}
