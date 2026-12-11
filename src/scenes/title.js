import { LEVELS } from '../data/levels.js';
import { storage } from '../core/storage.js';
import { getTheme } from '../data/themes.js';

const TIER_COLORS = ['#cd7f32', '#cbd5e1', '#fbbf24'];

function roundedRect(ctx, x, y, width, height, radius) {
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

function tierForLevel(level) {
  return level <= 5 ? 'BRONZE' : level <= 12 ? 'SILVER' : 'GOLD';
}

export function createTitleScene(game) {
  const particles = Array.from({ length: 76 }, () => ({
    x: Math.random(),
    y: Math.random(),
    speed: 0.025 + Math.random() * 0.075,
    size: 1 + Math.random() * 2.5,
    phase: Math.random() * Math.PI * 2
  }));
  let time = 0;

  return {
    update(dt) {
      time += dt;
      for (const particle of particles) {
        particle.y = (particle.y + particle.speed * dt) % 1;
        if (game.mutators.galeForce) {
          particle.x = (particle.x + (0.12 + particle.speed) * dt) % 1;
        }
      }
    },

    draw(ctx) {
      const { W, H, todaySeed } = game;
      game.addButton(W - 194, 16, 174, 36, 'BACK TO STAR HUB', '#1e293b', () => game.fsm.switch('TITLE'));
      const theme = getTheme(game.mutators);
      const background = ctx.createLinearGradient(0, 0, W, H);
      background.addColorStop(0, theme.background);
      background.addColorStop(1, '#070b14');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, W, H);

      const pointer = game.mouse;
      const themeColor = theme.accent;
      for (const particle of particles) {
        const x = particle.x * W + Math.sin(time + particle.phase) * (game.mutators.galeForce ? 24 : 8);
        const y = particle.y * H;
        ctx.globalAlpha = 0.25 + (Math.sin(time * 2 + particle.phase) + 1) * 0.2;
        ctx.fillStyle = theme.particles;
        if (game.mutators.galeForce) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(-0.45);
          ctx.fillRect(0, 0, particle.size * 5, 1.5);
          ctx.restore();
        } else if (game.mutators.flashFrost) {
          ctx.beginPath();
          ctx.moveTo(x, y - particle.size * 2);
          ctx.lineTo(x + particle.size, y);
          ctx.lineTo(x, y + particle.size * 2);
          ctx.lineTo(x - particle.size, y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(x, y, particle.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (game.mutators.flashFrost) {
        const mist = ctx.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.45, W * 0.58);
        mist.addColorStop(0, 'rgba(34, 211, 238, 0.12)');
        mist.addColorStop(1, 'rgba(8, 27, 51, 0)');
        ctx.fillStyle = mist;
        ctx.fillRect(0, 0, W, H);
      } else if (game.mutators.glassFlame) {
        const plasma = ctx.createRadialGradient(W * 0.5, H * 0.44, 5, W * 0.5, H * 0.44, W * 0.42);
        plasma.addColorStop(0, 'rgba(232, 121, 249, 0.12)');
        plasma.addColorStop(0.7, 'rgba(56, 189, 248, 0.04)');
        plasma.addColorStop(1, 'rgba(26, 11, 36, 0)');
        ctx.fillStyle = plasma;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.ember;
      ctx.shadowColor = theme.glow;
      ctx.shadowBlur = 18;
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText('SPARK: STAR RUN', W / 2, H * 0.062);
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('Guide your ember across a 20-level campaign and three star systems.', W / 2, H * 0.105);

      drawMedalShowcase(ctx, W, H);
      drawMilestoneBridge(ctx, W, H);

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`BEST SCORE: ${storage.bestScore}`, W / 2, H * 0.247);

      if (game.lastClear && game.returnedToDashboard) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(`LEVEL ${game.lastClear.level} CLEARED  ★  LEVEL ${Math.min(20, game.lastClear.level + 1)} UNLOCKED`, W / 2, H * 0.267);
      }

      game.addButton(W / 2 - 160, H * 0.275, 320, 42, `CONTINUE (LEVEL ${storage.unlockedLevel})`, '#ea580c', () => {
        game.dailySeedMode = false;
        game.returnedToDashboard = false;
        game.startNewRun(storage.unlockedLevel - 1);
      });

      const columns = 5;
      const gapX = 8;
      const gapY = 7;
      const boardWidth = Math.min(850, W - 36);
      const cellWidth = (boardWidth - gapX * (columns - 1)) / columns;
      const cellHeight = Math.min(42, Math.max(34, H * 0.055));
      const gridX = (W - boardWidth) / 2;
      const gridY = H * 0.34;
      let hoveredLevel = null;

      LEVELS.forEach((level, index) => {
        const row = Math.floor(index / columns);
        const column = index % columns;
        const unlocked = level.id <= storage.unlockedLevel;
        const x = gridX + column * (cellWidth + gapX);
        const y = gridY + row * (cellHeight + gapY);
        const completed = storage.completedLevels.has(level.id);
        const tierColor = TIER_COLORS[level.id <= 5 ? 0 : level.id <= 12 ? 1 : 2];
        const hovered = pointer.x >= x && pointer.x <= x + cellWidth && pointer.y >= y && pointer.y <= y + cellHeight;

        if (hovered && unlocked) hoveredLevel = level;

        ctx.save();
        roundedRect(ctx, x, y, cellWidth, cellHeight, 8);
        ctx.fillStyle = unlocked ? (hovered ? '#23334b' : '#162235') : '#0b111c';
        ctx.shadowColor = hovered ? tierColor : 'transparent';
        ctx.shadowBlur = hovered ? 16 : 0;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = hovered ? '#f8fafc' : unlocked ? '#334155' : '#1e293b';
        ctx.lineWidth = hovered ? 2 : 1;
        ctx.stroke();
        roundedRect(ctx, x + 1, y + 1, cellWidth - 2, 5, 3);
        ctx.fillStyle = unlocked ? tierColor : '#253044';
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.fillStyle = unlocked ? '#f8fafc' : '#64748b';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(String(level.id).padStart(2, '0'), x + 12, y + cellHeight * 0.68);

        if (!unlocked) {
          drawLock(ctx, x + cellWidth - 25, y + cellHeight * 0.38);
        } else if (completed) {
          ctx.textAlign = 'right';
          ctx.fillStyle = tierColor;
          ctx.font = 'bold 19px sans-serif';
          ctx.shadowColor = tierColor;
          ctx.shadowBlur = 8;
          ctx.fillText('★', x + cellWidth - 10, y + cellHeight * 0.70);
        } else {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#64748b';
          ctx.font = '11px sans-serif';
          ctx.fillText('LEVEL', x + cellWidth - 10, y + cellHeight * 0.65);
        }
        ctx.restore();

        game.uiButtons.push({
          x, y, w: cellWidth, h: cellHeight,
          onClick: () => {
            if (unlocked) {
              game.dailySeedMode = false;
              game.returnedToDashboard = false;
              game.startNewRun(index);
            }
          }
        });
      });

      drawLevelPreview(ctx, W, H, hoveredLevel, themeColor);

      game.addButton(W / 2 - 145, H * 0.674, 290, 34, `DAILY SEEDED RUN (${todaySeed})`, '#0369a1', () => {
        game.dailySeedMode = true;
        game.returnedToDashboard = false;
        game.startNewRun(0);
      });

      const mutators = [
        ['galeForce', 'Gale Force', 'Emerald storm • wind & gusts'],
        ['flashFrost', 'Flash Frost', 'Glacial ice • crystals reform'],
        ['glassFlame', 'Glass Flame', 'Violet dusk • plasma embers']
      ];
      const mutatorGap = 9;
      const mutatorWidth = Math.min(750, W - 36);
      const buttonWidth = (mutatorWidth - mutatorGap * (mutators.length - 1)) / mutators.length;
      const buttonHeight = Math.min(76, Math.max(62, H * 0.1));
      mutators.forEach(([key, label, subtitle], index) => {
        const x = (W - mutatorWidth) / 2 + index * (buttonWidth + mutatorGap);
        const y = H * 0.731;
        const active = game.mutators[key];
        const hovered = pointer.x >= x && pointer.x <= x + buttonWidth && pointer.y >= y && pointer.y <= y + buttonHeight;
        const color = key === 'galeForce' ? '#34d399' : key === 'flashFrost' ? '#67e8f9' : '#e879f9';

        ctx.save();
        roundedRect(ctx, x, y, buttonWidth, buttonHeight, 10);
        ctx.fillStyle = active ? '#17263a' : '#0d1523';
        ctx.shadowColor = active || hovered ? color : 'transparent';
        ctx.shadowBlur = active || hovered ? 18 : 0;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = active || hovered ? color : '#334155';
        ctx.lineWidth = active || hovered ? 2 : 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(`${active ? 'ON  ' : ''}${label.toUpperCase()}`, x + buttonWidth / 2, y + 28);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.fillText(subtitle, x + buttonWidth / 2, y + 49);
        ctx.restore();

        game.uiButtons.push({
          x, y, w: buttonWidth, h: buttonHeight,
          onClick: () => {
            game.mutators[key] = !game.mutators[key];
            game.refreshTheme();
          }
        });
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = themeColor;
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`ACTIVE MAP THEME: ${theme.indicator}`, W / 2, H * 0.965);
    }
  };
}

function drawMedalShowcase(ctx, width, height) {
  const tiers = [
    { key: 'bronze', name: 'BRONZE MEDAL', count: 5, start: 1, end: 5, color: '#cd7f32' },
    { key: 'silver', name: 'SILVER MEDAL', count: 7, start: 6, end: 12, color: '#cbd5e1' },
    { key: 'gold', name: 'GRAND GOLD', count: 8, start: 13, end: 20, color: '#fbbf24' }
  ];
  const gap = 9;
  const barWidth = Math.min(850, width - 36);
  const cardWidth = (barWidth - gap * 2) / 3;
  const cardHeight = 38;
  const xStart = (width - barWidth) / 2;
  const y = height * 0.145;

  tiers.forEach((tier, index) => {
    const x = xStart + index * (cardWidth + gap);
    const progress = Array.from({ length: tier.count }, (_, i) => tier.start + i)
      .filter((level) => storage.completedLevels.has(level)).length;
    const earned = storage.medals[tier.key];
    ctx.save();
    roundedRect(ctx, x, y, cardWidth, cardHeight, 8);
    const gradient = ctx.createLinearGradient(x, y, x + cardWidth, y + cardHeight);
    gradient.addColorStop(0, earned ? '#273449' : '#101827');
    gradient.addColorStop(1, earned ? tier.color + '55' : '#0b111c');
    ctx.fillStyle = gradient;
    ctx.shadowColor = earned ? tier.color : 'transparent';
    ctx.shadowBlur = earned ? 12 : 0;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = earned ? tier.color : '#273449';
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = earned ? tier.color : '#64748b';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${earned ? '★ ' : ''}${tier.name}`, x + 12, y + 16);
    ctx.textAlign = 'right';
    ctx.fillStyle = earned ? '#f8fafc' : '#64748b';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${progress}/${tier.count}`, x + cardWidth - 12, y + 28);
    ctx.restore();
  });
}

function drawMilestoneBridge(ctx, width, height) {
  const groups = [
    { label: '1–5 BRONZE', color: '#cd7f32', first: 1, last: 5 },
    { label: '6–12 SILVER', color: '#cbd5e1', first: 6, last: 12 },
    { label: '13–20 GOLD', color: '#fbbf24', first: 13, last: 20 }
  ];
  const bridgeWidth = Math.min(690, width - 100);
  const xStart = (width - bridgeWidth) / 2;
  const y = height * 0.222;
  const step = bridgeWidth / 19;

  ctx.lineWidth = 3;
  groups.forEach((group) => {
    const x1 = xStart + (group.first - 1) * step;
    const x2 = xStart + (group.last - 1) * step;
    ctx.strokeStyle = group.color;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const groupCenter = (x1 + x2) / 2;
    ctx.fillStyle = group.color;
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(group.label, groupCenter, y - 7);
  });

  for (let level = 1; level <= 20; level++) {
    const x = xStart + (level - 1) * step;
    const color = TIER_COLORS[level <= 5 ? 0 : level <= 12 ? 1 : 2];
    ctx.beginPath();
    ctx.arc(x, y, storage.completedLevels.has(level) ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = storage.completedLevels.has(level) ? color : '#475569';
    ctx.fill();
  }
}

function drawLevelPreview(ctx, width, height, level, accent) {
  const y = height * 0.60;
  const message = level
    ? `ACT: ${level.act.toUpperCase()}   •   GOAL: ${level.goalSize}   •   DANGER: ${level.dangerRating}/10   •   ${tierForLevel(level.id)} STAR`
    : 'HOVER A LEVEL FOR ITS ACT, GOAL SIZE, DANGER RATING & STAR REWARD';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  roundedRect(ctx, width * 0.12, y, width * 0.76, 35, 8);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = level ? '#f8fafc' : '#94a3b8';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(message, width / 2, y + 22);
}

function drawLock(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 1, 4, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.fillRect(x - 7, y + 1, 14, 11);
  ctx.restore();
}
