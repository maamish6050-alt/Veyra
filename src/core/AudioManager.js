// Procedural Web Audio API soundscapes & SFX (zero external audio file dependencies)
import { clamp } from '../utils/helpers.js';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.55;
    this.initialized = false;
    this.layers = {};
    this.stepTimer = 0;
    this.birdTimer = 3.5;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);

    this._createNoiseBuffer();
    this._setupAmbientLayers();
    this.initialized = true;
  }

  setVolume(v) {
    this.volume = clamp(v, 0, 1);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  _createNoiseBuffer() {
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish smooth noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.08) * 1.4;
    }
    this.noiseBuffer = buffer;
  }

  _createLoopLayer(type, freq, q = 0.7, initialGain = 0) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = this.ctx.createGain();
    gain.gain.value = initialGain;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    return { src, filter, gain };
  }

  _setupAmbientLayers() {
    // Gentle airy mountain/valley breeze (higher frequency so it NEVER sounds like a roaring waterfall!)
    this.layers.wind = this._createLoopLayer('bandpass', 780, 1.35, 0.025);
    // Quiet crystal river babble (short range only!)
    this.layers.river = this._createLoopLayer('lowpass', 580, 0.5, 0.0);
    // Localized waterfall rush (STRICT short boundary around plunge pool only!)
    this.layers.waterfall = this._createLoopLayer('lowpass', 360, 0.4, 0.0);
    // Village warm breeze
    this.layers.village = this._createLoopLayer('bandpass', 640, 1.2, 0.0);
    // Deep cavern resonance hum
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 62;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start();
    this.layers.cavernDrone = { gain: g, osc };
    // Rain patter (crisp droplet band + lower rumble for heavy storms!)
    this.layers.rainSoft = this._createLoopLayer('bandpass', 2400, 0.55, 0.0);
    this.layers.rainHeavy = this._createLoopLayer('lowpass', 920, 0.4, 0.0);
    // Storm wind howl
    this.layers.stormWind = this._createLoopLayer('bandpass', 380, 2.2, 0.0);
    this.cricketTimer = 1.6;
  }

  playThunder(intensity = 0.85) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520 + intensity * 260, t);
    filter.frequency.exponentialRampToValueAtTime(75, t + 2.6);

    const g = this.ctx.createGain();
    const peak = clamp(0.18 + intensity * 0.28, 0.12, 0.42);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.045);
    g.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3.1);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t, Math.random() * 0.4, 3.2);
  }

  _playCricketChirp() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 3800 + Math.random() * 700;
      const g = this.ctx.createGain();
      const s = t + k * 0.09;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.011, s + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.07);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(s);
      osc.stop(s + 0.08);
    }
  }

  updateAmbience(dt, info) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const indoorMult = info.inInterior ? 0.35 : 1.0;
    const rain = clamp(info.rainIntensity || 0, 0, 1);
    const stormWind = clamp(((info.windStrength || 1.0) - 1.0) / 2.2, 0, 1);

    // Gentle airy wind (strictly capped low when calm, deeper gust during storms!)
    const windVol = clamp(0.02 + info.altitudeNorm * 0.03 + Math.sin(t * 0.3) * 0.008, 0.012, 0.058) * indoorMult;
    const riverT = clamp(1 - info.riverDist / 24, 0, 1);
    const riverVol = riverT * riverT * 0.065 * indoorMult;
    const fallT = clamp(1 - info.waterfallDist / 36, 0, 1);
    const fallVol = fallT * fallT * 0.11 * indoorMult;
    const villageVol = clamp((1 - info.townDist / 85) * 0.036, 0, 0.036) * indoorMult;
    const cavernVol = info.inCavern ? 0.065 : 0;

    // Weather layers
    const rainSoftVol = rain * 0.11 * (info.inInterior ? 0.28 : 1.0);
    const rainHeavyVol = Math.max(0, rain - 0.35) * 0.14 * (info.inInterior ? 0.22 : 1.0);
    const stormVol = stormWind * 0.085 * indoorMult;

    this.layers.wind.gain.gain.setTargetAtTime(windVol, t, 0.25);
    this.layers.wind.filter.frequency.setTargetAtTime(680 + info.altitudeNorm * 280 + Math.sin(t * 0.22) * 90, t, 0.25);
    this.layers.river.gain.gain.setTargetAtTime(riverVol, t, 0.2);
    this.layers.waterfall.gain.gain.setTargetAtTime(fallVol, t, 0.2);
    this.layers.village.gain.gain.setTargetAtTime(villageVol, t, 0.2);
    this.layers.cavernDrone.gain.gain.setTargetAtTime(cavernVol, t, 0.4);
    this.layers.rainSoft.gain.gain.setTargetAtTime(rainSoftVol, t, 0.25);
    this.layers.rainHeavy.gain.gain.setTargetAtTime(rainHeavyVol, t, 0.25);
    this.layers.stormWind.gain.gain.setTargetAtTime(stormVol, t, 0.3);
    this.layers.stormWind.filter.frequency.setTargetAtTime(320 + Math.sin(t * 0.45) * 110 + stormWind * 140, t, 0.3);

    // Subtle birdsong during calm daytime outdoors
    this.birdTimer -= dt;
    if (this.birdTimer <= 0 && !info.inCavern && !info.inInterior && info.dayFactor > 0.35 && rain < 0.25) {
      this._playBirdChirp();
      this.birdTimer = 3.5 + Math.random() * 6.5;
    }

    // Subtle night insects / crickets during calm nights
    this.cricketTimer -= dt;
    if (this.cricketTimer <= 0 && !info.inCavern && !info.inInterior && info.dayFactor < 0.28 && rain < 0.15) {
      this._playCricketChirp();
      this.cricketTimer = 1.8 + Math.random() * 3.8;
    }
  }

  _playBirdChirp() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const base = 1850 + Math.random() * 1400;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * (1.28 + Math.random() * 0.15), t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.17);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.025, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  playFootstep(surface = 'grass', sprint = false) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const freqMap = { stone: 950, wood: 520, water: 1200, snow: 650, grass: 420 };
    filter.frequency.value = (freqMap[surface] || 420) + (Math.random() - 0.5) * 140;
    filter.Q.value = surface === 'stone' ? 1.8 : 0.9;

    const g = this.ctx.createGain();
    const peak = sprint ? 0.11 : 0.065;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t, Math.random() * 1.5, 0.13);
  }

  playDoorToggle(opening = true) {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 130 : 180, t);
    osc.frequency.exponentialRampToValueAtTime(opening ? 220 : 105, t + 0.22);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.075, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  playSwordSwing() {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1400, t);
    f.frequency.exponentialRampToValueAtTime(340, t + 0.18);
    f.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(t, Math.random() * 1.2, 0.25);
  }

  playHit(heavy = false) {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 120 : 185, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.28 : 0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  playChime(pitch = 523.25) {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;
    [1, 1.25, 1.5].forEach((mult, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = pitch * mult;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.07);
      g.gain.linearRampToValueAtTime(0.09, t + i * 0.07 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.65);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.7);
    });
  }

  playBowDraw() {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.linearRampToValueAtTime(155, t + 0.14);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 340;
    f.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(f); f.connect(g); g.connect(this.masterGain);
    osc.start(t); osc.stop(t + 0.2);
  }

  playBowRelease(power = 1.0) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    // Elastic bowstring twang
    const twang = this.ctx.createOscillator();
    twang.type = 'triangle';
    twang.frequency.setValueAtTime(195 + power * 75, t);
    twang.frequency.exponentialRampToValueAtTime(88, t + 0.19);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.14 + power * 0.1, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    twang.connect(tg); tg.connect(this.masterGain);
    twang.start(t); twang.stop(t + 0.24);
    // Arrow zip whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2400 + power * 1100, t);
    f.frequency.exponentialRampToValueAtTime(620, t + 0.16);
    f.Q.value = 2.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09 + power * 0.07, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    src.connect(f); f.connect(g); g.connect(this.masterGain);
    src.start(t, Math.random() * 0.8, 0.2);
  }

  playFireballCast() {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(420, t);
    f.frequency.exponentialRampToValueAtTime(1600, t + 0.11);
    f.frequency.exponentialRampToValueAtTime(280, t + 0.34);
    f.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    src.connect(f); f.connect(g); g.connect(this.masterGain);
    src.start(t, Math.random() * 0.5, 0.38);
  }

  playExplosion(heavy = false) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 110 : 145, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + (heavy ? 0.55 : 0.34));
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(heavy ? 0.34 : 0.22, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.58 : 0.36));
    osc.connect(og); og.connect(this.masterGain);
    osc.start(t); osc.stop(t + 0.6);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(heavy ? 1100 : 880, t);
    f.frequency.exponentialRampToValueAtTime(120, t + (heavy ? 0.62 : 0.38));
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.24 : 0.16, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.65 : 0.4));
    src.connect(f); f.connect(ng); ng.connect(this.masterGain);
    src.start(t, Math.random() * 0.5, 0.68);
  }

  playAoESlam() {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 0.48);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    osc.connect(g); g.connect(this.masterGain);
    osc.start(t); osc.stop(t + 0.54);
  }
}
