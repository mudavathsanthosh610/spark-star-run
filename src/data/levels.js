const ACTS = [
  {
    name: 'Cold Clearing',
    zones: ['Ember Hollow', 'Frostline', 'Stillwater Glade', 'Bluebell Reach', 'First Thaw']
  },
  {
    name: 'Pine Woods',
    zones: ['Needlefall Trail', 'Whispering Pines', 'Timberline', 'The Old Grove', 'Ashen Canopy']
  },
  {
    name: 'Howling Ridge',
    zones: ['Northwind Pass', 'Rimecrest', 'Whiteout Shelf', 'Thunderhead Rise', 'The Gale Crown']
  },
  {
    name: 'Permafrost Citadel',
    zones: ['Outer Ramparts', 'Frozen Bastion', 'Crystal Causeway', 'The Icebound Keep', 'Citadel Heart']
  }
];

const STAGE_SPECS = [
  { sizeFraction: 2 / 7, targetPoints: 150, timeLimit: 35 },
  { sizeFraction: 4 / 7, targetPoints: 350, timeLimit: 40 },
  { sizeFraction: 1, targetPoints: 600, timeLimit: 45 }
];

export const LEVELS = Array.from({ length: 20 }, (_, index) => {
  const id = index + 1;
  const act = ACTS[Math.floor(index / 5)];
  const progress = index / 19;
  const startSize = id <= 5 ? 0 : id <= 10 ? 20 : id <= 15 ? 60 : 150;
  const goalSize = 35 + Math.round(index * 715 / 19);

  return {
    id,
    name: act.zones[index % 5],
    act: index < 5 ? 'Solar Drift' : index < 10 ? 'Emerald Singularity' : 'Magma Rift',
    mapId: index < 5 ? 'solar' : index < 10 ? 'emerald' : 'magma',
    startSize,
    goalSize,
    startFuel: 34 + Math.floor(index * 2.1),
    width: 1800 + Math.round(progress * 2400),
    height: 1800 + Math.round(progress * 2400),
    burnDrainMultiplier: 1 + index * 0.035,
    puddles: 8 + id,
    clouds: Math.floor(id * 0.6),
    snow: 4 + id,
    dangerZones: 1 + Math.floor(index / 5),
    wind: 0.3 + index * 0.055,
    dangerRating: Math.min(10, Math.ceil(id / 2)),
    timedStages: STAGE_SPECS.map((stage, stageIndex) => ({
      number: stageIndex + 1,
      sizeFraction: stage.sizeFraction,
      targetSize: startSize + Math.round((goalSize - startSize) * stage.sizeFraction),
      baseTargetPoints: stage.targetPoints,
      targetPoints: Math.round(stage.targetPoints * Math.sqrt(Math.max(1, (goalSize - startSize) / 35))),
      timeLimit: Math.max(24, stage.timeLimit - index * 0.45)
    })),
    fuelCounts: {
      star: 140 - Math.round(progress * 40),
      twigs: 75 - Math.round(progress * 20),
      bush: 24 + Math.round(progress * 12),
      tree: 8 + Math.round(progress * 26),
      cabin: Math.round(progress * 16)
    }
  };
});
