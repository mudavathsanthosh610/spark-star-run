function makeSprite(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  return canvas;
}

export function bakeSprites() {
  const sprites = {};

  sprites.star = makeSprite(48, (ctx) => {
    const glow = ctx.createRadialGradient(24, 24, 2, 24, 24, 23);
    glow.addColorStop(0, 'rgba(250,204,21,0.55)');
    glow.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 48, 48);
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 12;
    starPath(ctx, 24, 24, 18, 8);
    const gold = ctx.createLinearGradient(10, 8, 38, 40);
    gold.addColorStop(0, '#fef08a');
    gold.addColorStop(0.48, '#facc15');
    gold.addColorStop(1, '#eab308');
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff7c2';
    ctx.beginPath();
    ctx.moveTo(24, 10); ctx.lineTo(27, 21); ctx.lineTo(37, 22); ctx.lineTo(26, 25);
    ctx.lineTo(24, 37); ctx.lineTo(22, 25); ctx.lineTo(12, 22); ctx.lineTo(21, 21);
    ctx.closePath(); ctx.fill();
  });

  sprites.cell = makeSprite(40, (ctx) => {
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#0e7490';
    ctx.beginPath();
    ctx.moveTo(9, 8); ctx.lineTo(31, 8); ctx.lineTo(35, 29); ctx.lineTo(29, 34); ctx.lineTo(11, 34); ctx.lineTo(5, 29);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    const cell = ctx.createLinearGradient(0, 8, 0, 33);
    cell.addColorStop(0, '#ecfeff');
    cell.addColorStop(0.35, '#67e8f9');
    cell.addColorStop(1, '#06b6d4');
    ctx.fillStyle = cell;
    [-8, 0, 8].forEach((offset) => {
      const x = 20 + offset - 2;
      ctx.beginPath();
      ctx.moveTo(x + 2, 12);
      ctx.lineTo(x + 2, 29);
      ctx.quadraticCurveTo(x + 2, 31, x, 31);
      ctx.lineTo(x, 12);
      ctx.quadraticCurveTo(x, 10, x + 2, 12);
      ctx.fill();
    });
    ctx.fillStyle = '#cffafe';
    ctx.fillRect(12, 31, 16, 2);
  });

  sprites.drone = makeSprite(64, (ctx) => {
    ctx.fillStyle = 'rgba(2,6,23,0.55)';
    ctx.beginPath(); ctx.ellipse(32, 43, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.ellipse(32, 35, 27, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.ellipse(32, 38, 24, 6, 0, 0, Math.PI); ctx.fill();
    const dome = ctx.createLinearGradient(0, 13, 0, 37);
    dome.addColorStop(0, '#f8fafc');
    dome.addColorStop(1, '#94a3b8');
    ctx.fillStyle = dome;
    ctx.beginPath(); ctx.ellipse(32, 30, 15, 12, 0, Math.PI, Math.PI * 2); ctx.fill();
    [[12, 35], [24, 40], [40, 40], [52, 35]].forEach(([x, y], index) => {
      ctx.fillStyle = index % 2 ? '#facc15' : '#fb7185';
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    });
  });

  sprites.asteroid = makeSprite(64, (ctx) => {
    ctx.fillStyle = 'rgba(2,6,23,0.6)';
    ctx.beginPath(); ctx.ellipse(34, 50, 25, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(14, 14); ctx.lineTo(34, 8); ctx.lineTo(51, 17); ctx.lineTo(56, 37);
    ctx.lineTo(43, 52); ctx.lineTo(22, 49); ctx.lineTo(9, 35); ctx.closePath(); ctx.fill();
    const shade = ctx.createLinearGradient(12, 10, 50, 52);
    shade.addColorStop(0, '#c4b5fd');
    shade.addColorStop(0.35, '#64748b');
    shade.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(14, 14); ctx.lineTo(34, 8); ctx.lineTo(51, 17); ctx.lineTo(56, 37);
    ctx.lineTo(43, 52); ctx.lineTo(22, 49); ctx.lineTo(9, 35); ctx.closePath(); ctx.fill();
    [[24, 25, 5], [42, 37, 4], [19, 39, 3]].forEach(([x, y, r]) => {
      ctx.fillStyle = '#312e81';
      ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(x + 1, y + 1, r, 0, Math.PI * 2); ctx.fill();
    });
  });

  sprites.island = makeSprite(160, (ctx) => {
    ctx.fillStyle = 'rgba(2,6,23,0.55)';
    ctx.beginPath(); ctx.ellipse(80, 120, 63, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(17, 71); ctx.lineTo(37, 96); ctx.lineTo(50, 123); ctx.lineTo(111, 123); ctx.lineTo(133, 95); ctx.lineTo(145, 71); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(17, 71); ctx.lineTo(50, 84); ctx.lineTo(80, 77); ctx.lineTo(111, 84); ctx.lineTo(145, 71);
    ctx.lineTo(126, 101); ctx.lineTo(47, 101); ctx.closePath(); ctx.fill();
    for (let index = 0; index < 5; index++) {
      const x = 35 + index * 23;
      const height = 28 + index % 3 * 11;
      ctx.fillStyle = index % 2 ? '#22d3ee' : '#67e8f9';
      ctx.beginPath(); ctx.moveTo(x, 75 - height); ctx.lineTo(x - 7, 77); ctx.lineTo(x + 7, 77); ctx.closePath(); ctx.fill();
    }
  });

  sprites.portal = makeSprite(96, (ctx) => {
    const aura = ctx.createRadialGradient(48, 48, 8, 48, 48, 45);
    aura.addColorStop(0, 'rgba(250,204,21,0.34)');
    aura.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 96, 96);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(48, 48, 35, 16, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(254,240,138,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(48, 48, 25, 10, 0, 0, Math.PI * 2); ctx.stroke();
  });

  return sprites;
}

function starPath(ctx, x, y, outer, inner) {
  ctx.beginPath();
  for (let point = 0; point < 10; point++) {
    const radius = point % 2 ? inner : outer;
    const angle = -Math.PI / 2 + point * Math.PI / 5;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
