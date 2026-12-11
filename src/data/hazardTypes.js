export const HAZARD_TYPES = {
  puddle: { name: 'Puddle',     damage: 6, behavior: 'Still; steam puff on contact' },
  cloud:  { name: 'Rain cloud', damage: 4, behavior: 'Drifts toward the ember' },
  snow:   { name: 'Snow patch', damage: 2, behavior: 'Slows movement by 40%' },
  wind:   { name: 'Wind gust',  damage: 0, behavior: 'Pushes ember and spreads sparks' }
};
