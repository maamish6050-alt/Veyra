// Standalone Grand Royal Fantasy Castle / Palace ("Highspire Citadel")
// Features:
// - Warm non-icy medieval royal palette (beige/buff stone, dark oak, deep teal & maroon roofs, subtle gold)
// - Full accessible Royal Great Hall & Throne Room interior:
//     • Hollow portico vestibule with openable carved oak double doors ([E] interact!)
//     • Checkered royal limestone/oak floor, crimson-and-gold carpet runner, exposed oak ceiling joists
//     • Raised royal throne dais with 3 wide stone steps, gilded velvet throne & heraldic banners
//     • 6 fluted stone colonnade pillars, 2 carved oak banquet tables with goblets/bread/candelabras
//     • Roaring stone fireplace on west wall, tall royal bookshelves on east wall
//     • Two suspended wrought-iron & gold wheel chandeliers
//     • Cozy four-poster Royal Canopy Bed with [E] Sleep Until Morning (full HP/SP restore!)
// - 3-Tier Exterior + Distance-Culled Interior LOD system with hysteresis:
//     • Interior group: rendered ONLY when player/camera is near or inside (`< interiorDist`)
//     • LOD0 (Near):    Full detailed castle exterior, arched lancet windows, merlons, balconies & banners
//     • LOD1 (Mid):     Batched low-poly royal silhouette (~5 draw calls, zero shadows/animations)
//     • LOD2 (Horizon): Ultra-light skyline keep + spires (~3 draw calls, visible valley-wide!)
// - Zero Z-fighting across foundation plinth, cobble courtyard, stairs, walls, floors & rugs.

import * as THREE from 'three';
import { getTerrainHeight } from './terrainData.js';
import { batchStaticMeshes } from '../utils/MeshBatcher.js';
import { createRealisticFlame } from '../utils/FireEffect.js';

function localToWorld(bx, bz, rotY, lx, lz) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return {
    x: bx + lx * cos + lz * sin,
    z: bz - lx * sin + lz * cos
  };
}

export function buildRoyalCastle(textures, collisions, lightPool, interactions = null) {
  const group = new THREE.Group();
  group.name = 'royal_castle_citadel';

  // Separate groups per LOD tier so each batches cleanly & toggles visibility in O(1)!
  const lod0Ext = new THREE.Group();
  lod0Ext.name = 'castle_lod0_exterior';
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'castle_interior';
  const lod1Mid = new THREE.Group();
  lod1Mid.name = 'castle_lod1_mid';
  const lod2Far = new THREE.Group();
  lod2Far.name = 'castle_lod2_far';
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'castle_dynamic';
  group.add(lod0Ext, interiorGroup, lod1Mid, lod2Far, dynamicGroup);

  // Placed on a flat, open, road- & water-free elevated meadow NE of Greenhollow (156m out),
  // facing SW directly toward Greenhollow Town Square.
  const bx = 115;
  const bz = -105;
  const rotY = Math.atan2(0 - bx, 0 - bz); // +Z front entrance faces (0, 0)

  let maxGround = -999;
  for (let dx = -24; dx <= 24; dx += 12) {
    for (let dz = -24; dz <= 24; dz += 12) {
      const h = getTerrainHeight(bx + dx, bz + dz);
      if (h > maxGround) maxGround = h;
    }
  }
  const by = maxGround + 0.6; // Raised regal terrace right above highest natural contour
  const courtY = 1.6;         // Local courtyard surface height above `by`
  const keepZ = -6.8;
  const hallFloorY = courtY + 0.12;
  const porticoFloorY = courtY + 0.10;

  group.position.set(bx, by, bz);
  group.rotation.y = rotY;

  // --- Dedicated Warm Non-Icy Royal Full-PBR Material Palette (NEVER mutates shared materials!) ---
  const stoneWarm = new THREE.MeshPhysicalMaterial({
    map: textures.stoneWall.map,
    normalMap: textures.stoneWall.normalMap,
    roughnessMap: textures.stoneWall.roughnessMap,
    aoMap: textures.stoneWall.aoMap,
    aoMapIntensity: 0.9,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: '#dfd2bc',
    roughness: 0.88,
    metalness: 0.02,
    clearcoat: 0.0,
    clearcoatRoughness: 0.22
  });
  const stoneTrim = new THREE.MeshStandardMaterial({
    map: textures.stoneWall.map,
    normalMap: textures.stoneWall.normalMap,
    roughnessMap: textures.stoneWall.roughnessMap,
    aoMap: textures.stoneWall.aoMap,
    aoMapIntensity: 0.78,
    color: '#e8dcc7',
    roughness: 0.82,
    metalness: 0.02
  });
  const stoneDark = new THREE.MeshPhysicalMaterial({
    map: textures.stoneWall.map,
    normalMap: textures.stoneWall.normalMap,
    roughnessMap: textures.stoneWall.roughnessMap,
    aoMap: textures.stoneWall.aoMap,
    aoMapIntensity: 0.95,
    color: '#b8aa95',
    roughness: 0.92,
    metalness: 0.03,
    clearcoat: 0.0,
    clearcoatRoughness: 0.24
  });
  const interiorPlaster = new THREE.MeshStandardMaterial({
    map: textures.plaster.map,
    normalMap: textures.plaster.normalMap,
    roughnessMap: textures.plaster.roughnessMap,
    aoMap: textures.plaster.aoMap,
    aoMapIntensity: 0.65,
    color: '#ebe0cc',
    roughness: 0.9
  });
  const courtCobble = new THREE.MeshPhysicalMaterial({
    map: textures.cobble.map,
    normalMap: textures.cobble.normalMap,
    roughnessMap: textures.cobble.roughnessMap,
    aoMap: textures.cobble.aoMap,
    aoMapIntensity: 0.95,
    normalScale: new THREE.Vector2(1.5, 1.5),
    color: '#d8cbb5',
    roughness: 0.84,
    clearcoat: 0.0,
    clearcoatRoughness: 0.16
  });
  const hallFloorMat = new THREE.MeshStandardMaterial({
    map: textures.floorWood.map,
    normalMap: textures.floorWood.normalMap,
    roughnessMap: textures.floorWood.roughnessMap,
    aoMap: textures.floorWood.aoMap,
    aoMapIntensity: 0.75,
    color: '#c9b496',
    roughness: 0.56,
    metalness: 0.06
  });
  const darkWood = new THREE.MeshPhysicalMaterial({
    map: textures.darkWood.map,
    normalMap: textures.darkWood.normalMap,
    roughnessMap: textures.darkWood.roughnessMap,
    aoMap: textures.darkWood.aoMap,
    aoMapIntensity: 0.85,
    color: '#7e583a',
    roughness: 0.82,
    clearcoat: 0.0,
    clearcoatRoughness: 0.26
  });
  const roofTeal = new THREE.MeshPhysicalMaterial({
    map: textures.slateRoof.map,
    normalMap: textures.slateRoof.normalMap,
    roughnessMap: textures.slateRoof.roughnessMap,
    aoMap: textures.slateRoof.aoMap,
    aoMapIntensity: 0.92,
    normalScale: new THREE.Vector2(1.6, 1.6),
    color: '#2e635a',
    roughness: 0.68,
    metalness: 0.08,
    clearcoat: 0.0,
    clearcoatRoughness: 0.16
  });
  const roofMaroon = new THREE.MeshPhysicalMaterial({
    map: textures.slateRoof.map,
    normalMap: textures.slateRoof.normalMap,
    roughnessMap: textures.slateRoof.roughnessMap,
    aoMap: textures.slateRoof.aoMap,
    aoMapIntensity: 0.92,
    color: '#783239',
    roughness: 0.72,
    metalness: 0.06,
    clearcoat: 0.0,
    clearcoatRoughness: 0.16
  });
  const royalGold = new THREE.MeshStandardMaterial({
    map: textures.brassMetal.map,
    normalMap: textures.brassMetal.normalMap,
    roughnessMap: textures.brassMetal.roughnessMap,
    metalnessMap: textures.brassMetal.metalnessMap,
    aoMap: textures.brassMetal.aoMap,
    aoMapIntensity: 0.7,
    color: '#e8c97a',
    roughness: 1.0,
    metalness: 1.0
  });
  const wroughtIron = new THREE.MeshStandardMaterial({
    map: textures.ironMetal.map,
    normalMap: textures.ironMetal.normalMap,
    roughnessMap: textures.ironMetal.roughnessMap,
    metalnessMap: textures.ironMetal.metalnessMap,
    aoMap: textures.ironMetal.aoMap,
    aoMapIntensity: 0.75,
    roughness: 1.0,
    metalness: 1.0
  });
  const windowGlow = new THREE.MeshStandardMaterial({
    color: '#5a4d3c',
    emissive: '#ffbe66',
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.35
  });
  const carpetMaroon = new THREE.MeshStandardMaterial({ color: '#7a252d', roughness: 0.94 });
  const fabricCream = new THREE.MeshStandardMaterial({ color: '#e6dcc5', roughness: 0.92 });
  const bookBlue = new THREE.MeshStandardMaterial({ color: '#2b4d6e', roughness: 0.86 });
  const bookGreen = new THREE.MeshStandardMaterial({ color: '#335c42', roughness: 0.86 });
  const bookGold = new THREE.MeshStandardMaterial({ color: '#9a7a36', roughness: 0.8 });
  const breadMat = new THREE.MeshStandardMaterial({ color: '#c49652', roughness: 0.9 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: '#2b1810',
    emissive: '#ff5214',
    emissiveIntensity: 2.0,
    roughness: 0.9
  });
  const bannerMaroon = new THREE.MeshStandardMaterial({
    color: '#782b33',
    roughness: 0.88,
    side: THREE.DoubleSide
  });
  const bannerTeal = new THREE.MeshStandardMaterial({
    color: '#245d56',
    roughness: 0.88,
    side: THREE.DoubleSide
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ff9c38' });

  // Ultra-cheap matte materials for LOD1/LOD2 silhouettes (zero normal maps!)
  const stoneMidMat = new THREE.MeshStandardMaterial({ color: '#dfd2bc', roughness: 0.92 });
  const tealMidMat = new THREE.MeshStandardMaterial({ color: '#2e635a', roughness: 0.78 });
  const maroonMidMat = new THREE.MeshStandardMaterial({ color: '#783239', roughness: 0.8 });
  const woodMidMat = new THREE.MeshStandardMaterial({ color: '#7e583a', roughness: 0.88 });
  const goldMidMat = new THREE.MeshStandardMaterial({ color: '#d1aa50', roughness: 0.4, metalness: 0.7 });

  const banners = [];
  const flames = [];
  const doors = [];

  // Helpers targeting any specified group
  const addBoxTo = (target, w, h, d, lx, ly, lz, mat, collide = false, castShadow = true, receiveShadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    target.add(m);
    if (collide && collisions) {
      const wp = localToWorld(bx, bz, rotY, lx, lz);
      collisions.addBox({
        cx: wp.x,
        cz: wp.z,
        halfW: w * 0.5,
        halfD: d * 0.5,
        rotY,
        minY: by + ly - h * 0.5,
        maxY: by + ly + h * 0.5
      });
    }
    return m;
  };
  const addBox = (w, h, d, lx, ly, lz, mat, collide = false, castShadow = true) =>
    addBoxTo(lod0Ext, w, h, d, lx, ly, lz, mat, collide, castShadow, true);

  const addCylTo = (target, rt, rb, h, lx, ly, lz, segs, mat, collide = false, castShadow = true, receiveShadow = true) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    target.add(m);
    if (collide && collisions) {
      const wp = localToWorld(bx, bz, rotY, lx, lz);
      collisions.addCylinder(wp.x, wp.z, Math.max(rt, rb), by + ly - h * 0.5, by + ly + h * 0.5);
    }
    return m;
  };
  const addCyl = (rt, rb, h, lx, ly, lz, segs, mat, collide = false, castShadow = true) =>
    addCylTo(lod0Ext, rt, rb, h, lx, ly, lz, segs, mat, collide, castShadow, true);

  const addGableRoof = (w, d, baseY, ridgeH, mat, overhang = 0.9) => {
    const halfW = w * 0.5 + overhang;
    const slopeLen = Math.hypot(halfW, ridgeH);
    const angle = Math.atan2(ridgeH, halfW);
    const rLen = d + overhang * 2;
    const lSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.34, rLen), mat);
    lSlope.position.set(-halfW * 0.5, baseY + ridgeH * 0.5, 0);
    lSlope.rotation.z = angle;
    lSlope.castShadow = true;
    lSlope.receiveShadow = true;
    const rSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.34, rLen), mat);
    rSlope.position.set(halfW * 0.5, baseY + ridgeH * 0.5, 0);
    rSlope.rotation.z = -angle;
    rSlope.castShadow = true;
    rSlope.receiveShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, rLen + 0.3), royalGold);
    ridge.position.set(0, baseY + ridgeH + 0.08, 0);
    return { lSlope, rSlope, ridge };
  };

  const placeGableRoofOn = (w, d, lx, baseY, lz, ridgeH, mat, rot = 0, overhang = 0.9) => {
    const rg = new THREE.Group();
    rg.position.set(lx, baseY, lz);
    rg.rotation.y = rot;
    const { lSlope, rSlope, ridge } = addGableRoof(w, d, 0, ridgeH, mat, overhang);
    rg.add(lSlope, rSlope, ridge);
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, 0);
    sh.lineTo(w * 0.5, 0);
    sh.lineTo(0, ridgeH - 0.08);
    sh.closePath();
    const gGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.38, bevelEnabled: false });
    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(gGeo, stoneWarm);
      cap.position.set(0, 0, s * (d * 0.5 - 0.19) - 0.19);
      cap.castShadow = true;
      rg.add(cap);
    }
    lod0Ext.add(rg);
  };

  const addArchedWindowTo = (target, lx, ly, lz, w, h, wRotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(lx, ly, lz);
    wg.rotation.y = wRotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, h * 0.72 + 0.24, 0.22), stoneTrim);
    frame.position.y = -h * 0.14;
    const archRim = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5 + 0.16, w * 0.5 + 0.16, 0.24, 14, 1, false, 0, Math.PI), stoneTrim);
    archRim.rotation.z = Math.PI / 2;
    archRim.rotation.y = Math.PI / 2;
    archRim.position.y = h * 0.22;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.7, 0.12), windowGlow);
    pane.position.set(0, -h * 0.14, 0.08);
    const topPane = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, 0.12, 12, 1, false, 0, Math.PI), windowGlow);
    topPane.rotation.z = Math.PI / 2;
    topPane.rotation.y = Math.PI / 2;
    topPane.position.set(0, h * 0.21, 0.08);
    const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.08, h * 0.92, 0.16), darkWood);
    mulV.position.set(0, 0.02, 0.12);
    const mulH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.16), darkWood);
    mulH.position.set(0, -h * 0.08, 0.12);
    const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), royalGold);
    keystone.position.set(0, h * 0.22 + w * 0.5 + 0.18, 0.14);
    wg.add(frame, archRim, pane, topPane, mulV, mulH, keystone);
    target.add(wg);
  };
  const addArchedWindow = (lx, ly, lz, w, h, wRotY = 0) => addArchedWindowTo(lod0Ext, lx, ly, lz, w, h, wRotY);

  const addBanner = (lx, ly, lz, w, h, bRotY, mat, targetStatic = lod0Ext, targetDyn = dynamicGroup) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, w + 0.35, 6), royalGold);
    bar.rotation.z = Math.PI / 2;
    bar.rotation.y = bRotY;
    bar.position.set(lx, ly + h * 0.5, lz);
    targetStatic.add(bar);

    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 3), mat);
    cloth.position.set(lx, ly, lz);
    cloth.rotation.y = bRotY;
    cloth.userData.dynamic = true;
    targetDyn.add(cloth);
    banners.push({ mesh: cloth, phase: Math.random() * Math.PI * 2, isInterior: targetDyn === interiorGroup });
  };

  const addBrazierTo = (targetStatic, targetDyn, lx, ly, lz, registerLight = true) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.92, 8), stoneTrim);
    ped.position.set(lx, ly + 0.46, lz);
    ped.castShadow = targetStatic === lod0Ext;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.26, 0.34, 10), royalGold);
    bowl.position.set(lx, ly + 1.02, lz);
    const flame = createRealisticFlame({ width: 0.78, height: 0.98, withEmbers: true, withSmoke: false, emberCount: 8 });
    flame.position.set(lx, ly + 1.08, lz);
    flames.push({ mesh: flame, phase: Math.random() * Math.PI * 2, isInterior: targetDyn === interiorGroup });
    targetStatic.add(ped, bowl);
    targetDyn.add(flame);
    if (registerLight && lightPool) {
      const wp = localToWorld(bx, bz, rotY, lx, lz);
      lightPool.registerSource({
        position: new THREE.Vector3(wp.x, by + ly + 1.65, wp.z),
        color: '#ffab4c',
        intensity: 6.5,
        distance: 18,
        decay: 1.4,
        kind: 'fire',
        flickerPhase: Math.random() * 6
      });
    }
  };
  const addBrazier = (lx, ly, lz) => addBrazierTo(lod0Ext, dynamicGroup, lx, ly, lz, true);

  const addMerlons = (x0, z0, x1, z1, topY, count, thick = 0.78) => {
    const angle = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const m = new THREE.Mesh(new THREE.BoxGeometry(thick, 1.05, 1.15), stoneTrim);
      m.position.set(x0 + (x1 - x0) * t, topY + 0.52, z0 + (z1 - z0) * t);
      m.rotation.y = angle;
      m.castShadow = true;
      lod0Ext.add(m);
    }
  };

  const addRoundTower = (lx, baseY, lz, radius, height, roofH, roofMat, collide = true, withBalcony = false) => {
    addCyl(radius * 1.06, radius * 1.18, 3.2, lx, baseY + 1.6, lz, 18, stoneDark, false);
    addCyl(radius, radius * 1.04, height, lx, baseY + height * 0.5, lz, 18, stoneWarm, collide);
    for (const frac of [0.38, 0.72, 1.0]) {
      addCyl(radius + 0.24, radius + 0.16, 0.36, lx, baseY + height * frac, lz, 18, stoneTrim, false);
    }
    if (withBalcony) {
      addCyl(radius + 0.62, radius + 0.45, 0.28, lx, baseY + height - 2.2, lz, 16, darkWood, false);
      const rail = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.56, 0.1, 6, 18), darkWood);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(lx, baseY + height - 1.4, lz);
      lod0Ext.add(rail);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      addArchedWindow(lx + Math.sin(a) * (radius + 0.04), baseY + height * 0.58, lz + Math.cos(a) * (radius + 0.04), 0.72, 2.2, a);
      addArchedWindow(lx + Math.sin(a) * (radius + 0.04), baseY + height * 0.85, lz + Math.cos(a) * (radius + 0.04), 0.65, 1.9, a);
    }
    const roofBase = baseY + height;
    addCyl(radius * 0.9, radius + 1.05, 1.4, lx, roofBase + 0.65, lz, 18, roofMat, false);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius + 0.95, roofH, 18), roofMat);
    cone.position.set(lx, roofBase + 1.2 + roofH * 0.5, lz);
    cone.castShadow = true;
    cone.receiveShadow = true;
    lod0Ext.add(cone);

    const spireY = roofBase + 1.2 + roofH;
    addCyl(0.05, 0.18, 2.6, lx, spireY + 1.1, lz, 8, royalGold, false);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), royalGold);
    orb.position.set(lx, spireY + 2.45, lz);
    lod0Ext.add(orb);

    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.65), bannerMaroon);
    flag.position.set(lx + 0.85, spireY + 1.85, lz);
    flag.userData.dynamic = true;
    dynamicGroup.add(flag);
    banners.push({ mesh: flag, phase: lx * 0.3 + lz * 0.2, isInterior: false });
  };

  const addMiniTurret = (lx, baseY, lz, r, h, roofH, mat) => {
    addCyl(r, r * 0.38, 1.35, lx, baseY - 0.5, lz, 12, stoneTrim, false);
    addCyl(r, r, h, lx, baseY + h * 0.5, lz, 12, stoneWarm, false);
    addCyl(r + 0.18, r + 0.18, 0.24, lx, baseY + h, lz, 12, darkWood, false);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r + 0.48, roofH, 12), mat);
    cone.position.set(lx, baseY + h + roofH * 0.5, lz);
    cone.castShadow = true;
    lod0Ext.add(cone);
    addCyl(0.03, 0.1, 1.2, lx, baseY + h + roofH + 0.5, lz, 6, royalGold, false);
  };

  // =========================================================================
  // 1. GROUNDED TERRACE PLINTH, OPEN COURTYARD & GRAND STAIRCASE (ZERO Z-FIGHT!)
  // =========================================================================
  const skirtBottom = -6.4;
  const deckThickness = 0.30;
  const skirtTop = courtY - deckThickness;
  const skirtH = skirtTop - skirtBottom;
  addBox(48, skirtH, 48, 0, skirtBottom + skirtH * 0.5, 0, stoneDark, false, false);
  addBox(48, deckThickness, 48, 0, courtY - deckThickness * 0.5, 0, courtCobble, false, false);
  collisions.addFlatDeck(bx, bz, 23.4, 23.4, rotY, by + courtY);

  const stairW = 11.4;
  const stairSteps = 9;
  const stairTopY = courtY - 0.18;
  const stairBotY = -1.6;
  for (let s = 0; s < stairSteps; s++) {
    const t = s / (stairSteps - 1);
    const sy = stairBotY + (stairTopY - stairBotY) * (1 - t);
    const sz = 24.3 + t * 7.2;
    const h = Math.max(0.4, sy - (stairBotY - 1.5));
    addBox(stairW, h, 1.04, 0, sy - h * 0.5, sz, stoneTrim, false, true);
  }
  const stCenter = localToWorld(bx, bz, rotY, 0, 27.5);
  collisions.addRampDeck(stCenter.x, stCenter.z, stairW * 0.5, 4.2, rotY, by + courtY, by + stairBotY + 0.15, true);

  for (const s of [-1, 1]) {
    addBox(0.95, 3.6, 8.6, s * (stairW * 0.5 + 0.45), 0.1, 27.3, stoneTrim, true);
    addBox(1.45, 2.5, 1.45, s * (stairW * 0.5 + 0.45), 1.45, 31.6, stoneTrim, true);
    addBrazier(s * (stairW * 0.5 + 0.45), 2.7, 31.6);
    addBrazier(s * 6.8, courtY, 17.5);
  }

  // =========================================================================
  // 2. OUTER CURTAIN WALLS, BATTLEMENTS & GATEHOUSE TOWERS
  // =========================================================================
  const wallH = 6.2;
  const wy = courtY + wallH * 0.5;
  addBox(16.0, wallH, 1.6, -13.35, wy, 22.0, stoneWarm, true);
  addBox(16.0, wallH, 1.6, 13.35, wy, 22.0, stoneWarm, true);
  addMerlons(-21.0, 22.0, -6.4, 22.0, courtY + wallH, 7);
  addMerlons(6.4, 22.0, 21.0, 22.0, courtY + wallH, 7);
  addBox(1.6, wallH, 44.0, -22.2, wy, 0.0, stoneWarm, true);
  addBox(1.6, wallH, 44.0, 22.2, wy, 0.0, stoneWarm, true);
  addBox(42.7, wallH, 1.6, 0.0, wy, -22.2, stoneWarm, true);
  for (const cx of [-22.2, 22.2]) {
    addBox(1.9, wallH + 0.5, 1.9, cx, courtY + (wallH + 0.5) * 0.5, 22.0, stoneDark, true);
    addBox(1.9, wallH + 0.5, 1.9, cx, courtY + (wallH + 0.5) * 0.5, -22.2, stoneDark, true);
  }
  addMerlons(-22.2, -20.5, -22.2, 20.5, courtY + wallH, 14);
  addMerlons(22.2, -20.5, 22.2, 20.5, courtY + wallH, 14);
  addMerlons(-20.5, -22.2, 20.5, -22.2, courtY + wallH, 14);

  addRoundTower(-6.2, courtY, 22.2, 2.35, 11.2, 7.6, roofTeal, true, true);
  addRoundTower(6.2, courtY, 22.2, 2.35, 11.2, 7.6, roofTeal, true, true);
  addBox(10.6, 1.4, 2.0, 0, courtY + 7.2, 22.2, stoneTrim, false);
  addBanner(0, courtY + 5.8, 23.35, 1.8, 3.8, 0, bannerMaroon);

  // =========================================================================
  // 3. HOLLOW ACCESSIBLE LEVEL 1 GREAT HALL & PORTICO + OPENABLE DOUBLE DOORS
  // =========================================================================
  // Thick exterior stone shell walls leaving spacious interior (24m × 14m × 10.2m)!
  addBox(1.0, 10.5, 16.0, -12.5, courtY + 5.25, keepZ, stoneWarm, true);
  addBox(1.0, 10.5, 16.0, 12.5, courtY + 5.25, keepZ, stoneWarm, true);
  addBox(24.0, 10.5, 1.0, 0, courtY + 5.25, keepZ - 7.5, stoneWarm, true); // Rear wall trimmed inside sides!
  // Front Great Hall wall split cleanly around wide 4.4m × 5.8m inner archway (z = +0.7)
  addBox(9.8, 10.5, 1.0, -7.1, courtY + 5.25, keepZ + 7.5, stoneWarm, true);
  addBox(9.8, 10.5, 1.0, 7.1, courtY + 5.25, keepZ + 7.5, stoneWarm, true);
  addBox(4.4, 4.7, 1.0, 0, courtY + 5.8 + 2.35, keepZ + 7.5, stoneWarm, false);
  // Cornice band & solid Great Hall ceiling slab (no sky leaking inside!)
  addBox(26.8, 0.55, 16.8, 0, courtY + 10.5, keepZ, stoneTrim, false);

  for (const sx of [-12.6, -5.2, 5.2, 12.6]) {
    addBox(1.1, 10.2, 1.2, sx, courtY + 5.1, keepZ + 8.1, stoneDark, true);
  }
  placeGableRoofOn(8.6, 15.6, -9.2, courtY + 10.75, keepZ, 4.6, roofTeal, 0, 0.85);
  placeGableRoofOn(8.6, 15.6, 9.2, courtY + 10.75, keepZ, 4.6, roofTeal, 0, 0.85);

  // Hollow projecting Royal Entrance Portico (x ∈ [-4.6..+4.6], z ∈ [+1.2..+5.0])
  addBox(0.8, 8.8, 3.8, -4.2, courtY + 4.4, 3.1, stoneTrim, true);
  addBox(0.8, 8.8, 3.8, 4.2, courtY + 4.4, 3.1, stoneTrim, true);
  // Front portico jambs split around wide 4.0m × 5.4m royal entrance doorway!
  addBox(1.8, 8.8, 0.8, -2.9, courtY + 4.4, 4.6, stoneTrim, true);
  addBox(1.8, 8.8, 0.8, 2.9, courtY + 4.4, 4.6, stoneTrim, true);
  addBox(4.0, 3.4, 0.8, 0, courtY + 5.4 + 1.7, 4.6, stoneTrim, false);
  // Portico roof & ceiling
  addBox(7.6, 0.35, 3.8, 0, courtY + 8.55, 3.1, darkWood, false, false);
  placeGableRoofOn(5.2, 9.2, 0, courtY + 8.8, keepZ + 9.2, 3.6, roofMaroon, Math.PI / 2, 0.72);
  // Gold entrance crest & flanking heraldic banners
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), royalGold);
  crest.position.set(0, courtY + 6.85, keepZ + 12.02);
  lod0Ext.add(crest);
  addBanner(-3.4, courtY + 4.4, keepZ + 12.0, 1.15, 3.6, 0, bannerMaroon);
  addBanner(3.4, courtY + 4.4, keepZ + 12.0, 1.15, 3.6, 0, bannerMaroon);

  // Openable Grand Carved Dark-Oak Royal Double Doors (swing INWARD into portico on [E]!)
  {
    const doorW = 4.0;
    const doorH = 5.4;
    const doorZ = 4.65;
    const doorState = { open: false, angle: 0, targetAngle: 0 };

    const makeLeaf = (side) => {
      const pivot = new THREE.Group();
      pivot.userData.dynamic = true;
      pivot.position.set(side * doorW * 0.5, porticoFloorY, doorZ);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.495, doorH, 0.18), darkWood);
      leaf.position.set(-side * doorW * 0.2475, doorH * 0.5, 0);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.22), royalGold);
      trim.position.set(-side * (doorW * 0.48), doorH * 0.5, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 6, 12), royalGold);
      ring.position.set(-side * (doorW * 0.36), doorH * 0.42, 0.14);
      const ringIn = ring.clone();
      ringIn.position.z = -0.14;
      pivot.add(leaf, trim, ring, ringIn);
      dynamicGroup.add(pivot);
      return pivot;
    };
    const pivotL = makeLeaf(-1);
    const pivotR = makeLeaf(1);

    const doorWp = localToWorld(bx, bz, rotY, 0, doorZ);
    const doorCol = collisions.addBox({
      cx: doorWp.x,
      cz: doorWp.z,
      halfW: doorW * 0.5,
      halfD: 0.22,
      rotY,
      minY: by + porticoFloorY - 0.1,
      maxY: by + porticoFloorY + doorH
    });
    doors.push({
      update(dt) {
        doorState.angle += (doorState.targetAngle - doorState.angle) * Math.min(1, dt * 6.5);
        // Verified Three.js Y-rotation signs: +angle swings left leaf inward (-Z), -angle swings right leaf inward (-Z)!
        pivotL.rotation.y = doorState.angle;
        pivotR.rotation.y = -doorState.angle;
      }
    });
    if (interactions) {
      interactions.register({
        id: 'royal_castle_main_doors',
        position: new THREE.Vector3(doorWp.x, by + porticoFloorY + 1.5, doorWp.z),
        radius: 4.4,
        getLabel: () => (doorState.open ? 'Close Royal Gate Doors' : 'Enter Highspire Castle'),
        onInteract: (ctx) => {
          doorState.open = !doorState.open;
          doorState.targetAngle = doorState.open ? Math.PI * 0.56 : 0;
          doorCol.enabled = !doorState.open;
          ctx.audio.playDoorToggle(doorState.open);
        }
      });
    }
  }

  // Exterior Great Hall arched windows (front, rear & sides)
  for (const wx of [-8.8, 8.8]) {
    addArchedWindow(wx, courtY + 4.8, keepZ + 8.05, 2.3, 4.4, 0);
    addArchedWindow(wx, courtY + 4.8, keepZ - 8.05, 2.3, 4.4, Math.PI);
  }
  addArchedWindow(0, courtY + 4.8, keepZ - 8.05, 3.2, 5.2, Math.PI);
  for (const wz of [-4.2, -9.8]) {
    addArchedWindow(-13.05, courtY + 5.0, wz, 2.2, 4.4, -Math.PI / 2);
    addArchedWindow(13.05, courtY + 5.0, wz, 2.2, 4.4, Math.PI / 2);
  }

  // =========================================================================
  // 4. UPPER LEVEL 2 RESIDENCE & SOARING CENTRAL SPIRE (LOD0 EXTERIOR)
  // =========================================================================
  addBox(18.5, 9.2, 12.0, 0, courtY + 14.8, keepZ - 0.8, stoneWarm, false);
  addBox(19.2, 0.48, 12.7, 0, courtY + 19.4, keepZ - 0.8, stoneTrim, false);
  for (const sx of [-9.0, -4.5, 0, 4.5, 9.0]) {
    addBox(0.32, 8.8, 0.36, sx, courtY + 14.8, keepZ + 5.28, darkWood, false);
  }
  addBox(11.6, 0.42, 3.2, 0, courtY + 13.0, keepZ + 6.5, darkWood, false);
  addBox(11.6, 1.05, 0.24, 0, courtY + 13.7, keepZ + 8.0, darkWood, false);
  for (let bxP = -5.2; bxP <= 5.2; bxP += 1.72) {
    addBox(0.22, 1.25, 0.22, bxP, courtY + 13.7, keepZ + 8.0, darkWood, false);
    addBox(0.28, 1.4, 0.28, bxP, courtY + 12.25, keepZ + 6.6, darkWood, false);
  }
  for (const wx of [-6.0, 0, 6.0]) {
    addArchedWindow(wx, courtY + 15.8, keepZ + 5.28, 2.0, 3.6, 0);
  }
  placeGableRoofOn(12.0, 18.5, 0, courtY + 19.6, keepZ - 0.8, 4.2, roofTeal, Math.PI / 2, 0.9);
  addBanner(-6.6, courtY + 12.8, keepZ + 5.65, 1.0, 2.9, 0, bannerTeal);
  addBanner(6.6, courtY + 12.8, keepZ + 5.65, 1.0, 2.9, 0, bannerTeal);

  const spireZ = keepZ - 1.2;
  addBox(8.8, 12.6, 8.8, 0, courtY + 25.4, spireZ, stoneWarm, false);
  addBox(9.6, 0.45, 9.6, 0, courtY + 31.6, spireZ, darkWood, false);
  addBox(9.2, 0.26, 9.2, 0, courtY + 24.4, spireZ, royalGold, false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    addArchedWindow(Math.sin(a) * 4.46, courtY + 27.9, spireZ + Math.cos(a) * 4.46, 1.8, 4.0, a);
  }
  const octBase = courtY + 31.8;
  addCyl(2.9, 3.1, 4.6, 0, octBase + 2.3, spireZ, 8, stoneTrim, false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addArchedWindow(Math.sin(a) * 2.95, octBase + 2.4, spireZ + Math.cos(a) * 2.95, 0.9, 2.2, a);
  }
  const grandCone = new THREE.Mesh(new THREE.ConeGeometry(3.55, 11.8, 8), roofTeal);
  grandCone.position.set(0, octBase + 4.6 + 5.9, spireZ);
  grandCone.castShadow = true;
  lod0Ext.add(grandCone);
  addCyl(0.08, 0.26, 4.0, 0, octBase + 17.8, spireZ, 8, royalGold, false);
  const crownOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), royalGold);
  crownOrb.position.set(0, octBase + 20.0, spireZ);
  lod0Ext.add(crownOrb);
  const mainFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.05), bannerMaroon);
  mainFlag.position.set(1.45, octBase + 18.8, spireZ);
  mainFlag.userData.dynamic = true;
  dynamicGroup.add(mainFlag);
  banners.push({ mesh: mainFlag, phase: 0.5, isInterior: false });

  // Four tall flanking towers & four corbelled mini turrets
  // Shifted front towers outward to x=±16.4 so even their flared stone plinth (r=4.01)
  // sits completely OUTSIDE the Great Hall interior wall (x=±12.0) — zero pillar/bookshelf clipping!
  addRoundTower(-16.4, courtY, keepZ + 6.5, 3.4, 21.5, 10.6, roofTeal, true, true);
  addRoundTower(16.4, courtY, keepZ + 6.5, 3.4, 21.5, 10.6, roofTeal, true, true);
  addRoundTower(-17.8, courtY, -19.5, 3.1, 18.2, 9.2, roofMaroon, true, false);
  addRoundTower(17.8, courtY, -19.5, 3.1, 18.2, 9.2, roofMaroon, true, false);
  addMiniTurret(-9.6, courtY + 18.8, keepZ + 5.2, 1.35, 5.2, 5.4, roofTeal);
  addMiniTurret(9.6, courtY + 18.8, keepZ + 5.2, 1.35, 5.2, 5.4, roofTeal);
  addMiniTurret(-9.6, courtY + 18.8, keepZ - 6.8, 1.35, 4.8, 5.0, roofMaroon);
  addMiniTurret(9.6, courtY + 18.8, keepZ - 6.8, 1.35, 4.8, 5.0, roofMaroon);

  // =========================================================================
  // 5. FULL ACCESSIBLE ROYAL GREAT HALL INTERIOR (distance-culled for FPS!)
  // =========================================================================
  // Separate floor heights (portico = courtY+0.10, Great Hall = courtY+0.12, carpet = +0.03 -> ZERO Z-fighting!)
  addBoxTo(interiorGroup, 7.6, 0.10, 4.6, 0, courtY + 0.05, 2.7, stoneTrim, false, false, true);
  addBoxTo(interiorGroup, 24.0, 0.12, 14.0, 0, courtY + 0.06, keepZ, hallFloorMat, false, false, true);
  const hallWp = localToWorld(bx, bz, rotY, 0, keepZ);
  collisions.addFlatDeck(hallWp.x, hallWp.z, 11.9, 6.9, rotY, by + hallFloorY);
  // Register Great Hall & entrance portico interior camera zones (auto-zoom & wall clamp!)
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({
      cx: hallWp.x,
      cz: hallWp.z,
      halfW: 11.82,
      halfD: 6.85,
      rotY,
      minY: by + hallFloorY - 0.2,
      maxY: by + courtY + 9.9,
      maxCamDist: 3.4
    });
    const portWp = localToWorld(bx, bz, rotY, 0, 2.4);
    collisions.addInteriorZone({
      cx: portWp.x,
      cz: portWp.z,
      halfW: 3.65,
      halfD: 2.45,
      rotY,
      minY: by + porticoFloorY - 0.2,
      maxY: by + courtY + 8.3,
      maxCamDist: 2.6
    });
  }

  // Plush crimson-and-gold royal carpet runner down the central nave + flush portico runner
  addBoxTo(interiorGroup, 3.2, 0.03, 8.3, 0, hallFloorY + 0.015, -3.8, carpetMaroon, false, false, true);
  for (const sx of [-1.42, 1.42]) {
    addBoxTo(interiorGroup, 0.18, 0.035, 8.3, sx, hallFloorY + 0.018, -3.8, royalGold, false, false, true);
  }
  addBoxTo(interiorGroup, 3.0, 0.03, 4.1, 0, porticoFloorY + 0.015, 2.45, carpetMaroon, false, false, true);
  for (const sx of [-1.32, 1.32]) {
    addBoxTo(interiorGroup, 0.16, 0.035, 4.1, sx, porticoFloorY + 0.018, 2.45, royalGold, false, false, true);
  }

  // Warm cream plaster interior wainscoting & exposed dark-oak ceiling beams
  addBoxTo(interiorGroup, 0.12, 9.6, 13.8, -11.92, courtY + 5.0, keepZ, interiorPlaster, false, false, true);
  addBoxTo(interiorGroup, 0.12, 9.6, 13.8, 11.92, courtY + 5.0, keepZ, interiorPlaster, false, false, true);
  addBoxTo(interiorGroup, 23.8, 9.6, 0.12, 0, courtY + 5.0, keepZ - 6.92, interiorPlaster, false, false, true);
  addBoxTo(interiorGroup, 24.0, 0.35, 14.0, 0, courtY + 10.1, keepZ, darkWood, false, false, true);
  for (const bzBeam of [-1.0, -4.6, -8.2, -11.8]) {
    addBoxTo(interiorGroup, 23.6, 0.42, 0.42, 0, courtY + 9.68, bzBeam, darkWood, false, false, false);
  }

  // Glowing interior arched windows matching exterior walls
  for (const wz of [-4.2, -9.8]) {
    addArchedWindowTo(interiorGroup, -11.82, courtY + 5.0, wz, 2.0, 4.0, Math.PI / 2);
    addArchedWindowTo(interiorGroup, 11.82, courtY + 5.0, wz, 2.0, 4.0, -Math.PI / 2);
  }
  for (const wx of [-8.8, 8.8]) {
    addArchedWindowTo(interiorGroup, wx, courtY + 4.8, keepZ - 6.82, 2.1, 4.0, 0);
  }
  addArchedWindowTo(interiorGroup, 0, courtY + 5.2, keepZ - 6.82, 3.0, 4.6, 0);

  // Six fluted carved stone colonnade pillars framing the grand nave
  for (const px of [-5.2, 5.2]) {
    for (const pz of [-1.8, -5.8, -9.8]) {
      addBoxTo(interiorGroup, 1.32, 0.65, 1.32, px, hallFloorY + 0.325, pz, stoneDark, true, false, true);
      addCylTo(interiorGroup, 0.48, 0.54, 8.4, px, hallFloorY + 4.85, pz, 10, stoneTrim, true, false, true);
      addBoxTo(interiorGroup, 1.24, 0.48, 1.24, px, hallFloorY + 9.25, pz, stoneTrim, false, false, false);
      addCylTo(interiorGroup, 0.62, 0.52, 0.16, px, hallFloorY + 8.95, pz, 10, royalGold, false, false, false);
    }
  }

  // Raised Royal Throne Dais + 3 Wide Stone Steps + Golden Throne
  const daisH = 0.66;
  const daisZ = -11.5;
  addBoxTo(interiorGroup, 8.4, daisH, 4.2, 0, hallFloorY + daisH * 0.5, daisZ, stoneTrim, false, false, true);
  addBoxTo(interiorGroup, 7.6, 0.03, 3.4, 0, hallFloorY + daisH + 0.015, daisZ, carpetMaroon, false, false, true);
  const daisWp = localToWorld(bx, bz, rotY, 0, daisZ);
  collisions.addFlatDeck(daisWp.x, daisWp.z, 4.2, 2.1, rotY, by + hallFloorY + daisH);
  for (let s = 0; s < 3; s++) {
    const sy = hallFloorY + (s + 1) * (daisH / 3) - 0.11;
    addBoxTo(interiorGroup, 5.4, 0.22, 0.55, 0, sy, -8.3 - s * 0.5, stoneTrim, false, false, true);
  }
  const stDaisWp = localToWorld(bx, bz, rotY, 0, -8.8);
  collisions.addRampDeck(stDaisWp.x, stDaisWp.z, 2.7, 0.9, rotY, by + hallFloorY + daisH, by + hallFloorY, true);

  // Ornate Golden Royal Throne on dais
  const thY = hallFloorY + daisH + 0.03;
  const thZ = -12.35;
  addBoxTo(interiorGroup, 1.8, 0.6, 1.2, 0, thY + 0.3, thZ, darkWood, true, false, true);
  addBoxTo(interiorGroup, 1.5, 0.16, 1.0, 0, thY + 0.66, thZ + 0.05, carpetMaroon, false, false, true);
  addBoxTo(interiorGroup, 1.68, 2.8, 0.26, 0, thY + 1.55, thZ - 0.48, darkWood, false, false, true);
  addBoxTo(interiorGroup, 1.28, 2.2, 0.12, 0, thY + 1.52, thZ - 0.33, carpetMaroon, false, false, true);
  for (const sx of [-0.82, 0.82]) {
    addBoxTo(interiorGroup, 0.18, 0.95, 1.05, sx, thY + 0.72, thZ + 0.02, royalGold, false, false, false);
    addCylTo(interiorGroup, 0.08, 0.12, 0.6, sx, thY + 3.1, thZ - 0.48, 6, royalGold, false, false, false);
  }
  const throneCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), royalGold);
  throneCrown.position.set(0, thY + 3.22, thZ - 0.44);
  interiorGroup.add(throneCrown);
  addBanner(-3.1, hallFloorY + 5.2, keepZ - 6.72, 1.4, 4.2, 0, bannerMaroon, interiorGroup, interiorGroup);
  addBanner(3.1, hallFloorY + 5.2, keepZ - 6.72, 1.4, 4.2, 0, bannerMaroon, interiorGroup, interiorGroup);
  addBrazierTo(interiorGroup, interiorGroup, -3.5, hallFloorY + daisH, -10.2, true);
  addBrazierTo(interiorGroup, interiorGroup, 3.5, hallFloorY + daisH, -10.2, true);

  // Two Hanging Wrought-Iron & Gold Royal Wheel Chandeliers
  for (const chZ of [-2.4, -7.8]) {
    const cg = new THREE.Group();
    cg.position.set(0, courtY + 9.6, chZ);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), wroughtIron);
    chain.position.y = -1.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.08, 6, 18), royalGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -2.4;
    cg.add(chain, ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.28, 6), fabricCream);
      cand.position.set(Math.cos(a) * 1.55, -2.22, Math.sin(a) * 1.55);
      const fl = createRealisticFlame({ width: 0.18, height: 0.28, withEmbers: false, isCandle: true });
      fl.position.set(Math.cos(a) * 1.55, -2.10, Math.sin(a) * 1.55);
      cg.add(cand, fl);
    }
    interiorGroup.add(cg);
    if (lightPool) {
      const cwp = localToWorld(bx, bz, rotY, 0, chZ);
      lightPool.registerSource({
        position: new THREE.Vector3(cwp.x, by + courtY + 7.1, cwp.z),
        color: '#ffcb7e',
        intensity: 10.5,
        distance: 18,
        decay: 1.35,
        kind: 'fire',
        flickerPhase: Math.random() * 6
      });
    }
  }

  // Grand Stone Fireplace on West Wall (x = -11.3, z = -6.8)
  {
    const fx = -11.15;
    const fz = -6.8;
    addBoxTo(interiorGroup, 1.45, 0.3, 3.6, fx, hallFloorY + 0.15, fz, stoneDark, true, false, true);
    addBoxTo(interiorGroup, 1.25, 2.5, 0.6, fx, hallFloorY + 1.5, fz - 1.45, stoneTrim, false, false, true);
    addBoxTo(interiorGroup, 1.25, 2.5, 0.6, fx, hallFloorY + 1.5, fz + 1.45, stoneTrim, false, false, true);
    addBoxTo(interiorGroup, 1.55, 0.45, 3.9, fx, hallFloorY + 2.85, fz, darkWood, false, false, true);
    addBoxTo(interiorGroup, 0.95, 5.8, 2.2, fx - 0.18, hallFloorY + 5.95, fz, stoneDark, false, false, true);
    addCylTo(interiorGroup, 0.14, 0.16, 1.6, fx + 0.15, hallFloorY + 0.46, fz, 7, emberMat, false, false, false);
    const fFlame = createRealisticFlame({ width: 1.85, height: 1.65, withEmbers: true, withSmoke: true, emberCount: 16 });
    fFlame.position.set(fx + 0.18, hallFloorY + 0.42, fz);
    interiorGroup.add(fFlame);
    flames.push({ mesh: fFlame, phase: 1.2, isInterior: true });
    if (lightPool) {
      const fwp = localToWorld(bx, bz, rotY, fx + 1.0, fz);
      lightPool.registerSource({
        position: new THREE.Vector3(fwp.x, by + hallFloorY + 1.5, fwp.z),
        color: '#ff9638',
        intensity: 11.5,
        distance: 16,
        decay: 1.35,
        kind: 'fire',
        flickerPhase: 0.7
      });
    }
  }

  // Carved Royal Banquet Tables (West aisle + East front dining nook)
  const addBanquetTable = (tx, tz, lengthZ) => {
    addBoxTo(interiorGroup, 1.65, 0.12, lengthZ, tx, hallFloorY + 0.86, tz, darkWood, true, false, true);
    addBoxTo(interiorGroup, 0.9, 0.03, lengthZ - 0.25, tx, hallFloorY + 0.935, tz, carpetMaroon, false, false, true);
    for (const lzOff of [-lengthZ * 0.36, lengthZ * 0.36]) {
      addBoxTo(interiorGroup, 1.2, 0.82, 0.18, tx, hallFloorY + 0.41, tz + lzOff, darkWood, false, false, true);
      // Golden goblets & loaves of bread
      addCylTo(interiorGroup, 0.08, 0.06, 0.22, tx - 0.32, hallFloorY + 1.06, tz + lzOff * 0.65, 7, royalGold, false, false, false);
      addCylTo(interiorGroup, 0.08, 0.06, 0.22, tx + 0.3, hallFloorY + 1.06, tz + lzOff * 0.3, 7, royalGold, false, false, false);
    }
    const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 5), breadMat);
    loaf.scale.set(1.2, 0.65, 0.95);
    loaf.position.set(tx, hallFloorY + 1.05, tz);
    interiorGroup.add(loaf);
    // Flanking wooden benches
    for (const bxOff of [-1.25, 1.25]) {
      addBoxTo(interiorGroup, 0.44, 0.08, lengthZ - 0.4, tx + bxOff, hallFloorY + 0.48, tz, darkWood, false, false, true);
      addBoxTo(interiorGroup, 0.36, 0.44, 0.14, tx + bxOff, hallFloorY + 0.22, tz - lengthZ * 0.32, darkWood, false, false, false);
      addBoxTo(interiorGroup, 0.36, 0.44, 0.14, tx + bxOff, hallFloorY + 0.22, tz + lengthZ * 0.32, darkWood, false, false, false);
    }
  };
  addBanquetTable(-8.0, -6.8, 4.8);
  addBanquetTable(8.2, -3.0, 3.0);

  // Tall Royal Bookshelf on East Wall (centered cleanly between east windows, bed & dining table!)
  {
    const sx = 11.45;
    const sz = -7.0;
    addBoxTo(interiorGroup, 0.68, 3.6, 2.6, sx, hallFloorY + 1.8, sz, darkWood, true, false, true);
    const bMats = [bookBlue, bookGreen, carpetMaroon, bookGold];
    for (let sh = 0; sh < 4; sh++) {
      const sy = hallFloorY + 0.65 + sh * 0.72;
      addBoxTo(interiorGroup, 0.72, 0.06, 2.4, sx - 0.02, sy, sz, darkWood, false, false, false);
      for (let bi = 0; bi < 6; bi++) {
        addBoxTo(interiorGroup, 0.38, 0.42, 0.28, sx - 0.16, sy + 0.24, sz - 0.92 + bi * 0.36, bMats[(sh + bi) % bMats.length], false, false, false);
      }
    }
  }

  // Grand Four-Poster Royal Canopy Bed Chamber (East rear nook: interactive Sleep Until Morning!)
  {
    const bedX = 9.8;
    const bedZ = -10.6;
    // Woven chamber rug underneath
    addBoxTo(interiorGroup, 4.2, 0.03, 4.4, bedX - 0.4, hallFloorY + 0.015, bedZ, bannerTeal, false, false, true);
    // Heavy oak frame & 4 tall gilded canopy posts
    addBoxTo(interiorGroup, 2.5, 0.42, 1.9, bedX, hallFloorY + 0.25, bedZ, darkWood, true, false, true);
    addBoxTo(interiorGroup, 2.34, 0.28, 1.72, bedX, hallFloorY + 0.56, bedZ, fabricCream, false, false, true);
    addBoxTo(interiorGroup, 1.65, 0.14, 1.76, bedX - 0.3, hallFloorY + 0.7, bedZ, carpetMaroon, false, false, true);
    addBoxTo(interiorGroup, 0.46, 0.18, 1.28, bedX + 0.85, hallFloorY + 0.75, bedZ, fabricCream, false, false, true);
    for (const px of [-1.22, 1.22]) {
      for (const pz of [-0.92, 0.92]) {
        addCylTo(interiorGroup, 0.075, 0.09, 2.95, bedX + px, hallFloorY + 1.48, bedZ + pz, 8, darkWood, false, false, false);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), royalGold);
        cap.position.set(bedX + px, hallFloorY + 3.0, bedZ + pz);
        interiorGroup.add(cap);
      }
    }
    addBoxTo(interiorGroup, 2.7, 0.24, 2.1, bedX, hallFloorY + 2.95, bedZ, carpetMaroon, false, false, false);
    addBoxTo(interiorGroup, 2.8, 0.09, 2.2, bedX, hallFloorY + 2.82, bedZ, royalGold, false, false, false);
    // Bedside oak nightstand with candle
    addBoxTo(interiorGroup, 0.58, 0.62, 0.58, bedX + 0.92, hallFloorY + 0.31, bedZ + 1.38, darkWood, false, false, true);
    addCylTo(interiorGroup, 0.05, 0.06, 0.24, bedX + 0.92, hallFloorY + 0.74, bedZ + 1.38, 6, fabricCream, false, false, false);
    const bedFl = createRealisticFlame({ width: 0.16, height: 0.24, withEmbers: false, isCandle: true });
    bedFl.position.set(bedX + 0.92, hallFloorY + 0.85, bedZ + 1.38);
    interiorGroup.add(bedFl);

    if (interactions) {
      const bwp = localToWorld(bx, bz, rotY, bedX - 0.3, bedZ);
      interactions.register({
        id: 'royal_castle_bed',
        position: new THREE.Vector3(bwp.x, by + hallFloorY + 0.9, bwp.z),
        radius: 3.9,
        getLabel: (ctx) => {
          const isNight = ctx.state.hour >= 18 || ctx.state.hour < 6.5;
          return isNight ? 'Sleep Until Morning (Royal Chamber)' : 'Rest in Royal Bed (Morning)';
        },
        onInteract: (ctx) => {
          if (ctx.sleep) ctx.sleep('Highspire Royal Chamber');
        }
      });
    }
  }

  // =========================================================================
  // 6. LOD1 (MID-DISTANCE SILHOUETTE — ~5 DRAW CALLS) & LOD2 (FAR SKYLINE — ~3 DRAW CALLS)
  // =========================================================================
  const buildMidSilhouette = () => {
    // Grounded base plinth + curtain wall perimeter box
    addBoxTo(lod1Mid, 48, skirtH + deckThickness, 48, 0, skirtBottom + (skirtH + deckThickness) * 0.5, 0, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 46, wallH, 1.8, 0, wy, -22.2, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 1.8, wallH, 44, -22.2, wy, 0, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 1.8, wallH, 44, 22.2, wy, 0, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 16.5, wallH, 1.8, -13.6, wy, 22.0, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 16.5, wallH, 1.8, 13.6, wy, 22.0, stoneMidMat, false, false, false);
    // Stacked royal keep masses + portico
    addBoxTo(lod1Mid, 26.0, 10.5, 16.0, 0, courtY + 5.25, keepZ, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 9.2, 8.8, 5.2, 0, courtY + 4.4, keepZ + 9.2, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 18.5, 9.2, 12.0, 0, courtY + 14.8, keepZ - 0.8, stoneMidMat, false, false, false);
    addBoxTo(lod1Mid, 8.8, 12.6, 8.8, 0, courtY + 25.4, spireZ, stoneMidMat, false, false, false);
    addCylTo(lod1Mid, 2.9, 3.1, 4.6, 0, octBase + 2.3, spireZ, 8, stoneMidMat, false, false, false);
    // Simplified roof blocks & central spire
    addBoxTo(lod1Mid, 19.6, 4.0, 12.8, 0, courtY + 21.4, keepZ - 0.8, tealMidMat, false, false, false);
    addBoxTo(lod1Mid, 9.4, 3.0, 5.6, 0, courtY + 10.2, keepZ + 9.2, maroonMidMat, false, false, false);
    const cMain = new THREE.Mesh(new THREE.ConeGeometry(3.6, 11.8, 8), tealMidMat);
    cMain.position.set(0, octBase + 10.5, spireZ);
    lod1Mid.add(cMain);
    addCylTo(lod1Mid, 0.1, 0.25, 4.2, 0, octBase + 18.0, spireZ, 5, goldMidMat, false, false, false);
    // 4 flanking + 2 gatehouse low-poly round towers
    const lowTowers = [
      [-6.2, 22.2, 2.35, 11.2, 7.6, tealMidMat],
      [6.2, 22.2, 2.35, 11.2, 7.6, tealMidMat],
      [-16.4, keepZ + 6.5, 3.4, 21.5, 10.6, tealMidMat],
      [16.4, keepZ + 6.5, 3.4, 21.5, 10.6, tealMidMat],
      [-17.8, -19.5, 3.1, 18.2, 9.2, maroonMidMat],
      [17.8, -19.5, 3.1, 18.2, 9.2, maroonMidMat]
    ];
    for (const [tx, tz, tr, th, rH, rMat] of lowTowers) {
      addCylTo(lod1Mid, tr, tr * 1.04, th, tx, courtY + th * 0.5, tz, 8, stoneMidMat, false, false, false);
      const tc = new THREE.Mesh(new THREE.ConeGeometry(tr + 0.9, rH, 8), rMat);
      tc.position.set(tx, courtY + th + rH * 0.5, tz);
      lod1Mid.add(tc);
    }
    addBoxTo(lod1Mid, 11.6, 0.7, 3.2, 0, courtY + 13.0, keepZ + 6.5, woodMidMat, false, false, false);
  };
  buildMidSilhouette();

  // Far horizon skyline silhouette (~3 draw calls, ~180 tris total!)
  const buildFarSilhouette = () => {
    addBoxTo(lod2Far, 46, 8, 46, 0, 0.5, 0, stoneMidMat, false, false, false);
    addBoxTo(lod2Far, 26, 20, 16, 0, courtY + 10, keepZ, stoneMidMat, false, false, false);
    addBoxTo(lod2Far, 10, 15, 10, 0, courtY + 26, spireZ, stoneMidMat, false, false, false);
    const farSpire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 16, 6), tealMidMat);
    farSpire.position.set(0, courtY + 41, spireZ);
    lod2Far.add(farSpire);
    for (const sx of [-16.4, 16.4]) {
      addCylTo(lod2Far, 3.4, 3.6, 22, sx, courtY + 11, keepZ + 6.5, 6, stoneMidMat, false, false, false);
      const fc = new THREE.Mesh(new THREE.ConeGeometry(4.3, 11, 6), tealMidMat);
      fc.position.set(sx, courtY + 27.5, keepZ + 6.5);
      lod2Far.add(fc);
    }
  };
  buildFarSilhouette();

  // Batch EACH tier independently so toggling visibility works with minimal draw calls!
  batchStaticMeshes(lod0Ext);
  batchStaticMeshes(interiorGroup);
  batchStaticMeshes(lod1Mid);
  batchStaticMeshes(lod2Far);

  // Track static shadow-casting meshes in LOD0 to turn off shadows seamlessly at mid-range
  const lod0ShadowMeshes = [];
  lod0Ext.traverse((obj) => {
    if (obj.isMesh && obj.castShadow) lod0ShadowMeshes.push(obj);
  });

  // --- LOD Controller with Hysteresis ---
  const config = {
    quality: 'high',
    lodScale: 1.0,
    interiorDist: 88,
    lod0Dist: 280,
    lod1Dist: 780,
    shadowDist: 240,
    hysteresis: 18
  };
  function recomputeDistances() {
    const base =
      config.quality === 'ultra'
        ? { intD: 138, l0: 460, l1: 1350, sh: 360 }
        : config.quality === 'high'
          ? { intD: 112, l0: 375, l1: 1120, sh: 295 }
          : { intD: 62, l0: 195, l1: 680, sh: 0 };
    const s = Math.max(0.55, Math.min(1.0, config.lodScale));
    config.interiorDist = base.intD * s;
    config.lod0Dist = base.l0 * s;
    config.lod1Dist = base.l1 * (0.75 + s * 0.25);
    config.shadowDist = base.sh * s;
  }
  recomputeDistances();

  const worldCenter = new THREE.Vector3(bx, by + courtY + 12, bz);
  const stats = { tier: -1, interiorVisible: false, dist: 999 };
  let lastShadowOn = true;

  function applyLOD(camera) {
    if (!camera) return;
    const dist = camera.position.distanceTo(worldCenter);
    stats.dist = Math.round(dist);
    const h = config.hysteresis;

    let tier = stats.tier;
    if (tier === 0) tier = dist < config.lod0Dist + h ? 0 : (dist < config.lod1Dist ? 1 : 2);
    else if (tier === 1) tier = dist < config.lod0Dist - h ? 0 : (dist < config.lod1Dist + h ? 1 : 2);
    else tier = dist < config.lod0Dist ? 0 : (dist < config.lod1Dist ? 1 : 2);

    const showInt = stats.interiorVisible
      ? dist < config.interiorDist + h * 0.6
      : dist < config.interiorDist;

    stats.tier = tier;
    stats.interiorVisible = showInt;

    lod0Ext.visible = tier === 0;
    dynamicGroup.visible = tier === 0;
    lod1Mid.visible = tier === 1;
    lod2Far.visible = tier === 2;
    interiorGroup.visible = showInt;

    const wantShadow = tier === 0 && config.shadowDist > 10 && dist < config.shadowDist;
    if (wantShadow !== lastShadowOn) {
      lastShadowOn = wantShadow;
      for (let i = 0; i < lod0ShadowMeshes.length; i++) {
        lod0ShadowMeshes[i].castShadow = wantShadow;
      }
    }
  }

  return {
    group,
    position: new THREE.Vector3(bx, by, bz),
    stats,
    setQuality(q, camera) {
      config.quality = q;
      recomputeDistances();
      applyLOD(camera);
    },
    setLodScale(s, camera) {
      config.lodScale = s;
      recomputeDistances();
      applyLOD(camera);
    },
    setWetness(wet) {
      stoneWarm.roughness = 0.88 - wet * 0.4;
      stoneWarm.clearcoat = wet * 0.68;
      stoneDark.roughness = 0.92 - wet * 0.42;
      stoneDark.clearcoat = wet * 0.7;
      courtCobble.roughness = 0.84 - wet * 0.48;
      courtCobble.metalness = wet * 0.12;
      courtCobble.clearcoat = wet * 0.88;
      roofTeal.roughness = 0.68 - wet * 0.36;
      roofTeal.metalness = 0.08 + wet * 0.14;
      roofTeal.clearcoat = wet * 0.85;
      roofMaroon.roughness = 0.72 - wet * 0.36;
      roofMaroon.clearcoat = wet * 0.85;
      darkWood.roughness = 0.82 - wet * 0.32;
      darkWood.clearcoat = wet * 0.52;
    },
    update(time, dt = 0.016, camera = null) {
      if (camera) applyLOD(camera);
      for (let i = 0; i < doors.length; i++) {
        doors[i].update(dt);
      }
      if (stats.tier === 0) {
        for (let i = 0; i < banners.length; i++) {
          const b = banners[i];
          if (b.isInterior && !stats.interiorVisible) continue;
          b.mesh.rotation.x = Math.sin(time * 2.1 + b.phase) * 0.085;
        }
        for (let i = 0; i < flames.length; i++) {
          const f = flames[i];
          if (f.isInterior && !stats.interiorVisible) continue;
          // Shader already drives curling flame tongues; keep subtle organic breath pulse only
          f.mesh.scale.y = 0.96 + Math.sin(time * 7.5 + f.phase) * 0.05;
        }
      }
    }
  };
}
