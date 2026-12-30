// Frame-time Stability Tracker & Adaptive Quality / LOD Controller
// Monitors smoothed FPS, frame-time spikes, and dynamically adjusts pixel ratio,
// vegetation LOD thresholds, and post-processing only when sustained load demands it.

import { clamp } from '../utils/helpers.js';

export class PerformanceMonitor {
  constructor() {
    this.emaDt = 1 / 60;
    this.fps = 60;
    this.frameMs = 16.6;
    this.worstMs = 16.6;
    this.history = new Float32Array(90);
    this.histIdx = 0;
    this.histFilled = false;

    this.adaptiveEnabled = true;
    this.adaptTimer = 0;
    this.lowStreak = 0;
    this.highStreak = 0;
    this.scaleLevel = 1.0; // 1.0 = full quality, drops smoothly down to 0.55 under load
    this.currentPR = 1.0;
    this.minPR = 0.72;
    this.maxPR = 1.5;
  }

  setBaseQuality(q, dpr = window.devicePixelRatio || 1) {
    if (q === 'ultra') {
      this.maxPR = Math.min(dpr, 1.35);
      this.minPR = 0.85;
      this.scaleLevel = 1.0;
    } else if (q === 'high') {
      this.maxPR = Math.min(dpr, 1.0);
      this.minPR = 0.72;
      this.scaleLevel = 0.92;
    } else {
      this.maxPR = 0.78;
      this.minPR = 0.58;
      this.scaleLevel = 0.58;
    }
    this.currentPR = this.maxPR;
    this.lowStreak = 0;
    this.highStreak = 0;
  }

  recordFrame(rawDtMs) {
    const dtMs = clamp(rawDtMs, 1, 250);
    this.history[this.histIdx] = dtMs;
    this.histIdx = (this.histIdx + 1) % this.history.length;
    if (this.histIdx === 0) this.histFilled = true;

    this.emaDt = this.emaDt * 0.92 + (dtMs / 1000) * 0.08;
    this.frameMs = this.emaDt * 1000;
    this.fps = clamp(1 / Math.max(0.001, this.emaDt), 1, 240);

    const len = this.histFilled ? this.history.length : this.histIdx;
    let worst = 0;
    for (let i = 0; i < len; i++) {
      if (this.history[i] > worst) worst = this.history[i];
    }
    this.worstMs = worst;
  }

  // Returns { changed, pixelRatio, scaleLevel } when adaptive scaler adjusts
  updateAdaptive(dt, isPlaying) {
    if (!this.adaptiveEnabled || !isPlaying) return { changed: false };
    this.adaptTimer += dt;
    if (this.adaptTimer < 0.9) return { changed: false };
    this.adaptTimer = 0;

    if (this.fps < 48) {
      this.lowStreak += 1;
      this.highStreak = 0;
      const needStreak = this.fps < 32 ? 1 : 2;
      if (this.lowStreak >= needStreak && (this.scaleLevel > 0.56 || this.currentPR > this.minPR + 0.02)) {
        this.lowStreak = 0;
        const drop = this.fps < 32 ? 0.16 : 0.09;
        this.scaleLevel = clamp(this.scaleLevel - drop, 0.55, 1.0);
        this.currentPR = clamp(this.currentPR - (this.fps < 32 ? 0.16 : 0.1), this.minPR, this.maxPR);
        return { changed: true, pixelRatio: this.currentPR, scaleLevel: this.scaleLevel };
      }
    } else if (this.fps > 57) {
      this.highStreak += 1;
      this.lowStreak = 0;
      if (this.highStreak >= 5 && (this.scaleLevel < 0.99 || this.currentPR < this.maxPR - 0.02)) {
        this.highStreak = 0;
        this.scaleLevel = clamp(this.scaleLevel + 0.07, 0.55, 1.0);
        this.currentPR = clamp(this.currentPR + 0.08, this.minPR, this.maxPR);
        return { changed: true, pixelRatio: this.currentPR, scaleLevel: this.scaleLevel };
      }
    } else {
      this.lowStreak = Math.max(0, this.lowStreak - 1);
      this.highStreak = Math.max(0, this.highStreak - 1);
    }
    return { changed: false };
  }

  getSummary() {
    return {
      fps: Math.round(this.fps),
      frameMs: +this.frameMs.toFixed(1),
      worstMs: +this.worstMs.toFixed(1),
      pixelRatio: +this.currentPR.toFixed(2),
      scaleLevel: +this.scaleLevel.toFixed(2)
    };
  }
}
