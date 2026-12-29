// Sky Dome, Volumetric Clouds, Dynamic Day/Night Cycle, Leak-Free PMREM Reflections,
// Single-Draw-Call Valley Mist, God-Rays, Ambient Motes (LOD-scalable), and Soaring Birds!

import * as THREE from 'three';
import { LOCATIONS, WATER_LEVEL, getTerrainHeight } from './terrainData.js';
import { clamp, lerp } from '../utils/helpers.js';

const KEYFRAMES = {
  night: {
    zenith: '#081226', horizon: '#162544', fog: '#111d36', sunColor: '#98bcff',
    sunInt: 0.68, hemiSky: '#2e4a7c', hemiGround: '#101622', hemiInt: 0.36,
    fogDensity: 0.00028, exposure: 0.96, stars: 1.0, lanternGlow: 1.0, dayFactor: 0.08
  },
  morning: {
    zenith: '#4c7fb8', horizon: '#dfdcd0', fog: '#c6d1d8', sunColor: '#ffdfc0',
    sunInt: 2.35, hemiSky: '#b7cee2', hemiGround: '#4c573c', hemiInt: 0.95,
    fogDensity: 0.00026, exposure: 1.05, stars: 0.0, lanternGlow: 0.35, dayFactor: 0.85
  },
  day: {
    zenith: '#3c77b8', horizon: '#c9dce8', fog: '#b5cbd9', sunColor: '#fff4de',
    sunInt: 2.95, hemiSky: '#c4def2', hemiGround: '#546140', hemiInt: 0.98,
    fogDensity: 0.00022, exposure: 1.02, stars: 0.0, lanternGlow: 0.0, dayFactor: 1.0
  },
  sunset: {
    zenith: '#273f78', horizon: '#ec8f52', fog: '#c07450', sunColor: '#ffa858',
    sunInt: 2.85, hemiSky: '#e89668', hemiGround: '#32241c', hemiInt: 0.64,
    fogDensity: 0.00025, exposure: 1.05, stars: 0.18, lanternGlow: 0.85, dayFactor: 0.55
  }
};

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _white = new THREE.Color('#ffffff');
const _evenCol = new THREE.Color('#8cf8e8');
const _dayCol = new THREE.Color('#fff0b2');

function lerpHex(hexA, hexB, t, out) {
  _cA.set(hexA);
  _cB.set(hexB);
  out.copy(_cA).lerp(_cB, t);
  return out;
}

export function createSkyAndAtmosphere(scene, renderer, textures) {
  const group = new THREE.Group();
  group.name = 'sky_atmosphere';
  scene.add(group);

  const skyUniforms = {
    uZenith: { value: new THREE.Color(KEYFRAMES.morning.zenith) },
    uHorizon: { value: new THREE.Color(KEYFRAMES.morning.horizon) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.5, 0.4).normalize() },
    uSunColor: { value: new THREE.Color('#fff2d6') },
    uTime: { value: 0 },
    uCloudTint: { value: new THREE.Color('#f7f4ee') },
    uCloudCover: { value: 0.28 },
    uCloudDark: { value: 0.0 },
    uLightning: { value: 0.0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudTint;
      uniform float uTime;
      uniform float uCloudCover;
      uniform float uCloudDark;
      uniform float uLightning;
      varying vec3 vDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.06; a *= 0.5; }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        // Natural Rayleigh sky dome gradient with warm atmospheric horizon band
        vec3 skyGrad = mix(uHorizon, uZenith, pow(h, 0.48));
        float horizonBand = pow(1.0 - h, 5.0) * 0.24;
        vec3 col = mix(skyGrad, uHorizon * 1.1 + uSunColor * 0.14, horizonBand);

        // Realistic Mie sun glow, aureole & crisp disk
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 6.0) * 0.22;
        col += uSunColor * pow(sunAmt, 42.0) * 0.36;
        col += uSunColor * pow(sunAmt, 220.0) * 0.85;
        col += uSunColor * smoothstep(0.9988, 0.9997, sunAmt) * 2.4;

        // --- 3-LAYER REALISTIC VOLUMETRIC-STYLE DRIFTING CLOUDS ---
        if (d.y > 0.015) {
          vec2 p = d.xz / (d.y + 0.17);
          float horizonFade = smoothstep(0.015, 0.20, d.y);

          // Layer 1: High feathery cirrus ice streaks
          vec2 cirUv = p * vec2(0.75, 2.2) + vec2(uTime * 0.0045, uTime * 0.0018);
          float cir = fbm(cirUv * 1.6) * fbm(cirUv * 3.1 + 4.2);
          float cirMask = smoothstep(0.18, 0.56, cir) * horizonFade * 0.42;
          vec3 cirCol = mix(uCloudTint, uSunColor * 0.95 + vec3(0.2), pow(sunAmt, 4.0) * 0.45);
          col = mix(col, cirCol, cirMask);

          // Layer 2: Distant softer mid-altitude fair-weather puffs (parallax!)
          vec2 midUv = p * 1.12 + vec2(-uTime * 0.0055, uTime * 0.0038) + vec2(11.3, 7.1);
          float mBase = fbm(midUv);
          float mDetail = fbm(midUv * 2.4 + 2.7);
          float mDensity = smoothstep(0.47, 0.78, mBase * 0.74 + mDetail * 0.26);
          vec3 mLight = mix(uHorizon * 0.88 + uZenith * 0.1, uCloudTint * 1.06 + uSunColor * 0.16 * pow(sunAmt, 3.0), smoothstep(0.35, 0.82, mBase));
          col = mix(col, mLight, mDensity * horizonFade * 0.48);

          // Layer 3: Hero sunlit billowy cumulus banks with shadowed undersides & silver lining!
          vec2 cuUv = p * 1.38 + vec2(uTime * 0.0095, uTime * 0.0042);
          float cuShape = fbm(cuUv);
          float cuBillow = fbm(cuUv * 2.35 - vec2(uTime * 0.003, -uTime * 0.002));
          float cuRaw = cuShape * 0.68 + cuBillow * 0.36;
          // Weather-driven dynamic cloud density (clear airy -> dense overcast -> dark storm ceiling!)
          float coverShift = mix(0.52, 0.22, clamp(uCloudCover, 0.0, 1.0));
          float cuMask = smoothstep(coverShift, coverShift + 0.26, cuRaw);
          if (cuMask > 0.01) {
            vec2 sunStep = normalize(uSunDir.xz + vec2(0.0001)) * 0.085;
            float cuSunSample = fbm(cuUv + sunStep) * 0.68 + fbm((cuUv + sunStep) * 2.35) * 0.36;
            float selfShadow = clamp((cuRaw - cuSunSample) * 2.6 + 0.52, 0.0, 1.0);
            float crestLight = smoothstep(0.42, 0.86, cuRaw) * 0.42 + selfShadow * 0.58;
            float silverLining = pow(sunAmt, 6.0) * (1.0 - cuMask * 0.55) * 0.55 * (1.0 - uCloudDark * 0.8);

            vec3 stormSlate = vec3(0.16, 0.19, 0.24);
            vec3 shadowCol = mix(mix(uZenith * 0.62 + uHorizon * 0.35, uHorizon * 0.86, 0.45), stormSlate, uCloudDark * 0.85);
            vec3 litCol = mix(uCloudTint * 1.08 + uSunColor * (0.24 * pow(sunAmt, 2.0) + silverLining), vec3(0.36, 0.41, 0.47), uCloudDark * 0.72);
            litCol += vec3(0.85, 0.92, 1.0) * uLightning * 0.95;
            vec3 cuCol = mix(shadowCol, litCol, clamp(crestLight, 0.0, 1.0));
            cuCol = mix(uHorizon, cuCol, smoothstep(0.02, 0.34, d.y));
            col = mix(col, cuCol, cuMask * horizonFade * mix(0.86, 0.98, uCloudCover));
          }
          // Brief ambient sky flash during lightning!
          col += vec3(0.45, 0.55, 0.72) * uLightning * 0.55;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(3900, 28, 18), skyMat);
  skyDome.frustumCulled = false;
  group.add(skyDome);

  // Starfield
  const starCount = 650;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.15 + Math.random() * 0.85);
    const r = 3550;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#e8f0ff', size: 2.2, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeom, starMat);
  group.add(stars);

  // Directional Sun Light + shadow frustum
  const sunLight = new THREE.DirectionalLight('#fff2d6', 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 300;
  const sd = 62;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight('#c4def2', '#52603d', 0.92);
  scene.add(hemiLight);

  const fillLight = new THREE.DirectionalLight('#9dc2e6', 0.42);
  fillLight.position.set(-100, 70, -90);
  scene.add(fillLight);

  const fog = new THREE.FogExp2(KEYFRAMES.morning.fog, KEYFRAMES.morning.fogDensity);
  scene.fog = fog;

  // Reusable leak-free PMREM environment baking scene! (Previously leaked Scene + SphereGeometry every bake!)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSphereGeo = new THREE.SphereGeometry(20, 14, 10);
  const envSphere = new THREE.Mesh(envSphereGeo, skyMat);
  envScene.add(envSphere);
  let envRT = null;

  const bakeSkyEnv = () => {
    const nextRT = pmrem.fromScene(envScene, 0.04);
    const prev = envRT;
    envRT = nextRT;
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    if (prev) prev.dispose();
  };
  bakeSkyEnv();

  // Valley mist as ONE single draw call across the 10× alpine basin (places 1-4!)
  const mistSpots = [
    [-65, -310, 145], [85, -420, 165], [-125, -480, 140],
    [430, 390, 120], [495, 430, 110], [-360, 340, 130],
    [260, -510, 155], [-420, -280, 140], [-60, 580, 135], [660, -40, 125]
  ];
  const vmPos = new Float32Array(mistSpots.length * 3);
  const vmSize = new Float32Array(mistSpots.length);
  const vmPhase = new Float32Array(mistSpots.length);
  mistSpots.forEach(([mx, mz, scale], i) => {
    vmPos[i * 3] = mx;
    vmPos[i * 3 + 1] = Math.max(WATER_LEVEL + 4, getTerrainHeight(mx, mz) + 4.5);
    vmPos[i * 3 + 2] = mz;
    vmSize[i] = scale;
    vmPhase[i] = Math.random() * Math.PI * 2;
  });
  const vmGeo = new THREE.BufferGeometry();
  vmGeo.setAttribute('position', new THREE.BufferAttribute(vmPos, 3));
  vmGeo.setAttribute('aSize', new THREE.BufferAttribute(vmSize, 1));
  vmGeo.setAttribute('aPhase', new THREE.BufferAttribute(vmPhase, 1));
  const vmMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: skyUniforms.uTime,
      uMap: { value: textures.particleSoft },
      uOpacity: { value: 0.14 },
      uColor: { value: new THREE.Color('#cfd8dc') }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      attribute float aSize;
      attribute float aPhase;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.12 + aPhase) * 8.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * 290.0 / max(1.0, -mv.z), 8.0, 260.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uOpacity;
      uniform vec3 uColor;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(uColor, t.a * uOpacity);
      }
    `
  });
  const valleyMistPoints = new THREE.Points(vmGeo, vmMat);
  valleyMistPoints.frustumCulled = false;
  group.add(valleyMistPoints);

  // Volumetric-style god-ray shafts
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#ffefc4',
    transparent: true,
    opacity: 0.065,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const godRays = [];
  const rayCoords = [
    [LOCATIONS.sunkenRuins.x - 10, LOCATIONS.sunkenRuins.z - 8, 6.5, 44],
    [LOCATIONS.sunkenRuins.x + 8, LOCATIONS.sunkenRuins.z + 6, 5.5, 40],
    [-68, -505, 16.0, 92],
    [-12, -510, 14.0, 90],
    [95, -490, 15.0, 88]
  ];
  for (const [rx, rz, rad, len] of rayCoords) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.35, rad, len, 8, 1, true), rayMat);
    m.position.set(rx, getTerrainHeight(rx, rz) + len * 0.36, rz);
    m.rotation.z = -0.34;
    m.rotation.x = 0.22;
    group.add(m);
    godRays.push(m);
  }

  // Ambient floating pollen / fireflies (LOD drawRange scaled by quality!)
  const moteCount = 220;
  const motePos = new Float32Array(moteCount * 3);
  const moteOffset = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    moteOffset[i * 3] = (Math.random() - 0.5) * 60;
    moteOffset[i * 3 + 1] = 0.5 + Math.random() * 14;
    moteOffset[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  const moteGeom = new THREE.BufferGeometry();
  moteGeom.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: textures.particleSoft,
    color: '#fff2b0',
    size: 0.42,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const motes = new THREE.Points(moteGeom, moteMat);
  motes.frustumCulled = false;
  group.add(motes);
  let activeMoteCount = moteCount;

  // Soaring valley hawks
  const birds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: '#1d2226', side: THREE.DoubleSide });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, 0, 0.25, 0, 0, -0.25, 1.35, 0.08, -0.05]), 3)
  );
  for (let i = 0; i < 12; i++) {
    const bird = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.scale.x = -1;
    bird.add(lw, rw);
    group.add(bird);
    birds.push({
      grp: bird, lw, rw,
      cx: (Math.random() - 0.5) * 140,
      cz: (Math.random() - 0.5) * 140 - 30,
      radius: 28 + Math.random() * 44,
      alt: 42 + Math.random() * 34,
      speed: 0.14 + Math.random() * 0.12,
      phase: Math.random() * Math.PI * 2,
      flapPhase: Math.random() * Math.PI * 2
    });
  }

  const state = {
    sunDir: new THREE.Vector3(0.45, 0.65, 0.45).normalize(),
    sunColor: new THREE.Color('#fff2d6'),
    zenithColor: new THREE.Color(KEYFRAMES.morning.zenith),
    horizonColor: new THREE.Color(KEYFRAMES.morning.horizon),
    fogColor: new THREE.Color(KEYFRAMES.morning.fog),
    fogDensity: KEYFRAMES.morning.fogDensity,
    lanternGlow: 0.2,
    dayFactor: 0.9
  };

  let lastEnvBakeHour = -99;

  let moteFrame = 0;
  function applyTimeOfDay(hour24, time, focusPos, weather = null, inInterior = false) {
    const sunAngle = ((hour24 - 6) / 14) * Math.PI;
    const elev = Math.sin(sunAngle);
    state.sunDir.set(Math.cos(sunAngle) * 0.85, Math.max(0.08, elev * 0.88), 0.52).normalize();
    skyUniforms.uSunDir.value.copy(state.sunDir);
    skyUniforms.uTime.value = time;

    const wCover = weather ? weather.cloudCover : 0.28;
    const wDark = weather ? weather.cloudDark : 0.0;
    const wSun = weather ? weather.sunMult : 1.0;
    const wFog = weather ? weather.fogMult : 1.0;
    const wFlash = weather ? weather.lightningFlash : 0.0;
    const indoorMult = inInterior ? 0.56 : 1.0;

    skyUniforms.uCloudCover.value = wCover;
    skyUniforms.uCloudDark.value = wDark;
    skyUniforms.uLightning.value = wFlash;

    let kfA = KEYFRAMES.night, kfB = KEYFRAMES.night, t = 0;
    if (hour24 >= 5.5 && hour24 < 9.0) { kfA = KEYFRAMES.night; kfB = KEYFRAMES.morning; t = (hour24 - 5.5) / 3.5; }
    else if (hour24 >= 9.0 && hour24 < 12.5) { kfA = KEYFRAMES.morning; kfB = KEYFRAMES.day; t = (hour24 - 9.0) / 3.5; }
    else if (hour24 >= 12.5 && hour24 < 17.5) { kfA = KEYFRAMES.day; kfB = KEYFRAMES.day; t = 0; }
    else if (hour24 >= 17.5 && hour24 < 20.2) { kfA = KEYFRAMES.day; kfB = KEYFRAMES.sunset; t = (hour24 - 17.5) / 2.7; }
    else if (hour24 >= 20.2 && hour24 < 22.0) { kfA = KEYFRAMES.sunset; kfB = KEYFRAMES.night; t = (hour24 - 20.2) / 1.8; }

    lerpHex(kfA.zenith, kfB.zenith, t, state.zenithColor);
    lerpHex(kfA.horizon, kfB.horizon, t, state.horizonColor);
    lerpHex(kfA.fog, kfB.fog, t, state.fogColor);
    lerpHex(kfA.sunColor, kfB.sunColor, t, state.sunColor);

    // Cool overcast/storm atmospheric darkening
    if (wDark > 0.01) {
      _cA.set('#2c3642');
      state.zenithColor.lerp(_cA, wDark * 0.65);
      _cB.set('#5a6773');
      state.horizonColor.lerp(_cB, wDark * 0.58);
      state.fogColor.lerp(_cB, wDark * 0.62);
    }

    skyUniforms.uZenith.value.copy(state.zenithColor);
    skyUniforms.uHorizon.value.copy(state.horizonColor);
    skyUniforms.uSunColor.value.copy(state.sunColor);
    skyUniforms.uCloudTint.value.copy(state.horizonColor).lerp(_white, lerp(kfA.dayFactor, kfB.dayFactor, t) * 0.72);

    sunLight.color.copy(state.sunColor);
    sunLight.intensity = lerp(kfA.sunInt, kfB.sunInt, t) * wSun * indoorMult + wFlash * 3.8;
    hemiLight.color.copy(lerpHex(kfA.hemiSky, kfB.hemiSky, t, _cA));
    hemiLight.groundColor.copy(lerpHex(kfA.hemiGround, kfB.hemiGround, t, _cB));
    hemiLight.intensity = lerp(kfA.hemiInt, kfB.hemiInt, t) * (1.0 - wDark * 0.25) * (inInterior ? 0.58 : 1.0) + wFlash * 1.1;

    // Scale back-fill & IBL environment intensity with daylight so evening/night mountains keep rich color & contrast (never flat grey!)
    const kfDay = lerp(kfA.dayFactor, kfB.dayFactor, t);
    fillLight.intensity = lerp(0.08, 0.42, kfDay) * (1.0 - wDark * 0.3);
    fillLight.color.copy(lerpHex('#35568f', '#9dc2e6', kfDay, _cA));
    scene.environmentIntensity = lerp(0.24, 0.65, kfDay) * (1.0 - wDark * 0.2);

    // Cap max fog density so even Morning Fog / Thunderstorm keep distant alpine peak silhouettes visible!
    state.fogDensity = Math.min(lerp(kfA.fogDensity, kfB.fogDensity, t) * wFog, 0.00048);
    fog.color.copy(state.fogColor);
    fog.density = state.fogDensity;

    state.lanternGlow = clamp(lerp(kfA.lanternGlow, kfB.lanternGlow, t) + wDark * 0.65, 0, 1);
    state.dayFactor = kfDay * (1.0 - wDark * 0.45);
    renderer.toneMappingExposure = lerp(kfA.exposure, kfB.exposure, t) * (inInterior ? 0.96 : 1.0);

    const starOp = lerp(kfA.stars, kfB.stars, t) * (1.0 - wCover * 0.85) * (0.85 + Math.sin(time * 2.1) * 0.12);
    stars.visible = starOp > 0.01;
    if (stars.visible) starMat.opacity = starOp;

    const rayOp = clamp(state.dayFactor * 0.085 * wSun * (1.0 - wDark), 0.0, 0.085);
    rayMat.opacity = rayOp;
    vmMat.uniforms.uColor.value.copy(state.fogColor);
    vmMat.uniforms.uOpacity.value = clamp(lerp(0.03, 0.11, state.dayFactor) * (0.75 + wFog * 0.25), 0.025, 0.19);

    // Texel-snapped shadow frustum
    const snap = 4.0;
    const tx = Math.round(focusPos.x / snap) * snap;
    const tz = Math.round(focusPos.z / snap) * snap;
    sunLight.target.position.set(tx, focusPos.y, tz);
    sunLight.position.set(
      tx + state.sunDir.x * 165,
      focusPos.y + Math.max(45, state.sunDir.y * 165),
      tz + state.sunDir.z * 165
    );
    sunLight.target.updateMatrixWorld();

    skyDome.position.copy(focusPos);
    stars.position.copy(focusPos);

    if (Math.abs(hour24 - lastEnvBakeHour) > 0.75) {
      lastEnvBakeHour = hour24;
      bakeSkyEnv();
    }

    // Update ambient motes every 2nd frame (reduces CPU buffer uploads!)
    if (activeMoteCount > 0) {
      motes.visible = true;
      if ((moteFrame++ & 1) === 0) {
        const isEvening = state.dayFactor < 0.55;
        moteMat.color.copy(isEvening ? _evenCol : _dayCol);
        moteMat.opacity = isEvening ? 0.78 : 0.42;
        const mp = moteGeom.attributes.position.array;
        for (let i = 0; i < activeMoteCount; i++) {
          const ox = moteOffset[i * 3], oy = moteOffset[i * 3 + 1], oz = moteOffset[i * 3 + 2];
          mp[i * 3] = focusPos.x + ox + Math.sin(time * 0.55 + i) * 1.4;
          mp[i * 3 + 1] = focusPos.y + oy + Math.cos(time * 0.4 + i * 1.3) * 0.8;
          mp[i * 3 + 2] = focusPos.z + oz + Math.sin(time * 0.48 + i * 0.7) * 1.4;
        }
        moteGeom.attributes.position.needsUpdate = true;
      }
    } else {
      motes.visible = false;
    }

    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const a = time * b.speed + b.phase;
      b.grp.position.set(b.cx + Math.cos(a) * b.radius, b.alt + Math.sin(time * 0.3 + b.phase) * 4.0, b.cz + Math.sin(a) * b.radius);
      b.grp.rotation.y = -a;
      const flap = Math.sin(time * 3.8 + b.flapPhase) * 0.38;
      b.lw.rotation.z = flap;
      b.rw.rotation.z = -flap;
    }

    for (let i = 0; i < godRays.length; i++) {
      godRays[i].visible = rayOp > 0.015;
      if (godRays[i].visible) godRays[i].rotation.z = -0.34 + Math.sin(time * 0.25 + i) * 0.03;
    }
  }

  // Also adjust the player spawn yaw & slight crisp ambient boost + map height clamp
  // Make sure fog density matches 10x scale across Water.js (already reads uniforms.uFogDensity!)
  function setQuality(q) {
    const mapSize = q === 'ultra' ? 2048 : q === 'high' ? 1024 : 512;
    const dist = q === 'ultra' ? 88 : q === 'high' ? 62 : 36;
    sunLight.shadow.camera.left = -dist;
    sunLight.shadow.camera.right = dist;
    sunLight.shadow.camera.top = dist;
    sunLight.shadow.camera.bottom = -dist;
    sunLight.shadow.camera.updateProjectionMatrix();
    if (sunLight.shadow.mapSize.x !== mapSize) {
      sunLight.shadow.mapSize.set(mapSize, mapSize);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
    sunLight.castShadow = q !== 'low';
    activeMoteCount = q === 'ultra' ? moteCount : q === 'high' ? moteCount : q === 'medium' ? 120 : 0;
    moteGeom.setDrawRange(0, activeMoteCount);
  }

  function dispose() {
    if (envRT) envRT.dispose();
    envSphereGeo.dispose();
    pmrem.dispose();
  }

  return { group, state, sunLight, hemiLight, update: applyTimeOfDay, setQuality, dispose };
}
