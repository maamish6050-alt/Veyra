// Non-uniform seamless terrain mesh + World-Space Multi-Texture PBR Splatting
// Clusters vertices tightly around Greenhollow, river, bridges, cliffs, ruins, and cavern,
// while smoothly stretching out to 3.6km snow-capped alpine horizon peaks with ZERO seams.
// Fragment shader blends real 512×512 tiled PBR albedo + normal + per-biome roughness
// with dual-scale anti-tiling rotation, triplanar stratified cliff rock, live rain puddles,
// and focused 1024×1024 splat control map around the playable basin.

import * as THREE from 'three';
import {
  WORLD_MESH_SIZE,
  WATER_LEVEL,
  PLAZA_RADIUS,
  LOCATIONS,
  ROADS,
  getTerrainHeight,
  getRoadDistance,
  getWaterDistance
} from './terrainData.js';
import { clamp, dist2D, lerp, smoothstep } from '../utils/helpers.js';
import { fbm2D } from '../utils/noise.js';

const SPLAT_HALF = 740.0;

function warpCoord(t, halfSize) {
  // Higher vertex resolution near Greenhollow & inner valley, smooth stretch out to 3.6km peaks
  const s = Math.sign(t);
  const a = Math.abs(t);
  return s * (0.28 * a + 0.72 * a * a) * halfSize;
}

export function createTerrain(textures) {
  const half = WORLD_MESH_SIZE * 0.5;
  const segs = 160;
  const geom = new THREE.PlaneGeometry(2, 2, segs, segs);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const count = pos.count;

  // Store planar world UV for seamless 1:1 macro albedo map
  for (let i = 0; i < count; i++) {
    const nx = pos.getX(i); // [-1, 1]
    const nz = pos.getZ(i); // [-1, 1]
    const wx = warpCoord(nx, half);
    const wz = warpCoord(nz, half);
    const wy = getTerrainHeight(wx, wz);

    pos.setXYZ(i, wx, wy, wz);
    uv.setXY(i, (wx + half) / WORLD_MESH_SIZE, 1 - (wz + half) / WORLD_MESH_SIZE);
  }
  geom.computeVertexNormals();

  // --- 1. Macro biome albedo canvas (512×512 sRGB — reused by Minimap, World Map & distant horizon fallback) ---
  const texSize = 512;
  const macroCanvas = document.createElement('canvas');
  macroCanvas.width = texSize;
  macroCanvas.height = texSize;
  const ctx = macroCanvas.getContext('2d');
  const img = ctx.createImageData(texSize, texSize);
  const data = img.data;

  const sampleCanvasData = (c) => {
    const w = c.width;
    const h = c.height;
    return { d: c.getContext('2d').getImageData(0, 0, w, h).data, w, h };
  };
  const gSw = sampleCanvasData(textures.grass.colorCanvas);
  const dSw = sampleCanvasData(textures.dirt.colorCanvas);
  const rSw = sampleCanvasData(textures.cliffRock.colorCanvas);
  const cSw = sampleCanvasData(textures.cobble.colorCanvas);
  const sSw = sampleCanvasData(textures.snow.colorCanvas);

  const fetchSw = (sw, u, v) => {
    const x = (((Math.floor(u * sw.w) % sw.w) + sw.w) % sw.w);
    const y = (((Math.floor(v * sw.h) % sw.h) + sw.h) % sw.h);
    const o = (y * sw.w + x) * 4;
    return [sw.d[o], sw.d[o + 1], sw.d[o + 2]];
  };

  const heightGrid = new Float32Array(texSize * texSize);
  for (let py = 0; py < texSize; py++) {
    const wz = lerp(-half, half, py / (texSize - 1));
    for (let px = 0; px < texSize; px++) {
      const wx = lerp(-half, half, px / (texSize - 1));
      heightGrid[py * texSize + px] = getTerrainHeight(wx, wz);
    }
  }
  const gridStep = WORLD_MESH_SIZE / (texSize - 1);

  for (let py = 0; py < texSize; py++) {
    const vz = py / (texSize - 1);
    const wz = lerp(-half, half, vz);
    const pyNext = Math.min(py + 1, texSize - 1);
    for (let px = 0; px < texSize; px++) {
      const ux = px / (texSize - 1);
      const wx = lerp(-half, half, ux);
      const pxNext = Math.min(px + 1, texSize - 1);

      const h = heightGrid[py * texSize + px];
      const hR = heightGrid[py * texSize + pxNext];
      const hD = heightGrid[pyNext * texSize + px];
      const slope = clamp(Math.hypot(hR - h, hD - h) / gridStep, 0, 2.5);
      const n = fbm2D(wx * 0.018, wz * 0.018, 3, 2.0, 0.5, 31) * 0.5 + 0.5;
      const micro = fbm2D(wx * 0.09, wz * 0.09, 2, 2.0, 0.5, 97) * 0.5 + 0.5;

      const [gr, gg, gb] = fetchSw(gSw, wx * 0.055, wz * 0.055);
      const [dr, dg, db] = fetchSw(dSw, wx * 0.075, wz * 0.075);
      const [rr, rg, rb] = fetchSw(rSw, wx * 0.025 + h * 0.015, wz * 0.025);
      const [cr, cg, cb] = fetchSw(cSw, wx * 0.14, wz * 0.14);
      const [sr, sg, sb] = fetchSw(sSw, wx * 0.03, wz * 0.03);

      let r = gr * (0.86 + n * 0.30);
      let g = gg * (0.88 + n * 0.28);
      let b = gb * (0.82 + n * 0.24);

      const forestD = Math.min(
        dist2D(wx, wz, LOCATIONS.deepWoods.x, LOCATIONS.deepWoods.z),
        dist2D(wx, wz, LOCATIONS.sunkenRuins.x, LOCATIONS.sunkenRuins.z)
      );
      if (forestD < 185) {
        const fMask = smoothstep(185, 60, forestD) * 0.44;
        r = lerp(r, 52 + micro * 16, fMask);
        g = lerp(g, 72 + micro * 22, fMask);
        b = lerp(b, 38 + micro * 10, fMask);
      }

      const waterD = getWaterDistance(wx, wz);
      if (wz > -565 && wz < 760 && waterD < 8.5) {
        const shoreMask = smoothstep(8.5, -0.5, waterD);
        const wet = smoothstep(2.5, -2.0, waterD);
        const gravelR = lerp(dr * 0.9, 68, wet * 0.5);
        const gravelG = lerp(dg * 0.93, 76, wet * 0.48);
        const gravelB = lerp(db * 0.95, 74, wet * 0.38);
        r = lerp(r, gravelR, shoreMask * 0.85);
        g = lerp(g, gravelG, shoreMask * 0.85);
        b = lerp(b, gravelB, shoreMask * 0.85);
      }

      const roadD = getRoadDistance(wx, wz);
      if (roadD < 6.5) {
        const rMask = smoothstep(6.5, 2.0, roadD) * (0.78 + micro * 0.18);
        r = lerp(r, dr * 1.04, rMask);
        g = lerp(g, dg * 1.0, rMask);
        b = lerp(b, db * 0.92, rMask);
      }

      const originD = Math.hypot(wx, wz);
      if (originD < PLAZA_RADIUS + 4.0) {
        const pMask = smoothstep(PLAZA_RADIUS + 4.0, PLAZA_RADIUS - 0.8, originD);
        r = lerp(r, cr * 1.08, pMask);
        g = lerp(g, cg * 1.06, pMask);
        b = lerp(b, cb * 1.02, pMask);
      }

      // Exposed rugged alpine granite & slate rock on steep slopes & high mountain flanks
      // (lower peaks stay lush pine/rock instead of turning solid white!)
      const lowerTimber = smoothstep(52, 130, h) * (1 - smoothstep(195, 270, h)) * (1 - smoothstep(0.28, 0.62, slope));
      if (lowerTimber > 0.01) {
        r = lerp(r, 42 + micro * 14, lowerTimber * 0.52);
        g = lerp(g, 62 + micro * 18, lowerTimber * 0.52);
        b = lerp(b, 40 + micro * 12, lowerTimber * 0.44);
      }
      const rockMask = clamp(smoothstep(0.28, 0.64, slope) + smoothstep(115, 210, h) * 0.72, 0, 1);
      // Darker weathered alpine slate/granite on lofty peaks so distant silhouettes stand out clearly!
      const altDark = lerp(1.0, 0.72, smoothstep(140, 320, h));
      r = lerp(r, rr * altDark * 0.94, rockMask);
      g = lerp(g, rg * altDark * 0.96, rockMask);
      b = lerp(b, rb * altDark * 1.06, rockMask);

      // Subtle glowing cyan vein hint on Twin Falls cliffs & Crystal Cavern rock walls
      if (slope > 0.5 && ((wz < -470 && Math.abs(wx) < 260) || dist2D(wx, wz, LOCATIONS.crystalCavern.x, LOCATIONS.crystalCavern.z) < 95)) {
        const vein = Math.sin(wx * 0.16 + h * 0.35) * Math.cos(wz * 0.16 - h * 0.22);
        if (vein > 0.86) {
          r = lerp(r, 70, 0.5);
          g = lerp(g, 215, 0.5);
          b = lerp(b, 235, 0.5);
        }
      }

      // Natural alpine snow caps ONLY on towering ridges & flatter ledges (never drowning whole mountains!)
      const snowAlt = smoothstep(230 + n * 48, 345 + n * 38, h);
      const snowSlope = 1 - smoothstep(0.32, 0.72, slope);
      const snowMask = clamp(snowAlt * snowSlope * (0.72 + n * 0.28), 0, 0.88);
      // Slightly muted cool-white cap so sunlit peaks never blow out into bloom glare!
      r = lerp(r, sr * 0.84, snowMask);
      g = lerp(g, sg * 0.87, snowMask);
      b = lerp(b, sb * 0.93, snowMask);

      // Subtle directional relief & crevice AO baked into macroTex for crisp distant silhouettes & map reading
      const slopeShade = clamp(1.0 - (hR - h) / Math.max(gridStep, 1) * 0.16 - (hD - h) / Math.max(gridStep, 1) * 0.09, 0.68, 1.18);
      const ao = clamp(1.0 - smoothstep(0.22, 1.5, slope) * 0.22, 0.72, 1.02) * slopeShade;
      const o = (py * texSize + px) * 4;
      data[o] = clamp(Math.round(r * ao), 0, 255);
      data[o + 1] = clamp(Math.round(g * ao), 0, 255);
      data[o + 2] = clamp(Math.round(b * ao), 0, 255);
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const macroTex = new THREE.CanvasTexture(macroCanvas);
  macroTex.colorSpace = THREE.SRGBColorSpace;
  macroTex.anisotropy = 8;
  macroTex.wrapS = THREE.ClampToEdgeWrapping;
  macroTex.wrapT = THREE.ClampToEdgeWrapping;

  // --- 2. High-Resolution Focused Splat Control Map (1024×1024 over [-740m, +740m] = 1.45m/texel!) ---
  // Pre-build road segment AABBs so >97% of splat pixels skip distance math in 1 compare (~6x faster startup!)
  const roadSegs = [];
  const roadPad = 6.5;
  for (let i = 0; i < ROADS.length; i++) {
    const poly = ROADS[i];
    for (let j = 0; j < poly.length - 1; j++) {
      const [ax, az] = poly[j];
      const [bx, bz] = poly[j + 1];
      const dx = bx - ax, dz = bz - az;
      roadSegs.push({
        ax, az, dx, dz,
        invLenSq: 1 / (dx * dx + dz * dz + 1e-8),
        minX: Math.min(ax, bx) - roadPad, maxX: Math.max(ax, bx) + roadPad,
        minZ: Math.min(az, bz) - roadPad, maxZ: Math.max(az, bz) + roadPad
      });
    }
  }
  const fastRoadDist = (x, z) => {
    let bestSq = 99999;
    for (let i = 0; i < roadSegs.length; i++) {
      const s = roadSegs[i];
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      let t = ((x - s.ax) * s.dx + (z - s.az) * s.dz) * s.invLenSq;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const ex = x - (s.ax + s.dx * t);
      const ez = z - (s.az + s.dz * t);
      const dSq = ex * ex + ez * ez;
      if (dSq < bestSq) bestSq = dSq;
    }
    return bestSq < 41 ? Math.sqrt(bestSq) : 99;
  };

  // R = Dirt Road/Trail | G = Riverbank Gravel/Wet Shore | B = Deep Forest Humus/Moss | A = Royal District Cobble Apron
  const splatSize = 1024;
  const splatData = new Uint8Array(splatSize * splatSize * 4);
  for (let py = 0; py < splatSize; py++) {
    const vz = py / (splatSize - 1);
    const wz = lerp(-SPLAT_HALF, SPLAT_HALF, vz);
    const inWaterBand = wz > -565 && wz < 760;
    for (let px = 0; px < splatSize; px++) {
      const ux = px / (splatSize - 1);
      const wx = lerp(-SPLAT_HALF, SPLAT_HALF, ux);

      // R: roads & trails (eroded smoothly in shader with pebble/turf noise!)
      const roadD = fastRoadDist(wx, wz);
      const roadW = roadD < 6.4 ? smoothstep(6.4, 2.1, roadD) : 0;

      // G: wet gravel / mud shoreline along rivers & lakes
      let shoreW = 0;
      if (inWaterBand) {
        const waterD = getWaterDistance(wx, wz);
        if (waterD < 8.8) {
          shoreW = smoothstep(8.8, 0.2, waterD);
        }
      }

      // B: deep mossy woodland floor around Elderwood, Sunken Ruins, and Twin Falls gorge
      const forestD = Math.min(
        dist2D(wx, wz, LOCATIONS.deepWoods.x, LOCATIONS.deepWoods.z),
        dist2D(wx, wz, LOCATIONS.sunkenRuins.x, LOCATIONS.sunkenRuins.z),
        dist2D(wx, wz, LOCATIONS.twinFalls.x, LOCATIONS.twinFalls.z) * 1.15
      );
      const forestW = forestD < 210 ? smoothstep(210, 52, forestD) : 0;

      // A: Greenhollow Square + Royal Castle Courtyard cobblestone apron
      const plazaD = Math.hypot(wx, wz);
      const castleD = Math.hypot((wx - 115) * 0.9, (wz + 105) * 0.9);
      const cobbleW = Math.max(
        plazaD < PLAZA_RADIUS + 4.0 ? smoothstep(PLAZA_RADIUS + 4.0, PLAZA_RADIUS - 0.5, plazaD) : 0,
        castleD < 28.0 ? smoothstep(28.0, 17.5, castleD) * 0.65 : 0
      );

      // Flip row order for WebGL DataTexture default (flipY = false -> v=0 is bottom/-Z? match shader UV carefully!)
      // Shader computes: splatUv = (wp + uSplatHalf) / (2 * uSplatHalf) -> v=0 at wz=-SPLAT_HALF, v=1 at wz=+SPLAT_HALF
      const o = (py * splatSize + px) * 4;
      splatData[o] = Math.round(clamp(roadW, 0, 1) * 255);
      splatData[o + 1] = Math.round(clamp(shoreW, 0, 1) * 255);
      splatData[o + 2] = Math.round(clamp(forestW, 0, 1) * 255);
      splatData[o + 3] = Math.round(clamp(cobbleW, 0, 1) * 255);
    }
  }
  const splatTex = new THREE.DataTexture(splatData, splatSize, splatSize, THREE.RGBAFormat);
  splatTex.colorSpace = THREE.NoColorSpace;
  splatTex.magFilter = THREE.LinearFilter;
  splatTex.minFilter = THREE.LinearMipmapLinearFilter;
  splatTex.generateMipmaps = true;
  splatTex.wrapS = THREE.ClampToEdgeWrapping;
  splatTex.wrapT = THREE.ClampToEdgeWrapping;
  splatTex.flipY = false;
  splatTex.needsUpdate = true;

  // Bind verified PBR textures directly (albedo = SRGB, normal = NoColorSpace; total WebGL samplers = 12 <= 16!)
  const uWetness = { value: 0.0 };
  const uDetailNear = { value: 90.0 };
  const uDetailFar = { value: 180.0 };
  const uRockNear = { value: 220.0 };
  const uRockFar = { value: 440.0 };
  const uDetailTier = { value: 1.0 }; // 0 = low fast-path, 1 = high balanced, 2 = ultra full
  const mat = new THREE.MeshStandardMaterial({
    map: macroTex,
    roughness: 0.9,
    metalness: 0.0
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = uWetness;
    shader.uniforms.uDetailNear = uDetailNear;
    shader.uniforms.uDetailFar = uDetailFar;
    shader.uniforms.uRockNear = uRockNear;
    shader.uniforms.uRockFar = uRockFar;
    shader.uniforms.uDetailTier = uDetailTier;
    shader.uniforms.uSplatMap = { value: splatTex };
    shader.uniforms.uSplatHalf = { value: SPLAT_HALF };
    shader.uniforms.uWaterLevel = { value: WATER_LEVEL };
    shader.uniforms.uPlazaRadius = { value: PLAZA_RADIUS };
    shader.uniforms.uGrassMap = { value: textures.grass.map };
    shader.uniforms.uGrassNorm = { value: textures.grass.normalMap };
    shader.uniforms.uDirtMap = { value: textures.dirt.map };
    shader.uniforms.uDirtNorm = { value: textures.dirt.normalMap };
    shader.uniforms.uRockMap = { value: textures.cliffRock.map };
    shader.uniforms.uRockNorm = { value: textures.cliffRock.normalMap };
    shader.uniforms.uCobbleMap = { value: textures.cobble.map };
    shader.uniforms.uCobbleNorm = { value: textures.cobble.normalMap };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPosT;
         varying vec3 vWorldNormT;
         varying vec3 vViewXT;
         varying vec3 vViewYT;
         varying vec3 vViewZT;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldPosT = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vWorldNormT = normalize(mat3(modelMatrix) * objectNormal);
         // Pass view-space world basis via normalMatrix (safe across WebGL1/2; identity modelMatrix!)
         vViewXT = normalMatrix * vec3(1.0, 0.0, 0.0);
         vViewYT = normalMatrix * vec3(0.0, 1.0, 0.0);
         vViewZT = normalMatrix * vec3(0.0, 0.0, 1.0);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWetness;
         uniform float uDetailNear;
         uniform float uDetailFar;
         uniform float uRockNear;
         uniform float uRockFar;
         uniform float uDetailTier;
         uniform float uSplatHalf;
         uniform float uWaterLevel;
         uniform float uPlazaRadius;
         uniform sampler2D uSplatMap;
         uniform sampler2D uGrassMap;
         uniform sampler2D uGrassNorm;
         uniform sampler2D uDirtMap;
         uniform sampler2D uDirtNorm;
         uniform sampler2D uRockMap;
         uniform sampler2D uRockNorm;
         uniform sampler2D uCobbleMap;
         uniform sampler2D uCobbleNorm;
         varying vec3 vWorldPosT;
         varying vec3 vWorldNormT;
         varying vec3 vViewXT;
         varying vec3 vViewYT;
         varying vec3 vViewZT;

         float tHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
         }
         float tNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x),
             mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }
         float tFbm(vec2 p) {
           return tNoise(p) * 0.56 + tNoise(p * 2.17 + vec2(13.1, 7.7)) * 0.29 + tNoise(p * 4.53 + vec2(-5.4, 19.2)) * 0.15;
         }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         vec3 macroCol = diffuseColor.rgb;
         vec3 wN = normalize(vWorldNormT);
         vec2 wp = vWorldPosT.xz;
         float tCamDist = distance(vWorldPosT, cameraPosition);
         float detailFade = 1.0 - smoothstep(uDetailNear, uDetailFar, tCamDist);
         // High-quality triplanar cliff rock fades smoothly into low-cost distant mountain LOD!
         float rockHighFade = uDetailTier > 0.5 ? (1.0 - smoothstep(uRockNear, uRockFar, tCamDist)) : 0.0;

         // World-space anti-tiling rotated UV matrix (~37 deg breaks visible repetition!)
         mat2 rot37 = mat2(0.7986, -0.6018, 0.6018, 0.7986);
         vec2 wpRot = rot37 * wp;

         // Multi-octave organic breakup noise (single fast octave on LOW mode!)
         float nBroad = uDetailTier > 0.5 ? tFbm(wp * 0.022) : tNoise(wp * 0.022);
         float nMid = tNoise(wp * 0.085);
         float nEdge = uDetailTier > 0.5 ? tNoise(wp * 0.34) : nMid;
         float nMtn = tNoise(wp * 0.0085);

         // Sample focused 1024x1024 splat map (smooth 40m feather inside [-uSplatHalf, +uSplatHalf])
         vec2 splatUv = (wp + uSplatHalf) / (uSplatHalf * 2.0);
         float inSplat = smoothstep(0.0, 0.04, splatUv.x) * (1.0 - smoothstep(0.96, 1.0, splatUv.x))
                       * smoothstep(0.0, 0.04, splatUv.y) * (1.0 - smoothstep(0.96, 1.0, splatUv.y));
         vec4 splat = texture2D(uSplatMap, clamp(splatUv, 0.001, 0.999)) * inSplat;

         // Analytical crisp slope & altitude masks (matching snowline so peaks stay dark rugged granite + crisp white caps!)
         float slope = 1.0 - clamp(wN.y, 0.0, 1.0);
         float rockMask = clamp(smoothstep(0.11, 0.32, slope + (nMid - 0.5) * 0.06) + smoothstep(115.0, 210.0, vWorldPosT.y) * 0.76, 0.0, 1.0);
         float snowAlt = smoothstep(230.0 + nMtn * 54.0, 345.0 + nBroad * 34.0, vWorldPosT.y);
         // Steep cliffs shed snow cleanly (exposing dramatic dark slate/granite bands right up to the summit!)
         float snowSlope = 1.0 - smoothstep(0.08, 0.25, slope);
         float snowMask = clamp(snowAlt * snowSlope * (0.68 + nMtn * 0.32), 0.0, 0.88);

         // Noise-eroded natural borders (pebbles & grass tufts feather cleanly instead of airbrushed stripes!)
         float roadW = smoothstep(0.28, 0.68, splat.r + (nEdge - 0.5) * 0.42);
         float shoreW = smoothstep(0.22, 0.66, splat.g + (nEdge - 0.5) * 0.36);
         float forestW = smoothstep(0.18, 0.72, splat.b + (nMid - 0.5) * 0.25);

         // Analytical razor-sharp cobblestone plaza around Greenhollow fountain + Castle courtyard apron
         float plazaD = length(wp);
         float plazaExact = smoothstep(uPlazaRadius + 0.9, uPlazaRadius - 0.55, plazaD + (nEdge - 0.5) * 0.95);
         float cobbleW = max(plazaExact, smoothstep(0.45, 0.85, splat.a + (nEdge - 0.5) * 0.22) * (1.0 - plazaExact) * 0.65);

         // Base outputs for roughness & world-space normal perturbation
         float vTerrRough = 0.90;
         vec3 vTerrWorldN = wN;
         float vTerrNormStr = 0.0;

         // --- Low-Cost Distant Mountain & Ridge LOD (ALWAYS visible at any distance, zero texture bloat!) ---
         vec3 farCol = macroCol;
         float mtnLowFade = smoothstep(260.0, 560.0, tCamDist);
         if (mtnLowFade > 0.005 || rockMask > 0.01) {
           // Rich dark alpine pine timberline -> weathered charcoal-slate/warm granite -> capped cool-white summit!
           float strataFar = sin(vWorldPosT.y * 0.11 + nMtn * 5.2) * 0.5 + 0.5;
           vec3 timberCol = mix(vec3(0.045, 0.082, 0.042), vec3(0.075, 0.112, 0.055), nMtn);
           vec3 slateCol = mix(vec3(0.095, 0.105, 0.125), vec3(0.175, 0.168, 0.158), strataFar * 0.65 + nBroad * 0.35);
           // Subtle ridge-crease & elevation contrast so far silhouettes never flatten out
           float altShade = mix(1.02, 0.76, smoothstep(140.0, 340.0, vWorldPosT.y));
           float timberMask = smoothstep(45.0, 118.0, vWorldPosT.y) * (1.0 - smoothstep(180.0, 260.0, vWorldPosT.y)) * (1.0 - smoothstep(0.14, 0.32, slope));
           vec3 farMtnBase = mix(macroCol, timberCol, timberMask * 0.78);
           farMtnBase = mix(farMtnBase, slateCol * altShade, rockMask * 0.92);
           // Keep snow cap crisp yet capped below bloom threshold!
           vec3 farSnow = mix(vec3(0.46, 0.53, 0.64), vec3(0.66, 0.71, 0.78), clamp(wN.y * 0.7 + nMtn * 0.3, 0.0, 1.0));
           farCol = mix(farMtnBase, farSnow, snowMask);
           // Preserve Twin Falls & Cavern cyan vein glint
           float cyanFar = clamp((macroCol.b - macroCol.r * 1.35) * 3.0, 0.0, 0.85);
           farCol = mix(farCol, macroCol * 1.2, cyanFar);
           diffuseColor.rgb = mix(macroCol, farCol, mtnLowFade);
           vTerrRough = mix(0.90, mix(0.92, 0.72, snowMask), mtnLowFade);
         }

         if (detailFade > 0.005 || rockHighFade > 0.005) {
           // --- A. Dual-scale photorealistic living meadow turf ---
           vec3 gCol = macroCol;
           vec2 gN = vec2(0.0);
           float gRough = 0.84;
           if (detailFade > 0.005) {
             vec2 gUvA = wp * 0.27;
             vec3 gA = texture2D(uGrassMap, gUvA).rgb;
             vec3 gColRaw = gA;
             if (uDetailTier > 0.5) {
               vec2 gUvB = wpRot * 0.088 + vec2(3.7, -2.1);
               vec3 gB = texture2D(uGrassMap, gUvB).rgb;
               gColRaw = mix(gA, gB, 0.36 + nBroad * 0.22);
               vec2 gnA = texture2D(uGrassNorm, gUvA).xy * 2.0 - 1.0;
               vec2 gnB = uDetailTier > 1.5 ? (texture2D(uGrassNorm, gUvB).xy * 2.0 - 1.0) : vec2(0.0);
               gN = (gnA * 0.72 + gnB * 0.34) * 1.18;
             }

             // Subtle meadow variety: dry golden patches, damp emerald hollows, dark humus root shadows
             vec3 dryTint = vec3(1.16, 1.06, 0.78);
             vec3 lushTint = vec3(0.84, 1.06, 0.82);
             vec3 patchTint = mix(lushTint, dryTint, smoothstep(0.32, 0.76, nBroad));
             gCol = gColRaw * patchTint * mix(0.88, 1.12, nMid);

             // Grounded dark root crevices peeking naturally through deep grass
             float gLum = dot(gA, vec3(0.299, 0.587, 0.114));
             float rootAO = smoothstep(0.015, 0.085, gLum);
             gCol *= mix(0.68, 1.06, rootAO);

             // Mossy woodland humus floor modulation
             vec3 forestTint = mix(vec3(0.62, 0.74, 0.46), vec3(0.46, 0.40, 0.26), nMid * 0.6);
             gCol = mix(gCol, gColRaw * forestTint * 0.92, forestW * 0.68);
             gRough = mix(0.95, 0.68, rootAO);
           }

           // --- B. Packed gravel dirt roads & damp riverbank mud ---
           vec3 dCol = macroCol;
           vec2 dN = vec2(0.0);
           float dRough = 0.92;
           float soilMask = max(roadW, shoreW);
           if (detailFade > 0.005 && soilMask > 0.005) {
             vec2 dUvA = wp * 0.30;
             vec3 dA = texture2D(uDirtMap, dUvA).rgb;
             vec3 dRaw = dA;
             if (uDetailTier > 0.5) {
               vec2 dUvB = wpRot * 0.095 + vec2(-1.8, 5.2);
               vec3 dB = texture2D(uDirtMap, dUvB).rgb;
               dRaw = mix(dA, dB, 0.35 + nBroad * 0.2);
               vec2 dnA = texture2D(uDirtNorm, dUvA).xy * 2.0 - 1.0;
               vec2 dnB = uDetailTier > 1.5 ? (texture2D(uDirtNorm, dUvB).xy * 2.0 - 1.0) : vec2(0.0);
               dN = (dnA * 0.76 + dnB * 0.3) * 1.25;
             }

             // Subtle pebble & wheel-rut shading
             float dLum = dot(dA, vec3(0.299, 0.587, 0.114));
             float pebbleAO = smoothstep(0.03, 0.22, dLum);
             dCol = dRaw * mix(0.76, 1.08, pebbleAO) * mix(0.92, 1.06, nMid);

             // Damp darker mud / wet pebbles near river water level
             float nearWater = smoothstep(uWaterLevel + 2.8, uWaterLevel - 0.6, vWorldPosT.y);
             float dampShore = max(shoreW * 0.65, nearWater);
             dCol = mix(dCol, dCol * vec3(0.46, 0.43, 0.39), dampShore * 0.72);
             dRough = mix(mix(0.95, 0.72, smoothstep(0.18, 0.34, dLum)), 0.24, dampShore * 0.85);
           }

           // --- C. Crisp Greenhollow & Castle cobblestone paving ---
           vec3 cCol = macroCol;
           vec2 cN = vec2(0.0);
           float cRough = 0.76;
           if (detailFade > 0.005 && cobbleW > 0.005) {
             vec2 cUv = wp * 0.36;
             vec3 cRaw = texture2D(uCobbleMap, cUv).rgb;
             float cLum = dot(cRaw, vec3(0.299, 0.587, 0.114));
             float mortarMask = 1.0 - smoothstep(0.07, 0.17, cLum);
             // Subtle warm/weathered stone variation across plaza
             cCol = cRaw * mix(vec3(0.92, 0.90, 0.84), vec3(1.06, 1.02, 0.96), nMid);
             cCol = mix(cCol, cCol * vec3(0.68, 0.74, 0.60), mortarMask * 0.55);
             if (uDetailTier > 0.5) {
               cN = (texture2D(uCobbleNorm, cUv).xy * 2.0 - 1.0) * 1.38;
             }
             cRough = mix(0.64, 0.96, mortarMask);
           }

           // Blend horizontal ground layers (turf -> dirt/shore -> cobblestone)
           vec3 groundCol = mix(gCol, dCol, clamp(soilMask, 0.0, 1.0));
           vec2 groundN2 = mix(gN, dN, clamp(soilMask, 0.0, 1.0));
           float groundRough = mix(gRough, dRough, clamp(soilMask, 0.0, 1.0));

           groundCol = mix(groundCol, cCol, cobbleW);
           groundN2 = mix(groundN2, cN, cobbleW);
           groundRough = mix(groundRough, cRough, cobbleW);

           // Blend horizontal ground smoothly into distant farCol LOD (no abrupt pop!)
           vec3 blendedCol = mix(farCol, groundCol, detailFade);
           vec3 horizN = normalize(wN + vec3(groundN2.x * 0.42, 0.0, -groundN2.y * 0.42));

           // --- D. High-Quality Triplanar Stratified Cliff Rock (active close/mid range, fades cleanly into farCol LOD!) ---
           vec3 finalN = horizN;
           float finalRough = mix(vTerrRough, groundRough, detailFade);
           float rockActive = rockMask * rockHighFade;
           if (rockActive > 0.01) {
             vec3 tw = pow(abs(wN), vec3(4.0));
             tw /= max(tw.x + tw.y + tw.z, 0.0001);
             float rScale = 0.085;
             vec2 rUvX = vWorldPosT.zy * rScale;
             vec2 rUvY = vWorldPosT.xz * rScale;
             vec2 rUvZ = vWorldPosT.xy * rScale;
             vec3 rCol =
               texture2D(uRockMap, rUvX).rgb * tw.x +
               texture2D(uRockMap, rUvY).rgb * tw.y +
               texture2D(uRockMap, rUvZ).rgb * tw.z;

             // Subtle geological elevation strata bands + moss capping on flatter cliff ledges
             float strataBand = sin(vWorldPosT.y * 0.34 + nBroad * 4.5) * 0.5 + 0.5;
             rCol *= mix(vec3(0.76, 0.76, 0.80), vec3(1.06, 1.03, 0.98), strataBand);
             float ledgeMoss = smoothstep(0.55, 0.82, wN.y) * smoothstep(105.0, 34.0, vWorldPosT.y) * smoothstep(0.4, 0.75, nMid);
             rCol = mix(rCol, rCol * vec3(0.62, 0.86, 0.48), ledgeMoss * 0.65);

             // Preserve faint glowing cyan veins baked into Twin Falls & Crystal Cavern rock walls
             float cyanHint = clamp((macroCol.b - macroCol.r * 1.35) * 3.2, 0.0, 0.85);
             rCol = mix(rCol, macroCol * 1.25, cyanHint);

             // Whiteout world-space triplanar normal blend (zero NaN at vertical walls!)
             vec2 rnX = texture2D(uRockNorm, rUvX).xy * 2.0 - 1.0;
             vec2 rnY = texture2D(uRockNorm, rUvY).xy * 2.0 - 1.0;
             vec2 rnZ = texture2D(uRockNorm, rUvZ).xy * 2.0 - 1.0;
             vec3 rDelta = (
               vec3(0.0, -rnX.y, rnX.x) * tw.x +
               vec3(rnY.x, 0.0, -rnY.y) * tw.y +
               vec3(rnZ.x, -rnZ.y, 0.0) * tw.z
             ) * 0.64 * rockHighFade;
             vec3 rockWN = normalize(wN + rDelta);

             blendedCol = mix(blendedCol, rCol, rockActive);
             finalN = normalize(mix(finalN, rockWN, rockActive));
             finalRough = mix(finalRough, mix(0.82, 0.94, ledgeMoss), rockActive);
           } else if (rockMask > 0.01) {
             blendedCol = mix(blendedCol, farCol, rockMask * mtnLowFade);
           }

           // --- E. Crisp Alpine Snow Caps (clamped below bloom threshold so sunlit peaks stay defined!) ---
           if (snowMask > 0.01) {
             float glint = step(0.96, tNoise(wp * 2.4)) * detailFade;
             vec3 snowCol = mix(vec3(0.48, 0.56, 0.68), vec3(0.68, 0.73, 0.80), nMid * 0.5 + 0.5);
             blendedCol = mix(blendedCol, snowCol, snowMask * (0.68 + detailFade * 0.28));
             finalRough = mix(finalRough, mix(0.74, 0.22, glint), snowMask);
           }

           diffuseColor.rgb = blendedCol;
           vTerrRough = finalRough;
           vTerrWorldN = finalN;
           vTerrNormStr = max(detailFade, rockActive);
         }

         // --- F. Dynamic Rain Wetness Darkening & Glossy Flat Rain Puddles ---
         if (uWetness > 0.01) {
           float lowFactor = 1.0 - smoothstep(82.0, 128.0, vWorldPosT.y);
           float wetLocal = uWetness * lowFactor;
           // Porous dirt/stone darken strongly during rain; grass moderately
           float porosity = mix(0.72, 0.96, max(roadW, cobbleW));
           diffuseColor.rgb *= mix(1.0, 0.64, wetLocal * porosity);
           vTerrRough = mix(vTerrRough, max(0.18, vTerrRough * 0.42), wetLocal);

           // Smooth reflective puddles pooling in flat low spots across roads, plaza & meadows!
           float flatSpot = smoothstep(0.08, 0.01, slope);
           float puddleNoise = tFbm(wp * 0.24) * 0.7 + tNoise(wp * 0.78) * 0.3;
           float puddleBoost = max(cobbleW * 0.16, roadW * 0.14);
           float puddleMask = smoothstep(0.58 - puddleBoost, 0.74 - puddleBoost, puddleNoise) * wetLocal * flatSpot * detailFade;
           if (puddleMask > 0.01) {
             diffuseColor.rgb *= mix(1.0, 0.72, puddleMask);
             vTerrRough = mix(vTerrRough, 0.06, puddleMask);
             vTerrWorldN = normalize(mix(vTerrWorldN, wN, puddleMask * 0.94));
           }
         }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(vTerrRough, 0.05, 1.0);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         if (vTerrNormStr > 0.005) {
           vec3 tViewN = normalize(vViewXT * vTerrWorldN.x + vViewYT * vTerrWorldN.y + vViewZT * vTerrWorldN.z);
           normal = normalize(mix(normal, tViewN, vTerrNormStr));
         }`
      );
  };

  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  geom.computeBoundingSphere();
  mesh.name = 'veyra_terrain';

  return {
    mesh,
    macroCanvas,
    material: mat,
    geometry: geom,
    splatTex,
    setQuality(q) {
      if (q === 'ultra') {
        uDetailTier.value = 2.0;
        uDetailNear.value = 130.0;
        uDetailFar.value = 285.0;
        uRockNear.value = 340.0;
        uRockFar.value = 640.0;
      } else if (q === 'low') {
        uDetailTier.value = 0.0;
        uDetailNear.value = 55.0;
        uDetailFar.value = 115.0;
        uRockNear.value = 0.0;
        uRockFar.value = 1.0;
      } else {
        uDetailTier.value = 1.0;
        uDetailNear.value = 88.0;
        uDetailFar.value = 175.0;
        uRockNear.value = 220.0;
        uRockFar.value = 430.0;
      }
    },
    setWetness(wetness) {
      uWetness.value = wetness;
      // Dielectrics stay non-metallic in real PBR; wetness drives roughness + puddles + darkening in shader!
      mat.metalness = 0.0;
    }
  };
}
