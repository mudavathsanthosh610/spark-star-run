export function updateParticles(game, dt) {
  for (let i = game.particleCount - 1; i >= 0; i--) {
    const pt = game.particles[i];
    if (game.mutators.galeForce) {
      pt.vx += game.wind.y * 0.08 * dt;
      pt.vy -= game.wind.x * 0.04 * dt;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) {
      game.particleCount--;
      game.particles[i] = game.particles[game.particleCount];
      game.particles[game.particleCount] = pt;
    }
  }
  for (let i = game.floatingTexts.length - 1; i >= 0; i--) {
    const ft = game.floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) game.floatingTexts.splice(i, 1);
  }
}

export function drawParticles(ctx, game) {
  for (let index = 0; index < game.particleCount; index++) {
    const pt = game.particles[index];
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  for (const ft of game.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
}
