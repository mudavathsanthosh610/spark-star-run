import { drawSTARBriefing } from '../star.js';

export function createLevelIntroScene(game) {
  return {
    draw(ctx) {
      if (game.mapRun) {
        drawSTARBriefing(ctx, game);
        return;
      }
      const { W, H, level: lv } = game;
      const rewardTier = lv.id <= 5 ? 'BRONZE' : lv.id <= 12 ? 'SILVER' : 'GOLD';
      const sizeRange = Math.max(1, lv.goalSize - game.levelStartSize);
      const pointsScale = Math.sqrt(Math.max(1, sizeRange / 35));
      const stageBreakdown = lv.timedStages.map((stage, index) => {
        const targetSize = index === lv.timedStages.length - 1
          ? lv.goalSize
          : Math.min(lv.goalSize, game.levelStartSize + Math.ceil(sizeRange * stage.sizeFraction));
        const targetPoints = Math.round(stage.baseTargetPoints * pointsScale);
        return `${stage.number}/3 ${targetPoints} PTS / SIZE ${targetSize}`;
      }).join('  •  ');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`LEVEL ${lv.id} OF 20  |  ${lv.act.toUpperCase()}`, W / 2, H * 0.30);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText(lv.name.toUpperCase(), W / 2, H * 0.39);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '20px sans-serif';
      ctx.fillText(`GOAL SIZE: ${lv.goalSize}  |  DANGER: ${lv.dangerRating}/10`, W / 2, H * 0.47);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('3 TIMED STAGES (1/3 • 2/3 • 3/3)', W / 2, H * 0.52);
      ctx.font = '14px sans-serif';
      ctx.fillText(
        stageBreakdown,
        W / 2,
        H * 0.56
      );
      ctx.font = '13px sans-serif';
      ctx.fillText(
        `LIMITS: ${lv.timedStages.map((stage) => `${stage.timeLimit.toFixed(1)}s`).join(' • ')}`,
        W / 2,
        H * 0.59
      );
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(
        `LEVEL GOAL: SIZE ${lv.goalSize}  |  REWARD: ★ ${rewardTier} STAR`,
        W / 2,
        H * 0.63
      );

      game.addButton(W / 2 - 120, H * 0.70, 240, 50, 'IGNITE LEVEL', '#ea580c', () => {
        game.beginTimedStage(0);
        game.fsm.switch('PLAYING');
      });
    }
  };
}
