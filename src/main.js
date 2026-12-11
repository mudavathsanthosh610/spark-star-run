import { GameLoop } from './core/loop.js';
import { StateMachine } from './core/state.js';
import { InputManager } from './core/input.js';
import { SoundEngine } from './core/audio.js';
import { storage } from './core/storage.js';
import { SpatialGrid } from './core/grid.js';

import { STAGES } from './data/stages.js';
import { FUEL_TYPES } from './data/fuelTypes.js';
import { LEVELS } from './data/levels.js';
import { UPGRADES } from './data/upgrades.js';
import { getTheme } from './data/themes.js';
import { MAPS, getMapBackground, getMapForLevel } from './maps.js';

import { bakeSprites } from './render/sprites.js';
import { createHubScene, selectMapByNumber } from './hub.js';
import { createInfoMenu } from './ui/menu.js';
import { drawSTARTracker, drawSTARResults } from './star.js';
import { createTitleScene } from './scenes/title.js';
import { createLevelIntroScene } from './scenes/levelIntro.js';
import { createPlayScene } from './scenes/play.js';
import { createUpgradeScene } from './scenes/upgrade.js';
import { createResultsScene } from './scenes/results.js';

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createParticlePool() {
  return Array.from({ length: 500 }, () => ({
    x: 0, y: 0, vx: 0, vy: 0, color: '#ffffff', life: 0, maxLife: 1, size: 1
  }));
}

function loadMapRecords() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem('spark_map_records') || '{}');
  } catch {
    return {};
  }
  const records = {};
  for (const map of MAPS) {
    const record = saved[map.id];
    if (record && Number.isFinite(record.score) && Number.isFinite(record.medals)) {
      records[map.id] = {
        score: Math.max(0, Math.floor(record.score)),
        medals: Math.max(0, Math.min(3, Math.floor(record.medals)))
      };
    }
  }
  return records;
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dpr = Math.min(2, window.devicePixelRatio || 1);
const canvasWidth = window.innerWidth;
const canvasHeight = window.innerHeight;
canvas.width = Math.round(canvasWidth * dpr);
canvas.height = Math.round(canvasHeight * dpr);
canvas.style.width = `${canvasWidth}px`;
canvas.style.height = `${canvasHeight}px`;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

const game = {
  W: canvasWidth,
  H: canvasHeight,
  todaySeed: parseInt(new Date().toISOString().slice(0, 10).replace(/-/g, ''), 10),
  paused: false,
  debugTelemetry: false,
  dailySeedMode: false,
  menuOpen: false,
  mapIndex: 0,
  activeMap: null,
  spaceCampaign: false,
  mapRun: null,
  mapRecords: loadMapRecords(),
  fuelCells: [],
  backgroundCanvas: null,
  hubSelectorOpen: false,
  hubSelectorDismissed: false,
  hubToastTimer: 0,
  mutators: { galeForce: false, flashFrost: false, glassFlame: false },
  levelIndex: 0,
  score: 0,
  totalTime: 0,
  levelStartTime: 0,
  levelStartScore: 0,
  levelStartSize: 0,
  time: 0,
  subStageIndex: 0,
  stageTimeLeft: 0,
  stageTimeLimit: 0,
  stageTargetSize: 0,
  stageTargetPoints: 0,
  lastTimerTick: null,
  stageUpTimer: 0,
  thawTimer: 0,
  hitStop: 0,
  shake: 0,
  upgrades: new Set(),
  upgradeLevels: {},
  upgradeChoices: [],
  pendingUpgrade: null,
  lastClear: null,
  stageTransition: null,
  failureReason: null,
  failedSubStage: null,
  returnedToDashboard: false,
  uiButtons: [],
  mouse: { x: -1, y: -1 },
  rng: Math.random,
  level: LEVELS[0],
  frostCanvas: document.createElement('canvas'),
  frostCtx: null,
  grid: new SpatialGrid(128),
  Sprites: bakeSprites(),
  sfx: new SoundEngine(),
  fuels: [],
  fuelZones: [],
  activeFuelZoneId: null,
  hazards: [],
  dangerWarning: 0,
  dangerHissCooldown: 0,
  dangerParticleCooldown: 0,
  lanterns: [],
  wildlife: [],
  particles: createParticlePool(),
  particleCount: 0,
  floatingTexts: [],
  wind: { x: 40, y: 15, timer: 0 },
  camera: { x: 0, y: 0, zoom: 1 },
  player: {
    x: 900, y: 900, fuel: 30, size: 0, stageIdx: 0,
    dashTimer: 0, dashCooldown: 0, shieldActive: false,
    trailTimer: 0, combo: 0, comboTimer: 0, hits: 0, invulnerableTimer: 0
  },
  resultWin: false,

  addButton(x, y, w, h, label, bg, onClick) {
    const hovered = this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h;
    ctx.save();
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.shadowColor = hovered ? this.theme.accent : 'transparent';
    ctx.shadowBlur = hovered ? 16 : 0;
    ctx.strokeStyle = hovered ? '#f8fafc' : '#fbbf24';
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.strokeRect(x, y, w, h);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 6);
    ctx.restore();
    this.uiButtons.push({ x, y, w, h, onClick, hovered });
  },

  refreshTheme() {
    this.theme = getTheme(this.mutators);
  },

  meltFrost(x, y, radius) {
    const fctx = this.frostCtx;
    fctx.save();
    fctx.globalCompositeOperation = 'destination-out';
    const grad = fctx.createRadialGradient(x, y, radius * 0.2, x, y, radius);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = grad;
    fctx.beginPath();
    fctx.arc(x, y, radius, 0, Math.PI * 2);
    fctx.fill();
    fctx.restore();
  },

  addFloatingText(x, y, text, color) {
    this.floatingTexts.push({ x, y, text, color, life: 1.0 });
  },

  spawnParticles(x, y, count, color, speed = 70, life = 0.6) {
    const particleCount = this.mutators.glassFlame ? Math.ceil(count * 1.6) : count;
    for (let i = 0; i < particleCount; i++) {
      if (this.particleCount >= this.particles.length) break;
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.7) * speed;
      const particleColor = this.mutators.glassFlame
        ? (Math.random() < 0.5 ? '#e879f9' : '#38bdf8')
        : color;
      const particle = this.particles[this.particleCount++];
      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(a) * s + (this.mutators.galeForce ? this.wind.x * 0.2 : 0);
      particle.vy = Math.sin(a) * s + (this.mutators.galeForce ? this.wind.y * 0.2 : 0);
      particle.color = particleColor;
      particle.life = life;
      particle.maxLife = life;
      particle.size = 2 + Math.random() * 3;
    }
  },

  startNewRun(startLevelIndex = 0) {
    this.mapRun = null;
    this.activeMap = getMapForLevel(Math.max(1, Math.min(LEVELS.length, startLevelIndex + 1)));
    this.spaceCampaign = true;
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, startLevelIndex));
    this.score = 0;
    this.totalTime = 0;
    this.time = 0;
    this.resultWin = false;
    this.failureReason = null;
    this.failedSubStage = null;
    this.paused = false;
    this.upgrades.clear();
    this.upgradeLevels = {};
    this.pendingUpgrade = null;
    this.lastClear = null;
    this.stageTransition = null;
    this.returnedToDashboard = false;
    const seed = this.dailySeedMode ? this.todaySeed : Math.floor(Math.random() * 1e9);
    this.rng = mulberry32(seed);
    this.loadLevel(this.levelIndex, true);
  },

  upgradeLevel(id) {
    return this.upgradeLevels[id] || 0;
  },

  loadLevel(idx, isNewRun = false) {
    idx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    this.levelIndex = idx;
    this.level = LEVELS[idx];
    if (this.spaceCampaign && !this.mapRun) this.activeMap = getMapForLevel(idx + 1);
    this.stageUpTimer = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.paused = false;
    this.stageTransition = null;
    this.lastClear = null;
    this.refreshTheme();
    const lv = this.level;
    const rng = this.rng;

    this.frostCanvas.width = lv.width;
    this.frostCanvas.height = lv.height;
    this.backgroundCanvas = null;
    if (this.activeMap) this.backgroundCanvas = getMapBackground(this.activeMap, lv.width, lv.height);
    const fctx = this.frostCtx;
    fctx.globalCompositeOperation = 'source-over';
    fctx.fillStyle = this.theme.frost;
    fctx.fillRect(0, 0, lv.width, lv.height);
    for (let i = 0; i < 2400; i++) {
      fctx.fillStyle = rng() > 0.5 ? 'rgba(186,230,253,0.08)' : 'rgba(255,255,255,0.05)';
      fctx.fillRect(rng() * lv.width, rng() * lv.height, 4, 4);
    }
    const p = this.player;
    p.x = lv.width / 2;
    p.y = lv.height / 2;
    p.fuel = this.mapRun ? 100 : lv.startFuel;
    if (isNewRun) {
      p.stageIdx = idx < 5 ? 0 : idx < 10 ? 1 : idx < 15 ? 2 : 3;
      p.size = lv.startSize;
    } else if (idx > 0) {
      p.size = Math.min(p.size, LEVELS[idx - 1].goalSize);
    }
    p.dashTimer = 0;
    p.dashCooldown = 0;
    p.shieldCharges = this.upgradeLevel('steam_shield');
    p.shieldActive = p.shieldCharges > 0;
    p.combo = 0;
    p.comboTimer = 0;
    this.thawTimer = 0;
    this.levelStartSize = p.size;
    this.levelStartScore = this.score;
    this.levelStartTime = this.totalTime;
    this.beginTimedStage(0);

    this.camera.x = p.x;
    this.camera.y = p.y;
    this.camera.zoom = STAGES[p.stageIdx].zoom;
    this.meltFrost(p.x, p.y, 90);

    this.fuels = [];
    this.fuelCells = [];
    this.fuelZones = [];
    this.activeFuelZoneId = null;
    this.dangerWarning = 0;
    this.dangerHissCooldown = 0;
    this.dangerParticleCooldown = 0;
    const counts = lv.fuelCounts;

    Object.entries(counts).forEach(([typeId, count]) => {
      const ftype = FUEL_TYPES.find((t) => t.id === typeId);
      for (let i = 0; i < count; i++) {
        let fx, fy;
        do {
          fx = 100 + rng() * (lv.width - 200);
          fy = 100 + rng() * (lv.height - 200);
        } while (Math.hypot(fx - p.x, fy - p.y) < 130);
        this.fuels.push({ type: ftype, x: fx, y: fy, state: 'fresh', burnLeft: ftype.burnTime });
      }
    });

    this.hazards = [];
    for (let i = 0; i < lv.puddles; i++) {
      let hx, hy;
      do {
        hx = 140 + rng() * (lv.width - 280);
        hy = 140 + rng() * (lv.height - 280);
      } while (Math.hypot(hx - p.x, hy - p.y) < 200);
      this.hazards.push({ kind: 'puddle', x: hx, y: hy, radius: 42 + rng() * 24, damage: 6 });
    }
    for (let i = 0; i < lv.snow; i++) {
      this.hazards.push({
        kind: 'snow',
        x: 160 + rng() * (lv.width - 320),
        y: 160 + rng() * (lv.height - 320),
        radius: 95 + rng() * 45,
        damage: 2
      });
    }
    for (let i = 0; i < lv.clouds; i++) {
      this.hazards.push({ kind: 'cloud', x: rng() * lv.width, y: rng() * lv.height, radius: 75, damage: 4 });
    }

    const staticHazards = this.hazards.filter((hazard) => hazard.kind !== 'cloud');
    for (let i = 0; i < 2; i++) {
      const point = findSafeMapPoint(lv, rng, p, [...staticHazards, ...this.fuelZones], 420, 230);
      this.fuelZones.push({ id: i + 1, x: point.x, y: point.y, radius: 85 });
    }

    for (let i = 0; i < lv.dangerZones; i++) {
      const exclusions = [
        ...staticHazards,
        ...this.fuelZones,
        ...this.hazards.filter((hazard) => hazard.kind === 'danger_zone')
      ];
      const point = findSafeMapPoint(lv, rng, p, exclusions, 360, 250);
      this.hazards.push({
        kind: 'danger_zone',
        x: point.x,
        y: point.y,
        radius: 95,
        damage: 14
      });
    }

    this.lanterns = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      this.lanterns.push({
        x: p.x + Math.cos(ang) * (lv.width * 0.28),
        y: p.y + Math.sin(ang) * (lv.height * 0.28),
        lit: false
      });
    }

    this.wildlife = [];
    for (let i = 0; i < 14; i++) {
      this.wildlife.push({ x: rng() * lv.width, y: rng() * lv.height, vx: 0, vy: 0, hop: rng() * 6 });
    }

    this.particleCount = 0;
    this.floatingTexts = [];
    this.fsm.switch('LEVEL_INTRO');
  },

  startMapRun(mapId) {
    const map = MAPS.find((entry) => entry.id === mapId);
    if (!map) throw new RangeError(`Unknown Star Run map: ${mapId}`);
    this.mapIndex = MAPS.indexOf(map);
    this.activeMap = map;
    this.startNewRun(map.startLevel - 1);
    this.activeMap = map;
    this.spaceCampaign = false;
    this.mapRun = {
      definition: map,
      stars: 0,
      timeLeft: map.timeLimit,
      dashes: 0,
      hits: 0,
      lowFuel: this.player.fuel,
      segment: 0
    };
    this.player.fuel = 100;
    const centerX = this.level.width / 2;
    const centerY = this.level.height / 2;
    this.player.x = centerX - (map.id === 'emerald' ? 650 : map.id === 'solar' ? 600 : 500);
    this.player.y = centerY + (map.id === 'magma' ? 200 : 80);
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    const starType = FUEL_TYPES.find((type) => type.id === 'star');
    const cellType = FUEL_TYPES.find((type) => type.id === 'cell');
    this.fuels = [];
    for (let index = 0; index < map.starTarget * 4; index++) {
      const angle = index * 2.399;
      const radius = 150 + (index % 9) * 112;
      let x = this.player.x + Math.cos(angle) * radius;
      let y = this.player.y + Math.sin(angle) * radius;
      if (map.id === 'emerald' && index % 4 === 0) {
        x = this.player.x + Math.cos(angle) * (90 + (index % 3) * 24);
        y = this.player.y + Math.sin(angle) * (90 + (index % 3) * 24);
      }
      this.fuels.push({
        type: starType, x: Math.max(50, Math.min(this.level.width - 50, x)),
        y: Math.max(50, Math.min(this.level.height - 50, y)), state: 'fresh',
        burnLeft: 0, respawnLeft: 0
      });
    }
    this.fuelCells = [];
    for (let index = 0; index < map.fuelCellCount; index++) {
      const angle = index * Math.PI * 2 / map.fuelCellCount;
      this.fuelCells.push({
        type: cellType,
        x: this.player.x + Math.cos(angle) * (420 + index % 2 * 130),
        y: this.player.y + Math.sin(angle) * (420 + index % 2 * 130),
        state: 'fresh',
        respawnLeft: 0
      });
    }
    this.hazards = [];
    for (let index = 0; index < map.asteroidCount; index++) {
      const angle = index * 2.399;
      const distance = 320 + index % 8 * Math.min(this.level.width, this.level.height) * 0.045;
      this.hazards.push({
        kind: 'asteroid',
        x: this.player.x + Math.cos(angle) * distance,
        y: this.player.y + Math.sin(angle) * distance,
        radius: 22 + index % 4 * 5,
        vx: -Math.sin(angle) * (12 + index % 5 * 4),
        vy: Math.cos(angle) * (12 + index % 5 * 4),
        damage: 8
      });
    }
    if (map.id === 'magma') {
      for (let index = 0; index < 3 + this.levelIndex % 4; index++) {
        this.hazards.push({
          kind: 'lava_rift',
          x: 250 + (index * 619) % (this.level.width - 500),
          y: 230 + (index * 887) % (this.level.height - 460),
          radius: 76 + index % 3 * 18,
          damage: 14
        });
      }
      for (let index = 0; index < 3; index++) {
        this.hazards.push({
          kind: 'eruption',
          x: 360 + index * (this.level.width - 720) / 2,
          y: 380 + (index % 2) * (this.level.height - 760),
          radius: 110,
          timer: 2 + index * 1.7,
          damage: 18
        });
      }
    } else if (map.id === 'solar') {
      this.hazards.push({
        kind: 'heat_corona',
        x: this.level.width / 2,
        y: this.level.height / 2,
        radius: 240,
        damage: 14
      });
      this.hazards.push({
        kind: 'heat_core',
        x: this.level.width / 2,
        y: this.level.height / 2,
        radius: 72,
        damage: 30
      });
    } else if (map.id === 'emerald') {
      this.hazards.push({
        kind: 'event_horizon',
        x: this.level.width / 2,
        y: this.level.height / 2,
        radius: 70,
        damage: 45
      });
    }
    this.wildlife = [];
    for (let index = 0; index < map.droneCount; index++) {
      const angle = index * Math.PI * 2 / map.droneCount;
      this.wildlife.push({
        x: this.player.x + Math.cos(angle) * (560 + index % 2 * 120),
        y: this.player.y + Math.sin(angle) * (560 + index % 2 * 120),
        vx: -Math.sin(angle) * 55,
        vy: Math.cos(angle) * 55,
        hop: index * 0.7,
        hitCooldown: 0
      });
    }
    this.fuelZones = [];
    this.lanterns = [];
    this.backgroundCanvas = getMapBackground(map, this.level.width, this.level.height);
    this.player.size = 0;
    this.player.hits = 0;
    this.player.invulnerableTimer = 0;
    this.mapRun.lowFuel = this.player.fuel;
  },

  beginStarRun() {
    const map = this.activeMap;
    this.mapRun.timeLeft = map.timeLimit;
    this.mapRun.segment = 0;
    this.mapRun.dashes = 0;
    this.mapRun.hits = 0;
    this.mapRun.stars = 0;
    this.mapRun.lowFuel = this.player.fuel;
    this.player.fuel = Math.max(this.player.fuel, 60);
    this.player.invulnerableTimer = 0;
    this.beginTimedStage(0);
    this.stageTimeLeft = map.timeLimit / 3;
    this.stageTimeLimit = this.stageTimeLeft;
    this.fsm.switch('PLAYING');
  },

  finishStarRun(won) {
    const run = this.mapRun;
    if (!run) return;
    this.resultWin = won;
    this.failureReason = won ? null : 'star_run';
    const medals = Number(won) + Number(won && this.player.fuel >= 40) + Number(won && run.hits <= 2);
    const old = this.mapRecords[run.definition.id] || { score: 0, medals: 0 };
    const record = {
      score: Math.max(old.score, Math.floor(this.score)),
      medals: Math.max(old.medals, medals)
    };
    this.mapRecords[run.definition.id] = record;
    localStorage.setItem('spark_map_records', JSON.stringify(this.mapRecords));
    this.lastRunMedals = medals;
    storage.saveBest(this.score);
    this.fsm.switch('RESULTS');
  },

  beginTimedStage(stageIndex) {
    const stage = this.level.timedStages[stageIndex];
    if (!stage) throw new RangeError(`Invalid timed stage: ${stageIndex + 1}`);

    this.subStageIndex = stageIndex;
    const sizeRange = Math.max(1, this.level.goalSize - this.levelStartSize);
    this.stageTargetSize = stageIndex === this.level.timedStages.length - 1
      ? this.level.goalSize
      : Math.min(
        this.level.goalSize,
        this.levelStartSize + Math.ceil(sizeRange * stage.sizeFraction)
      );
    const pointsScale = Math.sqrt(Math.max(1, sizeRange / 35));
    this.stageTargetPoints = Math.round(stage.baseTargetPoints * pointsScale);
    this.stageTimeLimit = stage.timeLimit;
    this.stageTimeLeft = stage.timeLimit;
    this.lastTimerTick = Math.ceil(stage.timeLimit);
    this.stageUpTimer = 0;
    this.hitStop = 0;
  },

  retryLevel() {
    this.score = this.levelStartScore;
    this.totalTime = this.levelStartTime;
    this.resultWin = false;
    this.failureReason = null;
    this.failedSubStage = null;
    this.loadLevel(this.levelIndex, true);
  },

  startFinale() {
    this.thawTimer = 0.01;
    this.sfx.thawFinale();
    this.fsm.switch('PLAYING');
  },

  rollUpgrades() {
    const pool = UPGRADES.filter((u) => this.upgradeLevel(u.id) < u.maxTier);
    this.upgradeChoices = pool.sort(() => Math.random() - 0.5).slice(0, 3).map((u) => ({
      ...u,
      tier: this.upgradeLevel(u.id) + 1
    }));
  },

  finishRun(win, failureReason = null) {
    this.resultWin = win;
    this.failureReason = failureReason;
    this.failedSubStage = win ? null : this.subStageIndex + 1;
    this.score = Math.floor(Math.max(0, this.score + this.player.size * 10 - this.totalTime));
    storage.saveBest(this.score);
    this.fsm.switch('RESULTS');
  }
};

game.frostCtx = game.frostCanvas.getContext('2d');
game.refreshTheme();

game.input = new InputManager(canvas, (cx, cy) => {
  game.sfx.init();
  const bounds = canvas.getBoundingClientRect();
  cx = (cx - bounds.left) * (game.W / bounds.width);
  cy = (cy - bounds.top) * (game.H / bounds.height);
  for (const btn of game.uiButtons) {
    if (cx >= btn.x && cx <= btn.x + btn.w && cy >= btn.y && cy <= btn.y + btn.h) {
      btn.onClick();
      return;
    }
  }
});

canvas.addEventListener('mousemove', (e) => {
  const bounds = canvas.getBoundingClientRect();
  game.mouse.x = (e.clientX - bounds.left) * (game.W / bounds.width);
  game.mouse.y = (e.clientY - bounds.top) * (game.H / bounds.height);
});

window.addEventListener('resize', () => {
  game.W = window.innerWidth;
  game.H = window.innerHeight;
  canvas.width = Math.round(game.W * dpr);
  canvas.height = Math.round(game.H * dpr);
  canvas.style.width = `${game.W}px`;
  canvas.style.height = `${game.H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
});

window.addEventListener('keydown', (e) => {
  game.sfx.init();
  if (e.code === 'Escape' && game.fsm.currentName === 'TITLE' && game.hubSelectorOpen) {
    game.hubSelectorOpen = false;
    game.hubSelectorDismissed = true;
    return;
  }
  if (game.hubSelectorOpen && /^[123]$/.test(e.key)) {
    selectMapByNumber(game, e.key);
    return;
  }
  if (e.code === 'F1' || e.code === 'Tab') {
    e.preventDefault();
    game.debugTelemetry = !game.debugTelemetry;
  }
  if ((e.code === 'KeyP' || e.code === 'Escape') && game.menuOpen) return;
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.fsm.currentName === 'PLAYING') game.paused = !game.paused;
  }
  if (e.code === 'KeyM') {
    game.sfx.muted = !game.sfx.muted;
    game.infoMenu.refresh();
  }
});

window.addEventListener('blur', () => {
  for (const key of Object.keys(game.input.keys)) game.input.keys[key] = false;
  game.input.pointer.active = false;
  game.input.dashPressed = false;
});

game.fsm = new StateMachine({
  TITLE: createHubScene(game),
  CAMPAIGN: createTitleScene(game),
  LEVEL_INTRO: createLevelIntroScene(game),
  PLAYING: createPlayScene(game),
  UPGRADE: createUpgradeScene(game),
  RESULTS: createResultsScene(game)
});

game.infoMenu = createInfoMenu(game);
game.fsm.switch('TITLE');

game.loop = new GameLoop(
  (dt) => game.fsm.update(dt),
  () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = game.theme.background;
    ctx.fillRect(0, 0, game.W, game.H);
    game.uiButtons = [];
    game.fsm.draw(ctx);
  }
);

game.loop.start();

function findSafeMapPoint(level, rng, origin, exclusions, minOriginDistance, minExclusionDistance) {
  const margin = 150;
  const isSafe = (x, y) =>
    Math.hypot(x - origin.x, y - origin.y) >= minOriginDistance &&
    exclusions.every((point) => Math.hypot(x - point.x, y - point.y) >= minExclusionDistance);

  for (let attempt = 0; attempt < 240; attempt++) {
    const x = margin + rng() * (level.width - margin * 2);
    const y = margin + rng() * (level.height - margin * 2);
    if (isSafe(x, y)) return { x, y };
  }

  const centerX = level.width / 2;
  const centerY = level.height / 2;
  const radius = Math.min(level.width, level.height) * 0.25;
  for (let ring = 0; ring < 8; ring++) {
    for (let point = 0; point < 32; point++) {
      const angle = point * Math.PI / 16;
      const distance = radius + ring * 45;
      const x = Math.max(margin, Math.min(level.width - margin, centerX + Math.cos(angle) * distance));
      const y = Math.max(margin, Math.min(level.height - margin, centerY + Math.sin(angle) * distance));
      if (isSafe(x, y)) return { x, y };
    }
  }

  throw new RangeError(`Unable to place map zone on level ${level.id}`);
}
