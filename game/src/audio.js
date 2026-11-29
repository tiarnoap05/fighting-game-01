// Ember Clash — sound. All effects are synthesized with WebAudio (no audio
// files, no network). The context starts on the first user gesture; every
// call is guarded so the game never breaks when audio is unavailable.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noise = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const len = this.ctx.sampleRate * 0.5;
        this._noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this._noise.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch { /* audio is optional */ }
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* ignore */ }
  }

  _burst(dur, vol, filterFreq) {
    if (!this.ctx || this.muted || !this._noise) return;
    try {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
      src.stop(t + dur + 0.02);
    } catch { /* ignore */ }
  }

  jab() { this._burst(0.08, 0.25, 1800); this._tone(180, 0.07, 'sine', 0.3, 90); }
  kick() { this._burst(0.12, 0.35, 900); this._tone(120, 0.12, 'sine', 0.4, 55); }
  block() { this._tone(620, 0.06, 'square', 0.12, 520); }
  jump() { this._burst(0.14, 0.12, 2400); }
  special() { this._tone(880, 0.28, 'sawtooth', 0.16, 180); this._burst(0.2, 0.15, 3200); }
  hit() { this._burst(0.1, 0.4, 1200); this._tone(220, 0.1, 'triangle', 0.3, 70); }
  ko() { this._burst(0.5, 0.5, 500); this._tone(90, 0.5, 'sine', 0.5, 35); }
  bell() { this._tone(1240, 0.5, 'sine', 0.22); this._tone(1860, 0.4, 'sine', 0.12); }
  select() { this._tone(660, 0.08, 'square', 0.14); this._tone(990, 0.1, 'square', 0.14); }
}
