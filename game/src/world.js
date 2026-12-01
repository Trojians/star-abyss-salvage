// Star Abyss Salvage — the game's rules and state, with no drawing and no
// browser in it. step() advances one fixed step and returns what happened as
// bit flags, so the caller can react (sound, announcements) without the world
// knowing about screens or sound. Nothing here allocates after createWorld
// returns: every entity lives in a pool allocated once, at boot.
//
// The game: pilot a salvage skiff through an asteroid belt. Blast rocks to
// crack them open, tractor in the energy cores they spill, chain pickups
// into a combo multiplier, and survive each wave. Void mites hunt the ship
// from wave 3 on. Shield and rapid-fire pickups drop from cracked rocks.
import {
  BULLET, COMBO_MAX, COMBO_WINDOW, CORE, FIELD, LIVES, MITE, POOL,
  POWERUP, ROCK, SHIP, WAVE,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_CORE = 2;
export const EVENT_OVER = 4;
export const EVENT_KILL = 8;
export const EVENT_WAVE = 16;
export const EVENT_POWERUP = 32;

const TAU = Math.PI * 2;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const ship = {
    x: FIELD.width / 2, y: FIELD.height / 2 + 60, vx: 0, vy: 0,
    angle: -Math.PI / 2, invuln: 0, fireTimer: 0, shield: 0, rapid: 0,
    thrust: 0,
  };
  const bullets = [];
  for (let i = 0; i < POOL.bullets; i += 1) {
    bullets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  const rocks = [];
  for (let i = 0; i < POOL.rocks; i += 1) {
    rocks.push({
      active: false, size: 'large', x: 0, y: 0, vx: 0, vy: 0,
      radius: 0, hp: 0, rot: 0, spin: 0, seed: 0,
    });
  }
  const mites = [];
  for (let i = 0; i < POOL.mites; i += 1) {
    mites.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, hp: 0, wobble: 0 });
  }
  const cores = [];
  for (let i = 0; i < POOL.cores; i += 1) {
    cores.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, phase: 0 });
  }
  const powerups = [];
  for (let i = 0; i < POOL.powerups; i += 1) {
    powerups.push({ active: false, kind: 'shield', x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  const particles = [];
  for (let i = 0; i < POOL.particles; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff' });
  }
  const floats = [];
  for (let i = 0; i < POOL.floats; i += 1) {
    floats.push({ active: false, x: 0, y: 0, life: 0, text: '', color: '#fff', size: 16 });
  }
  const stars = [];
  for (let i = 0; i < 140; i += 1) {
    stars.push({ x: 0, y: 0, r: 0, tw: 0, ph: 0 });
  }
  const nebulae = [];
  for (let i = 0; i < 5; i += 1) nebulae.push({ x: 0, y: 0, r: 0, hue: 0 });

  const state = {
    ship, bullets, rocks, mites, cores, powerups, particles, floats, stars, nebulae,
    score: 0, lives: LIVES, wave: 1, combo: 0, comboTimer: 0, mult: 1,
    coresCollected: 0, rocksDestroyed: 0, kills: 0,
    elapsed: 0, waveState: 'fight', waveTimer: 0, shake: 0, over: false,
    banner: '', bannerTimer: 0,
  };

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed, size) {
    let made = 0;
    for (let i = 0; i < particles.length && made < count; i += 1) {
      const p = particles[i];
      if (p.active) continue;
      const a = random() * TAU;
      const s = speed * (0.3 + random() * 0.7);
      p.active = true; p.x = x; p.y = y;
      p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      p.max = 0.4 + random() * 0.5; p.life = p.max;
      p.size = size * (0.6 + random() * 0.8); p.color = color;
      made += 1;
    }
  }

  function floatText(x, y, text, color, size) {
    const f = free(floats);
    if (!f) return;
    f.active = true; f.x = x; f.y = y; f.life = 1.1;
    f.text = text; f.color = color; f.size = size || 16;
  }

  function spawnRock(size, x, y, vx, vy) {
    const r = free(rocks);
    if (!r) return null;
    const spec = ROCK[size];
    r.active = true; r.size = size; r.x = x; r.y = y; r.vx = vx; r.vy = vy;
    r.radius = spec.radius; r.hp = spec.hp;
    r.rot = random() * TAU; r.spin = (random() - 0.5) * 1.6; r.seed = random() * TAU;
    return r;
  }

  function edgeSpawnPos() {
    // A point just outside a random edge, at least 220px from the ship.
    for (let tries = 0; tries < 8; tries += 1) {
      const edge = Math.floor(random() * 4);
      let x; let y;
      if (edge === 0) { x = random() * FIELD.width; y = -60; }
      else if (edge === 1) { x = FIELD.width + 60; y = random() * FIELD.height; }
      else if (edge === 2) { x = random() * FIELD.width; y = FIELD.height + 60; }
      else { x = -60; y = random() * FIELD.height; }
      if (dist2(x, y, ship.x, ship.y) > 220 * 220) return { x, y };
    }
    return { x: FIELD.width / 2, y: -60 };
  }

  function spawnWave(n) {
    const rockCount = Math.min(WAVE.rocksMax, WAVE.rocksBase + WAVE.rocksPerWave * (n - 1));
    const miteCount = n >= WAVE.mitesFromWave
      ? Math.min(WAVE.mitesMax, WAVE.mitesPerWave * (n - WAVE.mitesFromWave + 1)) : 0;
    const speed = ROCK.speedPerWave * (n - 1);
    for (let i = 0; i < rockCount; i += 1) {
      const p = edgeSpawnPos();
      const a = Math.atan2(FIELD.height / 2 - p.y, FIELD.width / 2 - p.x) + (random() - 0.5) * 1.2;
      const s = ROCK.speedMin + random() * (ROCK.speedMax - ROCK.speedMin) + speed;
      const size = n >= 4 && random() < 0.25 ? 'med' : 'large';
      spawnRock(size, p.x, p.y, Math.cos(a) * s, Math.sin(a) * s);
    }
    for (let i = 0; i < miteCount; i += 1) {
      const m = free(mites);
      if (!m) break;
      const p = edgeSpawnPos();
      m.active = true; m.x = p.x; m.y = p.y; m.vx = 0; m.vy = 0; m.hp = MITE.hp;
      m.wobble = random() * TAU;
    }
    state.wave = n;
    state.waveState = 'fight';
    state.banner = `WAVE ${n}`;
    state.bannerTimer = 1.8;
  }

  function spawnCore(x, y) {
    const c = free(cores);
    if (!c) return;
    const a = random() * TAU;
    const s = 30 + random() * 60;
    c.active = true; c.x = x; c.y = y;
    c.vx = Math.cos(a) * s; c.vy = Math.sin(a) * s;
    c.life = CORE.life; c.phase = random() * TAU;
  }

  function spawnPowerup(x, y) {
    const p = free(powerups);
    if (!p) return;
    const roll = random();
    p.kind = roll < 0.45 ? 'shield' : roll < 0.9 ? 'rapid' : 'life';
    p.active = true; p.x = x; p.y = y; p.vx = (random() - 0.5) * 40; p.vy = (random() - 0.5) * 40;
    p.life = POWERUP.life;
  }

  function addCombo() {
    state.combo += 1;
    state.comboTimer = COMBO_WINDOW;
    state.mult = Math.min(COMBO_MAX, 1 + Math.floor(state.combo / 3));
  }

  function crackRock(r, events) {
    r.active = false;
    state.rocksDestroyed += 1;
    state.kills += 1;
    const spec = ROCK[r.size];
    const pts = spec.score * state.mult;
    state.score += pts;
    addCombo();
    floatText(r.x, r.y, `+${pts}`, '#ffd23f', 17);
    burst(r.x, r.y, '#b8a88f', r.size === 'large' ? 22 : 12, 180, 3);
    burst(r.x, r.y, '#ff9d00', 8, 120, 2);
    state.shake = Math.min(10, state.shake + (r.size === 'large' ? 5 : 3));
    // Split into smaller rocks; small rocks spill cores instead.
    if (r.size === 'large') {
      for (let i = 0; i < 2; i += 1) {
        const a = random() * TAU;
        spawnRock('med', r.x, r.y, Math.cos(a) * 130, Math.sin(a) * 130);
      }
      spawnCore(r.x, r.y);
      spawnCore(r.x, r.y);
    } else if (r.size === 'med') {
      for (let i = 0; i < 2; i += 1) {
        const a = random() * TAU;
        spawnRock('small', r.x, r.y, Math.cos(a) * 170, Math.sin(a) * 170);
      }
      spawnCore(r.x, r.y);
    } else if (random() < 0.4) {
      spawnCore(r.x, r.y);
    }
    if (random() < POWERUP.dropChance) spawnPowerup(r.x, r.y);
    return events | EVENT_KILL;
  }

  function hurtShip(events) {
    if (ship.invuln > 0 || state.over) return events;
    if (ship.shield > 0) {
      ship.shield = 0;
      ship.invuln = 1.2;
      burst(ship.x, ship.y, '#4fc3f7', 26, 240, 3);
      floatText(ship.x, ship.y - 30, 'SHIELD DOWN', '#4fc3f7', 18);
      state.shake = Math.min(12, state.shake + 6);
      return events | EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0; state.mult = 1; state.comboTimer = 0;
    ship.invuln = SHIP.invulnerable;
    burst(ship.x, ship.y, '#7df9ff', 30, 260, 3);
    burst(ship.x, ship.y, '#ff5d73', 16, 200, 3);
    state.shake = 14;
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = true;
      burst(ship.x, ship.y, '#ffffff', 40, 320, 4);
      events |= EVENT_OVER;
    }
    return events;
  }

  function reset() {
    ship.x = FIELD.width / 2; ship.y = FIELD.height / 2 + 60;
    ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
    ship.invuln = 0; ship.fireTimer = 0; ship.shield = 0; ship.rapid = 0; ship.thrust = 0;
    for (const list of [bullets, rocks, mites, cores, powerups, particles, floats]) {
      for (const e of list) e.active = false;
    }
    state.score = 0; state.lives = LIVES; state.wave = 1;
    state.combo = 0; state.comboTimer = 0; state.mult = 1;
    state.coresCollected = 0; state.rocksDestroyed = 0; state.kills = 0;
    state.elapsed = 0; state.waveState = 'fight'; state.waveTimer = 0;
    state.shake = 0; state.over = false; state.banner = ''; state.bannerTimer = 0;
    for (const s of stars) {
      s.x = random() * FIELD.width; s.y = random() * FIELD.height;
      s.r = 0.6 + random() * 1.6; s.tw = 0.5 + random() * 2; s.ph = random() * TAU;
    }
    const hues = [222, 280, 190, 260, 200];
    for (let i = 0; i < nebulae.length; i += 1) {
      nebulae[i].x = random() * FIELD.width; nebulae[i].y = random() * FIELD.height;
      nebulae[i].r = 180 + random() * 220; nebulae[i].hue = hues[i % hues.length];
    }
    spawnWave(1);
  }

  function wrap(e, margin) {
    if (e.x < -margin) e.x += FIELD.width + margin * 2;
    else if (e.x > FIELD.width + margin) e.x -= FIELD.width + margin * 2;
    if (e.y < -margin) e.y += FIELD.height + margin * 2;
    else if (e.y > FIELD.height + margin) e.y -= FIELD.height + margin * 2;
  }

  /**
   * One fixed step. `input` is { mx, my, aimX, aimY, firing } in field
   * coordinates. With `harmless` set (the title screen's backdrop) rocks drift
   * and nothing touches the ship and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) { state.combo = 0; state.mult = 1; }
    }
    if (ship.invuln > 0) ship.invuln = Math.max(0, ship.invuln - dt);
    if (ship.shield > 0) ship.shield = Math.max(0, ship.shield - dt);
    if (ship.rapid > 0) ship.rapid = Math.max(0, ship.rapid - dt);

    // --- ship ---
    ship.thrust = (input.mx !== 0 || input.my !== 0) ? 1 : 0;
    ship.vx += input.mx * SHIP.accel * dt;
    ship.vy += input.my * SHIP.accel * dt;
    const drag = Math.pow(SHIP.drag, dt * 60);
    ship.vx *= drag; ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx *= SHIP.maxSpeed / speed;
      ship.vy *= SHIP.maxSpeed / speed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.width - 20) { ship.x = FIELD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - 20) { ship.y = FIELD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.4; }
    ship.angle = Math.atan2(input.aimY - ship.y, input.aimX - ship.x);

    // --- firing ---
    ship.fireTimer -= dt;
    if (input.firing && ship.fireTimer <= 0 && !state.over && !harmless) {
      ship.fireTimer = ship.rapid > 0 ? SHIP.rapidInterval : SHIP.fireInterval;
      const offsets = ship.rapid > 0 ? [-7, 7] : [0];
      for (const off of offsets) {
        const b = free(bullets);
        if (!b) break;
        const px = -Math.sin(ship.angle) * off;
        const py = Math.cos(ship.angle) * off;
        b.active = true;
        b.x = ship.x + Math.cos(ship.angle) * 22 + px;
        b.y = ship.y + Math.sin(ship.angle) * 22 + py;
        b.vx = Math.cos(ship.angle) * BULLET.speed + ship.vx * 0.3;
        b.vy = Math.sin(ship.angle) * BULLET.speed + ship.vy * 0.3;
        b.life = BULLET.life;
      }
    }

    // --- bullets ---
    for (const b of bullets) {
      if (!b.active) continue;
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
        b.active = false;
      }
    }

    // --- rocks ---
    for (const r of rocks) {
      if (!r.active) continue;
      r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.spin * dt;
      wrap(r, r.radius + 10);
    }

    // --- mites chase the ship ---
    for (const m of mites) {
      if (!m.active) continue;
      m.wobble += dt * 3;
      const sp = MITE.speed + MITE.speedPerWave * (state.wave - 1);
      const dx = ship.x - m.x;
      const dy = ship.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      const wob = Math.sin(m.wobble) * 0.5;
      const ax = dx / d + -dy / d * wob * 0.4;
      const ay = dy / d + dx / d * wob * 0.4;
      m.vx += ax * sp * 2.2 * dt;
      m.vy += ay * sp * 2.2 * dt;
      const ms = Math.hypot(m.vx, m.vy);
      if (ms > sp) { m.vx *= sp / ms; m.vy *= sp / ms; }
      m.x += m.vx * dt; m.y += m.vy * dt;
      wrap(m, 30);
    }

    // --- cores drift, then magnet toward the ship ---
    for (const c of cores) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) { c.active = false; continue; }
      const d2 = dist2(c.x, c.y, ship.x, ship.y);
      if (d2 < CORE.magnetRadius * CORE.magnetRadius && !state.over) {
        const d = Math.sqrt(d2) || 1;
        c.vx += ((ship.x - c.x) / d) * 900 * dt;
        c.vy += ((ship.y - c.y) / d) * 900 * dt;
      } else {
        c.vx *= 0.99; c.vy *= 0.99;
      }
      c.x += c.vx * dt; c.y += c.vy * dt;
      wrap(c, 20);
    }

    // --- powerups drift ---
    for (const p of powerups) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      wrap(p, 20);
    }

    // --- particles / floating text ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.98; p.vy *= 0.98;
    }
    for (const f of floats) {
      if (!f.active) continue;
      f.life -= dt;
      if (f.life <= 0) f.active = false;
      else f.y -= 34 * dt;
    }

    if (harmless || state.over) return events;

    // --- bullet vs rock / mite ---
    for (const b of bullets) {
      if (!b.active) continue;
      for (const r of rocks) {
        if (!r.active) continue;
        const rr = r.radius + BULLET.radius;
        if (dist2(b.x, b.y, r.x, r.y) < rr * rr) {
          b.active = false;
          r.hp -= BULLET.damage;
          burst(b.x, b.y, '#ffe066', 4, 90, 2);
          if (r.hp <= 0) events = crackRock(r, events);
          break;
        }
      }
      if (!b.active) continue;
      for (const m of mites) {
        if (!m.active) continue;
        const rr = MITE.radius + BULLET.radius;
        if (dist2(b.x, b.y, m.x, m.y) < rr * rr) {
          b.active = false;
          m.hp -= BULLET.damage;
          burst(b.x, b.y, '#ff5d8f', 6, 110, 2);
          if (m.hp <= 0) {
            m.active = false;
            const pts = MITE.score * state.mult;
            state.score += pts;
            state.kills += 1;
            addCombo();
            floatText(m.x, m.y, `+${pts}`, '#ff8fb0', 16);
            events |= EVENT_KILL;
          }
          break;
        }
      }
    }

    // --- ship vs rock / mite ---
    if (ship.invuln <= 0) {
      for (const r of rocks) {
        if (!r.active) continue;
        const rr = r.radius + SHIP.radius - 6;
        if (dist2(ship.x, ship.y, r.x, r.y) < rr * rr) {
          events = crackRock(r, events);
          events = hurtShip(events);
          break;
        }
      }
    }
    if (ship.invuln <= 0 && !state.over) {
      for (const m of mites) {
        if (!m.active) continue;
        const rr = MITE.radius + SHIP.radius - 2;
        if (dist2(ship.x, ship.y, m.x, m.y) < rr * rr) {
          m.active = false;
          burst(m.x, m.y, '#ff5d8f', 10, 140, 2);
          events = hurtShip(events);
          break;
        }
      }
    }

    // --- ship vs cores ---
    for (const c of cores) {
      if (!c.active) continue;
      const rr = CORE.radius + SHIP.radius + 4;
      if (dist2(ship.x, ship.y, c.x, c.y) < rr * rr) {
        c.active = false;
        const pts = CORE.points * state.mult;
        state.score += pts;
        state.coresCollected += 1;
        addCombo();
        floatText(c.x, c.y, `+${pts}`, '#ffd23f', 15);
        burst(c.x, c.y, '#ffd23f', 6, 100, 2);
        events |= EVENT_CORE;
      }
    }

    // --- ship vs powerups ---
    for (const p of powerups) {
      if (!p.active) continue;
      const rr = POWERUP.radius + SHIP.radius;
      if (dist2(ship.x, ship.y, p.x, p.y) < rr * rr) {
        p.active = false;
        if (p.kind === 'shield') {
          ship.shield = POWERUP.shieldSeconds;
          floatText(ship.x, ship.y - 30, 'SHIELD UP', '#4fc3f7', 18);
        } else if (p.kind === 'rapid') {
          ship.rapid = POWERUP.rapidSeconds;
          floatText(ship.x, ship.y - 30, 'RAPID FIRE', '#ff8a3d', 18);
        } else if (state.lives < LIVES) {
          state.lives += 1;
          floatText(ship.x, ship.y - 30, '+1 HULL', '#ff5d73', 18);
        } else {
          state.score += 500;
          floatText(ship.x, ship.y - 30, '+500', '#ffd23f', 18);
        }
        events |= EVENT_POWERUP;
      }
    }

    // --- wave clear → break → next wave ---
    if (state.waveState === 'fight') {
      let anyRocks = false;
      for (const r of rocks) if (r.active) { anyRocks = true; break; }
      let anyMites = false;
      for (const m of mites) if (m.active) { anyMites = true; break; }
      if (!anyRocks && !anyMites) {
        state.waveState = 'break';
        state.waveTimer = WAVE.breakSeconds;
        const bonus = 100 * state.wave;
        state.score += bonus;
        floatText(ship.x, ship.y - 44, `WAVE CLEAR +${bonus}`, '#7df9ff', 20);
        events |= EVENT_WAVE;
      }
    } else if (state.waveState === 'break') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) spawnWave(state.wave + 1);
    }

    return events;
  }

  reset();
  return { state, reset, step, spawnWave };
}
