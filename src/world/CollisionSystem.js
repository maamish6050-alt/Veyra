// Spatial Collision & Walkable Surface Engine
// Supports:
// - Solid cylindrical colliders (trees, fountain, pillars, rocks, monoliths)
// - Solid oriented/axis-aligned box colliders (walls, doors when closed, fences, counters, crates)
// - Toggleable colliders (swinging doors!)
// - Elevated walkable decks (arched stone bridges, building floors, porches, stairs!)

import { clamp, lerp } from '../utils/helpers.js';

export class CollisionSystem {
  constructor() {
    this.cylinders = [];
    this.boxes = [];
    this.decks = []; // { minX, maxX, minZ, maxZ, getHeight(x,z) }
    this.interiorZones = []; // { cx, cz, halfW, halfD, rotY, cos, sin, minY, maxY, maxCamDist }
    this.cellSize = 18;
    this.cylGrid = new Map();
    this.boxGrid = new Map();
    // Pre-allocated scratch sets to eliminate per-frame GC churn
    this._testedCyl = new Set();
    this._testedBox = new Set();
  }

  _key(cx, cz) {
    return `${cx},${cz}`;
  }

  _insertIntoGrid(grid, minX, maxX, minZ, maxZ, item) {
    const x0 = Math.floor(minX / this.cellSize);
    const x1 = Math.floor(maxX / this.cellSize);
    const z0 = Math.floor(minZ / this.cellSize);
    const z1 = Math.floor(maxZ / this.cellSize);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = this._key(cx, cz);
        let arr = grid.get(k);
        if (!arr) {
          arr = [];
          grid.set(k, arr);
        }
        arr.push(item);
      }
    }
  }

  addCylinder(x, z, radius, minY = -50, maxY = 200) {
    const item = { x, z, radius, minY, maxY, enabled: true };
    this.cylinders.push(item);
    this._insertIntoGrid(this.cylGrid, x - radius, x + radius, z - radius, z + radius, item);
    return item;
  }

  // Oriented box collider (supports rotated buildings & walls!)
  addBox({ cx, cz, halfW, halfD, rotY = 0, minY = -50, maxY = 200, enabled = true }) {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    // Bounding circle radius for spatial hash insertion
    const bound = Math.hypot(halfW, halfD);
    const item = { cx, cz, halfW, halfD, rotY, cos, sin, minY, maxY, enabled };
    this.boxes.push(item);
    this._insertIntoGrid(this.boxGrid, cx - bound, cx + bound, cz - bound, cz + bound, item);
    return item;
  }

  // Elevated walkable surface (bridges, wooden porches, interior floors, stairs!)
  // Returns height at world (x, z) if inside oriented rect
  addWalkableDeck({ cx, cz, halfW, halfD, rotY = 0, heightFn, thickness = 0.8 }) {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const deck = { cx, cz, halfW, halfD, rotY, cos, sin, heightFn, thickness };
    this.decks.push(deck);
    return deck;
  }

  // Helper to add a flat oriented deck
  addFlatDeck(cx, cz, halfW, halfD, rotY, y) {
    return this.addWalkableDeck({ cx, cz, halfW, halfD, rotY, heightFn: () => y });
  }

  // Helper to add a sloped ramp / staircase (rising along local -Z or +Z)
  addRampDeck(cx, cz, halfW, halfD, rotY, yStart, yEnd, alongLocalZ = true) {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    return this.addWalkableDeck({
      cx,
      cz,
      halfW,
      halfD,
      rotY,
      heightFn: (wx, wz) => {
        const dx = wx - cx;
        const dz = wz - cz;
        // Exact inverse of Three.js Y rotation (forward: x'=x*c+z*s, z'=-x*s+z*c)
        const localX = dx * cos - dz * sin;
        const localZ = dx * sin + dz * cos;
        const t = alongLocalZ
          ? clamp((localZ + halfD) / (halfD * 2), 0, 1)
          : clamp((localX + halfW) / (halfW * 2), 0, 1);
        return lerp(yStart, yEnd, t);
      }
    });
  }

  // Query best walkable ground/deck height at (x, currentY, z)
  getSupportHeight(x, z, terrainY, currentY, stepTolerance = 1.6) {
    let bestY = terrainY;
    for (let i = 0; i < this.decks.length; i++) {
      const d = this.decks[i];
      const dx = x - d.cx;
      const dz = z - d.cz;
      // Inverse of Three.js Y rotation
      const lx = dx * d.cos - dz * d.sin;
      const lz = dx * d.sin + dz * d.cos;
      if (Math.abs(lx) <= d.halfW + 0.15 && Math.abs(lz) <= d.halfD + 0.15) {
        const deckY = d.heightFn(x, z);
        // Only stand on deck if feet aren't far below it (allows walking under bridges!)
        if (deckY <= currentY + stepTolerance && deckY >= bestY - 0.1) {
          bestY = Math.max(bestY, deckY);
        }
      }
    }
    return bestY;
  }

  // Register an enclosed interior volume (houses, tavern, castle hall) so camera auto-zooms in & stays inside!
  addInteriorZone({ cx, cz, halfW, halfD, rotY = 0, minY = -50, maxY = 200, maxCamDist = 2.65 }) {
    const zone = { cx, cz, halfW, halfD, rotY, cos: Math.cos(rotY), sin: Math.sin(rotY), minY, maxY, maxCamDist };
    this.interiorZones.push(zone);
    return zone;
  }

  getInteriorZoneAt(x, y, z) {
    for (let i = 0; i < this.interiorZones.length; i++) {
      const zc = this.interiorZones[i];
      if (y < zc.minY || y > zc.maxY) continue;
      const dx = x - zc.cx;
      const dz = z - zc.cz;
      const lx = dx * zc.cos - dz * zc.sin;
      const lz = dx * zc.sin + dz * zc.cos;
      if (Math.abs(lx) <= zc.halfW && Math.abs(lz) <= zc.halfD) return zc;
    }
    return null;
  }

  // Exact ray-vs-OBB/cylinder camera collision sweep from `origin` -> `desired`.
  // Returns safe distance fraction t in [0.12, 1.0] so camera NEVER clips through walls or looks outside!
  raycastCamera(origin, desired, margin = 0.32) {
    const dxR = desired.x - origin.x;
    const dyR = desired.y - origin.y;
    const dzR = desired.z - origin.z;
    const fullLen = Math.hypot(dxR, dyR, dzR);
    if (fullLen < 0.05) return 1.0;

    let bestT = 1.0;
    const minX = Math.min(origin.x, desired.x) - margin;
    const maxX = Math.max(origin.x, desired.x) + margin;
    const minZ = Math.min(origin.z, desired.z) - margin;
    const maxZ = Math.max(origin.z, desired.z) + margin;

    const x0 = Math.floor(minX / this.cellSize);
    const x1 = Math.floor(maxX / this.cellSize);
    const z0 = Math.floor(minZ / this.cellSize);
    const z1 = Math.floor(maxZ / this.cellSize);
    const testedBox = this._testedBox;
    testedBox.clear();

    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const boxes = this.boxGrid.get(this._key(gx, gz));
        if (!boxes) continue;
        for (let i = 0; i < boxes.length; i++) {
          const b = boxes[i];
          if (!b.enabled || testedBox.has(b)) continue;
          testedBox.add(b);
          // Skip low furniture (<1.2m tall above player's floor) so chairs/tables don't snap camera awkwardly
          if (b.maxY - b.minY < 1.35) continue;

          // Transform ray into box local space (inverse Three.js Y rotation)
          const oxW = origin.x - b.cx;
          const ozW = origin.z - b.cz;
          const ox = oxW * b.cos - ozW * b.sin;
          const oy = origin.y;
          const oz = oxW * b.sin + ozW * b.cos;

          const rx = dxR * b.cos - dzR * b.sin;
          const ry = dyR;
          const rz = dxR * b.sin + dzR * b.cos;

          // Slab intersection against expanded AABB (box + camera margin)
          const hx = b.halfW + margin;
          const hz = b.halfD + margin;
          const yMin = b.minY - 0.15;
          const yMax = b.maxY + 0.15;

          // If origin already inside inflated wall slab, ignore to prevent locking inside
          if (Math.abs(ox) < hx && Math.abs(oz) < hz && oy >= yMin && oy <= yMax) continue;

          let tMin = 0.0;
          let tMax = bestT;

          const slab = (o, d, lo, hi) => {
            if (Math.abs(d) < 1e-6) return o >= lo && o <= hi;
            let t1 = (lo - o) / d;
            let t2 = (hi - o) / d;
            if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
            if (t1 > tMin) tMin = t1;
            if (t2 < tMax) tMax = t2;
            return tMin <= tMax;
          };

          if (slab(ox, rx, -hx, hx) && slab(oy, ry, yMin, yMax) && slab(oz, rz, -hz, hz)) {
            if (tMin > 0.0 && tMin < bestT) bestT = tMin;
          }
        }
      }
    }
    return clamp(bestT, 0.14, 1.0);
  }

  // Clamp camera position strictly INSIDE an interior zone so orbiting can NEVER peek outside walls/ceiling!
  clampCameraToInterior(camPos, zone, wallMargin = 0.42) {
    const dx = camPos.x - zone.cx;
    const dz = camPos.z - zone.cz;
    let lx = dx * zone.cos - dz * zone.sin;
    let lz = dx * zone.sin + dz * zone.cos;
    const maxW = Math.max(0.5, zone.halfW - wallMargin);
    const maxD = Math.max(0.5, zone.halfD - wallMargin);
    lx = clamp(lx, -maxW, maxW);
    lz = clamp(lz, -maxD, maxD);
    camPos.x = zone.cx + lx * zone.cos + lz * zone.sin;
    camPos.z = zone.cz - lx * zone.sin + lz * zone.cos;
    camPos.y = clamp(camPos.y, zone.minY + 0.55, zone.maxY - 0.38);
  }

  // Resolve horizontal circle (x, z, radius) against all active colliders overlapping [feetY, headY]
  resolveCircle(pos, radius, feetY, headY) {
    const cx = Math.floor(pos.x / this.cellSize);
    const cz = Math.floor(pos.z / this.cellSize);
    const testedCyl = this._testedCyl;
    const testedBox = this._testedBox;

    // Two iterations for clean corner sliding
    for (let iter = 0; iter < 2; iter++) {
      testedCyl.clear();
      testedBox.clear();
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gz = cz - 1; gz <= cz + 1; gz++) {
          const k = this._key(gx, gz);
          const cyls = this.cylGrid.get(k);
          if (cyls) {
            for (let i = 0; i < cyls.length; i++) {
              const c = cyls[i];
              if (!c.enabled || testedCyl.has(c)) continue;
              testedCyl.add(c);
              if (headY < c.minY || feetY > c.maxY - 0.25) continue;
              const dx = pos.x - c.x;
              const dz = pos.z - c.z;
              const minD = radius + c.radius;
              const dSq = dx * dx + dz * dz;
              if (dSq < minD * minD) {
                const d = Math.sqrt(dSq);
                if (d > 1e-5) {
                  const push = minD - d;
                  pos.x += (dx / d) * push;
                  pos.z += (dz / d) * push;
                } else {
                  pos.x += minD;
                }
              }
            }
          }

          const boxes = this.boxGrid.get(k);
          if (boxes) {
            for (let i = 0; i < boxes.length; i++) {
              const b = boxes[i];
              if (!b.enabled || testedBox.has(b)) continue;
              testedBox.add(b);
              if (headY < b.minY || feetY > b.maxY - 0.25) continue;

              // Transform player center to box local space (inverse Three.js Y rotation)
              const dx = pos.x - b.cx;
              const dz = pos.z - b.cz;
              const lx = dx * b.cos - dz * b.sin;
              const lz = dx * b.sin + dz * b.cos;

              // Closest point inside box
              const qx = clamp(lx, -b.halfW, b.halfW);
              const qz = clamp(lz, -b.halfD, b.halfD);
              let ex = lx - qx;
              let ez = lz - qz;
              const dSq = ex * ex + ez * ez;

              if (dSq < radius * radius) {
                let pushLX = 0;
                let pushLZ = 0;
                if (dSq > 1e-6) {
                  const d = Math.sqrt(dSq);
                  const push = radius - d;
                  pushLX = (ex / d) * push;
                  pushLZ = (ez / d) * push;
                } else {
                  // Inside box: push along shallowest axis
                  const ox = b.halfW - Math.abs(lx) + radius;
                  const oz = b.halfD - Math.abs(lz) + radius;
                  if (ox < oz) {
                    pushLX = lx >= 0 ? ox : -ox;
                  } else {
                    pushLZ = lz >= 0 ? oz : -oz;
                  }
                }
                // Rotate push vector back to world space (forward Three.js Y rotation)
                pos.x += pushLX * b.cos + pushLZ * b.sin;
                pos.z += -pushLX * b.sin + pushLZ * b.cos;
              }
            }
          }
        }
      }
    }
  }
}
