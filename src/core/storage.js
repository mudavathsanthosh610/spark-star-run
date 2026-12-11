const MAX_LEVEL = 20;
const storedLevel = localStorage.getItem('spark_unlocked_level');
const parsedLevel = Number(storedLevel || 1);
const unlockedLevel = Number.isFinite(parsedLevel)
  ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(parsedLevel)))
  : 1;

if (storedLevel !== String(unlockedLevel)) {
  localStorage.setItem('spark_unlocked_level', String(unlockedLevel));
}

const completedLevels = new Set(
  (localStorage.getItem('spark_completed_levels') || '')
    .split(',')
    .map(Number)
    .filter((level) => Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL)
);
const storedMedals = new Set((localStorage.getItem('spark_medals') || '').split(',').filter(Boolean));
const hasLevels = (first, last) => {
  for (let level = first; level <= last; level++) {
    if (!completedLevels.has(level)) return false;
  }
  return true;
};
const medals = {
  bronze: storedMedals.has('bronze') || hasLevels(1, 5),
  silver: storedMedals.has('silver') || hasLevels(6, 12),
  gold: storedMedals.has('gold') || hasLevels(13, 20)
};
const persistMedals = () => Object.keys(medals).filter((medal) => medals[medal]).join(',');

localStorage.setItem('spark_completed_levels', [...completedLevels].sort((a, b) => a - b).join(','));
localStorage.setItem('spark_medals', persistMedals());

export const storage = {
  bestScore: Number(localStorage.getItem('spark_best') || 0),
  unlockedLevel,
  completedLevels,
  medals,

  saveUnlockedLevel(level) {
    const unlocked = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
    if (unlocked > this.unlockedLevel) {
      this.unlockedLevel = unlocked;
      localStorage.setItem('spark_unlocked_level', String(unlocked));
    }
  },

  completeLevel(level) {
    if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL) {
      throw new RangeError(`Invalid completed level: ${level}`);
    }

    const previousMedals = { ...this.medals };
    this.completedLevels.add(level);
    localStorage.setItem(
      'spark_completed_levels',
      [...this.completedLevels].sort((a, b) => a - b).join(',')
    );
    this.saveUnlockedLevel(level + 1);

    this.medals.bronze = this.medals.bronze || hasLevels(1, 5);
    this.medals.silver = this.medals.silver || hasLevels(6, 12);
    this.medals.gold = this.medals.gold || hasLevels(13, 20);
    localStorage.setItem('spark_medals', persistMedals());

    const tier = level <= 5 ? 'BRONZE' : level <= 12 ? 'SILVER' : 'GOLD';
    const medal = tier.toLowerCase();
    return {
      level,
      tier,
      medalUnlocked: !previousMedals[medal] && this.medals[medal] ? medal : null
    };
  },

  saveBest(score) {
    const rounded = Math.floor(score);
    if (rounded > this.bestScore) {
      this.bestScore = rounded;
      localStorage.setItem('spark_best', String(rounded));
    }
  }
};
