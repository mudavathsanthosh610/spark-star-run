import { STAGES } from '../data/stages.js';
import { drawParticles } from './particles.js';

export function drawWorld(ctx, game) {
  if (game.mapRun || game.spaceCampaign) {
    drawSpaceWorld(ctx, game);
    return;
  }
  const { W, H, camera, level: lv, player: p, frostCanvas, hazards, lanterns, fuels, wildlife, Sprites } = game;
  const stage = STAGES[p.stageIdx];
  const theme = game.theme;

  ctx.save();
  const sx = (Math.random() - 0.5) * game.shake;
  const sy = (Math.random() - 0.5) * game.shake;
  ctx.translate(W / 2 + sx, H / 2 + sy);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  ctx.fillStyle = game.thawTimer > 0 ? '#1e3a2f' : theme.ground;
  ctx.fillRect(0, 0, lv.width, lv.height);
  drawTerrainContours(ctx, game);
  ctx.drawImage(frostCanvas, 0, 0);
  drawCloudCanopy(ctx, game);
  drawWorldBorder(ctx, lv);

  for (const h of hazards) drawHazard(ctx, game, h);
  for (const zone of game.fuelZones) drawFuelZone(ctx, game, zone);

  for (const l of lanterns) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 3, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(l.x - 7, l.y - 12, 14, 17);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(l.x - 2, l.y - 34, 4, 25);
    ctx.fillRect(l.x - 8, l.y - 37, 16, 5);
    ctx.fillStyle = l.lit ? '#fbbf24' : '#1e293b';
    ctx.shadowColor = l.lit ? '#f59e0b' : 'transparent';
    ctx.shadowBlur = l.lit ? 18 : 0;
    ctx.beginPath(); ctx.arc(l.x, l.y - 32, 6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  const parallaxY = Math.max(-4, Math.min(4, (p.y - camera.y) * 0.025));
  const viewHalfWidth = W / (2 * camera.zoom);
  const viewHalfHeight = H / (2 * camera.zoom);
  for (const f of fuels) {
    if (
      f.x < camera.x - viewHalfWidth - 110 ||
      f.x > camera.x + viewHalfWidth + 110 ||
      f.y < camera.y - viewHalfHeight - 110 ||
      f.y > camera.y + viewHalfHeight + 110
    ) continue;
    if (f.state === 'ash') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.type.radius * 0.7, 0, Math.PI * 2); ctx.fill();
      continue;
    }

    const spr = Sprites[f.type.id];
    if (!spr) continue;

    const bob = f.type.id === 'star' ? Math.sin(game.time * 3.2 + f.x * 0.013 + f.y * 0.009) * 4 : 0;
    const drawY = f.y + parallaxY + bob;
    const shadowWidth = f.type.id === 'cabin' ? 45 : f.type.id === 'tree' ? 31 : f.type.radius;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
    ctx.beginPath();
    ctx.ellipse(f.x + 7, f.y + 5, shadowWidth, Math.max(5, shadowWidth * 0.3), -0.16, 0, Math.PI * 2);
    ctx.fill();

    if (f.type.id === 'star') {
      const pulse = 0.76 + Math.sin(game.time * 2.4 + f.x * 0.01) * 0.13;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = pulse;
      const halo = ctx.createRadialGradient(f.x, drawY, 2, f.x, drawY, 38);
      halo.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
      halo.addColorStop(0.55, 'rgba(234, 179, 8, 0.16)');
      halo.addColorStop(1, 'rgba(234, 179, 8, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(f.x, drawY, 38, 0, Math.PI * 2); ctx.fill();
      ctx.translate(f.x, drawY);
      ctx.rotate(Math.sin(game.time * 1.5 + f.y * 0.01) * 0.12);
      ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
      drawOrbitingSparkles(ctx, game.time + f.x * 0.02, 19);
      ctx.restore();
    } else {
      const anchorY = f.type.id === 'tree' ? f.y - spr.height + 8 + parallaxY : f.y - spr.height + 6 + parallaxY;
      const nearFlame = Math.max(0, 1 - Math.hypot(p.x - f.x, p.y - f.y) / 360);
      ctx.save();
      if (nearFlame > 0.02 && (f.type.id === 'tree' || f.type.id === 'cabin')) {
        ctx.shadowColor = `rgba(255, 126, 35, ${nearFlame * 0.85})`;
        ctx.shadowBlur = nearFlame * 22;
      }
      ctx.drawImage(spr, f.x - spr.width / 2, anchorY);
      ctx.restore();
    }

    if (f.state === 'burning') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = theme.ember + '88';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.type.radius * (0.9 + Math.sin(game.time * 8 + f.x) * 0.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.fillStyle = '#f8fafc';
  for (const w of wildlife) {
    const hopY = Math.abs(Math.sin(w.hop)) * 4;
    ctx.fillRect(w.x - 4, w.y - 4 - hopY, 8, 6);
  }

  const reachMult = 1 + game.upgradeLevel('long_reach') * 0.22;
  const activeRadius = stage.radius * reachMult;
  const lightRadius = stage.light * reachMult;
  drawPlayerFlame(ctx, game, activeRadius, lightRadius, theme);

  drawParticles(ctx, game);

  if (game.debugTelemetry) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < lv.width; gx += 128) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, lv.height); ctx.stroke();
    }
    for (let gy = 0; gy < lv.height; gy += 128) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(lv.width, gy); ctx.stroke();
    }
  }

  if (game.mutators.flashFrost) drawIceCrystals(ctx, game);
  ctx.restore();
  drawThemeWeather(ctx, game);
}

function drawTerrainContours(ctx, game) {
  const { W, H, camera, level, player } = game;
  const zoom = Math.max(0.1, camera.zoom);
  const left = Math.max(0, camera.x - W / zoom / 2 - 60);
  const right = Math.min(level.width, camera.x + W / zoom / 2 + 60);
  const top = Math.max(0, camera.y - H / zoom / 2 - 60);
  const bottom = Math.min(level.height, camera.y + H / zoom / 2 + 60);
  const spacing = 164;

  ctx.save();
  ctx.lineWidth = 1.3;
  for (let y = Math.floor(top / spacing) * spacing; y <= bottom; y += spacing) {
    const row = Math.round(y / spacing);
    ctx.strokeStyle = row % 4 === 0 ? 'rgba(217, 119, 6, 0.42)' : 'rgba(120, 53, 15, 0.27)';
    ctx.beginPath();
    ctx.moveTo(left, y + Math.sin(left * 0.006 + row) * 10);
    for (let x = left + 110; x <= right + 110; x += 110) {
      const wave = Math.sin(x * 0.006 + row * 0.9) * 9 + Math.cos(x * 0.002 + row) * 5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  for (let x = Math.floor(left / spacing) * spacing; x <= right; x += spacing) {
    const col = Math.round(x / spacing);
    ctx.strokeStyle = col % 4 === 0 ? 'rgba(217, 119, 6, 0.34)' : 'rgba(120, 53, 15, 0.2)';
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(top * 0.006 + col) * 7, top);
    for (let y = top + 110; y <= bottom + 110; y += 110) {
      const wave = Math.sin(y * 0.006 + col * 0.8) * 7 + Math.cos(y * 0.002 + col) * 4;
      ctx.lineTo(x + wave, y);
    }
    ctx.stroke();
  }

  const thawGlow = ctx.createRadialGradient(player.x, player.y, 30, player.x, player.y, 340);
  thawGlow.addColorStop(0, 'rgba(217, 119, 6, 0.1)');
  thawGlow.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = thawGlow;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.restore();
}

function drawWorldBorder(ctx, level) {
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.lineWidth = 34;
  ctx.strokeRect(0, 0, level.width, level.height);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(17, 17, level.width - 34, level.height - 34);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, level.width - 48, level.height - 48);
  ctx.restore();
}

function drawCloudCanopy(ctx, game) {
  const { level, time } = game;
  ctx.save();
  for (let index = 0; index < 7; index++) {
    const x = ((index * 613 + time * (8 + index % 3)) % level.width);
    const y = (index * 397 + 180) % level.height;
    const width = 90 + index % 3 * 24;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.14)';
    ctx.beginPath(); ctx.ellipse(x + 25, y + 34, width * 0.72, 22, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.045)';
    ctx.beginPath();
    ctx.arc(x, y, 34, Math.PI, 0);
    ctx.arc(x + 34, y - 10, 43, Math.PI, 0);
    ctx.arc(x + 75, y, 32, Math.PI, 0);
    ctx.lineTo(x + 107, y + 12);
    ctx.lineTo(x - 34, y + 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHazard(ctx, game, hazard) {
  const { time, player } = game;
  if (hazard.kind === 'snow') {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.18)';
    ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.stroke();
  } else if (hazard.kind === 'puddle') {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.3)';
    ctx.beginPath(); ctx.ellipse(hazard.x + 7, hazard.y + 8, hazard.radius, hazard.radius * 0.66, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(2, 132, 199, 0.82)';
    ctx.beginPath(); ctx.ellipse(hazard.x, hazard.y, hazard.radius, hazard.radius * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(hazard.x, hazard.y, hazard.radius, hazard.radius * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.4)';
    ctx.beginPath(); ctx.ellipse(hazard.x, hazard.y, hazard.radius * 0.55, hazard.radius * 0.35, time * 0.2, 0, Math.PI * 2); ctx.stroke();
  } else if (hazard.kind === 'cloud') {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.25)';
    ctx.beginPath(); ctx.ellipse(hazard.x + 20, hazard.y + 28, hazard.radius * 0.95, hazard.radius * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.84)';
    ctx.beginPath();
    ctx.arc(hazard.x - 24, hazard.y + 4, 27, 0, Math.PI * 2);
    ctx.arc(hazard.x + 5, hazard.y - 10, 34, 0, Math.PI * 2);
    ctx.arc(hazard.x + 34, hazard.y + 5, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 2;
    for (let drop = 0; drop < 3; drop++) {
      const x = hazard.x - 12 + drop * 16;
      const y = hazard.y + 35 + (time * 38 + drop * 12) % 18;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 8); ctx.stroke();
    }
  } else if (hazard.kind === 'danger_zone') {
    drawDangerZone(ctx, game, hazard);
  }
}

function drawDangerZone(ctx, game, hazard) {
  const { player, time } = game;
  const pulse = 0.64 + Math.sin(time * 4.2 + hazard.x) * 0.22;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 22;
  ctx.fillStyle = 'rgba(127, 29, 29, 0.22)';
  ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2); ctx.fill();
  ctx.setLineDash([12, 8]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius - 3, -time * 0.45, Math.PI * 2 - time * 0.45); ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.7)';
  ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius * (0.4 + (time * 0.22) % 0.35), 0, Math.PI * 2); ctx.stroke();

  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4 + time * 0.25;
    const radius = 30 + (index % 2) * 20;
    const x = hazard.x + Math.cos(angle) * radius;
    const y = hazard.y + Math.sin(angle) * radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = index % 2 ? '#f87171' : '#c084fc';
    ctx.beginPath(); ctx.moveTo(-7, -4); ctx.lineTo(0, 0); ctx.lineTo(-7, 4); ctx.lineTo(7, 4); ctx.lineTo(0, 0); ctx.lineTo(7, -4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  for (let index = 0; index < 6; index++) {
    const angle = index * Math.PI / 3 + 0.18;
    const x = hazard.x + Math.cos(angle) * (hazard.radius - 12);
    const y = hazard.y + Math.sin(angle) * (hazard.radius - 12);
    const size = 10 + index % 3 * 3;
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.moveTo(x, y - size); ctx.lineTo(x - size * 0.55, y + size * 0.6); ctx.lineTo(x + size * 0.6, y + size * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.moveTo(x, y - size); ctx.lineTo(x - size * 0.1, y + size * 0.05); ctx.lineTo(x + size * 0.3, y); ctx.closePath(); ctx.fill();
  }

  ctx.restore();
  if (Math.hypot(player.x - hazard.x, player.y - hazard.y) < hazard.radius + 78) {
    drawWorldBadge(ctx, game, hazard.x, hazard.y - hazard.radius - 18, 'DANGER: FUEL DRAIN', '#fecaca', '#7f1d1d');
  }
}

function drawFuelZone(ctx, game, zone) {
  const { time, player } = game;
  const pulse = 0.76 + Math.sin(time * 3.5 + zone.id) * 0.16;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(zone.x, zone.y, 5, zone.x, zone.y, zone.radius * 1.35);
  glow.addColorStop(0, 'rgba(163, 230, 53, 0.21)');
  glow.addColorStop(0.55, 'rgba(250, 204, 21, 0.13)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.radius * 1.35, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = pulse;
  ctx.fillStyle = 'rgba(20, 83, 45, 0.44)';
  ctx.beginPath(); ctx.ellipse(zone.x, zone.y + 8, zone.radius * 0.9, zone.radius * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  for (let rune = 0; rune < 12; rune++) {
    const angle = rune * Math.PI / 6 + time * 0.55;
    const inner = zone.radius * 0.72;
    const outer = zone.radius * 0.84;
    const x1 = zone.x + Math.cos(angle) * inner;
    const y1 = zone.y + Math.sin(angle) * inner;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(zone.x + Math.cos(angle) * outer, zone.y + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(134, 239, 172, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(zone.x, zone.y, zone.radius * 0.46, zone.radius * 0.3, time * 0.35, 0, Math.PI * 2);
  ctx.stroke();

  for (let index = 0; index < 9; index++) {
    const angle = index * 2.4 + time * (0.4 + index % 3 * 0.09);
    const radius = 20 + (index * 17 % 52);
    const rise = (time * (15 + index % 4 * 4) + index * 23) % 75;
    ctx.globalAlpha = 0.42 + Math.sin(time * 3 + index) * 0.22;
    ctx.fillStyle = index % 2 ? '#a3e635' : '#facc15';
    ctx.beginPath();
    ctx.arc(zone.x + Math.cos(angle) * radius, zone.y + Math.sin(angle) * radius - rise, 2 + index % 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawWorldBadge(ctx, game, zone.x, zone.y - zone.radius - 18, 'FUEL ZONE +RECHARGE', '#ecfccb', '#166534');
  if (game.activeFuelZoneId === zone.id || Math.hypot(player.x - zone.x, player.y - zone.y) < zone.radius) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, 88);
    aura.addColorStop(0, 'rgba(190, 242, 100, 0.24)');
    aura.addColorStop(1, 'rgba(190, 242, 100, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(player.x, player.y, 88, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawWorldBadge(ctx, game, x, y, text, color, background) {
  ctx.save();
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  const width = ctx.measureText(text).width + 16;
  const halfWidth = game.W / (2 * game.camera.zoom);
  const halfHeight = game.H / (2 * game.camera.zoom);
  const marginX = (width / 2 + 8) / game.camera.zoom;
  const marginY = 16 / game.camera.zoom;
  x = Math.max(game.camera.x - halfWidth + marginX, Math.min(game.camera.x + halfWidth - marginX, x));
  y = Math.max(game.camera.y - halfHeight + marginY, Math.min(game.camera.y + halfHeight - marginY, y));
  ctx.fillStyle = background;
  ctx.beginPath();
  ctx.moveTo(x - width / 2 + 6, y - 13);
  ctx.lineTo(x + width / 2 - 6, y - 13);
  ctx.quadraticCurveTo(x + width / 2, y - 13, x + width / 2, y - 7);
  ctx.lineTo(x + width / 2, y + 1);
  ctx.quadraticCurveTo(x + width / 2, y + 7, x + width / 2 - 6, y + 7);
  ctx.lineTo(x - width / 2 + 6, y + 7);
  ctx.quadraticCurveTo(x - width / 2, y + 7, x - width / 2, y + 1);
  ctx.lineTo(x - width / 2, y - 7);
  ctx.quadraticCurveTo(x - width / 2, y - 13, x - width / 2 + 6, y - 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

function drawOrbitingSparkles(ctx, time, radius) {
  ctx.fillStyle = '#fef08a';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 8;
  for (let index = 0; index < 3; index++) {
    const angle = time + index * Math.PI * 2 / 3;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, index === 0 ? 2 : 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawPlayerFlame(ctx, game, activeRadius, lightRadius, theme) {
  const { player: p } = game;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowGrad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, lightRadius);
  glowGrad.addColorStop(0, theme.glow + '73');
  glowGrad.addColorStop(0.5, theme.glow + '24');
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath(); ctx.arc(p.x, p.y, lightRadius, 0, Math.PI * 2); ctx.fill();

  const coreColor = game.mutators.glassFlame ? '#38bdf8' : theme.core;
  ctx.fillStyle = game.mutators.glassFlame ? '#e879f9' : theme.ember;
  ctx.beginPath(); ctx.arc(p.x, p.y, activeRadius * 0.65, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = coreColor;
  ctx.beginPath(); ctx.arc(p.x, p.y, activeRadius * 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, activeRadius, 0, Math.PI * 2); ctx.stroke();

  if (p.shieldActive) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, activeRadius + 7, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.save();
  ctx.globalAlpha = 0.32;
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2;
  for (let wave = 0; wave < 3; wave++) {
    const y = p.y - 20 - wave * 13 + Math.sin(game.time * 4 + wave) * 3;
    ctx.beginPath();
    ctx.moveTo(p.x - 18, y);
    ctx.quadraticCurveTo(p.x - 7, y - 5, p.x + 2, y);
    ctx.quadraticCurveTo(p.x + 12, y + 5, p.x + 20, y - 1);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let ember = 0; ember < 9; ember++) {
    const angle = ember * 2.399 + game.time * 0.28;
    const rise = (game.time * (14 + ember % 4 * 5) + ember * 19) % 72;
    const radius = 14 + ember % 5 * 9;
    ctx.globalAlpha = 0.42 * (1 - rise / 85);
    ctx.fillStyle = ember % 2 ? '#f97316' : '#facc15';
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(angle) * radius, p.y + Math.sin(angle) * 12 - rise, 1.5 + ember % 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpaceWorld(ctx, game) {
  const { W, H, camera, level, player, hazards, fuels, fuelCells, wildlife, Sprites } = game;
  const zoom = camera.zoom;
  const halfWidth = W / (2 * zoom);
  const halfHeight = H / (2 * zoom);
  ctx.save();
  ctx.translate(W / 2 + (Math.random() - 0.5) * game.shake, H / 2 + (Math.random() - 0.5) * game.shake);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.fillStyle = '#070b1b';
  ctx.fillRect(camera.x - halfWidth, camera.y - halfHeight, W / zoom, H / zoom);
  if (game.backgroundCanvas) {
    const background = game.backgroundCanvas;
    const sourceX = Math.max(0, (camera.x - halfWidth) / level.width * background.width);
    const sourceY = Math.max(0, (camera.y - halfHeight) / level.height * background.height);
    const sourceWidth = Math.min(background.width - sourceX, W / zoom / level.width * background.width);
    const sourceHeight = Math.min(background.height - sourceY, H / zoom / level.height * background.height);
    const destX = camera.x - halfWidth;
    const destY = camera.y - halfHeight;
    if (sourceWidth > 0 && sourceHeight > 0) {
      ctx.drawImage(background, sourceX, sourceY, sourceWidth, sourceHeight, destX, destY,
        sourceWidth / background.width * level.width, sourceHeight / background.height * level.height);
    }
  }

  for (const hazard of hazards) {
    if (!isVisible(hazard.x, hazard.y, hazard.radius + 20, camera, halfWidth, halfHeight)) continue;
    if (hazard.kind === 'asteroid') {
      ctx.drawImage(Sprites.asteroid, hazard.x - 32, hazard.y - 32, 64, 64);
    } else if (hazard.kind === 'heat_corona' || hazard.kind === 'heat_core') {
      const radius = hazard.radius;
      ctx.fillStyle = hazard.kind === 'heat_core' ? 'rgba(249,115,22,0.22)' : 'rgba(251,146,60,0.1)';
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hazard.kind === 'heat_core' ? '#fb923c' : 'rgba(251,146,60,0.62)';
      ctx.setLineDash([10, 10]);
      ctx.lineWidth = hazard.kind === 'heat_core' ? 3 : 2;
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else if (hazard.kind === 'event_horizon') {
      ctx.fillStyle = 'rgba(16,185,129,0.14)';
      ctx.beginPath(); ctx.ellipse(hazard.x, hazard.y, 245, 90, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2); ctx.stroke();
    } else if (hazard.kind === 'lava_rift') {
      ctx.save();
      ctx.strokeStyle = 'rgba(249,115,22,0.3)';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(hazard.x - hazard.radius, hazard.y - hazard.radius * 0.45); ctx.lineTo(hazard.x + hazard.radius, hazard.y + hazard.radius * 0.45); ctx.stroke();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hazard.x - hazard.radius, hazard.y - hazard.radius * 0.45); ctx.lineTo(hazard.x + hazard.radius, hazard.y + hazard.radius * 0.45); ctx.stroke();
      ctx.restore();
    } else if (hazard.kind === 'eruption') {
      const warning = hazard.timer < 1;
      ctx.strokeStyle = warning ? '#fef08a' : 'rgba(251,113,133,0.4)';
      ctx.lineWidth = warning ? 4 : 2;
      ctx.setLineDash([9, 8]);
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius * (warning ? 1 : 0.8), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else if (hazard.kind === 'puddle') {
      ctx.fillStyle = 'rgba(34,211,238,0.28)';
      ctx.beginPath(); ctx.ellipse(hazard.x, hazard.y, hazard.radius, hazard.radius * 0.64, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#67e8f9';
      ctx.stroke();
    } else if (hazard.kind === 'snow') {
      ctx.fillStyle = 'rgba(226,232,240,0.16)';
      ctx.beginPath(); ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2); ctx.fill();
    } else if (hazard.kind === 'cloud') {
      ctx.fillStyle = 'rgba(71,85,105,0.78)';
      ctx.beginPath(); ctx.arc(hazard.x - 18, hazard.y, 22, 0, Math.PI * 2); ctx.arc(hazard.x + 5, hazard.y - 10, 28, 0, Math.PI * 2); ctx.arc(hazard.x + 27, hazard.y, 20, 0, Math.PI * 2); ctx.fill();
    }
  }

  for (const fuel of fuels) {
    if (fuel.state !== 'fresh' || !isVisible(fuel.x, fuel.y, 40, camera, halfWidth, halfHeight)) continue;
    if (!game.mapRun && fuel.type.id !== 'star') {
      const sprite = Sprites[fuel.type.id];
      if (sprite) ctx.drawImage(sprite, fuel.x - sprite.width / 2, fuel.y - sprite.height + 8);
      continue;
    }
    const bob = Math.sin(game.time * 3 + fuel.x * 0.01) * 4;
    ctx.drawImage(Sprites.star, fuel.x - 24, fuel.y - 24 + bob);
  }
  for (const cell of fuelCells) {
    if (cell.state !== 'fresh' || !isVisible(cell.x, cell.y, 35, camera, halfWidth, halfHeight)) continue;
    ctx.drawImage(Sprites.cell, cell.x - 20, cell.y - 20 + Math.sin(game.time * 2 + cell.y) * 3);
  }
  for (const drone of wildlife) {
    if (!isVisible(drone.x, drone.y, 40, camera, halfWidth, halfHeight)) continue;
    ctx.save();
    ctx.translate(drone.x, drone.y + Math.sin(drone.hop) * 3);
    ctx.rotate(Math.atan2(drone.vy, drone.vx) * 0.06);
    ctx.drawImage(Sprites.drone, -32, -32);
    ctx.restore();
  }

  if (player.invulnerableTimer > 0) {
    ctx.strokeStyle = `rgba(125,211,252,${0.5 + Math.sin(game.time * 18) * 0.25})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(player.x, player.y, 28, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, 66);
  glow.addColorStop(0, '#fff7ed');
  glow.addColorStop(0.12, '#fb923c');
  glow.addColorStop(0.5, 'rgba(249,115,22,0.36)');
  glow.addColorStop(1, 'rgba(249,115,22,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(player.x, player.y, 66, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7ed';
  ctx.beginPath(); ctx.arc(player.x, player.y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawParticles(ctx, game);
  ctx.restore();
}

function isVisible(x, y, radius, camera, halfWidth, halfHeight) {
  return x + radius >= camera.x - halfWidth && x - radius <= camera.x + halfWidth &&
    y + radius >= camera.y - halfHeight && y - radius <= camera.y + halfHeight;
}

function drawIceCrystals(ctx, game) {
  const { player, time } = game;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let index = 0; index < 24; index++) {
    const angle = index * 2.399 + time * 0.08;
    const distance = 105 + (index % 6) * 29;
    const size = 3 + (index % 4);
    const x = player.x + Math.cos(angle) * distance;
    const y = player.y + Math.sin(angle) * distance;
    ctx.globalAlpha = 0.28 + (Math.sin(time * 2.4 + index) + 1) * 0.2;
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.moveTo(x, y - size * 2);
    ctx.lineTo(x + size * 0.75, y);
    ctx.lineTo(x, y + size * 2);
    ctx.lineTo(x - size * 0.75, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawThemeWeather(ctx, game) {
  const { W, H, time, mutators, theme } = game;
  ctx.save();
  if (mutators.galeForce) {
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 1.5;
    for (let index = 0; index < 34; index++) {
      const x = (index * 97 + time * 180) % (W + 90) - 45;
      const y = (index * 53 + time * 105) % (H + 55) - 28;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 48, y + 23); ctx.stroke();
    }
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = '#34d399';
    for (let index = 0; index < 4; index++) {
      const x = (W * (index + 1)) / 5 + Math.sin(time + index) * 26;
      const y = H * (0.25 + (index % 2) * 0.5) + Math.cos(time * 0.7 + index) * 18;
      ctx.beginPath(); ctx.arc(x, y, 34 + index * 7, time + index, time + index + 1.5); ctx.stroke();
    }
  } else if (mutators.flashFrost) {
    const mist = ctx.createRadialGradient(W * 0.5, H * 0.55, 10, W * 0.5, H * 0.55, W * 0.65);
    mist.addColorStop(0, 'rgba(34, 211, 238, 0.09)');
    mist.addColorStop(1, 'rgba(8, 27, 51, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#a5f3fc';
    for (let index = 0; index < 34; index++) {
      const x = (index * 79 + Math.sin(time + index) * 18) % W;
      const y = (index * 61 + time * 17) % H;
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (mutators.glassFlame) {
    ctx.globalAlpha = 0.76;
    for (let index = 0; index < 28; index++) {
      const x = (index * 103 + Math.sin(time * 1.8 + index) * 28) % W;
      const y = (index * 67 + Math.cos(time + index) * 24) % H;
      ctx.fillStyle = index % 2 ? '#e879f9' : '#38bdf8';
      ctx.beginPath(); ctx.arc(x, y, 1 + (index % 3), 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = theme.particles;
    for (let index = 0; index < 54; index++) {
      const x = (index * 89 + Math.sin(time * 0.3 + index) * 12) % W;
      const y = (index * 47 + time * (14 + index % 11)) % H;
      ctx.beginPath(); ctx.arc(x, y, 1 + (index % 3) * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
