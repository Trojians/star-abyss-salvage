// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Neon glow, particles, screen shake,
// floating score popups and wave banners — all procedural canvas, no images.
import { FIELD, FONT, LIVES, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) { value = next; text = prefix + next; }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('');
  const bestLabel = cachedLabel('BEST ');
  const waveLabel = cachedLabel('WAVE ');
  const coreLabel = cachedLabel('CORES ');
  const finalLabel = cachedLabel('FINAL SCORE ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, weight) {
    const key = `${weight || 400}:${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || 400} ${size}px ${FONT}`);
    return fonts.get(key);
  }
  function text(value, x, y, size, color, align, weight) {
    context.font = font(size, weight);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawBackground(state, time) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Nebula blobs.
    for (const n of state.nebulae) {
      const g = context.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, `hsla(${n.hue}, 70%, 32%, 0.34)`);
      g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
      context.fillStyle = g;
      context.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    // Twinkling stars.
    for (const s of state.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.tw + s.ph));
      context.globalAlpha = a;
      context.fillStyle = '#cfe4ff';
      context.fillRect(s.x, s.y, s.r, s.r);
    }
    context.globalAlpha = 1;
    // Faint grid for depth.
    context.strokeStyle = PALETTE.grid;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 80; x < FIELD.width; x += 80) { context.moveTo(x, 0); context.lineTo(x, FIELD.height); }
    for (let y = 80; y < FIELD.height; y += 80) { context.moveTo(0, y); context.lineTo(FIELD.width, y); }
    context.stroke();
  }

  function drawRock(r) {
    context.save();
    context.translate(r.x, r.y);
    context.rotate(r.rot);
    context.beginPath();
    // Jagged polygon, fixed by the rock's seed so it never changes shape.
    const points = 9;
    for (let i = 0; i < points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const wob = 0.78 + 0.22 * Math.abs(Math.sin(r.seed + i * 2.7));
      const px = Math.cos(a) * r.radius * wob;
      const py = Math.sin(a) * r.radius * wob;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fillStyle = PALETTE.rock;
    context.fill();
    context.strokeStyle = PALETTE.rockEdge;
    context.lineWidth = 2;
    context.stroke();
    // Crater dots.
    context.fillStyle = 'rgba(60,48,38,0.55)';
    context.beginPath();
    context.arc(-r.radius * 0.3, -r.radius * 0.15, r.radius * 0.18, 0, Math.PI * 2);
    context.arc(r.radius * 0.25, r.radius * 0.3, r.radius * 0.13, 0, Math.PI * 2);
    context.fill();
    // Hot core glint on large rocks.
    if (r.size === 'large') {
      context.fillStyle = 'rgba(255,157,0,0.8)';
      context.beginPath();
      context.arc(r.radius * 0.1, -r.radius * 0.35, 3.5, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawShip(state, time) {
    const s = state.ship;
    if (s.invuln > 0 && Math.floor(s.invuln * 10) % 2 === 0) return; // blink
    context.save();
    context.translate(s.x, s.y);
    context.rotate(s.angle);
    // Engine flame.
    if (s.thrust) {
      const fl = 14 + Math.sin(time * 40) * 5;
      const g = context.createLinearGradient(-14, 0, -14 - fl, 0);
      g.addColorStop(0, 'rgba(255,200,80,0.95)');
      g.addColorStop(1, 'rgba(255,80,40,0)');
      context.fillStyle = g;
      context.beginPath();
      context.moveTo(-13, -6);
      context.lineTo(-14 - fl, 0);
      context.lineTo(-13, 6);
      context.closePath();
      context.fill();
    }
    // Hull: a dart with neon trim.
    context.shadowColor = PALETTE.ship;
    context.shadowBlur = 14;
    context.fillStyle = '#12324a';
    context.strokeStyle = PALETTE.ship;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(22, 0);
    context.lineTo(-14, -13);
    context.lineTo(-8, 0);
    context.lineTo(-14, 13);
    context.closePath();
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = PALETTE.shipCore;
    context.beginPath();
    context.arc(4, 0, 4.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Shield ring.
    if (s.shield > 0) {
      context.save();
      context.globalAlpha = 0.55 + 0.25 * Math.sin(time * 6);
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 2.5;
      context.shadowColor = PALETTE.shield;
      context.shadowBlur = 12;
      context.beginPath();
      context.arc(s.x, s.y, 30, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
  }

  function drawField(state, time) {
    drawBackground(state, time);
    // Cores: pulsing gold hexagons with glow.
    for (const c of state.cores) {
      if (!c.active) continue;
      const pulse = 1 + 0.15 * Math.sin(time * 5 + c.phase);
      const alpha = c.life < 2 ? (Math.sin(time * 12) > 0 ? 1 : 0.3) : 1;
      context.save();
      context.globalAlpha = alpha;
      context.translate(c.x, c.y);
      context.shadowColor = PALETTE.coreGlow;
      context.shadowBlur = 16;
      context.fillStyle = PALETTE.core;
      context.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + time * 0.8;
        const px = Math.cos(a) * CORE_R * pulse;
        const py = Math.sin(a) * CORE_R * pulse;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fill();
      context.shadowBlur = 0;
      context.fillStyle = '#fff7d6';
      context.beginPath();
      context.arc(0, 0, 3.5 * pulse, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Powerups: ringed icons, colour-coded by kind.
    for (const p of state.powerups) {
      if (!p.active) continue;
      const color = p.kind === 'shield' ? PALETTE.shield : p.kind === 'rapid' ? PALETTE.rapid : PALETTE.life;
      context.save();
      context.translate(p.x, p.y);
      context.shadowColor = color;
      context.shadowBlur = 14;
      context.strokeStyle = color;
      context.fillStyle = 'rgba(5,6,15,0.85)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, 14, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.shadowBlur = 0;
      context.fillStyle = color;
      context.font = font(16, 800);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(p.kind === 'shield' ? 'S' : p.kind === 'rapid' ? 'R' : '+', 0, 1);
      context.restore();
    }
    for (const r of state.rocks) if (r.active) drawRock(r);
    // Mites: magenta darts with glowing eyes.
    for (const m of state.mites) {
      if (!m.active) continue;
      const a = Math.atan2(state.ship.y - m.y, state.ship.x - m.x);
      context.save();
      context.translate(m.x, m.y);
      context.rotate(a);
      context.shadowColor = PALETTE.mite;
      context.shadowBlur = 10;
      context.fillStyle = '#4d0a24';
      context.strokeStyle = PALETTE.mite;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(15, 0);
      context.lineTo(-10, -10);
      context.lineTo(-5, 0);
      context.lineTo(-10, 10);
      context.closePath();
      context.fill();
      context.stroke();
      context.shadowBlur = 0;
      context.fillStyle = PALETTE.miteEye;
      context.beginPath();
      context.arc(6, -3.5, 2, 0, Math.PI * 2);
      context.arc(6, 3.5, 2, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Bullets: hot streaks.
    for (const b of state.bullets) {
      if (!b.active) continue;
      context.save();
      context.strokeStyle = PALETTE.bullet;
      context.shadowColor = PALETTE.bullet;
      context.shadowBlur = 8;
      context.lineWidth = 3.5;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
      context.lineTo(b.x, b.y);
      context.stroke();
      context.restore();
    }
    // Particles.
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.max);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
    drawShip(state, time);
    // Floating score popups.
    context.textAlign = 'center';
    for (const f of state.floats) {
      if (!f.active) continue;
      context.globalAlpha = Math.min(1, f.life);
      context.font = font(f.size, 800);
      context.fillStyle = f.color;
      context.fillText(f.text, f.x, f.y);
    }
    context.globalAlpha = 1;
    // Wave banner.
    if (state.bannerTimer > 0 && state.banner) {
      const a = Math.min(1, state.bannerTimer);
      context.save();
      context.globalAlpha = a;
      context.font = font(54, 900);
      context.textAlign = 'center';
      context.shadowColor = PALETTE.wave;
      context.shadowBlur = 26;
      context.fillStyle = '#eafcff';
      context.fillText(state.banner, FIELD.width / 2, 200);
      context.shadowBlur = 0;
      context.font = font(20, 600);
      context.fillStyle = PALETTE.muted;
      context.fillText('crack the rocks · haul the cores · stay alive', FIELD.width / 2, 254);
      context.restore();
    }
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    // Score, top centre, big.
    context.textAlign = 'center';
    context.font = font(34, 900);
    context.shadowColor = PALETTE.gold;
    context.shadowBlur = 12;
    context.fillStyle = '#fff3c4';
    context.fillText(scoreLabel(state.score), FIELD.width / 2, 12);
    context.shadowBlur = 0;
    // Combo multiplier under the score.
    if (state.mult > 1) {
      context.font = font(18, 800);
      context.fillStyle = PALETTE.core;
      context.fillText(`COMBO x${state.mult}`, FIELD.width / 2, 52);
    }
    // Wave, top left.
    context.textAlign = 'left';
    context.font = font(22, 800);
    context.fillStyle = PALETTE.wave;
    context.fillText(waveLabel(state.wave), 24, 18);
    context.font = font(15, 600);
    context.fillStyle = PALETTE.muted;
    context.fillText(coreLabel(state.coresCollected), 24, 50);
    context.fillStyle = PALETTE.muted;
    context.fillText(`BEST ${best}`, 24, 72);
    // Lives + active powerups, top right corner.
    context.textAlign = 'right';
    context.font = font(15, 700);
    context.fillStyle = PALETTE.muted;
    context.fillText('HULL', FIELD.width - 24, 14);
    for (let i = 0; i < LIVES; i += 1) {
      const x = FIELD.width - 24 - i * 30;
      const y = 44;
      context.save();
      context.translate(x, y);
      if (i < state.lives) {
        context.shadowColor = PALETTE.life;
        context.shadowBlur = 10;
        context.fillStyle = PALETTE.life;
      } else {
        context.fillStyle = 'rgba(255,93,115,0.18)';
      }
      context.beginPath();
      context.moveTo(0, 7);
      context.bezierCurveTo(-11, -4, -6, -12, 0, -5);
      context.bezierCurveTo(6, -12, 11, -4, 0, 7);
      context.fill();
      context.restore();
    }
    // Powerup timers under the hearts.
    let py = 66;
    context.font = font(14, 700);
    if (state.ship.shield > 0) {
      context.fillStyle = PALETTE.shield;
      context.fillText(`SHIELD ${Math.ceil(state.ship.shield)}s`, FIELD.width - 24, py);
      py += 20;
    }
    if (state.ship.rapid > 0) {
      context.fillStyle = PALETTE.rapid;
      context.fillText(`RAPID ${Math.ceil(state.ship.rapid)}s`, FIELD.width - 24, py);
    }
    // Bottom hint bar.
    context.textAlign = 'center';
    context.font = font(14, 600);
    context.fillStyle = 'rgba(139,155,189,0.85)';
    context.fillText('WASD / arrows — fly   ·   mouse — aim   ·   hold click / Space — fire   ·   P — pause   ·   M — mute', FIELD.width / 2, FIELD.height - 24);
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 720;
    const height = 150 + lines.length * 36;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.save();
    context.fillStyle = 'rgba(4,6,16,0.82)';
    context.strokeStyle = accent || 'rgba(125,249,255,0.5)';
    context.lineWidth = 2;
    context.shadowColor = accent || PALETTE.wave;
    context.shadowBlur = 24;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.font = font(46, 900);
    context.fillStyle = '#eef4ff';
    context.fillText(title, FIELD.width / 2, y + 72);
    lines.forEach((line, i) => {
      context.font = font(line.size || 19, line.weight || 600);
      context.fillStyle = line.color || PALETTE.muted;
      context.fillText(line.text, FIELD.width / 2, y + 118 + i * 36);
    });
    context.font = font(20, 700);
    context.fillStyle = PALETTE.gold;
    context.fillText(prompt, FIELD.width / 2, y + height - 30);
    context.restore();
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen. */
  function draw(state, screen, best, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shx = state.shake > 0 ? (Math.sin(time * 91) * state.shake) : 0;
    const shy = state.shake > 0 ? (Math.cos(time * 113) * state.shake) : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shx * view.scale, view.y + shy * view.scale);
    drawField(state, time);
    if (screen === SCREEN_TITLE) {
      drawPanel('STAR ABYSS SALVAGE', [
        { text: 'Crack the rocks. Haul the cores. Outfly the swarm.', color: '#cfe4ff' },
        { text: 'WASD / arrows to fly · mouse to aim · hold click or Space to fire', color: PALETTE.muted },
        { text: 'Chain cores and kills into a combo · S shield, R rapid-fire', color: PALETTE.muted },
        { text: bestLabel(best), color: PALETTE.gold, weight: 800 },
      ], 'Press Space or click to launch', PALETTE.wave);
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', [
        { text: 'The belt will wait for you.', color: PALETTE.muted },
      ], 'Press P to resume', PALETTE.muted);
    } else if (screen === SCREEN_OVER) {
      drawPanel('GAME OVER', [
        { text: finalLabel(state.score), size: 30, color: '#fff3c4', weight: 900 },
        { text: `WAVE ${state.wave}  ·  ${state.coresCollected} cores hauled  ·  ${state.rocksDestroyed} rocks cracked`, color: '#cfe4ff' },
        { text: bestLabel(best), color: PALETTE.gold, weight: 800 },
      ], 'Press Space or click to fly again', PALETTE.life);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view: () => view };
}

const CORE_R = 9;
