// Senja Duel — tuning and fighter definitions. One file, one job: every number the
// fight, the renderer and the screenshots share lives here, so a balance tweak never
// means hunting through the fight code.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 606;
export const STAGE_LEFT = 56;
export const STAGE_RIGHT = 1224;
export const ROUND_TIME = 60;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const GRAVITY = 2500;
export const JUMP_VELOCITY = -880;

/** A move's timing in frames at 60 fps, its reach, damage and stun. */
export const MOVES = {
  jab: { startup: 4, active: 3, recovery: 8, range: 66, damage: 5, hitstun: 12, blockstun: 8, meter: 8, lunge: 26 },
  cross: { startup: 8, active: 4, recovery: 14, range: 88, damage: 9, hitstun: 17, blockstun: 11, meter: 10, lunge: 40 },
  kick: { startup: 11, active: 4, recovery: 18, range: 108, damage: 12, hitstun: 21, blockstun: 14, meter: 12, lunge: 46 },
  sweep: { startup: 13, active: 4, recovery: 22, range: 100, damage: 10, hitstun: 34, blockstun: 15, meter: 12, lunge: 30, knockdown: true },
  jumpkick: { startup: 5, active: 99, recovery: 8, range: 92, damage: 11, hitstun: 19, blockstun: 13, meter: 10, lunge: 0, air: true },
  special: { startup: 14, active: 6, recovery: 24, range: 158, damage: 22, hitstun: 30, blockstun: 20, meter: 0, lunge: 190, knockdown: true, cost: 100 },
};

/** The two original fighters. Same moves, different bodies and temperaments. */
export const FIGHTERS = {
  bara: {
    id: 'bara',
    name: 'BARA',
    epithet: 'Si Api Senja',
    walk: 252,
    damageScale: 1.12,
    skin: '#c98a5a',
    skinShade: '#a86a3e',
    cloth: '#c22e2e',
    clothDark: '#7e1a1a',
    sash: '#f2b234',
    trim: '#ffd97a',
    hair: '#241612',
    accent: '#ff7a2a',
  },
  tirta: {
    id: 'tirta',
    name: 'TIRTA',
    epithet: 'Si Air Tenang',
    walk: 278,
    damageScale: 0.94,
    skin: '#d9a06c',
    skinShade: '#b57e4c',
    cloth: '#0f7d7a',
    clothDark: '#0a4f4d',
    sash: '#cfe8e4',
    trim: '#8fd8cf',
    hair: '#10202a',
    accent: '#37c8e8',
  },
};

export const BEST_KEY = 'senja-duel-best';
export const STAGE_NAME = 'Alun-Alun Senja';
