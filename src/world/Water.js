// Animated Reflective Water System (Optimized Single-Draw-Call Waterfall Mist!)
// - Crystal River & Lake Silvermere (custom GLSL Fresnel shader with dual scrolling normals & shore foam)
// - Twin Falls towering cascading waterfall chutes + ONE single GPU Points shader for all plunge-pool mist
// - Crystal Cavern underground luminous pool

import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import {
  WATER_LEVEL,
  WATERFALLS,
  LOCATIONS,
  getTerrainHeight,
  getRiverX,
  getRiverHalfWidth,
  getLakeDistance
} from './terrainData.js';

export function createWaterSystem(textures) {
  const group = new THREE.Group();
  group.name = 'water_system';

  const uniforms = {
    uTime: { value: 0 },
    uNormalMap: { value: textures.waterNormal },
    uSunDir: { value: new THREE.Vector3(0.5, 0.72, 0.45).normalize() },
    uSunColor: { value: new THREE.Color('#fff2d6') },
    uSkyZenith: { value: new THREE.Color('#4c85bf') },
    uSkyHorizon: { value: new THREE.Color('#d2e2ec') },
    uFogColor: { value: new THREE.Color('#c8dae3') },
    uFogDensity: { value: 0.00145 },
    uShallowColor: { value: new THREE.Color('#2c8b90') },
    uDeepColor: { value: new THREE.Color('#133a4c') },
    uRain: { value: 0.0 }
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aDepth;
      varying vec3 vWorldPos;
      varying float vDepth;
      uniform float uTime;

      void main() {
        vDepth = aDepth;
        vec3 p = position;
        float wave = sin(p.x * 0.25 + uTime * 1.4) * cos(p.z * 0.22 + uTime * 1.0) * 0.055;
        wave += sin((p.x + p.z) * 0.45 + uTime * 2.1) * 0.025;
        p.y += wave * clamp(aDepth * 0.6, 0.0, 1.0);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uNormalMap;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform float uRain;

      varying vec3 vWorldPos;
      varying float vDepth;

      float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

      void main() {
        vec2 uv1 = vWorldPos.xz * 0.042 + vec2(uTime * 0.018, uTime * 0.048);
        vec2 uv2 = vWorldPos.xz * 0.075 + vec2(-uTime * 0.022, uTime * 0.036);
        vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;
        // Expanding concentric raindrop ripples across river & lakes while raining!
        vec2 rg = floor(vWorldPos.xz * 0.85);
        vec2 rf = fract(vWorldPos.xz * 0.85) - 0.5;
        float rSeed = wh(rg);
        float rt = fract(uTime * 1.65 + rSeed * 9.0);
        float rainRing = smoothstep(0.08, 0.0, abs(length(rf) - rt * 0.44)) * (1.0 - rt) * uRain;
        vec3 N = normalize(vec3((n1.x + n2.x) * 0.52 + rainRing * 0.45, 1.35, (n1.y + n2.y) * 0.52 + rainRing * 0.45));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.0);
        float fresnel = clamp(pow(1.0 - NdotV, 3.6) * 0.85 + 0.08, 0.08, 0.92);

        vec3 R = reflect(-V, N);
        float skyT = clamp(R.y * 1.15, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(skyT, 0.65));

        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 190.0) * 1.65;
        float specBroad = pow(max(dot(N, H), 0.0), 28.0) * 0.24;

        float depthT = clamp(vDepth / 3.2, 0.0, 1.0);
        vec3 waterCol = mix(uShallowColor, uDeepColor, depthT);

        float foamNoise = (n1.x + n2.y) * 0.5 + 0.5;
        float shoreFoam = (1.0 - smoothstep(0.05, 0.72, vDepth)) * smoothstep(0.32, 0.68, foamNoise + 0.16);
        float rippleFoam = smoothstep(0.76, 0.96, foamNoise) * 0.12;
        float foam = clamp(shoreFoam * 0.85 + rippleFoam, 0.0, 0.92);

        vec3 col = mix(waterCol, skyRefl, fresnel);
        col += uSunColor * (spec + specBroad);
        col += vec3(0.84, 0.92, 0.98) * rainRing * 0.35;
        col = mix(col, mix(vec3(0.92, 0.96, 0.99), uSunColor, 0.22), foam);

        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        // Subtle semi-transparency reveals real planar reflections underneath!
        float alpha = clamp(0.46 + depthT * 0.22 + foam * 0.42 + fresnel * 0.14 + rainRing * 0.12, 0.42, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  // Wide river + Lake Silvermere + Stormwatch Lake surface plane across the 10× world!
  const wGeom = new THREE.PlaneGeometry(520, 1340, 84, 130);
  wGeom.rotateX(-Math.PI / 2);
  wGeom.translate(20, WATER_LEVEL, 95);

  const wPos = wGeom.attributes.position;
  const depths = new Float32Array(wPos.count);
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const z = wPos.getZ(i);
    const clampedZ = Math.max(-555, Math.min(755, z));
    const th = getTerrainHeight(x, clampedZ);
    const rx = getRiverX(clampedZ);
    const hw = getRiverHalfWidth(clampedZ);
    const inLake = getLakeDistance(x, clampedZ) < 1.24;
    const nearRiver = Math.abs(x - rx) < hw + 14;
    const depth = (nearRiver || inLake) && z >= -562 && z <= 758 ? Math.max(-0.5, WATER_LEVEL - th) : -2.0;
    depths[i] = depth;
    if (z < -560 || z > 758) wPos.setY(i, WATER_LEVEL - 10);
    else if (depth < -0.5) wPos.setY(i, WATER_LEVEL - 1.5);
  }
  wGeom.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));
  const riverMesh = new THREE.Mesh(wGeom, waterMat);
  riverMesh.matrixAutoUpdate = false;
  riverMesh.updateMatrix();
  riverMesh.name = 'crystal_river_lake';
  riverMesh.renderOrder = 2;
  group.add(riverMesh);

  // Real Planar Reflection Layer (Three.js Reflector) using a TRUE FLAT horizontal plane
  // at WATER_LEVEL - 0.06 so reflections stay optically exact, plus distance-culling when away from water!
  let planarReflector = null;
  let currentReflectorSize = 256;
  const createPlanarReflector = (texSize = 256) => {
    if (planarReflector) {
      group.remove(planarReflector);
      planarReflector.getRenderTarget?.().dispose();
      planarReflector.geometry.dispose();
      planarReflector = null;
    }
    if (texSize <= 0) return;
    // Flat horizontal plane spanning river + Lake Silvermere + Stormwatch Lake (strictly below dry ground!)
    const refGeom = new THREE.PlaneGeometry(460, 1340, 1, 1);
    planarReflector = new Reflector(refGeom, {
      clipBias: 0.004,
      textureWidth: texSize,
      textureHeight: texSize,
      color: '#9db4bd'
    });
    planarReflector.rotation.x = -Math.PI / 2;
    planarReflector.position.set(12, WATER_LEVEL - 0.06, 95);
    planarReflector.name = 'water_planar_reflector';
    planarReflector.renderOrder = 1;
    // Prevent recursive self-reflection inside Reflector passes
    const origBefore = planarReflector.onBeforeRender;
    planarReflector.onBeforeRender = function (renderer, scene, camera, geometry, material, grp) {
      if (riverMesh) riverMesh.visible = false;
      origBefore.call(this, renderer, scene, camera, geometry, material, grp);
      if (riverMesh) riverMesh.visible = true;
    };
    group.add(planarReflector);
    currentReflectorSize = texSize;
  };
  createPlanarReflector(256);

  // Waterfall cascading vertical chutes
  const fallShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uFogColor: uniforms.uFogColor,
      uFogDensity: uniforms.uFogDensity,
      uSunColor: uniforms.uSunColor
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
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
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uSunColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y);
      }

      void main() {
        float s1 = n2(vec2(vUv.x * 16.0, vUv.y * 5.0 + uTime * 3.8));
        float s2 = n2(vec2(vUv.x * 32.0 + 3.1, vUv.y * 10.0 + uTime * 6.2));
        float streak = smoothstep(0.28, 0.82, s1 * 0.65 + s2 * 0.45);
        float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        // Smooth top fade eliminates the hard bright horizontal white strip atop the falls!
        float topFade = smoothstep(1.0, 0.78, vUv.y);
        float bottomFade = smoothstep(0.0, 0.08, vUv.y);
        float bottomSplash = smoothstep(0.0, 0.24, vUv.y);

        // Natural alpine waterfall palette: deeper turquoise at crest -> aerated pale mist below
        // (kept below bloom threshold 0.92 so the top lip never blows out into a glowing white bar)
        vec3 deepCrest = vec3(0.22, 0.50, 0.62);
        vec3 baseWater = vec3(0.42, 0.68, 0.78);
        vec3 whiteFoam = mix(vec3(0.82, 0.90, 0.93), uSunColor, 0.08);
        vec3 waterBody = mix(baseWater, deepCrest, smoothstep(0.68, 1.0, vUv.y));
        float foamAmt = clamp(streak * (0.45 + 0.55 * topFade) + (1.0 - bottomSplash) * 0.55, 0.0, 0.88);
        vec3 col = mix(waterBody, whiteFoam, foamAmt);

        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        float alpha = edgeFade * topFade * bottomFade * (0.54 + streak * 0.34);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  // Collect ALL Twin Falls mist puffs into ONE single GPU Points draw call (was 32 Sprite draw calls!)
  const mistTotal = WATERFALLS.length * 16;
  const mistOrigin = new Float32Array(mistTotal * 3);
  const mistPhase = new Float32Array(mistTotal);
  const mistSpeed = new Float32Array(mistTotal);
  const mistRise = new Float32Array(mistTotal);
  let mi = 0;

  for (const wf of WATERFALLS) {
    // Locate the REAL rocky cliff crest & foot along the terrain so the chute NEVER floats
    // above the cliff or exposes a flat sky-reflecting horizontal sheet!
    let crestDz = -28;
    let crestY = 48.0;
    for (let dz = -48; dz <= -4; dz += 2) {
      const h = getTerrainHeight(wf.x, wf.z + dz);
      const hNext = getTerrainHeight(wf.x, wf.z + dz + 4);
      if (h - hNext > 2.2) {
        crestDz = dz;
        crestY = h;
        break;
      }
    }
    const segX = 10;
    const segY = 18;
    const chuteGeom = new THREE.PlaneGeometry(wf.width, 1, segX, segY);
    const cp = chuteGeom.attributes.position;
    let footDz = crestDz + 38;
    // Precompute smoothed terrain-hugging Z profile for each vertical row
    const rowY = [];
    const rowZ = [];
    for (let r = 0; r <= segY; r++) {
      const t = r / segY; // 0 = top crest, 1 = plunge pool
      const y = crestY + (wf.bottomY - 0.6 - crestY) * t;
      let hitDz = crestDz;
      for (let dz = crestDz; dz <= 42; dz += 0.5) {
        if (getTerrainHeight(wf.x, wf.z + dz) <= y) {
          hitDz = dz;
          break;
        }
      }
      // Gentle natural forward arc proud of the rocky cliff so terrain never slices through
      const outBow = 1.6 + Math.sin(t * Math.PI) * 2.2;
      rowY.push(y);
      rowZ.push(hitDz + outBow);
      if (r === segY) footDz = hitDz + outBow;
    }

    for (let i = 0; i < cp.count; i++) {
      const row = Math.floor(i / (segX + 1));
      const t = row / segY;
      const baseX = cp.getX(i);
      const x = baseX * (1 + t * 0.28);
      const localZ = rowZ[row];
      // Push any side vertex slightly forward if the adjacent cliff curves outward
      const sideH = getTerrainHeight(wf.x + x, wf.z + localZ);
      const vy = Math.max(rowY[row], sideH * 0.15 + rowY[row] * 0.85);
      const extraOut = sideH > rowY[row] ? Math.min(3.4, (sideH - rowY[row]) * 0.65) : 0;
      cp.setXYZ(i, x, vy, localZ + extraOut);
    }
    chuteGeom.computeVertexNormals();
    const chute = new THREE.Mesh(chuteGeom, fallShaderMat);
    chute.position.set(wf.x, 0, wf.z);
    chute.matrixAutoUpdate = false;
    chute.updateMatrix();
    group.add(chute);

    for (let m = 0; m < 16; m++) {
      mistOrigin[mi * 3] = wf.x + (Math.random() - 0.5) * wf.width * 1.55;
      mistOrigin[mi * 3 + 1] = wf.bottomY + 1.2;
      mistOrigin[mi * 3 + 2] = wf.z + footDz + (Math.random() - 0.5) * 8;
      mistPhase[mi] = Math.random();
      mistSpeed[mi] = 0.25 + Math.random() * 0.22;
      mistRise[mi] = 11 + Math.random() * 6;
      mi++;
    }
  }

  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistOrigin, 3));
  mistGeo.setAttribute('aPhase', new THREE.BufferAttribute(mistPhase, 1));
  mistGeo.setAttribute('aSpeed', new THREE.BufferAttribute(mistSpeed, 1));
  mistGeo.setAttribute('aRise', new THREE.BufferAttribute(mistRise, 1));
  mistGeo.computeBoundingSphere();
  mistGeo.boundingSphere.radius += 24;

  const mistShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uMap: { value: textures.particleSoft },
      uTint: { value: new THREE.Color('#eef7fa') }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aRise;
      varying float vAlpha;
      void main() {
        float c = fract(uTime * aSpeed + aPhase);
        vec3 p = position;
        p.y += c * aRise;
        p.x += sin(uTime * 0.4 + aPhase * 6.283) * 2.4;
        vAlpha = sin(c * 3.14159) * 0.26;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((10.0 + c * 12.0) * 320.0 / max(1.0, -mv.z), 4.0, 220.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(uTint, tex.a * vAlpha);
      }
    `
  });
  const mistPoints = new THREE.Points(mistGeo, mistShaderMat);
  mistPoints.name = 'twin_falls_mist';
  group.add(mistPoints);

  // Crystal Cavern luminous cyan pool
  const cavPoolMat = new THREE.MeshStandardMaterial({
    color: '#1a98a8',
    emissive: '#0c4f66',
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.3,
    transparent: true,
    opacity: 0.85
  });
  const cavPool = new THREE.Mesh(new THREE.CircleGeometry(6.2, 18), cavPoolMat);
  cavPool.rotation.x = -Math.PI / 2;
  cavPool.position.set(LOCATIONS.crystalCavern.x + 11, getTerrainHeight(LOCATIONS.crystalCavern.x, LOCATIONS.crystalCavern.z) + 0.08, LOCATIONS.crystalCavern.z - 4);
  cavPool.matrixAutoUpdate = false;
  cavPool.updateMatrix();
  group.add(cavPool);

  return {
    group,
    uniforms,
    setQuality(q) {
      const target = q === 'ultra' ? 384 : q === 'high' ? 192 : 0;
      if (target !== currentReflectorSize || (!planarReflector && target > 0)) {
        createPlanarReflector(target);
      }
    },
    update(time, _dt, skyState, rainIntensity = 0.0, focusPos = null) {
      uniforms.uTime.value = time;
      uniforms.uRain.value = rainIntensity;
      uniforms.uSunDir.value.copy(skyState.sunDir);
      uniforms.uSunColor.value.copy(skyState.sunColor);
      uniforms.uSkyZenith.value.copy(skyState.zenithColor);
      uniforms.uSkyHorizon.value.copy(skyState.horizonColor);
      uniforms.uFogColor.value.copy(skyState.fogColor);
      uniforms.uFogDensity.value = skyState.fogDensity;
      cavPoolMat.emissiveIntensity = 0.72 + Math.sin(time * 1.8) * 0.22;
      // Tight culling on planar Reflector: skip double-rendering entire scene when inside town/castle/far from water!
      if (planarReflector && focusPos) {
        const dx = Math.abs(focusPos.x - 12);
        const nearWater = dx < 155 && focusPos.z > -600 && focusPos.z < 790;
        planarReflector.visible = nearWater;
      }
    }
  };
}
