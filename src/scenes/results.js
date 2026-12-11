import { storage } from '../core/storage.js';
import { drawSTARResults } from '../star.js';

export function createResultsScene(game) {
  return {
    draw(ctx) {
      if (drawSTARResults(ctx, game)) return;
      const { W, H, resultWin, failureReason, failedSubStage } = game;
      ctx.textAlign = 'center';
      ctx.fillStyle = resultWin ? '#fde047' : '#38bdf8';
      ctx.font = 'bold 42px sans-serif';
      const resultTitle = resultWin
        ? 'THE VALLEY THAWS!'
        : failureReason === 'time'
          ? `TIME'S UP! FAILED AT STAGE ${failedSubStage}/3`
          : `FUEL DEPLETED AT STAGE ${failedSubStage}/3`;
      ctx.fillText(resultTitle, W / 2, H * 0.34);

      if (resultWin) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('GRAND GOLD MEDAL — VALLEY MASTER!', W / 2, H * 0.41);
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = '22px sans-serif';
      ctx.fillText(`FINAL SCORE: ${game.score}   |   BEST: ${storage.bestScore}`, W / 2, H * 0.49);

      if (resultWin) {
        game.addButton(W / 2 - 130, H * 0.57, 260, 52, 'BACK TO DASHBOARD', '#ea580c', () => {
          game.fsm.switch('TITLE');
        });
      } else {
        game.addButton(W / 2 - 290, H * 0.57, 260, 52, 'RETRY LEVEL', '#ea580c', () => {
          game.retryLevel();
        });
        game.addButton(W / 2 + 30, H * 0.57, 260, 52, 'BACK TO DASHBOARD', '#1e293b', () => {
          game.fsm.switch('TITLE');
        });
      }
    }
  };
}
