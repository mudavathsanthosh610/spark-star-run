const MAP_DEFS = [
  {
    id: 'solar',
    name: 'Solar Drift',
    act: 'Act I',
    difficulty: 'Easy',
    startLevel: 1,
    endLevel: 5,
    starTarget: 12,
    timeLimit: 120,
    droneCount: 4,
    asteroidCount: 16,
    fuelCellCount: 5,
    accent: '#38bdf8',
    nebula: ['#0c4a6e', '#1d4ed8', '#7c3aed'],
    briefing: 'The old star is dimming. Its orbit lanes are breaking apart.',
    challenge: 'Gravity well and a 240px heat corona',
    tip: 'Stay beyond the sun’s corona; dip inside only for nearby stars.',
    hazards: ['Gravity pulls toward the sun', 'Heat drains 14 fuel/sec within 240px', 'Core drains an extra 30 fuel/sec'],
    gravity: 'sun'
  },
  {
    id: 'emerald',
    name: 'Emerald Singularity',
    act: 'Act II',
    difficulty: 'Medium',
    startLevel: 6,
    endLevel: 10,
    starTarget: 15,
    timeLimit: 135,
    droneCount: 6,
    asteroidCount: 24,
    fuelCellCount: 6,
    accent: '#34d399',
    nebula: ['#064e3b', '#047857', '#0e7490'],
    briefing: 'The Emerald Singularity is growing; its accretion disk is rich with fuel.',
    challenge: 'An intensifying black-hole pull and a 70px event horizon',
    tip: 'Use a quick dash to snatch stars at the inner edge of the disk.',
    hazards: ['Gravity strengthens near the singularity', 'Event horizon drains 45 fuel/sec', 'Stars cluster near the accretion disk'],
    gravity: 'blackhole'
  },
  {
    id: 'magma',
    name: 'Magma Rift',
    act: 'Act III & IV',
    difficulty: 'Hard',
    startLevel: 11,
    endLevel: 20,
    starTarget: 18,
    timeLimit: 150,
    droneCount: 8,
    asteroidCount: 28,
    fuelCellCount: 7,
    accent: '#fb7185',
    nebula: ['#450a0a', '#9f1239', '#7c2d12'],
    briefing: 'Warden Vexa’s hunters guard a molten world torn by unstable rifts.',
    challenge: 'Fuel-draining lava fissures and one-second flare warnings',
    tip: 'A warning ring gives you time to dash clear of a flare eruption.',
    hazards: ['Lava rifts drain 14 fuel/sec', 'Flare eruptions warn for one second', 'Act IV returns to Magma Rift at greater intensity'],
    gravity: null
  }
];

export const MAPS = MAP_DEFS;

const backgroundCache = new Map();

export function getMapById(id) {
  const map = MAPS.find((entry) => entry.id === id);
  if (!map) throw new RangeError(`Unknown Star Run map: ${id}`);
  return map;
}

export function getMapForLevel(levelId) {
  const map = MAPS.find((entry) => levelId >= entry.startLevel && levelId <= entry.endLevel);
  if (!map) throw new RangeError(`No Star Run map for level ${levelId}`);
  return map;
}

export function getMapBackground(map, width = 2048, height = 2048) {
  const cacheKey = `${map.id}:${width}:${height}`;
  if (!backgroundCache.has(cacheKey)) {
    backgroundCache.set(cacheKey, createMapBackground(map, width, height));
  }
  return backgroundCache.get(cacheKey);
}

export function createMapBackground(map, width, height) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 2048 / width, 2048 / height);
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const random = randomFromSeed(map.id.length * 971 + map.startLevel * 113);
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, '#071126');
  base.addColorStop(0.55, '#11152f');
  base.addColorStop(1, '#080d1e');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  for (let index = 0; index < 18; index++) {
    const x = random() * w;
    const y = random() * h;
    const radius = w * (0.08 + random() * 0.18);
    const color = map.nebula[index % map.nebula.length];
    const nebula = ctx.createRadialGradient(x, y, 0, x, y, radius);
    nebula.addColorStop(0, `${color}55`);
    nebula.addColorStop(0.42, `${color}24`);
    nebula.addColorStop(1, `${color}00`);
    ctx.fillStyle = nebula;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  drawConstellationStars(ctx, random, w, h);
  drawSpaceLandmarks(ctx, map, random, w, h);
  drawCrystalIslands(ctx, random, w, h);
  return canvas;
}

function drawConstellationStars(ctx, random, width, height) {
  ctx.save();
  for (let index = 0; index < 1750; index++) {
    const x = random() * width;
    const y = random() * height;
    const size = random() > 0.965 ? 2.2 : 0.65 + random() * 1.15;
    const alpha = 0.24 + random() * 0.72;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = random() > 0.82 ? '#bae6fd' : '#f8fafc';
    ctx.fillRect(x, y, size, size);
    if (size > 1.8) {
      ctx.globalAlpha = alpha * 0.6;
      ctx.fillRect(x - 4, y + size / 2, size + 8, 1);
      ctx.fillRect(x + size / 2, y - 4, 1, size + 8);
    }
  }
  ctx.restore();
}

function drawSpaceLandmarks(ctx, map, random, width, height) {
  const centerX = width * 0.5;
  const centerY = height * 0.5;

  if (map.id === 'solar') {
    ctx.save();
    ctx.setLineDash([12, 14]);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
    ctx.lineWidth = 2;
    [0.2, 0.32, 0.43].forEach((ratio) => {
      ctx.beginPath(); ctx.ellipse(centerX, centerY, width * ratio, height * ratio, -0.12, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();
    drawPlanet(ctx, centerX, centerY, width * 0.105, '#f97316', true);
    drawPlanet(ctx, width * 0.22, height * 0.29, width * 0.046, '#38bdf8', true);
    drawPlanet(ctx, width * 0.78, height * 0.62, width * 0.065, '#2563eb', false);
    drawPlanet(ctx, width * 0.64, height * 0.17, width * 0.033, '#a78bfa', true);
  } else if (map.id === 'emerald') {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.translate(centerX, centerY);
    ctx.rotate(-0.2);
    const disk = ctx.createRadialGradient(0, 0, width * 0.03, 0, 0, width * 0.32);
    disk.addColorStop(0, 'rgba(3, 7, 18, 0.98)');
    disk.addColorStop(0.22, 'rgba(52, 211, 153, 0.65)');
    disk.addColorStop(0.37, 'rgba(16, 185, 129, 0.26)');
    disk.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = disk;
    ctx.beginPath(); ctx.ellipse(0, 0, width * 0.4, height * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const hole = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, width * 0.15);
    hole.addColorStop(0, '#000000');
    hole.addColorStop(0.5, '#020617');
    hole.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = hole;
    ctx.beginPath(); ctx.arc(centerX, centerY, width * 0.15, 0, Math.PI * 2); ctx.fill();
    drawPlanet(ctx, width * 0.2, height * 0.25, width * 0.052, '#10b981', false);
  } else {
    drawPlanet(ctx, centerX, centerY, width * 0.14, '#7f1d1d', true);
    ctx.save();
    ctx.globalAlpha = 0.62;
    ctx.strokeStyle = '#fb923c';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 7;
    for (let index = 0; index < 12; index++) {
      const angle = random() * Math.PI * 2;
      const radius = width * (0.16 + random() * 0.27);
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 90, y + (random() - 0.5) * 110);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPlanet(ctx, x, y, radius, color, ringed) {
  if (ringed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.46)';
    ctx.lineWidth = Math.max(4, radius * 0.12);
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.65, radius * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 1.8);
  glow.addColorStop(0, `${color}55`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, radius * 1.8, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip();
  const sphere = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
  sphere.addColorStop(0, '#e0f2fe');
  sphere.addColorStop(0.18, color);
  sphere.addColorStop(0.78, '#172554');
  sphere.addColorStop(1, '#020617');
  ctx.fillStyle = sphere;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#f8fafc';
  for (let band = 0; band < 6; band++) {
    const by = y - radius + band * radius * 0.34;
    ctx.fillRect(x - radius, by, radius * 2, radius * 0.08);
  }
  ctx.globalAlpha = 0.22;
  for (let crater = 0; crater < 7; crater++) {
    const cx = x + Math.sin(crater * 4.1) * radius * 0.65;
    const cy = y + Math.cos(crater * 3.2) * radius * 0.55;
    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.arc(cx, cy, radius * (0.035 + crater % 3 * 0.012), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawCrystalIslands(ctx, random, width, height) {
  for (let index = 0; index < 34; index++) {
    const x = random() * width;
    const y = random() * height;
    const radius = 16 + random() * 38;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.6)';
    ctx.beginPath(); ctx.ellipse(x + 10, y + 18, radius * 1.1, radius * 0.46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(x - radius, y);
    ctx.lineTo(x - radius * 0.7, y + radius * 0.4);
    ctx.lineTo(x, y + radius * 0.58);
    ctx.lineTo(x + radius * 0.9, y + radius * 0.3);
    ctx.lineTo(x + radius, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#22d3ee';
    for (let crystal = 0; crystal < 3; crystal++) {
      const cx = x - radius * 0.45 + crystal * radius * 0.43;
      ctx.beginPath();
      ctx.moveTo(cx, y - radius * 0.6);
      ctx.lineTo(cx - 5, y + 1);
      ctx.lineTo(cx + 5, y + 1);
      ctx.closePath(); ctx.fill();
    }
  }
}

function randomFromSeed(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
