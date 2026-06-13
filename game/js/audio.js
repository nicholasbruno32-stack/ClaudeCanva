// Procedural score in the spirit of NieR: Automata — a melancholic,
// slowly-evolving ambient pad under a fragile music-box melody, with a
// driving, glitch-tinged layer that fades in during combat.

// D dorian, the "wistful" mode used throughout NieR's score.
const SCALE = [293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 698.46];
const MELODY_PATTERN = [0, 4, 2, 5, 3, 4, 0, 2, 6, 4, 2, 0, 1, 4, 5, 7];

export class MusicEngine {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.intensity = 0; // 0 = exploration, 1 = combat
    this._melodyStep = 0;
    this._nextNoteTime = 0;
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);

    this._buildReverb();
    this._buildPad();
    this._buildCombatLayer();

    this._nextNoteTime = this.ctx.currentTime + 0.5;
    this._scheduler = setInterval(() => this._scheduleMelody(), 120);
  }

  setIntensity(value) {
    this.intensity = Math.max(0, Math.min(1, value));
    if (!this.started) return;
    const t = this.ctx.currentTime;
    this.combatGain.gain.setTargetAtTime(this.intensity * 0.5, t, 0.6);
    this.padFilter.frequency.setTargetAtTime(700 + this.intensity * 1800, t, 0.8);
    this.master.gain.setTargetAtTime(0.55 + this.intensity * 0.12, t, 0.8);
  }

  _buildReverb() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2.5;
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = impulse;
    this.reverbWet = ctx.createGain();
    this.reverbWet.gain.value = 0.5;
    this.reverb.connect(this.reverbWet);
    this.reverbWet.connect(this.master);
  }

  _buildPad() {
    const ctx = this.ctx;
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 700;
    this.padFilter.Q.value = 0.7;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.16;
    this.padFilter.connect(padGain);
    padGain.connect(this.master);
    padGain.connect(this.reverb);

    // Slow drifting LFO on the filter cutoff for that "breathing" pad feel.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.045;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 250;
    lfo.connect(lfoGain);
    lfoGain.connect(this.padFilter.frequency);
    lfo.start();

    // Stacked detuned oscillators: root, fifth, octave, and a soft choir-like layer.
    const detunes = [0, 1200, 704, -1196, 8, -7];
    const types = ['sine', 'sine', 'triangle', 'sine', 'sine', 'triangle'];
    detunes.forEach((det, i) => {
      const osc = ctx.createOscillator();
      osc.type = types[i];
      osc.frequency.value = SCALE[0] / 2; // D2-ish root drone
      osc.detune.value = det;
      const g = ctx.createGain();
      g.gain.value = 0.18;
      osc.connect(g);
      g.connect(this.padFilter);
      osc.start();
    });
  }

  _buildCombatLayer() {
    const ctx = this.ctx;
    this.combatGain = ctx.createGain();
    this.combatGain.gain.value = 0;
    this.combatGain.connect(this.master);

    // Pulsing distorted bass.
    const bass = ctx.createOscillator();
    bass.type = 'sawtooth';
    bass.frequency.value = SCALE[0] / 2;
    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.value = 320;
    bass.connect(bassFilter);

    const pulse = ctx.createOscillator();
    pulse.type = 'square';
    pulse.frequency.value = 5.2;
    const pulseGain = ctx.createGain();
    pulseGain.gain.value = 0.5;
    const pulseOffset = ctx.createConstantSource();
    pulseOffset.offset.value = 0.5;
    const pulseSum = ctx.createGain();
    pulse.connect(pulseGain);
    pulseGain.connect(pulseSum);
    pulseOffset.connect(pulseSum);

    const bassGain = ctx.createGain();
    bassGain.gain.value = 0.35;
    bassFilter.connect(bassGain);
    pulseSum.connect(bassGain.gain);
    bassGain.connect(this.combatGain);

    bass.start(); pulse.start(); pulseOffset.start();

    // Filtered noise "static" texture for a glitchy edge.
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 4000;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.08;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.combatGain);
    noise.start();
  }

  _scheduleMelody() {
    const ctx = this.ctx;
    const lookahead = 0.3;
    while (this._nextNoteTime < ctx.currentTime + lookahead) {
      this._playNote(this._nextNoteTime);
      // Tempo quickens slightly with combat intensity.
      const beat = 0.55 - this.intensity * 0.12;
      this._nextNoteTime += beat;
      this._melodyStep = (this._melodyStep + 1) % MELODY_PATTERN.length;
    }
  }

  _playNote(time) {
    const ctx = this.ctx;
    const idx = MELODY_PATTERN[this._melodyStep];
    const freq = SCALE[idx % SCALE.length] * (idx >= SCALE.length ? 2 : 1);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;

    const gain = ctx.createGain();
    const peak = 0.18 + (this._melodyStep % 4 === 0 ? 0.07 : 0);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.6);

    osc.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverb);

    osc.start(time);
    osc.stop(time + 1.7);
  }
}
