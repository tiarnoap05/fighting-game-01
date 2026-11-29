// Ember Clash — tuning and constants. One clear job: every number the
// fighting engine, the renderer and the shot setups share lives here.
export const W = 1280;
export const H = 720;
export const GROUND_Y = 600;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.2;
export const JUMP_V = -15.5;
export const FIGHTER_W = 64;
export const FIGHTER_H = 132;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;

// Moves: range in px from the fighter's front edge, damage, and frame counts
// at 60fps (startup / active / recover). Jab is quick and short, kick is
// longer and heavier, the special throws a projectile across the arena.
export const MOVES = {
  jab: { range: 78, damage: 5, startup: 6, active: 4, recover: 9, knockback: 3, hitstun: 14, blockstun: 8, meter: 6 },
  kick: { range: 118, damage: 9, startup: 11, active: 5, recover: 16, knockback: 7, hitstun: 20, blockstun: 12, meter: 9 },
  special: { range: 0, damage: 12, startup: 14, active: 2, recover: 20, knockback: 9, hitstun: 24, blockstun: 14, meter: 0 },
};

export const PROJECTILE_SPEED = 9;
export const PROJECTILE_R = 16;

export const COLORS = {
  skyTop: '#1b1440',
  skyMid: '#4a2560',
  skyLow: '#c65a3a',
  moon: '#ffe9b0',
  mountainFar: '#2c1f4d',
  mountainNear: '#241a3e',
  bridge: '#3a2b22',
  bridgeEdge: '#6b4a2f',
  groundLine: '#8a6a44',
  pyra: '#ff7a2f',
  pyraDark: '#c33d12',
  pyraLight: '#ffc46b',
  glacia: '#5fc7ff',
  glaciaDark: '#1d6fb8',
  glaciaLight: '#c9ecff',
  hpFull: '#7dff5e',
  hpLow: '#ffcf3d',
  hpCrit: '#ff4d4d',
  meter: '#ffd23d',
  text: '#fff6e6',
  textDim: '#d8c8b8',
};

export const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'Ember Fox Spirit',
    color: COLORS.pyra,
    dark: COLORS.pyraDark,
    light: COLORS.pyraLight,
    accent: '#ffb347',
    specialName: 'Ember Bolt',
    specialColor: '#ff8c2f',
    flavor: 'A fox of living cinders. Quick paws, quicker temper.',
  },
  glacia: {
    id: 'glacia',
    name: 'GLACIA',
    title: 'Frost Wolf Spirit',
    color: COLORS.glacia,
    dark: COLORS.glaciaDark,
    light: COLORS.glaciaLight,
    accent: '#9fdcff',
    specialName: 'Frost Shard',
    specialColor: '#7fd4ff',
    flavor: 'A wolf carved from glacier ice. Patient, precise, cold.',
  },
};
