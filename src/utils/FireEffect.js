// Shared Realistic Volumetric-Style GLSL Fire, Candle, Ember & Hearth Smoke System
// Replaces flat orange cones with multi-octave FBM scrolling flames (hot pale-yellow core ->
// golden amber -> deep fiery orange -> translucent crimson curling tongues), crossed cards
// for true 3D fullness from every viewing angle, and rising twinkling ember sparks.
// ALL flames share ONE single uTime uniform updated once per frame -> minimal GPU/CPU cost!

import * as THREE from 'three';

const SHARED_TIME = { value: 0 };

let _flameMat = null;
let _candleMat = null;
let _emberMat = null;
let _smokeMat = null;
let _hearthCardGeo = null;

export function updateSharedFireTime(time) {
  SHARED_TIME.value = time;
}

function getFlameMaterial(isCandle = false) {
  if (isCandle && _candleMat) return _candleMat;
  if (!isCandle && _flameMat) return _flameMat;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: SHARED_TIME,
      uSpeed: { value: isCandle ? 3.2 : 2.35 },
      uIntensity: { value: isCandle ? 1.05 : 1.22 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      uniform float uSpeed;
      varying vec2 vUv;
      varying float vPhase;
      attribute float aPhase;

      void main() {
        vUv = uv;
        vPhase = aPhase;
        vec3 p = position;
        float h = clamp(uv.y, 0.0, 1.0);
        // Subtle organic horizontal wind/draft curl rising toward the flame tips
        float draft = sin(uTime * uSpeed * 1.9 + aPhase * 6.283 + h * 4.5) * 0.065 * h * h;
        p.x += draft;
        p.z += cos(uTime * uSpeed * 1.45 + aPhase * 4.1 + h * 3.8) * 0.04 * h * h;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSpeed;
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vPhase;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p *= 2.07;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float x = (uv.x - 0.5) * 2.0; // -1..1
        float y = uv.y;               // 0..1 bottom->top

        // Upward-scrolling turbulent FBM distorting flame tongues
        float t = uTime * uSpeed + vPhase * 11.3;
        float n1 = fbm(vec2(x * 2.4 + vPhase * 3.7, y * 2.8 - t));
        float n2 = fbm(vec2(x * 4.6 - t * 0.35, y * 5.2 - t * 1.45));
        float turb = (n1 * 0.65 + n2 * 0.35) - 0.48;

        // Teardrop silhouette narrowing smoothly to licking tips
        float taper = mix(0.88, 0.16, pow(clamp(y, 0.0, 1.0), 0.72));
        float warpX = x + turb * (0.28 + 0.65 * y);
        float shape = 1.0 - smoothstep(0.0, taper, abs(warpX));
        // Base fades in gently over logs; top licks flicker & dissolve naturally
        float vFade = smoothstep(0.0, 0.14, y) * smoothstep(1.0, 0.18, y + turb * 0.42);
        float density = clamp(shape * vFade * 1.65, 0.0, 1.0);
        if (density < 0.02) discard;

        // Blackbody temperature ramp: white-yellow hot core -> amber -> deep orange -> crimson edge
        float heat = clamp(density * (1.18 - y * 0.72) + (1.0 - abs(warpX)) * 0.25 * (1.0 - y), 0.0, 1.0);
        vec3 crimson = vec3(0.45, 0.05, 0.01);
        vec3 orange  = vec3(0.98, 0.28, 0.03);
        vec3 amber   = vec3(1.0, 0.68, 0.12);
        vec3 core    = vec3(1.0, 0.96, 0.74);

        vec3 col = mix(crimson, orange, smoothstep(0.05, 0.35, heat));
        col = mix(col, amber, smoothstep(0.32, 0.68, heat));
        col = mix(col, core, smoothstep(0.65, 0.96, heat));

        // Gentle organic brightness flicker
        float flick = 0.90 + sin(t * 5.2 + vPhase * 9.0) * 0.07 + cos(t * 8.7) * 0.04;
        float alpha = clamp(density * 0.92, 0.0, 1.0);
        gl_FragColor = vec4(col * uIntensity * flick, alpha);
      }
    `
  });

  if (isCandle) _candleMat = mat;
  else _flameMat = mat;
  return mat;
}

function getCrossedFlameGeo() {
  if (_hearthCardGeo) return _hearthCardGeo;
  const planes = 3;
  const positions = [];
  const uvs = [];
  const phases = [];
  const indices = [];
  let vOff = 0;

  for (let i = 0; i < planes; i++) {
    const ang = (i / planes) * Math.PI;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const phase = i * 0.37;
    // 2×3 subdivided card so vertex draft bends smoothly!
    const segsY = 3;
    for (let r = 0; r <= segsY; r++) {
      const v = r / segsY;
      const y = v;
      for (let col = 0; col <= 1; col++) {
        const u = col;
        const x = (u - 0.5) * 1.0;
        positions.push(x * c, y, -x * s);
        uvs.push(u, v);
        phases.push(phase);
      }
    }
    for (let r = 0; r < segsY; r++) {
      const a = vOff + r * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    vOff += (segsY + 1) * 2;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  g.setIndex(indices);
  g.computeBoundingSphere();
  _hearthCardGeo = g;
  return g;
}

function getEmberMaterial() {
  if (_emberMat) return _emberMat;
  _emberMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SHARED_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      attribute float aSeed;
      varying float vLife;
      void main() {
        float c = fract(uTime * (0.42 + aSeed * 0.25) + aSeed * 7.3);
        vec3 p = position;
        p.y += c * (1.25 + aSeed * 0.9);
        p.x += sin(uTime * 2.8 + aSeed * 19.0 + c * 6.0) * 0.22 * c;
        p.z += cos(uTime * 2.4 + aSeed * 13.0 + c * 5.0) * 0.22 * c;
        vLife = sin(c * 3.14159);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(24.0 * vLife / max(1.0, -mv.z * 0.45), 1.5, 6.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vLife;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        vec3 col = mix(vec3(1.0, 0.36, 0.04), vec3(1.0, 0.92, 0.55), 1.0 - d);
        gl_FragColor = vec4(col, (1.0 - d * d) * vLife * 0.92);
      }
    `
  });
  return _emberMat;
}

function getSmokeMaterial() {
  if (_smokeMat) return _smokeMat;
  _smokeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SHARED_TIME },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      attribute float aSeed;
      varying float vLife;
      void main() {
        float c = fract(uTime * 0.22 + aSeed * 5.1);
        vec3 p = position;
        p.y += c * 2.1;
        p.x += sin(uTime * 0.9 + aSeed * 11.0) * 0.16 * c;
        p.z += cos(uTime * 0.7 + aSeed * 9.0) * 0.12 * c;
        vLife = sin(c * 3.14159);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((22.0 + c * 42.0) / max(1.0, -mv.z * 0.45), 4.0, 38.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vLife;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float a = (1.0 - d) * (1.0 - d) * vLife * 0.16;
        gl_FragColor = vec4(0.32, 0.30, 0.29, a);
      }
    `
  });
  return _smokeMat;
}

/**
 * Creates a realistic layered flickering flame (NO flat orange cones!).
 * Uses 3 intersecting animated GLSL cards + optional rising embers & subtle hearth smoke.
 */
export function createRealisticFlame({
  width = 0.72,
  height = 0.96,
  withEmbers = true,
  withSmoke = false,
  emberCount = 10,
  isCandle = false
} = {}) {
  const grp = new THREE.Group();
  grp.userData.dynamic = true;

  const mesh = new THREE.Mesh(getCrossedFlameGeo(), getFlameMaterial(isCandle));
  mesh.scale.set(width, height, width);
  mesh.frustumCulled = true;
  mesh.userData.dynamic = true;
  grp.add(mesh);

  if (!isCandle) {
    // Slightly offset secondary dancing inner tongue for rich layered realism!
    const tongue2 = new THREE.Mesh(getCrossedFlameGeo(), getFlameMaterial(false));
    tongue2.scale.set(width * 0.62, height * 0.76, width * 0.62);
    tongue2.position.set(0.06 * width, 0.04, -0.05 * width);
    tongue2.rotation.y = 0.55;
    tongue2.userData.dynamic = true;
    grp.add(tongue2);
  }

  if (withEmbers && !isCandle) {
    const pos = new Float32Array(emberCount * 3);
    const seed = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * width * 0.65;
      pos[i * 3 + 1] = height * (0.25 + Math.random() * 0.35);
      pos[i * 3 + 2] = (Math.random() - 0.5) * width * 0.65;
      seed[i] = Math.random();
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    eg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    eg.computeBoundingSphere();
    if (eg.boundingSphere) eg.boundingSphere.radius += 2.2;
    const embers = new THREE.Points(eg, getEmberMaterial());
    embers.userData.dynamic = true;
    grp.add(embers);
  }

  if (withSmoke && !isCandle) {
    const sCount = 5;
    const pos = new Float32Array(sCount * 3);
    const seed = new Float32Array(sCount);
    for (let i = 0; i < sCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * width * 0.35;
      pos[i * 3 + 1] = height * 0.85;
      pos[i * 3 + 2] = (Math.random() - 0.5) * width * 0.35;
      seed[i] = i / sCount;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    sg.computeBoundingSphere();
    if (sg.boundingSphere) sg.boundingSphere.radius += 3.0;
    const smoke = new THREE.Points(sg, getSmokeMaterial());
    smoke.userData.dynamic = true;
    grp.add(smoke);
  }

  return grp;
}
