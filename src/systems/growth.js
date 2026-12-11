import { STAGES } from '../data/stages.js';

export function updateGrowth(game) {
  const p = game.player;
  const nextStage = STAGES[p.stageIdx + 1];
  if (nextStage && p.size >= nextStage.sizeNeeded) {
    p.stageIdx++;
    game.stageUpTimer = 0.65;
    game.hitStop = 0.04;
    game.shake = 12;
    game.sfx.stageUp();
    game.spawnParticles(p.x, p.y, 35, nextStage.color, 180, 0.8);
  }
}
