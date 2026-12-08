// Mobile-safe Web Audio API synthesizer for Richman 4 Mobile Web
// Unlocks cleanly on first user gesture (iOS Safari & Android Chrome compatible).

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
  }

  tone(freq, dur, type = 'triangle', vol = 0.14, delay = 0, slideTo = null) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noise(dur, vol = 0.18, delay = 0) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  play(name) {
    if (!this.sfxEnabled) return;
    switch (name) {
      case 'click':
        this.tone(660, 0.06, 'sine', 0.1);
        break;
      case 'dice':
        for (let i = 0; i < 6; i++) {
          this.tone(360 + Math.random() * 420, 0.045, 'square', 0.06, i * 0.048);
        }
        break;
      case 'step':
        this.tone(520, 0.06, 'triangle', 0.1, 0, 740);
        break;
      case 'coin':
        this.tone(987.77, 0.09, 'sine', 0.14, 0);
        this.tone(1318.5, 0.22, 'sine', 0.14, 0.08);
        break;
      case 'buy':
        this.tone(523.25, 0.08, 'triangle', 0.15, 0);
        this.tone(659.25, 0.08, 'triangle', 0.15, 0.08);
        this.tone(783.99, 0.14, 'triangle', 0.16, 0.16);
        this.tone(1046.5, 0.22, 'sine', 0.15, 0.24);
        break;
      case 'build':
        this.tone(330, 0.07, 'square', 0.09, 0);
        this.tone(440, 0.07, 'square', 0.09, 0.08);
        this.tone(587.33, 0.12, 'triangle', 0.14, 0.16);
        this.tone(880, 0.2, 'triangle', 0.14, 0.24);
        break;
      case 'pay':
        this.tone(440, 0.12, 'sawtooth', 0.08, 0, 310);
        this.tone(310, 0.18, 'sawtooth', 0.08, 0.11, 210);
        break;
      case 'card':
        this.tone(420, 0.08, 'sine', 0.12, 0, 880);
        this.tone(880, 0.12, 'triangle', 0.12, 0.07, 1180);
        break;
      case 'good':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, 0.16, 'triangle', 0.13, i * 0.075);
        });
        break;
      case 'bad':
        [392, 349.23, 311.13, 261.63].forEach((f, i) => {
          this.tone(f, 0.18, 'sawtooth', 0.08, i * 0.1);
        });
        break;
      case 'boom':
        this.noise(0.45, 0.26, 0);
        this.tone(150, 0.4, 'sawtooth', 0.18, 0, 38);
        break;
      case 'news':
        this.tone(880, 0.08, 'square', 0.08, 0);
        this.tone(880, 0.08, 'square', 0.08, 0.11);
        this.tone(1174.66, 0.22, 'square', 0.09, 0.22);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, i === 5 ? 0.5 : 0.14, 'triangle', 0.15, i * 0.12);
        });
        break;
    }
  }

  toggleBgm(forceState = null) {
    this.bgmEnabled = forceState !== null ? forceState : !this.bgmEnabled;
    if (this.bgmEnabled) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
    return this.bgmEnabled;
  }

  startBgm() {
    this.stopBgm();
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Original cheerful pentatonic Taiwanese-arcade inspired BGM loop
    const melody = [
      523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 0,
      659.25, 783.99, 880.00, 1046.5, 880.00, 783.99, 659.25, 587.33,
      523.25, 659.25, 587.33, 440.00, 523.25, 0, 0, 0
    ];
    const bass = [
      261.63, 0, 196.00, 0, 220.00, 0, 196.00, 0,
      261.63, 0, 220.00, 0, 196.00, 0, 196.00, 0,
      174.61, 0, 220.00, 0, 261.63, 0, 196.00, 0,
      174.61, 0, 196.00, 0, 261.63, 0, 196.00, 0
    ];
    this.bgmTimer = setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      const now = this.ctx.currentTime;
      if (m > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(m, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.045, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }
      if (b > 0) {
        const osc2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(b, now);
        g2.gain.setValueAtTime(0.0001, now);
        g2.gain.linearRampToValueAtTime(0.04, now + 0.015);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc2.connect(g2);
        g2.connect(this.ctx.destination);
        osc2.start(now);
        osc2.stop(now + 0.26);
      }
      this.bgmStep++;
    }, 240);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
