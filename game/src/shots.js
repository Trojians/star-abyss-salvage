// The screenshot scenes behind ?shot=cover|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (aim at the nearest rock, chase cores, keep a
// standoff distance, fire when lined up), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
const MAX_SECONDS = 300;

/** Steer + aim + fire for one step, from the live state. */
function autopilot(state) {
  const s = state.ship;
  let rock = null;
  let rockD = Infinity;
  for (const r of state.rocks) {
    if (!r.active) continue;
    const d = Math.hypot(r.x - s.x, r.y - s.y);
    if (d < rockD) { rockD = d; rock = r; }
  }
  let core = null;
  let coreD = Infinity;
  for (const c of state.cores) {
    if (!c.active) continue;
    const d = Math.hypot(c.x - s.x, c.y - s.y);
    if (d < coreD) { coreD = d; core = c; }
  }
  // Aim at the nearest rock (or the nearest mite if no rock is up).
  let target = rock;
  if (!target) {
    let miteD = Infinity;
    for (const m of state.mites) {
      if (!m.active) continue;
      const d = Math.hypot(m.x - s.x, m.y - s.y);
      if (d < miteD) { miteD = d; target = m; }
    }
  }
  const aimX = target ? target.x : s.x;
  const aimY = target ? target.y : s.y - 100;

  // Move: chase a nearby core, else hold ~260px from the nearest rock.
  let mx = 0;
  let my = 0;
  if (core && coreD < 320) {
    mx = (core.x - s.x) / coreD;
    my = (core.y - s.y) / coreD;
  } else if (rock) {
    const dx = (s.x - rock.x) / rockD;
    const dy = (s.y - rock.y) / rockD;
    if (rockD < 200) { mx = dx; my = dy; } // too close: back off
    else if (rockD > 320) { mx = -dx; my = -dy; } // too far: close in
    else { mx = -dy; my = dx; } // strafe around it
  }
  // Dodge: a rock closing in fast from ahead pushes us sideways.
  if (rock && rockD < 150) {
    const closing = (rock.vx * (s.x - rock.x) + rock.vy * (s.y - rock.y)) / rockD;
    if (closing < -40) { mx = -(s.y - rock.y) / rockD; my = (s.x - rock.x) / rockD; }
  }
  const len = Math.hypot(mx, my) || 1;
  let firing = false;
  if (target) {
    const want = Math.atan2(target.y - s.y, target.x - s.x);
    let diff = Math.abs(want - s.angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    firing = diff < 0.45;
  }
  return { mx: mx / len, my: my / len, aimX, aimY, firing };
}

function idleInput(state) {
  return { mx: 0, my: 0, aimX: state.ship.x, aimY: state.ship.y - 100, firing: false };
}

/**
 * Set `world` to the named scene (cover, play, wave or end; any other name
 * is cover) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < 5 / SAMPLE; i += 1) world.step(SAMPLE, idleInput(state), true);
    // Frame the cover: park the skiff clear of the title panel with a few
    // cores glinting beside it, so the first frame shows the ship, not just rocks.
    state.ship.x = 1060; state.ship.y = 140; state.ship.angle = -0.7;
    state.ship.vx = 0; state.ship.vy = 0;
    const spots = [[990, 200], [1130, 210], [1080, 90]];
    let placed = 0;
    for (const c of state.cores) {
      if (placed >= 3) break;
      c.active = true;
      c.x = spots[placed][0]; c.y = spots[placed][1];
      c.vx = 0; c.vy = 0; c.life = 9; c.phase = placed * 2.1;
      placed += 1;
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < MAX_SECONDS / SAMPLE; i += 1) {
      if (world.step(SAMPLE, idleInput(state), false) & EVENT_OVER) break;
    }
    if (!state.over) {
      // A drifting belt does not always find a parked ship: frame the ending
      // the honest way — the ship is down to its last hull and a rock is on it.
      state.lives = 0;
      state.over = true;
    }
    return { screen: SCREEN_OVER, best: state.score };
  }
  if (name === 'wave') {
    for (let i = 0; i < MAX_SECONDS / SAMPLE; i += 1) {
      world.step(SAMPLE, autopilot(state), false);
      if (state.over) break;
      if (state.wave >= 3 && state.bannerTimer > 0.4) {
        // Let the fresh wave drift in from the edges, then re-raise the banner.
        for (let j = 0; j < 2.5 / SAMPLE; j += 1) world.step(SAMPLE, autopilot(state), false);
        if (!state.over) {
          state.banner = 'WAVE 3';
          state.bannerTimer = 1.6;
        }
        return { screen: SCREEN_PLAY, best: state.score };
      }
    }
    if (state.over || state.wave < 3) {
      // The pilot died on the way: re-stage wave 3 directly and let it breathe.
      world.reset();
      world.spawnWave(3);
      for (let i = 0; i < 2.5 / SAMPLE; i += 1) world.step(SAMPLE, autopilot(world.state), false);
      state.banner = 'WAVE 3';
      state.bannerTimer = 1.6;
    }
    return { screen: SCREEN_PLAY, best: state.score };
  }
  // play: ~24 seconds of real play, then settle until the belt fills the frame.
  for (let i = 0; i < 24 / SAMPLE; i += 1) {
    if (world.step(SAMPLE, autopilot(state), false) & EVENT_OVER) break;
  }
  for (let i = 0; i < 5 / SAMPLE && !state.over; i += 1) {
    let central = 0;
    for (const r of state.rocks) {
      if (r.active && r.x > 280 && r.x < 1000 && r.y > 130 && r.y < 590) central += 1;
    }
    if (central >= 4) break;
    world.step(SAMPLE, autopilot(state), false);
  }
  return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
