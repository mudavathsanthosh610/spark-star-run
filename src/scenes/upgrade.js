export function createUpgradeScene(game) {
  return {
    draw(ctx) {
      const { W, H, upgradeChoices, stageTransition } = game;
      const isStageTransition = stageTransition.kind === 'stage';
      const finalLevel = stageTransition.finalLevel;
      const nextStage = stageTransition.nextStage;
      const nextLevel = stageTransition.nextLevel;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 20px sans-serif';

      if (isStageTransition) {
        ctx.fillText(
          `LEVEL ${stageTransition.level} — STAGE ${stageTransition.completedStage}/3 COMPLETE!`,
          W / 2,
          H * 0.12
        );
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText(
          `PICK UPGRADE FOR STAGE ${nextStage}/3 (${stageTransition.nextTimeLimit.toFixed(1)}s LIMIT)`,
          W / 2,
          H * 0.18
        );
      } else {
        const { level, tier } = game.lastClear;
        const clearMessage = finalLevel
          ? `LEVEL ${level} CLEARED! ★ ${tier} STAR EARNED — CAMPAIGN COMPLETE!`
          : `LEVEL ${level} CLEARED! ★ ${tier} STAR EARNED — LEVEL ${nextLevel} UNLOCKED!`;
        ctx.fillText(clearMessage, W / 2, H * 0.12);

        if (game.lastClear.medalUnlocked) {
          const medalMessage = game.lastClear.medalUnlocked === 'gold'
            ? 'GRAND GOLD MEDAL — VALLEY MASTER!'
            : `${game.lastClear.medalUnlocked.toUpperCase()} MEDAL UNLOCKED!`;
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 18px sans-serif';
          ctx.fillText(medalMessage, W / 2, H * 0.18);
        }

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(finalLevel ? 'THE VALLEY THAWS' : 'LEVEL CLEAR — BUILD YOUR FIRE', W / 2, H * 0.26);
      }

      if (isStageTransition) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText('CHOOSE YOUR NEXT UPGRADE', W / 2, H * 0.26);
      }

      if (upgradeChoices.length === 0) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText('ALL UPGRADES MAXED — CONTINUE WHEN READY', W / 2, H * 0.46);
      }

      const cardWidth = Math.min(250, (W - 80) / Math.max(1, upgradeChoices.length) - 18);
      const cardHeight = 250;
      const gap = 18;
      const cardsWidth = upgradeChoices.length * cardWidth + Math.max(0, upgradeChoices.length - 1) * gap;
      const firstX = (W - cardsWidth) / 2;
      const cardY = H * 0.32;

      upgradeChoices.forEach((upgrade, index) => {
        const x = firstX + index * (cardWidth + gap);
        const selected = game.pendingUpgrade === upgrade.id;

        ctx.fillStyle = selected ? '#17263a' : '#0f172a';
        ctx.fillRect(x, cardY, cardWidth, cardHeight);
        ctx.strokeStyle = selected
          ? '#fbbf24'
          : upgrade.rarity === 'EPIC' ? '#f59e0b' : upgrade.rarity === 'RARE' ? '#38bdf8' : '#94a3b8';
        ctx.lineWidth = selected ? 4 : 3;
        ctx.strokeRect(x, cardY, cardWidth, cardHeight);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(upgrade.name, x + cardWidth / 2, cardY + 42, cardWidth - 16);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '13px sans-serif';
        const words = upgrade.desc.split(' ');
        let line = '';
        let lineIndex = 0;
        for (const word of words) {
          const candidate = line ? `${line} ${word}` : word;
          if (ctx.measureText(candidate).width > cardWidth - 24 && line) {
            ctx.fillText(line, x + cardWidth / 2, cardY + 91 + lineIndex * 17);
            line = word;
            lineIndex++;
          } else {
            line = candidate;
          }
        }
        if (line) ctx.fillText(line, x + cardWidth / 2, cardY + 91 + lineIndex * 17);

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(`${upgrade.rarity}  |  TIER ${upgrade.tier}/${upgrade.maxTier}`, x + cardWidth / 2, cardY + 155);

        game.addButton(
          x + 24,
          cardY + 190,
          cardWidth - 48,
          42,
          selected ? 'SELECTED' : 'CHOOSE',
          '#ea580c',
          () => { game.pendingUpgrade = upgrade.id; }
        );
      });

      const buttonY = H * 0.72;
      const continueLabel = isStageTransition
        ? `CONTINUE TO STAGE ${nextStage}/3`
        : finalLevel ? 'CONTINUE TO VALLEY FINALE' : `CONTINUE TO LEVEL ${nextLevel}`;
      game.addButton(W / 2 - 330, buttonY, 310, 48, continueLabel, '#ea580c', () => {
        const selected = upgradeChoices.find((upgrade) => upgrade.id === game.pendingUpgrade);
        if (selected) {
          game.upgrades.add(selected.id);
          game.upgradeLevels[selected.id] = selected.tier;
        }
        game.pendingUpgrade = null;

        if (isStageTransition) {
          if (!game.mapRun) game.player.fuel = game.level.startFuel;
          game.beginTimedStage(nextStage - 1);
          if (game.mapRun) {
            game.stageTimeLeft = game.mapRun.timeLeft;
            game.stageTimeLimit = game.mapRun.timeLeft;
          }
          game.fsm.switch('PLAYING');
        } else if (finalLevel) {
          game.startFinale();
        } else {
          game.loadLevel(game.levelIndex + 1);
        }
      });
      game.addButton(W / 2 + 20, buttonY, 310, 48, 'BACK TO LEVEL DASHBOARD', '#1e293b', () => {
        game.returnedToDashboard = true;
        game.fsm.switch('TITLE');
      });
    }
  };
}
