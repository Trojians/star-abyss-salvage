// Tiny procedural sound through WebAudio: no audio files, everything is
// synthesised from oscillators and filtered noise at the moment it happens.
// A quiet bass-and-hat loop runs while playing (a 16-step sequencer driven
// by the game's clock in update()).
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicOn = false;
  let nextStepTime = 0;
  let stepIndex = 0;
  // A minor-key bass line (A minor): root notes per 16-step bar.
  const BASS = [55, 0, 55, 0, 65.41, 0, 55, 0, 49, 0, 49, 0, 58.27, 0, 65.41, 0];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, when) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = when || ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol || 0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is decoration; never break the game */ }
  }

  function noise(dur, vol, filterFreq, when) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = when || ac.currentTime;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol || 0.1, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start(t0);
    } catch { /* audio is decoration */ }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    shoot() { tone(880, 0.07, 'square', 0.035, 320); },
    explosion(big) {
      noise(big ? 0.5 : 0.28, big ? 0.22 : 0.14, big ? 700 : 1100);
      tone(big ? 90 : 140, 0.3, 'sawtooth', 0.09, 40);
    },
    pickup(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 12));
      tone(base, 0.09, 'sine', 0.08, base * 1.5);
    },
    powerup() {
      tone(440, 0.1, 'sine', 0.08, 660);
      tone(660, 0.12, 'sine', 0.08, 880);
    },
    hurt() { tone(180, 0.3, 'sawtooth', 0.12, 55); noise(0.2, 0.12, 500); },
    wave() {
      tone(220, 0.25, 'triangle', 0.09, 330);
      tone(330, 0.3, 'triangle', 0.07, 440);
    },
    gameOver() {
      tone(330, 0.4, 'triangle', 0.09, 220);
      tone(220, 0.6, 'triangle', 0.09, 110);
    },
    click() { tone(700, 0.05, 'sine', 0.05); },
    /** Start/stop the background loop. Call update(now) every frame. */
    startMusic() {
      const ac = ensure();
      if (!ac) return;
      musicOn = true;
      nextStepTime = ac.currentTime + 0.05;
      stepIndex = 0;
    },
    stopMusic() { musicOn = false; },
    update() {
      if (!musicOn || muted || !ctx) return;
      const stepDur = 60 / 132 / 2; // 132 BPM, eighth notes
      while (nextStepTime < ctx.currentTime + 0.15) {
        const bass = BASS[stepIndex % 16];
        if (bass) tone(bass, stepDur * 0.9, 'triangle', 0.05, bass, nextStepTime);
        if (stepIndex % 4 === 2) noise(0.03, 0.02, 6000, nextStepTime); // hat
        nextStepTime += stepDur;
        stepIndex += 1;
      }
    },
  };
}
