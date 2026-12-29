// Smart Zero-Hitch PointLight Pool Manager
// Forward WebGL shaders recompile if light counts change, and >10 real PointLights tank FPS.
// This pool maintains a fixed small set of real THREE.PointLights and seamlessly assigns them
// every frame to the closest lit lamps, fireplaces, furnace, cavern glow, and monoliths!

import * as THREE from 'three';

export class LightPoolManager {
  constructor(scene, maxLights = 6) {
    this.scene = scene;
    this.sources = []; // { position: THREE.Vector3, color: THREE.Color, baseIntensity, distance, decay, group, flickerPhase, currentMult }
    this.pool = [];
    this.maxActive = maxLights;

    // Pre-allocate fixed 4-light pool (never changes shader defines during gameplay, much faster forward PBR!)
    for (let i = 0; i < 4; i++) {
      const pt = new THREE.PointLight('#ffbd69', 0, 14, 1.5);
      pt.castShadow = false;
      pt.position.set(0, -999, 0);
      this.scene.add(pt);
      this.pool.push(pt);
    }
    this._ranked = [];
  }

  registerSource({ position, color = '#ffbd69', intensity = 4.0, distance = 12, decay = 1.5, kind = 'lantern', flickerPhase = 0 }) {
    const src = {
      position: position.clone(),
      color: new THREE.Color(color),
      baseIntensity: intensity,
      distance,
      decay,
      kind, // 'lantern' | 'fire' | 'crystal' | 'rune'
      flickerPhase,
      dynamicIntensity: intensity,
      enabled: true
    };
    this.sources.push(src);
    return src;
  }

  setMaxActive(n) {
    this.maxActive = Math.max(0, Math.min(this.pool.length, n));
  }

  update(cameraPos, time, lanternGlow = 0.5) {
    // Score only nearby sources (avoid sorting/allocating heavily)
    const ranked = this._ranked;
    ranked.length = 0;
    const maxConsiderSq = 85 * 85;

    for (let i = 0; i < this.sources.length; i++) {
      const s = this.sources[i];
      if (!s.enabled) continue;
      const dSq = cameraPos.distanceToSquared(s.position);
      if (dSq > maxConsiderSq) continue;

      let mult = 1.0;
      if (s.kind === 'lantern') {
        mult = 0.16 + lanternGlow * 1.45;
      } else if (s.kind === 'fire') {
        mult = 0.86 + Math.sin(time * 11 + s.flickerPhase) * 0.11 + Math.cos(time * 17 + s.flickerPhase) * 0.07;
      } else if (s.kind === 'crystal') {
        mult = 0.82 + Math.sin(time * 1.9 + s.flickerPhase) * 0.18;
      } else if (s.kind === 'rune') {
        mult = s.dynamicIntensity;
      }

      const effInt = s.kind === 'rune' ? s.dynamicIntensity : s.baseIntensity * mult;
      if (effInt < 0.08) continue;

      // Distance attenuation score so brighter close lights always win pool slots
      const score = effInt / (1.0 + dSq * 0.015);
      ranked.push({ src: s, dSq, effInt, score });
    }

    if (ranked.length > this.maxActive) {
      ranked.sort((a, b) => b.score - a.score);
    }

    const activeCount = Math.min(this.maxActive, ranked.length);
    for (let i = 0; i < this.pool.length; i++) {
      const pt = this.pool[i];
      if (i < activeCount) {
        const entry = ranked[i];
        const fade = Math.max(0, 1 - Math.sqrt(entry.dSq) / 78);
        pt.position.copy(entry.src.position);
        pt.color.copy(entry.src.color);
        pt.distance = entry.src.distance;
        pt.decay = entry.src.decay;
        pt.intensity = entry.effInt * Math.min(1, fade * 1.5);
      } else {
        pt.intensity = 0;
      }
    }
    return activeCount;
  }

  getActiveCount() {
    let n = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].intensity > 0.05) n++;
    }
    return n;
  }
}
