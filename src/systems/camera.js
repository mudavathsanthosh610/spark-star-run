import { STAGES } from '../data/stages.js';

export function updateCamera(game) {
  const { camera, player } = game;
  camera.x += (player.x - camera.x) * 0.1;
  camera.y += (player.y - camera.y) * 0.1;
  camera.zoom += (STAGES[player.stageIdx].zoom - camera.zoom) * 0.06;
}
