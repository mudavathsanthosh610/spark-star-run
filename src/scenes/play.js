import { LEVELS } from '../data/levels.js';
import { storage } from '../core/storage.js';
import { updateMovement } from '../systems/movement.js';
import { updateBurn } from '../systems/burn.js';
import { updateGrowth } from '../systems/growth.js';
import { updateHazards } from '../systems/hazard.js';
import { updateSpawner } from '../systems/spawner.js';
import { updateCamera } from '../systems/camera.js';
import { updateParticles } from '../render/particles.js';
import { drawWorld } from '../render/renderer.js';
import { drawHUD } from '../render/hud.js';
import { drawSTARTracker } from '../star.js';

export function createPlayScene(game) {
  return {
    update(dt) {
      if (game.paused || game.menuOpen) return;

      if (game.thawTimer > 0) {
        game.time += dt;
        game.thawTimer += dt;
        game.meltFrost(game.player.x, game.player.y, game.thawTimer * 950);
        if (Math.random() < 0.6) {
          game.spawnParticles(
            game.player.x + (Math.random() - 0.5) * 900,
            game.player.y + (Math.random() - 0.5) * 700,
            3, '#fde047', 50, 1.2
          );
        }
        updateParticles(game, dt);
        if (game.thawTimer >= 3.6) game.finishRun(true);
        return;
      }

      if (game.stageTimeLeft <= 0) {
        game.finishRun(false, 'time');
        return;
      }

      const secondsLeft = Math.ceil(game.stageTimeLeft);
      if (secondsLeft > 0 && secondsLeft <= 10 && secondsLeft !== game.lastTimerTick) {
        game.sfx.timerTick();
        game.lastTimerTick = secondsLeft;
      }

      if (game.hitStop > 0) {
        game.hitStop -= dt;
        if (consumeStageTime(game, dt)) game.finishRun(false, 'time');
        return;
      }
      if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 28);

      if (game.stageUpTimer > 0) {
        game.stageUpTimer -= dt;
        if (consumeStageTime(game, dt)) game.finishRun(false, 'time');
        return;
      }

      game.totalTime += dt;
      game.time += dt;
      game.sfx.tickMusic(dt, game.player.stageIdx);

      if (game.mutators.flashFrost && Math.random() < 0.25) {
        const fctx = game.frostCtx;
        fctx.globalCompositeOperation = 'source-over';
        fctx.fillStyle = game.theme.frostReform;
        fctx.fillRect(0, 0, game.level.width, game.level.height);
      }

      updateMovement(game, dt);
      updateBurn(game, dt);
      if (game.mapRun) {
        updateGrowth(game);
        updateHazards(game, dt);
        updateSpawner(game, dt);
        updateCamera(game);
        updateParticles(game, dt);
        if (game.player.fuel <= 0) {
          game.player.fuel = 0;
          game.finishStarRun(false);
          return;
        }
        advanceStarRunStage(game);
        return;
      }
      updateGrowth(game);
      if (game.player.fuel <= 0) {
        game.player.fuel = 0;
        game.finishRun(false, 'fuel');
        return;
      }

      const levelPoints = Math.max(0, game.score - game.levelStartScore);
      if (game.player.size >= game.stageTargetSize || levelPoints >= game.stageTargetPoints) {
        completeTimedStage(game);
        return;
      }

      updateHazards(game, dt);
      updateSpawner(game, dt);
      updateCamera(game);
      updateParticles(game, dt);

      const p = game.player;
      if (p.fuel <= 0) {
        p.fuel = 0;
        game.finishRun(false, 'fuel');
        return;
      }
      if (consumeStageTime(game, dt)) game.finishRun(false, 'time');
    },

    draw(ctx) {
      drawWorld(ctx, game);
      if (game.mapRun) {
        drawHUD(ctx, game);
        drawSTARTracker(ctx, game);
        return;
      }
      drawHUD(ctx, game);
      if (game.thawTimer > 0) {
        ctx.fillStyle = 'rgba(7, 11, 20, 0.28)';
        ctx.fillRect(0, 0, game.W, game.H);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 42px sans-serif';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 20;
        ctx.fillText('THE VALLEY THAWS!', game.W / 2, game.H * 0.36);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText('GRAND GOLD MEDAL — VALLEY MASTER!', game.W / 2, game.H * 0.43);
      }
    }
  };
}

function advanceStarRunStage(game) {
  const run = game.mapRun;
  const map = run.definition;
  const target = Math.ceil(map.starTarget * (run.segment + 1) / 3);
  const segmentElapsed = map.timeLimit - run.timeLeft;
  const stageElapsed = (run.segment + 1) * map.timeLimit / 3;
  if (run.stars < target && segmentElapsed < stageElapsed) return;

  if (run.segment >= 2) {
    game.finishStarRun(run.stars >= map.starTarget);
    return;
  }
  run.segment++;
  game.stageTransition = {
    kind: 'stage',
    level: game.level.id,
    completedStage: run.segment,
    nextStage: run.segment + 1,
    nextTimeLimit: map.timeLimit / 3
  };
  game.rollUpgrades();
  game.pendingUpgrade = game.upgradeChoices.length ? game.upgradeChoices[0].id : null;
  game.fsm.switch('UPGRADE');
}

function consumeStageTime(game, dt) {
  game.stageTimeLeft = Math.max(0, game.stageTimeLeft - dt);
  return game.stageTimeLeft <= 0;
}

function completeTimedStage(game) {
  const completedStage = game.subStageIndex + 1;
  if (completedStage < game.level.timedStages.length) {
    const nextStage = game.level.timedStages[completedStage];
    game.stageTransition = {
      kind: 'stage',
      level: game.level.id,
      completedStage,
      nextStage: completedStage + 1,
      nextTimeLimit: nextStage.timeLimit
    };
  } else {
    game.score += 500 + game.player.fuel * 2;
    const reward = storage.completeLevel(game.level.id);
    game.lastClear = {
      ...reward,
      nextLevel: Math.min(LEVELS.length, game.level.id + 1)
    };
    game.stageTransition = {
      kind: 'level',
      level: game.level.id,
      completedStage,
      nextLevel: game.lastClear.nextLevel,
      finalLevel: game.levelIndex === LEVELS.length - 1
    };
  }

  game.rollUpgrades();
  game.pendingUpgrade = game.upgradeChoices.length ? game.upgradeChoices[0].id : null;
  game.fsm.switch('UPGRADE');
}
