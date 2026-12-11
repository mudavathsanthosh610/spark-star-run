const THEMES = {
  standard: {
    name: 'Standard Valley',
    background: '#070b14',
    ground: '#1c1917',
    frost: '#0f1c2e',
    frostReform: 'rgba(15, 28, 46, 0.035)',
    ember: '#ff8c24',
    core: '#fff7ed',
    glow: '#ff8c24',
    accent: '#ff8c24',
    particles: '#e0f2fe'
  },
  galeForce: {
    name: 'Gale Force',
    background: '#071613',
    ground: '#10251f',
    frost: '#091e1c',
    frostReform: 'rgba(9, 30, 28, 0.035)',
    ember: '#a3e635',
    core: '#ecfccb',
    glow: '#34d399',
    accent: '#34d399',
    particles: '#d9f99d'
  },
  flashFrost: {
    name: 'Flash Frost',
    background: '#061326',
    ground: '#10213c',
    frost: '#081b33',
    frostReform: 'rgba(8, 27, 51, 0.07)',
    ember: '#67e8f9',
    core: '#e0f2fe',
    glow: '#22d3ee',
    accent: '#67e8f9',
    particles: '#a5f3fc'
  },
  glassFlame: {
    name: 'Glass Flame',
    background: '#120819',
    ground: '#211229',
    frost: '#1a0b24',
    frostReform: 'rgba(26, 11, 36, 0.035)',
    ember: '#e879f9',
    core: '#38bdf8',
    glow: '#e879f9',
    accent: '#e879f9',
    particles: '#38bdf8'
  }
};

export function getTheme(mutators) {
  const active = [];
  if (mutators.galeForce) active.push('galeForce');
  if (mutators.flashFrost) active.push('flashFrost');
  if (mutators.glassFlame) active.push('glassFlame');

  const themeId = active[active.length - 1] || 'standard';
  return {
    ...THEMES[themeId],
    id: themeId,
    activeNames: active.map((id) => THEMES[id].name),
    indicator: active.length ? active.map((id) => THEMES[id].name.toUpperCase()).join(' + ') : 'STANDARD VALLEY'
  };
}
