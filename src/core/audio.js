export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = 0;
    this.step = 0;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  playTone(freq, type, dur, vol = 0.08, slide = 0) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  playNoise(dur, filterFreq, filterType, vol = 0.08) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  ignite() {
    this.playNoise(0.14, 900, 'bandpass', 0.09);
    this.playTone(220, 'triangle', 0.12, 0.06, 180);
  }

  absorb(combo) {
    const base = 330 + Math.min(combo, 10) * 35;
    this.playTone(base, 'sine', 0.18, 0.09, 220);
  }

  hiss() {
    this.playNoise(0.18, 3200, 'highpass', 0.06);
  }

  timerTick() {
    this.playTone(880, 'sine', 0.045, 0.018);
  }

  dash() {
    this.playNoise(0.24, 550, 'bandpass', 0.14);
    this.playTone(160, 'sawtooth', 0.2, 0.07, 240);
  }

  stageUp() {
    [261.6, 329.6, 392.0, 523.2].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.45, 0.11, 10), i * 75);
    });
  }

  thawFinale() {
    [261.6, 329.6, 392.0, 493.8, 523.2, 659.2, 783.9].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'sine', 1.2, 0.1, 0), i * 110);
    });
  }

  tickMusic(dt, stageIdx) {
    if (!this.ctx || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.5;
    const scale = [220, 261.6, 293.7, 329.6, 392.0, 440, 523.2];

    if (this.step % 2 === 0) {
      this.playTone(scale[(this.step * 3) % scale.length] * 2, 'sine', 0.6, 0.025);
    }
    if (stageIdx >= 1 && this.step % 4 === 0) {
      this.playTone(scale[(this.step / 4) % 4] * 0.5, 'triangle', 1.6, 0.045);
    }
    if (stageIdx >= 2) {
      this.playNoise(0.05, 400, 'lowpass', 0.03);
    }
    if (stageIdx >= 3 && this.step % 2 === 1) {
      this.playTone(scale[(this.step + 2) % scale.length], 'sine', 0.7, 0.035);
    }
    this.step++;
  }
}
