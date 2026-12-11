import { getMapForLevel } from './maps.js';

export function drawSTARBriefing(ctx, game) {
  const { W, H, level } = game;
  const map = getMapForLevel(level.id);
  drawBackdrop(ctx, W, H, map.accent);
  ctx.textAlign = 'center';
  ctx.fillStyle = map.accent;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`${map.act.toUpperCase()}  ·  LEVEL ${level.id}/20`, W / 2, H * 0.13);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(map.name.toUpperCase(), W / 2, H * 0.21);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '16px sans-serif';
  ctx.fillText(wrapLine(ctx, map.briefing, Math.min(780, W - 60)), W / 2, H * 0.28);

  const panelWidth = Math.min(760, W - 48);
  const panelX = (W - panelWidth) / 2;
  const panelY = H * 0.34;
  const panelHeight = Math.min(270, H * 0.38);
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
  ctx.strokeStyle = map.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('S  ·  SITUATION', panelX + 22, panelY + 27);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px sans-serif';
  ctx.fillText(map.briefing, panelX + 22, panelY + 48, panelWidth - 44);

  const half = panelWidth / 2;
  const taskY = panelY + 78;
  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('T  ·  TASK', panelX + 22, taskY);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Collect ${map.starTarget} stars in ${map.timeLimit}s`, panelX + 22, taskY + 21);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Bonus: finish with ≥ 40 fuel', panelX + 22, taskY + 43);
  ctx.fillText('Bonus: take ≤ 2 hits', panelX + 22, taskY + 64);

  ctx.fillStyle = '#fb923c';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('A  ·  ACTION PLAN', panelX + half + 4, taskY);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  map.hazards.slice(0, 2).forEach((hazard, index) => {
    ctx.fillText(`• ${hazard}`, panelX + half + 4, taskY + 22 + index * 19, half - 28);
  });
  ctx.fillStyle = '#fde68a';
  ctx.fillText(`TIP: ${map.tip}`, panelX + half + 4, taskY + 72, half - 28);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`R  ·  RESULT  |  BEST ${game.mapRecords[map.id]?.score || 0}  ·  ${'★'.repeat(game.mapRecords[map.id]?.medals || 0)}${'☆'.repeat(3 - (game.mapRecords[map.id]?.medals || 0))}`, W / 2, panelY + panelHeight - 15);
  game.addButton(W / 2 - 115, Math.min(H - 72, panelY + panelHeight + 20), 230, 46, 'BEGIN STAR RUN', '#ea580c', () => game.beginStarRun());
  game.addButton(20, H - 54, 140, 38, 'BACK TO HUB', '#1e293b', () => game.fsm.switch('TITLE'));
}

export function drawSTARTracker(ctx, game) {
  const { W, H, level, player, mapRun } = game;
  if (!mapRun) return;
  const width = Math.min(455, W - 40);
  const x = (W - width) / 2;
  const y = H - 56;
  const phaseX = [x + 45, x + width * 0.34, x + width * 0.62, x + width - 42];
  const labels = ['S', 'T', 'A', 'R'];
  ctx.save();
  ctx.fillStyle = 'rgba(2,6,23,0.78)';
  ctx.fillRect(x, y, width, 38);
  ctx.strokeStyle = mapRun.definition.accent;
  ctx.strokeRect(x, y, width, 38);
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px sans-serif';
  labels.forEach((label, index) => {
    const active = index === 2;
    ctx.fillStyle = active ? '#facc15' : '#94a3b8';
    ctx.fillText(`${label}  ${['SITUATION', 'TASK', 'ACTION', 'RESULT'][index]}`, phaseX[index], y + 23);
  });
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(`${mapRun.stars}/${mapRun.definition.starTarget} ★`, 20, 42);
  ctx.textAlign = 'center';
  ctx.fillText(`${mapRun.timeLeft.toFixed(1)}s`, W / 2, 42);
  ctx.textAlign = 'right';
  ctx.fillText(`HITS ${mapRun.hits}  ·  DASH ${mapRun.dashes}`, W - 20, 42);

  const fuelY = 54;
  const fuelWidth = Math.min(250, W * 0.28);
  const fuelX = W - fuelWidth - 20;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(fuelX, fuelY, fuelWidth, 10);
  ctx.fillStyle = player.fuel < 15 ? '#ef4444' : '#f97316';
  ctx.fillRect(fuelX, fuelY, fuelWidth * Math.max(0, Math.min(1, player.fuel / 100)), 10);
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.font = '10px sans-serif';
  ctx.fillText(`FUEL ${Math.ceil(player.fuel)}`, fuelX, fuelY + 23);
  ctx.restore();
}

export function drawSTARResults(ctx, game) {
  const { W, H, mapRun, resultWin } = game;
  if (!mapRun) return false;
  const map = mapRun.definition;
  drawBackdrop(ctx, W, H, map.accent);

  const completed = resultWin && mapRun.stars >= map.starTarget;
  const fuelBonus = completed && game.player.fuel >= 40;
  const hitBonus = completed && mapRun.hits <= 2;
  const medals = Number(completed) + Number(fuelBonus) + Number(hitBonus);
  const timeUsed = Math.max(0, map.timeLimit - mapRun.timeLeft);
  const panelWidth = Math.min(860, W - 48);
  const panelX = (W - panelWidth) / 2;
  const panelY = H * 0.17;
  const panelHeight = Math.min(340, H * 0.46);
  const columnWidth = panelWidth / 4;

  ctx.textAlign = 'center';
  ctx.fillStyle = resultWin ? '#facc15' : '#fb7185';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(resultWin ? 'STAR RUN COMPLETE' : 'RUN ENDED', W / 2, H * 0.11);

  ctx.fillStyle = 'rgba(15,23,42,0.94)';
  ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
  ctx.strokeStyle = map.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);
  ['S  SITUATION', 'T  TASK', 'A  ACTION', 'R  RESULT'].forEach((title, index) => {
    const x = panelX + index * columnWidth;
    if (index > 0) {
      ctx.strokeStyle = '#334155';
      ctx.beginPath(); ctx.moveTo(x, panelY); ctx.lineTo(x, panelY + panelHeight); ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = ['#facc15', '#67e8f9', '#fb923c', '#a78bfa'][index];
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(title, x + columnWidth / 2, panelY + 27);
  });

  drawColumnText(ctx, map.briefing, panelX + columnWidth / 2, panelY + 61, columnWidth - 24, '#cbd5e1');
  drawColumnText(ctx, `Target: ${map.starTarget} stars\nTime: ${map.timeLimit}s\nBonus: ≥40 fuel\nBonus: ≤2 hits`, panelX + columnWidth * 1.5, panelY + 61, columnWidth - 24, '#e2e8f0');
  drawColumnText(ctx, `Stars: ${mapRun.stars}\nTime used: ${timeUsed.toFixed(1)}s\nDashes: ${mapRun.dashes}\nHits: ${mapRun.hits}\nLowest fuel: ${Math.floor(mapRun.lowFuel)}`, panelX + columnWidth * 2.5, panelY + 61, columnWidth - 24, '#e2e8f0');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '12px sans-serif';
  [
    `${completed ? '✔' : '✘'} Reach star target`,
    `${fuelBonus ? '✔' : '✘'} Finish with 40+ fuel`,
    `${hitBonus ? '✔' : '✘'} Take 2 or fewer hits`
  ].forEach((line, index) => ctx.fillText(line, panelX + columnWidth * 3 + 12, panelY + 64 + index * 25));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${'★'.repeat(medals)}${'☆'.repeat(3 - medals)}`, panelX + columnWidth * 3.5, panelY + 173);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`SCORE ${game.score}`, panelX + columnWidth * 3.5, panelY + 205);
  ctx.fillStyle = '#a78bfa';
  ctx.font = 'italic 12px sans-serif';
  ctx.fillText('PROFESSOR ORBIT: Adjust your route; the best opening still depends on the fuel you preserve.', W / 2, panelY + panelHeight + 27, W - 60);

  const buttonY = Math.min(H - 62, panelY + panelHeight + 50);
  const buttonWidth = Math.min(190, (W - 64) / 3);
  const gap = 12;
  const groupWidth = buttonWidth * 3 + gap * 2;
  const start = (W - groupWidth) / 2;
  game.addButton(start, buttonY, buttonWidth, 42, 'RETRY', '#ea580c', () => game.startMapRun(map.id));
  game.addButton(start + buttonWidth + gap, buttonY, buttonWidth, 42, 'NEXT MAP', '#0369a1', () => {
    const index = (game.mapIndex + 1) % 3;
    game.startMapRun(['solar', 'emerald', 'magma'][index]);
  });
  game.addButton(start + (buttonWidth + gap) * 2, buttonY, buttonWidth, 42, 'BACK TO HUB', '#1e293b', () => game.fsm.switch('TITLE'));
  game.lastRunMedals = medals;
  return true;
}

function drawBackdrop(ctx, width, height, accent) {
  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, '#070b1b');
  background.addColorStop(0.55, '#11152f');
  background.addColorStop(1, '#080d1e');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width / 2, height * 0.4, 20, width / 2, height * 0.4, width * 0.7);
  glow.addColorStop(0, `${accent}22`);
  glow.addColorStop(1, `${accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

function drawColumnText(ctx, text, x, y, width, color) {
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = '12px sans-serif';
  const lines = text.split('\n');
  lines.forEach((line, index) => ctx.fillText(wrapLine(ctx, line, width), x, y + index * 24));
}

function wrapLine(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 4 && ctx.measureText(`${trimmed.slice(0, -1)}…`).width > maxWidth) trimmed = trimmed.slice(0, -1);
  return `${trimmed}…`;
}
