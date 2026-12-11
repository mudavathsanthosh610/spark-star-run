import { STAGES } from '../data/stages.js';

export function updateHazards(game, dt) {
  if (game.mapRun) {
    updateStarRunHazards(game, dt);
    return;
  }
  const { player: p, hazards, wind, sfx } = game;
  const stage = STAGES[p.stageIdx];
  const activeRadius = stage.radius * (1 + game.upgradeLevel('long_reach') * 0.22);
  game.dangerWarning = Math.max(0, game.dangerWarning - dt * 1.8);
  game.dangerHissCooldown = Math.max(0, game.dangerHissCooldown - dt);
  game.dangerParticleCooldown = Math.max(0, game.dangerParticleCooldown - dt);

  for (const h of hazards) {
    if (h.kind === 'cloud') {
      const ang = Math.atan2(p.y - h.y, p.x - h.x);
      const trackingSpeed = 32 + game.level.id * 2.5;
      h.x += (Math.cos(ang) * trackingSpeed + wind.x * 0.5) * dt;
      h.y += (Math.sin(ang) * trackingSpeed + wind.y * 0.5) * dt;
    }

    function updateStarRunHazards(game, dt) {
      const { player, hazards, wildlife, level, sfx, mapRun } = game;
      for (const hazard of hazards) {
        hazard.x += (hazard.vx || 0) * dt;
        hazard.y += (hazard.vy || 0) * dt;
        if (hazard.kind === 'eruption') {
          hazard.timer -= dt;
          if (hazard.timer < 1) game.dangerWarning = Math.max(game.dangerWarning, 0.7);
          if (hazard.timer <= 0 && !hazard.fired) {
            hazard.fired = true;
            if (Math.hypot(player.x - hazard.x, player.y - hazard.y) < hazard.radius && player.dashTimer <= 0) {
              damagePlayer(game, hazard, 18);
            }
            hazard.timer = 7 + (hazard.x % 5);
            hazard.fired = false;
          }
          continue;
        }

        const distance = Math.hypot(player.x - hazard.x, player.y - hazard.y);
        if (hazard.kind === 'heat_corona' && distance < hazard.radius && player.dashTimer <= 0) {
          player.fuel -= hazard.damage * dt;
          game.dangerWarning = Math.max(game.dangerWarning, 0.35);
        } else if (hazard.kind === 'heat_core' && distance < hazard.radius && player.dashTimer <= 0) {
          player.fuel -= hazard.damage * dt;
          game.dangerWarning = 1;
        } else if (hazard.kind === 'event_horizon' && distance < hazard.radius && player.dashTimer <= 0) {
          player.fuel -= hazard.damage * dt;
          game.dangerWarning = 1;
        } else if (hazard.kind === 'lava_rift' && distance < hazard.radius && player.dashTimer <= 0) {
          player.fuel -= hazard.damage * dt;
          game.dangerWarning = Math.max(game.dangerWarning, 0.4);
        } else if (hazard.kind === 'asteroid' && distance < hazard.radius + 13) {
          damagePlayer(game, hazard, hazard.damage);
        }

        if (hazard.kind === 'asteroid') {
          if (hazard.x < 40 || hazard.x > level.width - 40) hazard.vx *= -1;
          if (hazard.y < 40 || hazard.y > level.height - 40) hazard.vy *= -1;
          hazard.x = Math.max(40, Math.min(level.width - 40, hazard.x));
          hazard.y = Math.max(40, Math.min(level.height - 40, hazard.y));
        }
      }

      for (const drone of wildlife) {
        drone.hitCooldown = Math.max(0, drone.hitCooldown - dt);
        const dx = player.x - drone.x;
        const dy = player.y - drone.y;
        const distance = Math.max(1, Math.hypot(dx, dy));
        if (distance < 320) {
          drone.vx += dx / distance * 100 * dt;
          drone.vy += dy / distance * 100 * dt;
        } else {
          drone.vx += Math.sin(game.time + drone.hop) * 12 * dt;
          drone.vy += Math.cos(game.time * 0.8 + drone.hop) * 12 * dt;
        }
        const speed = Math.hypot(drone.vx, drone.vy);
        if (speed > 110) {
          drone.vx = drone.vx / speed * 110;
          drone.vy = drone.vy / speed * 110;
        }
        drone.x = Math.max(32, Math.min(level.width - 32, drone.x + drone.vx * dt));
        drone.y = Math.max(32, Math.min(level.height - 32, drone.y + drone.vy * dt));
        drone.hop += dt * 5;
        if (Math.hypot(player.x - drone.x, player.y - drone.y) < 30 && drone.hitCooldown <= 0) {
          drone.hitCooldown = 1.2;
          damagePlayer(game, drone, 12);
        }
      }
      mapRun.lowFuel = Math.min(mapRun.lowFuel, player.fuel);
    }

    function damagePlayer(game, source, fuelDamage) {
      const { player, sfx, mapRun } = game;
      if (player.invulnerableTimer > 0 || player.dashTimer > 0) return;
      player.invulnerableTimer = 1;
      player.fuel -= fuelDamage;
      player.hits++;
      mapRun.hits++;
      const angle = Math.atan2(player.y - source.y, player.x - source.x);
      player.x += Math.cos(angle) * 24;
      player.y += Math.sin(angle) * 24;
      game.shake = Math.max(game.shake, 10);
      sfx.hiss();
      game.spawnParticles(player.x, player.y, 12, '#fb7185', 100, 0.55);
      game.addFloatingText(player.x, player.y - 22, 'HIT!  INVULNERABLE', '#fda4af');
    }
    const d = Math.hypot(p.x - h.x, p.y - h.y);

    if (h.kind === 'danger_zone') {
      if (d < h.radius + 78) game.dangerWarning = Math.max(game.dangerWarning, d < h.radius ? 1 : 0.45);
      if (d < h.radius && p.dashTimer <= 0) {
        p.fuel -= 14 * dt;
        game.dangerWarning = 1;
        if (game.dangerHissCooldown <= 0) {
          sfx.hiss();
          game.dangerHissCooldown = 0.75;
        }
        if (game.dangerParticleCooldown <= 0) {
          game.spawnParticles(p.x, p.y, 5, '#ef4444', 70, 0.55);
          game.dangerParticleCooldown = 0.28;
        }
      }
      continue;
    }

    if (d < activeRadius * 0.78 + h.radius && p.dashTimer <= 0) {
      if ((h.kind === 'puddle' || h.kind === 'cloud') && p.shieldCharges > 0) {
        p.shieldCharges--;
        p.shieldActive = p.shieldCharges > 0;
        sfx.hiss();
        game.spawnParticles(p.x, p.y, 18, '#e0f2fe', 110, 0.6);
        game.addFloatingText(p.x, p.y - 24, 'STEAM SHIELD BLOCKED!', '#bae6fd');
        h.x += (h.x - p.x) * 1.4;
        h.y += (h.y - p.y) * 1.4;
        continue;
      }
      p.fuel -= h.damage * dt;
      if (h.kind !== 'snow') {
        p.size = Math.max(STAGES[p.stageIdx].sizeNeeded, p.size - 1.5 * dt);
        if (Math.random() < 0.25) {
          sfx.hiss();
          game.spawnParticles(p.x, p.y, 2, '#cbd5e1', 50, 0.45);
        }
      }
    }
  }
}
