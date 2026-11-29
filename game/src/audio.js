// Procedural WebAudio sound synthesizer (no external audio files required)
export class SoundEffects {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.motorOsc = null;
    this.motorGain = null;
    this.thrusterNoise = null;
    this.thrusterGain = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.initialized = true;
      }
    } catch {
      // AudioContext unavailable or blocked
    }
  }

  ensureContext() {
    if (!this.initialized) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      if (this.motorGain) this.motorGain.gain.value = 0;
      if (this.thrusterGain) this.thrusterGain.gain.value = 0;
    }
    return this.isMuted;
  }

  playPlace() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  playSnap() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(650, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(950, ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  }

  playWoodBreak() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Wood crack: bandpass noise + low pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  }

  playMetalClang() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(740, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.25);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(1280, ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(540, ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    osc1.stop(ctx.currentTime + 0.25);
    osc2.stop(ctx.currentTime + 0.25);
  }

  playGlassShatter() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Fast series of high pitch chirps
    for (let i = 0; i < 3; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const f = 1800 + i * 400 + Math.random() * 300;
      osc.frequency.setValueAtTime(f, ctx.currentTime + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + i * 0.03 + 0.1);

      gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.03 + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.03);
      osc.stop(ctx.currentTime + i * 0.03 + 0.1);
    }
  }

  playExplosion() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Low rumble boom
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(25, ctx.currentTime + 0.6);

    gain.gain.setValueAtTime(0.65, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  }

  updateMotorHum(activeRatio) {
    if (this.isMuted || !this.initialized) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.motorOsc) {
      this.motorOsc = ctx.createOscillator();
      this.motorGain = ctx.createGain();
      this.motorOsc.type = 'sawtooth';
      this.motorOsc.frequency.value = 65;
      this.motorGain.gain.value = 0;
      this.motorOsc.connect(this.motorGain);
      this.motorGain.connect(ctx.destination);
      this.motorOsc.start();
    }

    if (activeRatio > 0.05) {
      this.motorOsc.frequency.setValueAtTime(65 + activeRatio * 110, ctx.currentTime);
      this.motorGain.gain.setValueAtTime(0.18, ctx.currentTime);
    } else {
      this.motorGain.gain.setValueAtTime(0, ctx.currentTime);
    }
  }

  updateThrusterRoar(active) {
    if (this.isMuted || !this.initialized) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.thrusterNoise) {
      this.thrusterNoise = ctx.createOscillator();
      this.thrusterGain = ctx.createGain();
      this.thrusterNoise.type = 'sawtooth';
      this.thrusterNoise.frequency.value = 85;
      this.thrusterGain.gain.value = 0;
      this.thrusterNoise.connect(this.thrusterGain);
      this.thrusterGain.connect(ctx.destination);
      this.thrusterNoise.start();
    }

    if (active) {
      this.thrusterGain.gain.setValueAtTime(0.28, ctx.currentTime);
    } else {
      this.thrusterGain.gain.setValueAtTime(0, ctx.currentTime);
    }
  }

  playWinFanfare() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [392.0, 523.25, 659.25, 783.99]; // G4, C5, E5, G5
    for (let i = 0; i < notes.length; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], ctx.currentTime + i * 0.12);

      gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.12 + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.12);
      osc.stop(ctx.currentTime + i * 0.12 + 0.35);
    }
  }

  playFailTone() {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [311.13, 293.66, 277.18, 261.63];
    for (let i = 0; i < notes.length; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(notes[i], ctx.currentTime + i * 0.16);

      gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.16 + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.28);
    }
  }
}
