// Single source of truth for VEYRA's 10× LARGER seamless open world (~4.52 km² playable!)
// Playable radius: 1200m (was 380m -> 10× area!). Total terrain mesh: 3600m × 3600m.
// Coordinates: meters. Y = up. Origin (0, 0) = Greenhollow central stone fountain.

import { fbm2D, ridgedFbm2D } from '../utils/noise.js';
import { clamp, dist2D, distToPolyline, lerp, smoothstep } from '../utils/helpers.js';

export const WORLD_PLAY_RADIUS = 1200; // 10× larger explorable area!
export const WORLD_MESH_SIZE = 3600;   // Soaring alpine snow-capped horizon [-1800, +1800]
export const WATER_LEVEL = 4.6;
export const UPPER_FALLS_WATER_LEVEL = 64.0;
export const TOWN_HEIGHT = 8.2;

// Major world locations (10× spread-out open world + all 8 NPC residences inside Greenhollow!)
export const LOCATIONS = {
  townSquare: { id: 'town', name: 'Greenhollow', sub: 'Valley Village', x: 0, z: 0, radius: 115, kind: 'town' },
  // 8 Dedicated NPC Homes (generous spacing, zero bridge/river overlaps!)
  tavern: { id: 'tavern', name: 'Hearth & Flagon', sub: 'Mira — Tavern & Inn', x: -26, z: 18, radius: 14, kind: 'building' },
  armory: { id: 'armory', name: 'Ironvale Armory', sub: 'Varek — Weapons Shop', x: -10, z: 28, radius: 13, kind: 'building' },
  blacksmith: { id: 'blacksmith', name: 'Ironbrook Forge', sub: 'Torin — Blacksmith', x: 28, z: 24, radius: 14, kind: 'building' },
  merchantHouse: { id: 'merchant', name: "Gareth's Trading House", sub: 'Gareth — Merchant', x: 34, z: -4, radius: 14, kind: 'building' },
  elderHouse: { id: 'elder', name: "Elder's Study", sub: 'Rowan — Village Elder', x: 26, z: -26, radius: 14, kind: 'building' },
  apothecary: { id: 'apothecary', name: 'Mossleaf Apothecary', sub: 'Lyra — Healer', x: -24, z: -24, radius: 14, kind: 'building' },
  guardBarracks: { id: 'barracks', name: "Watchman's Barracks", sub: 'Aldric — Guard', x: -20, z: 54, radius: 14, kind: 'building' },
  bakery: { id: 'bakery', name: 'Hearthside Bakery', sub: 'Hannah — Cook', x: 10, z: 42, radius: 14, kind: 'building' },
  farmlands: { id: 'farmlands', name: 'Golden Acre Farms', sub: 'Bram — Farmhouse & Fields', x: 84, z: 18, radius: 46, kind: 'region' },
  watermill: { id: 'watermill', name: 'Greenhollow Mill', sub: 'River Watermill', x: -45, z: 78, radius: 12, kind: 'building' },
  stables: { id: 'stables', name: 'Riverbend Stables', sub: 'Creature Paddock', x: -108, z: -6, radius: 26, kind: 'building' },

  // Epic 10× World Biomes & Landmarks (fast-travelable on World Map!)
  meadows: { id: 'meadows', name: 'Whispering Meadows', sub: 'Peaceful Grasslands', x: -390, z: 120, radius: 165, kind: 'region' },
  twinFalls: { id: 'twin_falls', name: 'Twin Falls Gorge', sub: 'Crystal Cliffs', x: -55, z: -520, radius: 135, kind: 'landmark' },
  lakeSilvermere: { id: 'lake', name: 'Lake Silvermere', sub: 'Alpine Basin', x: 95, z: -420, radius: 125, kind: 'landmark' },
  stormwatchLake: { id: 'stormwatch', name: 'Stormwatch Lake', sub: 'Southern Tarn', x: -60, z: 620, radius: 130, kind: 'landmark' },
  crystalCavern: { id: 'cavern', name: 'Crystal Cavern', sub: 'Aether Grotto', x: 480, z: -310, radius: 85, kind: 'landmark' },
  sunkenRuins: { id: 'ruins', name: 'Sunken Ruins', sub: 'Sanctum of Aethelgard', x: 430, z: 390, radius: 145, kind: 'boss' },
  frostRidge: { id: 'frost_ridge', name: 'Frostbite Ridge', sub: 'High Mountain Pass', x: -540, z: -480, radius: 145, kind: 'landmark' },
  deepWoods: { id: 'deep_woods', name: 'Elderwood Forest', sub: 'Ancient Timberland', x: -410, z: 470, radius: 155, kind: 'region' },
  sunspire: { id: 'sunspire', name: 'Sunspire Plateau', sub: 'Eastern Lookout', x: 720, z: -40, radius: 125, kind: 'landmark' }
};

export const DISCOVERABLE_REGIONS = [
  LOCATIONS.townSquare,
  LOCATIONS.twinFalls,
  LOCATIONS.lakeSilvermere,
  LOCATIONS.stormwatchLake,
  LOCATIONS.crystalCavern,
  LOCATIONS.sunkenRuins,
  LOCATIONS.meadows,
  LOCATIONS.frostRidge,
  LOCATIONS.deepWoods,
  LOCATIONS.sunspire
];

// Bridge crossings shifted safely WEST of every village house with wide green approach aprons!
export const BRIDGES = [
  { id: 'bridge_south', x: null, z: 36, width: 5.8 },
  { id: 'bridge_mid', x: null, z: 0, width: 5.6 },
  { id: 'bridge_north', x: null, z: -50, width: 5.4 }
];

// Winding dirt roads connecting Greenhollow out across the 4.5 km² valley
export const ROADS = [
  // Town Square -> East Forge -> Sunken Ruins (routed cleanly beside Ironbrook Forge!)
  [[0, 0], [16, 12], [20, 32], [85, 70], [175, 155], [295, 265], [415, 375]],
  // Town Square -> Merchant -> Farms -> Crystal Cavern -> Sunspire Plateau (curves smoothly around Gareth's house!)
  [[0, 0], [22, -12], [38, -16], [62, 4], [125, -35], [240, -125], [365, -225], [472, -305]],
  [[125, -35], [290, -45], [495, -42], [705, -40]],
  // North valley trail -> Lake Silvermere & Twin Falls overlook (skirts cleanly west of Clock Bell Tower & east of Northgate Cottage!)
  [[0, -14], [-8, -24], [3, -48], [6, -74], [-18, -145], [-28, -260], [-18, -370], [-25, -455]],
  // Town -> Mid Bridge -> Riverbend Stables -> Whispering Meadows (curves past stable paddock entrance!)
  [[0, 0], [-42, 0], [-62, 0], [-86, -4], [-96, 10], [-195, 25], [-295, 72], [-390, 120]],
  // Town -> South Bridge -> Elderwood Forest & Stormwatch Lake
  [[0, 0], [-28, 30], [-56, 36], [-88, 36], [-125, 65], [-195, 165], [-295, 315], [-395, 455]],
  [[-88, 36], [-84, 180], [-74, 360], [-62, 520]],
  // Town -> North Bridge -> Frostbite Ridge
  [[-8, -50], [-48, -50], [-69, -50], [-105, -55], [-210, -125], [-325, -255], [-435, -370], [-530, -470]],
  // Greenhollow cozy ring lane around square
  [[-16, 16], [0, 20], [18, 16], [20, 0], [16, -16], [0, -19], [-16, -16], [-19, 0], [-16, 16]]
];

// River centerline flows cleanly around x = -62 (east bank ~ -50 -> HUGE 16–30m clearance from all houses!)
export function getRiverX(z) {
  return (
    -64 +
    Math.sin(z * 0.008) * 14 +
    Math.sin(z * 0.0038 + 0.2) * 12 +
    (z < -300 ? (z + 300) * -0.06 : 0)
  );
}

export function getRiverHalfWidth(z) {
  let w = 10.5 + Math.sin(z * 0.018 + 1.1) * 2.2;
  // Scenic broader mill pool south of town
  if (z > 50 && z < 150) w += smoothstep(50, 95, z) * (1 - smoothstep(115, 155, z)) * 5.0;
  // Widen smoothly north into Lake Silvermere & plunge basin
  if (z < -260) {
    w += smoothstep(-260, -440, z) * 48;
  }
  // Widen south into Stormwatch Lake
  if (z > 420) {
    w += smoothstep(420, 560, z) * 42;
  }
  return w;
}

export function getLakeDistance(x, z) {
  const sDx = (x - 95) / 118;
  const sDz = (z + 420) / 86;
  const dSilver = Math.sqrt(sDx * sDx + sDz * sDz);
  const stDx = (x + 60) / 110;
  const stDz = (z - 620) / 88;
  const dStorm = Math.sqrt(stDx * stDx + stDz * stDz);
  return Math.min(dSilver, dStorm);
}

export function getWaterDistance(x, z) {
  const rx = getRiverX(z);
  const hw = getRiverHalfWidth(z);
  const riverDist = Math.abs(x - rx) - hw;
  const lakeDist = (getLakeDistance(x, z) - 1.0) * 85;
  if (z < -560 || z > 760) return riverDist + 999;
  return Math.min(riverDist, lakeDist);
}

export function getRoadDistance(x, z) {
  let best = 999;
  for (let i = 0; i < ROADS.length; i++) {
    const d = distToPolyline(x, z, ROADS[i]);
    if (d < best) best = d;
  }
  return best;
}

// Solve exact bridge center X coordinates across the river!
for (const b of BRIDGES) {
  b.x = getRiverX(b.z);
  b.halfWidth = getRiverHalfWidth(b.z);
}

export const PLAZA_RADIUS = 16.0;

// Single source of truth for new Royal Castle District houses + earlier distinct houses
// Used by BOTH GreenhollowTown (placement) AND Vegetation (100% tree/bush/grass/boulder clearing!)
export const CASTLE_DISTRICT_HOUSES = [
  // 4 earlier distinct Greenhollow homes (ensure zero tree overlap!)
  { name: 'Starwatch Sage Tower', kind: 'turret', bx: 16.0, bz: -68.0, rotY: -0.18, roofColor: '#26535e', clearR: 12.0 },
  { name: 'Riverside Bard Manor', kind: 'turret', bx: -132.0, bz: 8.0, rotY: Math.PI * 0.48, roofColor: '#6b2f38', clearR: 12.0 },
  { name: 'Suncrest Weaver Villa', kind: 'villa', bx: 62.0, bz: -16.0, rotY: -Math.PI * 0.56, roofColor: '#964933', clearR: 12.0 },
  { name: 'Amberleaf Tailor Loft', kind: 'villa', bx: 38.0, bz: 56.0, rotY: Math.PI * 0.92, roofColor: '#6e323c', clearR: 12.0 },

  // 16 NEW UNIQUE ROYAL DISTRICT HOUSES wrapping around Highspire Citadel (115, -105)
  // Front grand staircase approach lane from (0,0) -> (115,-105) stays wide open!
  { name: 'Highspire Guild Pavilion', kind: 'octagon', bx: 162, bz: -105, rotY: -Math.PI * 0.5, roofColor: '#2d5c55', wallColor: '#d8cbb4', clearR: 13.5 },
  { name: 'Crownwatch Noble House', kind: 'stepped', bx: 156, bz: -74, rotY: -Math.PI * 0.68, roofColor: '#364d63', wallColor: '#dfd2bc', clearR: 12.0 },
  { name: 'Tealstone Cloister', kind: 'courtyard', bx: 136, bz: -54, rotY: -Math.PI * 0.84, roofColor: '#265a66', wallColor: '#d5c7b0', clearR: 13.0 },
  { name: 'Sapphire Spire Study', kind: 'turret', bx: 112, bz: -46, rotY: Math.PI, roofColor: '#304969', clearR: 12.5 },
  { name: 'Rosegate Manor', kind: 'villa', bx: 154, bz: -138, rotY: -Math.PI * 0.32, roofColor: '#73313d', clearR: 13.0 },
  { name: 'Goldcrest Townhouse', kind: 'stepped', bx: 136, bz: -158, rotY: -Math.PI * 0.16, roofColor: '#295b59', wallColor: '#e2cb9f', clearR: 12.0 },
  { name: 'Silvermoon Tower', kind: 'turret', bx: 108, bz: -162, rotY: 0.08, roofColor: '#2d615c', clearR: 12.5 },
  { name: 'Northwall Cloister', kind: 'courtyard', bx: 80, bz: -152, rotY: 0.42, roofColor: '#8d4834', wallColor: '#d9ccba', clearR: 13.0 },
  { name: 'Ironwood Lodge', kind: 'villa', bx: 60, bz: -128, rotY: 0.82, roofColor: '#364e63', clearR: 13.0 },
  { name: 'Lanternkeep House', kind: 'stepped', bx: 58, bz: -96, rotY: 1.48, roofColor: '#7e4933', wallColor: '#c8d1be', clearR: 12.0 },
  // Outer Royal Ring
  { name: 'Eastwind Conservatory', kind: 'octagon', bx: 194, bz: -82, rotY: -Math.PI * 0.56, roofColor: '#3a664c', wallColor: '#dcd2be', clearR: 13.5 },
  { name: 'Sunspire Estate', kind: 'villa', bx: 188, bz: -136, rotY: -Math.PI * 0.4, roofColor: '#984a32', clearR: 13.5 },
  { name: 'Royal Orchard Hall', kind: 'courtyard', bx: 168, bz: -174, rotY: -0.36, roofColor: '#3c5e42', wallColor: '#dbd0bc', clearR: 13.5 },
  { name: 'Breezeview Observatory', kind: 'turret', bx: 76, bz: -186, rotY: 0.34, roofColor: '#6b3040', clearR: 13.0 },
  { name: 'Westbridge Noble Row', kind: 'stepped', bx: 36, bz: -116, rotY: 1.56, roofColor: '#3b4a5e', wallColor: '#dfd1bd', clearR: 12.0 },
  { name: 'Meadowbrook Manor', kind: 'villa', bx: 164, bz: -34, rotY: -Math.PI * 0.78, roofColor: '#25565e', clearR: 13.0 }
];

// Three towering waterfalls spilling over the north canyon plateau (refs 1-4!)
export const WATERFALLS = [
  { id: 'fall_west', x: -72, z: -538, topY: 66.0, bottomY: WATER_LEVEL, width: 22.0 },
  { id: 'fall_center', x: -12, z: -545, topY: 68.5, bottomY: WATER_LEVEL, width: 18.0 },
  { id: 'fall_east', x: 96, z: -516, topY: 62.0, bottomY: WATER_LEVEL, width: 19.0 }
];

// Deterministic 10× seamless heightfield function
export function getTerrainHeight(x, z) {
  const dOrigin = Math.hypot(x, z);

  // 1. Broad rolling valley landscape
  const macro = fbm2D(x * 0.0014, z * 0.0014, 4, 2.0, 0.5, 11) * 28;
  const broad = fbm2D(x * 0.0042, z * 0.0042, 3, 2.05, 0.5, 53) * 8.5;
  const detail = fbm2D(x * 0.018, z * 0.018, 2, 2.0, 0.45, 107) * 1.1;
  let h = 10.5 + macro * 0.48 + broad + detail;

  // 2. Massive alpine valley ring & snow-capped horizon peaks (refs 1-4!)
  const basinDist = Math.hypot(x / 1060, z / 1080);
  const mountainWall = smoothstep(0.68, 1.38, basinDist);
  const ridge = ridgedFbm2D(x * 0.0017, z * 0.0017, 5, 2.1, 0.54, 211);
  const highRidge = ridgedFbm2D(x * 0.0009 + 3.7, z * 0.0009 - 1.9, 4, 2.0, 0.52, 333);
  h += mountainWall * (78 + ridge * 215 + highRidge * 145);

  // Extra distant peaks for sweeping silhouette framing
  const farPeak = smoothstep(1.18, 1.95, basinDist);
  h += farPeak * (110 + ridge * 170);

  // 3. Twin Falls stratified canyon cliff plateau in far North (z < -515)
  const cliffNoise = fbm2D(x * 0.008, z * 0.008, 3, 2.0, 0.5, 419) * 18;
  const cliffZ = -528 + cliffNoise + Math.sin(x * 0.009) * 24;
  const cliffMask = smoothstep(cliffZ + 28, cliffZ - 34, z) * smoothstep(540, 260, Math.abs(x - 10));
  if (cliffMask > 0) {
    const ledgeHeight = 66.0 + fbm2D(x * 0.005, z * 0.005, 3, 2, 0.5, 501) * 12.0;
    h = lerp(h, Math.max(h, ledgeHeight), cliffMask * 0.94);
  }
  // Carve upper river notches above waterfalls
  if (z < -500) {
    for (const wf of WATERFALLS) {
      const notch = Math.exp(-Math.pow((x - wf.x) / (wf.width * 0.8), 2)) * smoothstep(wf.z + 24, wf.z - 28, z);
      h -= notch * 7.5;
    }
  }

  // 4. Frostbite Ridge high alpine pass (NW)
  const frostD = dist2D(x, z, LOCATIONS.frostRidge.x, LOCATIONS.frostRidge.z);
  h += smoothstep(230, 52, frostD) * 52.0;

  // 5. Sunspire Plateau flat mesa lookout (E)
  const sunD = dist2D(x, z, LOCATIONS.sunspire.x, LOCATIONS.sunspire.z);
  const sunT = smoothstep(185, 72, sunD);
  h = lerp(h, Math.max(h, 46.0), sunT * 0.88);

  // 6. Flatten Greenhollow Village, Stables & Farmlands cleanly!
  const townMask = smoothstep(125, 56, dOrigin);
  h = lerp(h, TOWN_HEIGHT + fbm2D(x * 0.025, z * 0.025, 2) * 0.15, townMask);
  h = lerp(h, TOWN_HEIGHT, smoothstep(48, 22, dOrigin));

  const stableD = dist2D(x, z, LOCATIONS.stables.x, LOCATIONS.stables.z);
  h = lerp(h, 8.0, smoothstep(48, 22, stableD));

  const farmD = dist2D(x, z, LOCATIONS.farmlands.x, LOCATIONS.farmlands.z);
  h = lerp(h, 8.6 + fbm2D(x * 0.03, z * 0.03, 2) * 0.25, smoothstep(68, 34, farmD));

  // Whispering Meadows gentle grasslands
  const meadowD = dist2D(x, z, LOCATIONS.meadows.x, LOCATIONS.meadows.z);
  h = lerp(h, 10.6 + fbm2D(x * 0.008, z * 0.008, 3) * 2.4, smoothstep(210, 75, meadowD) * 0.72);

  // Sunken Ruins of Aethelgard broad stone terrace
  const ruinD = dist2D(x, z, LOCATIONS.sunkenRuins.x, LOCATIONS.sunkenRuins.z);
  h = lerp(h, 13.5, smoothstep(115, 48, ruinD) * 0.94);

  // Crystal Cavern flat courtyard & soaring back mountain cliff
  const cavD = dist2D(x, z, LOCATIONS.crystalCavern.x, LOCATIONS.crystalCavern.z);
  h = lerp(h, 13.0, smoothstep(68, 32, cavD) * 0.92);
  const backCliffD = dist2D(x, z, LOCATIONS.crystalCavern.x + 42, LOCATIONS.crystalCavern.z - 22);
  h += smoothstep(82, 24, backCliffD) * 48;

  // 7. Carve meandering Crystal River, Lake Silvermere & Stormwatch Lake
  const rx = getRiverX(z);
  const hw = getRiverHalfWidth(z);
  const rDist = Math.abs(x - rx);
  if (z > -565 && z < 760) {
    const channelT = smoothstep(hw + 11.0, hw - 2.5, rDist);
    const depthProfile = smoothstep(hw + 2.0, 0, rDist);
    const targetBed = WATER_LEVEL - 0.35 - depthProfile * 3.4;
    const cliffFade = smoothstep(-562, -518, z) * smoothstep(758, 705, z);
    h = lerp(h, Math.min(h, targetBed), channelT * cliffFade);
  }

  const lDist = getLakeDistance(x, z);
  if (lDist < 1.32) {
    const lakeT = smoothstep(1.26, 0.72, lDist);
    const depthT = smoothstep(1.0, 0.12, lDist);
    h = lerp(h, Math.min(h, WATER_LEVEL - 0.5 - depthT * 5.2), lakeT);
  }

  // Light road grading
  if (dOrigin > 24 && rDist > hw + 4 && z > -500 && z < 700) {
    const roadD = getRoadDistance(x, z);
    if (roadD < 5.5) h -= smoothstep(5.5, 1.5, roadD) * 0.14;
  }

  return h;
}

export function getTerrainNormal(x, z, eps = 0.8) {
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const invLen = 1 / Math.hypot(nx, ny, nz);
  return { x: nx * invLen, y: ny * invLen, z: nz * invLen };
}

export function getTerrainSlope(x, z) {
  return 1 - getTerrainNormal(x, z).y;
}

export function getRegionAt(x, z) {
  let closest = null;
  let bestRatio = 1.0;
  for (const r of DISCOVERABLE_REGIONS) {
    const ratio = dist2D(x, z, r.x, r.z) / r.radius;
    if (ratio < bestRatio) {
      bestRatio = ratio;
      closest = r;
    }
  }
  if (closest) return closest;
  return { id: 'valley', name: 'Veyra Valley', sub: 'Wilderness', x, z, radius: 200 };
}

export function isClearForStructure(x, z, pad = 2.0) {
  if (dist2D(x, z, 0, 0) < 62 + pad) return false;
  if (dist2D(x, z, LOCATIONS.stables.x, LOCATIONS.stables.z) < 32 + pad) return false;
  if (dist2D(x, z, LOCATIONS.farmlands.x, LOCATIONS.farmlands.z) < 42 + pad) return false;
  if (dist2D(x, z, LOCATIONS.crystalCavern.x, LOCATIONS.crystalCavern.z) < 34 + pad) return false;
  if (dist2D(x, z, LOCATIONS.sunkenRuins.x, LOCATIONS.sunkenRuins.z) < 48 + pad) return false;
  if (getRoadDistance(x, z) < 5.5 + pad) return false;
  if (getWaterDistance(x, z) < 6.0 + pad) return false;
  return true;
}

export function getSurfaceType(x, z, y) {
  if (y < WATER_LEVEL + 0.15) return 'water';
  if (y > 88) return 'snow';
  if (dist2D(x, z, 0, 0) < PLAZA_RADIUS + 2.0) return 'stone';
  if (getRoadDistance(x, z) < 3.6) return 'stone';
  if (dist2D(x, z, LOCATIONS.sunkenRuins.x, LOCATIONS.sunkenRuins.z) < 40) return 'stone';
  return 'grass';
}
