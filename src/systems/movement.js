import { STAGES } from '../data/stages.js';

export function updateMovement(game, dt) {
  const { player: p, input, level, camera, upgrades, mutators, hazards, sfx } = game;
  const stage = STAGES[p.stageIdx];
  const longReach = 1 + game.upgradeLevel('long_reach') * 0.22;
  p.invulnerableTimer = Math.max(0, p.invulnerableTimer - dt);

  let dx = 0, dy = 0;
  if (input.keys['KeyW'] || input.keys['ArrowUp']) dy -= 1;
  if (input.keys['KeyS'] || input.keys['ArrowDown']) dy += 1;
  if (input.keys['KeyA'] || input.keys['ArrowLeft']) dx -= 1;
  if (input.keys['KeyD'] || input.keys['ArrowRight']) dx += 1;

  if (dx === 0 && dy === 0 && input.pointer.active) {
    const wx = (input.pointer.x - game.W / 2) / camera.zoom + camera.x;
    const wy = (input.pointer.y - game.H / 2) / camera.zoom + camera.y;
    dx = wx - p.x;
    dy = wy - p.y;
  }

  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
  }

  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.dashTimer > 0) p.dashTimer -= dt;

  if (input.dashPressed) {
    input.dashPressed = false;
    if (p.dashCooldown <= 0 && p.fuel > 5 && len > 0) {
      p.fuel *= 0.90;
      p.dashTimer = 0.22;
      p.dashCooldown = 1.1;
      if (game.mapRun) game.mapRun.dashes++;
      game.shake = 6;
      sfx.dash();
      game.spawnParticles(p.x, p.y, 16, '#38bdf8', 140, 0.45);
      game.addFloatingText(p.x, p.y - 24, 'FLARE DASH!', '#38bdf8');
    }
  }

  game.wind.timer += dt;
  const windMult = (mutators.galeForce ? 2.4 : 1.0) * level.wind;
  const wx = Math.cos(game.wind.timer * 0.35) * 32 * windMult;
  const wy = Math.sin(game.wind.timer * 0.25) * 22 * windMult;
  game.wind.x = wx;
  game.wind.y = wy;

  let moveSpeed = stage.speed * (1 + game.upgradeLevel('quick_feet') * 0.15);
  if (p.dashTimer > 0) moveSpeed *= 2.6;

  for (const h of hazards) {
    if (h.kind === 'snow' && Math.hypot(p.x - h.x, p.y - h.y) < h.radius) {
      moveSpeed *= 0.6;
      break;
    }
  }

  const updraft = game.upgradeLevel('updraft');
  let pushX = updraft ? dx * 55 * updraft : wx;
  let pushY = updraft ? dy * 55 * updraft : wy;
  if (game.mapRun && !updraft) {
    const map = game.mapRun.definition;
    if (map.gravity === 'sun' || map.gravity === 'blackhole') {
      const ox = level.width / 2 - p.x;
      const oy = level.height / 2 - p.y;
      const distance = Math.max(1, Math.hypot(ox, oy));
      const strength = map.gravity === 'sun'
        ? 48000 / (distance * distance + 50000)
        : Math.min(115, 68000 / (distance + 120));
      pushX += ox / distance * strength;
      pushY += oy / distance * strength;
    }
  }

  p.x = Math.max(40, Math.min(level.width - 40, p.x + (dx * moveSpeed + pushX) * dt));
  p.y = Math.max(40, Math.min(level.height - 40, p.y + (dy * moveSpeed + pushY) * dt));

  if (!game.mapRun) game.meltFrost(p.x, p.y, stage.radius * longReach * 1.45);

  const emberTrailTier = game.upgradeLevel('ember_trail');
  if (emberTrailTier) {
    p.trailTimer -= dt;
    if (p.trailTimer <= 0) {
      p.trailTimer = 0.25 / emberTrailTier;
      const tx = upgrades.has('updraft') ? p.x + dx * 65 : p.x;
      const ty = upgrades.has('updraft') ? p.y + dy * 65 : p.y;
      game.spawnParticles(tx, ty, 3, '#fb923c', 45, 0.4);
      for (const f of game.grid.query(tx, ty, 36 + (emberTrailTier - 1) * 8)) {
        if (f.state === 'fresh' && f.type.minStage === 0) f.state = 'burning';
      }
    }
  }
}
