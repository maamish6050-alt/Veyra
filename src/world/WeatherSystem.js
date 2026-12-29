// Dynamic 7-Mode Weather System for VEYRA
// Modes: 'clear' | 'cloudy' | 'light_rain' | 'heavy_rain' | 'thunderstorm' | 'morning_fog' | 'snow'
// Supports 'auto' smooth natural transitions OR instant player selection in Settings.
// Renders:
// - Perspective wind-slanted 3D rain streaks (1 draw call LineSegments!)
// - Animated ground rain splash ripples around the player (1 draw call Points!)
// - Soft drifting snowfall (active in 'snow' OR automatically at high mountain peaks y > 68m!)
// - Dynamic glossy sky-reflecting rain puddles on Greenhollow square, roads & courtyards
// - Thunderstorm double-flash lightning + delayed rolling thunder audio!

import * as THREE from 'three';
import { getTerrainHeight, WATER_LEVEL, TOWN_HEIGHT } from './terrainData.js';
import { clamp, lerp } from '../utils/helpers.js';

export const WEATHER_PRESETS = {
  clear: {
    label: 'Clear Sunny', icon: '☀',
    cloudCover: 0.28, cloudDark: 0.0, sunMult: 1.0, fogMult: 1.0,
    wind: 1.0, rain: 0.0, snow: 0.0, wetnessTarget: 0.0,
    gradeSat: 1.04, gradeContrast: 1.04, gradeTint: [1.02, 1.0, 0.97]
  },
  cloudy: {
    label: 'Overcast', icon: '☁',
    cloudCover: 0.82, cloudDark: 0.34, sunMult: 0.56, fogMult: 1.42,
    wind: 1.35, rain: 0.0, snow: 0.0, wetnessTarget: 0.08,
    gradeSat: 0.88, gradeContrast: 1.01, gradeTint: [0.97, 0.99, 1.03]
  },
  light_rain: {
    label: 'Light Rain', icon: '🌦',
    cloudCover: 0.88, cloudDark: 0.5, sunMult: 0.44, fogMult: 1.85,
    wind: 1.65, rain: 0.48, snow: 0.0, wetnessTarget: 0.65,
    gradeSat: 0.84, gradeContrast: 1.05, gradeTint: [0.94, 0.98, 1.04]
  },
  heavy_rain: {
    label: 'Heavy Rain', icon: '🌧',
    cloudCover: 0.96, cloudDark: 0.68, sunMult: 0.32, fogMult: 2.55,
    wind: 2.25, rain: 0.95, snow: 0.0, wetnessTarget: 1.0,
    gradeSat: 0.78, gradeContrast: 1.08, gradeTint: [0.91, 0.96, 1.05]
  },
  thunderstorm: {
    label: 'Thunderstorm', icon: '⛈',
    cloudCover: 1.0, cloudDark: 0.86, sunMult: 0.22, fogMult: 3.1,
    wind: 3.05, rain: 1.0, snow: 0.0, wetnessTarget: 1.0,
    gradeSat: 0.74, gradeContrast: 1.12, gradeTint: [0.88, 0.94, 1.06]
  },
  morning_fog: {
    label: 'Morning Fog', icon: '🌫',
    cloudCover: 0.66, cloudDark: 0.16, sunMult: 0.68, fogMult: 3.85,
    wind: 0.75, rain: 0.0, snow: 0.0, wetnessTarget: 0.28,
    gradeSat: 0.86, gradeContrast: 0.97, gradeTint: [0.98, 1.0, 1.02]
  },
  snow: {
    label: 'Snowfall', icon: '❄',
    cloudCover: 0.9, cloudDark: 0.28, sunMult: 0.58, fogMult: 2.65,
    wind: 1.45, rain: 0.0, snow: 1.0, wetnessTarget: 0.15,
    gradeSat: 0.8, gradeContrast: 1.02, gradeTint: [0.95, 0.99, 1.07]
  }
};

const AUTO_SEQUENCE = ['clear', 'cloudy', 'morning_fog', 'light_rain', 'heavy_rain', 'thunderstorm', 'clear', 'snow'];

export class WeatherSystem {
  constructor(scene, textures, audio, quality = 'high') {
    this.scene = scene;
    this.audio = audio;
    this.mode = 'auto'; // 'auto' or preset key
    this.activeKey = 'clear';
    this.autoTimer = 75;
    this.autoIdx = 0;

    // Smooth live weather state read by Sky, Water, Terrain, Buildings, Vegetation & ColorGrading!
    this.state = {
      key: 'clear',
      label: 'Clear Sunny',
      icon: '☀',
      cloudCover: 0.28,
      cloudDark: 0.0,
      sunMult: 1.0,
      fogMult: 1.0,
      windStrength: 1.0,
      rainIntensity: 0.0,
      snowIntensity: 0.0,
      wetness: 0.0,
      lightningFlash: 0.0,
      gradeSat: 1.04,
      gradeContrast: 1.04,
      gradeTint: new THREE.Vector3(1.02, 1.0, 0.97)
    };

    this._lightningCooldown = 5.5 + Math.random() * 6.5;
    this._thunderQueue = -1;
    this._thunderPower = 0.8;
    this._uTime = { value: 0 };
    this._uRain = { value: 0 };
    this._uWind = { value: 1 };
    this._uSnow = { value: 0 };
    this._uWetness = { value: 0 };
    this._uSkyHorizon = { value: new THREE.Color('#c8dce8') };
    this._uSunColor = { value: new THREE.Color('#fff2d6') };

    this.group = new THREE.Group();
    this.group.name = 'weather_system';
    scene.add(this.group);

    this._buildRainLines();
    this._buildRainSplashes(textures);
    this._buildSnowPoints(textures);
    this._buildVillagePuddles();
    this.setQuality(quality);
  }

  _buildRainLines() {
    this.maxRainCount = 1200;
    const pos = new Float32Array(this.maxRainCount * 2 * 3);
    const seed = new Float32Array(this.maxRainCount * 2);
    const endFlag = new Float32Array(this.maxRainCount * 2);
    for (let i = 0; i < this.maxRainCount; i++) {
      const rx = (Math.random() - 0.5) * 64;
      const ry = Math.random() * 34;
      const rz = (Math.random() - 0.5) * 64;
      const s = Math.random();
      const b = i * 6;
      pos[b] = rx; pos[b + 1] = ry; pos[b + 2] = rz;
      pos[b + 3] = rx; pos[b + 4] = ry; pos[b + 5] = rz;
      seed[i * 2] = s; seed[i * 2 + 1] = s;
      endFlag[i * 2] = 0.0; endFlag[i * 2 + 1] = 1.0;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.rainGeo.setAttribute('aEnd', new THREE.BufferAttribute(endFlag, 1));

    this.rainMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this._uTime, uRain: this._uRain, uWind: this._uWind },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uTime;
        uniform float uRain;
        uniform float uWind;
        attribute float aSeed;
        attribute float aEnd;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float fallSpeed = 28.0 + uRain * 14.0 + aSeed * 8.0;
          float cycle = mod(p.y - uTime * fallSpeed + aSeed * 34.0, 34.0);
          p.y = cycle - 4.0;
          // Subtle wind slant & drift across sky
          float slant = uWind * 0.45;
          p.x = mod(p.x + uTime * uWind * 2.2 + 32.0, 64.0) - 32.0 - aEnd * slant * 1.4;
          p.y += aEnd * (1.25 + uRain * 0.85);
          p.z -= aEnd * slant * 0.35;
          vAlpha = smoothstep(-4.0, 2.0, p.y) * smoothstep(30.0, 22.0, p.y) * (0.18 + uRain * 0.42);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          gl_FragColor = vec4(0.80, 0.88, 0.96, vAlpha);
        }
      `
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.group.add(this.rainLines);
  }

  _buildRainSplashes(textures) {
    this.maxSplashCount = 160;
    const pos = new Float32Array(this.maxSplashCount * 3);
    const seed = new Float32Array(this.maxSplashCount);
    for (let i = 0; i < this.maxSplashCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
      seed[i] = Math.random();
    }
    this.splashGeo = new THREE.BufferGeometry();
    this.splashGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.splashGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.splashMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this._uTime, uRain: this._uRain, uMap: { value: textures.particleSoft } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uTime;
        uniform float uRain;
        attribute float aSeed;
        varying float vAlpha;
        void main() {
          float c = fract(uTime * 2.4 + aSeed * 9.0);
          vec3 p = position;
          p.y += sin(c * 3.14159) * 0.24;
          vAlpha = sin(c * 3.14159) * uRain * 0.45;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((1.5 + c * 4.5) * 85.0 / max(1.0, -mv.z), 2.0, 18.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(0.86, 0.92, 0.98, t.a * vAlpha);
        }
      `
    });
    this.splashPoints = new THREE.Points(this.splashGeo, this.splashMat);
    this.splashPoints.frustumCulled = false;
    this.splashPoints.visible = false;
    this.group.add(this.splashPoints);
  }

  _buildSnowPoints(textures) {
    this.maxSnowCount = 650;
    const pos = new Float32Array(this.maxSnowCount * 3);
    const seed = new Float32Array(this.maxSnowCount);
    for (let i = 0; i < this.maxSnowCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 62;
      pos[i * 3 + 1] = Math.random() * 28;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 62;
      seed[i] = Math.random();
    }
    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.snowMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this._uTime, uSnow: this._uSnow, uWind: this._uWind, uMap: { value: textures.particleSoft } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uTime;
        uniform float uSnow;
        uniform float uWind;
        attribute float aSeed;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y = mod(p.y - uTime * (1.8 + aSeed * 1.4), 28.0) - 2.0;
          p.x = mod(p.x + sin(uTime * 0.9 + aSeed * 14.0) * 1.8 + uTime * uWind * 0.9 + 31.0, 62.0) - 31.0;
          p.z = mod(p.z + cos(uTime * 0.7 + aSeed * 11.0) * 1.4 + 31.0, 62.0) - 31.0;
          vAlpha = smoothstep(-2.0, 2.0, p.y) * smoothstep(26.0, 20.0, p.y) * uSnow * 0.85;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((1.6 + aSeed * 2.4) * 120.0 / max(1.0, -mv.z), 2.0, 9.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(0.95, 0.98, 1.0, t.a * vAlpha);
        }
      `
    });
    this.snowPoints = new THREE.Points(this.snowGeo, this.snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowPoints.visible = false;
    this.group.add(this.snowPoints);
  }

  _buildVillagePuddles() {
    // Dynamic glossy wet puddles across Greenhollow Square & dirt road aprons!
    const puddleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this._uTime,
        uWetness: this._uWetness,
        uRain: this._uRain,
        uSkyHorizon: this._uSkyHorizon,
        uSunColor: this._uSunColor
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uWetness;
        uniform float uRain;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSunColor;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

        void main() {
          vec2 c = vUv - 0.5;
          float angle = atan(c.y, c.x);
          float wobble = 0.08 * sin(angle * 3.0 + vWorldPos.x * 0.4) + 0.05 * cos(angle * 5.0 + vWorldPos.z * 0.5);
          float r = length(c) * 2.0 + wobble;
          float mask = smoothstep(0.96, 0.42, r) * smoothstep(0.18, 0.65, uWetness);
          if (mask < 0.02) discard;

          // Rain impact concentric ripple rings on puddle surface!
          vec2 g = floor(vWorldPos.xz * 1.4);
          vec2 f = fract(vWorldPos.xz * 1.4) - 0.5;
          float seed = h(g);
          float t = fract(uTime * 1.85 + seed * 7.0);
          float ring = smoothstep(0.06, 0.0, abs(length(f) - t * 0.45)) * (1.0 - t) * uRain;

          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0) * 0.72 + 0.25;
          vec3 col = mix(vec3(0.16, 0.20, 0.22), uSkyHorizon * 0.92 + uSunColor * 0.08, fresnel);
          col += vec3(0.85, 0.92, 0.98) * ring * 0.45;
          gl_FragColor = vec4(col, mask * (0.42 + fresnel * 0.36 + ring * 0.2));
        }
      `
    });

    const puddleSpots = [
      [-6.5, 8.2, 4.2, 3.1], [7.8, 4.5, 3.8, 2.8], [-9.2, -4.5, 3.5, 2.6],
      [6.4, -10.5, 4.0, 2.5], [1.2, 13.8, 3.6, 2.4], [-14.0, 2.5, 3.4, 2.7],
      [-26.0, 0.8, 4.5, 2.9], [-39.0, 30.2, 4.2, 2.8], [18.5, 11.2, 3.6, 2.4],
      [28.5, -1.2, 4.0, 2.6], [-4.2, -16.8, 3.4, 2.2], [11.5, 22.0, 4.2, 2.6]
    ];
    this.puddleGroup = new THREE.Group();
    for (const [px, pz, sx, sz] of puddleSpots) {
      const py = Math.max(TOWN_HEIGHT, getTerrainHeight(px, pz)) + 0.045;
      if (py < WATER_LEVEL + 0.4) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), puddleMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(px, py, pz);
      m.renderOrder = 1;
      this.puddleGroup.add(m);
    }
    this.group.add(this.puddleGroup);
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'auto' && WEATHER_PRESETS[mode]) {
      this.activeKey = mode;
    } else if (mode === 'auto') {
      this.autoTimer = 65;
    }
  }

  setQuality(q) {
    const rCount = q === 'ultra' ? this.maxRainCount : q === 'high' ? 780 : 320;
    const sCount = q === 'ultra' ? this.maxSplashCount : q === 'high' ? 96 : 36;
    const snCount = q === 'ultra' ? this.maxSnowCount : q === 'high' ? 420 : 180;
    this.rainGeo.setDrawRange(0, rCount * 2);
    this.splashGeo.setDrawRange(0, sCount);
    this.snowGeo.setDrawRange(0, snCount);
    this.puddleGroup.visible = q !== 'low';
  }

  update(dt, time, focusPos, skyState, inInterior = false) {
    this._uTime.value = time;

    if (this.mode === 'auto') {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        this.autoIdx = (this.autoIdx + 1) % AUTO_SEQUENCE.length;
        this.activeKey = AUTO_SEQUENCE[this.autoIdx];
        this.autoTimer = 85 + Math.random() * 45;
      }
    } else if (WEATHER_PRESETS[this.mode]) {
      this.activeKey = this.mode;
    }

    const target = WEATHER_PRESETS[this.activeKey] || WEATHER_PRESETS.clear;
    const k = 1 - Math.exp(-0.55 * dt); // Smooth organic weather morphing!
    const wk = 1 - Math.exp(-(target.wetnessTarget > this.state.wetness ? 0.14 : 0.045) * dt); // Wet fast, dry naturally!

    // High mountain peaks naturally pick up light alpine snowfall
    const alpineSnow = clamp((focusPos.y - 68) / 36, 0, 1) * 0.72;
    const snowGoal = Math.max(target.snow, alpineSnow);

    this.state.key = this.activeKey;
    this.state.label = target.label;
    this.state.icon = target.icon;
    this.state.cloudCover = lerp(this.state.cloudCover, target.cloudCover, k);
    this.state.cloudDark = lerp(this.state.cloudDark, target.cloudDark, k);
    this.state.sunMult = lerp(this.state.sunMult, target.sunMult, k);
    this.state.fogMult = lerp(this.state.fogMult, target.fogMult, k);
    this.state.windStrength = lerp(this.state.windStrength, target.wind, k);
    this.state.rainIntensity = lerp(this.state.rainIntensity, target.rain, k);
    this.state.snowIntensity = lerp(this.state.snowIntensity, snowGoal, k);
    this.state.wetness = lerp(this.state.wetness, target.wetnessTarget, wk);
    this.state.gradeSat = lerp(this.state.gradeSat, target.gradeSat, k);
    this.state.gradeContrast = lerp(this.state.gradeContrast, target.gradeContrast, k);
    this.state.gradeTint.x = lerp(this.state.gradeTint.x, target.gradeTint[0], k);
    this.state.gradeTint.y = lerp(this.state.gradeTint.y, target.gradeTint[1], k);
    this.state.gradeTint.z = lerp(this.state.gradeTint.z, target.gradeTint[2], k);

    // Thunderstorm Lightning & Delayed Thunder!
    if (this.state.lightningFlash > 0) {
      this.state.lightningFlash = Math.max(0, this.state.lightningFlash - dt * 3.8);
    }
    if (this.activeKey === 'thunderstorm' && this.state.rainIntensity > 0.45) {
      this._lightningCooldown -= dt;
      if (this._lightningCooldown <= 0) {
        this._lightningCooldown = 5.5 + Math.random() * 8.5;
        this._thunderPower = 0.65 + Math.random() * 0.35;
        this.state.lightningFlash = 1.0;
        this._thunderQueue = 0.35 + Math.random() * 1.1; // Speed-of-sound delay!
      }
    }
    if (this._thunderQueue >= 0) {
      this._thunderQueue -= dt;
      if (this._thunderQueue < 0) {
        if (this.audio && this.audio.playThunder) this.audio.playThunder(this._thunderPower);
      }
    }

    // Update GPU particle uniforms
    this._uRain.value = inInterior ? 0.0 : this.state.rainIntensity;
    this._uSnow.value = inInterior ? 0.0 : this.state.snowIntensity;
    this._uWind.value = this.state.windStrength;
    this._uWetness.value = this.state.wetness;
    if (skyState) {
      this._uSkyHorizon.value.copy(skyState.horizonColor);
      this._uSunColor.value.copy(skyState.sunColor);
    }

    this.rainLines.visible = !inInterior && this.state.rainIntensity > 0.03;
    this.splashPoints.visible = !inInterior && this.state.rainIntensity > 0.12;
    this.snowPoints.visible = !inInterior && this.state.snowIntensity > 0.03;

    if (this.rainLines.visible) this.rainLines.position.set(focusPos.x, focusPos.y + 4, focusPos.z);
    if (this.snowPoints.visible) this.snowPoints.position.set(focusPos.x, focusPos.y + 4, focusPos.z);
    if (this.splashPoints.visible) {
      const gy = getTerrainHeight(focusPos.x, focusPos.z);
      this.splashPoints.position.set(focusPos.x, Math.max(gy, focusPos.y - 0.15) + 0.08, focusPos.z);
    }
  }
}
