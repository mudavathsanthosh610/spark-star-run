import { MAPS, getMapBackground } from './maps.js';

const ISLE = { x: 0, y: 0 };

export function createHubScene(game) {
  let time = 0;
  return {
    enter() {
      game.player.x = ISLE.x;
      game.player.y = ISLE.y - 270;
      game.camera.x = game.player.x;
      game.camera.y = game.player.y;
      game.hubSelectorOpen = false;
      game.hubSelectorDismissed = false;
      game.hubToastTimer = 7;
    },

    update(dt) {
      time += dt;
      if (game.paused || game.menuOpen) return;
      game.time += dt;
      game.hubToastTimer = Math.max(0, game.hubToastTimer - dt);

      const { player, input, camera } = game;
      let dx = (input.keys.KeyD || input.keys.ArrowRight ? 1 : 0) - (input.keys.KeyA || input.keys.ArrowLeft ? 1 : 0);
      let dy = (input.keys.KeyS || input.keys.ArrowDown ? 1 : 0) - (input.keys.KeyW || input.keys.ArrowUp ? 1 : 0);
      if (!dx && !dy && input.pointer.active) {
        dx = input.pointer.x - game.W / 2;
        dy = input.pointer.y - game.H / 2;
      }
      const length = Math.hypot(dx, dy) || 1;
      const speed = input.keys.Space ? 420 : 260;
      player.x += dx / length * speed * dt;
      player.y += dy / length * speed * dt;

      camera.x += (player.x - camera.x) * Math.min(1, dt * 5);
      camera.y += (player.y - camera.y) * Math.min(1, dt * 5);
      const nearIsle = Math.hypot(player.x - ISLE.x, player.y - ISLE.y) <= 170;
      if (!nearIsle) {
        game.hubSelectorDismissed = false;
        game.hubSelectorOpen = false;
      } else if (!game.hubSelectorDismissed) {
        game.hubSelectorOpen = true;
      }

      if (input.dashPressed) {
        input.dashPressed = false;
        game.addFloatingText(player.x, player.y - 26, 'HUB FLARE BOOST', '#67e8f9');
      }
    },

    draw(ctx) {
      drawHubBackground(ctx, game, time);
      drawHubScene(ctx, game, time);
      game.addButton(18, 88, 188, 36, '20-LEVEL CAMPAIGN', '#1e293b', () => game.fsm.switch('CAMPAIGN'));
      if (game.hubSelectorOpen) drawMapSelector(ctx, game);
      else drawHubPrompt(ctx, game, time);
      if (game.debugTelemetry) {
        ctx.fillStyle = 'rgba(2,6,23,0.84)';
        ctx.fillRect(18, 132, 190, 64);
        ctx.fillStyle = '#67e8f9';
        ctx.font = '11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`FPS ${game.loop.fps.toFixed(0)}`, 28, 151);
        ctx.fillText('SPATIAL GRID 128px', 28, 168);
        ctx.fillText(`PARTICLES ${game.particleCount}/500`, 28, 185);
      }
    }
  };
}

function drawHubBackground(ctx, game, time) {
  const { W, H, camera, Sprites } = game;
  const zoom = 0.9;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.fillStyle = '#070b1b';
  ctx.fillRect(camera.x - W / zoom, camera.y - H / zoom, W * 2 / zoom, H * 2 / zoom);

  const nebula = ctx.createRadialGradient(camera.x, camera.y, 30, camera.x, camera.y, 900);
  nebula.addColorStop(0, 'rgba(30,64,175,0.2)');
  nebula.addColorStop(0.55, 'rgba(124,58,237,0.12)');
  nebula.addColorStop(1, 'rgba(7,11,27,0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(camera.x - 1000, camera.y - 800, 2000, 1600);

  for (let index = 0; index < 130; index++) {
    const x = modulo(index * 191 + Math.sin(index * 9.7) * 44, 2800) - 1400;
    const y = modulo(index * 113 + Math.cos(index * 4.1) * 70, 2000) - 1000;
    const size = 1 + index % 3;
    ctx.globalAlpha = 0.34 + Math.sin(time * 2 + index) * 0.24;
    ctx.fillStyle = index % 5 === 0 ? '#a5f3fc' : '#f8fafc';
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 1;
  if (Sprites.portal) {
    ctx.drawImage(Sprites.island, ISLE.x - 80, ISLE.y - 54, 160, 140);
    ctx.save();
    ctx.translate(ISLE.x, ISLE.y - 2);
    ctx.rotate(Math.sin(time * 0.6) * 0.04);
    ctx.drawImage(Sprites.portal, -48, -48);
    ctx.restore();
  }

  MAPS.forEach((map, index) => {
    const angle = time * 0.35 + index * Math.PI * 2 / 3;
    const x = ISLE.x + Math.cos(angle) * 97;
    const y = ISLE.y - 8 + Math.sin(angle) * 38;
    ctx.fillStyle = map.accent;
    ctx.shadowColor = map.accent;
    ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  });

  drawEmber(ctx, game, time);
  ctx.restore();
}

function drawEmber(ctx, game, time) {
  const { player } = game;
  const flicker = 0.8 + Math.sin(time * 8) * 0.15;
  const glow = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, 72);
  glow.addColorStop(0, 'rgba(251,146,60,0.45)');
  glow.addColorStop(0.5, 'rgba(249,115,22,0.16)');
  glow.addColorStop(1, 'rgba(249,115,22,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(player.x, player.y, 72 * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fb923c';
  ctx.beginPath(); ctx.arc(player.x, player.y, 9 * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath(); ctx.arc(player.x, player.y, 4, 0, Math.PI * 2); ctx.fill();
}

function drawHubScene(ctx, game, time) {
  const { W, H, camera, player } = game;
  const zoom = 0.9;
  const screenX = W / 2 + (ISLE.x - camera.x) * zoom;
  const screenY = H / 2 + (ISLE.y - camera.y) * zoom;
  if (screenX < -100 || screenX > W + 100 || screenY < -100 || screenY > H + 100) {
    drawIsleArrow(ctx, W, H, screenX, screenY);
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 9;
  ctx.fillText('LAUNCH ISLE', screenX, screenY + 92);
  ctx.shadowBlur = 0;

  if (game.hubToastTimer > 0) {
    drawToast(ctx, W / 2, H - 90, 'Fly to the glowing Launch Isle', '#dbeafe');
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD / ARROWS / HOLD MOUSE TO FLY  •  SPACE TO BOOST', 20, H - 24);
  const distance = Math.round(Math.hypot(player.x - ISLE.x, player.y - ISLE.y));
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`ISLE DISTANCE ${distance}m`, W - 20, H - 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(148, 163, 184, ${0.72 + Math.sin(time * 3) * 0.12})`;
  ctx.font = '12px sans-serif';
  ctx.fillText('ABOUT  ·  THEME  ·  SPEAKERS  ·  SCHEDULE  ·  FEES  ·  VENUE  ·  FAQ', W / 2, 70);
}

function drawMapSelector(ctx, game) {
  const { W, H, time } = game;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(0, 0, W, H);
  const cardWidth = Math.min(270, (W - 56) / 3);
  const cardHeight = Math.min(390, H - 150);
  const gap = 14;
  const total = cardWidth * 3 + gap * 2;
  const startX = (W - total) / 2;
  const top = Math.max(90, (H - cardHeight) / 2);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('CHOOSE YOUR STAR MAP', W / 2, top - 32);

  MAPS.forEach((map, index) => {
    const x = startX + index * (cardWidth + gap);
    const y = top;
    const thumbnailHeight = Math.min(130, cardHeight * 0.3);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.97)';
    ctx.fillRect(x, y, cardWidth, cardHeight);
    ctx.strokeStyle = map.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cardWidth, cardHeight);

    const background = getMapBackground(map, 480, 320);
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 2, y + 2, cardWidth - 4, thumbnailHeight); ctx.clip();
    ctx.drawImage(background, x + 2, y + 2, cardWidth - 4, thumbnailHeight);
    ctx.restore();

    let textY = y + thumbnailHeight + 27;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(map.name, x + cardWidth / 2, textY);
    textY += 24;
    ctx.fillStyle = map.accent;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${map.act}  ·  ${map.difficulty.toUpperCase()}`, x + cardWidth / 2, textY);
    textY += 23;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.fillText(`★ ${map.starTarget} stars   ·   ${map.timeLimit}s`, x + cardWidth / 2, textY);
    textY += 20;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(`✦ ${map.droneCount} drones   ·   ◈ ${map.fuelCellCount} fuel cells`, x + cardWidth / 2, textY);
    textY += 22;
    const challenge = map.challenge.length > 33 ? `${map.challenge.slice(0, 31)}…` : map.challenge;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(challenge, x + cardWidth / 2, textY);
    textY += 22;
    const record = game.mapRecords[map.id];
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(record ? `${'★'.repeat(record.medals)}${'☆'.repeat(3 - record.medals)}  BEST ${record.score}` : 'BEST MEDAL  ☆ ☆ ☆', x + cardWidth / 2, textY);
    const buttonY = y + cardHeight - 48;
    game.addButton(x + 18, buttonY, cardWidth - 36, 34, `ENTER MAP ${index + 1}`, '#ea580c', () => game.startMapRun(map.id));
    game.uiButtons.push({ x, y, w: cardWidth, h: cardHeight, onClick: () => game.startMapRun(map.id) });
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('CLICK A MAP OR PRESS 1 / 2 / 3  ·  FLY AWAY TO CLOSE', W / 2, top + cardHeight + 24);
  if (game.hubToastTimer > 0) ctx.fillStyle = `rgba(255,255,255,${0.8 + Math.sin(time * 3) * 0.1})`;
}

function drawHubPrompt(ctx, game, time) {
  const { W, H, player, camera } = game;
  const isleScreenX = W / 2 + (ISLE.x - camera.x) * 0.9;
  const isleScreenY = H / 2 + (ISLE.y - camera.y) * 0.9;
  if (Math.hypot(player.x - ISLE.x, player.y - ISLE.y) < 280) {
    const pulse = 0.78 + Math.sin(time * 4) * 0.18;
    drawToast(ctx, isleScreenX, isleScreenY - 112, 'LAUNCH ISLE  ·  STAR MAPS', `rgba(254,240,138,${pulse})`);
  }
}

function drawToast(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  const width = ctx.measureText(text).width + 34;
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.fillRect(x - width / 2, y - 20, width, 38);
  ctx.strokeStyle = '#38bdf8';
  ctx.strokeRect(x - width / 2, y - 20, width, 38);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 5);
  ctx.restore();
}

function drawIsleArrow(ctx, width, height, x, y) {
  const centerX = width / 2;
  const centerY = height / 2;
  const angle = Math.atan2(y - centerY, x - centerX);
  const radius = Math.min(width, height) * 0.39;
  const ax = centerX + Math.cos(angle) * radius;
  const ay = centerY + Math.sin(angle) * radius;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = '#facc15';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-4, 0); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function modulo(value, max) {
  return ((value % max) + max) % max;
}

export function selectMapByNumber(game, key) {
  if (!game.hubSelectorOpen) return false;
  const index = Number(key) - 1;
  if (index >= 0 && index < MAPS.length) {
    game.startMapRun(MAPS[index].id);
    return true;
  }
  return false;
}
