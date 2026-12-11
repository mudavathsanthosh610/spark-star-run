import { STAGES } from '../data/stages.js';
import { drawSTARTracker } from '../star.js';

export function drawHUD(ctx, game) {
  if (game.mapRun) {
    drawStarRunHUD(ctx, game);
    return;
  }
  const { W, H, player: p, level, fuels, hazards } = game;
  const stage = STAGES[p.stageIdx];
  const maxFuelCap = 100 * (p.stageIdx + 1);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(20, 20, 250, 94);
  ctx.strokeStyle = stage.color;
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 250, 94);

  ctx.fillStyle = stage.color;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`LVL ${level.id}/20`, 34, 44);

  ctx.fillStyle = stage.color;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(stage.name.toUpperCase(), 34, 63);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`SIZE: ${Math.floor(p.size)} / ${level.goalSize}`, 34, 88);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(W - 290, 20, 270, 88);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(W - 290, 20, 270, 88);

  const fuelPct = Math.max(0, Math.min(1, p.fuel / maxFuelCap));
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(W - 274, 34, 238, 18);
  ctx.fillStyle = game.activeFuelZoneId ? '#22c55e' : fuelPct < 0.25 ? '#ef4444' : '#f97316';
  ctx.fillRect(W - 274, 34, 238 * fuelPct, 18);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`FUEL: ${Math.ceil(p.fuel)}   |   SCORE: ${Math.floor(game.score)}`, W - 274, 74);
  if (game.activeFuelZoneId) {
    ctx.fillStyle = '#a3e635';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('RECHARGING +14 / SEC', W - 274, 98);
  } else if (game.dangerWarning > 0.3) {
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('DANGER ZONE NEARBY', W - 274, 98);
  }

  const pillWidth = Math.min(360, W - 40);
  const pillX = (W - pillWidth) / 2;
  const pillY = 16;
  const urgent = game.stageTimeLeft < 10;
  const pulse = 0.65 + Math.sin(game.time * 8) * 0.35;
  ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
  fillRoundedRect(ctx, pillX, pillY, pillWidth, 98, 14);
  ctx.fill();
  ctx.strokeStyle = urgent ? `rgba(239, 68, 68, ${pulse})` : stage.color;
  ctx.lineWidth = urgent ? 3 : 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`LEVEL ${level.id}  |  STAGE ${game.subStageIndex + 1}/3`, W / 2, 39);
  const levelPoints = Math.max(0, Math.floor(game.score - game.levelStartScore));
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '12px sans-serif';
  ctx.fillText(
    `PTS ${levelPoints}/${game.stageTargetPoints}  •  SIZE ${Math.floor(p.size)}/${game.stageTargetSize}`,
    W / 2,
    61
  );
  ctx.fillStyle = urgent ? `rgba(239, 68, 68, ${pulse})` : '#fbbf24';
  ctx.font = 'bold 22px sans-serif';
  if (urgent) {
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 12 * pulse;
  }
  ctx.fillText(`${Math.max(0, game.stageTimeLeft).toFixed(1)}s`, W / 2, 91);
  ctx.shadowBlur = 0;

  if (p.combo >= 2) {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${p.combo}x BLAZE COMBO!`, W / 2, 158);
  }

  ctx.fillStyle = game.theme.accent;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`MAP THEME: ${game.theme.indicator}`, W / 2, 132, W * 0.48);

  const mapWidth = 176;
  const mapHeight = 164;
  const mx = W - mapWidth - 20;
  const my = H - mapHeight - 20;
  ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
  ctx.fillRect(mx, my, mapWidth, mapHeight);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, mapWidth, mapHeight);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + 5, my + 5, mapWidth - 10, mapHeight - 10);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TACTICAL RADAR', mx + 10, my + 17);
  drawRadar(ctx, game, mx + 9, my + 24, mapWidth - 18, 98);
  drawRadarLegend(ctx, mx + 9, my + 137);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('[WASD/Arrows] Move   [SPACE/Right-Click] Flare Dash   [F1] Telemetry   [P] Pause', 20, H - 20);

  if (game.debugTelemetry) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(20, 124, 250, 96);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '12px monospace';
    ctx.fillText(`ENGINE: 60Hz Fixed Timestep`, 32, 146);
    ctx.fillText(`SPATIAL GRID: 128px Buckets`, 32, 164);
    ctx.fillText(`ENTITIES: ${fuels.length + hazards.length}`, 32, 182);
    ctx.fillText(`FRAME TIME: ${game.loop.frameMs.toFixed(2)} ms`, 32, 200);
    ctx.fillText(`FPS: ${game.loop.fps.toFixed(0)}`, 32, 216);
  }

  if (urgent) {
    const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.24, W / 2, H / 2, Math.max(W, H) * 0.72);
    edge.addColorStop(0, 'rgba(239, 68, 68, 0)');
    edge.addColorStop(1, `rgba(239, 68, 68, ${0.12 + pulse * 0.12})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
  }

  if (game.dangerWarning > 0) {
    const dangerPulse = game.dangerWarning * (0.13 + (Math.sin(game.time * 12) + 1) * 0.07);
    const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
    edge.addColorStop(0, 'rgba(239, 68, 68, 0)');
    edge.addColorStop(1, `rgba(239, 68, 68, ${dangerPulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
    if (game.dangerWarning > 0.6) {
      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 12;
      ctx.fillText('DANGER: FUEL DRAIN  |  FLARE DASH TO CROSS', W / 2, H - 48);
      ctx.shadowBlur = 0;
    }
  }

  if (game.paused) {
    ctx.fillStyle = 'rgba(7, 11, 20, 0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED (Press P to Resume)', W / 2, H / 2);
  }
}

function drawStarRunHUD(ctx, game) {
  const { W, H, player, mapRun, level, fuels, fuelCells, wildlife, hazards, camera } = game;
  const map = mapRun.definition;
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  ctx.fillRect(12, 12, 230, 82);
  ctx.strokeStyle = map.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 230, 82);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(map.name.toUpperCase(), 24, 33);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px sans-serif';
  ctx.fillText(`${map.act} · LEVEL ${level.id}/20`, 24, 51);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`SCORE ${game.score}`, 24, 76);
  const fuelX = W - 230;
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  ctx.fillRect(fuelX - 12, 12, 220, 54);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(fuelX - 12, 12, 220, 54);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(fuelX, 24, 194, 12);
  ctx.fillStyle = player.fuel < 18 ? '#ef4444' : '#f97316';
  ctx.fillRect(fuelX, 24, 194 * Math.max(0, Math.min(1, player.fuel / 100)), 12);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`FUEL ${Math.ceil(player.fuel)}  ·  HITS ${mapRun.hits}`, fuelX, 55);
  drawStarRadar(ctx, game, Math.max(154, W - 200), H - 164, 176, 142);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('[WASD/ARROWS] MOVE  [SPACE/RIGHT-CLICK] DASH  [F1] TELEMETRY  [P] PAUSE', 16, H - 16);
  if (game.dangerWarning > 0) {
    ctx.fillStyle = `rgba(239,68,68,${game.dangerWarning * 0.1})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (game.debugTelemetry) {
    ctx.fillStyle = 'rgba(2,6,23,0.86)';
    ctx.fillRect(12, 105, 228, 90);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '11px monospace';
    ctx.fillText(`FPS: ${game.loop.fps.toFixed(0)}`, 24, 124);
    ctx.fillText(`FRAME: ${game.loop.frameMs.toFixed(2)} ms`, 24, 142);
    ctx.fillText(`ENTITIES: ${fuels.length + fuelCells.length + hazards.length + wildlife.length}`, 24, 160);
    ctx.fillText(`SPATIAL GRID: 128px BUCKETS`, 24, 178);
  }
  drawSTARTracker(ctx, game);
  if (game.paused || game.menuOpen) {
    ctx.fillStyle = 'rgba(2,6,23,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2);
  }
}

function drawStarRadar(ctx, game, x, y, width, height) {
  const { level, player, fuels, fuelCells, wildlife, hazards, camera, W, H, time } = game;
  const radarW = Math.min(width, W - x - 14);
  const radarH = Math.min(height, H - y - 64);
  const sx = radarW / level.width;
  const sy = radarH / level.height;
  ctx.fillStyle = 'rgba(2,6,23,0.86)';
  ctx.fillRect(x, y, radarW, radarH + 58);
  ctx.strokeStyle = '#64748b';
  ctx.strokeRect(x, y, radarW, radarH + 58);
  ctx.fillStyle = 'rgba(15,23,42,0.94)';
  ctx.fillRect(x + 6, y + 6, radarW - 12, radarH - 12);
  for (const fuel of fuels) {
    if (fuel.state !== 'fresh') continue;
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 6 + fuel.x * sx, y + 6 + fuel.y * sy, 2, 2);
  }
  for (const cell of fuelCells) {
    if (cell.state !== 'fresh') continue;
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.arc(x + 6 + cell.x * sx, y + 6 + cell.y * sy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const drone of wildlife) {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath(); ctx.arc(x + 6 + drone.x * sx, y + 6 + drone.y * sy, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const hazard of hazards) {
    ctx.strokeStyle = hazard.kind === 'eruption' && hazard.timer < 1 ? '#fef08a' :
      hazard.kind === 'asteroid' ? '#a78bfa' : '#ef4444';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x + 6 + hazard.x * sx, y + 6 + hazard.y * sy,
      Math.max(2, Math.min(8, hazard.radius * (sx + sy) / 2)), 0, Math.PI * 2);
    ctx.stroke();
  }
  const viewW = W / camera.zoom;
  const viewH = H / camera.zoom;
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 6 + (camera.x - viewW / 2) * sx, y + 6 + (camera.y - viewH / 2) * sy, viewW * sx, viewH * sy);
  ctx.fillStyle = '#ff6b00';
  ctx.shadowColor = '#ff6b00';
  ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(x + 6 + player.x * sx, y + 6 + player.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '8px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`★ ${mapRunStars(game)}  ·  ◈ FUEL  ·  ● DRONE  ·  ◌ HAZARD  ·  ORANGE VIEW`, x + 7, y + radarH + 17);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(`TIME ${Math.ceil(game.mapRun.timeLeft)}s  ·  STARS ${game.mapRun.stars}/${game.mapRun.definition.starTarget}  ·  ${game.mapRun.dashes} DASH`, x + 7, y + radarH + 36);
  ctx.fillStyle = `rgba(239,68,68,${0.5 + Math.sin(time * 10) * 0.25})`;
}

function mapRunStars(game) {
  return game.mapRun.stars;
}

function drawRadar(ctx, game, x, y, width, height) {
  const { level, fuels, hazards, fuelZones, player, camera, W, H, time } = game;
  const scaleX = width / level.width;
  const scaleY = height / level.height;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
  ctx.lineWidth = 1;
  for (let index = 1; index < 4; index++) {
    ctx.beginPath();
    ctx.moveTo(x + width * index / 4, y);
    ctx.lineTo(x + width * index / 4, y + height);
    ctx.moveTo(x, y + height * index / 4);
    ctx.lineTo(x + width, y + height * index / 4);
    ctx.stroke();
  }

  for (const f of fuels) {
    if (f.state !== 'fresh') continue;
    const color = f.type.color || '#cbd5e1';
    const size = f.type.id === 'star' ? 3 : f.type.id === 'cabin' ? 3 : 2;
    ctx.fillStyle = color;
    ctx.fillRect(x + f.x * scaleX - size / 2, y + f.y * scaleY - size / 2, size, size);
  }

  for (const h of hazards) {
    if (h.kind === 'danger_zone') {
      const pulse = 0.72 + Math.sin(time * 4 + h.y) * 0.2;
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + h.x * scaleX, y + h.y * scaleY, Math.max(4, h.radius * (scaleX + scaleY) / 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(x + h.x * scaleX, y + h.y * scaleY, 2, 0, Math.PI * 2); ctx.fill();
    } else if (h.kind === 'cloud') {
      ctx.fillStyle = '#f87171';
      ctx.beginPath(); ctx.arc(x + h.x * scaleX, y + h.y * scaleY, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  for (const zone of fuelZones) {
    const pulse = 5 + Math.sin(time * 4 + zone.id) * 1.4;
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x + zone.x * scaleX, y + zone.y * scaleY, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath(); ctx.arc(x + zone.x * scaleX, y + zone.y * scaleY, 2, 0, Math.PI * 2); ctx.fill();
  }

  const viewWidth = W / Math.max(0.1, camera.zoom);
  const viewHeight = H / Math.max(0.1, camera.zoom);
  ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
  ctx.strokeStyle = 'rgba(251, 146, 60, 0.82)';
  ctx.lineWidth = 1;
  ctx.fillRect(
    x + (camera.x - viewWidth / 2) * scaleX,
    y + (camera.y - viewHeight / 2) * scaleY,
    viewWidth * scaleX,
    viewHeight * scaleY
  );
  ctx.strokeRect(
    x + (camera.x - viewWidth / 2) * scaleX,
    y + (camera.y - viewHeight / 2) * scaleY,
    viewWidth * scaleX,
    viewHeight * scaleY
  );

  const px = x + player.x * scaleX;
  const py = y + player.y * scaleY;
  ctx.fillStyle = 'rgba(255, 107, 0, 0.26)';
  ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff6b00';
  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawRadarLegend(ctx, x, y) {
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(x + 5, y, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillText('STAR', x + 12, y + 3);
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x + 57, y, 4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('FUEL', x + 65, y + 3);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(x + 111, y, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillText('DANGER', x + 118, y + 3);
}

function fillRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
