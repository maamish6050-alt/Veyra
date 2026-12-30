// Chunked 3-Tier LOD Vegetation, Boulders & Glowing Cyan Crystal Veins
// Key stability & FPS architecture:
// - Divides the open world into frustum-culled spatial chunks (~125m for trees/rocks, ~95m for grass/flowers)
// - 3-Tier Tree LOD with hysteresis (zero flicker at boundaries!):
//     LOD0 (Near):    Full multi-tier alpha-cutout pine boughs / leaf clusters + bark trunk (shadows near camera)
//     LOD1 (Mid):     Opaque low-poly shaded conifer tiers / oak crown + trunk (NO alpha-discard overdraw!)
//     LOD2 (Distant): Ultra-light 4-sided pyramid / octahedral crown silhouette (zero shadow, ~12 tris/tree)
// - 2-Tier Boulder LOD (normal-mapped detail 1 dodecahedron -> unshadowed low-poly detail 0 rock)
// - Distance-culled Wind-Animated Grass Tufts & Wildflowers with smooth shader distance sink (zero pop-in!)
// - Zero per-frame heap allocations + live adaptive LOD scaling via setQuality/setLodScale!

import * as THREE from 'three';
import {
  WORLD_PLAY_RADIUS,
  WATER_LEVEL,
  LOCATIONS,
  CASTLE_DISTRICT_HOUSES,
  getTerrainHeight,
  getTerrainSlope,
  getRoadDistance,
  getWaterDistance,
  isClearForStructure
} from './terrainData.js';
import { createSeededRandom } from '../utils/noise.js';
import { clamp, dist2D } from '../utils/helpers.js';

function mergeBufferGeometriesSimple(geoms) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geoms) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIdx);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geoms) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    positions.set(pos.array, vOffset * 3);
    if (norm) normals.set(norm.array, vOffset * 3);
    if (uv) uvs.set(uv.array, vOffset * 2);
    if (g.index) {
      for (let k = 0; k < g.index.count; k++) {
        indices[iOffset + k] = g.index.array[k] + vOffset;
      }
      iOffset += g.index.count;
    } else {
      for (let k = 0; k < pos.count; k++) {
        indices[iOffset + k] = vOffset + k;
      }
      iOffset += pos.count;
    }
    vOffset += pos.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

// LOD0 Pine: layered intersecting alpha-cutout bough cards
function buildPineFoliageLOD0() {
  const cards = [];
  const tiers = [
    { y: 3.1, r: 2.35, h: 2.9, count: 6, tilt: 0.92 },
    { y: 4.8, r: 2.0, h: 2.5, count: 6, tilt: 0.86 },
    { y: 6.4, r: 1.55, h: 2.2, count: 5, tilt: 0.78 },
    { y: 7.9, r: 1.08, h: 1.85, count: 4, tilt: 0.66 },
    { y: 9.1, r: 0.55, h: 1.45, count: 3, tilt: 0.45 }
  ];
  for (let ti = 0; ti < tiers.length; ti++) {
    const t = tiers[ti];
    for (let i = 0; i < t.count; i++) {
      const a = (i / t.count) * Math.PI * 2 + ti * 0.55;
      const g = new THREE.PlaneGeometry(t.r * 1.45, t.h);
      g.translate(0, t.h * 0.42, 0);
      g.rotateX(t.tilt);
      g.rotateY(a);
      g.translate(0, t.y, 0);
      cards.push(g);
    }
  }
  return mergeBufferGeometriesSimple(cards);
}

// LOD1 Pine: opaque 3-tier shaded conifer silhouette (NO alphaTest overdraw!)
function buildPineFoliageLOD1() {
  const c1 = new THREE.ConeGeometry(2.65, 3.6, 6); c1.translate(0, 4.4, 0);
  const c2 = new THREE.ConeGeometry(2.05, 3.2, 6); c2.translate(0, 6.4, 0);
  const c3 = new THREE.ConeGeometry(1.3, 2.8, 5);  c3.translate(0, 8.2, 0);
  return mergeBufferGeometriesSimple([c1, c2, c3]);
}

// LOD2 Pine: ultra-cheap single 4-sided pyramid (4 side tris + base) for distant ridges
function buildPineFoliageLOD2() {
  const c = new THREE.ConeGeometry(2.55, 8.4, 4);
  c.translate(0, 5.4, 0);
  return c;
}

// LOD0 Broadleaf Oak: dense overlapping leaf cluster cards
function buildOakCanopyLOD0() {
  const cards = [];
  const rng = createSeededRandom(442);
  for (let i = 0; i < 14; i++) {
    const rad = i < 4 ? 0.55 : 1.55 + rng() * 0.9;
    const ang = (i / 14) * Math.PI * 2 + rng() * 0.4;
    const y = i < 4 ? 6.4 + rng() * 0.75 : 4.7 + rng() * 1.7;
    const s = 2.65 + rng() * 1.05;
    const g = new THREE.PlaneGeometry(s, s * 0.85);
    g.rotateX((rng() - 0.5) * 1.1);
    g.rotateY(rng() * Math.PI * 2);
    g.rotateZ((rng() - 0.5) * 0.6);
    g.translate(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    cards.push(g);
  }
  return mergeBufferGeometriesSimple(cards);
}

// LOD1 Broadleaf Oak: 3 opaque low-poly organic lobes (zero alpha overdraw!)
function buildOakCanopyLOD1() {
  const a = new THREE.IcosahedronGeometry(2.45, 0); a.scale(1.15, 0.78, 1.08); a.translate(0, 5.5, 0);
  const b = new THREE.IcosahedronGeometry(1.75, 0); b.translate(1.4, 4.9, 0.6);
  const c = new THREE.IcosahedronGeometry(1.65, 0); c.translate(-1.35, 5.05, -0.55);
  return mergeBufferGeometriesSimple([a, b, c]);
}

// LOD2 Broadleaf Oak: single low-poly crown
function buildOakCanopyLOD2() {
  const g = new THREE.OctahedronGeometry(2.85, 0);
  g.scale(1.1, 0.82, 1.05);
  g.translate(0, 5.3, 0);
  return g;
}

// Wind-sway patch on MeshStandardMaterial vertex shader
function attachWindSway(mat, uTime, amp = 0.03, freq = 1.4, baseHeight = 3.0) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wBase = vec4(0.0, 0.0, 0.0, 1.0);
         #ifdef USE_INSTANCING
           wBase = instanceMatrix * wBase;
         #endif
         float hFactor = max(0.0, transformed.y - ${baseHeight.toFixed(2)});
         float sway = sin(uWindTime * ${freq.toFixed(2)} + wBase.x * 0.25 + wBase.z * 0.22) * ${amp.toFixed(3)} * hFactor;
         transformed.x += sway;
         transformed.z += sway * 0.65;`
      );
  };
}

// Wind sway + smooth distance sink so grass fades into ground with ZERO jarring pop-in!
function attachGrassLodSway(mat, uTime, uGrassFadeStart, uGrassFadeEnd) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = uTime;
    shader.uniforms.uGrassStart = uGrassFadeStart;
    shader.uniforms.uGrassEnd = uGrassFadeEnd;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;
         uniform float uGrassStart;
         uniform float uGrassEnd;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 wBase = vec4(0.0, 0.0, 0.0, 1.0);
         #ifdef USE_INSTANCING
           wBase = instanceMatrix * wBase;
         #endif
         float gDist = distance(wBase.xyz, cameraPosition);
         float gScale = 1.0 - smoothstep(uGrassStart, uGrassEnd, gDist);
         transformed.y *= gScale;
         float hFactor = max(0.0, transformed.y);
         float sway = sin(uWindTime * 2.2 + wBase.x * 0.28 + wBase.z * 0.24) * 0.22 * hFactor;
         transformed.x += sway;
         transformed.z += sway * 0.65;`
      );
  };
}

function buildInstancedChunkMesh(items, geometry, material, castShadow, receiveShadow, dummy, col) {
  if (items.length === 0) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.frustumCulled = false; // Handled at chunk bounding-sphere level!
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.rx || 0, p.rot || 0, p.rz || 0);
    dummy.scale.set(p.sx, p.sy, p.sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (p.cr !== undefined) {
      col.setRGB(p.cr, p.cg, p.cb);
      mesh.setColorAt(i, col);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

export function createVegetationSystem(textures, collisions, quality = 'high') {
  const group = new THREE.Group();
  group.name = 'vegetation_system';
  const rng = createSeededRandom(2026);
  const uTime = { value: 0 };
  const uWindAmp = { value: 1.0 };
  const uGrassFadeStart = { value: 76 };
  const uGrassFadeEnd = { value: 112 };

  // Dynamic distance settings scaled cleanly by quality preset & adaptive scaler
  const config = {
    quality,
    lodScale: 1.0,
    lod0Dist: 120,
    lod1Dist: 235,
    grassDist: 112,
    flowerDist: 78,
    rockLod0Dist: 118,
    enableShadows: quality !== 'low',
    hysteresis: 12
  };

  function recomputeDistances() {
    const base =
      config.quality === 'ultra'
        ? { l0: 162, l1: 480, g: 118, f: 96, r: 160, sh: true }
        : config.quality === 'high'
          ? { l0: 108, l1: 360, g: 78, f: 68, r: 112, sh: true }
          : { l0: 56, l1: 210, g: 42, f: 24, r: 58, sh: false };
    const s = clamp(config.lodScale, 0.52, 1.0);
    config.lod0Dist = base.l0 * s;
    config.lod1Dist = base.l1 * (0.72 + s * 0.28);
    config.grassDist = base.g * s;
    config.flowerDist = base.f * s;
    config.rockLod0Dist = base.r * s;
    config.enableShadows = base.sh && s > 0.6;
    uGrassFadeStart.value = Math.max(14, config.grassDist * 0.66);
    uGrassFadeEnd.value = Math.max(20, config.grassDist);
  }
  recomputeDistances();

  // --- Shared PBR & LOD Materials ---
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.bark.map,
    normalMap: textures.bark.normalMap,
    normalScale: new THREE.Vector2(2.8, 2.8),
    roughnessMap: textures.bark.roughnessMap,
    aoMap: textures.bark.aoMap,
    aoMapIntensity: 0.92,
    roughness: 1.0,
    metalness: 0.0,
    color: '#cbbba6'
  });
  const barkMatSimple = new THREE.MeshStandardMaterial({
    map: textures.bark.map,
    color: '#c0ae96',
    roughness: 0.96,
    metalness: 0.0
  });

  const pineLeafLOD0Mat = new THREE.MeshStandardMaterial({
    map: textures.pineBough,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.0
  });
  attachWindSway(pineLeafLOD0Mat, uTime, 0.025, 1.35, 3.0);

  // Opaque matte conifer crown for LOD1/LOD2 — zero alpha-test overdraw!
  const pineLeafSolidMat = new THREE.MeshStandardMaterial({
    color: '#3c5a37',
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true
  });

  const oakLeafLOD0Mat = new THREE.MeshStandardMaterial({
    map: textures.leafCluster,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0
  });
  attachWindSway(oakLeafLOD0Mat, uTime, 0.032, 1.5, 4.0);

  const oakLeafSolidMat = new THREE.MeshStandardMaterial({
    color: '#58783e',
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true
  });

  // --- Shared Geometries (reused across all chunks!) ---
  const tileTrunkUV = (geo, uScale = 1.4, vScale = 2.4) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale);
    return geo;
  };
  const pineTrunkGeo = tileTrunkUV(new THREE.CylinderGeometry(0.18, 0.42, 7.6, 7), 1.35, 2.5);
  pineTrunkGeo.translate(0, 3.6, 0);
  const pineTrunkSimpleGeo = tileTrunkUV(new THREE.CylinderGeometry(0.22, 0.44, 6.2, 5), 1.2, 2.0);
  pineTrunkSimpleGeo.translate(0, 3.0, 0);
  const pineFoliage0 = buildPineFoliageLOD0();
  const pineFoliage1 = buildPineFoliageLOD1();
  const pineFoliage2 = buildPineFoliageLOD2();

  const oakTrunkGeo = tileTrunkUV(new THREE.CylinderGeometry(0.28, 0.56, 5.2, 7), 1.6, 1.9);
  oakTrunkGeo.translate(0, 2.4, 0);
  const oakTrunkSimpleGeo = tileTrunkUV(new THREE.CylinderGeometry(0.3, 0.55, 4.4, 5), 1.4, 1.6);
  oakTrunkSimpleGeo.translate(0, 2.1, 0);
  const oakCanopy0 = buildOakCanopyLOD0();
  const oakCanopy1 = buildOakCanopyLOD1();
  const oakCanopy2 = buildOakCanopyLOD2();

  // --- 1. Scatter Trees across the 10× Open World into Spatial Chunks (220m chunks) ---
  const TREE_CHUNK = 220;
  const treeChunksMap = new Map();
  const getTreeBucket = (x, z) => {
    const cx = Math.floor(x / TREE_CHUNK);
    const cz = Math.floor(z / TREE_CHUNK);
    const k = `${cx},${cz}`;
    let b = treeChunksMap.get(k);
    if (!b) {
      b = { cx, cz, pines: [], oaks: [], minY: 999, maxY: -999 };
      treeChunksMap.set(k, b);
    }
    return b;
  };

  const targetPines = 1150;
  const targetOaks = 420;
  let totalPines = 0;
  let totalOaks = 0;

  // Exact rotated footprint exclusion for the Royal Castle (courtyard, towers, walls & grand stairs)
  // so no trees, bushes, grass, wildflowers, or boulders spawn inside it.
  const castleBx = 115;
  const castleBz = -105;
  const castleRotY = Math.atan2(-castleBx, -castleBz);
  const castleCos = Math.cos(castleRotY);
  const castleSin = Math.sin(castleRotY);
  const isInsideCastle = (x, z, pad = 0) => {
    const dx = x - castleBx;
    const dz = z - castleBz;
    const lx = dx * castleCos - dz * castleSin;
    const lz = dx * castleSin + dz * castleCos;
    return Math.abs(lx) < 24.5 + pad && lz > -24.5 - pad && lz < 33.0 + pad;
  };
  // Erase ALL trees, bushes, grass, wildflowers & boulders from every new Royal District house plot
  // AND the enclosed Golden Acre Farmlands crop compound (no wild grass poking through crops!)
  const farmCx = LOCATIONS.farmlands.x;
  const farmCz = LOCATIONS.farmlands.z;
  const isInsideFarmPlot = (x, z, pad = 0) =>
    x > farmCx - 17.0 - pad && x < farmCx + 15.5 + pad &&
    z > farmCz - 14.5 - pad && z < farmCz + 24.5 + pad;

  const isInsideDistrictHouse = (x, z, pad = 0) => {
    if (isInsideFarmPlot(x, z, pad)) return true;
    for (let i = 0; i < CASTLE_DISTRICT_HOUSES.length; i++) {
      const h = CASTLE_DISTRICT_HOUSES[i];
      if (Math.hypot(x - h.bx, z - h.bz) < (h.clearR || 12.5) + pad) return true;
    }
    return false;
  };

  // Move buildingZones BEFORE tree loop so ZERO trees ever spawn inside ANY cottage!
  const buildingZones = [
    [0, -22.5, 6.2], [-26, 18, 9.2], [26, -26, 8.2], [-24, -24, 8.0],
    [34, -4, 8.4], [10, 42, 7.8], [-20, 54, 8.2], [74, 6, 8.2],
    [28, 24, 8.4], [-108, -6, 15.0], [-10, 28, 9.8],
    [48, -24, 7.8], [54, 28, 7.8], [22, 58, 7.6], [-6, -54, 7.6],
    [-108, 28, 7.8], [-122, -32, 7.8], [44, -52, 8.0], [-16, -70, 8.2],
    [LOCATIONS.sunkenRuins.x, LOCATIONS.sunkenRuins.z, 26],
    [LOCATIONS.crystalCavern.x + 8, LOCATIONS.crystalCavern.z, 18]
  ];
  const isNearBuilding = (x, z, pad = 0) => {
    if (isInsideCastle(x, z, pad + 0.8)) return true;
    if (isInsideDistrictHouse(x, z, pad + 0.4)) return true;
    for (let i = 0; i < buildingZones.length; i++) {
      const bz = buildingZones[i];
      if (Math.hypot(x - bz[0], z - bz[1]) < bz[2] + pad) return true;
    }
    return false;
  };

  for (let attempt = 0; attempt < 9500 && (totalPines < targetPines || totalOaks < targetOaks); attempt++) {
    // Cluster 40% richly inside inner valley & around town/landmarks, 60% across vast 10× outer forests!
    const spread = rng() < 0.4 ? 380 : WORLD_PLAY_RADIUS * 0.96;
    const x = (rng() - 0.5) * spread * 2;
    const z = (rng() - 0.5) * spread * 2;
    const dCenter = Math.hypot(x, z);
    if (dCenter > WORLD_PLAY_RADIUS - 35) continue;
    if (isNearBuilding(x, z, 3.0)) continue;

    if (!isClearForStructure(x, z, 3.0)) {
      if (!(dCenter > 65 && dCenter < 110 && getRoadDistance(x, z) > 6.5 && getWaterDistance(x, z) > 6.0 && rng() < 0.08)) {
        continue;
      }
    }

    const y = getTerrainHeight(x, z);
    const slope = getTerrainSlope(x, z);
    if (y < WATER_LEVEL + 0.9 || y > 96 || slope > 0.34) continue;
    if (z < -490 && z > -570 && Math.abs(x - 10) < 155) continue;

    const nearRuins = dist2D(x, z, LOCATIONS.sunkenRuins.x, LOCATIONS.sunkenRuins.z) < 130;
    const nearTown = dCenter < 160;
    const wantOak = nearRuins || (nearTown && rng() < 0.62) || (y < 18 && rng() < 0.3);

    const b = getTreeBucket(x, z);
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;

    if (wantOak && totalOaks < targetOaks) {
      const s = (nearRuins ? 1.32 : 0.9) + rng() * 0.62;
      const shade = 0.78 + rng() * 0.34;
      const warm = rng() < 0.2 ? 0.14 : 0;
      b.oaks.push({ x, y: y - 0.25, z, rot: rng() * Math.PI * 2, sx: s, sy: s, sz: s, cr: shade + warm, cg: shade * 1.02, cb: shade * 0.84 });
      collisions.addCylinder(x, z, 0.52 * s, y - 1, y + 6 * s);
      totalOaks++;
    } else if (!wantOak && totalPines < targetPines) {
      const s = 0.85 + rng() * 0.92;
      const shade = 0.78 + rng() * 0.34;
      b.pines.push({ x, y: y - 0.25, z, rx: (rng() - 0.5) * 0.04, rot: rng() * Math.PI * 2, rz: (rng() - 0.5) * 0.04, sx: s, sy: s * (0.92 + rng() * 0.2), sz: s, cr: shade * 0.92, cg: shade * 1.02, cb: shade * 0.9 });
      collisions.addCylinder(x, z, 0.44 * s, y - 1, y + 8 * s);
      totalPines++;
    }
  }

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const treeChunks = [];

  for (const b of treeChunksMap.values()) {
    const centerX = (b.cx + 0.5) * TREE_CHUNK;
    const centerZ = (b.cz + 0.5) * TREE_CHUNK;
    const centerY = (b.minY + b.maxY) * 0.5 + 5;
    const sphere = new THREE.Sphere(new THREE.Vector3(centerX, centerY, centerZ), Math.hypot(TREE_CHUNK * 0.55, (b.maxY - b.minY) * 0.5 + 14));

    const lod0Grp = new THREE.Group();
    const lod1Grp = new THREE.Group();
    const lod2Grp = new THREE.Group();

    const pTr0 = buildInstancedChunkMesh(b.pines, pineTrunkGeo, barkMat, true, true, dummy, col);
    // Avoid expensive alphaTest discard shadow-map overdraw on leaf cards (trunks still cast grounded shadows!)
    const pLf0 = buildInstancedChunkMesh(b.pines, pineFoliage0, pineLeafLOD0Mat, false, true, dummy, col);
    const oTr0 = buildInstancedChunkMesh(b.oaks, oakTrunkGeo, barkMat, true, true, dummy, col);
    const oLf0 = buildInstancedChunkMesh(b.oaks, oakCanopy0, oakLeafLOD0Mat, false, true, dummy, col);
    [pTr0, pLf0, oTr0, oLf0].forEach((m) => m && lod0Grp.add(m));

    const pTr1 = buildInstancedChunkMesh(b.pines, pineTrunkSimpleGeo, barkMatSimple, false, false, dummy, col);
    const pLf1 = buildInstancedChunkMesh(b.pines, pineFoliage1, pineLeafSolidMat, false, true, dummy, col);
    const oTr1 = buildInstancedChunkMesh(b.oaks, oakTrunkSimpleGeo, barkMatSimple, false, false, dummy, col);
    const oLf1 = buildInstancedChunkMesh(b.oaks, oakCanopy1, oakLeafSolidMat, false, true, dummy, col);
    [pTr1, pLf1, oTr1, oLf1].forEach((m) => m && lod1Grp.add(m));

    const pLf2 = buildInstancedChunkMesh(b.pines, pineFoliage2, pineLeafSolidMat, false, false, dummy, col);
    const oLf2 = buildInstancedChunkMesh(b.oaks, oakCanopy2, oakLeafSolidMat, false, false, dummy, col);
    [pLf2, oLf2].forEach((m) => m && lod2Grp.add(m));

    lod0Grp.visible = false;
    lod1Grp.visible = false;
    lod2Grp.visible = false;
    group.add(lod0Grp, lod1Grp, lod2Grp);

    treeChunks.push({
      center: sphere.center,
      sphere,
      lod0Grp,
      lod1Grp,
      lod2Grp,
      shadowMeshes: [pTr0, oTr0].filter(Boolean),
      currentTier: -1
    });
  }

  // --- 2. Ultra-Realistic Multi-Blade Arched Meadow Grass Tufts (256px tapering blades + root AO + sunlit tips!) ---
  const makeGrassCard = (rotY, tiltX, offX, offZ, w, h) => {
    const g = new THREE.PlaneGeometry(w, h, 1, 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i) + h * 0.5;
      const t = py / h;
      // Gently arch blades outward as they rise & narrow slightly toward tips
      pos.setY(i, py);
      pos.setZ(i, pos.getZ(i) + t * t * tiltX);
      pos.setX(i, pos.getX(i) * (1.0 - t * 0.16));
    }
    g.computeVertexNormals();
    g.rotateY(rotY);
    g.translate(offX, 0, offZ);
    return g;
  };
  const grassGeo = mergeBufferGeometriesSimple([
    makeGrassCard(0.0, 0.18, 0.0, -0.06, 1.15, 0.86),
    makeGrassCard(Math.PI * 0.5, 0.22, 0.07, 0.0, 1.1, 0.78),
    makeGrassCard(Math.PI * 0.25, 0.16, -0.05, 0.05, 1.05, 0.92),
    makeGrassCard(-Math.PI * 0.25, 0.2, 0.05, 0.05, 1.0, 0.72)
  ]);

  const gc = document.createElement('canvas');
  gc.width = 256; gc.height = 256;
  const gctx = gc.getContext('2d');
  gctx.clearRect(0, 0, 256, 256);
  // 64 crisp tapering curved meadow grass blades with dark root AO, natural olive/emerald body & sunlit golden-green tips!
  for (let i = 0; i < 64; i++) {
    const bx = 10 + rng() * 236;
    const h = 115 + rng() * 130;
    const tipX = bx + (rng() - 0.5) * 76;
    const tipY = 256 - h;
    const cx = (bx + tipX) * 0.5 + (rng() - 0.5) * 28;
    const cy = 256 - h * 0.52;
    const baseW = 4.2 + rng() * 3.8;
    const dryTip = rng() < 0.18;

    const grd = gctx.createLinearGradient(bx, 256, tipX, tipY);
    grd.addColorStop(0.0, `rgb(${Math.floor(26 + rng() * 16)},${Math.floor(46 + rng() * 18)},${Math.floor(14 + rng() * 10)})`);
    grd.addColorStop(0.45, `rgb(${Math.floor(60 + rng() * 30)},${Math.floor(104 + rng() * 36)},${Math.floor(26 + rng() * 16)})`);
    if (dryTip) {
      grd.addColorStop(0.82, `rgb(${Math.floor(148 + rng() * 28)},${Math.floor(156 + rng() * 24)},${Math.floor(54 + rng() * 18)})`);
      grd.addColorStop(1.0, `rgb(${Math.floor(190 + rng() * 32)},${Math.floor(176 + rng() * 28)},${Math.floor(82 + rng() * 22)})`);
    } else {
      grd.addColorStop(0.8, `rgb(${Math.floor(102 + rng() * 34)},${Math.floor(148 + rng() * 34)},${Math.floor(42 + rng() * 18)})`);
      grd.addColorStop(1.0, `rgb(${Math.floor(146 + rng() * 38)},${Math.floor(182 + rng() * 32)},${Math.floor(62 + rng() * 22)})`);
    }
    gctx.fillStyle = grd;
    gctx.beginPath();
    gctx.moveTo(bx - baseW * 0.5, 256);
    gctx.quadraticCurveTo(cx - baseW * 0.28, cy, tipX, tipY);
    gctx.quadraticCurveTo(cx + baseW * 0.28, cy, bx + baseW * 0.5, 256);
    gctx.closePath();
    gctx.fill();
  }
  const grassTex = new THREE.CanvasTexture(gc);
  grassTex.colorSpace = THREE.SRGBColorSpace;
  grassTex.anisotropy = 4;

  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0
  });
  attachGrassLodSway(grassMat, uTime, uGrassFadeStart, uGrassFadeEnd);

  const GRASS_CHUNK = 90;
  const grassMap = new Map();
  let gi = 0;
  for (let a = 0; a < 14000 && gi < 4400; a++) {
    const r = Math.pow(rng(), 0.72) * 265;
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (r < 17.5 || getRoadDistance(x, z) < 3.6 || getWaterDistance(x, z) < 1.2 || isNearBuilding(x, z, 0.4)) continue;
    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.3 || y > 38 || getTerrainSlope(x, z) > 0.36) continue;
    const cx = Math.floor(x / GRASS_CHUNK);
    const cz = Math.floor(z / GRASS_CHUNK);
    const k = `${cx},${cz}`;
    let b = grassMap.get(k);
    if (!b) {
      b = { cx, cz, items: [], minY: 999, maxY: -999 };
      grassMap.set(k, b);
    }
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
    const s = 0.78 + rng() * 0.88;
    const tint = 0.78 + rng() * 0.38;
    const warmDry = rng() < 0.16 ? 0.14 : 0.0;
    b.items.push({ x, y: y - 0.06, z, rot: rng() * Math.PI, sx: s, sy: s * (0.76 + rng() * 0.68), sz: s, cr: tint * (0.94 + warmDry), cg: tint * (1.04 + warmDry * 0.35), cb: tint * (0.82 - warmDry * 0.25) });
    gi++;
  }
  // Dense low foreground meadow turf carpet around Greenhollow outskirts & Royal District borders
  let giClose = 0;
  for (let a = 0; a < 9000 && giClose < 2600; a++) {
    const r = 16.5 + Math.pow(rng(), 0.62) * 112;
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (getRoadDistance(x, z) < 3.1 || getWaterDistance(x, z) < 1.0 || isNearBuilding(x, z, 0.35)) continue;
    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.28 || y > 36 || getTerrainSlope(x, z) > 0.38) continue;
    const cx = Math.floor(x / GRASS_CHUNK);
    const cz = Math.floor(z / GRASS_CHUNK);
    const k = `${cx},${cz}`;
    let b = grassMap.get(k);
    if (!b) {
      b = { cx, cz, items: [], minY: 999, maxY: -999 };
      grassMap.set(k, b);
    }
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
    const s = 0.62 + rng() * 0.56;
    const tint = 0.72 + rng() * 0.36;
    const warmDry = rng() < 0.2 ? 0.16 : 0.0;
    b.items.push({ x, y: y - 0.08, z, rot: rng() * Math.PI, sx: s * 1.15, sy: s * (0.58 + rng() * 0.36), sz: s * 1.15, cr: tint * (0.94 + warmDry), cg: tint * (1.03 + warmDry * 0.3), cb: tint * (0.8 - warmDry * 0.22) });
    giClose++;
  }

  const grassChunks = [];
  for (const b of grassMap.values()) {
    const m = buildInstancedChunkMesh(b.items, grassGeo, grassMat, false, true, dummy, col);
    if (!m) continue;
    const center = new THREE.Vector3((b.cx + 0.5) * GRASS_CHUNK, (b.minY + b.maxY) * 0.5, (b.cz + 0.5) * GRASS_CHUNK);
    const radius = Math.hypot(GRASS_CHUNK * 0.55, (b.maxY - b.minY) * 0.5 + 4);
    m.visible = false;
    group.add(m);
    grassChunks.push({ mesh: m, fullCount: m.count, center, radius, sphere: new THREE.Sphere(center, radius) });
  }

  // --- 3. Chunked 2-Tier Boulder LOD ---
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.cliffRock.map,
    normalMap: textures.cliffRock.normalMap,
    roughnessMap: textures.cliffRock.roughnessMap,
    aoMap: textures.cliffRock.aoMap,
    aoMapIntensity: 0.92,
    normalScale: new THREE.Vector2(1.7, 1.7),
    roughness: 0.92,
    metalness: 0.04
  });
  const rockMatSimple = new THREE.MeshStandardMaterial({
    color: '#737673',
    roughness: 0.92,
    flatShading: true
  });

  const makeBoulderGeo = (detail) => {
    const g = new THREE.DodecahedronGeometry(1.0, detail);
    const bp = g.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const vx = bp.getX(i), vy = bp.getY(i), vz = bp.getZ(i);
      const n = 0.78 + 0.35 * Math.sin(vx * 3.1 + vy * 2.2) * Math.cos(vz * 2.7);
      bp.setXYZ(i, vx * n, vy * n * 0.72, vz * n);
    }
    g.computeVertexNormals();
    return g;
  };
  const boulderGeo0 = makeBoulderGeo(1);
  const boulderGeo1 = makeBoulderGeo(0);

  const rockMap = new Map();
  let ri = 0;
  for (let a = 0; a < 1400 && ri < 220; a++) {
    const x = (rng() - 0.5) * WORLD_PLAY_RADIUS * 1.8;
    const z = (rng() - 0.5) * WORLD_PLAY_RADIUS * 1.8;
    if (Math.hypot(x, z) < 38 || getRoadDistance(x, z) < 4.5 || isInsideCastle(x, z, 3.0) || isInsideDistrictHouse(x, z, 2.5)) continue;
    const y = getTerrainHeight(x, z);
    const wd = getWaterDistance(x, z);
    if (!(wd < 8 || getTerrainSlope(x, z) > 0.24 || y > 20 || rng() < 0.14)) continue;
    if (wd < -1.5) continue;
    const s = 0.7 + rng() * 2.4;
    const cx = Math.floor(x / TREE_CHUNK);
    const cz = Math.floor(z / TREE_CHUNK);
    const k = `${cx},${cz}`;
    let b = rockMap.get(k);
    if (!b) {
      b = { cx, cz, items: [], minY: 999, maxY: -999 };
      rockMap.set(k, b);
    }
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
    b.items.push({
      x, y: y - s * 0.18, z,
      rx: rng() * 0.5, rot: rng() * Math.PI * 2, rz: rng() * 0.5,
      sx: s * (0.9 + rng() * 0.5), sy: s * (0.65 + rng() * 0.45), sz: s * (0.85 + rng() * 0.5)
    });
    if (s > 1.2) collisions.addCylinder(x, z, s * 0.78, y - 1, y + s * 1.2);
    ri++;
  }
  const rockChunks = [];
  for (const b of rockMap.values()) {
    const lod0 = buildInstancedChunkMesh(b.items, boulderGeo0, rockMat, true, true, dummy, col);
    const lod1 = buildInstancedChunkMesh(b.items, boulderGeo1, rockMatSimple, false, false, dummy, col);
    const center = new THREE.Vector3((b.cx + 0.5) * TREE_CHUNK, (b.minY + b.maxY) * 0.5, (b.cz + 0.5) * TREE_CHUNK);
    const sphere = new THREE.Sphere(center, Math.hypot(TREE_CHUNK * 0.55, (b.maxY - b.minY) * 0.5 + 8));
    if (lod0) { lod0.visible = false; group.add(lod0); }
    if (lod1) { lod1.visible = false; group.add(lod1); }
    rockChunks.push({ lod0, lod1, sphere, center });
  }

  // --- 4. Signature Glowing Cyan Crystal Veins on Cliffs (Single InstancedMesh!) ---
  const crystalMat = new THREE.MeshStandardMaterial({
    color: '#4defff',
    emissive: '#14b8e6',
    emissiveIntensity: 1.55,
    roughness: 0.15,
    metalness: 0.25
  });
  const crystalGeo = new THREE.OctahedronGeometry(0.65, 0);
  crystalGeo.scale(0.65, 2.2, 0.65);

  const veinSpots = [
    [-110, -490], [-72, -558], [-25, -562], [32, -508], [92, -498], [148, -482],
    [-210, -410], [-360, -390], [-510, -460],
    [442, -308], [475, -280], [510, -320], [492, -338], [360, -242],
    [382, 368], [465, 368]
  ];
  const crystalItems = [];
  for (const [vx, vz] of veinSpots) {
    if (getRoadDistance(vx, vz) < 4.5) continue;
    const vy = getTerrainHeight(vx, vz);
    if (vy < WATER_LEVEL + 0.8) continue;
    for (let k = 0; k < 5; k++) {
      const s = 0.55 + rng() * 0.95;
      crystalItems.push({
        x: vx + (rng() - 0.5) * 3.2,
        y: vy + 0.3 + rng() * 2.2,
        z: vz + (rng() - 0.5) * 3.2,
        rx: (rng() - 0.5) * 1.1, rot: rng() * Math.PI, rz: (rng() - 0.5) * 1.1,
        sx: s, sy: s, sz: s
      });
    }
  }
  const crystalMesh = buildInstancedChunkMesh(crystalItems, crystalGeo, crystalMat, false, false, dummy, col);
  if (crystalMesh) group.add(crystalMesh);

  // --- 5. Realistic Painted Multi-Petal Wildflowers + Lush Leafy Shrubs/Bushes ("Jhariyan") ---
  // Painted 5-petal wildflower card texture (ZERO solid square planes!)
  const fc = document.createElement('canvas');
  fc.width = 128; fc.height = 128;
  const fctx = fc.getContext('2d');
  fctx.clearRect(0, 0, 128, 128);
  // Stems & tiny green leaves underneath petals
  fctx.strokeStyle = '#3f6e2f'; fctx.lineWidth = 4;
  for (const [fx, fy] of [[38, 70], [84, 62], [62, 42]]) {
    fctx.beginPath(); fctx.moveTo(64, 122); fctx.quadraticCurveTo(fx, 98, fx, fy); fctx.stroke();
  }
  fctx.fillStyle = '#4e8436';
  fctx.beginPath(); fctx.ellipse(48, 102, 16, 7, -0.6, 0, Math.PI * 2); fctx.fill();
  fctx.beginPath(); fctx.ellipse(82, 100, 15, 7, 0.5, 0, Math.PI * 2); fctx.fill();
  // 3 painted 5-petal blossoms (center tinted white so instanceColor tints cleanly!)
  for (const [bx, by, br] of [[38, 64, 16], [84, 56, 14], [62, 36, 18]]) {
    fctx.fillStyle = '#ffffff';
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      fctx.beginPath(); fctx.ellipse(bx + Math.cos(pa) * br * 0.72, by + Math.sin(pa) * br * 0.72, br * 0.55, br * 0.36, pa, 0, Math.PI * 2); fctx.fill();
    }
    fctx.fillStyle = '#ffd242';
    fctx.beginPath(); fctx.arc(bx, by, br * 0.32, 0, Math.PI * 2); fctx.fill();
  }
  const flowerTex = new THREE.CanvasTexture(fc);
  flowerTex.colorSpace = THREE.SRGBColorSpace;

  const flowerGeo1 = new THREE.PlaneGeometry(0.95, 0.85); flowerGeo1.translate(0, 0.38, 0);
  const flowerGeo2 = new THREE.PlaneGeometry(0.95, 0.85); flowerGeo2.translate(0, 0.38, 0); flowerGeo2.rotateY(Math.PI / 2);
  const flowerGeo = mergeBufferGeometriesSimple([flowerGeo1, flowerGeo2]);
  const flowerMat = new THREE.MeshStandardMaterial({
    map: flowerTex,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.85
  });
  attachGrassLodSway(flowerMat, uTime, uGrassFadeStart, uGrassFadeEnd);

  const flowerItems = [];
  const fPalette = [0xf7eb72, 0xf7f9fc, 0x94c2ff, 0xf78fa4, 0xffa652, 0xc39bff];
  for (let a = 0; a < 2400 && flowerItems.length < 760; a++) {
    const r = 18 + Math.pow(rng(), 0.75) * 245;
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (getRoadDistance(x, z) < 3.8 || getWaterDistance(x, z) < 1.8 || isNearBuilding(x, z, 0.6)) continue;
    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.5 || y > 28 || getTerrainSlope(x, z) > 0.34) continue;
    const s = 0.72 + rng() * 0.72;
    col.setHex(fPalette[Math.floor(rng() * fPalette.length)]);
    flowerItems.push({ x, y: y - 0.04, z, rot: rng() * Math.PI * 2, sx: s, sy: s, sz: s, cr: col.r, cg: col.g, cb: col.b });
  }
  const flowerMesh = buildInstancedChunkMesh(flowerItems, flowerGeo, flowerMat, false, false, dummy, col);
  if (flowerMesh) group.add(flowerMesh);

  // Lush Multi-Layered Shrubs / Bushes ("Jhariyan") around village edges, riverbanks & meadows!
  const bushCards = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (i % 2) * 0.28;
    const g = new THREE.PlaneGeometry(1.75, 1.35);
    g.translate(0, 0.55, 0);
    g.rotateX(0.32 + (i % 2) * 0.25);
    g.rotateY(a);
    bushCards.push(g);
  }
  const bushGeo = mergeBufferGeometriesSimple(bushCards);
  const bushMat = new THREE.MeshStandardMaterial({
    map: textures.leafCluster,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.86
  });
  attachWindSway(bushMat, uTime, 0.025, 1.4, 0.15);

  const bushItems = [];
  for (let a = 0; a < 2800 && bushItems.length < 360; a++) {
    const r = 20 + Math.pow(rng(), 0.78) * 320;
    const ang = rng() * Math.PI * 2;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (getRoadDistance(x, z) < 4.4 || getWaterDistance(x, z) < 2.6 || isNearBuilding(x, z, 1.5)) continue;
    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.6 || y > 38 || getTerrainSlope(x, z) > 0.36) continue;
    const s = 0.72 + rng() * 0.88;
    const shade = 0.78 + rng() * 0.36;
    bushItems.push({
      x, y: y - 0.12, z, rot: rng() * Math.PI * 2,
      sx: s * (1.0 + rng() * 0.32), sy: s * (0.78 + rng() * 0.35), sz: s,
      cr: shade * 0.92, cg: shade * 1.06, cb: shade * 0.82
    });
  }
  const bushMesh = buildInstancedChunkMesh(bushItems, bushGeo, bushMat, false, true, dummy, col);
  if (bushMesh) group.add(bushMesh);

  // Natural ground debris: fallen mossy logs/branches & red/tan woodland mushrooms (2 draw calls total!)
  const logGeo = new THREE.CylinderGeometry(0.14, 0.2, 2.4, 6);
  logGeo.rotateZ(Math.PI / 2);
  const logItems = [];
  for (let i = 0; i < 95; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 42 + rng() * 340;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (getRoadDistance(x, z) < 5.2 || getWaterDistance(x, z) < 2.2 || isNearBuilding(x, z, 2.5)) continue;
    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.6 || y > 48 || getTerrainSlope(x, z) > 0.34) continue;
    const s = 0.7 + rng() * 0.85;
    logItems.push({ x, y: y + 0.06, z, rot: rng() * Math.PI * 2, rx: (rng() - 0.5) * 0.14, rz: (rng() - 0.5) * 0.14, sx: s, sy: s, sz: s });
  }
  const logMesh = buildInstancedChunkMesh(logItems, logGeo, barkMatSimple, false, true, dummy, col);
  if (logMesh) group.add(logMesh);

  const shroomCapGeo = new THREE.SphereGeometry(0.16, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.56);
  shroomCapGeo.translate(0, 0.16, 0);
  const shroomMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 });
  const shroomItems = [];
  const shPal = [0xc94235, 0xd8a866, 0xe8dfd0, 0xa8643a];
  for (let i = 0; i < 190; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = 22 + rng() * 240;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (getRoadDistance(x, z) < 3.8 || getWaterDistance(x, z) < 1.8 || isNearBuilding(x, z, 1.2)) continue;
    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.4 || y > 36 || getTerrainSlope(x, z) > 0.35) continue;
    const s = 0.7 + rng() * 1.1;
    col.setHex(shPal[Math.floor(rng() * shPal.length)]);
    shroomItems.push({ x, y: y - 0.02, z, rot: rng() * Math.PI * 2, sx: s, sy: s * (0.85 + rng() * 0.4), sz: s, cr: col.r, cg: col.g, cb: col.b });
  }
  const shroomMesh = buildInstancedChunkMesh(shroomItems, shroomCapGeo, shroomMat, false, false, dummy, col);
  if (shroomMesh) group.add(shroomMesh);

  // Gently Falling Leaves & Blossom Petals drifting through the air around Greenhollow & forests!
  const petalCount = 140;
  const pPos = new Float32Array(petalCount * 3);
  const pSeed = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    pPos[i * 3] = (rng() - 0.5) * 95;
    pPos[i * 3 + 1] = 2 + rng() * 18;
    pPos[i * 3 + 2] = (rng() - 0.5) * 95;
    pSeed[i] = rng() * Math.PI * 2;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  petalGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));
  const petalMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uMap: { value: textures.particleSoft } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      attribute float aSeed;
      varying float vKind;
      void main() {
        vec3 p = position;
        float t = uTime * 0.45 + aSeed;
        p.x += sin(t * 0.8) * 3.8 + mod(uTime * 0.65 + aSeed * 12.0, 24.0) - 12.0;
        p.y = 1.0 + mod(p.y - uTime * 1.15 + aSeed * 9.0, 18.0);
        p.z += cos(t * 0.65) * 3.2;
        vKind = fract(aSeed * 3.7);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(24.0 / max(1.0, -mv.z * 0.14), 2.5, 9.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vKind;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        vec3 leafCol = vKind > 0.6 ? vec3(0.96, 0.82, 0.86) : (vKind > 0.25 ? vec3(0.56, 0.78, 0.34) : vec3(0.92, 0.78, 0.38));
        gl_FragColor = vec4(leafCol, tex.a * 0.72);
      }
    `
  });
  const petalPoints = new THREE.Points(petalGeo, petalMat);
  petalPoints.frustumCulled = false;
  group.add(petalPoints);

  // Scratch frustum & matrix (ZERO per-frame allocations!)
  const _frustum = new THREE.Frustum();
  const _projScreen = new THREE.Matrix4();
  const _lastCamPos = new THREE.Vector3(9999, 9999, 9999);
  const _lastCamQuat = new THREE.Quaternion();
  let lodAccum = 1.0;

  const stats = { lod0: 0, lod1: 0, lod2: 0, culled: 0, grassVisible: 0 };

  function updateLOD(camera, force = false) {
    lodAccum += 0.016;
    const moved = _lastCamPos.distanceToSquared(camera.position) > 9.0;
    const turned = Math.abs(_lastCamQuat.dot(camera.quaternion)) < 0.9985;
    if (!force && !moved && !turned && lodAccum < 0.14) return;
    lodAccum = 0;
    _lastCamPos.copy(camera.position);
    _lastCamQuat.copy(camera.quaternion);

    _projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreen);

    let l0 = 0, l1 = 0, l2 = 0, culled = 0, gVis = 0;
    const h = config.hysteresis;

    for (let i = 0; i < treeChunks.length; i++) {
      const ch = treeChunks[i];
      if (!_frustum.intersectsSphere(ch.sphere)) {
        ch.lod0Grp.visible = false;
        ch.lod1Grp.visible = false;
        ch.lod2Grp.visible = false;
        ch.currentTier = -1;
        culled++;
        continue;
      }
      // Measure closest point distance on sphere for tight near-chunk LOD accuracy
      const d = Math.max(0, camera.position.distanceTo(ch.center) - TREE_CHUNK * 0.42);
      let tier;
      if (ch.currentTier === 0) tier = d < config.lod0Dist + h ? 0 : (d < config.lod1Dist ? 1 : 2);
      else if (ch.currentTier === 1) tier = d < config.lod0Dist - h ? 0 : (d < config.lod1Dist + h ? 1 : 2);
      else tier = d < config.lod0Dist ? 0 : (d < config.lod1Dist ? 1 : 2);

      ch.currentTier = tier;
      ch.lod0Grp.visible = tier === 0;
      ch.lod1Grp.visible = tier === 1;
      ch.lod2Grp.visible = tier === 2;
      if (tier === 0) {
        const cast = config.enableShadows && d < 40;
        for (let s = 0; s < ch.shadowMeshes.length; s++) ch.shadowMeshes[s].castShadow = cast;
        l0++;
      } else if (tier === 1) l1++;
      else l2++;
    }

    const gMax = config.grassDist;
    const gRatio = config.quality === 'ultra' ? 1.0 : config.quality === 'high' ? 0.72 : 0.42;
    for (let i = 0; i < grassChunks.length; i++) {
      const gc = grassChunks[i];
      const d = Math.max(0, camera.position.distanceTo(gc.center) - GRASS_CHUNK * 0.48);
      const vis = gMax > 10 && d < gMax && _frustum.intersectsSphere(gc.sphere);
      gc.mesh.visible = vis;
      if (vis) {
        gc.mesh.count = Math.max(1, Math.ceil(gc.fullCount * gRatio));
        gVis++;
      }
    }

    for (let i = 0; i < rockChunks.length; i++) {
      const rc = rockChunks[i];
      if (!_frustum.intersectsSphere(rc.sphere)) {
        if (rc.lod0) rc.lod0.visible = false;
        if (rc.lod1) rc.lod1.visible = false;
        continue;
      }
      const d = Math.max(0, camera.position.distanceTo(rc.center) - TREE_CHUNK * 0.42);
      const near = d < config.rockLod0Dist;
      if (rc.lod0) {
        rc.lod0.visible = near;
        rc.lod0.castShadow = near && config.enableShadows;
      }
      if (rc.lod1) rc.lod1.visible = !near;
    }

    if (flowerMesh) {
      flowerMesh.visible = config.flowerDist > 5 && camera.position.length() < 440;
    }
    if (bushMesh) {
      bushMesh.visible = config.quality !== 'low' || camera.position.length() < 350;
    }

    stats.lod0 = l0;
    stats.lod1 = l1;
    stats.lod2 = l2;
    stats.culled = culled;
    stats.grassVisible = gVis;
  }

  return {
    group,
    crystalMat,
    stats,
    setQuality(q, camera) {
      config.quality = q;
      recomputeDistances();
      if (camera) updateLOD(camera, true);
    },
    setLodScale(s, camera) {
      config.lodScale = s;
      recomputeDistances();
      if (camera) updateLOD(camera, true);
    },
    update(time, camera, windStrength = 1.0) {
      uWindAmp.value = windStrength;
      uTime.value = time * (0.82 + Math.min(2.2, windStrength) * 0.24);
      crystalMat.emissiveIntensity = 1.35 + Math.sin(time * 2.1) * 0.35;
      if (camera) {
        petalPoints.position.set(camera.position.x, 0, camera.position.z);
        updateLOD(camera);
      }
    },
    dispose() {
      [pineTrunkGeo, pineTrunkSimpleGeo, pineFoliage0, pineFoliage1, pineFoliage2, oakTrunkGeo, oakTrunkSimpleGeo, oakCanopy0, oakCanopy1, oakCanopy2, grassGeo, boulderGeo0, boulderGeo1, crystalGeo, flowerGeo, bushGeo, petalGeo].forEach((g) => g.dispose());
      [barkMat, barkMatSimple, pineLeafLOD0Mat, pineLeafSolidMat, oakLeafLOD0Mat, oakLeafSolidMat, grassMat, rockMat, rockMatSimple, crystalMat, flowerMat, bushMat, petalMat].forEach((m) => m.dispose());
      grassTex.dispose();
      flowerTex.dispose();
    }
  };
}
