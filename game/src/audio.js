// Procedural sound: every effect is synthesised with WebAudio, no audio
// files. Whistle (referee), kick thump, goal crowd cheer, UI click and a
// soft bounce tick. The engine starts lazily on the first user gesture.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _noise(dur, gain, filterFreq, when = 0, sweepTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    filter.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  /** Referee whistle: two sharp peeps. */
  whistle(long = false) {
    this.ensure();
    this._tone(2350, 0.22, 'square', 0.12);
    this._tone(2350, long ? 0.7 : 0.22, 'square', 0.12, 0.3);
    this._tone(2480, 0.12, 'square', 0.05, 0.05);
  }

  /** Boot on ball: low thump plus a short noise snap. */
  kick(power = 1) {
    this.ensure();
    this._tone(120, 0.12, 'sine', 0.35 * power, 0, 55);
    this._noise(0.07, 0.25 * power, 900);
  }

  /** Crowd roar after a goal: rising filtered noise with a happy whistle. */
  cheer() {
    this.ensure();
    this._noise(1.8, 0.5, 500, 0, 1400);
    this._noise(1.4, 0.25, 900, 0.15, 1800);
    this._tone(660, 0.35, 'triangle', 0.08, 0.1);
    this._tone(880, 0.4, 'triangle', 0.08, 0.3);
  }

  /** Soft tick when the ball bounces off a post or touchline. */
  bounce() {
    this.ensure();
    this._tone(220, 0.06, 'sine', 0.12, 0, 140);
  }

  /** UI click. */
  click() {
    this.ensure();
    this._tone(880, 0.06, 'sine', 0.15);
  }
}
