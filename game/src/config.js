// Star Abyss Salvage — tuning numbers and palette in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// fit the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  accel: 900,
  maxSpeed: 340,
  drag: 0.92, // per-step velocity retention at 60 Hz (applied as pow)
  fireInterval: 0.16,
  rapidInterval: 0.085,
  invulnerable: 2.0,
  turnSnap: 1, // aim follows the mouse instantly (twin-stick feel)
};

export const LIVES = 3;

export const BULLET = { speed: 760, radius: 4, life: 0.85, damage: 1 };

export const ROCK = {
  // size class: radius, hp, score, split-into count
  large: { radius: 46, hp: 3, score: 50 },
  med: { radius: 28, hp: 2, score: 30 },
  small: { radius: 16, hp: 1, score: 20 },
  speedMin: 40,
  speedMax: 110,
  speedPerWave: 6,
};

export const MITE = { radius: 12, hp: 1, score: 40, speed: 150, speedPerWave: 8 };

export const CORE = { radius: 9, points: 25, magnetRadius: 140, life: 9 };

export const POWERUP = {
  radius: 14,
  life: 10,
  dropChance: 0.09,
  shieldSeconds: 9,
  rapidSeconds: 10,
};

export const COMBO_WINDOW = 3.0;
export const COMBO_MAX = 8;

/** Seconds between waves, and how a wave is sized. */
export const WAVE = {
  breakSeconds: 2.5,
  rocksBase: 4,
  rocksPerWave: 2,
  rocksMax: 16,
  mitesFromWave: 3,
  mitesPerWave: 1,
  mitesMax: 8,
};

export const POOL = { bullets: 72, rocks: 40, mites: 16, cores: 48, powerups: 8, particles: 320, floats: 32 };

export const PALETTE = {
  backdrop: '#05060f',
  nebulaA: '#1b2a6b',
  nebulaB: '#4b1d6e',
  nebulaC: '#0b3d4d',
  grid: 'rgba(90,140,255,0.05)',
  ship: '#7df9ff',
  shipCore: '#e8feff',
  bullet: '#ffe066',
  rock: '#b8a88f',
  rockEdge: '#6b5d4f',
  mite: '#ff5d8f',
  miteEye: '#ffd6e8',
  core: '#ffd23f',
  coreGlow: '#ff9d00',
  shield: '#4fc3f7',
  rapid: '#ff8a3d',
  life: '#ff5d73',
  text: '#eef4ff',
  muted: '#8b9bbd',
  gold: '#ffd23f',
  wave: '#7df9ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'star-abyss-salvage.best';
